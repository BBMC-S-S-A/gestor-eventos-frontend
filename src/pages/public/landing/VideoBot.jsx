/* El hueco de video de la portada: Conoce a GESTEK en 34 segundos.
 *
 * Va justo después de la sección Problema en LandingHomePage.
 *
 *   · Carga diferida via IntersectionObserver + fetch('/video-bot.json').
 *   · Sin reproducción automática: arranca sólo con el toque de quien lo pulsa.
 *   · Si public/video-bot.json trae una URL MP4 real, reproduce video con subtítulos.
 *   · Si aún no se ha subido un MP4 externo, al pulsar play reproduce la promo
 *     interactiva en 6 actos en paleta oscuro carbón y oro forjado Gestek con
 *     cama armónica, reverb estéreo y eslabones metálicos esculpidos en SVG. */

import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '../../../context/I18nContext.jsx';
import { configVideoBot } from '../../../lib/videoBot.js';
import { crearMotorAudioPromo } from '../../../lib/audioPromoGestek.js';
import GestekMark from '../../../components/layout/GestekMark.jsx';

const ENV = {
  url: import.meta.env.VITE_VIDEO_BOT_URL,
  poster: import.meta.env.VITE_VIDEO_BOT_POSTER,
  subtitulos: import.meta.env.VITE_VIDEO_BOT_SUBTITULOS,
};

const DURACION_PROMO_SEG = 34;

const ACTOS_PROMO = [
  { id: 1, etiqueta: '1. Problema', inicio: 0, fin: 6.5 },
  { id: 2, etiqueta: '2. Solución', inicio: 6.5, fin: 10 },
  { id: 3, etiqueta: '3. Boleta y QR', inicio: 10, fin: 18 },
  { id: 4, etiqueta: '4. Marca blanca', inicio: 18, fin: 22.5 },
  { id: 5, etiqueta: '5. Eslabones', inicio: 22.5, fin: 28 },
  { id: 6, etiqueta: '6. Somos Gestek', inicio: 28, fin: 34 },
];

const SUBTITULOS_PROMO = [
  { inicio: 0, fin: 2.1, texto: '¿Organizando un evento y no sabes por dónde empezar?' },
  { inicio: 2.1, fin: 4.7, texto: 'Boletas, entradas y pagos, tu propia página web y actividades para dinamizar.' },
  { inicio: 4.7, fin: 6.5, texto: 'Todo suelto, sin forma clara de juntar la información.' },
  { inicio: 6.5, fin: 10, texto: 'Gestek une cada pieza en un solo sistema. Todo conectado.' },
  { inicio: 10, fin: 12.8, texto: 'Edita la boleta con tu marca y genera su código QR al instante.' },
  { inicio: 12.8, fin: 15.2, texto: 'Escanea en puerta con validación rápida.' },
  { inicio: 15.2, fin: 18, texto: 'Al entrar, el asistente desbloquea torneos, mapa 3D, agenda, comida y rueda de negocios.' },
  { inicio: 18, fin: 22.5, texto: 'Tú diseñas lo visual desde cero o vía MCP con tu IA. Nosotros ponemos el backend completo.' },
  { inicio: 22.5, fin: 28, texto: 'Página web, taquilla, mapa 3D, programa, accesos y vida del evento. Todo conectado. Eso somos nosotros.' },
  { inicio: 28, fin: 34.5, texto: 'Somos Gestek. El gestor de eventos marca blanca perfecto para tu evento.' },
];

const TARJETAS_PROBLEMA = [
  { titulo: 'Distribución de boletas', detalle: 'Cupos, categorías y precios', rot: '-rotate-2' },
  { titulo: 'Entradas y pagos', detalle: 'Control de compras y registros', rot: 'rotate-2' },
  { titulo: 'Página web propia', detalle: 'Con la identidad de tu marca', rot: 'rotate-1' },
  { titulo: 'Dinamizar actividades', detalle: 'Torneos, charlas y recorridos', rot: '-rotate-1' },
];

const MODULOS_ASISTENTE = [
  'Inscribirse a torneos',
  'Mapa 3D interactivo',
  'Agenda en vivo',
  'Plazoleta POS',
  'Rueda de negocios',
];

const ESLABONES_CADENA = [
  'Página web',
  'Taquilla',
  'Mapa 3D',
  'Programa',
  'Accesos',
  'Vida del evento',
];

const PARTICULAS_ORO = [
  { x: '12%', y: '22%', s: 3, d: '0s' },
  { x: '26%', y: '74%', s: 2, d: '1.4s' },
  { x: '44%', y: '18%', s: 2.5, d: '2.1s' },
  { x: '68%', y: '78%', s: 3, d: '0.8s' },
  { x: '82%', y: '28%', s: 2, d: '1.8s' },
  { x: '91%', y: '62%', s: 2.5, d: '2.7s' },
];

const HITOS_AUDIO = [
  { id: 'a1-inicio', t: 0.05, tipo: 'pop' },
  { id: 'a1-t1', t: 1.9, tipo: 'pop' },
  { id: 'a1-t2', t: 2.4, tipo: 'pop' },
  { id: 'a1-t3', t: 2.9, tipo: 'pop' },
  { id: 'a1-t4', t: 3.4, tipo: 'pop' },
  { id: 'a2-sol', t: 6.55, tipo: 'whoosh' },
  { id: 'a2-con', t: 8.0, tipo: 'pop' },
  { id: 'a3-bol1', t: 10.4, tipo: 'click' },
  { id: 'a3-bol2', t: 11.2, tipo: 'click' },
  { id: 'a3-bol3', t: 12.0, tipo: 'click' },
  { id: 'a3-qr', t: 13.05, tipo: 'qr' },
  { id: 'a3-app', t: 15.25, tipo: 'pop' },
  { id: 'a4-split', t: 18.05, tipo: 'whoosh' },
  { id: 'a5-e0', t: 22.65, tipo: 'eslabon', extra: 0 },
  { id: 'a5-e1', t: 23.3, tipo: 'eslabon', extra: 1 },
  { id: 'a5-e2', t: 23.95, tipo: 'eslabon', extra: 2 },
  { id: 'a5-e3', t: 24.6, tipo: 'eslabon', extra: 3 },
  { id: 'a5-e4', t: 25.25, tipo: 'eslabon', extra: 4 },
  { id: 'a5-e5', t: 25.9, tipo: 'eslabon', extra: 5 },
  { id: 'a6-drop', t: 28.1, tipo: 'caida' },
  { id: 'a6-logo', t: 30.8, tipo: 'logo' },
];

// Matriz 11x11 con 3 marcadores reales de posición de QR
const QR_MATRIZ_11 = [
  [1, 1, 1, 0, 1, 0, 1, 0, 1, 1, 1],
  [1, 0, 1, 0, 0, 1, 0, 0, 1, 0, 1],
  [1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1],
  [0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0],
  [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1],
  [0, 1, 0, 1, 1, 1, 0, 0, 1, 1, 0],
  [1, 1, 0, 0, 1, 0, 1, 1, 0, 1, 1],
  [0, 0, 0, 1, 0, 1, 1, 0, 1, 0, 0],
  [1, 1, 1, 0, 1, 0, 1, 1, 1, 0, 1],
  [1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0],
  [1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1],
];

function QrRealistaSvg({ className = 'w-full h-full' }) {
  return (
    <svg viewBox="0 0 11 11" className={className} role="img" aria-label="Código QR de acceso">
      <rect width="11" height="11" rx="0.8" fill="#FFFFFF" />
      {QR_MATRIZ_11.map((fila, y) =>
        fila.map((celda, x) =>
          celda ? (
            <rect
              key={`${x}-${y}`}
              x={x + 0.1}
              y={y + 0.1}
              width="0.82"
              height="0.82"
              rx="0.16"
              fill="#0E1016"
            />
          ) : null,
        ),
      )}
    </svg>
  );
}

function EslabonMetalicoSvg({ etiqueta, numero, activo = true }) {
  const gradId = `gk-gold-${numero}`;
  return (
    <div className="relative w-full aspect-[1.55/1] flex items-center justify-center">
      <svg viewBox="0 0 160 98" className="w-full h-full overflow-visible" aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={activo ? '#FFF1B8' : '#3C404D'} />
            <stop offset="48%" stopColor={activo ? '#FFDB65' : '#252832'} />
            <stop offset="100%" stopColor={activo ? '#A87914' : '#181A22'} />
          </linearGradient>
        </defs>
        <rect
          x="10"
          y="10"
          width="140"
          height="78"
          rx="39"
          fill="rgba(13,15,22,0.9)"
          stroke={`url(#${gradId})`}
          strokeWidth="12"
        />
        <rect
          x="22"
          y="22"
          width="116"
          height="54"
          rx="27"
          fill="none"
          stroke={activo ? 'rgba(255,241,184,0.45)' : 'rgba(255,255,255,0.08)'}
          strokeWidth="1.5"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center px-3 text-center">
        <span className={`text-[9.5px] font-bold tabular-nums ${activo ? 'text-[#FFDB65]' : 'text-white/35'}`}>
          0{numero}
        </span>
        <span className={`text-[10.5px] sm:text-[11.5px] font-display font-bold leading-tight ${activo ? 'text-white' : 'text-white/35'}`}>
          {etiqueta}
        </span>
      </div>
    </div>
  );
}

function FraseCinetica({ palabras, className = '', pasoMs = 70, delayBaseMs = 0 }) {
  return (
    <span className={`inline-flex flex-wrap items-baseline justify-center gap-x-[0.26em] gap-y-1 ${className}`}>
      {palabras.map((palabra, i) => (
        <span
          key={`${palabra.texto}-${i}`}
          className={`gk-promo-word motion-reduce:animate-none motion-reduce:opacity-100 motion-reduce:transform-none motion-reduce:filter-none ${palabra.clase || ''}`}
          style={{ animationDelay: `${delayBaseMs + i * pasoMs}ms` }}
        >
          {palabra.texto}
        </span>
      ))}
    </span>
  );
}

function FondoOscuroOro({ intensidad = 0.42 }) {
  return (
    <>
      <div
        className="absolute inset-0"
        style={{
          background: 'radial-gradient(circle at 50% 42%, #181B25 0%, #0E1017 50%, #08090D 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="gk-promo-drift-a motion-reduce:animate-none pointer-events-none absolute -top-24 left-[12%] h-72 w-72 sm:h-96 sm:w-96 rounded-full blur-3xl"
        style={{
          opacity: intensidad,
          background: 'radial-gradient(circle, rgba(255,219,101,0.52) 0%, rgba(214,165,38,0) 70%)',
        }}
      />
      <div
        aria-hidden="true"
        className="gk-promo-drift-b motion-reduce:animate-none pointer-events-none absolute -bottom-24 right-[10%] h-80 w-80 sm:h-[420px] sm:w-[420px] rounded-full blur-3xl"
        style={{
          opacity: intensidad * 0.9,
          background: 'radial-gradient(circle, rgba(214,165,38,0.48) 0%, rgba(16,18,25,0) 70%)',
        }}
      />
      {PARTICULAS_ORO.map((p, idx) => (
        <span
          key={idx}
          aria-hidden="true"
          className="gk-promo-float motion-reduce:animate-none pointer-events-none absolute rounded-full bg-[#FFE99E]/55"
          style={{
            left: p.x,
            top: p.y,
            width: `${p.s}px`,
            height: `${p.s}px`,
            animationDelay: p.d,
          }}
        />
      ))}
    </>
  );
}

function EscenaActo1({ tiempo }) {
  const fase = tiempo < 2.0 ? 0 : tiempo < 4.7 ? 1 : 2;
  const visibles = Math.min(4, Math.max(0, Math.floor((tiempo - 1.85) / 0.48) + 1));

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center px-6 sm:px-14 overflow-hidden">
      <div className="relative z-10 w-full max-w-4xl text-center space-y-5 gk-promo-cam-push motion-reduce:animate-none">
        {fase === 0 && (
          <h3 key="p1-a" className="text-[30px] sm:text-[52px] lg:text-[62px] font-display font-bold tracking-[-0.03em] leading-[1.06] text-white">
            <FraseCinetica
              palabras={[
                { texto: '¿Organizando' },
                { texto: 'un' },
                { texto: 'evento?', clase: 'text-[#FFDB65]' },
              ]}
            />
          </h3>
        )}

        {fase === 1 && (
          <div key="p1-b" className="space-y-4">
            <p className="text-[12px] sm:text-[14px] font-bold uppercase tracking-[0.2em] text-[#FFDB65]">
              Demasiadas piezas sueltas
            </p>
            <div className="grid grid-cols-2 gap-3 sm:gap-5 max-w-2xl mx-auto">
              {TARJETAS_PROBLEMA.map((item, idx) => (
                <div
                  key={item.titulo}
                  className={`rounded-2xl border px-4 py-3.5 sm:px-5 sm:py-4 text-left transition-all duration-300 motion-reduce:transition-none ${item.rot} ${
                    idx < visibles
                      ? 'opacity-100 translate-y-0 border-[#FFDB65]/45 bg-[#141721]/92 shadow-[0_18px_40px_rgba(0,0,0,0.5)]'
                      : 'opacity-0 translate-y-5 border-white/10 bg-white/5'
                  }`}
                >
                  <p className="text-[14px] sm:text-[18px] font-display font-bold text-white leading-tight">{item.titulo}</p>
                  <p className="text-[11px] sm:text-[13px] text-[#C8CCD8] mt-1">{item.detalle}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {fase === 2 && (
          <h3 key="p1-c" className="text-[26px] sm:text-[46px] lg:text-[54px] font-display font-bold tracking-[-0.03em] leading-[1.1] text-white">
            <FraseCinetica
              palabras={[
                { texto: 'Sin' },
                { texto: 'forma' },
                { texto: 'clara' },
                { texto: 'de' },
                { texto: 'juntar', clase: 'text-[#FFDB65]' },
                { texto: 'la', clase: 'text-[#FFDB65]' },
                { texto: 'información.', clase: 'text-[#FFDB65]' },
              ]}
              pasoMs={55}
            />
          </h3>
        )}
      </div>
    </div>
  );
}

function EscenaActo2({ tiempo }) {
  const mostrarTodo = tiempo >= 8.0;
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center px-6 sm:px-14 overflow-hidden">
      <div
        aria-hidden="true"
        className="gk-promo-flare motion-reduce:animate-none pointer-events-none absolute h-56 w-56 sm:h-80 sm:w-80 rounded-full"
        style={{ background: 'radial-gradient(circle, rgba(255,219,101,0.45) 0%, rgba(255,219,101,0) 70%)' }}
      />
      <div className="relative z-10 text-center space-y-4 gk-promo-cam-push motion-reduce:animate-none">
        <div className="mx-auto flex items-center justify-center gap-2.5">
          <GestekMark size={26} />
          <span className="text-[13px] sm:text-[15px] font-bold uppercase tracking-[0.22em] text-[#FFE99E]">
            Gestek
          </span>
        </div>
        {!mostrarTodo ? (
          <h3 key="a2-1" className="text-[32px] sm:text-[58px] font-display font-bold tracking-[-0.035em] leading-none text-white">
            <FraseCinetica palabras={[{ texto: 'Tiene' }, { texto: 'la' }, { texto: 'solución.' }]} pasoMs={90} />
          </h3>
        ) : (
          <h3 key="a2-2" className="text-[40px] sm:text-[68px] font-display font-bold tracking-[-0.035em] leading-none">
            <FraseCinetica
              palabras={[
                { texto: 'Todo', clase: 'text-white' },
                { texto: 'conectado.', clase: 'text-[#FFDB65]' },
              ]}
              pasoMs={110}
            />
          </h3>
        )}
      </div>
    </div>
  );
}

function EscenaActo3({ tiempo }) {
  const etapa = tiempo < 12.8 ? 'editar' : tiempo < 15.2 ? 'escanear' : 'dentro';
  const variante = tiempo < 11.2 ? 0 : tiempo < 12.0 ? 1 : 2;
  const etiquetas = ['Acceso General', 'Pase VIP', 'Pase Acceso Total'];
  const cupos = ['250 cupos', '100 cupos', '500 cupos'];
  const modulosVisibles = Math.min(MODULOS_ASISTENTE.length, Math.max(0, Math.floor((tiempo - 15.25) / 0.34) + 1));

  return (
    <div className="absolute inset-0 flex items-center justify-center px-5 sm:px-12 pt-10 pb-14 overflow-hidden">
      {etapa === 'editar' && (
        <div key="a3-edit" className="relative z-10 w-full max-w-3xl grid sm:grid-cols-[1.2fr_0.8fr] gap-5 items-center">
          <div className="relative overflow-hidden rounded-3xl border border-[#FFDB65]/55 bg-gradient-to-br from-[#191C26] via-[#12151D] to-[#0B0C11] p-5 sm:p-7 shadow-[0_28px_70px_rgba(0,0,0,0.68)] space-y-4">
            <div
              aria-hidden="true"
              className="gk-promo-gold-sweep motion-reduce:animate-none pointer-events-none absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-[#FFDB65]/20 to-transparent"
            />
            <div className="relative flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#FFDB65]">Boleta marca blanca</span>
              <span className="rounded-full bg-[#FFDB65]/15 border border-[#FFDB65]/40 px-2.5 py-0.5 text-[10px] font-semibold text-[#FFE99E]">
                En edición
              </span>
            </div>
            <div className="relative rounded-2xl border border-white/10 bg-[#0A0C11]/90 p-4 flex items-center justify-between gap-4">
              <div className="space-y-1 min-w-0">
                <p className="text-[10.5px] text-[#9CA3B5] uppercase tracking-wider">Entrada digital</p>
                <p className="text-[18px] sm:text-[23px] font-display font-bold text-white truncate">
                  {etiquetas[variante]}
                </p>
                <p className="text-[12px] font-semibold text-[#FFDB65] tabular-nums">
                  {cupos[variante]} · QR único
                </p>
              </div>
              <div className="w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-xl overflow-hidden shadow-lg">
                <QrRealistaSvg />
              </div>
            </div>
          </div>

          <div className="hidden sm:flex flex-col gap-2.5 text-left">
            <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-[#FFDB65]">Paso 1 de 3</p>
            <h3 className="text-[28px] font-display font-bold text-white leading-tight">
              Edita la boleta y se genera su QR al instante
            </h3>
            <div className="flex gap-1.5 pt-1">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="h-2 w-10 rounded-full transition-colors duration-200 motion-reduce:transition-none"
                  style={{ backgroundColor: i <= variante ? '#FFDB65' : 'rgba(255,255,255,0.16)' }}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {etapa === 'escanear' && (
        <div key="a3-scan" className="relative z-10 flex flex-col sm:flex-row items-center justify-center gap-7 sm:gap-12">
          <div className="relative w-40 h-40 sm:w-52 sm:h-52 rounded-3xl border-2 border-[#FFDB65] bg-[#0E1016] p-3.5 shadow-[0_0_65px_rgba(255,219,101,0.3)] overflow-hidden">
            <QrRealistaSvg className="w-full h-full rounded-xl" />
            <div className="gk-promo-scan motion-reduce:animate-none absolute inset-x-2 top-3 h-1.5 rounded-full bg-[#FFDB65] shadow-[0_0_18px_#FFDB65]" />
          </div>
          <div className="text-center sm:text-left space-y-2.5 max-w-xs gk-promo-word motion-reduce:animate-none motion-reduce:opacity-100">
            <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-[#FFDB65]">Paso 2 de 3</p>
            <h3 className="text-[28px] sm:text-[36px] font-display font-bold text-white leading-tight">
              Escaneo en puerta
            </h3>
            <span className="inline-flex items-center rounded-full bg-[#FFDB65] text-[#11131A] px-4 py-1 text-[13px] font-bold shadow-[0_8px_24px_rgba(255,219,101,0.35)]">
              Acceso validado
            </span>
          </div>
        </div>
      )}

      {etapa === 'dentro' && (
        <div key="a3-in" className="relative z-10 w-full max-w-3xl grid sm:grid-cols-[0.85fr_1.15fr] gap-6 items-center">
          <div className="mx-auto w-[205px] sm:w-[235px] rounded-[28px] border-2 border-[#FFDB65]/65 bg-[#0D0F15] p-3.5 shadow-[0_28px_70px_rgba(0,0,0,0.7)] space-y-2.5">
            <div className="mx-auto h-1 w-12 rounded-full bg-white/25" aria-hidden="true" />
            <p className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#FFDB65] text-center">Dentro del evento</p>
            <div className="space-y-1.5">
              {MODULOS_ASISTENTE.map((mod, idx) => (
                <div
                  key={mod}
                  className={`rounded-xl border px-3 py-2 text-[11.5px] sm:text-[12.5px] font-semibold transition-all duration-200 motion-reduce:transition-none ${
                    idx < modulosVisibles
                      ? 'opacity-100 translate-x-0 bg-[#1A1E2A] border-[#FFDB65]/40 text-white'
                      : 'opacity-0 translate-x-3 bg-white/5 border-white/10 text-white/40'
                  }`}
                >
                  {mod}
                </div>
              ))}
            </div>
          </div>

          <div className="hidden sm:block text-left space-y-2.5">
            <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-[#FFDB65]">Paso 3 de 3</p>
            <h3 className="text-[30px] font-display font-bold text-white leading-tight">
              El asistente ve solo lo que tu evento activa
            </h3>
            <p className="text-[15px] text-[#C8CCD8]">
              Inscripciones a torneos, mapa 3D, agenda, comida y rueda de negocios.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

function EscenaActo4() {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center px-5 sm:px-12 pt-10 pb-14 overflow-hidden">
      <div className="relative z-10 w-full max-w-4xl space-y-5">
        <div className="grid sm:grid-cols-[1fr_110px_1fr] gap-3 sm:gap-2 items-center">
          <div className="gk-promo-word motion-reduce:animate-none motion-reduce:opacity-100 rounded-3xl border border-[#FFF1B8]/70 bg-gradient-to-br from-[#FFE99E] via-[#FFDB65] to-[#C8961D] text-[#11131A] p-5 sm:p-7 shadow-[0_24px_60px_rgba(255,219,101,0.22)]">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] opacity-80">Frontend y marca</p>
            <h3 className="text-[22px] sm:text-[28px] font-display font-bold leading-tight mt-1">
              Tu diseño visual
            </h3>
            <p className="text-[12.5px] sm:text-[14px] font-medium mt-2 opacity-90">
              Desde cero, en nuestro editor o vía MCP con tu IA de confianza.
            </p>
          </div>

          <div className="hidden sm:flex flex-col items-center justify-center">
            <svg viewBox="0 0 110 36" className="w-full h-9 overflow-visible" aria-hidden="true">
              <line x1="0" y1="18" x2="110" y2="18" stroke="rgba(255,219,101,0.25)" strokeWidth="2.5" />
              <line
                x1="0"
                y1="18"
                x2="110"
                y2="18"
                stroke="#FFDB65"
                strokeWidth="3"
                strokeDasharray="24 96"
                className="gk-promo-pulse-line motion-reduce:animate-none"
              />
              <circle cx="55" cy="18" r="14" fill="#12151E" stroke="#FFDB65" strokeWidth="2" />
              <text x="55" y="21.5" textAnchor="middle" fill="#FFDB65" fontSize="8.5" fontWeight="700">MCP</text>
            </svg>
          </div>

          <div
            className="gk-promo-word motion-reduce:animate-none motion-reduce:opacity-100 rounded-3xl border border-[#FFDB65]/30 bg-[#141720]/95 text-white p-5 sm:p-7 shadow-[0_24px_60px_rgba(0,0,0,0.62)]"
            style={{ animationDelay: '160ms' }}
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#FFDB65]">Backend y operación</p>
            <h3 className="text-[22px] sm:text-[28px] font-display font-bold leading-tight mt-1">
              Nuestra lógica de negocio
            </h3>
            <p className="text-[12.5px] sm:text-[14px] text-[#CFD3DF] mt-2">
              Boletería, pagos, puertas offline, analítica y control en vivo.
            </p>
          </div>
        </div>

        <p
          className="gk-promo-word motion-reduce:animate-none motion-reduce:opacity-100 text-center text-[16px] sm:text-[24px] font-display font-semibold text-white"
          style={{ animationDelay: '300ms' }}
        >
          Tú pones el diseño. <span className="text-[#FFDB65]">Nosotros ponemos el motor completo.</span>
        </p>
      </div>
    </div>
  );
}

function EscenaActo5({ tiempo }) {
  const conectados = Math.min(ESLABONES_CADENA.length, Math.max(0, Math.floor((tiempo - 22.6) / 0.65) + 1));
  const todosListos = conectados >= ESLABONES_CADENA.length;

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center px-5 sm:px-10 pt-10 pb-14 overflow-hidden">
      <div className="relative z-10 w-full max-w-5xl space-y-6 text-center">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 sm:gap-0 items-center">
          {ESLABONES_CADENA.map((nombre, idx) => {
            const visible = idx < conectados;
            return (
              <div
                key={nombre}
                className={`relative sm:-mx-2 transition-all duration-300 motion-reduce:transition-none ${
                  visible
                    ? 'gk-promo-link-snap motion-reduce:animate-none opacity-100'
                    : 'opacity-25 scale-90'
                }`}
                style={{ zIndex: idx + 1 }}
              >
                <EslabonMetalicoSvg etiqueta={nombre} numero={idx + 1} activo={visible} />
              </div>
            );
          })}
        </div>

        {todosListos && (
          <div className="space-y-1.5 gk-promo-word motion-reduce:animate-none motion-reduce:opacity-100">
            <h3 className="text-[32px] sm:text-[54px] font-display font-bold tracking-[-0.03em] leading-none text-[#FFDB65]">
              Todo conectado.
            </h3>
            <p className="text-[17px] sm:text-[26px] font-display font-semibold text-white">
              Eso somos nosotros.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function EscenaActo6({ tiempo }) {
  const faseCaida = tiempo < 29.5;
  const faseUnion = tiempo >= 29.5 && tiempo < 31.2;

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center px-6 sm:px-14 overflow-hidden">
      {faseCaida && (
        <div
          key="a6-drop"
          className="relative z-10 w-full max-w-5xl grid grid-cols-3 sm:grid-cols-6 gap-1 sm:gap-0 gk-promo-chain-drop motion-reduce:animate-none"
        >
          {ESLABONES_CADENA.map((nombre, idx) => (
            <div key={nombre} className="sm:-mx-2">
              <EslabonMetalicoSvg etiqueta={nombre} numero={idx + 1} activo />
            </div>
          ))}
        </div>
      )}

      {faseUnion && (
        <div key="a6-merge" className="relative z-10 flex items-center justify-center h-44 w-72">
          <svg viewBox="0 0 180 96" className="gk-promo-merge-left motion-reduce:animate-none absolute w-40 h-24 overflow-visible" aria-hidden="true">
            <rect x="10" y="10" width="160" height="76" rx="38" fill="none" stroke="#FFDB65" strokeWidth="14" />
          </svg>
          <svg viewBox="0 0 180 96" className="gk-promo-merge-right motion-reduce:animate-none absolute w-40 h-24 overflow-visible" aria-hidden="true">
            <rect x="10" y="10" width="160" height="76" rx="38" fill="none" stroke="#D6A526" strokeWidth="14" />
          </svg>
          <div
            aria-hidden="true"
            className="gk-promo-flare motion-reduce:animate-none pointer-events-none absolute h-32 w-32 rounded-full"
            style={{ background: 'radial-gradient(circle, rgba(255,219,101,0.75) 0%, rgba(255,219,101,0) 70%)' }}
          />
        </div>
      )}

      {!faseCaida && !faseUnion && (
        <div key="a6-final" className="relative z-10 text-center space-y-3.5 sm:space-y-4 max-w-2xl">
          <div className="mx-auto flex h-20 w-20 sm:h-24 sm:w-24 items-center justify-center rounded-3xl bg-[#141721]/95 border border-[#FFDB65]/55 shadow-[0_0_65px_rgba(255,219,101,0.38)] gk-promo-word motion-reduce:animate-none motion-reduce:opacity-100">
            <GestekMark size={60} />
          </div>
          <h3 className="text-[36px] sm:text-[60px] font-display font-bold tracking-[-0.035em] leading-none text-white">
            <FraseCinetica
              palabras={[
                { texto: 'Somos' },
                { texto: 'Gestek', clase: 'text-[#FFDB65]' },
              ]}
              pasoMs={120}
            />
          </h3>
          <p
            className="gk-promo-word motion-reduce:animate-none motion-reduce:opacity-100 text-[15px] sm:text-[21px] font-medium text-[#E5E8F0]"
            style={{ animationDelay: '220ms' }}
          >
            El gestor de eventos marca blanca perfecto para tu evento.
          </p>
        </div>
      )}
    </div>
  );
}

export default function VideoBot() {
  const { t } = useI18n();
  const ref = useRef(null);
  const audioRef = useRef(null);
  const hitosDisparadosRef = useRef(new Set());
  const [cerca, setCerca] = useState(false);
  const [cfg, setCfg] = useState(() => configVideoBot(null, ENV));
  const [jugando, setJugando] = useState(false);
  const [pausado, setPausado] = useState(false);
  const [conSonido, setConSonido] = useState(true);
  const [verSubtitulos, setVerSubtitulos] = useState(true);
  const [tiempo, setTiempo] = useState(0);

  if (!audioRef.current) {
    audioRef.current = crearMotorAudioPromo();
  }

  /* Cerca de la pantalla: a partir de aquí se pide lo demás. */
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (typeof IntersectionObserver === 'undefined') { setCerca(true); return undefined; }
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setCerca(true); obs.disconnect(); } }, { rootMargin: '200px' });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!cerca) return undefined;
    let vivo = true;
    fetch('/video-bot.json', { cache: 'no-cache' })
      .then(r => (r.ok ? r.json() : null))
      .then(j => { if (vivo) setCfg(configVideoBot(j, ENV)); })
      /* Sin archivo o con un JSON roto: queda lo del build, o la portada limpia. */
      .catch(() => {});
    return () => { vivo = false; };
  }, [cerca]);

  useEffect(() => () => { audioRef.current?.detener(); }, []);

  const hayVideo = Boolean(cfg.url);

  /* Reloj ágil de 50 ms con disparo de efectos cinematográficos. */
  useEffect(() => {
    if (!jugando || hayVideo || pausado) return undefined;
    const id = setInterval(() => {
      setTiempo((prev) => {
        const next = prev + 0.05;
        for (const hito of HITOS_AUDIO) {
          if (next >= hito.t && !hitosDisparadosRef.current.has(hito.id)) {
            hitosDisparadosRef.current.add(hito.id);
            audioRef.current?.reproducirEfecto(hito.tipo, hito.extra);
          }
        }
        if (next >= DURACION_PROMO_SEG) {
          setPausado(true);
          audioRef.current?.detener();
          return DURACION_PROMO_SEG;
        }
        return next;
      });
    }, 50);
    return () => clearInterval(id);
  }, [jugando, hayVideo, pausado]);

  const titulo = cfg.titulo || t('Conoce a GESTEK en menos de un minuto');
  const actoActual = ACTOS_PROMO.find((a) => tiempo >= a.inicio && tiempo < a.fin) || ACTOS_PROMO[ACTOS_PROMO.length - 1];
  const subtituloActual = SUBTITULOS_PROMO.find((s) => tiempo >= s.inicio && tiempo < s.fin) || SUBTITULOS_PROMO[SUBTITULOS_PROMO.length - 1];
  const fmtSeg = (s) => `0:${String(Math.floor(s)).padStart(2, '0')}`;

  const sincronizarHitosHasta = (instante) => {
    hitosDisparadosRef.current = new Set(
      HITOS_AUDIO.filter((h) => h.t < instante).map((h) => h.id),
    );
  };

  const iniciarPromo = () => {
    hitosDisparadosRef.current = new Set();
    setTiempo(0);
    setPausado(false);
    setJugando(true);
    if (!hayVideo && conSonido) {
      audioRef.current?.setHabilitado(true);
      audioRef.current?.activar();
    }
  };

  const alternarSonido = () => {
    setConSonido((prev) => {
      const next = !prev;
      audioRef.current?.setHabilitado(next);
      if (next && jugando && !pausado && !hayVideo) audioRef.current?.activar();
      return next;
    });
  };

  const alternarPausa = () => {
    if (tiempo >= DURACION_PROMO_SEG) {
      iniciarPromo();
      return;
    }
    setPausado((prev) => {
      const next = !prev;
      if (next) audioRef.current?.detener();
      else if (conSonido && !hayVideo) audioRef.current?.activar();
      return next;
    });
  };

  const cerrarPromo = () => {
    audioRef.current?.detener();
    setJugando(false);
    setPausado(false);
    setTiempo(0);
  };

  const irAlActo = (acto) => {
    sincronizarHitosHasta(acto.inicio);
    setTiempo(acto.inicio);
    setPausado(false);
    if (conSonido && !hayVideo) audioRef.current?.activar();
  };

  return (
    <section id="video-gestek" data-video-bot aria-labelledby="video-bot-titulo" className="scroll-mt-24 px-4 sm:px-6 lg:px-10 xl:px-14 pb-10 sm:pb-20">
      <div ref={ref} className="w-full">
        <header className="text-center max-w-3xl mx-auto mb-5 sm:mb-8">
          <p className="text-[12px] font-bold uppercase tracking-widest text-primary mb-2">
            Video promocional · 34 segundos
          </p>
          <h2 id="video-bot-titulo" className="text-2xl sm:text-3xl lg:text-4xl font-bold font-display tracking-tight text-text-1 leading-tight">
            {titulo}
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-text-2">
            {cfg.texto || t('De la boleta al QR, de la puerta al asistente y de tu diseño visual a toda la lógica de negocio.')}
          </p>
        </header>

        <div className="relative w-full max-h-[78vh] aspect-video mx-auto rounded-3xl overflow-hidden border border-[#FFDB65]/30 bg-[#08090D] shadow-[0_24px_75px_-20px_rgba(0,0,0,0.75)]">
          {hayVideo && jugando ? (
            <video
              className="absolute inset-0 h-full w-full bg-black"
              controls autoPlay playsInline preload="metadata"
              poster={cfg.poster || undefined}
              aria-label={titulo}
            >
              <source src={cfg.url} />
              {cfg.subtitulos && <track kind="subtitles" srcLang="es" label="Español" src={cfg.subtitulos} default />}
              {t('Tu navegador no puede reproducir este video.')}
            </video>
          ) : !hayVideo && jugando ? (
            <div className="absolute inset-0">
              <FondoOscuroOro intensidad={actoActual.id === 2 || actoActual.id === 6 ? 0.62 : 0.4} />

              <div className="relative h-full w-full">
                <div className={`absolute inset-0 transition-opacity duration-500 motion-reduce:transition-none ${actoActual.id === 1 ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
                  {actoActual.id === 1 && <EscenaActo1 tiempo={tiempo} />}
                </div>
                <div className={`absolute inset-0 transition-opacity duration-500 motion-reduce:transition-none ${actoActual.id === 2 ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
                  {actoActual.id === 2 && <EscenaActo2 tiempo={tiempo} />}
                </div>
                <div className={`absolute inset-0 transition-opacity duration-500 motion-reduce:transition-none ${actoActual.id === 3 ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
                  {actoActual.id === 3 && <EscenaActo3 tiempo={tiempo} />}
                </div>
                <div className={`absolute inset-0 transition-opacity duration-500 motion-reduce:transition-none ${actoActual.id === 4 ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
                  {actoActual.id === 4 && <EscenaActo4 />}
                </div>
                <div className={`absolute inset-0 transition-opacity duration-500 motion-reduce:transition-none ${actoActual.id === 5 ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
                  {actoActual.id === 5 && <EscenaActo5 tiempo={tiempo} />}
                </div>
                <div className={`absolute inset-0 transition-opacity duration-500 motion-reduce:transition-none ${actoActual.id === 6 ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}>
                  {actoActual.id === 6 && <EscenaActo6 tiempo={tiempo} />}
                </div>
              </div>

              {/* Cabecera discreta del reproductor */}
              <div className="absolute top-3 left-3.5 right-3.5 z-20 flex items-center justify-between gap-2 flex-wrap">
                <span className="inline-flex items-center gap-2 rounded-full bg-black/60 backdrop-blur-md border border-[#FFDB65]/30 px-3 py-1 text-[11px] sm:text-[12px] font-semibold text-[#FFDB65]">
                  <GestekMark size={15} />
                  <span>Somos Gestek · {fmtSeg(tiempo)} de 0:34</span>
                </span>

                <div className="flex items-center gap-1.5 flex-wrap">
                  <button
                    type="button"
                    onClick={alternarSonido}
                    aria-pressed={conSonido}
                    className={`rounded-full backdrop-blur-md border px-2.5 sm:px-3 py-1 text-[11px] sm:text-[12px] font-semibold transition-colors motion-reduce:transition-none ${
                      conSonido
                        ? 'bg-[#FFDB65] text-[#11131A] border-[#FFDB65]'
                        : 'bg-black/60 text-white border-white/20 hover:bg-black/80'
                    }`}
                  >
                    {conSonido ? 'Sonido: Sí' : 'Sonido: No'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setVerSubtitulos((v) => !v)}
                    aria-pressed={verSubtitulos}
                    className={`rounded-full backdrop-blur-md border px-2.5 sm:px-3 py-1 text-[11px] sm:text-[12px] font-semibold transition-colors motion-reduce:transition-none ${
                      verSubtitulos
                        ? 'bg-white text-[#11131A] border-white'
                        : 'bg-black/60 text-white border-white/20 hover:bg-black/80'
                    }`}
                  >
                    Subtítulos
                  </button>
                  <button
                    type="button"
                    onClick={alternarPausa}
                    className="rounded-full bg-black/60 backdrop-blur-md border border-white/20 px-2.5 sm:px-3 py-1 text-[11px] sm:text-[12px] font-semibold text-white hover:bg-black/80 transition-colors motion-reduce:transition-none"
                  >
                    {tiempo >= DURACION_PROMO_SEG ? 'Repetir' : (pausado ? 'Continuar' : 'Pausar')}
                  </button>
                  <button
                    type="button"
                    onClick={cerrarPromo}
                    className="rounded-full bg-black/60 backdrop-blur-md border border-white/20 px-2.5 sm:px-3 py-1 text-[11px] sm:text-[12px] font-semibold text-white hover:bg-black/80 transition-colors motion-reduce:transition-none"
                  >
                    Cerrar
                  </button>
                </div>
              </div>

              {/* Subtítulo sincronizado */}
              {verSubtitulos && (
                <div className="pointer-events-none absolute inset-x-4 bottom-12 sm:bottom-13 z-20 flex justify-center">
                  <p className="rounded-xl bg-black/80 backdrop-blur-md border border-[#FFDB65]/20 px-3.5 py-1.5 text-[11.5px] sm:text-[13.5px] text-white/95 text-center max-w-2xl leading-snug">
                    {subtituloActual.texto}
                  </p>
                </div>
              )}

              {/* Barra inferior interactiva de 6 actos */}
              <div className="absolute inset-x-3.5 bottom-2.5 z-20 grid grid-cols-6 gap-1.5 sm:gap-2">
                {ACTOS_PROMO.map((acto) => {
                  const durActo = acto.fin - acto.inicio;
                  const avance = tiempo >= acto.fin
                    ? 100
                    : tiempo <= acto.inicio
                      ? 0
                      : Math.round(((tiempo - acto.inicio) / durActo) * 100);
                  const activo = actoActual.id === acto.id;
                  return (
                    <button
                      key={acto.id}
                      type="button"
                      onClick={() => irAlActo(acto)}
                      aria-label={`Ir a ${acto.etiqueta}`}
                      className="group text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#FFDB65] rounded-md"
                    >
                      <span className={`hidden sm:block text-[10px] font-semibold mb-1 truncate transition-colors motion-reduce:transition-none ${
                        activo ? 'text-[#FFDB65]' : 'text-white/55 group-hover:text-white'
                      }`}>
                        {acto.etiqueta}
                      </span>
                      <span className="block h-1.5 w-full rounded-full overflow-hidden bg-white/20">
                        <span
                          className="block h-full rounded-full bg-[#FFDB65] transition-all duration-75 motion-reduce:transition-none"
                          style={{ width: `${avance}%` }}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="absolute inset-0">
              <FondoOscuroOro intensidad={0.5} />
              {cerca && cfg.poster && (
                <img
                  src={cfg.poster}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover opacity-20 mix-blend-luminosity"
                />
              )}
              {cerca && !cfg.poster && (
                <img
                  src="/destacados/festech/01-ibague-latidos-de-futuro.webp"
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover opacity-[0.06] grayscale"
                />
              )}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 gap-4 sm:gap-5">
                <div className="flex items-center gap-2.5 rounded-full border border-[#FFDB65]/35 bg-black/55 backdrop-blur-md px-3.5 py-1 text-[11.5px] font-semibold text-[#FFDB65]">
                  <GestekMark size={16} />
                  <span>Gestor de eventos marca blanca</span>
                </div>
                <button
                  type="button"
                  onClick={iniciarPromo}
                  aria-label={t('Ver el video')}
                  className="h-16 w-16 sm:h-20 sm:w-20 rounded-full bg-[#FFDB65] text-[#11131A] shadow-[0_14px_45px_rgba(255,219,101,0.42)] flex items-center justify-center
                             hover:scale-105 transition-transform motion-reduce:transition-none motion-reduce:hover:scale-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFDB65]"
                >
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
                </button>
                <span className="text-xs sm:text-sm text-white/95 bg-black/60 backdrop-blur-md border border-white/15 rounded-full px-4 py-1.5 font-medium">
                  {hayVideo ? t('Con subtítulos · el sonido empieza al darle play') : t('Reproducir promo · 0:34 con sonido y subtítulos')}
                </span>
                <div className="hidden md:flex items-center gap-2.5 text-[11.5px] font-medium text-[#D6DAE6]">
                  {ACTOS_PROMO.map((acto, idx) => (
                    <span key={acto.id} className="inline-flex items-center gap-2.5">
                      {idx > 0 && <span className="h-1 w-1 rounded-full bg-[#FFDB65]/70" aria-hidden="true" />}
                      <span>{acto.etiqueta}</span>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
