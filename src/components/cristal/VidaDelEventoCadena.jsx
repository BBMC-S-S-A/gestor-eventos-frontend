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
      '5 zonas activas · Plano 2D y 3D .glb',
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

                  <button
                    type="button"
                    onClick={() => setModalUnion(true)}
                    className="cristal-press rounded-full border border-white/25 bg-white/10 hover:bg-white/20 px-4 py-2.5 text-[14px] font-semibold text-white"
                  >
                    Ver unión 3D
                  </button>

                  {seleccionado.id === 'boleteria' && onVerBoletas && (
                    <button
                      type="button"
                      onClick={onVerBoletas}
                      className="cristal-press rounded-full border border-white/25 bg-white/10 hover:bg-white/20 px-4 py-2.5 text-[14px] font-semibold text-white"
                    >
                      Mis boletas
                    </button>
                  )}

                  {(interactivoDemo || !onConfigurar || !seleccionado.listo) && (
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
                onConfigurar={onConfigurar ? () => onConfigurar(seleccionado) : null}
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

const NOMBRES_MODULO = {
  boletas: 'Boletas',
  mapa: 'Mapa interactivo',
  agenda: 'Programa',
  stands: 'Stands',
  gastronomia: 'Gastronomía POS',
  torneos: 'Torneos',
  operacion: 'Operación',
  networking: 'Rueda de negocios',
  puerta: 'Control de puerta',
};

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

function formatoMoneda(valor) {
  const n = Number(valor || 0);
  if (!n) return 'Gratis';
  return `$${n.toLocaleString('es-CO')}`;
}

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

function DetalleVisualEslabon({
  id,
  evento,
  ticketTypes,
  sesiones,
  vendidas,
  ingresados,
  onConfigurar,
}) {
  const [iframeListo, setIframeListo] = useState(false);
  const portada = evento?.cover_url || '/destacados/festech/01-ibague-latidos-de-futuro.webp';
  const tituloEvento = evento?.titulo || 'SOFA y Festech 2026';
  const ciudad = evento?.location_ciudad || 'Bogotá, Colombia';
  const lugar = evento?.location_nombre || 'Corferias · Gran Salón';
  const slug = evento?.slug || 'sofa-demo-2026';
  const estadoLabel = evento?.estado === 'en_curso'
    ? 'En curso'
    : evento?.estado === 'publicado'
      ? 'Publicado'
      : 'Borrador';

  if (id === 'evento') {
    const aforoTotal = Number(evento?.aforo_total || evento?.capacidad || 5000);
    const aforoVendido = Number(vendidas ?? evento?.aforo_vendido ?? 1420);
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
    const modulos = Array.isArray(evento?.page_json?.modulos) && evento.page_json.modulos.length > 0
      ? evento.page_json.modulos
      : ['boletas', 'mapa', 'agenda', 'stands', 'gastronomia', 'puerta'];
    const urlPublica = `/explorar/${slug}`;

    return (
      <div className="pt-4 border-t border-white/10 grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Vista previa real tipo navegador de la página web pública */}
        <div className="lg:col-span-7 rounded-[18px] overflow-hidden border border-white/15 bg-[#0F131C] shadow-[0_12px_28px_rgba(0,0,0,0.4)]">
          <div className="px-3.5 py-2.5 bg-white/[0.06] border-b border-white/10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="w-2.5 h-2.5 rounded-full bg-white/25" />
              <span className="w-2.5 h-2.5 rounded-full bg-white/25" />
              <span className="w-2.5 h-2.5 rounded-full bg-white/25" />
            </div>
            <div className="flex-1 min-w-0 mx-2 rounded-full bg-black/35 border border-white/10 px-3 py-1 text-[12px] font-mono text-[#DCE3F1] truncate flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#39D38C] shrink-0" />
              <span className="truncate">gestek.co{urlPublica}</span>
            </div>
            <a
              href={urlPublica}
              target="_blank"
              rel="noreferrer"
              className="shrink-0 rounded-full bg-white/10 hover:bg-white/20 px-3 py-1 text-[12px] font-semibold text-white transition-colors"
            >
              Abrir sitio
            </a>
          </div>

          <div className="relative h-[220px] w-full overflow-hidden bg-[#141822]">
            {/* Respaldo visual instantáneo mientras carga la vista real */}
            <div
              className="absolute inset-0 bg-cover bg-center opacity-55"
              style={{ backgroundImage: `url("${portada}")` }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0D1119] via-[#0D1119]/65 to-transparent" />
            <div className="relative z-10 h-full p-5 flex flex-col justify-between">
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
                <h4 className="text-[20px] font-bold text-white leading-tight line-clamp-1">{tituloEvento}</h4>
                <p className="text-[13px] text-[#DCE3F1] line-clamp-1">{lugar}</p>
                <div className="flex items-center gap-2 pt-1">
                  <span className="rounded-full bg-[#FFDB65] text-[#141417] px-3.5 py-1 text-[12px] font-bold">
                    Obtener boletas
                  </span>
                  <span className="rounded-full bg-white/15 border border-white/20 text-white px-3 py-1 text-[12px] font-medium">
                    Ver agenda y mapa
                  </span>
                </div>
              </div>
            </div>
            {evento?.slug && (
              <iframe
                key={evento.slug}
                title={`Vista previa de ${tituloEvento}`}
                src={urlPublica}
                loading="lazy"
                onLoad={() => setIframeListo(true)}
                className={`absolute inset-0 z-20 w-[200%] h-[200%] origin-top-left scale-50 border-0 pointer-events-none transition-opacity duration-300 ${
                  iframeListo ? 'opacity-100' : 'opacity-0'
                }`}
              />
            )}
          </div>
        </div>

        {/* Módulos activos publicados en la página */}
        <div className="lg:col-span-5 rounded-[18px] bg-white/[0.05] border border-white/10 p-4 flex flex-col justify-between gap-3">
          <div>
            <p className="text-[12px] font-bold uppercase tracking-[0.09em] text-[#FFDE94]">
              Secciones visibles en tu web
            </p>
            <p className="text-[13.5px] text-[#DCE3F1] mt-1">
              Los visitantes ven estos bloques activos al entrar por el enlace público.
            </p>
            <div className="flex flex-wrap gap-2 mt-3">
              {modulos.map((m) => (
                <span
                  key={m}
                  className="inline-flex items-center gap-1.5 rounded-full bg-white/10 border border-white/15 px-3 py-1 text-[12.5px] font-medium text-white"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#39D38C]" />
                  {NOMBRES_MODULO[m] || m}
                </span>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2 text-[13px]">
            <span className="text-[#CBD4E4]">Portada y marca</span>
            <span className="font-semibold text-white">
              {evento?.cover_url ? 'Portada propia cargada' : 'Portada predeterminada'}
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (id === 'boleteria') {
    const lista = ticketTypes.length > 0 ? ticketTypes : DEMO_BOLETAS;
    const totalCupos = lista.reduce((acc, tt) => acc + Number(tt.cupo || tt.capacidad || 0), 0);
    const totalVendidos = lista.reduce((acc, tt) => acc + Number(tt.vendidos || 0), 0);
    const totalRecaudo = lista.reduce((acc, tt) => acc + Number(tt.vendidos || 0) * Number(tt.precio || 0), 0);
    const pctGlobal = totalCupos > 0 ? Math.min(100, Math.round((totalVendidos / totalCupos) * 100)) : 0;

    return (
      <div className="pt-4 border-t border-white/10 space-y-3.5">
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

        {/* Tarjeta individual por cada tipo de boleta con barra de ocupación */}
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {lista.map((tt) => {
            const cupo = Number(tt.cupo || tt.capacidad || 0);
            const ocupados = Number(tt.vendidos || 0);
            const disponibles = Math.max(0, cupo - ocupados);
            const pct = cupo > 0 ? Math.min(100, Math.round((ocupados / cupo) * 100)) : 0;
            const subtotal = ocupados * Number(tt.precio || 0);
            const activa = tt.activo !== false;

            return (
              <button
                key={tt.id || tt.nombre}
                type="button"
                onClick={onConfigurar || undefined}
                className="text-left rounded-[18px] bg-white/[0.06] hover:bg-white/[0.11] border border-white/15 p-4 space-y-2.5 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <strong className="block text-[15px] font-semibold text-white truncate">{tt.nombre}</strong>
                    <span className="text-[14px] font-bold text-[#FFDE94] tabular-nums">
                      {formatoMoneda(tt.precio)}
                    </span>
                  </div>
                  <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold border ${
                    tt.es_stand
                      ? 'bg-[#FFDC86]/15 text-[#FFE59B] border-[#FFDC86]/35'
                      : activa
                        ? 'bg-[#14644E]/45 text-[#9FF2D3] border-[#39D38C]/35'
                        : 'bg-white/10 text-[#CBD4E4] border-white/15'
                  }`}>
                    {tt.es_stand ? 'Stand' : activa ? 'Activa' : 'Pausada'}
                  </span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[12.5px]">
                    <span className="text-[#DCE3F1] tabular-nums">
                      {ocupados.toLocaleString('es-CO')} de {cupo.toLocaleString('es-CO')} ocupados
                    </span>
                    <span className="font-semibold text-white tabular-nums">{pct}%</span>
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
                </div>

                <div className="flex items-center justify-between text-[12px] text-[#B8C2D4] pt-1 border-t border-white/10 tabular-nums">
                  <span>Disponibles: {disponibles.toLocaleString('es-CO')}</span>
                  <span>{subtotal > 0 ? `$${subtotal.toLocaleString('es-CO')}` : 'Sin ventas aún'}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  if (id === 'mapa') {
    const mapa = evento?.page_json?.mapa || {};
    const marcadores = Array.isArray(mapa.marcadores) ? mapa.marcadores : [];
    const camaras = Array.isArray(mapa.camaras_sillas) ? mapa.camaras_sillas : [];

    return (
      <div className="pt-4 border-t border-white/10 grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-6 rounded-[18px] overflow-hidden border border-white/15 bg-[#0F131C] relative min-h-[205px]">
          {mapa.imagen_url ? (
            <img
              src={mapa.imagen_url}
              alt="Vista previa del plano del recinto"
              className="w-full h-[215px] object-cover opacity-95"
            />
          ) : (
            <div className="w-full h-[215px] flex flex-col items-center justify-center text-center p-5 bg-white/[0.03]">
              <p className="text-[14.5px] font-semibold text-white">Sin plano 2D cargado todavía</p>
              <p className="text-[13px] text-[#B8C2D4] mt-1">
                Sube el plano del recinto o pídele a GestBot organizar tus zonas.
              </p>
            </div>
          )}

          {/* Pines en vivo sobre la vista previa del plano */}
          {mapa.imagen_url && marcadores.map((m) => (
            <span
              key={m.id || m.codigo}
              title={`${m.codigo || ''} ${m.nombre || ''}`}
              style={{ left: `${Number(m.x || 50)}%`, top: `${Number(m.y || 50)}%` }}
              className="absolute -translate-x-1/2 -translate-y-1/2 px-2 py-0.5 rounded-full bg-[#141417]/90 border border-[#FFDB65] text-[10.5px] font-bold text-[#FFDE94] shadow-md whitespace-nowrap"
            >
              {m.codigo || m.nombre}
            </span>
          ))}

          <div className="absolute bottom-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
            <span className="rounded-full bg-[#141417]/85 border border-white/20 px-3 py-1 text-[12px] font-semibold text-white">
              {mapa.modelo_3d_url ? 'Plano 2D y modelo 3D activos' : 'Plano 2D del recinto'}
            </span>
            {camaras.length > 0 && (
              <span className="rounded-full bg-[#141417]/85 border border-[#FFDB65]/40 px-3 py-1 text-[12px] font-semibold text-[#FFDE94]">
                {camaras.length} vistas 3D
              </span>
            )}
          </div>
        </div>

        <div className="lg:col-span-6 rounded-[18px] bg-white/[0.05] border border-white/10 p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <strong className="text-[13.5px] font-semibold text-[#FFDE94] uppercase tracking-wider">
              Puntos y zonas en el mapa
            </strong>
            <span className="text-[12.5px] text-[#CBD4E4] tabular-nums">{marcadores.length} puntos</span>
          </div>
          {marcadores.length === 0 ? (
            <p className="text-[13.5px] text-[#CBD4E4] py-4">
              Aún no has marcado stands, escenarios ni puertas en el plano.
            </p>
          ) : (
            <div className="space-y-2 max-h-[165px] overflow-y-auto no-scrollbar pr-1">
              {marcadores.slice(0, 6).map((m) => (
                <div
                  key={m.id || m.codigo}
                  className="rounded-[14px] bg-white/[0.05] border border-white/10 px-3 py-2 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {m.codigo && (
                        <span className="rounded-md bg-[#FFDC86]/20 text-[#FFDE94] px-1.5 py-0.5 text-[11px] font-bold">
                          {m.codigo}
                        </span>
                      )}
                      <span className="text-[13.5px] font-semibold text-white truncate">{m.nombre}</span>
                    </div>
                    {m.descripcion && (
                      <p className="text-[12px] text-[#B8C2D4] truncate mt-0.5">{m.descripcion}</p>
                    )}
                  </div>
                  <span className="shrink-0 rounded-full bg-white/10 px-2.5 py-0.5 text-[11.5px] text-[#DCE3F1]">
                    {NOMBRES_TIPO_MARCADOR[m.tipo] || 'Zona'}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (id === 'programa') {
    const lista = Array.isArray(sesiones) && sesiones.length > 0 ? sesiones.slice(0, 4) : DEMO_SESIONES;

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
          {lista.map((s) => (
            <div
              key={s.id || s.titulo}
              className="rounded-[18px] bg-white/[0.06] border border-white/10 p-3.5 flex items-start gap-3"
            >
              <div className="rounded-[12px] bg-[#FFDC86]/15 border border-[#FFDC86]/30 px-2.5 py-1.5 text-center shrink-0 min-w-[68px]">
                <span className="block text-[11.5px] font-bold text-[#FFDE94]">{formatoFechaCorta(s.inicio)}</span>
                <span className="block text-[12px] font-semibold text-white tabular-nums">{formatoHora(s.inicio) || 'Todo el día'}</span>
              </div>
              <div className="min-w-0 flex-1">
                <strong className="block text-[14.5px] font-semibold text-white truncate">{s.titulo}</strong>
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
            </div>
          ))}
        </div>
      </div>
    );
  }

  /* Eslabón 6: Accesos */
  const marcadores = Array.isArray(evento?.page_json?.mapa?.marcadores) ? evento.page_json.mapa.marcadores : [];
  const puertas = marcadores.filter((m) => m.tipo === 'puerta');
  const listaPuertas = puertas.length > 0
    ? puertas
    : [{ id: 'p-default', codigo: 'P-01', nombre: 'Puerta Norte principal', descripcion: 'Ingreso general y acreditación con escáner QR.' }];
  const totalDentro = Number(ingresados ?? evento?.checkins ?? 618);
  const totalEsperado = Math.max(totalDentro, Number(vendidas ?? evento?.aforo_vendido ?? 1420));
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
          {['Entrada', 'Reingreso', 'Entregas y kits', 'Puntos de feria'].map((modo) => (
            <span key={modo} className="rounded-full bg-white/10 px-2.5 py-1 text-[12px] text-[#DCE3F1]">
              {modo}
            </span>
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
          {listaPuertas.map((p) => (
            <div
              key={p.id || p.codigo}
              className="rounded-[14px] bg-white/[0.06] border border-white/10 px-3.5 py-2.5 flex items-center justify-between gap-3"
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
                Operativa
              </span>
            </div>
          ))}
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
