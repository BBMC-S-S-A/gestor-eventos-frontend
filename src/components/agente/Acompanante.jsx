/* src/components/agente/Acompanante.jsx — GestBot en su escritorio con lámpara arquitectónica (desde cero).
 *
 * Rediseñado completamente para Cristal A:
 *   - Ubicado limpiamente en la esquina inferior derecha sin estorbar la barra lateral flotante
 *   - Escritorio moderno con superficie satinada, portátil con el nudo Gestek y taza humeante
 *   - Lámpara flexo articulada de latón con brazo de doble varilla, pantalla cónica y cordón táctil
 *   - Al hacer clic en la lámpara o en el cordón:
 *       · Tirón elástico del cordón + cabeceo físico de la pantalla + clic mecánico (Web Audio)
 *       · Onda radial luminosa/nocturna sobre la ventana y cambio fluido Claro ↔ Oscuro
 *       · En modo oscuro, el haz cálido volumétrico ilumina a GestBot en su escritorio
 *   - Al hacer clic en GestBot: abre /gestbot. Incluye botón discreto para minimizar a píldora. */

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import Criatura from './Criatura.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import { alCambiarCarga } from '../../lib/cargaGlobal.js';
import { estaSilenciado } from '../../lib/cristalA.js';

const W = 252;
const H = 200;
const MESA_Y = 158;
const BOT_SIZE = 92;
const BOT_X = 24;
const BOT_Y = 66;

const STYLE_ID = 'gestek-acompanante-v6';
const MIN_KEY = 'gestek-gestbot-minimizado';

const CSS = `
@keyframes gk6-enter {
  from { opacity: 0; transform: translateY(20px) scale(.95); }
  to   { opacity: 1; transform: none; }
}
@keyframes gk6-cord {
  0%   { transform: translateY(0); }
  20%  { transform: translateY(14px); }
  45%  { transform: translateY(-3px); }
  68%  { transform: translateY(5px); }
  85%  { transform: translateY(-1px); }
  100% { transform: translateY(0); }
}
@keyframes gk6-nod {
  0%   { transform: rotate(0deg); }
  22%  { transform: rotate(-7deg); }
  52%  { transform: rotate(3.5deg); }
  76%  { transform: rotate(-1.5deg); }
  100% { transform: rotate(0deg); }
}
@keyframes gk6-arm {
  0%   { transform: rotate(0deg); }
  25%  { transform: rotate(-2.2deg); }
  55%  { transform: rotate(1.1deg); }
  100% { transform: rotate(0deg); }
}
@keyframes gk6-steam {
  0%   { opacity: 0; transform: translateY(3px) scaleX(.9); }
  35%  { opacity: .65; }
  100% { opacity: 0; transform: translateY(-14px) scaleX(1.15); }
}
@keyframes gk6-mote {
  0%, 100% { opacity: .2; transform: translate(0, 0); }
  50%      { opacity: .9; transform: translate(-4px, 7px); }
}
@keyframes gk6-wave {
  0%   { opacity: .58; transform: scale(.03); }
  55%  { opacity: .34; }
  100% { opacity: 0; transform: scale(2.85); }
}
.gk6-root { animation: gk6-enter .5s cubic-bezier(.16,.86,.22,1) both; }
.gk6-pull .gk6-cord { animation: gk6-cord .88s cubic-bezier(.22,1,.36,1); }
.gk6-pull .gk6-head { animation: gk6-nod .98s cubic-bezier(.22,1,.36,1); }
.gk6-pull .gk6-arm  { animation: gk6-arm .95s cubic-bezier(.22,1,.36,1); }
.gk6-head { transform-box: view-box; transform-origin: 158px 42px; transition: filter .25s ease; }
.gk6-arm  { transform-box: view-box; transform-origin: 204px 154px; }
.gk6-beam { transition: opacity .45s cubic-bezier(.16,.86,.22,1); }
.gk6-s1   { animation: gk6-steam 2.8s ease-out infinite; }
.gk6-s2   { animation: gk6-steam 2.8s ease-out 1.25s infinite; }
.gk6-m1   { animation: gk6-mote 3.2s ease-in-out infinite; }
.gk6-m2   { animation: gk6-mote 4.0s ease-in-out .9s infinite; }
.gk6-m3   { animation: gk6-mote 3.6s ease-in-out 1.7s infinite; }
.gk6-wave { animation: gk6-wave .76s cubic-bezier(.16,.86,.22,1) forwards; }

@media (prefers-reduced-motion: reduce) {
  .gk6-root, .gk6-root * { animation: none !important; transition: none !important; }
}
`;

function useInjectCss() {
  useEffect(() => {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = CSS;
    document.head.appendChild(style);
  }, []);
}

function reproducirClicLampara(vaAClaro) {
  if (typeof window === 'undefined' || estaSilenciado()) return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(vaAClaro ? 520 : 420, now);
    osc.frequency.exponentialRampToValueAtTime(vaAClaro ? 960 : 220, now + 0.055);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
    // El contexto de audio efímero puede cerrarse solo al suspender la pestaña
    setTimeout(() => { ctx.close().catch(() => {}); }, 150);
  } catch { /* audio bloqueado */ }
}

export default function Acompanante({ lado = 'derecha', alAbrir = null, embebido = false }) {
  useInjectCss();
  const navegar = useNavigate();
  const { theme, toggle } = useTheme();
  const { t, recargando } = useI18n();

  const [tirando, setTirando] = useState(false);
  const [onda, setOnda] = useState(null); // null | 'light' | 'dark'
  const [cargando, setCargando] = useState(false);
  const [dormido, setDormido] = useState(false);
  const [hoverBot, setHoverBot] = useState(false);
  const [hoverLampara, setHoverLampara] = useState(false);
  const [minimizado, setMinimizado] = useState(() => {
    try { return localStorage.getItem(MIN_KEY) === '1'; } catch { return false; }
  });

  const timers = useRef([]);
  const sueno = useRef(null);

  const esOscuro = theme === 'dark';
  /* En modo oscuro el cono de luz cálida destaca al máximo sobre el escritorio;
     en modo claro se ve un brillo suave ambiental y al pulsar cambia a modo oscuro. */
  const hazVisible = esOscuro;

  useEffect(() => alCambiarCarga(setCargando), []);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const rearmar = () => {
      setDormido(false);
      clearTimeout(sueno.current);
      sueno.current = setTimeout(() => setDormido(true), 55000);
    };
    rearmar();
    const evs = ['pointermove', 'keydown', 'scroll', 'pointerdown'];
    evs.forEach((e) => window.addEventListener(e, rearmar, { passive: true }));
    return () => {
      clearTimeout(sueno.current);
      evs.forEach((e) => window.removeEventListener(e, rearmar));
    };
  }, []);

  const alternarMinimizado = (val) => {
    setMinimizado(val);
    try { localStorage.setItem(MIN_KEY, val ? '1' : '0'); } catch { /* noop */ }
  };

  const activarLampara = () => {
    if (tirando) return;
    const vaAClaro = esOscuro;
    setTirando(true);
    setOnda(vaAClaro ? 'light' : 'dark');
    reproducirClicLampara(vaAClaro);

    timers.current.push(setTimeout(() => toggle(), 190));
    timers.current.push(setTimeout(() => setOnda(null), 780));
    timers.current.push(setTimeout(() => setTirando(false), 960));
  };

  const mood = tirando ? 'cordon'
    : (recargando || cargando) ? 'recargando'
    : hoverBot ? 'atento'
    : dormido ? 'durmiendo'
    : 'thinking';

  const etiquetaLampara = esOscuro
    ? t('Encender sala (modo claro)')
    : t('Apagar sala (modo oscuro con lámpara)');

  const posStyle = lado === 'izquierda' ? { left: 16 } : { right: 16 };

  if (!embebido && minimizado) {
    return (
      <div
        className="hidden lg:flex fixed bottom-4 z-40 items-center gap-2"
        style={posStyle}
        data-testid="gestbot-minimizado"
      >
        <button
          type="button"
          onClick={() => alternarMinimizado(false)}
          className="cristal-glass cristal-press inline-flex items-center gap-2.5 rounded-full px-4 py-2 text-[14px] font-semibold text-text-1"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-[#FFDB65]" />
          GestBot
        </button>
        <button
          type="button"
          onClick={activarLampara}
          title={etiquetaLampara}
          aria-label={etiquetaLampara}
          className="cristal-glass cristal-press w-10 h-10 rounded-full flex items-center justify-center text-text-1"
        >
          {esOscuro ? (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" /></svg>
          ) : (
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" /></svg>
          )}
        </button>
      </div>
    );
  }

  return (
    <>
      {/* Onda radial de transición de luz/noche al accionar la linterna */}
      {onda && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[9990] pointer-events-none overflow-hidden" aria-hidden="true">
          <div
            className="gk6-wave"
            style={{
              position: 'absolute',
              [lado === 'izquierda' ? 'left' : 'right']: '110px',
              bottom: '110px',
              width: '125vmax',
              height: '125vmax',
              marginLeft: lado === 'izquierda' ? '-62.5vmax' : 0,
              marginRight: lado === 'izquierda' ? 0 : '-62.5vmax',
              marginBottom: '-62.5vmax',
              borderRadius: '9999px',
              background: onda === 'light'
                ? 'radial-gradient(circle, rgba(255,232,148,0.82) 0%, rgba(255,248,224,0.48) 38%, rgba(246,246,247,0) 70%)'
                : 'radial-gradient(circle, rgba(17,17,22,0.86) 0%, rgba(20,22,30,0.48) 44%, rgba(17,17,22,0) 72%)',
            }}
          />
        </div>,
        document.body,
      )}

      <div
        className={`gk6-root ${tirando ? 'gk6-pull' : ''} ${
          embebido
            ? 'relative mx-auto select-none pointer-events-none'
            : 'hidden lg:block fixed bottom-0 z-40 select-none pointer-events-none group/desk'
        }`}
        style={embebido ? { width: W, height: H } : { ...posStyle, width: W, height: H }}
        data-testid="gestbot-escritorio"
      >
        {/* Botón sutil para minimizar el escritorio (solo cuando está flotando libre) */}
        {!embebido && (
          <button
            type="button"
            onClick={() => alternarMinimizado(true)}
            title="Minimizar escritorio de GestBot"
            aria-label="Minimizar escritorio de GestBot"
            className="pointer-events-auto opacity-0 group-hover/desk:opacity-100 focus:opacity-100 transition-opacity absolute right-1 top-2 w-7 h-7 rounded-full cristal-glass text-text-2 hover:text-text-1 flex items-center justify-center z-20"
          >
            <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round"><path d="M6 12h12" /></svg>
          </button>
        )}

        {/* Tooltip flotante de cristal sobre la lámpara o estado */}
        {(cargando || hoverLampara || (!embebido && hoverBot)) && (
          <div className={`absolute left-2 right-8 ${embebido ? 'top-0' : 'bottom-[194px]'} flex justify-end animate-fade-in z-20`}>
            <div className="inline-flex items-center gap-2 rounded-full cristal-glass px-3.5 py-1.5 text-[13px] font-semibold text-text-1">
              <span
                className={`h-2.5 w-2.5 rounded-full ${esOscuro ? 'bg-[#FFDB65]' : 'bg-[#14644E]'}`}
                aria-hidden="true"
              />
              <span>
                {cargando
                  ? t('Conectando…')
                  : hoverLampara
                    ? etiquetaLampara
                    : t('Abrir GestBot')}
              </span>
            </div>
          </div>
        )}

        {/* Escena SVG arquitectónica (escritorio + taza + lámpara flexo + haz de luz) */}
        <svg
          viewBox={`0 0 ${W} ${H}`}
          width={W}
          height={H}
          className="absolute inset-0 overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="gk6-brass" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFF0B8" />
              <stop offset="45%" stopColor="#E0B642" />
              <stop offset="100%" stopColor="#8E6A12" />
            </linearGradient>
            <linearGradient id="gk6-arm-grad" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#586070" />
              <stop offset="50%" stopColor="#343A46" />
              <stop offset="100%" stopColor="#1D2129" />
            </linearGradient>
            <linearGradient id="gk6-shade" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={esOscuro ? '#3A3E4A' : '#2C303A'} />
              <stop offset="65%" stopColor="#191C24" />
              <stop offset="100%" stopColor="#101218" />
            </linearGradient>
            <radialGradient id="gk6-bulb" cx="50%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="48%" stopColor="#FFF2BF" />
              <stop offset="100%" stopColor="#FFDB65" />
            </radialGradient>
            <linearGradient id="gk6-beam" x1="0.58" y1="0" x2="0.32" y2="1">
              <stop offset="0%" stopColor="#FFE68C" stopOpacity="0.62" />
              <stop offset="52%" stopColor="#FFDB65" stopOpacity="0.20" />
              <stop offset="100%" stopColor="#FFDB65" stopOpacity="0.01" />
            </linearGradient>
            <linearGradient id="gk6-desk-top" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={esOscuro ? '#363A46' : '#E7E7EC'} />
              <stop offset="100%" stopColor={esOscuro ? '#1F222B' : '#D4D4DC'} />
            </linearGradient>
            <radialGradient id="gk6-spot" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFDB65" stopOpacity="0.48" />
              <stop offset="100%" stopColor="#FFDB65" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Cono volumétrico de la linterna sobre GestBot (intenso en modo oscuro, halo sutil en claro) */}
          <g className="gk6-beam" opacity={hazVisible ? 1 : (hoverLampara ? 0.35 : 0.1)}>
            <path d={`M122 66 L154 84 L178 ${MESA_Y} L12 ${MESA_Y} Z`} fill="url(#gk6-beam)" />
            {hazVisible && (
              <>
                <circle cx="92" cy="100" r="1.9" fill="#FFF4C2" className="gk6-m1" />
                <circle cx="122" cy="118" r="1.5" fill="#FFE89E" className="gk6-m2" />
                <circle cx="66" cy="130" r="1.6" fill="#FFF4C2" className="gk6-m3" />
              </>
            )}
          </g>

          {/* Sombra bajo el escritorio */}
          <ellipse cx="126" cy="196" rx="116" ry="4.5" fill="#000000" opacity={esOscuro ? 0.5 : 0.14} />

          {/* Patas estilizadas del escritorio */}
          <rect x="22" y={MESA_Y + 11} width="8" height="30" rx="3" fill={esOscuro ? '#1E212A' : '#8E919C'} />
          <rect x="222" y={MESA_Y + 11} width="8" height="30" rx="3" fill={esOscuro ? '#1E212A' : '#8E919C'} />
          <rect x="30" y={MESA_Y + 21} width="192" height="3.5" rx="2" fill={esOscuro ? '#171920' : '#B6B9C4'} opacity="0.7" />

          {/* Tablero del escritorio Cristal A */}
          <rect x="8" y={MESA_Y} width={W - 16} height="11" rx="5.5" fill="url(#gk6-desk-top)" stroke={esOscuro ? '#494E5E' : '#FFFFFF'} strokeWidth="1" />
          <rect x="10" y={MESA_Y + 10} width={W - 20} height="3.5" rx="2" fill={esOscuro ? '#13151B' : '#B9BCC7'} />

          {/* Reflejo cálido de la luz en el escritorio */}
          {hazVisible && (
            <ellipse cx="98" cy={MESA_Y + 4} rx="68" ry="5" fill="url(#gk6-spot)" />
          )}

          {/* Taza cerámica con vapor suave */}
          <g transform={`translate(132, ${MESA_Y - 17})`}>
            <path d="M4 -3 C3 -8 8 -10 7 -15" fill="none" stroke={esOscuro ? '#FFE291' : '#8A8D98'} strokeWidth="1.4" strokeLinecap="round" className="gk6-s1" />
            <path d="M10 -2 C11 -7 7 -10 9 -15" fill="none" stroke={esOscuro ? '#FFE291' : '#8A8D98'} strokeWidth="1.3" strokeLinecap="round" className="gk6-s2" />
            <rect x="0" y="0" width="15" height="17" rx="4" fill={esOscuro ? '#2A2E39' : '#FFFFFF'} stroke="#D6AD3A" strokeWidth="1.3" />
            <path d="M15 4 C20 4 20 12 15 12" fill="none" stroke="#D6AD3A" strokeWidth="1.8" strokeLinecap="round" />
            <rect x="2.5" y="2.5" width="10" height="3" rx="1.5" fill="#6B4423" />
          </g>

          {/* ── LÁMPARA ARQUITECTÓNICA DE LATÓN ── */}
          <g className="gk6-arm">
            {/* Base pesada sobre el borde derecho del escritorio */}
            <ellipse cx="206" cy={MESA_Y} rx="22" ry="5" fill="#181B22" />
            <path d={`M188 ${MESA_Y - 1} C191 ${MESA_Y - 9} 221 ${MESA_Y - 9} 224 ${MESA_Y - 1} Z`} fill="url(#gk6-brass)" />
            <rect x="200" y={MESA_Y - 13} width="12" height="7" rx="3" fill="#232732" stroke="#D6AD3A" strokeWidth="1" />

            {/* Doble brazo inferior */}
            <line x1="204" y1={MESA_Y - 12} x2="222" y2="92" stroke="url(#gk6-arm-grad)" strokeWidth="4.4" strokeLinecap="round" />
            <line x1="210" y1={MESA_Y - 12} x2="227" y2="94" stroke="#262A36" strokeWidth="2.2" strokeLinecap="round" />

            {/* Codo metálico */}
            <circle cx="224" cy="92" r="6.4" fill="url(#gk6-brass)" />
            <circle cx="224" cy="92" r="2.6" fill="#1B1E26" />

            {/* Brazo superior */}
            <line x1="224" y1="92" x2="158" y2="42" stroke="url(#gk6-arm-grad)" strokeWidth="4.8" strokeLinecap="round" />

            {/* Cordón tirador de latón — limpio y separado del foco */}
            <g className="gk6-cord">
              <circle cx="174" cy="56" r="2.8" fill="#E0B642" />
              <line
                x1="174"
                y1="59"
                x2="174"
                y2="108"
                stroke={esOscuro ? '#E5BC4B' : '#7A7E8A'}
                strokeWidth="1.8"
                strokeDasharray="3 2.2"
                strokeLinecap="round"
              />
              <rect
                x="169"
                y="108"
                width="10"
                height="13"
                rx="5"
                fill="url(#gk6-brass)"
                stroke="#1E212B"
                strokeWidth="1"
              />
            </g>

            {/* Cabeza / pantalla cónica de la lámpara */}
            <g
              className="gk6-head"
              style={{
                filter: hoverLampara
                  ? 'drop-shadow(0 0 10px rgba(255,219,101,0.65))'
                  : esOscuro
                    ? 'drop-shadow(0 0 6px rgba(255,219,101,0.3))'
                    : 'none',
              }}
            >
              {/* Rótula de latón */}
              <circle cx="158" cy="42" r="5" fill="url(#gk6-brass)" />
              {/* Capuchón trasero de latón */}
              <path d="M161 40 L150 49 L158 56 L166 47 Z" fill="url(#gk6-brass)" />
              {/* Pantalla cónica oscura con filo dorado */}
              <path
                d="M150 49 L122 66 L154 84 L161 54 Z"
                fill="url(#gk6-shade)"
                stroke="#C9A227"
                strokeWidth="1.2"
                strokeLinejoin="round"
              />
              {/* Boca interior + bombillo */}
              <ellipse
                cx="138"
                cy="75"
                rx="18.5"
                ry="5.6"
                transform="rotate(29 138 75)"
                fill={esOscuro ? '#443510' : '#252932'}
                stroke="#D6AD3A"
                strokeWidth="1.8"
              />
              <circle
                cx="138"
                cy="74"
                r="6.2"
                fill={esOscuro || hoverLampara ? 'url(#gk6-bulb)' : '#525766'}
              />
            </g>
          </g>
        </svg>

        {/* Área táctil accesible sobre la lámpara y su cordón */}
        <button
          type="button"
          onClick={activarLampara}
          onPointerEnter={() => setHoverLampara(true)}
          onPointerLeave={() => setHoverLampara(false)}
          onFocus={() => setHoverLampara(true)}
          onBlur={() => setHoverLampara(false)}
          aria-label={etiquetaLampara}
          title={etiquetaLampara}
          data-testid="gestbot-lampara-btn"
          className="pointer-events-auto absolute cursor-pointer rounded-2xl bg-transparent border-0 p-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFDB65]"
          style={{ left: 116, top: 30, width: 78, height: 102 }}
        />

        {/* GestBot sentado en su escritorio */}
        {alAbrir === false ? (
          <div
            className="pointer-events-none absolute"
            style={{ left: BOT_X, top: BOT_Y, width: BOT_SIZE, height: BOT_SIZE * (150 / 140) }}
          >
            <Criatura mood={mood} size={BOT_SIZE} seguirCursor sinAura />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => (alAbrir ? alAbrir() : navegar('/gestbot'))}
            onPointerEnter={() => setHoverBot(true)}
            onPointerLeave={() => setHoverBot(false)}
            onFocus={() => setHoverBot(true)}
            onBlur={() => setHoverBot(false)}
            aria-label={t('Abrir GestBot')}
            title={t('Abrir GestBot')}
            className="pointer-events-auto absolute cursor-pointer bg-transparent border-0 p-0"
            style={{ left: BOT_X, top: BOT_Y, width: BOT_SIZE, height: BOT_SIZE * (150 / 140) }}
          >
            <Criatura mood={mood} size={BOT_SIZE} seguirCursor sinAura />
          </button>
        )}
      </div>
    </>
  );
}
