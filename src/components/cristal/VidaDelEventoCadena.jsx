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
      resumen: tienePagina ? `/${evento.slug} · Portada lista` : '',
    },
    {
      listo: tipos.length > 0,
      resumen: tipos.length > 0 ? `${tipos.length} ${tipos.length === 1 ? 'tipo de boleta' : 'tipos de boleta'} · ${cuposTotal.toLocaleString('es-CO')} cupos` : '',
    },
    {
      listo: tieneMapa,
      resumen: tieneMapa ? `${evento.page_json?.mapa?.marcadores?.length || 5} puntos · Plano 2D + 3D .glb` : '',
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
  sesionesCount = 0,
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
              className="mt-2 rounded-[22px] bg-white/[0.07] border border-white/[0.15] px-5 py-4 flex items-center justify-between gap-4 flex-wrap animate-[fadeUp_0.28s_cubic-bezier(0.16,1,0.3,1)_both]"
            >
              <div className="flex items-center gap-3.5 min-w-[220px] flex-1">
                <span className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                  seleccionado.listo
                    ? 'bg-[#FFDC86]/18 text-[#FFDC86] border border-[#FFDC86]/35'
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
                  className="cristal-press inline-flex items-center gap-1.5 rounded-full border border-[#FFDC86]/40 bg-[#FFDC86]/12 hover:bg-[#FFDC86]/22 px-4 py-2.5 text-[14px] font-semibold text-[#FFE59B]"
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

              {seleccionado.id === 'boleteria' && ticketTypes.length > 0 && (
                <div className="w-full flex flex-wrap gap-2 pt-3 border-t border-white/10">
                  {ticketTypes.map((tt) => (
                    <span key={tt.id || tt.nombre} className="rounded-full bg-white/10 border border-white/10 px-3.5 py-1.5 text-[13.5px] text-white">
                      {tt.nombre} · ${Number(tt.precio || 0).toLocaleString('es-CO')} · {tt.cupo || tt.capacidad || 0} cupos
                    </span>
                  ))}
                </div>
              )}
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
