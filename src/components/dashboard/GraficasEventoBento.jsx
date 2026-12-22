/* src/components/dashboard/GraficasEventoBento.jsx
 * Visualizaciones limpias para el Dashboard Bento del Organizador:
 *   - TarjetaOcupacionBoletas: anillo radial de ocupación + barras cápsula por tipo de boleta.
 *   - TarjetaFlujoProduccionBento: diagrama diario de registros en formularios y boletas vs ingresos en puerta.
 *   - TarjetaCalendarioSemanal: tira semanal clicable por día con agenda detallada.
 *   - TarjetaNotificacionesPestanas: avisos y pendientes con píldora elástica deslizante. */

import { useEffect, useMemo, useState } from 'react';
import NumeroOdometro from './NumeroOdometro.jsx';
import BarraPildoraElastica from './BarraPildoraElastica.jsx';
import { analyticsApi } from '../../api/analytics.js';
import { clientesApi } from '../../api/clientes.js';

export function TarjetaOcupacionBoletas({
  evento,
  vendidas = 0,
  acento = '#FFDB65',
  onIrABoletas,
}) {
  const tipos = Array.isArray(evento?.ticket_types) ? evento.ticket_types : [];
  const aforoTotal = Number(
    evento?.aforo_total
    || tipos.reduce((acc, tt) => acc + Number(tt.cupo || tt.capacidad || 0), 0)
    || 0,
  );
  const vendidasTotal = Number(
    vendidas
    || tipos.reduce((acc, tt) => acc + Number(tt.vendidos || 0), 0)
    || evento?.aforo_vendido
    || 0,
  );
  const recaudo = tipos.reduce(
    (acc, tt) => acc + Number(tt.vendidos || 0) * Number(tt.precio || 0),
    0,
  );
  const pct = aforoTotal > 0 ? Math.min(100, Math.round((vendidasTotal / aforoTotal) * 100)) : 0;

  const radio = 46;
  const circ = 2 * Math.PI * radio;
  const offset = circ - (pct / 100) * circ;

  return (
    <section className="gk-sheet p-5 sm:p-6 space-y-5">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <p className="gk-kicker">Ventas y cupos</p>
          <h3 className="gk-display text-[22px] sm:text-[24px] text-text-1 mt-0.5">
            Ocupación de boletería
          </h3>
        </div>
        {onIrABoletas && (
          <button
            type="button"
            onClick={onIrABoletas}
            className="rounded-full border border-border bg-surface-2/80 hover:bg-surface-3 px-3.5 py-1.5 text-[13px] font-semibold text-text-1 transition-colors"
          >
            Gestionar boletas
          </button>
        )}
      </div>

      {tipos.length === 0 && aforoTotal === 0 ? (
        <div className="rounded-2xl border border-dashed border-border-2 bg-surface-2/40 p-6 text-center space-y-2.5">
          <p className="text-[14.5px] font-semibold text-text-1">Aún no hay boletas configuradas en este evento.</p>
          <p className="text-[13px] text-text-2">Crea tus tipos de entrada para seguir ventas y ocupación en tiempo real.</p>
          {onIrABoletas && (
            <button
              type="button"
              onClick={onIrABoletas}
              className="rounded-full px-4 py-2 text-[13px] font-bold bg-[#141417] text-white dark:bg-[#FFDB65] dark:text-[#141417]"
            >
              Crear primera boleta
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-[200px_1fr] gap-5 items-center">
          {/* Anillo radial animado */}
          <div className="flex flex-col items-center justify-center rounded-2xl border border-border bg-surface-2/40 p-4">
            <div className="relative w-[124px] h-[124px]">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 112 112" aria-hidden="true">
                <circle
                  cx="56"
                  cy="56"
                  r={radio}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="10"
                  className="text-border"
                />
                <circle
                  cx="56"
                  cy="56"
                  r={radio}
                  fill="none"
                  stroke={acento}
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circ}
                  strokeDashoffset={offset}
                  style={{ transition: 'stroke-dashoffset 700ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <NumeroOdometro valor={pct} sufijo="%" className="gk-display text-[28px] leading-none text-text-1" />
                <span className="text-[11px] font-semibold uppercase tracking-wider text-text-3 mt-1">ocupado</span>
              </div>
            </div>
            <p className="text-[13px] font-medium text-text-2 mt-2.5 tabular-nums text-center">
              {vendidasTotal.toLocaleString('es-CO')} de {aforoTotal.toLocaleString('es-CO')} cupos
            </p>
            {recaudo > 0 && (
              <p className="text-[13.5px] font-bold text-text-1 mt-0.5 tabular-nums">
                ${recaudo.toLocaleString('es-CO')} COP
              </p>
            )}
          </div>

          {/* Barras cápsula verticales por tipo de boleta */}
          {tipos.length === 0 ? (
            <div className="text-[13.5px] text-text-2">
              Aforo general definido en <b>{aforoTotal.toLocaleString('es-CO')}</b> cupos. Agrega tipos de boleta para desglosar por categoría.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
              {tipos.slice(0, 6).map((tt) => {
                const cupo = Number(tt.cupo || tt.capacidad || 0);
                const occ = Number(tt.vendidos || 0);
                const p = cupo > 0 ? Math.min(100, Math.round((occ / cupo) * 100)) : 0;
                const libres = Math.max(0, cupo - occ);
                return (
                  <div
                    key={tt.id || tt.nombre}
                    className="rounded-2xl border border-border bg-surface-2/35 p-3 flex flex-col justify-between gap-2.5"
                  >
                    <div className="flex items-end justify-between gap-2 h-24">
                      <div className="w-7 h-full rounded-full bg-surface-3/80 overflow-hidden flex items-end p-0.5">
                        <div
                          className="w-full rounded-full transition-all duration-700"
                          style={{
                            height: `${Math.max(p, occ > 0 ? 12 : 4)}%`,
                            backgroundColor: acento,
                          }}
                        />
                      </div>
                      <div className="text-right min-w-0">
                        <strong className="block text-[18px] leading-none font-bold text-text-1 tabular-nums">
                          {p}%
                        </strong>
                        <span className="block text-[11px] text-text-3 mt-1 tabular-nums">
                          {libres} libres
                        </span>
                      </div>
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13px] font-bold text-text-1 truncate" title={tt.nombre}>
                        {tt.nombre}
                      </p>
                      <p className="text-[11.5px] text-text-2 tabular-nums">
                        {Number(tt.precio || 0) > 0 ? `$${Number(tt.precio).toLocaleString('es-CO')}` : 'Gratis'}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function claveDiaLocal(valor) {
  const d = valor instanceof Date ? valor : new Date(valor);
  if (Number.isNaN(d.getTime())) return '';
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function inicioDiaLocal(valor) {
  const d = valor instanceof Date ? new Date(valor.getTime()) : new Date(valor);
  if (Number.isNaN(d.getTime())) {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    return hoy;
  }
  d.setHours(0, 0, 0, 0);
  return d;
}

function inicioSemanaLunes(valor) {
  const d = inicioDiaLocal(valor);
  const diff = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - diff);
  return d;
}

function diffSemanas(desde, hasta) {
  const ms = inicioSemanaLunes(hasta).getTime() - inicioSemanaLunes(desde).getTime();
  return Math.round(ms / (7 * 86400000));
}

function capitalizar(texto) {
  if (!texto) return '';
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

export function TarjetaFlujoProduccionBento({
  evento,
  acento = '#FFDB65',
  onVerAnalytics,
  onVerPuerta,
}) {
  const [rango, setRango] = useState(14);
  const [analytics, setAnalytics] = useState(null);
  const [clientesData, setClientesData] = useState(null);
  const [cargando, setCargando] = useState(false);
  const [diaActivo, setDiaActivo] = useState('');

  const eventoId = evento?.id;
  const enProduccion = ['publicado', 'en_curso', 'activo'].includes(
    String(evento?.estado || '').toLowerCase(),
  );

  useEffect(() => {
    if (!eventoId) {
      setAnalytics(null);
      setClientesData(null);
      return undefined;
    }
    let activo = true;
    setCargando(true);
    Promise.allSettled([
      analyticsApi.get(eventoId, rango),
      clientesApi.list(eventoId, { limit: 200 }),
    ])
      .then(([an, cl]) => {
        if (!activo) return;
        setAnalytics(an.status === 'fulfilled' ? an.value : null);
        setClientesData(cl.status === 'fulfilled' ? cl.value : null);
      })
      .finally(() => {
        if (activo) setCargando(false);
      });
    return () => { activo = false; };
  }, [eventoId, rango]);

  const { serie, totalRegistros, totalIngresos, tasaAsistencia } = useMemo(() => {
    const porFechaReg = new Map();
    const porFechaIng = new Map();
    const clientes = Array.isArray(clientesData?.clientes) ? clientesData.clientes : [];

    for (const c of clientes) {
      const fReg = claveDiaLocal(c?.created_at);
      if (fReg) porFechaReg.set(fReg, (porFechaReg.get(fReg) || 0) + 1);
      if (c?.checked_in_at) {
        const fIng = claveDiaLocal(c.checked_in_at);
        if (fIng) porFechaIng.set(fIng, (porFechaIng.get(fIng) || 0) + 1);
      }
    }

    const daily = Array.isArray(analytics?.daily) ? analytics.daily : [];
    const resumen = analytics?.resumen || {};
    const stats = clientesData?.stats || {};

    let base = [];
    if (daily.length > 0) {
      base = daily.slice(-rango).map((d) => {
        const fecha = String(d?.fecha || '').slice(0, 10);
        const dt = fecha ? new Date(`${fecha}T12:00:00`) : null;
        const etiqueta = dt && !Number.isNaN(dt.getTime())
          ? dt.toLocaleDateString('es-CO', { day: 'numeric', month: 'short' }).replace('.', '')
          : fecha;
        const registros = Number(d?.tickets ?? porFechaReg.get(fecha) ?? 0);
        const ingresos = Number(porFechaIng.get(fecha) || 0);
        return { fecha, etiqueta, registros, ingresos };
      });
    } else if (porFechaReg.size > 0 || porFechaIng.size > 0) {
      const claves = Array.from(new Set([...porFechaReg.keys(), ...porFechaIng.keys()]))
        .sort()
        .slice(-rango);
      base = claves.map((fecha) => {
        const dt = new Date(`${fecha}T12:00:00`);
        const etiqueta = !Number.isNaN(dt.getTime())
          ? dt.toLocaleDateString('es-CO', { day: 'numeric', month: 'short' }).replace('.', '')
          : fecha;
        return {
          fecha,
          etiqueta,
          registros: porFechaReg.get(fecha) || 0,
          ingresos: porFechaIng.get(fecha) || 0,
        };
      });
    }

    const sumaRegSerie = base.reduce((acc, x) => acc + x.registros, 0);
    const sumaIngSerie = base.reduce((acc, x) => acc + x.ingresos, 0);
    const asistenciasResumen = Number(resumen?.asistencias ?? stats?.usado ?? 0);

    // Si hay asistencias reales totales pero la muestra diaria no trae marcas checked_in_at,
    // repartir proporcionalmente sobre los días activos sin inventar datos para eventos vacíos.
    let serieFinal = base;
    if (sumaIngSerie === 0 && asistenciasResumen > 0 && sumaRegSerie > 0) {
      let restante = asistenciasResumen;
      const activos = base
        .map((item, idx) => ({ item, idx }))
        .filter((x) => x.item.registros > 0);
      serieFinal = base.map((x) => ({ ...x }));
      activos.forEach((x, pos) => {
        const asignado = pos === activos.length - 1
          ? Math.max(0, restante)
          : Math.round((x.item.registros / sumaRegSerie) * asistenciasResumen);
        serieFinal[x.idx].ingresos = Math.min(restante, asignado);
        restante -= serieFinal[x.idx].ingresos;
      });
    }

    const totalReg = Number(resumen?.tickets_total ?? stats?.total ?? sumaRegSerie);
    const totalIng = asistenciasResumen || serieFinal.reduce((acc, x) => acc + x.ingresos, 0);
    const tasa = totalReg > 0
      ? Math.min(100, Math.round((totalIng / totalReg) * 100))
      : Number(resumen?.tasa_asistencia || 0);

    return {
      serie: serieFinal,
      totalRegistros: totalReg,
      totalIngresos: totalIng,
      tasaAsistencia: Math.round(tasa),
    };
  }, [analytics, clientesData, rango]);

  useEffect(() => {
    if (serie.length === 0) {
      setDiaActivo('');
      return;
    }
    setDiaActivo((prev) => (
      serie.some((d) => d.fecha === prev) ? prev : serie[serie.length - 1].fecha
    ));
  }, [serie]);

  const maxValor = Math.max(1, ...serie.map((d) => Math.max(d.registros, d.ingresos)));
  const itemActivo = serie.find((d) => d.fecha === diaActivo) || serie[serie.length - 1] || null;
  const pctActivo = itemActivo && itemActivo.registros > 0
    ? Math.min(100, Math.round((itemActivo.ingresos / itemActivo.registros) * 100))
    : 0;
  const fechaActivaTexto = itemActivo?.fecha
    ? capitalizar(new Date(`${itemActivo.fecha}T12:00:00`).toLocaleDateString('es-CO', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }))
    : '';

  return (
    <section className="gk-sheet p-5 sm:p-6 space-y-5">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="gk-kicker">Ritmo diario del evento</p>
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${
                enProduccion
                  ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                  : 'bg-[#FFDB65]/20 text-[#7A5404] dark:text-[#FFE99E] border-[#D6A526]/40'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${enProduccion ? 'bg-emerald-500' : 'bg-[#D6A526]'}`}
                aria-hidden="true"
              />
              {enProduccion ? 'En producción' : 'Borrador'}
            </span>
          </div>
          <h3 className="gk-display text-[22px] sm:text-[24px] text-text-1">
            Registros e ingresos en puerta por día
          </h3>
        </div>

        <BarraPildoraElastica
          size="sm"
          ariaLabel="Rango de días"
          acento={acento}
          textoAcento="#141417"
          activoId={String(rango)}
          onChange={(id) => setRango(Number(id))}
          items={[
            { id: '7', label: '7 días' },
            { id: '14', label: '14 días' },
            { id: '30', label: '30 días' },
          ]}
        />
      </div>

      {!eventoId ? (
        <div className="rounded-2xl border border-dashed border-border-2 bg-surface-2/35 p-6 text-center text-[13.5px] text-text-2">
          Crea o selecciona un evento para ver el ritmo diario de registros e ingresos.
        </div>
      ) : cargando && serie.length === 0 ? (
        <div className="h-44 rounded-2xl bg-surface-2/50 animate-pulse" aria-label="Cargando diagrama diario" />
      ) : serie.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border-2 bg-surface-2/35 p-6 text-center space-y-2">
          <p className="text-[14.5px] font-semibold text-text-1">
            Aún no hay registros diarios en este periodo.
          </p>
          <p className="text-[13px] text-text-2">
            {enProduccion
              ? 'Comparte tu enlace público de registro o prueba el escáner en puerta para ver el movimiento aquí.'
              : 'Publica el evento para empezar a recibir registros en formularios, boletas e ingresos en puerta.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* 3 KPIs rápidos */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl border border-border bg-surface-2/40 p-3.5 sm:p-4">
              <p className="text-[12px] font-semibold text-text-2 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: acento }} aria-hidden="true" />
                Registrados
              </p>
              <NumeroOdometro
                valor={totalRegistros}
                className="gk-display text-[26px] sm:text-[30px] leading-none text-text-1 mt-1.5"
              />
              <p className="text-[11.5px] text-text-3 mt-1">Formularios y boletas</p>
            </div>

            <div className="rounded-2xl border border-border bg-surface-2/40 p-3.5 sm:p-4">
              <p className="text-[12px] font-semibold text-text-2 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" aria-hidden="true" />
                Ingresos en puerta
              </p>
              <NumeroOdometro
                valor={totalIngresos}
                className="gk-display text-[26px] sm:text-[30px] leading-none text-text-1 mt-1.5"
              />
              <p className="text-[11.5px] text-text-3 mt-1">Validados por QR o NFC</p>
            </div>

            <div className="rounded-2xl border border-border bg-surface-2/40 p-3.5 sm:p-4">
              <p className="text-[12px] font-semibold text-text-2">Asistencia efectiva</p>
              <NumeroOdometro
                valor={tasaAsistencia}
                sufijo="%"
                className="gk-display text-[26px] sm:text-[30px] leading-none text-text-1 mt-1.5"
              />
              <p className="text-[11.5px] text-text-3 mt-1">Relación puerta vs registros</p>
            </div>
          </div>

          {/* Diagrama interactivo de barras cápsula agrupadas por día */}
          <div className="rounded-2xl border border-border bg-surface-2/25 p-3.5 sm:p-5 space-y-3">
            <div className="overflow-x-auto pb-1">
              <div
                className="flex items-end gap-2 sm:gap-3 h-44 min-w-[320px]"
                role="list"
                aria-label="Registros e ingresos por día"
              >
                {serie.map((d) => {
                  const activo = itemActivo?.fecha === d.fecha;
                  const hReg = d.registros > 0 ? Math.max(8, Math.round((d.registros / maxValor) * 100)) : 2;
                  const hIng = d.ingresos > 0 ? Math.max(8, Math.round((d.ingresos / maxValor) * 100)) : 2;
                  return (
                    <button
                      key={d.fecha}
                      type="button"
                      onClick={() => setDiaActivo(d.fecha)}
                      onMouseEnter={() => setDiaActivo(d.fecha)}
                      aria-pressed={activo}
                      aria-label={`${d.etiqueta}: ${d.registros} registros y ${d.ingresos} ingresos en puerta`}
                      className={`flex-1 min-w-[40px] h-full flex flex-col justify-end items-center gap-1.5 rounded-xl px-1 pt-2 pb-1 transition-colors ${
                        activo ? 'bg-surface-3/70 ring-1 ring-border-2' : 'hover:bg-surface-2/60'
                      }`}
                    >
                      <div className="flex items-end justify-center gap-1 w-full h-full">
                        <span
                          className="w-2.5 sm:w-3.5 rounded-full transition-all duration-500"
                          style={{
                            height: `${hReg}%`,
                            backgroundColor: acento,
                            opacity: d.registros > 0 ? (activo ? 1 : 0.72) : 0.2,
                          }}
                        />
                        <span
                          className="w-2.5 sm:w-3.5 rounded-full bg-emerald-500 transition-all duration-500"
                          style={{
                            height: `${hIng}%`,
                            opacity: d.ingresos > 0 ? (activo ? 1 : 0.72) : 0.2,
                          }}
                        />
                      </div>
                      <span className={`text-[10.5px] sm:text-[11px] font-semibold tabular-nums whitespace-nowrap ${activo ? 'text-text-1' : 'text-text-3'}`}>
                        {d.etiqueta}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Franja de detalle del día seleccionado */}
            {itemActivo && (
              <div className="flex items-center justify-between gap-3 flex-wrap rounded-xl border border-border bg-surface/85 px-3.5 py-2.5">
                <div className="flex items-center gap-3 flex-wrap text-[13px]">
                  <strong className="text-text-1 font-semibold">{fechaActivaTexto}</strong>
                  <span className="inline-flex items-center gap-1.5 text-text-2 tabular-nums">
                    <span className="w-2 h-2 rounded-full" style={{ backgroundColor: acento }} aria-hidden="true" />
                    <b className="text-text-1">{itemActivo.registros.toLocaleString('es-CO')}</b> registros
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-text-2 tabular-nums">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" aria-hidden="true" />
                    <b className="text-text-1">{itemActivo.ingresos.toLocaleString('es-CO')}</b> en puerta
                  </span>
                  <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[11.5px] font-semibold text-text-2 tabular-nums">
                    {pctActivo}% asistencia
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  {onVerAnalytics && (
                    <button
                      type="button"
                      onClick={onVerAnalytics}
                      className="rounded-full border border-border bg-surface-2 hover:bg-surface-3 px-3 py-1 text-[12px] font-semibold text-text-1 transition-colors"
                    >
                      Ver analítica
                    </button>
                  )}
                  {onVerPuerta && (
                    <button
                      type="button"
                      onClick={onVerPuerta}
                      className="rounded-full px-3 py-1 text-[12px] font-bold bg-[#141417] text-white dark:bg-[#FFDB65] dark:text-[#141417] transition-opacity hover:opacity-90"
                    >
                      Abrir puerta
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Leyenda */}
          <div className="flex items-center gap-4 flex-wrap text-[12px] text-text-2">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: acento }} aria-hidden="true" />
              Formularios y boletas
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" aria-hidden="true" />
              Ingresos en puerta
            </span>
          </div>
        </div>
      )}
    </section>
  );
}

export function TarjetaCalendarioSemanal({
  sesiones = [],
  fechaEvento = null,
  acento = '#FFDB65',
  onVerAgenda,
}) {
  const hoyLocal = useMemo(() => inicioDiaLocal(new Date()), []);
  const hoyClave = useMemo(() => claveDiaLocal(hoyLocal), [hoyLocal]);

  const sesionesPorDia = useMemo(() => {
    const mapa = new Map();
    const ordenadas = [...(sesiones || [])]
      .filter((s) => s?.inicio && !Number.isNaN(new Date(s.inicio).getTime()))
      .sort((a, b) => new Date(a.inicio) - new Date(b.inicio));
    for (const s of ordenadas) {
      const clave = claveDiaLocal(s.inicio);
      if (!clave) continue;
      if (!mapa.has(clave)) mapa.set(clave, []);
      mapa.get(clave).push(s);
    }
    return { mapa, ordenadas };
  }, [sesiones]);

  const primeraSesion = sesionesPorDia.ordenadas[0] || null;
  const fechaRefEvento = primeraSesion?.inicio || fechaEvento || null;
  const offsetEvento = useMemo(() => (
    fechaRefEvento ? diffSemanas(hoyLocal, fechaRefEvento) : 0
  ), [fechaRefEvento, hoyLocal]);

  const [semanaOffset, setSemanaOffset] = useState(0);
  const [diaClave, setDiaClave] = useState(hoyClave);

  // Al cambiar de evento o llegar sesiones nuevas, ubicar una semana con actividad real.
  useEffect(() => {
    const lunesActual = inicioSemanaLunes(hoyLocal);
    const hayEstaSemana = Array.from({ length: 7 }, (_, i) => {
      const d = new Date(lunesActual);
      d.setDate(lunesActual.getDate() + i);
      return claveDiaLocal(d);
    }).some((k) => sesionesPorDia.mapa.has(k));

    if (hayEstaSemana) {
      setSemanaOffset(0);
      if (sesionesPorDia.mapa.has(hoyClave)) {
        setDiaClave(hoyClave);
      } else {
        const primerDiaSemana = Array.from({ length: 7 }, (_, i) => {
          const d = new Date(lunesActual);
          d.setDate(lunesActual.getDate() + i);
          return claveDiaLocal(d);
        }).find((k) => sesionesPorDia.mapa.has(k));
        setDiaClave(primerDiaSemana || hoyClave);
      }
      return;
    }

    if (primeraSesion?.inicio) {
      const proxima = sesionesPorDia.ordenadas.find(
        (s) => inicioDiaLocal(s.inicio).getTime() >= hoyLocal.getTime(),
      ) || primeraSesion;
      setSemanaOffset(diffSemanas(hoyLocal, proxima.inicio));
      setDiaClave(claveDiaLocal(proxima.inicio));
      return;
    }

    if (fechaEvento && !Number.isNaN(new Date(fechaEvento).getTime())) {
      setSemanaOffset(diffSemanas(hoyLocal, fechaEvento));
      setDiaClave(claveDiaLocal(fechaEvento));
      return;
    }

    setSemanaOffset(0);
    setDiaClave(hoyClave);
  }, [sesionesPorDia, primeraSesion, fechaEvento, hoyLocal, hoyClave]);

  const dias = useMemo(() => {
    const lunes = inicioSemanaLunes(hoyLocal);
    lunes.setDate(lunes.getDate() + semanaOffset * 7);
    return Array.from({ length: 7 }, (_, i) => {
      const f = new Date(lunes);
      f.setDate(lunes.getDate() + i);
      const clave = claveDiaLocal(f);
      const lista = sesionesPorDia.mapa.get(clave) || [];
      return {
        clave,
        fecha: f,
        dia: f.toLocaleDateString('es-CO', { weekday: 'short' }).replace('.', '').slice(0, 3),
        num: f.getDate(),
        esHoy: clave === hoyClave,
        sesiones: lista,
      };
    });
  }, [hoyLocal, hoyClave, semanaOffset, sesionesPorDia.mapa]);

  const diaSeleccionado = dias.find((d) => d.clave === diaClave) || dias[0];
  const mesTitulo = capitalizar(
    diaSeleccionado.fecha.toLocaleDateString('es-CO', { month: 'long', year: 'numeric' }),
  );
  const fechaSeleccionadaTexto = capitalizar(
    diaSeleccionado.fecha.toLocaleDateString('es-CO', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    }),
  );

  const proximoDiaConAgenda = useMemo(() => {
    const selTime = diaSeleccionado.fecha.getTime();
    return sesionesPorDia.ordenadas.find(
      (s) => inicioDiaLocal(s.inicio).getTime() > selTime,
    ) || primeraSesion;
  }, [sesionesPorDia.ordenadas, diaSeleccionado.fecha, primeraSesion]);

  const irASemanaHoy = () => {
    setSemanaOffset(0);
    setDiaClave(hoyClave);
  };

  const irAFecha = (fechaIso) => {
    if (!fechaIso) return;
    setSemanaOffset(diffSemanas(hoyLocal, fechaIso));
    setDiaClave(claveDiaLocal(fechaIso));
  };

  return (
    <section className="gk-sheet p-5 sm:p-6 space-y-4">
      <div className="flex items-start justify-between gap-2 flex-wrap">
        <div>
          <p className="gk-kicker">Agenda semanal</p>
          <h3 className="gk-display text-[21px] text-text-1 mt-0.5">{mesTitulo}</h3>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {semanaOffset !== 0 && (
            <button
              type="button"
              onClick={irASemanaHoy}
              className="rounded-full border border-border bg-surface-2 hover:bg-surface-3 px-2.5 py-1 text-[11.5px] font-semibold text-text-1"
            >
              Hoy
            </button>
          )}
          {fechaRefEvento && semanaOffset !== offsetEvento && (
            <button
              type="button"
              onClick={() => irAFecha(fechaRefEvento)}
              className="rounded-full border border-border bg-surface-2 hover:bg-surface-3 px-2.5 py-1 text-[11.5px] font-semibold text-text-1"
            >
              Semana del evento
            </button>
          )}
          <div className="inline-flex items-center rounded-full border border-border bg-surface-2 p-0.5">
            <button
              type="button"
              onClick={() => setSemanaOffset((w) => w - 1)}
              aria-label="Semana anterior"
              className="w-7 h-7 rounded-full flex items-center justify-center text-text-2 hover:text-text-1 hover:bg-surface-3 transition-colors"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M15 18l-6-6 6-6" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => setSemanaOffset((w) => w + 1)}
              aria-label="Semana siguiente"
              className="w-7 h-7 rounded-full flex items-center justify-center text-text-2 hover:text-text-1 hover:bg-surface-3 transition-colors"
            >
              <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M9 18l6-6-6-6" />
              </svg>
            </button>
          </div>
          {onVerAgenda && (
            <button
              type="button"
              onClick={onVerAgenda}
              className="text-[13px] font-semibold text-text-2 hover:text-text-1 hover:underline ml-1"
            >
              Ver agenda
            </button>
          )}
        </div>
      </div>

      {/* Tira de 7 días clicables */}
      <div className="grid grid-cols-7 gap-1.5" role="group" aria-label="Seleccionar día de la semana">
        {dias.map((d) => {
          const seleccionado = d.clave === diaSeleccionado.clave;
          const totalDia = d.sesiones.length;
          return (
            <button
              key={d.clave}
              type="button"
              onClick={() => setDiaClave(d.clave)}
              aria-pressed={seleccionado}
              aria-label={`${d.fecha.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })}${totalDia > 0 ? `, ${totalDia} actividades` : ''}`}
              style={
                seleccionado
                  ? { backgroundColor: acento, color: '#141417' }
                  : d.esHoy
                    ? { borderColor: acento }
                    : undefined
              }
              className={`rounded-2xl py-2.5 flex flex-col items-center justify-center gap-1 border transition-all ${
                seleccionado
                  ? 'border-transparent font-bold shadow-sm'
                  : 'border-border bg-surface-2/40 text-text-2 hover:bg-surface-2/80 hover:text-text-1'
              }`}
            >
              <span className="text-[10.5px] uppercase tracking-wider opacity-80">{d.dia}</span>
              <span className="text-[15px] font-bold tabular-nums leading-none">{d.num}</span>
              <span className="h-3 flex items-center justify-center">
                {totalDia > 1 ? (
                  <span
                    className={`px-1.5 rounded-full text-[9.5px] font-bold leading-tight ${
                      seleccionado ? 'bg-[#141417]/15 text-[#141417]' : 'bg-surface-3 text-text-1'
                    }`}
                  >
                    {totalDia}
                  </span>
                ) : totalDia === 1 ? (
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: seleccionado ? '#141417' : acento }}
                    aria-hidden="true"
                  />
                ) : null}
              </span>
            </button>
          );
        })}
      </div>

      {/* Panel de agenda del día clicado */}
      <div className="rounded-2xl border border-border bg-surface-2/30 p-3.5 sm:p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <p className="text-[13.5px] font-semibold text-text-1">{fechaSeleccionadaTexto}</p>
          <span className="rounded-full bg-surface-2 border border-border px-2.5 py-0.5 text-[11px] font-semibold text-text-2">
            {diaSeleccionado.sesiones.length === 0
              ? 'Sin actividades'
              : diaSeleccionado.sesiones.length === 1
                ? '1 actividad'
                : `${diaSeleccionado.sesiones.length} actividades`}
          </span>
        </div>

        {diaSeleccionado.sesiones.length > 0 ? (
          <div className="divide-y divide-border">
            {diaSeleccionado.sesiones.map((s) => (
              <button
                key={s.id || `${s.titulo}-${s.inicio}`}
                type="button"
                onClick={onVerAgenda}
                className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-surface-2/60 rounded-xl px-2 -mx-2 transition-colors"
              >
                <div className="min-w-0 space-y-0.5">
                  <strong className="block text-[14px] font-semibold text-text-1 truncate">
                    {s.titulo}
                  </strong>
                  <div className="flex items-center gap-2 flex-wrap text-[12px] text-text-2">
                    <span className="truncate">{s.ubicacion || s.lugar || 'Lugar por definir'}</span>
                    {s.tipo && (
                      <span className="rounded-full bg-surface border border-border px-2 py-0.5 text-[10.5px] font-semibold capitalize text-text-2">
                        {s.tipo}
                      </span>
                    )}
                    {Number(s.inscritos || 0) > 0 && (
                      <span className="text-text-3 tabular-nums">
                        {Number(s.inscritos).toLocaleString('es-CO')} inscritos
                      </span>
                    )}
                  </div>
                </div>
                {s.inicio && (
                  <span className="shrink-0 rounded-full bg-surface border border-border px-2.5 py-1 text-[11.5px] font-semibold text-text-1 tabular-nums">
                    {new Date(s.inicio).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}
                  </span>
                )}
              </button>
            ))}
          </div>
        ) : (
          <div className="py-2 space-y-2.5">
            <p className="text-[13px] text-text-2">
              No hay actividades programadas para este día.
            </p>
            {proximoDiaConAgenda?.inicio && (
              <button
                type="button"
                onClick={() => irAFecha(proximoDiaConAgenda.inicio)}
                className="rounded-full border border-border bg-surface hover:bg-surface-3 px-3 py-1.5 text-[12px] font-semibold text-text-1 transition-colors"
              >
                Ir al próximo día con agenda
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

export function TarjetaNotificacionesPestanas({
  notifs = [],
  solicitudes = [],
  acento = '#FFDB65',
  onAbrirLink,
}) {
  const [tab, setTab] = useState('todo');

  const pendientes = useMemo(
    () => solicitudes.filter((s) => s.estado === 'pendiente' || s.estado === 'abierta'),
    [solicitudes],
  );
  const sinLeer = useMemo(
    () => notifs.filter((n) => !n.leida),
    [notifs],
  );

  const items = useMemo(() => {
    if (tab === 'pendientes') {
      return pendientes.slice(0, 5).map((s) => ({
        id: `sol-${s.id}`,
        titulo: s.titulo || s.asunto || 'Tarea pendiente',
        subtitulo: s.prioridad ? `Prioridad ${s.prioridad}` : 'En espera',
        to: s.evento_id ? `/eventos/${s.evento_id}?s=equipo&t=tareas` : '/mi-espacio',
        tipo: 'pendiente',
      }));
    }
    if (tab === 'avisos') {
      return notifs.slice(0, 5).map((n) => ({
        id: `nt-${n.id}`,
        titulo: n.titulo || n.mensaje || 'Notificación del sistema',
        subtitulo: n.leida ? 'Leída' : 'Sin leer',
        to: n.link || '/notificaciones',
        tipo: n.leida ? 'leida' : 'nueva',
      }));
    }
    const mezcla = [
      ...pendientes.slice(0, 3).map((s) => ({
        id: `sol-${s.id}`,
        titulo: s.titulo || s.asunto || 'Tarea pendiente',
        subtitulo: 'Pendiente del equipo',
        to: s.evento_id ? `/eventos/${s.evento_id}?s=equipo&t=tareas` : '/mi-espacio',
        tipo: 'pendiente',
      })),
      ...notifs.slice(0, 3).map((n) => ({
        id: `nt-${n.id}`,
        titulo: n.titulo || n.mensaje || 'Aviso reciente',
        subtitulo: n.leida ? 'Aviso leído' : 'Nuevo aviso',
        to: n.link || '/notificaciones',
        tipo: n.leida ? 'leida' : 'nueva',
      })),
    ];
    return mezcla.slice(0, 5);
  }, [tab, pendientes, notifs]);

  return (
    <section className="gk-sheet p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <h3 className="gk-display text-[21px] text-text-1">Centro de actividad</h3>
        <button
          type="button"
          onClick={() => onAbrirLink?.('/notificaciones')}
          className="text-[13px] font-semibold text-text-2 hover:text-text-1 hover:underline"
        >
          Ver todo
        </button>
      </div>

      <BarraPildoraElastica
        size="sm"
        ariaLabel="Filtrar actividad"
        acento={acento}
        textoAcento="#141417"
        activoId={tab}
        onChange={setTab}
        items={[
          { id: 'todo', label: 'Todo', badge: pendientes.length + sinLeer.length },
          { id: 'pendientes', label: 'Pendientes', badge: pendientes.length },
          { id: 'avisos', label: 'Avisos', badge: sinLeer.length },
        ]}
      />

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border-2 bg-surface-2/35 p-5 text-center text-[13.5px] text-text-2">
          Todo al día por ahora.
        </div>
      ) : (
        <div className="divide-y divide-border">
          {items.map((it) => (
            <button
              key={it.id}
              type="button"
              onClick={() => onAbrirLink?.(it.to)}
              className="w-full py-3 flex items-center gap-3 text-left hover:bg-surface-2/40 rounded-xl px-2 -mx-2 transition-colors"
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{
                  backgroundColor:
                    it.tipo === 'pendiente'
                      ? '#F59E0B'
                      : it.tipo === 'nueva'
                        ? acento
                        : 'rgba(148,163,184,0.5)',
                }}
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1">
                <strong className="block text-[14px] font-semibold text-text-1 truncate">{it.titulo}</strong>
                <small className="block text-[12px] text-text-2 truncate">{it.subtitulo}</small>
              </span>
              <span className="shrink-0 rounded-full border border-border px-2.5 py-1 text-[11.5px] font-semibold text-text-2">
                Abrir
              </span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

export function TarjetaMisEventosBento({
  eventos = [],
  eventoActivoId,
  acento = '#FFDB65',
  onSeleccionar,
  onAbrirPanel,
  onCrear,
}) {
  const maxBoletas = Math.max(
    1,
    ...eventos.map((ev) => Number(ev?.aforo_vendido || 0)),
  );

  return (
    <section className="gk-sheet p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <p className="gk-kicker">Proyectos</p>
          <h3 className="gk-display text-[21px] text-text-1 mt-0.5">
            Mis eventos ({eventos.length})
          </h3>
        </div>
        {onCrear && (
          <button
            type="button"
            onClick={onCrear}
            className="rounded-full border border-border bg-surface-2 hover:bg-surface-3 px-3.5 py-1.5 text-[12.5px] font-semibold text-text-1"
          >
            + Nuevo
          </button>
        )}
      </div>

      {eventos.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border-2 bg-surface-2/35 p-5 text-center space-y-2.5">
          <p className="text-[13.5px] text-text-2">Todavía no has creado eventos.</p>
          {onCrear && (
            <button
              type="button"
              onClick={onCrear}
              className="rounded-full bg-[#141417] text-white dark:bg-[#FFDB65] dark:text-[#141417] px-4 py-2 text-[13px] font-bold"
            >
              Crear primer evento
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-2.5">
          {eventos.slice(0, 5).map((ev) => {
            const activo = String(ev.id) === String(eventoActivoId);
            const boletas = Number(ev?.aforo_vendido || 0);
            const pctRel = Math.max(boletas > 0 ? 8 : 3, Math.round((boletas / maxBoletas) * 100));
            const estadoTexto = ev.estado === 'publicado'
              ? 'Publicado'
              : ev.estado === 'en_curso'
                ? 'En curso'
                : 'Borrador';
            const inicial = (ev.titulo || 'E').trim().slice(0, 1).toUpperCase();

            return (
              <div
                key={ev.id}
                className={`rounded-2xl border p-3 transition-all space-y-2 ${
                  activo
                    ? 'border-border-2 bg-surface-2/75 ring-1 ring-border-2'
                    : 'border-border bg-surface-2/30 hover:bg-surface-2/55'
                }`}
                style={activo ? { borderColor: `${acento}80` } : undefined}
              >
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onSeleccionar?.(ev.id)}
                    className="flex items-center gap-3 min-w-0 flex-1 text-left"
                  >
                    <span
                      className="w-9 h-9 rounded-xl shrink-0 bg-cover bg-center border border-border flex items-center justify-center text-[13px] font-bold text-text-1"
                      style={{
                        backgroundColor: `${acento}24`,
                        backgroundImage: ev.cover_url ? `url("${ev.cover_url}")` : undefined,
                      }}
                    >
                      {!ev.cover_url && inicial}
                    </span>
                    <span className="min-w-0 flex-1">
                      <strong className="block text-[14px] font-semibold text-text-1 truncate">
                        {ev.titulo}
                      </strong>
                      <small className="block text-[12px] text-text-2 tabular-nums">
                        {boletas.toLocaleString('es-CO')} boletas
                      </small>
                    </span>
                  </button>

                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      ev.estado === 'publicado' || ev.estado === 'en_curso'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30'
                        : 'bg-[#FFDB65]/20 text-[#7A5404] dark:text-[#FFE99E] border border-[#D6A526]/40'
                    }`}
                  >
                    {estadoTexto}
                  </span>

                  <button
                    type="button"
                    onClick={() => onAbrirPanel?.(ev.id)}
                    className="shrink-0 rounded-xl border border-border bg-surface px-2.5 py-1 text-[12px] font-semibold text-text-1 hover:bg-surface-3"
                  >
                    Abrir
                  </button>
                </div>

                <div className="h-1.5 rounded-full bg-surface-3/70 overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${pctRel}%`,
                      backgroundColor: activo ? acento : 'rgba(148,163,184,0.55)',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
