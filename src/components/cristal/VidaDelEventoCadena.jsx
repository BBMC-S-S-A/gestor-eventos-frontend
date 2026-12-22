/* src/components/cristal/VidaDelEventoCadena.jsx — Cadena 3D del ciclo de vida del evento (OR01 / CU12).
 *
 * Implementa fielmente `OR01.jpg` y `CU12.jpg` usando el motor `renderizarForjaEslabones` (steel7):
 *   - 6 eslabones metálicos 3D entrelazados:
 *       1. Evento      (Nombre, fecha y ciudad)
 *       2. Página web  (Portada y dirección pública)
 *       3. Boletería   (Tipos de boleta, cupos y precios)
 *       4. Mapa        (Plano, zonas y stands)
 *       5. Programa    (Actividades y horarios)
 *       6. Accesos     (Credenciales y puertas)
 *   - Eslabones listos en oro pulido y unidos entre sí; pendientes en acero frío.
 *   - Al completar o forjar un eslabón, dispara la animación 3D de unión + golpe (1.509 ms) + doble clin (2.240 ms).
 *   - Incluye acceso al teatro 3D "Ver unión 3D" y tarjeta "Evento en vivo y configurado a tu manera" al llegar a 6/6. */

import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { renderizarForjaEslabones } from '../../lib/motorCadena3D.js';
import ForjaUnionModal from './ForjaUnionModal.jsx';
import { TicketDesignCard, TicketDesignStudioModal } from './TicketDesignCard.jsx';
import { ticketsApi } from '../../api/tickets.js';
import { esEventoDemo } from '../../lib/esEventoDemo.js';
import {
  CRISTAL_A,
  estaSilenciado,
  fijarSilencio,
  prefiereMovimientoReducido,
} from '../../lib/cristalA.js';

const ESLABONES_BASE = [
  { id: 'evento',    nombre: 'Evento',     desc: 'Nombre, fecha y ciudad',       s: 'configuracion', t: 'general' },
  { id: 'pagina',    nombre: 'Página web', desc: 'Portada y dirección pública',  s: 'pagina',        t: 'landing' },
  { id: 'boleteria', nombre: 'Boletería',  desc: 'Tipos de boleta, cupos y precios', s: 'comercial', t: 'boletas' },
  { id: 'mapa',      nombre: 'Mapa',       desc: 'Plano, zonas y stands',        s: 'zonas',         t: 'mapa' },
  { id: 'programa',  nombre: 'Programa',   desc: 'Actividades y horarios',       s: 'actividades',   t: 'calendario' },
  { id: 'accesos',   nombre: 'Accesos',    desc: 'Credenciales y puertas',       s: 'zonas',         t: 'accesos' },
];

function derivarEslabonesDesdeEvento(evento, sesionesCount = 0) {
  if (!evento) {
    /* Estado demostrativo fiel a OR01.jpg (3 de 6 listos, listo para forjar interactivamente) */
    return [
      { listo: true,  resumen: 'Corferias · Bogotá · 16 al 18 oct' },
      { listo: true,  resumen: 'SOFA 2026 · Portada publicada' },
      { listo: false, resumen: '' },
      { listo: false, resumen: '' },
      { listo: true,  resumen: 'Agenda de la feria · 4 actividades' },
      { listo: false, resumen: '' },
    ];
  }

  const tipos = Array.isArray(evento.ticket_types) ? evento.ticket_types : [];
  const cuposTotal = tipos.reduce((acc, x) => acc + Number(x.cupo || x.capacidad || 0), 0);
  const tieneMapa = Boolean(
    evento.page_json?.mapa?.imagen_url
    || evento.page_json?.mapa?.modelo_3d_url
    || (evento.page_json?.mapa?.marcadores?.length || 0) > 0,
  );
  const tienePagina = Boolean(evento.slug && (evento.estado === 'publicado' || evento.estado === 'en_curso' || evento.cover_url));
  const tieneAccesos = Boolean(
    (evento.page_json?.mapa?.marcadores || []).some((m) => m.tipo === 'puerta')
    || evento.checkins > 0
    || evento.estado === 'publicado',
  );

  return [
    {
      listo: Boolean(evento.titulo && (evento.fecha_inicio || evento.location_nombre)),
      resumen: [evento.location_ciudad || evento.location_nombre, evento.fecha_inicio ? new Date(evento.fecha_inicio).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' }) : ''].filter(Boolean).join(' · ') || evento.titulo,
    },
    {
      listo: tienePagina,
      resumen: tienePagina ? `Portada activa · ${evento.slug}` : '',
    },
    {
      listo: tipos.length > 0,
      resumen: tipos.length > 0 ? `${tipos.length} ${tipos.length === 1 ? 'tipo de boleta' : 'tipos de boleta'} · ${cuposTotal.toLocaleString('es-CO')} cupos` : '',
    },
    {
      listo: tieneMapa,
      resumen: tieneMapa ? `${evento.page_json?.mapa?.marcadores?.length || 5} puntos · Plano 2D y modelo 3D` : '',
    },
    {
      listo: sesionesCount > 0 || Boolean(evento.page_json?.modulos?.includes('agenda')),
      resumen: sesionesCount > 0 ? `${sesionesCount} actividades programadas` : 'Agenda de la feria activa',
    },
    {
      listo: tieneAccesos,
      resumen: tieneAccesos ? 'Puerta Norte · Lector QR offline listo' : '',
    },
  ];
}

export default function VidaDelEventoCadena({
  evento = null,
  sesiones = [],
  sesionesCount = 0,
  vendidas = null,
  ingresados = null,
  miembros = [],
  onConfigurar = null,
  onVerBoletas = null,
  interactivoDemo = false,
}) {
  const iniciales = useMemo(
    () => derivarEslabonesDesdeEvento(evento, sesionesCount),
    [evento, sesionesCount],
  );

  const [overrides, setOverrides] = useState({});
  const [activoIdx, setActivoIdx] = useState(2);
  const [detalleAbierto, setDetalleAbierto] = useState(true);
  const [silencio, setSilencio] = useState(estaSilenciado);
  const [modalUnion, setModalUnion] = useState(false);
  const [posiciones, setPosiciones] = useState([]);

  const canvasRef = useRef(null);
  const rafRef = useRef(0);
  const animIndexRef = useRef(-1);
  const hammerRef = useRef(null);
  const clinksRef = useRef(null);

  const estadosLista = useMemo(
    () => ESLABONES_BASE.map((base, idx) => {
      const ov = overrides[idx];
      const baseItem = iniciales[idx] || { listo: false, resumen: '' };
      return {
        ...base,
        listo: ov !== undefined ? ov.listo : baseItem.listo,
        resumen: ov !== undefined ? ov.resumen : baseItem.resumen,
      };
    }),
    [iniciales, overrides],
  );

  const bools = useMemo(() => estadosLista.map((e) => e.listo), [estadosLista]);
  const listosCount = bools.filter(Boolean).length;
  const completa = listosCount === 6;

  const reproducirSonido = useCallback((tipo) => {
    if (silencio || typeof Audio === 'undefined') return;
    try {
      const src = tipo === 'golpe' ? '/sonido/Golpe-de-forja.wav' : '/sonido/Doble-clin.wav';
      const ref = tipo === 'golpe' ? hammerRef : clinksRef;
      if (!ref.current) ref.current = new Audio(src);
      const a = ref.current;
      a.pause();
      a.currentTime = 0;
      a.volume = tipo === 'golpe' ? 0.78 : 0.88;
      // El navegador puede bloquear audio automático; la animación visual continúa sin interrupciones
      a.play().catch(() => {});
    } catch { /* audio bloqueado */ }
  }, [silencio]);

  const dibujarCadena = useCallback((forjarIdx = -1) => {
    cancelAnimationFrame(rafRef.current);
    const canvas = canvasRef.current;
    if (!canvas) return;

    const instant = forjarIdx < 0 || prefiereMovimientoReducido();
    const duration = CRISTAL_A.motion.forgeMs;
    const start = performance.now();
    let golpeado = false;
    let tensionado = false;

    const frame = (now) => {
      if (!canvas.isConnected) return;
      const t = instant ? 1 : Math.min(1, Math.max(0, (now - start) / duration));
      if (!instant && t >= 0.46 && !golpeado) {
        golpeado = true;
        reproducirSonido('golpe');
      }
      if (!instant && t >= 0.683 && !tensionado) {
        tensionado = true;
        reproducirSonido('clin');
      }
      const centers = renderizarForjaEslabones(canvas, bools, forjarIdx, t, { big: false, hq: t === 1 });
      if (centers && t === 1) {
        setPosiciones(centers);
      }
      if (t < 1) {
        rafRef.current = requestAnimationFrame(frame);
      }
    };
    frame(start);
  }, [bools, reproducirSonido]);

  useEffect(() => {
    const idx = animIndexRef.current;
    animIndexRef.current = -1;
    dibujarCadena(idx);
    const onResize = () => dibujarCadena(-1);
    window.addEventListener('resize', onResize);
    let ro = null;
    const el = canvasRef.current;
    let lastSize = el ? `${Math.round(el.clientWidth)}x${Math.round(el.clientHeight)}` : '';
    if (typeof window !== 'undefined' && 'ResizeObserver' in window && el) {
      ro = new window.ResizeObserver((entries) => {
        const cr = entries[0]?.contentRect;
        if (!cr || cr.width < 2 || cr.height < 2) return;
        const key = `${Math.round(cr.width)}x${Math.round(cr.height)}`;
        if (key === lastSize) return;
        lastSize = key;
        onResize();
      });
      ro.observe(el);
    }
    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
    };
  }, [dibujarCadena]);

  const alternarSilencio = () => {
    const next = !silencio;
    setSilencio(next);
    fijarSilencio(next);
    if (!next) reproducirSonido('golpe');
  };

  const forjarEslabon = (idx) => {
    const item = estadosLista[idx];
    const nuevoListo = !item.listo;
    const demos = [
      'Corferias · Bogotá · 16 al 18 oct',
      'Portada publicada · Vista pública activa',
      '3 tipos de boleta · 4.420 cupos',
      '5 zonas activas · Plano 2D y Recinto 3D',
      'Agenda publicada · 4 actividades',
      'Puerta Norte · Escáner QR offline listo',
    ];
    animIndexRef.current = nuevoListo ? idx : -1;
    setActivoIdx(idx);
    setOverrides((prev) => ({
      ...prev,
      [idx]: { listo: nuevoListo, resumen: nuevoListo ? demos[idx] : '' },
    }));
  };

  const seleccionado = estadosLista[activoIdx] || estadosLista[0];
  const ticketTypes = Array.isArray(evento?.ticket_types) ? evento.ticket_types : [];

  return (
    <div className="space-y-5" data-testid="vida-del-evento-cadena">
      <section className="gk-forge-stage">
        {/* Cabecera */}
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h2 className="gk-display text-[26px] sm:text-[34px] text-white leading-tight">
              Vida del evento
            </h2>
            <p className="text-[15px] font-medium text-[#F8DB95] mt-1" aria-live="polite">
              {listosCount} de 6 eslabones listos{completa ? ' · Cadena completa' : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={alternarSilencio}
            aria-pressed={!silencio}
            className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 hover:bg-white/20 px-4 py-2.5 text-[14px] font-medium text-white transition-colors"
          >
            <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
              {silencio ? (
                <path d="M3 9h4l5-5v16l-5-5H3zM16 9l6 6m0-6l-6 6" />
              ) : (
                <path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q6 7 0 14" />
              )}
            </svg>
            <span>{silencio ? 'Activar sonido' : 'Sonido activo'}</span>
          </button>
        </div>

        {/* Cinta de los 6 eslabones metálicos 3D — sin bordes ni recuadros atravesando el metal */}
        <div className="overflow-x-auto no-scrollbar -mx-2 px-2 my-3">
          <div className="relative min-w-[820px] h-[248px] sm:h-[272px]">
            <canvas
              ref={canvasRef}
              aria-hidden="true"
              className="w-full h-[calc(100%-78px)] block pointer-events-none"
              style={{ filter: 'drop-shadow(0 12px 10px rgba(0,0,0,0.55))' }}
            />
            {estadosLista.map((item, idx) => {
              const pos = posiciones[idx];
              const leftPct = pos ? `${pos.pct}%` : `${((idx + 0.5) / 6) * 100}%`;
              const widthPct = pos ? `${Math.max(pos.widthPct, 14)}%` : '16%';
              const isSelected = detalleAbierto && idx === activoIdx;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    if (detalleAbierto && activoIdx === idx) {
                      setDetalleAbierto(false);
                    } else {
                      setActivoIdx(idx);
                      setDetalleAbierto(true);
                    }
                  }}
                  style={{ left: leftPct, width: widthPct, transform: 'translateX(-50%)' }}
                  className="group absolute inset-y-0 flex flex-col items-center justify-end pb-1.5 border-0 bg-transparent outline-none focus:outline-none focus-visible:outline-none cursor-pointer"
                >
                  {/* Halo luminoso suave bajo el eslabón activo (sin cortar el metal) */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute bottom-[58px] w-24 h-6 rounded-full blur-xl transition-opacity duration-300 ${
                      isSelected ? 'opacity-70 bg-[#FFDB65]' : 'opacity-0 group-hover:opacity-30 bg-[#FFDB65]'
                    }`}
                  />
                  {/* Etiqueta píldora debajo del eslabón */}
                  <span
                    className={`relative flex flex-col items-center px-3.5 py-2 rounded-[16px] transition-all duration-300 ${
                      isSelected
                        ? 'bg-white/[0.12] border border-[#FFDC86]/65 shadow-[0_8px_22px_rgba(0,0,0,0.35)] -translate-y-0.5'
                        : 'border border-transparent hover:bg-white/[0.06] group-focus-visible:border-[#FFDC86]/50'
                    }`}
                  >
                    <b className="flex items-center gap-1.5 text-[15px] font-semibold tracking-[-0.015em] text-white whitespace-nowrap">
                      <LinkNodeIcon id={item.id} />
                      {item.nombre}
                    </b>
                    <small className={`text-[13px] mt-0.5 font-medium ${item.listo ? 'text-[#FFDE94]' : 'text-[#CED7E5]'}`}>
                      {item.listo ? 'Listo' : 'Pendiente'}
                    </small>
                    {isSelected && (
                      <span
                        aria-hidden="true"
                        className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 rotate-45 bg-[#1B2230] border-r border-b border-[#FFDC86]/65"
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Panel desplegable fluido que se extiende hacia abajo al hacer clic en un eslabón */}
        <div className="gk-accordion-grid" data-open={detalleAbierto ? 'true' : 'false'}>
          <div>
            <div
              key={seleccionado.id}
              className="mt-2 rounded-[22px] bg-white/[0.07] border border-white/[0.15] px-5 py-4 space-y-4 animate-[fadeUp_0.28s_cubic-bezier(0.16,1,0.3,1)_both]"
            >
              <div className="flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-3.5 min-w-[220px] flex-1">
                  <span className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                    seleccionado.listo
                      ? 'bg-[#FFDC86]/20 text-[#FFDC86] border border-[#FFDC86]/35'
                      : 'bg-white/10 text-[#CED7E5] border border-white/15'
                  }`}>
                    <LinkNodeIcon id={seleccionado.id} large />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <strong className="text-[18px] font-semibold text-white">{seleccionado.nombre}</strong>
                      <span className={`text-[12px] font-semibold px-2.5 py-0.5 rounded-full ${
                        seleccionado.listo
                          ? 'bg-[#14644E]/45 text-[#9FF2D3] border border-[#39D38C]/35'
                          : 'bg-white/10 text-[#D8E1EF] border border-white/15'
                      }`}>
                        {seleccionado.listo ? 'Eslabón conectado' : 'Por configurar'}
                      </span>
                    </div>
                    <small className="block text-[15px] text-[#E2E8F4] mt-1">
                      {seleccionado.resumen || seleccionado.desc}
                    </small>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 flex-wrap">
                  <button
                    type="button"
                    onClick={() => {
                      window.dispatchEvent(new CustomEvent('gestbot:abrir', {
                        detail: {
                          seccion: seleccionado.nombre,
                          promptSugerido: `Ayúdame a configurar o mejorar el eslabón "${seleccionado.nombre}" de ${evento?.titulo || 'mi evento'}.`,
                        },
                      }));
                    }}
                    className="cristal-press inline-flex items-center gap-1.5 rounded-full border border-[#FFDC86]/40 bg-[#FFDC86]/15 hover:bg-[#FFDC86]/25 px-4 py-2.5 text-[14px] font-semibold text-[#FFE59B]"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z" /></svg>
                    Rellenar con GestBot
                  </button>

                  {interactivoDemo && (
                    <button
                      type="button"
                      onClick={() => setModalUnion(true)}
                      className="cristal-press rounded-full border border-white/25 bg-white/10 hover:bg-white/20 px-4 py-2.5 text-[14px] font-semibold text-white"
                    >
                      Ver unión 3D
                    </button>
                  )}

                  {seleccionado.id === 'boleteria' && onVerBoletas && (
                    <button
                      type="button"
                      onClick={onVerBoletas}
                      className="cristal-press rounded-full border border-white/25 bg-white/10 hover:bg-white/20 px-4 py-2.5 text-[14px] font-semibold text-white"
                    >
                      Mis boletas
                    </button>
                  )}

                  {interactivoDemo && (
                    <button
                      type="button"
                      onClick={() => forjarEslabon(activoIdx)}
                      className="cristal-press rounded-full border border-[#FFDC86]/50 bg-[#FFDC86]/15 hover:bg-[#FFDC86]/25 px-4 py-2.5 text-[14px] font-semibold text-[#FFDC86]"
                    >
                      {seleccionado.listo ? 'Marcar pendiente' : 'Forjar y unir eslabón'}
                    </button>
                  )}

                  {onConfigurar && (
                    <button
                      type="button"
                      onClick={() => onConfigurar(seleccionado)}
                      className="cristal-press rounded-full bg-[#FFDC86] hover:brightness-105 px-5 py-2.5 text-[14px] font-bold text-[#1B1712]"
                    >
                      Configurar
                    </button>
                  )}
                </div>
              </div>

              {/* Vista previa enriquecida específica del eslabón seleccionado */}
              <DetalleVisualEslabon
                id={seleccionado.id}
                evento={evento}
                ticketTypes={ticketTypes}
                sesiones={sesiones}
                vendidas={vendidas}
                ingresados={ingresados}
                miembros={miembros}
                onNavegar={onConfigurar}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Tarjeta CU12 "Cadena completa" cuando los 6 eslabones están forjados */}
      {completa && (
        <section className="gk-sheet p-6 space-y-4 cristal-route-enter" data-testid="cadena-completa-card">
          <div>
            <h3 className="gk-display text-[26px] sm:text-[32px] text-text-1">
              {evento?.estado === 'publicado' || evento?.estado === 'en_curso'
                ? 'Evento en vivo y configurado a tu manera'
                : 'Configuración completa · Listo para publicar'}
            </h3>
            <p className="text-[15px] text-text-2 mt-1">
              Los 6 eslabones del ciclo de vida están conectados y verificados.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {estadosLista.map((it) => (
              <button
                key={it.id}
                type="button"
                onClick={() => onConfigurar?.(it)}
                className="text-left rounded-[18px] bg-surface-2/80 hover:bg-[#FFF3CE] dark:hover:bg-[#FFDB65]/15 p-4 flex items-start gap-3 transition-colors"
              >
                <span className="text-[#845C08] dark:text-[#FFDB65] mt-0.5 shrink-0">
                  <LinkNodeIcon id={it.id} />
                </span>
                <span className="min-w-0">
                  <strong className="block text-[15px] font-semibold text-text-1">{it.nombre}</strong>
                  <small className="block text-[14px] text-text-2 mt-0.5">{it.resumen || it.desc}</small>
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      <ForjaUnionModal
        abierto={modalUnion}
        onClose={() => setModalUnion(false)}
        silenciado={silencio}
      />
    </div>
  );
}

const NOMBRES_TIPO_MARCADOR = {
  puerta: 'Puerta',
  stand: 'Stand',
  escenario: 'Escenario',
  comida: 'Gastronomía',
  zona: 'Zona',
};

const DEMO_BOLETAS = [
  { id: 'demo-gen', nombre: 'Pase General 1 Día', precio: 45000, cupo: 3500, vendidos: 1080, activo: true, es_stand: false },
  { id: 'demo-vip', nombre: 'Pase VIP 3 Días', precio: 120000, cupo: 800, vendidos: 295, activo: true, es_stand: false },
  { id: 'demo-std', nombre: 'Stand Expositor 3x3m', precio: 850000, cupo: 120, vendidos: 45, activo: true, es_stand: true },
];

const DEMO_SESIONES = [
  { id: 's-1', titulo: 'Apertura oficial y keynote principal', inicio: '2026-10-16T14:00:00.000Z', ubicacion: 'Arena Principal', tipo: 'Charla', cupo: 600, inscritos: 412 },
  { id: 's-2', titulo: 'Torneo relámpago de diseño y prototipos', inicio: '2026-10-16T16:30:00.000Z', ubicacion: 'Pabellón Expositores', tipo: 'Torneo', cupo: 120, inscritos: 96 },
  { id: 's-3', titulo: 'Rueda de negocios y alianzas B2B', inicio: '2026-10-17T10:00:00.000Z', ubicacion: 'Salón Networking', tipo: 'Rueda', cupo: 80, inscritos: 68 },
  { id: 's-4', titulo: 'Finales oficiales y premiación', inicio: '2026-10-18T18:00:00.000Z', ubicacion: 'Arena Principal', tipo: 'Final', cupo: 800, inscritos: 640 },
];

function formatoFechaCorta(iso) {
  if (!iso) return 'Por definir';
  try {
    return new Date(iso).toLocaleDateString('es-CO', { day: 'numeric', month: 'short' });
  } catch {
    return 'Por definir';
  }
}

function formatoHora(iso) {
  if (!iso) return '';
  try {
    return new Date(iso).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

const SECTORES_WEB = [
  {
    titulo: '1. Portada y registro',
    items: [
      { id: 'portada', label: 'Portada e identidad', s: 'pagina', t: 'landing', siempre: true },
      { id: 'boletas', label: 'Boletas y pases',     s: 'comercial', t: 'boletas' },
    ],
  },
  {
    titulo: '2. Recinto y recorrido',
    items: [
      { id: 'mapa',        label: 'Mapa interactivo', s: 'zonas', t: 'mapa' },
      { id: 'stands',      label: 'Stands y marcas',  s: 'zonas', t: 'stands' },
      { id: 'gastronomia', label: 'Gastronomía POS',  s: 'zonas', t: 'gastronomia' },
    ],
  },
  {
    titulo: '3. Agenda y dinámicas',
    items: [
      { id: 'agenda',     label: 'Programa y horarios', s: 'actividades', t: 'calendario' },
      { id: 'torneos',    label: 'Torneos y llaves',    s: 'actividades', t: 'torneos' },
      { id: 'networking', label: 'Rueda de negocios',   s: 'actividades', t: 'networking' },
    ],
  },
  {
    titulo: '4. Operación en sitio',
    items: [
      { id: 'puerta',    label: 'Control de puerta', s: 'zonas', t: 'accesos' },
      { id: 'operacion', label: 'Operación de campo', s: 'equipo', t: 'operacion' },
    ],
  },
];

function destinoDeMarcador(tipo) {
  if (tipo === 'puerta') return { s: 'zonas', t: 'accesos', label: 'Configurar puerta' };
  if (tipo === 'stand') return { s: 'zonas', t: 'stands', label: 'Gestionar stands' };
  if (tipo === 'comida') return { s: 'zonas', t: 'gastronomia', label: 'Abrir plazoleta POS' };
  if (tipo === 'escenario') return { s: 'actividades', t: 'calendario', label: 'Ver programación' };
  return { s: 'zonas', t: 'mapa', label: 'Editar en el mapa' };
}

function detallesDeMarcador(m, evento, miembros) {
  const accesos = Array.isArray(evento?.page_json?.accesos) ? evento.page_json.accesos : [];
  const nombreNorm = String(m?.nombre || '').toLowerCase();
  const accesoMatch = m?.tipo === 'puerta'
    ? accesos.find((a) => String(a.id) === String(m.id) || String(a.nombre || '').toLowerCase().includes(nombreNorm.slice(0, 8))) || accesos[0]
    : null;
  const lider = miembros.find((x) => /puerta|log|coord|oper/i.test(String(x.rol || ''))) || miembros[0] || null;

  if (m?.tipo === 'puerta') {
    const encargado = accesoMatch?.staff?.length
      ? `${accesoMatch.staff.length} persona(s) asignadas en puerta`
      : lider
        ? `${lider.nombre} (${lider.rol})`
        : 'Staff de puerta asignado';
    const admite = accesoMatch?.tipos?.length
      ? `${accesoMatch.tipos.length} tipo(s) de boleta específicos`
      : 'Todas las localidades activas';
    return {
      encargado,
      regla: admite,
      estado: 'Operativa · Escáner QR sin conexión',
    };
  }
  if (m?.tipo === 'stand') {
    return {
      encargado: lider ? `${lider.nombre} · Coordinación de expositores` : 'Expositor titular del stand',
      regla: 'Acreditación de expositor y registro de visitas QR',
      estado: 'Stand activo en recorrido',
    };
  }
  if (m?.tipo === 'comida') {
    return {
      encargado: 'Equipo de cocina y caja POS del local',
      regla: 'Pedidos digitales sin fila y retiro con comprobante QR',
      estado: 'Plazoleta POS en línea',
    };
  }
  if (m?.tipo === 'escenario') {
    return {
      encargado: lider ? `${lider.nombre} · Producción de escenario` : 'Coordinación de agenda y arena',
      regla: 'Charlas, finales de torneo y control de horarios',
      estado: 'Programación activa',
    };
  }
  return {
    encargado: lider ? `${lider.nombre} (${lider.rol})` : 'Equipo organizador',
    regla: 'Zona activa en plano 2D y recorrido 3D',
    estado: 'Disponible',
  };
}

function DetalleVisualEslabon({
  id,
  evento,
  ticketTypes,
  sesiones,
  vendidas,
  ingresados,
  miembros = [],
  onNavegar,
}) {
  const [iframeListo, setIframeListo] = useState(false);
  const [vistaWeb, setVistaWeb] = useState('desktop'); // desktop | mobile
  const [marcadorSelId, setMarcadorSelId] = useState(null);
  const [boletaDisenando, setBoletaDisenando] = useState(null);
  const [disenosLocales, setDisenosLocales] = useState({});
  const esDemo = !evento || esEventoDemo(evento?.slug);

  const portada = evento?.cover_url || '/destacados/festech/01-ibague-latidos-de-futuro.webp';
  const tituloEvento = evento?.titulo || (esDemo ? 'SOFA 2026 · Salón del Ocio y la Fantasía' : 'Evento sin título');
  const ciudad = evento?.location_ciudad || (esDemo ? 'Bogotá, Colombia' : 'Ciudad por definir');
  const lugar = evento?.location_nombre || (esDemo ? 'Corferias · Gran Salón' : 'Recinto por definir');
  const slug = evento?.slug || (esDemo ? 'sofa-demo-2026' : '');
  const estadoLabel = evento?.estado === 'en_curso'
    ? 'En curso'
    : evento?.estado === 'publicado'
      ? 'Publicado'
      : 'Borrador';

  const guardarDisenoDesdeCadena = async (ticketId, nuevoDiseno) => {
    setDisenosLocales((prev) => ({ ...prev, [ticketId]: nuevoDiseno }));
    if (evento?.id && !String(ticketId).startsWith('demo-')) {
      try {
        await ticketsApi.editar(evento.id, ticketId, { diseno: nuevoDiseno });
      } catch {
        /* mantiene la vista previa local si la red falla */
      }
    }
  };

  if (id === 'evento') {
    const aforoTotal = Number(evento?.aforo_total || evento?.capacidad || (esDemo ? 5000 : 0));
    const aforoVendido = Number(vendidas ?? evento?.aforo_vendido ?? (esDemo ? 1420 : 0));
    const pct = aforoTotal > 0 ? Math.min(100, Math.round((aforoVendido / aforoTotal) * 100)) : 0;
    const dentro = Number(ingresados ?? evento?.checkins ?? 0);
    const fechaIni = formatoFechaCorta(evento?.fecha_inicio);
    const fechaFin = evento?.fecha_fin ? formatoFechaCorta(evento.fecha_fin) : '';

    return (
      <div className="pt-4 border-t border-white/10 grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 rounded-[18px] bg-white/[0.05] border border-white/10 p-4 flex items-start gap-4">
          <img
            src={portada}
            alt={tituloEvento}
            className="w-24 h-24 rounded-[14px] object-cover shrink-0 border border-white/15"
          />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex items-center gap-2 flex-wrap">
              <strong className="text-[16px] font-semibold text-white truncate">{tituloEvento}</strong>
              <span className="rounded-full bg-[#14644E]/45 border border-[#39D38C]/35 text-[#9FF2D3] text-[12px] font-semibold px-2.5 py-0.5">
                {estadoLabel}
              </span>
            </div>
            <p className="text-[13.5px] text-[#DCE3F1]">{lugar} · {ciudad}</p>
            <p className="text-[13px] text-[#FFDE94] font-medium">
              {fechaFin && fechaFin !== fechaIni ? `${fechaIni} al ${fechaFin}` : fechaIni}
            </p>
            {evento?.descripcion && (
              <p className="text-[13px] text-[#B8C2D4] line-clamp-2 pt-0.5">{evento.descripcion}</p>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 grid grid-cols-2 gap-3">
          <div className="col-span-2 rounded-[18px] bg-white/[0.05] border border-white/10 p-3.5 space-y-2">
            <div className="flex items-center justify-between text-[13px]">
              <span className="text-[#CBD4E4]">Aforo ocupado</span>
              <span className="font-semibold text-[#FFDE94] tabular-nums">{pct}%</span>
            </div>
            <div className="h-2 rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#FFDB65] to-[#F3B93B] transition-all duration-500"
                style={{ width: `${Math.max(pct, 3)}%` }}
              />
            </div>
            <p className="text-[13px] text-white font-medium tabular-nums">
              {aforoVendido.toLocaleString('es-CO')} de {aforoTotal.toLocaleString('es-CO')} cupos
            </p>
          </div>
          <div className="rounded-[18px] bg-white/[0.05] border border-white/10 p-3.5">
            <span className="block text-[12px] text-[#B8C2D4]">Modalidad</span>
            <strong className="block text-[15px] text-white capitalize mt-0.5">{evento?.modalidad || 'Feria'}</strong>
          </div>
          <div className="rounded-[18px] bg-white/[0.05] border border-white/10 p-3.5">
            <span className="block text-[12px] text-[#B8C2D4]">En el recinto</span>
            <strong className="block text-[15px] text-[#9FF2D3] tabular-nums mt-0.5">{dentro.toLocaleString('es-CO')}</strong>
          </div>
        </div>
      </div>
    );
  }

  if (id === 'pagina') {
    const modulosActivos = new Set(
      Array.isArray(evento?.page_json?.modulos) && evento.page_json.modulos.length > 0
        ? evento.page_json.modulos
        : ['boletas', 'mapa', 'agenda', 'stands', 'gastronomia', 'puerta'],
    );
    const urlPublica = `/explorar/${slug}`;

    return (
      <div className="pt-4 border-t border-white/10 grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
        {/* Vista previa real interactiva y desplazable de la página web pública */}
        <div className="lg:col-span-8 rounded-[18px] overflow-hidden border border-white/15 bg-[#0F131C] shadow-[0_12px_28px_rgba(0,0,0,0.4)] flex flex-col">
          <div className="px-3.5 py-2.5 bg-white/[0.06] border-b border-white/10 flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="w-2.5 h-2.5 rounded-full bg-white/25" />
              <span className="w-2.5 h-2.5 rounded-full bg-white/25" />
              <span className="w-2.5 h-2.5 rounded-full bg-white/25" />
            </div>
            <div className="flex-1 min-w-[160px] mx-1 rounded-full bg-black/35 border border-white/10 px-3 py-1 text-[12px] font-mono text-[#DCE3F1] truncate flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#39D38C] shrink-0" />
              <span className="truncate">gestek.co{urlPublica}</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <div className="inline-flex rounded-full bg-black/35 border border-white/10 p-0.5 text-[11.5px]">
                <button
                  type="button"
                  onClick={() => setVistaWeb('desktop')}
                  className={`px-2.5 py-0.5 rounded-full font-semibold transition-colors ${
                    vistaWeb === 'desktop' ? 'bg-[#FFDB65] text-[#141417]' : 'text-[#CBD4E4] hover:text-white'
                  }`}
                >
                  Escritorio
                </button>
                <button
                  type="button"
                  onClick={() => setVistaWeb('mobile')}
                  className={`px-2.5 py-0.5 rounded-full font-semibold transition-colors ${
                    vistaWeb === 'mobile' ? 'bg-[#FFDB65] text-[#141417]' : 'text-[#CBD4E4] hover:text-white'
                  }`}
                >
                  Móvil
                </button>
              </div>
              <a
                href={urlPublica}
                target="_blank"
                rel="noreferrer"
                className="rounded-full bg-white/10 hover:bg-white/20 px-3 py-1 text-[12px] font-semibold text-white transition-colors"
              >
                Abrir sitio
              </a>
            </div>
          </div>

          <div className="relative h-[370px] w-full overflow-hidden bg-[#141822] flex justify-center">
            {/* Respaldo visual instantáneo mientras carga la vista real */}
            {!iframeListo && (
              <div className="absolute inset-0 z-10">
                <div
                  className="absolute inset-0 bg-cover bg-center opacity-50"
                  style={{ backgroundImage: `url("${portada}")` }}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0D1119] via-[#0D1119]/65 to-transparent" />
                <div className="relative z-10 h-full p-6 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-[12px] text-white/85">
                    <span className="font-bold tracking-tight">Gestek</span>
                    <span className="rounded-full bg-black/40 border border-white/15 px-2.5 py-0.5 text-[11.5px]">
                      {estadoLabel}
                    </span>
                  </div>
                  <div className="space-y-2">
                    <p className="text-[12px] font-semibold uppercase tracking-wider text-[#FFDE94]">
                      {ciudad} · {formatoFechaCorta(evento?.fecha_inicio)}
                    </p>
                    <h4 className="text-[22px] font-bold text-white leading-tight line-clamp-1">{tituloEvento}</h4>
                    <p className="text-[13.5px] text-[#DCE3F1] line-clamp-1">{lugar}</p>
                  </div>
                </div>
              </div>
            )}

            {evento?.slug && (
              vistaWeb === 'mobile' ? (
                <div className="relative z-20 my-2.5 w-[340px] max-w-[94%] h-[350px] rounded-[22px] overflow-hidden border-2 border-white/20 shadow-2xl bg-[#111319]">
                  <iframe
                    key={`${evento.slug}-m`}
                    title={`Vista móvil interactiva de ${tituloEvento}`}
                    src={urlPublica}
                    onLoad={() => setIframeListo(true)}
                    className={`w-full h-full border-0 transition-opacity duration-300 ${
                      iframeListo ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                </div>
              ) : (
                <div className="relative z-20 w-full h-full overflow-hidden">
                  <iframe
                    key={`${evento.slug}-d`}
                    title={`Vista interactiva de ${tituloEvento}`}
                    src={urlPublica}
                    onLoad={() => setIframeListo(true)}
                    className={`w-[133.34%] h-[133.34%] origin-top-left scale-75 border-0 transition-opacity duration-300 ${
                      iframeListo ? 'opacity-100' : 'opacity-0'
                    }`}
                  />
                </div>
              )
            )}
          </div>
          <div className="px-3.5 py-1.5 bg-white/[0.04] border-t border-white/10 text-[12px] text-[#B8C2D4] flex items-center justify-between gap-2">
            <span>Vista interactiva: puedes desplazarte y probar botones directamente aquí.</span>
            <span className="text-[#9FF2D3] font-medium shrink-0">En vivo</span>
          </div>
        </div>

        {/* Estructura ordenada y sectorizada de la página web */}
        <div className="lg:col-span-4 rounded-[18px] bg-white/[0.05] border border-white/10 p-4 flex flex-col justify-between gap-3">
          <div className="space-y-3">
            <div>
              <p className="text-[12px] font-bold uppercase tracking-[0.09em] text-[#FFDE94]">
                Estructura del sitio web
              </p>
              <p className="text-[12.5px] text-[#B8C2D4] mt-0.5">
                Orden real de las secciones. Haz clic en cualquiera para configurarla.
              </p>
            </div>

            <div className="space-y-2.5 max-h-[295px] overflow-y-auto no-scrollbar pr-0.5">
              {SECTORES_WEB.map((sector) => {
                const visibles = sector.items.filter((it) => it.siempre || modulosActivos.has(it.id));
                if (visibles.length === 0) return null;
                return (
                  <div key={sector.titulo} className="rounded-[14px] bg-white/[0.04] border border-white/10 p-2.5 space-y-1.5">
                    <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#CBD4E4] px-1">
                      {sector.titulo}
                    </p>
                    <div className="space-y-1">
                      {visibles.map((it) => (
                        <button
                          key={it.id}
                          type="button"
                          onClick={() => onNavegar?.({ s: it.s, t: it.t })}
                          className="w-full flex items-center justify-between gap-2 rounded-[10px] px-2.5 py-1.5 text-left text-[13px] font-medium text-white hover:bg-white/10 transition-colors"
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <span className="w-2 h-2 rounded-full bg-[#39D38C] shrink-0" />
                            <span className="truncate">{it.label}</span>
                          </span>
                          <span className="text-[11.5px] text-[#FFDE94] shrink-0">Editar</span>
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="pt-2.5 border-t border-white/10 flex items-center justify-between gap-2 text-[12.5px]">
            <span className="text-[#CBD4E4]">Portada y marca</span>
            <span className="font-semibold text-white">
              {evento?.cover_url ? 'Portada propia' : 'Predeterminada'}
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (id === 'boleteria') {
    const lista = ticketTypes.length > 0 ? ticketTypes : (esDemo ? DEMO_BOLETAS : []);
    if (lista.length === 0) {
      return (
        <div className="pt-4 border-t border-white/10">
          <div className="rounded-[18px] bg-white/[0.05] border border-white/10 p-6 text-center space-y-3">
            <p className="text-[15px] font-semibold text-white">Aún no has creado tipos de boleta para este evento.</p>
            <p className="text-[13px] text-[#CBD4E4]">Configura tus boletas, cupos y precios para activar la venta pública.</p>
            {onNavegar && (
              <button
                type="button"
                onClick={() => onNavegar({ s: 'comercial', t: 'boletas' })}
                className="rounded-full bg-[#FFDB65] text-[#141417] px-5 py-2 text-[13px] font-bold hover:brightness-105 transition"
              >
                Crear primera boleta
              </button>
            )}
          </div>
        </div>
      );
    }
    const totalCupos = lista.reduce((acc, tt) => acc + Number(tt.cupo || tt.capacidad || 0), 0);
    const totalVendidos = lista.reduce((acc, tt) => acc + Number(tt.vendidos || 0), 0);
    const totalRecaudo = lista.reduce((acc, tt) => acc + Number(tt.vendidos || 0) * Number(tt.precio || 0), 0);
    const pctGlobal = totalCupos > 0 ? Math.min(100, Math.round((totalVendidos / totalCupos) * 100)) : 0;

    return (
      <div className="pt-4 border-t border-white/10 space-y-4">
        {/* Resumen agregado de ocupación y recaudo */}
        <div className="rounded-[18px] bg-white/[0.05] border border-white/10 px-4 py-3 flex items-center justify-between gap-4 flex-wrap">
          <div className="flex items-center gap-6 flex-wrap">
            <div>
              <span className="block text-[12px] text-[#B8C2D4]">Cupos ocupados</span>
              <strong className="text-[16px] text-white tabular-nums">
                {totalVendidos.toLocaleString('es-CO')} de {totalCupos.toLocaleString('es-CO')}
              </strong>
            </div>
            <div>
              <span className="block text-[12px] text-[#B8C2D4]">Ocupación global</span>
              <strong className="text-[16px] text-[#FFDE94] tabular-nums">{pctGlobal}%</strong>
            </div>
            <div>
              <span className="block text-[12px] text-[#B8C2D4]">Recaudo estimado</span>
              <strong className="text-[16px] text-[#9FF2D3] tabular-nums">
                {totalRecaudo > 0 ? `$${totalRecaudo.toLocaleString('es-CO')}` : '$0'}
              </strong>
            </div>
          </div>
          <div className="w-full sm:w-52 h-2 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#FFDB65] to-[#39D38C] transition-all duration-500"
              style={{ width: `${Math.max(pctGlobal, 3)}%` }}
            />
          </div>
        </div>

        {/* Vista previa real con QR + diseño personalizado + ocupación de cada boleta */}
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-3.5">
          {lista.map((tt) => {
            const ticketConDiseno = disenosLocales[tt.id]
              ? { ...tt, diseno: disenosLocales[tt.id] }
              : tt;
            const cupo = Number(tt.cupo || tt.capacidad || 0);
            const ocupados = Number(tt.vendidos || 0);
            const disponibles = Math.max(0, cupo - ocupados);
            const pct = cupo > 0 ? Math.min(100, Math.round((ocupados / cupo) * 100)) : 0;
            const subtotal = ocupados * Number(tt.precio || 0);

            return (
              <div
                key={tt.id || tt.nombre}
                className="rounded-[22px] bg-white/[0.05] border border-white/15 p-3 space-y-3 flex flex-col justify-between"
              >
                <TicketDesignCard
                  ticket={ticketConDiseno}
                  eventoTitulo={tituloEvento}
                  compacto
                />

                <div className="px-1 space-y-2">
                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="text-[#DCE3F1] tabular-nums">
                      {ocupados.toLocaleString('es-CO')} de {cupo.toLocaleString('es-CO')} ocupados
                    </span>
                    <span className="font-semibold text-[#FFDE94] tabular-nums">{pct}%</span>
                  </div>
                  <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${
                        pct >= 85
                          ? 'bg-[#39D38C]'
                          : 'bg-gradient-to-r from-[#FFDB65] to-[#F3B93B]'
                      }`}
                      style={{ width: `${Math.max(pct, ocupados > 0 ? 4 : 0)}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-[12px] text-[#B8C2D4] tabular-nums">
                    <span>Disponibles: {disponibles.toLocaleString('es-CO')}</span>
                    <span>{subtotal > 0 ? `$${subtotal.toLocaleString('es-CO')}` : 'Sin ventas aún'}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setBoletaDisenando(ticketConDiseno)}
                    className="flex-1 rounded-full bg-[#FFDC86]/20 hover:bg-[#FFDC86]/30 border border-[#FFDC86]/45 px-3 py-2 text-[12.5px] font-semibold text-[#FFE99E] transition-colors"
                  >
                    Editar diseño y QR
                  </button>
                  {onNavegar && (
                    <button
                      type="button"
                      onClick={() => onNavegar({ s: 'comercial', t: 'boletas' })}
                      className="rounded-full bg-white/10 hover:bg-white/20 border border-white/15 px-3 py-2 text-[12.5px] font-medium text-white transition-colors"
                    >
                      Cupos
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <TicketDesignStudioModal
          abierto={Boolean(boletaDisenando)}
          ticket={boletaDisenando}
          eventoTitulo={tituloEvento}
          onClose={() => setBoletaDisenando(null)}
          onGuardar={guardarDisenoDesdeCadena}
        />
      </div>
    );
  }

  if (id === 'mapa') {
    const mapa = evento?.page_json?.mapa || {};
    const marcadores = Array.isArray(mapa.marcadores) ? mapa.marcadores : [];
    const camaras = Array.isArray(mapa.camaras_sillas) ? mapa.camaras_sillas : [];
    const marcadorActivo = marcadores.find((m) => (m.id || m.codigo) === marcadorSelId) || marcadores[0] || null;
    const fichaActiva = marcadorActivo ? detallesDeMarcador(marcadorActivo, evento, miembros) : null;
    const destinoActivo = marcadorActivo ? destinoDeMarcador(marcadorActivo.tipo) : null;

    return (
      <div className="pt-4 border-t border-white/10 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Plano completo sin recortes con pines clicables */}
        <div className="lg:col-span-7 rounded-[18px] overflow-hidden border border-white/15 bg-[#0F131C] p-3 space-y-2.5">
          {mapa.imagen_url ? (
            <div className="relative w-full aspect-[1000/620] rounded-[14px] overflow-hidden bg-[#F6F6F7] border border-white/10">
              <img
                src={mapa.imagen_url}
                alt="Vista previa interactiva del plano del recinto"
                className="w-full h-full object-contain block"
              />
              {marcadores.map((m) => {
                const key = m.id || m.codigo;
                const sel = marcadorActivo && (marcadorActivo.id || marcadorActivo.codigo) === key;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setMarcadorSelId(key)}
                    title={`${m.codigo || ''} ${m.nombre || ''}`}
                    style={{ left: `${Number(m.x || 50)}%`, top: `${Number(m.y || 50)}%` }}
                    className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full px-2.5 py-1 text-[11px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                      sel
                        ? 'z-30 scale-115 bg-[#FFDB65] text-[#141417] ring-4 ring-[#FFDB65]/45 shadow-[0_6px_18px_rgba(255,219,101,0.55)]'
                        : 'z-20 bg-[#141417]/90 hover:bg-[#141417] text-[#FFDE94] border border-[#FFDB65]/80 hover:scale-105 shadow-md'
                    }`}
                  >
                    {m.codigo || m.nombre}
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="w-full h-[240px] flex flex-col items-center justify-center text-center p-5 rounded-[14px] bg-white/[0.03]">
              <p className="text-[14.5px] font-semibold text-white">Sin plano 2D cargado todavía</p>
              <p className="text-[13px] text-[#B8C2D4] mt-1">
                Sube el plano del recinto o pídele a GestBot organizar tus zonas.
              </p>
            </div>
          )}

          <div className="flex items-center justify-between gap-2 flex-wrap px-1">
            <span className="rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[12px] font-semibold text-white">
              {mapa.modelo_3d_url ? 'Plano 2D y modelo 3D activos' : 'Plano 2D del recinto'}
            </span>
            <span className="text-[12px] text-[#B8C2D4]">
              Haz clic en cualquier punto del plano o de la lista para ver sus detalles.
            </span>
            {camaras.length > 0 && (
              <span className="rounded-full bg-[#FFDB65]/15 border border-[#FFDB65]/40 px-3 py-1 text-[12px] font-semibold text-[#FFDE94]">
                {camaras.length} vistas 3D
              </span>
            )}
          </div>
        </div>

        {/* Lista interactiva + ficha de especificaciones del punto seleccionado */}
        <div className="lg:col-span-5 space-y-3">
          {marcadorActivo && fichaActiva && (
            <div
              key={marcadorActivo.id || marcadorActivo.codigo}
              className="rounded-[18px] bg-[#FFDB65]/10 border border-[#FFDB65]/40 p-4 space-y-2.5 animate-[fadeUp_0.22s_ease_both]"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    {marcadorActivo.codigo && (
                      <span className="rounded-md bg-[#FFDB65] text-[#141417] px-2 py-0.5 text-[11.5px] font-bold">
                        {marcadorActivo.codigo}
                      </span>
                    )}
                    <strong className="text-[15.5px] font-semibold text-white truncate">
                      {marcadorActivo.nombre}
                    </strong>
                  </div>
                  {marcadorActivo.descripcion && (
                    <p className="text-[13px] text-[#E2E8F4] mt-1">{marcadorActivo.descripcion}</p>
                  )}
                </div>
                <span className="shrink-0 rounded-full bg-black/35 border border-white/15 px-2.5 py-0.5 text-[11.5px] font-semibold text-[#FFDE94]">
                  {NOMBRES_TIPO_MARCADOR[marcadorActivo.tipo] || 'Zona'}
                </span>
              </div>

              <div className="grid grid-cols-1 gap-1.5 text-[12.5px] pt-2 border-t border-white/15">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#CBD4E4]">A cargo</span>
                  <span className="font-semibold text-white text-right">{fichaActiva.encargado}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#CBD4E4]">Operación</span>
                  <span className="font-medium text-[#E2E8F4] text-right">{fichaActiva.regla}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[#CBD4E4]">Estado</span>
                  <span className="font-semibold text-[#9FF2D3] text-right">{fichaActiva.estado}</span>
                </div>
              </div>

              {onNavegar && destinoActivo && (
                <button
                  type="button"
                  onClick={() => onNavegar({ s: destinoActivo.s, t: destinoActivo.t })}
                  className="w-full rounded-full bg-[#FFDB65] hover:brightness-105 text-[#141417] py-2 text-[13px] font-bold transition"
                >
                  {destinoActivo.label}
                </button>
              )}
            </div>
          )}

          <div className="rounded-[18px] bg-white/[0.05] border border-white/10 p-3.5 space-y-2">
            <div className="flex items-center justify-between px-1">
              <strong className="text-[12.5px] font-semibold text-[#FFDE94] uppercase tracking-wider">
                Puntos y zonas en el mapa
              </strong>
              <span className="text-[12px] text-[#CBD4E4] tabular-nums">{marcadores.length} puntos</span>
            </div>
            {marcadores.length === 0 ? (
              <p className="text-[13px] text-[#CBD4E4] py-3 px-1">
                Aún no has marcado stands, escenarios ni puertas en el plano.
              </p>
            ) : (
              <div className="space-y-1.5 max-h-[190px] overflow-y-auto no-scrollbar pr-0.5">
                {marcadores.map((m) => {
                  const key = m.id || m.codigo;
                  const sel = marcadorActivo && (marcadorActivo.id || marcadorActivo.codigo) === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setMarcadorSelId(key)}
                      className={`w-full text-left rounded-[13px] px-3 py-2 flex items-center justify-between gap-3 border transition-all ${
                        sel
                          ? 'bg-[#FFDB65]/20 border-[#FFDB65]/60 text-white'
                          : 'bg-white/[0.04] hover:bg-white/[0.09] border-white/10 text-white'
                      }`}
                    >
                      <div className="min-w-0 flex items-center gap-2">
                        {m.codigo && (
                          <span className={`rounded-md px-1.5 py-0.5 text-[11px] font-bold shrink-0 ${
                            sel ? 'bg-[#FFDB65] text-[#141417]' : 'bg-[#FFDC86]/20 text-[#FFDE94]'
                          }`}>
                            {m.codigo}
                          </span>
                        )}
                        <span className="text-[13.5px] font-semibold truncate">{m.nombre}</span>
                      </div>
                      <span className="shrink-0 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] text-[#DCE3F1]">
                        {NOMBRES_TIPO_MARCADOR[m.tipo] || 'Zona'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }

  if (id === 'programa') {
    const lista = Array.isArray(sesiones) && sesiones.length > 0 ? sesiones.slice(0, 4) : (esDemo ? DEMO_SESIONES : []);
    if (lista.length === 0) {
      return (
        <div className="pt-4 border-t border-white/10">
          <div className="rounded-[18px] bg-white/[0.05] border border-white/10 p-6 text-center space-y-3">
            <p className="text-[15px] font-semibold text-white">Aún no has programado actividades.</p>
            <p className="text-[13px] text-[#CBD4E4]">Agrega charlas, talleres o torneos para mostrar la agenda del evento.</p>
            {onNavegar && (
              <button
                type="button"
                onClick={() => onNavegar({ s: 'actividades', t: 'calendario' })}
                className="rounded-full bg-[#FFDB65] text-[#141417] px-5 py-2 text-[13px] font-bold hover:brightness-105 transition"
              >
                Ir a agenda
              </button>
            )}
          </div>
        </div>
      );
    }

    return (
      <div className="pt-4 border-t border-white/10 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="text-[13px] font-semibold text-[#FFDE94] uppercase tracking-wider">
            Agenda programada del evento
          </span>
          <span className="text-[13px] text-[#CBD4E4]">
            {Array.isArray(sesiones) && sesiones.length > 0
              ? `${sesiones.length} actividades registradas`
              : 'Vista demostrativa de agenda'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {lista.map((s) => {
            const txt = `${s.titulo || ''} ${s.tipo || ''}`.toLowerCase();
            const destinoTab = txt.includes('torneo') || txt.includes('final')
              ? { s: 'actividades', t: 'torneos' }
              : txt.includes('rueda') || txt.includes('negocio')
                ? { s: 'actividades', t: 'rueda' }
                : { s: 'actividades', t: 'agenda' };
            return (
              <button
                key={s.id || s.titulo}
                type="button"
                onClick={() => onNavegar?.(destinoTab)}
                className="text-left rounded-[18px] bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 hover:border-[#FFDC86]/55 p-3.5 flex items-start gap-3 transition-all cursor-pointer"
              >
                <div className="rounded-[12px] bg-[#FFDC86]/15 border border-[#FFDC86]/30 px-2.5 py-1.5 text-center shrink-0 min-w-[68px]">
                  <span className="block text-[11.5px] font-bold text-[#FFDE94]">{formatoFechaCorta(s.inicio)}</span>
                  <span className="block text-[12px] font-semibold text-white tabular-nums">{formatoHora(s.inicio) || 'Todo el día'}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <strong className="block text-[14.5px] font-semibold text-white truncate">{s.titulo}</strong>
                    <span className="text-[11.5px] font-semibold text-[#FFDE94] shrink-0">Abrir</span>
                  </div>
                  <p className="text-[12.5px] text-[#CBD4E4] truncate mt-0.5">
                    {s.ubicacion || 'Escenario por confirmar'}
                  </p>
                  <div className="flex items-center gap-2 mt-2 flex-wrap">
                    {s.tipo && (
                      <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11.5px] text-white capitalize">
                        {s.tipo}
                      </span>
                    )}
                    {s.cupo > 0 && (
                      <span className="text-[12px] text-[#9FF2D3] tabular-nums">
                        {Number(s.inscritos || 0)} de {Number(s.cupo)} cupos
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  /* Eslabón 6: Accesos */
  const marcadores = Array.isArray(evento?.page_json?.mapa?.marcadores) ? evento.page_json.mapa.marcadores : [];
  const puertas = marcadores.filter((m) => m.tipo === 'puerta');
  const listaPuertas = puertas.length > 0
    ? puertas
    : (esDemo
      ? [{ id: 'p-default', codigo: 'P-01', nombre: 'Puerta Norte principal', descripcion: 'Ingreso general y acreditación con escáner QR.' }]
      : []);
  const totalDentro = Number(ingresados ?? evento?.checkins ?? (esDemo ? 618 : 0));
  const totalEsperado = Math.max(totalDentro, Number(vendidas ?? evento?.aforo_vendido ?? (esDemo ? 1420 : 0)));
  const pctIngreso = totalEsperado > 0 ? Math.min(100, Math.round((totalDentro / totalEsperado) * 100)) : 0;

  return (
    <div className="pt-4 border-t border-white/10 grid grid-cols-1 lg:grid-cols-12 gap-4">
      <div className="lg:col-span-6 rounded-[18px] bg-white/[0.05] border border-white/10 p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[13px] text-[#CBD4E4]">Personas que ya ingresaron</span>
          <span className="rounded-full bg-[#14644E]/45 border border-[#39D38C]/35 text-[#9FF2D3] text-[12px] font-semibold px-2.5 py-0.5">
            QR sin conexión listo
          </span>
        </div>
        <div className="flex items-baseline gap-2.5">
          <strong className="text-[26px] font-bold text-white tabular-nums">{totalDentro.toLocaleString('es-CO')}</strong>
          <span className="text-[14px] text-[#CBD4E4] tabular-nums">
            de {totalEsperado.toLocaleString('es-CO')} acreditados ({pctIngreso}%)
          </span>
        </div>
        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#39D38C] to-[#FFDB65] transition-all duration-500"
            style={{ width: `${Math.max(pctIngreso, 4)}%` }}
          />
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          {[
            { label: 'Entrada',        dest: { s: 'asistentes', t: 'checkin' } },
            { label: 'Reingreso',      dest: { s: 'asistentes', t: 'checkin' } },
            { label: 'Entregas y kits',dest: { s: 'equipo',     t: 'operacion' } },
            { label: 'Puntos de feria',dest: { s: 'zonas',      t: 'stands' } },
          ].map((modo) => (
            <button
              key={modo.label}
              type="button"
              onClick={() => onNavegar?.(modo.dest)}
              className="rounded-full bg-white/10 hover:bg-[#FFDC86]/25 border border-transparent hover:border-[#FFDC86]/50 px-3 py-1 text-[12px] font-semibold text-[#DCE3F1] hover:text-white transition-all cursor-pointer"
            >
              {modo.label}
            </button>
          ))}
        </div>
      </div>

      <div className="lg:col-span-6 rounded-[18px] bg-white/[0.05] border border-white/10 p-4 space-y-2.5">
        <div className="flex items-center justify-between">
          <strong className="text-[13px] font-semibold text-[#FFDE94] uppercase tracking-wider">
            Puertas configuradas
          </strong>
          <span className="text-[12.5px] text-[#9FF2D3]">{listaPuertas.length} activa{listaPuertas.length === 1 ? '' : 's'}</span>
        </div>
        <div className="space-y-2">
          {listaPuertas.length === 0 ? (
            <div className="rounded-[14px] bg-white/[0.04] border border-white/10 p-4 text-center space-y-2.5">
              <p className="text-[13px] text-[#CBD4E4]">Aún no hay puertas configuradas para este evento.</p>
              {onNavegar && (
                <button
                  type="button"
                  onClick={() => onNavegar({ s: 'zonas', t: 'accesos' })}
                  className="rounded-full bg-[#FFDB65] text-[#141417] px-4 py-1.5 text-[12.5px] font-bold hover:brightness-105 transition"
                >
                  Configurar puertas
                </button>
              )}
            </div>
          ) : (
            listaPuertas.map((p) => (
              <button
                key={p.id || p.codigo}
                type="button"
                onClick={() => onNavegar?.({ s: 'asistentes', t: 'checkin' })}
                className="w-full text-left rounded-[14px] bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 hover:border-[#FFDC86]/55 px-3.5 py-2.5 flex items-center justify-between gap-3 transition-all cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-[#FFDC86]/20 text-[#FFDE94] px-1.5 py-0.5 text-[11px] font-bold">
                      {p.codigo || 'P-01'}
                    </span>
                    <span className="text-[14px] font-semibold text-white truncate">{p.nombre}</span>
                  </div>
                  {p.descripcion && (
                    <p className="text-[12.5px] text-[#B8C2D4] truncate mt-0.5">{p.descripcion}</p>
                  )}
                </div>
                <span className="shrink-0 inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#9FF2D3]">
                  <span className="w-2 h-2 rounded-full bg-[#39D38C]" />
                  Abrir puerta
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function LinkNodeIcon({ id, large = false }) {
  const cls = large ? 'w-6 h-6' : 'w-4 h-4';
  const paths = {
    evento: 'M12 2l9 5v10l-9 5-9-5V7z M12 6l5 3v6l-5 3-5-3V9z',
    pagina: 'M2 8l5-5h10l5 5v9l-5 4H7l-5-4zM2 9h20M8 13h8',
    boleteria: 'M3 7l2-2h14l2 2v3a2 2 0 000 4v3l-2 2H5l-2-2v-3a2 2 0 000-4zM15 6v2m0 3v2m0 3v2',
    mapa: 'M2 6l6-3 8 3 6-3v15l-6 3-8-3-6 3zM8 3v15m8-12v15',
    programa: 'M3 7l3-3h12l3 3v11l-3 3H6l-3-3zM8 2v5m8-5v5M3 10h18',
    accesos: 'M3 9V6l3-3h3m6 0h3l3 3v3M3 15v3l3 3h3m6 0h3l3-3v-3M2 12h20',
  };
  return (
    <svg className={cls} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[id] || paths.evento} />
    </svg>
  );
}
