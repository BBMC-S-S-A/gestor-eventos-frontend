/* El hueco de video de la portada: Conoce a GESTEK en 34 segundos.
 *
 * Va justo después de la sección Problema en LandingHomePage.
 *
 *   · Carga diferida via IntersectionObserver + fetch('/video-bot.json').
 *   · Sin reproducción automática: arranca sólo con el toque de quien lo pulsa.
 *   · Si public/video-bot.json trae una URL MP4 real, reproduce video con subtítulos.
 *   · Si aún no se ha subido un MP4 externo, al pulsar play reproduce la promo
 *     interactiva en 6 actos en paleta oscuro carbón y oro Gestek con sonido
 *     sintetizado en tiempo real mediante Web Audio API. */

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
  { id: 2, etiqueta: '2. Solución', inicio: 6.5, fin: 10.5 },
  { id: 3, etiqueta: '3. Boleta y QR', inicio: 10.5, fin: 18 },
  { id: 4, etiqueta: '4. Marca blanca', inicio: 18, fin: 23 },
  { id: 5, etiqueta: '5. Eslabones', inicio: 23, fin: 28.5 },
  { id: 6, etiqueta: '6. Somos Gestek', inicio: 28.5, fin: 34 },
];

const SUBTITULOS_PROMO = [
  { inicio: 0, fin: 2.2, texto: '¿No sabes cómo organizar tu evento?' },
  { inicio: 2.2, fin: 4.5, texto: 'Buscas distribuir boletas, registrar pagos y entradas, armar tu web y dinamizar actividades.' },
  { inicio: 4.5, fin: 6.5, texto: 'Todo disperso, sin saber por dónde empezar ni cómo juntar la información.' },
  { inicio: 6.5, fin: 10.5, texto: 'Gestek tiene la solución. Todo conectado en un solo lugar.' },
  { inicio: 10.5, fin: 13.0, texto: 'Edita tu boleta con tu marca y genera su QR al instante.' },
  { inicio: 13.0, fin: 15.2, texto: 'Escanea en la puerta con validación rápida.' },
  { inicio: 15.2, fin: 18.0, texto: 'Al entrar, cada asistente ve lo que necesita: torneos, mapa 3D, agenda, comida y networking.' },
  { inicio: 18.0, fin: 23.0, texto: 'Diseña lo visual desde cero o vía MCP con tu IA favorita. Nosotros ponemos toda la lógica de negocio.' },
  { inicio: 23.0, fin: 28.5, texto: 'Página web, taquilla, mapa 3D, programa, accesos y vida del evento. Todo conectado. Eso somos nosotros.' },
  { inicio: 28.5, fin: 34.5, texto: 'Somos Gestek. El gestor de eventos marca blanca perfecto para tu evento.' },
];

const TARJETAS_PROBLEMA = [
  { titulo: 'Distribución de boletas', detalle: 'Cupos, categorías y precios' },
  { titulo: 'Entradas y pagos', detalle: 'Control de compras y registros' },
  { titulo: 'Tu propia página web', detalle: 'Con la identidad de tu evento' },
  { titulo: 'Dinamizar actividades', detalle: 'Torneos, charlas y recorridos' },
];

const MODULOS_ASISTENTE = [
  'Inscribirse a torneos',
  'Mapa 3D interactivo',
  'Agenda y programa',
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

const HITOS_AUDIO = [
  { id: 'a1-inicio', t: 0.05, tipo: 'pop' },
  { id: 'a1-t1', t: 2.05, tipo: 'pop' },
  { id: 'a1-t2', t: 2.55, tipo: 'pop' },
  { id: 'a1-t3', t: 3.05, tipo: 'pop' },
  { id: 'a1-t4', t: 3.55, tipo: 'pop' },
  { id: 'a2-sol', t: 6.55, tipo: 'whoosh' },
  { id: 'a2-con', t: 8.2, tipo: 'pop' },
  { id: 'a3-bol1', t: 10.6, tipo: 'click' },
  { id: 'a3-bol2', t: 11.4, tipo: 'click' },
  { id: 'a3-bol3', t: 12.1, tipo: 'click' },
  { id: 'a3-qr', t: 13.35, tipo: 'qr' },
  { id: 'a3-app', t: 15.3, tipo: 'pop' },
  { id: 'a4-split', t: 18.05, tipo: 'whoosh' },
  { id: 'a5-e0', t: 23.2, tipo: 'eslabon', extra: 0 },
  { id: 'a5-e1', t: 23.85, tipo: 'eslabon', extra: 1 },
  { id: 'a5-e2', t: 24.5, tipo: 'eslabon', extra: 2 },
  { id: 'a5-e3', t: 25.15, tipo: 'eslabon', extra: 3 },
  { id: 'a5-e4', t: 25.8, tipo: 'eslabon', extra: 4 },
  { id: 'a5-e5', t: 26.45, tipo: 'eslabon', extra: 5 },
  { id: 'a6-drop', t: 28.6, tipo: 'caida' },
  { id: 'a6-logo', t: 30.8, tipo: 'logo' },
];

function FraseCinetica({ palabras, className = '', pasoMs = 75, delayBaseMs = 0 }) {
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

function FondoOscuroOro({ intensidad = 0.35 }) {
  return (
    <>
      <div
        className="absolute inset-0"
        style={{
          background: 'radial-gradient(circle at 50% 42%, #181B24 0%, #101219 48%, #090A0E 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="gk-promo-drift-a motion-reduce:animate-none pointer-events-none absolute -top-24 left-[12%] h-72 w-72 rounded-full blur-3xl"
        style={{
          opacity: intensidad,
          background: 'radial-gradient(circle, rgba(255,219,101,0.52) 0%, rgba(214,165,38,0) 70%)',
        }}
      />
      <div
        aria-hidden="true"
        className="gk-promo-drift-b motion-reduce:animate-none pointer-events-none absolute -bottom-24 right-[10%] h-80 w-80 rounded-full blur-3xl"
        style={{
          opacity: intensidad * 0.9,
          background: 'radial-gradient(circle, rgba(214,165,38,0.46) 0%, rgba(16,18,25,0) 70%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.06]"
        style={{
          backgroundImage: 'radial-gradient(#FFDB65 1px, transparent 1px)',
          backgroundSize: '30px 30px',
        }}
      />
    </>
  );
}

function MatrizQrDecorativa({ oscuro = true }) {
  const celdas = [1, 1, 1, 0, 1, 1, 0, 1, 1, 0, 1, 1, 1, 0, 1, 1, 1, 0, 1, 1, 0, 1, 0, 1, 1];
  return (
    <div className={`grid grid-cols-5 gap-[3px] p-2 rounded-xl ${oscuro ? 'bg-white' : 'bg-[#0E1016]'}`}>
      {celdas.map((activo, idx) => (
        <span
          key={idx}
          className={`aspect-square rounded-[2px] ${
            activo
              ? (oscuro ? 'bg-[#11131A]' : 'bg-[#FFDB65]')
              : 'bg-transparent'
          }`}
        />
      ))}
    </div>
  );
}

function EscenaActo1({ tiempo }) {
  const fase = tiempo < 2.0 ? 0 : tiempo < 4.4 ? 1 : 2;
  const visibles = Math.min(4, Math.max(0, Math.floor((tiempo - 1.95) / 0.5) + 1));

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center px-6 sm:px-14 overflow-hidden">
      <FondoOscuroOro intensidad={0.34} />
      <div className="relative z-10 w-full max-w-3xl text-center space-y-5">
        {fase === 0 && (
          <h3 key="p1-a" className="text-[28px] sm:text-[48px] md:text-[56px] font-display font-bold tracking-[-0.03em] leading-[1.08] text-white">
            <FraseCinetica
              palabras={[
                { texto: '¿No' },
                { texto: 'sabes' },
                { texto: 'cómo' },
                { texto: 'organizar', clase: 'text-[#FFDB65]' },
                { texto: 'tu', clase: 'text-[#FFDB65]' },
                { texto: 'evento?', clase: 'text-[#FFDB65]' },
              ]}
            />
          </h3>
        )}

        {fase === 1 && (
          <div key="p1-b" className="space-y-4">
            <p className="text-[13px] sm:text-[15px] font-semibold uppercase tracking-[0.16em] text-[#FFDB65]">
              Todo lo que necesitas resolver
            </p>
            <div className="grid grid-cols-2 gap-2.5 sm:gap-4 max-w-2xl mx-auto">
              {TARJETAS_PROBLEMA.map((item, idx) => (
                <div
                  key={item.titulo}
                  className={`rounded-2xl border px-3.5 py-3 sm:px-5 sm:py-4 text-left transition-all duration-300 motion-reduce:transition-none ${
                    idx < visibles
                      ? 'opacity-100 translate-y-0 border-[#FFDB65]/45 bg-[#151822]/90 shadow-[0_12px_30px_rgba(0,0,0,0.45)]'
                      : 'opacity-0 translate-y-4 border-white/10 bg-white/5'
                  }`}
                >
                  <p className="text-[13.5px] sm:text-[17px] font-bold text-white leading-tight">{item.titulo}</p>
                  <p className="text-[11px] sm:text-[13px] text-[#C8CCD8] mt-1">{item.detalle}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {fase === 2 && (
          <h3 key="p1-c" className="text-[24px] sm:text-[42px] md:text-[48px] font-display font-bold tracking-[-0.025em] leading-[1.12] text-white">
            <FraseCinetica
              palabras={[
                { texto: 'Todo' },
                { texto: 'disperso,' },
                { texto: 'sin' },
                { texto: 'saber' },
                { texto: 'cómo' },
                { texto: 'juntar', clase: 'text-[#FFDB65]' },
                { texto: 'la', clase: 'text-[#FFDB65]' },
                { texto: 'información.', clase: 'text-[#FFDB65]' },
              ]}
              pasoMs={60}
            />
          </h3>
        )}
      </div>
    </div>
  );
}

function EscenaActo2({ tiempo }) {
  const mostrarTodo = tiempo >= 8.1;
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center px-6 sm:px-14 overflow-hidden">
      <FondoOscuroOro intensidad={0.62} />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-64 w-64 sm:h-96 sm:w-96 rounded-full blur-3xl"
        style={{ background: 'radial-gradient(circle, rgba(255,219,101,0.32) 0%, rgba(255,219,101,0) 70%)' }}
      />
      <div className="relative z-10 text-center space-y-4">
        <p className="text-[13px] sm:text-[16px] font-semibold uppercase tracking-[0.2em] text-[#FFE99E] gk-promo-word motion-reduce:animate-none motion-reduce:opacity-100">
          Gestek tiene la solución
        </p>
        {!mostrarTodo ? (
          <h3 key="a2-1" className="text-[32px] sm:text-[56px] font-display font-bold tracking-[-0.035em] leading-none text-white">
            <FraseCinetica palabras={[{ texto: 'Un' }, { texto: 'solo' }, { texto: 'sistema.' }]} pasoMs={95} />
          </h3>
        ) : (
          <h3 key="a2-2" className="text-[38px] sm:text-[64px] font-display font-bold tracking-[-0.035em] leading-none">
            <FraseCinetica
              palabras={[
                { texto: 'Todo', clase: 'text-white' },
                { texto: 'conectado.', clase: 'text-[#FFDB65]' },
              ]}
              pasoMs={120}
            />
          </h3>
        )}
      </div>
    </div>
  );
}

function EscenaActo3({ tiempo }) {
  const etapa = tiempo < 13.0 ? 'editar' : tiempo < 15.2 ? 'escanear' : 'dentro';
  const varianteBoleta = tiempo < 11.4 ? 0 : tiempo < 12.1 ? 1 : 2;
  const etiquetasBoleta = ['Acceso General', 'Pase VIP', 'Pase Acceso Total'];
  const cuposBoleta = ['250 cupos', '100 cupos', '500 cupos'];
  const coloresAcento = ['#D6A526', '#FFE99E', '#FFDB65'];
  const modulosVisibles = Math.min(MODULOS_ASISTENTE.length, Math.max(0, Math.floor((tiempo - 15.25) / 0.35) + 1));

  return (
    <div className="absolute inset-0 flex items-center justify-center px-5 sm:px-12 pt-10 pb-14 overflow-hidden">
      <FondoOscuroOro intensidad={0.42} />

      {etapa === 'editar' && (
        <div key="a3-edit" className="relative z-10 w-full max-w-2xl grid sm:grid-cols-[1.15fr_0.85fr] gap-4 items-center">
          <div className="rounded-3xl border border-[#FFDB65]/45 bg-[#151822]/95 p-4 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.6)] space-y-3 gk-promo-word motion-reduce:animate-none motion-reduce:opacity-100">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#FFDB65]">Editor de boleta en vivo</span>
              <span className="rounded-full bg-[#FFDB65]/15 border border-[#FFDB65]/35 px-2 py-0.5 text-[10px] font-semibold text-[#FFE99E]">
                Marca blanca
              </span>
            </div>
            <div className="rounded-2xl border border-white/10 bg-[#0C0E14] p-3.5 sm:p-4 flex items-center justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <p className="text-[11px] text-[#9EA4B4] uppercase tracking-wider">Entrada digital</p>
                <p className="text-[17px] sm:text-[21px] font-display font-bold text-white truncate">
                  {etiquetasBoleta[varianteBoleta]}
                </p>
                <p className="text-[12px] font-semibold tabular-nums" style={{ color: coloresAcento[varianteBoleta] }}>
                  {cuposBoleta[varianteBoleta]} · QR dinámico
                </p>
              </div>
              <div className="w-16 h-16 sm:w-20 sm:h-20 shrink-0">
                <MatrizQrDecorativa oscuro />
              </div>
            </div>
          </div>

          <div className="hidden sm:flex flex-col gap-2 text-left">
            <p className="text-[12px] font-bold uppercase tracking-[0.15em] text-[#FFDB65]">Paso 1 de 3</p>
            <h3 className="text-[26px] font-display font-bold text-white leading-tight">
              Diseña la boleta y se genera su QR al instante
            </h3>
            <div className="flex gap-1.5 pt-1">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="h-2.5 w-8 rounded-full transition-colors duration-200 motion-reduce:transition-none"
                  style={{ backgroundColor: i <= varianteBoleta ? '#FFDB65' : 'rgba(255,255,255,0.16)' }}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {etapa === 'escanear' && (
        <div key="a3-scan" className="relative z-10 flex flex-col sm:flex-row items-center justify-center gap-6 sm:gap-10">
          <div className="relative w-36 h-36 sm:w-48 sm:h-48 rounded-3xl border-2 border-[#FFDB65] bg-[#11131A]/95 p-4 shadow-[0_0_50px_rgba(255,219,101,0.28)] overflow-hidden">
            <MatrizQrDecorativa oscuro />
            <div className="gk-promo-scan motion-reduce:animate-none absolute inset-x-2 top-3 h-1.5 rounded-full bg-[#FFDB65] shadow-[0_0_16px_#FFDB65]" />
          </div>
          <div className="text-center sm:text-left space-y-2 max-w-xs gk-promo-word motion-reduce:animate-none motion-reduce:opacity-100">
            <p className="text-[12px] font-bold uppercase tracking-[0.15em] text-[#FFDB65]">Paso 2 de 3</p>
            <h3 className="text-[26px] sm:text-[34px] font-display font-bold text-white leading-tight">
              Escaneo ágil en puerta
            </h3>
            <span className="inline-flex items-center gap-2 rounded-full bg-[#FFDB65] text-[#11131A] px-3.5 py-1 text-[12.5px] font-bold">
              Entrada validada
            </span>
          </div>
        </div>
      )}

      {etapa === 'dentro' && (
        <div key="a3-in" className="relative z-10 w-full max-w-2xl grid sm:grid-cols-[0.85fr_1.15fr] gap-5 items-center">
          <div className="mx-auto w-[190px] sm:w-[220px] rounded-[26px] border-2 border-[#FFDB65]/60 bg-[#0D0F15] p-3 shadow-[0_24px_60px_rgba(0,0,0,0.65)] space-y-2">
            <div className="mx-auto h-1 w-10 rounded-full bg-white/25" aria-hidden="true" />
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#FFDB65] text-center">Dentro del evento</p>
            <div className="space-y-1.5">
              {MODULOS_ASISTENTE.map((mod, idx) => (
                <div
                  key={mod}
                  className={`rounded-xl border px-2.5 py-1.5 text-[11px] sm:text-[12px] font-semibold transition-all duration-200 motion-reduce:transition-none ${
                    idx < modulosVisibles
                      ? 'opacity-100 translate-x-0 bg-[#1A1D28] border-[#FFDB65]/35 text-white'
                      : 'opacity-0 translate-x-3 bg-white/5 border-white/10 text-white/40'
                  }`}
                >
                  {mod}
                </div>
              ))}
            </div>
          </div>

          <div className="hidden sm:block text-left space-y-2">
            <p className="text-[12px] font-bold uppercase tracking-[0.15em] text-[#FFDB65]">Paso 3 de 3</p>
            <h3 className="text-[28px] font-display font-bold text-white leading-tight">
              Tu asistente desbloquea solo lo que tu evento requiere
            </h3>
            <p className="text-[14px] text-[#C8CCD8]">
              Desde inscribirse a torneos hasta explorar el mapa 3D o pedir comida.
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
      <FondoOscuroOro intensidad={0.48} />
      <div className="relative z-10 w-full max-w-3xl space-y-4 sm:space-y-5">
        <div className="grid sm:grid-cols-[1fr_auto_1fr] gap-3 sm:gap-4 items-center">
          <div className="gk-promo-word motion-reduce:animate-none motion-reduce:opacity-100 rounded-3xl border border-[#FFDB65] bg-gradient-to-br from-[#FFDB65] to-[#D6A526] text-[#11131A] p-4 sm:p-6 shadow-[0_18px_45px_rgba(255,219,101,0.2)]">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] opacity-80">Frontend y marca</p>
            <h3 className="text-[20px] sm:text-[26px] font-display font-bold leading-tight mt-1">
              Tu diseño visual
            </h3>
            <p className="text-[12px] sm:text-[13.5px] font-medium mt-2 opacity-90">
              Desde cero, en nuestro editor o vía MCP con tu IA de confianza.
            </p>
          </div>

          <div className="hidden sm:flex flex-col items-center gap-1 text-[#FFDB65]" aria-hidden="true">
            <span className="h-3 w-3 rounded-full bg-[#FFDB65] shadow-[0_0_16px_#FFDB65]" />
            <span className="h-8 w-0.5 bg-gradient-to-b from-[#FFDB65] to-[#D6A526]" />
            <span className="text-[10px] font-bold uppercase tracking-widest">MCP</span>
            <span className="h-8 w-0.5 bg-gradient-to-b from-[#D6A526] to-[#FFDB65]" />
            <span className="h-3 w-3 rounded-full bg-[#FFDB65] shadow-[0_0_16px_#FFDB65]" />
          </div>

          <div
            className="gk-promo-word motion-reduce:animate-none motion-reduce:opacity-100 rounded-3xl border border-white/20 bg-[#141720]/95 text-white p-4 sm:p-6 shadow-[0_18px_45px_rgba(0,0,0,0.55)]"
            style={{ animationDelay: '180ms' }}
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#FFDB65]">Backend y operación</p>
            <h3 className="text-[20px] sm:text-[26px] font-display font-bold leading-tight mt-1">
              Nuestra lógica de negocio
            </h3>
            <p className="text-[12px] sm:text-[13.5px] text-[#CFD3DF] mt-2">
              Boletería, pagos, puertas offline, analítica y control en vivo.
            </p>
          </div>
        </div>

        <p
          className="gk-promo-word motion-reduce:animate-none motion-reduce:opacity-100 text-center text-[15px] sm:text-[22px] font-display font-semibold text-white"
          style={{ animationDelay: '320ms' }}
        >
          Tú pones el diseño. <span className="text-[#FFDB65]">Nosotros ponemos el motor completo.</span>
        </p>
      </div>
    </div>
  );
}

function EscenaActo5({ tiempo }) {
  const conectados = Math.min(ESLABONES_CADENA.length, Math.max(0, Math.floor((tiempo - 23.15) / 0.65) + 1));
  const todosListos = conectados >= ESLABONES_CADENA.length;

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center px-5 sm:px-10 pt-10 pb-14 overflow-hidden">
      <FondoOscuroOro intensidad={todosListos ? 0.6 : 0.38} />
      <div className="relative z-10 w-full max-w-4xl space-y-6 text-center">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 sm:gap-3 items-center">
          {ESLABONES_CADENA.map((nombre, idx) => {
            const visible = idx < conectados;
            return (
              <div
                key={nombre}
                className={`relative rounded-full border-2 px-3 py-3 sm:py-4 flex flex-col items-center justify-center transition-all duration-300 motion-reduce:transition-none ${
                  visible
                    ? 'gk-promo-link-snap motion-reduce:animate-none border-[#FFDB65] bg-gradient-to-b from-[#3A2E0E] to-[#1A160C] shadow-[0_0_24px_rgba(255,219,101,0.3)]'
                    : 'opacity-20 scale-90 border-white/15 bg-white/5'
                }`}
              >
                <span className="text-[10px] font-bold text-[#FFDB65] tabular-nums">0{idx + 1}</span>
                <span className="text-[11.5px] sm:text-[12.5px] font-display font-bold text-white leading-tight mt-0.5">
                  {nombre}
                </span>
              </div>
            );
          })}
        </div>

        {todosListos && (
          <div className="space-y-1.5 gk-promo-word motion-reduce:animate-none motion-reduce:opacity-100">
            <h3 className="text-[30px] sm:text-[52px] font-display font-bold tracking-[-0.03em] leading-none text-[#FFDB65]">
              Todo conectado.
            </h3>
            <p className="text-[16px] sm:text-[24px] font-display font-semibold text-white">
              Eso somos nosotros.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

function EscenaActo6({ tiempo }) {
  const faseCaida = tiempo < 30.0;
  const faseUnion = tiempo >= 30.0 && tiempo < 31.4;

  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center px-6 sm:px-14 overflow-hidden">
      <FondoOscuroOro intensidad={faseCaida ? 0.35 : 0.72} />

      {faseCaida && (
        <div
          key="a6-drop"
          className="relative z-10 w-full max-w-4xl grid grid-cols-3 sm:grid-cols-6 gap-2.5 gk-promo-chain-drop motion-reduce:animate-none"
        >
          {ESLABONES_CADENA.map((nombre, idx) => (
            <div
              key={nombre}
              className="rounded-full border-2 border-[#FFDB65] bg-gradient-to-b from-[#3A2E0E] to-[#1A160C] px-2.5 py-3 text-center"
            >
              <span className="block text-[9.5px] font-bold text-[#FFDB65]">0{idx + 1}</span>
              <span className="block text-[11px] font-display font-bold text-white truncate">{nombre}</span>
            </div>
          ))}
        </div>
      )}

      {faseUnion && (
        <div key="a6-merge" className="relative z-10 flex items-center justify-center h-40 w-64">
          <div className="gk-promo-merge-left motion-reduce:animate-none absolute h-12 w-28 rounded-full border-[6px] border-[#FFDB65] shadow-[0_0_28px_rgba(255,219,101,0.55)]" />
          <div className="gk-promo-merge-right motion-reduce:animate-none absolute h-12 w-28 rounded-full border-[6px] border-[#D6A526] shadow-[0_0_28px_rgba(214,165,38,0.55)]" />
        </div>
      )}

      {!faseCaida && !faseUnion && (
        <div key="a6-final" className="relative z-10 text-center space-y-3 sm:space-y-4 max-w-2xl">
          <div className="mx-auto flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-3xl bg-[#151822]/90 border border-[#FFDB65]/50 shadow-[0_0_50px_rgba(255,219,101,0.35)] gk-promo-word motion-reduce:animate-none motion-reduce:opacity-100">
            <GestekMark size={50} />
          </div>
          <h3 className="text-[34px] sm:text-[56px] font-display font-bold tracking-[-0.035em] leading-none text-white">
            <FraseCinetica
              palabras={[
                { texto: 'Somos' },
                { texto: 'Gestek', clase: 'text-[#FFDB65]' },
              ]}
              pasoMs={120}
            />
          </h3>
          <p
            className="gk-promo-word motion-reduce:animate-none motion-reduce:opacity-100 text-[14.5px] sm:text-[20px] font-medium text-[#E5E8F0]"
            style={{ animationDelay: '220ms' }}
          >
            El gestor de eventos marca blanca perfecto para tu evento.
          </p>
          <div
            className="gk-promo-word motion-reduce:animate-none motion-reduce:opacity-100 pt-2 flex items-center justify-center gap-3 flex-wrap"
            style={{ animationDelay: '360ms' }}
          >
            <Link to="/cotizar" className="rounded-full bg-[#FFDB65] text-[#11131A] px-5 py-2 text-[13px] sm:text-[14px] font-bold hover:brightness-105 transition">
              Cotiza tu evento
            </Link>
            <Link to="/register" className="rounded-full border border-white/25 bg-white/10 text-white px-5 py-2 text-[13px] sm:text-[14px] font-bold hover:bg-white/20 transition">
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

  /* Reloj ágil de 50 ms con disparo de efectos de sonido en cada hito. */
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

        <div className="relative aspect-video rounded-3xl overflow-hidden border border-[#FFDB65]/30 bg-[#090A0E] shadow-[0_24px_70px_-20px_rgba(0,0,0,0.7)]">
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
              {actoActual.id === 2 && <EscenaActo2 tiempo={tiempo} />}
              {actoActual.id === 3 && <EscenaActo3 tiempo={tiempo} />}
              {actoActual.id === 4 && <EscenaActo4 />}
              {actoActual.id === 5 && <EscenaActo5 tiempo={tiempo} />}
              {actoActual.id === 6 && <EscenaActo6 tiempo={tiempo} />}

              {/* Cabecera del reproductor */}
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
