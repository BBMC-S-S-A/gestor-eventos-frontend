/* src/components/agente/Acompanante.jsx — GestBot en su escritorio con lámpara/linterna articulada.
 *
 * Reconstruido desde cero:
 *   - Escritorio completo dentro del lienzo (superficie, patas, taza de café con vapor, nota y reflejo)
 *   - GestBot sentado detrás del escritorio siguiendo el cursor y reaccionando al encender/apagar
 *   - Lámpara/linterna articulada de latón con brazo de doble barra, rótulas, interruptor de cadena
 *     y botón superior, completamente separada del cono de luz
 *   - Al hacer clic en la lámpara o su cadena: clic mecánico suave (Web Audio), rebote físico del
 *     brazo y la cadena, onda de luz radial en toda la pantalla y transición Claro ↔ Oscuro */

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import Criatura from './Criatura.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import { alCambiarCarga } from '../../lib/cargaGlobal.js';
import { estaSilenciado } from '../../lib/cristalA.js';

const W = 236;
const H = 192;
const MESA_Y = 152;
const BOT_SIZE = 90;
const BOT_X = 22;
const BOT_Y = 66;

const STYLE_ID = 'gestek-acompanante-v5';
const CSS = `
@keyframes ac5-enter {
  from { opacity: 0; transform: translateY(22px) scale(.94); }
  to   { opacity: 1; transform: none; }
}
@keyframes ac5-chain-pull {
  0%   { transform: translateY(0); }
  22%  { transform: translateY(13px); }
  46%  { transform: translateY(-3px); }
  68%  { transform: translateY(5px); }
  85%  { transform: translateY(-1px); }
  100% { transform: translateY(0); }
}
@keyframes ac5-lamp-nod {
  0%   { transform: rotate(0deg); }
  24%  { transform: rotate(-6deg); }
  54%  { transform: rotate(3deg); }
  78%  { transform: rotate(-1.5deg); }
  100% { transform: rotate(0deg); }
}
@keyframes ac5-steam {
  0%   { opacity: 0; transform: translateY(4px) scaleX(.9); }
  35%  { opacity: .65; }
  100% { opacity: 0; transform: translateY(-14px) scaleX(1.15); }
}
@keyframes ac5-mote {
  0%, 100% { opacity: .15; transform: translate(0, 0); }
  50%      { opacity: .85; transform: translate(-4px, 7px); }
}
@keyframes ac5-pilot {
  0%, 100% { opacity: .45; transform: scale(.9); }
  50%      { opacity: 1; transform: scale(1.25); }
}
@keyframes ac5-wave-on {
  0%   { opacity: .55; transform: scale(.04); }
  55%  { opacity: .38; }
  100% { opacity: 0; transform: scale(2.8); }
}
@keyframes ac5-wave-off {
  0%   { opacity: .5; transform: scale(.04); }
  60%  { opacity: .35; }
  100% { opacity: 0; transform: scale(2.6); }
}

.ac5-root { animation: ac5-enter .55s cubic-bezier(.16,.86,.22,1) both; }
.ac5-pulling .ac5-chain { animation: ac5-chain-pull .95s cubic-bezier(.22,1,.36,1); }
.ac5-pulling .ac5-head  { animation: ac5-lamp-nod 1.05s cubic-bezier(.22,1,.36,1); }
.ac5-head { transform-box: view-box; transform-origin: 146px 36px; transition: filter .25s ease; }
.ac5-beam { transition: opacity .48s cubic-bezier(.16,.86,.22,1); }
.ac5-steam-1 { animation: ac5-steam 2.8s ease-out infinite; }
.ac5-steam-2 { animation: ac5-steam 2.8s ease-out 1.3s infinite; }
.ac5-mote-1  { animation: ac5-mote 3.4s ease-in-out infinite; }
.ac5-mote-2  { animation: ac5-mote 4.1s ease-in-out .9s infinite; }
.ac5-mote-3  { animation: ac5-mote 3.7s ease-in-out 1.8s infinite; }
.ac5-pilot   { transform-box: fill-box; transform-origin: center; animation: ac5-pilot 2s ease-in-out infinite; }
.ac5-wave-on  { animation: ac5-wave-on .78s cubic-bezier(.16,.86,.22,1) forwards; }
.ac5-wave-off { animation: ac5-wave-off .72s cubic-bezier(.16,.86,.22,1) forwards; }

@media (prefers-reduced-motion: reduce) {
  .ac5-root, .ac5-root * { animation: none !important; transition: none !important; }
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

/* Sonido táctil de interruptor metálico sin archivos externos (Web Audio API) */
function reproducirClicInterruptor(encendiendo) {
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
    osc.frequency.setValueAtTime(encendiendo ? 540 : 410, now);
    osc.frequency.exponentialRampToValueAtTime(encendiendo ? 920 : 210, now + 0.055);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.075);
    setTimeout(() => { ctx.close().catch(() => { /* cierre silencioso de contexto de audio */ }); }, 140);
  } catch { /* audio bloqueado por política del navegador */ }
}

export default function Acompanante({ lado = 'izquierda', alAbrir = null }) {
  useInjectCss();
  const navegar = useNavigate();
  const { theme, toggle } = useTheme();
  const { t, recargando } = useI18n();

  const [tirando, setTirando] = useState(false);
  const [onda, setOnda] = useState(null); // null | 'on' | 'off'
  const [cargando, setCargando] = useState(false);
  const [dormido, setDormido] = useState(false);
  const [hoverBot, setHoverBot] = useState(false);
  const [hoverLampara, setHoverLampara] = useState(false);

  const timers = useRef([]);
  const sueno = useRef(null);

  /* Luz encendida = tema claro Cristal A; luz apagada = tema oscuro */
  const encendida = theme === 'light';

  useEffect(() => alCambiarCarga(setCargando), []);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const rearmar = () => {
      setDormido(false);
      clearTimeout(sueno.current);
      sueno.current = setTimeout(() => setDormido(true), 50000);
    };
    rearmar();
    const evs = ['pointermove', 'keydown', 'scroll', 'pointerdown'];
    evs.forEach((e) => window.addEventListener(e, rearmar, { passive: true }));
    return () => {
      clearTimeout(sueno.current);
      evs.forEach((e) => window.removeEventListener(e, rearmar));
    };
  }, []);

  const activarLampara = () => {
    if (tirando) return;
    const vaAEncender = !encendida;
    setTirando(true);
    setOnda(vaAEncender ? 'on' : 'off');
    reproducirClicInterruptor(vaAEncender);

    timers.current.push(setTimeout(() => toggle(), 210));
    timers.current.push(setTimeout(() => setOnda(null), 820));
    timers.current.push(setTimeout(() => setTirando(false), 1020));
  };

  const mood = tirando ? 'cordon'
    : (recargando || cargando) ? 'recargando'
    : hoverBot ? 'atento'
    : dormido ? 'durmiendo'
    : 'thinking';

  const etiquetaLampara = encendida
    ? t('Apagar luz (modo oscuro)')
    : t('Encender luz (Cristal A claro)');

  return (
    <>
      {/* Onda radial de luz al encender/apagar la linterna */}
      {onda && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[9990] pointer-events-none overflow-hidden" aria-hidden="true">
          <div
            className={onda === 'on' ? 'ac5-wave-on' : 'ac5-wave-off'}
            style={{
              position: 'absolute',
              [lado === 'derecha' ? 'right' : 'left']: '88px',
              bottom: '84px',
              width: '120vmax',
              height: '120vmax',
              marginLeft: lado === 'derecha' ? 0 : '-60vmax',
              marginRight: lado === 'derecha' ? '-60vmax' : 0,
              marginBottom: '-60vmax',
              borderRadius: '9999px',
              background: onda === 'on'
                ? 'radial-gradient(circle, rgba(255,219,101,0.75) 0%, rgba(255,244,204,0.45) 40%, rgba(246,246,247,0) 70%)'
                : 'radial-gradient(circle, rgba(18,16,11,0.82) 0%, rgba(20,20,23,0.45) 45%, rgba(18,16,11,0) 72%)',
            }}
          />
        </div>,
        document.body,
      )}

      <div
        className={`ac5-root ${tirando ? 'ac5-pulling' : ''} hidden lg:block fixed z-40 select-none pointer-events-none`}
        style={{
          [lado === 'derecha' ? 'right' : 'left']: 6,
          bottom: 0,
          width: W,
          height: H,
        }}
        data-testid="gestbot-escritorio"
      >
        {/* Aviso de carga o pista interactiva al pasar el mouse por la lámpara */}
        {(cargando || hoverLampara) && (
          <div
            className="absolute left-3 right-2 animate-[fadeUp_0.25s_ease_both]"
            style={{ bottom: H - 6 }}
          >
            <div className="inline-flex items-center gap-2 rounded-2xl cristal-glass px-3.5 py-2 text-[13px] font-semibold text-text-1 shadow-md">
              <span
                className={`h-2.5 w-2.5 rounded-full ${encendida ? 'bg-[#FFDB65]' : 'bg-[#14644E]'}`}
                aria-hidden="true"
              />
              <span>{cargando ? t('Poniéndote en línea…') : etiquetaLampara}</span>
            </div>
          </div>
        )}

        {/* ── Escena SVG completa (escritorio + taza + lámpara articulada + cono de luz) ── */}
        <svg
          viewBox={`0 0 ${W} ${H}`}
          width={W}
          height={H}
          className="absolute inset-0 overflow-visible"
          role="img"
          aria-label={t('GestBot en su escritorio con lámpara interactiva de tema')}
        >
          <defs>
            <linearGradient id="ac5-brass" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFE89E" />
              <stop offset="48%" stopColor="#D6AD3A" />
              <stop offset="100%" stopColor="#8F6E14" />
            </linearGradient>
            <linearGradient id="ac5-arm" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#4F5666" />
              <stop offset="50%" stopColor="#353B47" />
              <stop offset="100%" stopColor="#232730" />
            </linearGradient>
            <radialGradient id="ac5-bulb-on" cx="50%" cy="35%" r="65%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="45%" stopColor="#FFF0B3" />
              <stop offset="100%" stopColor="#FFDB65" />
            </radialGradient>
            <linearGradient id="ac5-beam-grad" x1="0.55" y1="0" x2="0.35" y2="1">
              <stop offset="0%" stopColor="#FFE68C" stopOpacity="0.62" />
              <stop offset="50%" stopColor="#FFDB65" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#FFDB65" stopOpacity="0.02" />
            </linearGradient>
            <linearGradient id="ac5-desk-top" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={encendida ? '#424652' : '#2C303A'} />
              <stop offset="100%" stopColor={encendida ? '#272A33' : '#191C22'} />
            </linearGradient>
            <radialGradient id="ac5-spot" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFDB65" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#FFDB65" stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Haz volumétrico de la linterna sobre GestBot y el escritorio */}
          <g className="ac5-beam" opacity={encendida ? 1 : 0}>
            <path
              d={`M112 58 L144 74 L168 ${MESA_Y} L14 ${MESA_Y} Z`}
              fill="url(#ac5-beam-grad)"
            />
            {/* Motas de luz flotando en el haz */}
            <circle cx="88" cy="96" r="1.8" fill="#FFF4C2" className="ac5-mote-1" />
            <circle cx="118" cy="112" r="1.4" fill="#FFE89E" className="ac5-mote-2" />
            <circle cx="64" cy="124" r="1.6" fill="#FFF4C2" className="ac5-mote-3" />
          </g>

          {/* Sombra bajo el escritorio */}
          <ellipse cx="118" cy="189" rx="108" ry="4" fill="#000000" opacity={encendida ? 0.16 : 0.45} />

          {/* Patas del escritorio */}
          <rect x="20" y={MESA_Y + 12} width="8" height="28" rx="3" fill="#1F222A" />
          <rect x="206" y={MESA_Y + 12} width="8" height="28" rx="3" fill="#1F222A" />
          <rect x="28" y={MESA_Y + 20} width="178" height="4" rx="2" fill="#181A20" opacity="0.7" />

          {/* Tablero del escritorio (100% visible dentro del lienzo) */}
          <rect x="6" y={MESA_Y} width={W - 12} height="11" rx="5" fill="url(#ac5-desk-top)" />
          <rect x="10" y={MESA_Y + 1} width={W - 20} height="1.5" rx="1" fill="#FFFFFF" opacity={encendida ? 0.25 : 0.08} />
          <rect x="8" y={MESA_Y + 10} width={W - 16} height="4" rx="2" fill="#14161B" />

          {/* Reflejo cálido de la luz sobre el tablero */}
          {encendida && (
            <ellipse cx="92" cy={MESA_Y + 3} rx="64" ry="4.5" fill="url(#ac5-spot)" />
          )}

          {/* Nota adhesiva amarilla sobre el escritorio */}
          <path d={`M147 ${MESA_Y + 1} L162 ${MESA_Y + 1} L164 ${MESA_Y + 6} L145 ${MESA_Y + 6} Z`} fill="#FFDB65" opacity={encendida ? 0.95 : 0.45} />

          {/* Taza de café humeante sobre el escritorio */}
          <g transform={`translate(121, ${MESA_Y - 17})`}>
            <path d="M4 -3 C3 -8 8 -10 7 -15" fill="none" stroke={encendida ? '#9A9EA8' : '#E9D485'} strokeWidth="1.4" strokeLinecap="round" className="ac5-steam-1" />
            <path d="M10 -2 C11 -7 7 -10 9 -15" fill="none" stroke={encendida ? '#9A9EA8' : '#E9D485'} strokeWidth="1.3" strokeLinecap="round" className="ac5-steam-2" />
            <rect x="0" y="0" width="15" height="17" rx="3.5" fill={encendida ? '#FFFFFF' : '#323642'} stroke="#D6AD3A" strokeWidth="1.2" />
            <path d="M15 4 C20 4 20 12 15 12" fill="none" stroke="#D6AD3A" strokeWidth="1.8" strokeLinecap="round" />
            <rect x="2" y="2" width="11" height="3" rx="1.5" fill="#6B4423" />
          </g>

          {/* ── LÁMPARA / LINTERNA ARTICULADA SOBRE EL ESCRITORIO ── */}
          <g>
            {/* Base pesada sobre el escritorio */}
            <ellipse cx="194" cy={MESA_Y} rx="23" ry="5.5" fill="#1A1D24" />
            <path d={`M175 ${MESA_Y - 1} C178 ${MESA_Y - 9} 210 ${MESA_Y - 9} 213 ${MESA_Y - 1} Z`} fill="url(#ac5-brass)" />
            <rect x="188" y={MESA_Y - 13} width="12" height="7" rx="3" fill="#2A2F3A" stroke="#D6AD3A" strokeWidth="1" />

            {/* Brazo inferior de doble barra (estilo flexo arquitectónico) */}
            <line x1="192" y1={MESA_Y - 12} x2="210" y2="86" stroke="url(#ac5-arm)" strokeWidth="4.2" strokeLinecap="round" />
            <line x1="198" y1={MESA_Y - 12} x2="215" y2="88" stroke="#2D323E" strokeWidth="2.2" strokeLinecap="round" />

            {/* Resorte mecánico decorativo en el codo */}
            <path d="M203 114 L211 108 L205 103 L212 97" fill="none" stroke="#D6AD3A" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" opacity="0.85" />

            {/* Articulación del codo */}
            <circle cx="212" cy="86" r="6.2" fill="url(#ac5-brass)" />
            <circle cx="212" cy="86" r="2.5" fill="#20232B" />

            {/* Brazo superior hacia la cabeza de la lámpara */}
            <line x1="212" y1="86" x2="146" y2="36" stroke="url(#ac5-arm)" strokeWidth="4.8" strokeLinecap="round" />

            {/* Cadena interruptora — cuelga limpia a la derecha (x=162), jamás pisa el foco */}
            <g className="ac5-chain">
              <circle cx="164" cy="50" r="3" fill="#D6AD3A" />
              <line x1="164" y1="53" x2="164" y2="100" stroke={encendida ? '#7C7466' : '#C9A227'} strokeWidth="1.8" strokeDasharray="3 2" strokeLinecap="round" />
              {/* Tirador de latón (bellota táctil) */}
              <rect x="159.5" y="100" width="9" height="12" rx="4.5" fill="url(#ac5-brass)" stroke="#20232B" strokeWidth="1" />
              {!encendida && (
                <circle cx="164" cy="106" r="2.2" fill="#FFF3B8" className="ac5-pilot" />
              )}
            </g>

            {/* Cabeza de la linterna/lámpara con rebote físico */}
            <g className="ac5-head" style={{ filter: hoverLampara ? 'drop-shadow(0 0 8px rgba(255,219,101,0.55))' : 'none' }}>
              {/* Rótula superior */}
              <circle cx="146" cy="36" r="4.8" fill="url(#ac5-brass)" />
              {/* Botón superior táctil de la linterna */}
              <rect x="139" y="25" width="9" height="6" rx="2.5" transform="rotate(-32 143 28)" fill={encendida ? '#14644E' : '#FFDB65'} stroke="#141417" strokeWidth="1" />
              {/* Cilindro trasero y pantalla cónica */}
              <path d="M148 34 L138 43 L112 58 L144 74 L152 46 Z" fill="url(#ac5-brass)" stroke="#72560E" strokeWidth="1.1" strokeLinejoin="round" />
              {/* Aro de boca con volumen 3D */}
              <ellipse cx="128" cy="66" rx="18" ry="5.5" transform="rotate(26.5 128 66)" fill={encendida ? '#3B2F0E' : '#181A20'} stroke="#8F6E14" strokeWidth="2" />
              {/* Bombillo / lente de linterna */}
              <circle
                cx="128"
                cy="65"
                r="6.2"
                fill={encendida ? 'url(#ac5-bulb-on)' : '#383C47'}
                style={{ transition: 'fill .35s ease' }}
              />
              {encendida && (
                <circle cx="128" cy="65" r="13" fill="#FFDB65" opacity="0.34">
                  <animate attributeName="opacity" values="0.22;0.42;0.22" dur="3s" repeatCount="indefinite" />
                </circle>
              )}
            </g>

            {/* Amplia zona táctil interactiva sobre toda la cabeza y la cadena de la lámpara */}
            <g
              role="button"
              tabIndex={0}
              aria-label={etiquetaLampara}
              onClick={activarLampara}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  activarLampara();
                }
              }}
              onPointerEnter={() => setHoverLampara(true)}
              onPointerLeave={() => setHoverLampara(false)}
              className="pointer-events-auto cursor-pointer focus:outline-none"
            >
              <rect x="106" y="22" width="76" height="96" rx="16" fill="transparent" />
              <title>{etiquetaLampara}</title>
            </g>
          </g>
        </svg>

        {/* ── GestBot sentado detrás del escritorio ── */}
        {alAbrir === false ? (
          <div
            className="pointer-events-none absolute"
            style={{ left: BOT_X, top: BOT_Y, width: BOT_SIZE, height: BOT_SIZE * (150 / 140) }}
          >
            <Criatura mood={mood} size={BOT_SIZE} seguirCursor />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => (alAbrir ? alAbrir() : navegar('/gestbot'))}
            onPointerEnter={() => setHoverBot(true)}
            onPointerLeave={() => setHoverBot(false)}
            onFocus={() => setHoverBot(true)}
            onBlur={() => setHoverBot(false)}
            aria-label={t('Abrir Gestbot')}
            title={t('Abrir Gestbot')}
            className="pointer-events-auto absolute cursor-pointer bg-transparent border-0 p-0"
            style={{ left: BOT_X, top: BOT_Y, width: BOT_SIZE, height: BOT_SIZE * (150 / 140) }}
          >
            <Criatura mood={mood} size={BOT_SIZE} seguirCursor />
          </button>
        )}
      </div>
    </>
  );
}
