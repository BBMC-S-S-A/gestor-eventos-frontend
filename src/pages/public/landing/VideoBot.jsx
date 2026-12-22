/* El hueco de video de la portada: Conoce a GESTEK en menos de un minuto (42 s).
 *
 * Va justo después de la sección Problema en LandingHomePage.
 *
 *   · Carga diferida via IntersectionObserver + fetch('/video-bot.json').
 *   · Sin reproducción automática: arranca sólo con el toque de quien lo pulsa.
 *   · Si public/video-bot.json trae una URL MP4 real, reproduce video con subtítulos.
 *   · Si aún no se ha subido un MP4 externo, al pulsar play reproduce la promo
 *     interactiva en 4 actos con fondos mesh orgánicos, tipografía cinética,
 *     puente editorial en portátil y teléfono, y tablero Bento flotante. */

import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '../../../context/I18nContext.jsx';
import { configVideoBot } from '../../../lib/videoBot.js';
import GestekMark from '../../../components/layout/GestekMark.jsx';

const ENV = {
  url: import.meta.env.VITE_VIDEO_BOT_URL,
  poster: import.meta.env.VITE_VIDEO_BOT_POSTER,
  subtitulos: import.meta.env.VITE_VIDEO_BOT_SUBTITULOS,
};

const DURACION_PROMO_SEG = 42;

const ACTOS_PROMO = [
  { id: 1, etiqueta: '1. El caos', inicio: 0, fin: 9 },
  { id: 2, etiqueta: '2. En campo', inicio: 9, fin: 19 },
  { id: 3, etiqueta: '3. Conectado', inicio: 19, fin: 28 },
  { id: 4, etiqueta: '4. Gestek', inicio: 28, fin: 42 },
];

const SUBTITULOS_PROMO = [
  { inicio: 0, fin: 4.5, texto: 'Organizar un evento no debería obligarte a saltar entre diez hojas y chats sueltos.' },
  { inicio: 4.5, fin: 9, texto: 'Cuando cada puerta, stand y boleta va por su lado, todo se vuelve un caos.' },
  { inicio: 9, fin: 19, texto: 'Lleva tu operación del escritorio al recinto real con diseño marca blanca y pases QR.' },
  { inicio: 19, fin: 23.5, texto: 'Con Gestek, todo queda conectado en una sola plataforma en tiempo real.' },
  { inicio: 23.5, fin: 28, texto: 'Boletería propia, puerta QR sin señal, mapa 3D y 2D, plazoleta POS y tu equipo.' },
  { inicio: 28, fin: 37.5, texto: 'Mira ingresos, ocupación por zona, conversión y tus 6 eslabones desde un tablero Bento.' },
  { inicio: 37.5, fin: 42.5, texto: 'Tu marca. Tu evento. Probado en Festech Ibagué y Festech Honda.' },
];

const PILARES_ACTO_3 = [
  'Boletería marca blanca',
  'Puerta QR sin señal',
  'Mapa 3D y 2D',
  'Plazoleta POS y equipo',
];

function FraseCinetica({ palabras, className = '', pasoMs = 110, delayBaseMs = 0 }) {
  return (
    <span className={`inline-flex flex-wrap items-baseline justify-center gap-x-[0.28em] gap-y-1 ${className}`}>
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

function EscenaActo1({ tiempo }) {
  const fase2 = tiempo >= 4.5;
  return (
    <div
      className="absolute inset-0 flex items-center justify-center px-6 sm:px-14 overflow-hidden transition-opacity duration-700 motion-reduce:transition-none"
      style={{
        background: 'linear-gradient(135deg, #E9F0EB 0%, #D4E4DA 48%, #F6F1DF 100%)',
      }}
    >
      <div
        aria-hidden="true"
        className="gk-promo-drift-a motion-reduce:animate-none pointer-events-none absolute -top-24 -left-16 h-80 w-80 rounded-full opacity-75 blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(167,214,186,0.9) 0%, rgba(233,240,235,0) 70%)' }}
      />
      <div
        aria-hidden="true"
        className="gk-promo-drift-b motion-reduce:animate-none pointer-events-none absolute -bottom-24 -right-10 h-96 w-96 rounded-full opacity-80 blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(255,219,101,0.65) 0%, rgba(246,241,223,0) 70%)' }}
      />
      <div className="relative z-10 max-w-2xl text-center">
        {!fase2 ? (
          <div key="a1-f1" className="space-y-3">
            <h3 className="text-[26px] sm:text-[42px] md:text-[48px] font-display font-semibold tracking-[-0.03em] leading-[1.1] text-[#14201B]">
              <FraseCinetica
                palabras={[
                  { texto: 'Organizar' },
                  { texto: 'un' },
                  { texto: 'evento...' },
                ]}
              />
            </h3>
          </div>
        ) : (
          <div key="a1-f2" className="space-y-3">
            <h3 className="text-[24px] sm:text-[38px] md:text-[44px] font-display font-semibold tracking-[-0.03em] leading-[1.14] text-[#14201B]">
              <FraseCinetica
                palabras={[
                  { texto: '...no' },
                  { texto: 'debería' },
                  { texto: 'sentirse' },
                  { texto: 'como' },
                  { texto: 'un' },
                  { texto: 'caos.', clase: 'text-[#176447]' },
                ]}
                pasoMs={95}
              />
            </h3>
          </div>
        )}
      </div>
    </div>
  );
}

function EscenaActo2() {
  return (
    <div
      className="absolute inset-0 flex flex-col items-center justify-center px-5 sm:px-10 pb-16 pt-12 overflow-hidden"
      style={{
        background: 'linear-gradient(140deg, #EFE5D5 0%, #DFCEB4 50%, #CBB79B 100%)',
      }}
    >
      <div
        aria-hidden="true"
        className="gk-promo-drift-a motion-reduce:animate-none pointer-events-none absolute top-6 left-10 h-56 w-56 rounded-full bg-[#FFF7E3]/70 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="gk-promo-drift-b motion-reduce:animate-none pointer-events-none absolute bottom-10 right-8 h-64 w-64 rounded-full bg-[#9FC5B2]/45 blur-3xl"
      />

      <div className="relative z-10 w-full max-w-[600px] flex items-end justify-center gap-3 sm:gap-5 gk-promo-float motion-reduce:animate-none">
        {/* Maqueta minimalista de portátil */}
        <div className="w-[78%] sm:w-[76%] flex flex-col items-center">
          <div className="relative w-full rounded-t-[14px] sm:rounded-t-[18px] bg-[#16181D] p-[5px] sm:p-[7px] shadow-[0_24px_60px_-15px_rgba(20,20,23,0.55)] border border-white/15">
            <div className="mx-auto mb-1 h-[4px] w-10 rounded-full bg-[#0A0B0D]" aria-hidden="true" />
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[8px] sm:rounded-[10px] bg-[#0B1210]">
              <img
                src="/destacados/festech/01-ibague-latidos-de-futuro.webp"
                alt="Operación real de Festech Ibagué en Gestek"
                loading="lazy"
                className="h-full w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#071812]/85 via-transparent to-[#071812]/25" />
              <div className="absolute top-2 left-2.5 inline-flex items-center gap-1.5 rounded-full bg-black/55 backdrop-blur-md px-2 py-0.5 text-[9px] sm:text-[10px] font-semibold text-white">
                <span className="h-1.5 w-1.5 rounded-full bg-[#34D399]" />
                Recinto en vivo
              </div>
              <div className="absolute bottom-2 left-2.5 right-2.5 flex items-end justify-between text-white">
                <div>
                  <p className="text-[9px] sm:text-[10px] font-medium text-[#FFDB65]">Festech Ibagué</p>
                  <p className="text-[11px] sm:text-[13px] font-semibold leading-tight">7.420 ingresos controlados</p>
                </div>
                <span className="hidden sm:inline-block rounded-full bg-white/20 backdrop-blur px-2 py-0.5 text-[9px] font-semibold">
                  2 puertas
                </span>
              </div>
            </div>
          </div>
          <div className="h-[8px] sm:h-[10px] w-[112%] rounded-b-[10px] bg-gradient-to-b from-[#3A3D45] via-[#22242A] to-[#141519] shadow-[0_14px_26px_rgba(20,20,23,0.4)]" />
        </div>

        {/* Teléfono lateral con pase QR activo */}
        <div className="w-[24%] sm:w-[21%] rounded-[16px] sm:rounded-[22px] bg-[#15171C] p-[4px] sm:p-[5px] shadow-[0_20px_45px_-10px_rgba(20,20,23,0.6)] border border-white/20">
          <div className="rounded-[12px] sm:rounded-[17px] bg-[#0B1F18] px-2 py-2.5 sm:py-3 flex flex-col items-center gap-1.5 text-center">
            <span className="h-1 w-6 rounded-full bg-white/25" aria-hidden="true" />
            <span className="text-[8px] sm:text-[9px] font-semibold text-[#FFDB65] tracking-tight">Pase QR</span>
            <div className="w-full max-w-[54px] aspect-square rounded-lg bg-white p-1.5 grid grid-cols-3 gap-[2px]">
              <span className="rounded-[1px] bg-[#141417]" />
              <span className="rounded-[1px] bg-transparent" />
              <span className="rounded-[1px] bg-[#141417]" />
              <span className="rounded-[1px] bg-[#141417]" />
              <span className="rounded-[1px] bg-[#141417]" />
              <span className="rounded-[1px] bg-transparent" />
              <span className="rounded-[1px] bg-transparent" />
              <span className="rounded-[1px] bg-[#141417]" />
              <span className="rounded-[1px] bg-[#141417]" />
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#34D399]/20 px-1.5 py-0.5 text-[7px] sm:text-[8px] font-semibold text-[#6EE7B7]">
              Validado
            </span>
          </div>
        </div>
      </div>

      <p className="relative z-10 mt-4 sm:mt-5 rounded-full bg-[#181614]/80 backdrop-blur-md px-3.5 py-1 text-[11px] sm:text-[13px] font-medium text-[#FBF8F1] gk-promo-word motion-reduce:animate-none motion-reduce:opacity-100">
        De la planeación al recinto en vivo
      </p>
    </div>
  );
}

function EscenaActo3({ tiempo }) {
  const mostrarPilares = tiempo >= 23.5;
  return (
    <div
      className="absolute inset-0 flex flex-col items-center justify-center px-6 sm:px-14 overflow-hidden"
      style={{
        background: 'linear-gradient(135deg, #07231A 0%, #104F3A 52%, #0E1E19 100%)',
      }}
    >
      <div
        aria-hidden="true"
        className="gk-promo-drift-a motion-reduce:animate-none pointer-events-none absolute -top-20 right-4 h-80 w-80 rounded-full opacity-55 blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(255,219,101,0.55) 0%, rgba(16,79,58,0) 70%)' }}
      />
      <div
        aria-hidden="true"
        className="gk-promo-drift-b motion-reduce:animate-none pointer-events-none absolute -bottom-24 -left-10 h-96 w-96 rounded-full opacity-60 blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(52,211,153,0.48) 0%, rgba(7,35,26,0) 70%)' }}
      />

      <div className="relative z-10 text-center space-y-5">
        <h3 className="text-[34px] sm:text-[54px] md:text-[62px] font-display font-semibold tracking-[-0.035em] leading-none">
          <FraseCinetica
            palabras={[
              { texto: 'Todo', clase: 'text-[#E7F5EE]' },
              { texto: 'conectado.', clase: 'text-[#FFDB65]' },
            ]}
            pasoMs={180}
          />
        </h3>

        {mostrarPilares && (
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-2.5 max-w-xl mx-auto">
            {PILARES_ACTO_3.map((pilar, idx) => (
              <span
                key={pilar}
                className="gk-promo-word motion-reduce:animate-none motion-reduce:opacity-100 rounded-full border border-white/20 bg-white/10 backdrop-blur-md px-3 sm:px-4 py-1 sm:py-1.5 text-[11px] sm:text-[13px] font-medium text-[#F4FBF7]"
                style={{ animationDelay: `${idx * 100}ms` }}
              >
                {pilar}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function EscenaActo4({ tiempo }) {
  const mostrarCierre = tiempo >= 37.5;
  const progresoBento = Math.min(1, Math.max(0, (tiempo - 28) / 2.2));
  const anilloCirc = 2 * Math.PI * 24;
  const anilloOffset = anilloCirc * (1 - 0.88 * Math.min(1, Math.max(0.18, progresoBento)));
  const ingresosAnim = Math.round(7420 * Math.min(1, Math.max(0.25, progresoBento)));

  return (
    <div
      className="absolute inset-0 flex items-center justify-center px-4 sm:px-10 pt-10 pb-14 overflow-hidden"
      style={{
        background: 'linear-gradient(135deg, #07231A 0%, #11533D 48%, #0C1B16 100%)',
      }}
    >
      <div
        aria-hidden="true"
        className="gk-promo-drift-a motion-reduce:animate-none pointer-events-none absolute -top-24 -left-16 h-80 w-80 rounded-full opacity-55 blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(52,211,153,0.5) 0%, rgba(7,35,26,0) 70%)' }}
      />
      <div
        aria-hidden="true"
        className="gk-promo-drift-b motion-reduce:animate-none pointer-events-none absolute -bottom-24 right-0 h-96 w-96 rounded-full opacity-55 blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(255,219,101,0.55) 0%, rgba(16,79,58,0) 70%)' }}
      />

      {!mostrarCierre ? (
        <div
          key="a4-bento"
          className="relative z-10 w-full max-w-[650px] gk-promo-float motion-reduce:animate-none gk-promo-word motion-reduce:opacity-100 rounded-2xl bg-white/90 backdrop-blur-2xl shadow-[0_32px_80px_-20px_rgba(4,18,13,0.65)] border border-white/70 p-2.5 sm:p-3.5 text-[#14201B]"
        >
          <div className="flex gap-2.5 sm:gap-3">
            {/* Mini riel izquierdo */}
            <div className="hidden sm:flex flex-col items-center gap-2 rounded-xl bg-[#EBF3EE]/90 border border-[#14201B]/5 p-1.5 w-9 shrink-0">
              <span className="h-6 w-6 rounded-lg bg-[#14201B] text-[#FFDB65] flex items-center justify-center">
                <GestekMark size={14} />
              </span>
              {[0, 1, 2].map((dot) => (
                <span
                  key={dot}
                  className={`h-5 w-5 rounded-full border ${dot === 0 ? 'bg-[#10B981]/20 border-[#10B981]/50' : 'bg-white/80 border-[#14201B]/10'}`}
                />
              ))}
            </div>

            {/* Cuerpo Bento */}
            <div className="flex-1 min-w-0 space-y-2 sm:space-y-2.5">
              <div className="flex items-center justify-between gap-2 px-0.5">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="sm:hidden shrink-0"><GestekMark size={18} /></span>
                  <div className="min-w-0">
                    <p className="text-[12px] sm:text-[13.5px] font-display font-bold leading-none text-[#111C17]">Gestek</p>
                    <p className="text-[9px] sm:text-[10px] text-[#4B6156] truncate mt-0.5">SOFA y Festech 2026 · En vivo</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-[#10B981]/15 border border-[#10B981]/30 px-2 py-0.5 text-[9px] sm:text-[10px] font-semibold text-[#0B6A4A] shrink-0">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                  En línea
                </span>
              </div>

              {/* Fila superior Bento */}
              <div className="grid grid-cols-3 gap-2">
                {/* Ingresos hoy + anillo */}
                <div className="rounded-xl bg-white/85 border border-[#14201B]/8 p-2 sm:p-2.5 flex items-center justify-between gap-1.5">
                  <div className="min-w-0">
                    <p className="text-[8.5px] sm:text-[9.5px] font-medium text-[#52695E]">Ingresos hoy</p>
                    <p className="text-[14px] sm:text-[20px] font-display font-bold tracking-tight text-[#111C17] tabular-nums leading-tight mt-0.5">
                      {ingresosAnim.toLocaleString('es-CO')}
                    </p>
                    <p className="text-[8px] sm:text-[9px] font-semibold text-[#0E7A56] mt-0.5">88% aforo</p>
                  </div>
                  <svg className="h-9 w-9 sm:h-12 sm:w-12 shrink-0 -rotate-90" viewBox="0 0 60 60" aria-hidden="true">
                    <circle cx="30" cy="30" r="24" fill="none" stroke="#E4ECE7" strokeWidth="6" />
                    <circle
                      cx="30" cy="30" r="24" fill="none" stroke="#10B981" strokeWidth="6" strokeLinecap="round"
                      strokeDasharray={anilloCirc}
                      strokeDashoffset={anilloOffset}
                      className="transition-all duration-300 motion-reduce:transition-none"
                    />
                  </svg>
                </div>

                {/* Puertas activas */}
                <div className="rounded-xl bg-white/85 border border-[#14201B]/8 p-2 sm:p-2.5 flex flex-col justify-between">
                  <p className="text-[8.5px] sm:text-[9.5px] font-medium text-[#52695E]">Puertas activas</p>
                  <p className="text-[16px] sm:text-[22px] font-display font-bold text-[#111C17] leading-tight">2</p>
                  <span className="inline-flex w-fit items-center rounded-full bg-[#FFDB65]/40 px-1.5 py-0.5 text-[7.5px] sm:text-[8.5px] font-semibold text-[#5C4300]">
                    Offline listo
                  </span>
                </div>

                {/* Conversión + arco */}
                <div className="rounded-xl bg-white/85 border border-[#14201B]/8 p-2 sm:p-2.5 flex flex-col justify-between overflow-hidden">
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-[8.5px] sm:text-[9.5px] font-medium text-[#52695E]">Conversión</p>
                    <p className="text-[10px] sm:text-[12px] font-display font-bold text-[#0E7A56]">94%</p>
                  </div>
                  <svg className="w-full h-7 sm:h-9" viewBox="0 0 120 44" aria-hidden="true">
                    <path d="M10 38 A50 50 0 0 1 110 38" fill="none" stroke="#E4ECE7" strokeWidth="7" strokeLinecap="round" />
                    <path d="M10 38 A50 50 0 0 1 104 26" fill="none" stroke="#10B981" strokeWidth="7" strokeLinecap="round" />
                  </svg>
                </div>
              </div>

              {/* Fila inferior Bento */}
              <div className="grid grid-cols-[1.55fr_1fr] gap-2">
                {/* Cadena del evento + onda POS */}
                <div className="rounded-xl bg-white/85 border border-[#14201B]/8 p-2 sm:p-2.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[9px] sm:text-[10.5px] font-semibold text-[#14201B]">Cadena del evento</p>
                    <span className="text-[8px] sm:text-[9px] font-semibold text-[#7A5900] bg-[#FFDB65]/35 rounded-full px-1.5 py-0.5">
                      6 de 6 listos
                    </span>
                  </div>
                  <div className="grid grid-cols-6 gap-1">
                    {[0, 1, 2, 3, 4, 5].map((eslabon) => (
                      <span
                        key={eslabon}
                        className="h-2.5 sm:h-3 rounded-full bg-gradient-to-r from-[#E2B233] to-[#FFDB65] border border-[#C6931B]/40"
                      />
                    ))}
                  </div>
                  <svg className="w-full h-7 sm:h-9" viewBox="0 0 220 40" preserveAspectRatio="none" aria-hidden="true">
                    <path d="M0 30 Q 32 10, 62 24 T 124 14 T 186 20 T 220 8 L 220 40 L 0 40 Z" fill="rgba(16,185,129,0.16)" />
                    <path d="M0 30 Q 32 10, 62 24 T 124 14 T 186 20 T 220 8" fill="none" stroke="#10B981" strokeWidth="2.5" strokeLinecap="round" />
                  </svg>
                </div>

                {/* Resumen anillos concéntricos */}
                <div className="rounded-xl bg-white/85 border border-[#14201B]/8 p-2 sm:p-2.5 flex items-center justify-between gap-2">
                  <div className="space-y-1 min-w-0">
                    <p className="text-[9px] sm:text-[10.5px] font-semibold text-[#14201B]">Resumen</p>
                    <div className="space-y-0.5 text-[7.5px] sm:text-[8.5px] text-[#4B6156]">
                      <p className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />Boletas</p>
                      <p className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-[#E2B233]" />Mapa 3D</p>
                      <p className="flex items-center gap-1"><span className="h-1.5 w-1.5 rounded-full bg-[#14201B]" />POS</p>
                    </div>
                  </div>
                  <svg className="h-12 w-12 sm:h-16 sm:w-16 shrink-0" viewBox="0 0 70 70" aria-hidden="true">
                    <circle cx="35" cy="35" r="28" fill="none" stroke="#E4ECE7" strokeWidth="5" />
                    <circle cx="35" cy="35" r="28" fill="none" stroke="#10B981" strokeWidth="5" strokeLinecap="round" strokeDasharray="130 180" transform="rotate(-90 35 35)" />
                    <circle cx="35" cy="35" r="20" fill="none" stroke="#E4ECE7" strokeWidth="5" />
                    <circle cx="35" cy="35" r="20" fill="none" stroke="#E2B233" strokeWidth="5" strokeLinecap="round" strokeDasharray="96 130" transform="rotate(-90 35 35)" />
                    <circle cx="35" cy="35" r="12" fill="none" stroke="#E4ECE7" strokeWidth="5" />
                    <circle cx="35" cy="35" r="12" fill="none" stroke="#14201B" strokeWidth="5" strokeLinecap="round" strokeDasharray="58 80" transform="rotate(-90 35 35)" />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div key="a4-cierre" className="relative z-10 text-center space-y-3 sm:space-y-4 max-w-xl px-4">
          <div className="mx-auto flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl bg-white/10 border border-white/20 backdrop-blur-md gk-promo-word motion-reduce:animate-none motion-reduce:opacity-100">
            <GestekMark size={30} />
          </div>
          <h3 className="text-[28px] sm:text-[46px] font-display font-semibold tracking-[-0.03em] leading-[1.08] text-white">
            <FraseCinetica
              palabras={[
                { texto: 'Tu' },
                { texto: 'marca.' },
                { texto: 'Tu', clase: 'text-[#FFDB65]' },
                { texto: 'evento.', clase: 'text-[#FFDB65]' },
              ]}
              pasoMs={120}
            />
          </h3>
          <p className="text-[12.5px] sm:text-[15px] text-[#DCEEE5] gk-promo-word motion-reduce:animate-none motion-reduce:opacity-100" style={{ animationDelay: '320ms' }}>
            Probado en Festech Ibagué y Festech Honda
          </p>
          <div className="pt-1 flex items-center justify-center gap-2.5 flex-wrap gk-promo-word motion-reduce:animate-none motion-reduce:opacity-100" style={{ animationDelay: '460ms' }}>
            <Link to="/cotizar" className="rounded-full bg-[#FFDB65] text-[#141417] px-4 py-1.5 sm:px-5 sm:py-2 text-[12.5px] sm:text-[13.5px] font-bold hover:brightness-105 transition">
              Cotiza tu evento
            </Link>
            <Link to="/register" className="rounded-full bg-white text-[#141417] px-4 py-1.5 sm:px-5 sm:py-2 text-[12.5px] sm:text-[13.5px] font-bold hover:bg-white/90 transition">
              Empieza gratis
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export default function VideoBot() {
  const { t } = useI18n();
  const ref = useRef(null);
  const [cerca, setCerca] = useState(false);
  const [cfg, setCfg] = useState(() => configVideoBot(null, ENV));
  const [jugando, setJugando] = useState(false);
  const [pausado, setPausado] = useState(false);
  const [verSubtitulos, setVerSubtitulos] = useState(true);
  const [tiempo, setTiempo] = useState(0);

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

  const hayVideo = Boolean(cfg.url);

  /* Reloj fluido de 100 ms para los 4 actos cuando aún no hay MP4 externo. */
  useEffect(() => {
    if (!jugando || hayVideo || pausado) return undefined;
    const id = setInterval(() => {
      setTiempo((prev) => {
        if (prev + 0.1 >= DURACION_PROMO_SEG) {
          setPausado(true);
          return DURACION_PROMO_SEG;
        }
        return prev + 0.1;
      });
    }, 100);
    return () => clearInterval(id);
  }, [jugando, hayVideo, pausado]);

  const titulo = cfg.titulo || t('Conoce a GESTEK en menos de un minuto');
  const actoActual = ACTOS_PROMO.find((a) => tiempo >= a.inicio && tiempo < a.fin) || ACTOS_PROMO[ACTOS_PROMO.length - 1];
  const subtituloActual = SUBTITULOS_PROMO.find((s) => tiempo >= s.inicio && tiempo < s.fin) || SUBTITULOS_PROMO[SUBTITULOS_PROMO.length - 1];
  const fmtSeg = (s) => `0:${String(Math.floor(s)).padStart(2, '0')}`;
  const esFondoClaro = actoActual.id === 1 || actoActual.id === 2;

  const iniciarPromo = () => {
    setTiempo(0);
    setPausado(false);
    setJugando(true);
  };

  const irAlActo = (acto) => {
    setTiempo(acto.inicio);
    setPausado(false);
  };

  return (
    <section id="video-gestek" data-video-bot aria-labelledby="video-bot-titulo" className="scroll-mt-24 px-4 sm:px-8 pb-10 sm:pb-20">
      <div ref={ref} className="max-w-5xl mx-auto">
        <header className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
          <p className="text-[12px] font-bold uppercase tracking-widest text-primary mb-2">
            Video promocional · 42 segundos
          </p>
          <h2 id="video-bot-titulo" className="text-2xl sm:text-3xl font-bold font-display tracking-tight text-text-1 leading-tight">
            {titulo}
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-text-2">
            {cfg.texto || t('Un recorrido en cuatro actos por el problema real, el recinto en vivo, la conexión total y el tablero Bento de Gestek.')}
          </p>
        </header>

        <div className="relative aspect-video rounded-3xl overflow-hidden border border-border-2 bg-[#082018] shadow-card-hover">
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
              {actoActual.id === 1 && <EscenaActo1 tiempo={tiempo} />}
              {actoActual.id === 2 && <EscenaActo2 />}
              {actoActual.id === 3 && <EscenaActo3 tiempo={tiempo} />}
              {actoActual.id === 4 && <EscenaActo4 tiempo={tiempo} />}

              {/* Cabecera discreta del reproductor */}
              <div className="absolute top-3 left-3.5 right-3.5 z-20 flex items-center justify-between gap-2">
                <span className={`inline-flex items-center gap-2 rounded-full backdrop-blur-md px-3 py-1 text-[11px] sm:text-[12px] font-semibold border transition-colors motion-reduce:transition-none ${
                  esFondoClaro
                    ? 'bg-[#14201B]/80 text-white border-white/15'
                    : 'bg-black/50 text-[#FFDB65] border-white/15'
                }`}>
                  <GestekMark size={15} />
                  <span>Conoce Gestek · {fmtSeg(tiempo)} de 0:42</span>
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setVerSubtitulos((v) => !v)}
                    aria-pressed={verSubtitulos}
                    className={`rounded-full backdrop-blur-md border px-2.5 sm:px-3 py-1 text-[11px] sm:text-[12px] font-semibold transition-colors motion-reduce:transition-none ${
                      verSubtitulos
                        ? 'bg-[#FFDB65] text-[#141417] border-[#FFDB65]'
                        : 'bg-black/55 text-white border-white/20 hover:bg-black/75'
                    }`}
                  >
                    Subtítulos
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (tiempo >= DURACION_PROMO_SEG) { setTiempo(0); setPausado(false); }
                      else setPausado((p) => !p);
                    }}
                    className="rounded-full bg-black/55 backdrop-blur-md border border-white/20 px-2.5 sm:px-3 py-1 text-[11px] sm:text-[12px] font-semibold text-white hover:bg-black/75 transition-colors motion-reduce:transition-none"
                  >
                    {tiempo >= DURACION_PROMO_SEG ? 'Repetir' : (pausado ? 'Continuar' : 'Pausar')}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setJugando(false); setTiempo(0); }}
                    className="rounded-full bg-black/55 backdrop-blur-md border border-white/20 px-2.5 sm:px-3 py-1 text-[11px] sm:text-[12px] font-semibold text-white hover:bg-black/75 transition-colors motion-reduce:transition-none"
                  >
                    Cerrar
                  </button>
                </div>
              </div>

              {/* Subtítulo sincronizado en vivo */}
              {verSubtitulos && (
                <div className="pointer-events-none absolute inset-x-4 bottom-11 sm:bottom-12 z-20 flex justify-center">
                  <p className="rounded-xl bg-[#0D1411]/82 backdrop-blur-md border border-white/10 px-3.5 py-1.5 text-[11.5px] sm:text-[13.5px] text-white/95 text-center max-w-2xl leading-snug">
                    {subtituloActual.texto}
                  </p>
                </div>
              )}

              {/* Barra inferior interactiva de 4 actos */}
              <div className="absolute inset-x-3.5 bottom-2.5 z-20 grid grid-cols-4 gap-1.5 sm:gap-2">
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
                      <span className={`block text-[9.5px] sm:text-[10.5px] font-semibold mb-1 truncate transition-colors motion-reduce:transition-none ${
                        esFondoClaro
                          ? (activo ? 'text-[#111C17]' : 'text-[#14201B]/60 group-hover:text-[#111C17]')
                          : (activo ? 'text-[#FFDB65]' : 'text-white/60 group-hover:text-white')
                      }`}>
                        {acto.etiqueta}
                      </span>
                      <span className={`block h-1.5 w-full rounded-full overflow-hidden ${esFondoClaro ? 'bg-[#14201B]/18' : 'bg-white/20'}`}>
                        <span
                          className={`block h-full rounded-full transition-all duration-100 motion-reduce:transition-none ${esFondoClaro ? 'bg-[#104F3A]' : 'bg-[#FFDB65]'}`}
                          style={{ width: `${avance}%` }}
                        />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div
              className="absolute inset-0"
              style={{
                background: 'linear-gradient(135deg, #07231A 0%, #104F3A 55%, #0C1C17 100%)',
              }}
            >
              {cerca && (
                <img
                  src={cfg.poster || '/destacados/festech/01-ibague-latidos-de-futuro.webp'}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover opacity-28 mix-blend-luminosity"
                />
              )}
              <div
                aria-hidden="true"
                className="gk-promo-drift-a motion-reduce:animate-none pointer-events-none absolute -top-20 -left-10 h-72 w-72 rounded-full opacity-45 blur-3xl"
                style={{ background: 'radial-gradient(circle, rgba(52,211,153,0.5) 0%, rgba(7,35,26,0) 70%)' }}
              />
              <div
                aria-hidden="true"
                className="gk-promo-drift-b motion-reduce:animate-none pointer-events-none absolute -bottom-24 right-0 h-80 w-80 rounded-full opacity-45 blur-3xl"
                style={{ background: 'radial-gradient(circle, rgba(255,219,101,0.55) 0%, rgba(16,79,58,0) 70%)' }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#061812]/80 via-[#061812]/25 to-[#061812]/35" />

              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 gap-4 sm:gap-5">
                <button
                  type="button"
                  onClick={iniciarPromo}
                  aria-label={t('Ver el video')}
                  className="h-16 w-16 sm:h-20 sm:w-20 rounded-full bg-[#FFDB65] text-[#141417] shadow-[0_14px_40px_rgba(255,219,101,0.38)] flex items-center justify-center
                             hover:scale-105 transition-transform motion-reduce:transition-none motion-reduce:hover:scale-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#FFDB65]"
                >
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
                </button>
                <span className="text-xs sm:text-sm text-white/95 bg-black/50 backdrop-blur-md border border-white/15 rounded-full px-4 py-1.5 font-medium">
                  {hayVideo ? t('Con subtítulos · el sonido empieza al darle play') : t('Reproducir promo interactiva · 0:42 con subtítulos')}
                </span>
                <div className="hidden sm:flex items-center gap-2 text-[11.5px] font-medium text-[#DCEEE5]/85">
                  {ACTOS_PROMO.map((acto, idx) => (
                    <span key={acto.id} className="inline-flex items-center gap-2">
                      {idx > 0 && <span className="h-1 w-1 rounded-full bg-[#FFDB65]/60" aria-hidden="true" />}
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
