/* src/components/dashboard/GraficasEventoBento.jsx
 * Visualizaciones limpias para el Dashboard Bento del Organizador:
 *   - TarjetaOcupacionBoletas: anillo radial de ocupación + barras cápsula por tipo de boleta.
 *   - TarjetaCalendarioSemanal: tira semanal compacta con sesiones marcadas.
 *   - TarjetaNotificacionesPestanas: avisos y pendientes con píldora elástica deslizante. */

import { useMemo, useState } from 'react';
import NumeroOdometro from './NumeroOdometro.jsx';
import BarraPildoraElastica from './BarraPildoraElastica.jsx';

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

export function TarjetaCalendarioSemanal({
  sesiones = [],
  acento = '#FFDB65',
  onVerAgenda,
}) {
  const dias = useMemo(() => {
    const hoy = new Date();
    hoy.setHours(0, 0, 0, 0);
    const marcas = new Set(
      (sesiones || [])
        .filter((s) => s?.inicio)
        .map((s) => {
          const d = new Date(s.inicio);
          return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
        }),
    );
    return Array.from({ length: 7 }, (_, i) => {
      const f = new Date(hoy);
      f.setDate(hoy.getDate() + i);
      const clave = `${f.getFullYear()}-${f.getMonth()}-${f.getDate()}`;
      return {
        clave,
        dia: f.toLocaleDateString('es-CO', { weekday: 'short' }).replace('.', '').slice(0, 3),
        num: f.getDate(),
        esHoy: i === 0,
        tieneSesion: marcas.has(clave),
      };
    });
  }, [sesiones]);

  const proximas = useMemo(() => (
    (sesiones || []).slice(0, 3)
  ), [sesiones]);

  return (
    <section className="gk-sheet p-5 sm:p-6 space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="gk-kicker">Agenda semanal</p>
          <h3 className="gk-display text-[21px] text-text-1 mt-0.5">
            {new Date().toLocaleDateString('es-CO', { month: 'long', year: 'numeric' })}
          </h3>
        </div>
        {onVerAgenda && (
          <button
            type="button"
            onClick={onVerAgenda}
            className="text-[13.5px] font-semibold text-text-2 hover:text-text-1 hover:underline"
          >
            Ver agenda
          </button>
        )}
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {dias.map((d) => (
          <div
            key={d.clave}
            style={d.esHoy ? { backgroundColor: acento, color: '#141417' } : undefined}
            className={`rounded-2xl py-2.5 flex flex-col items-center justify-center gap-1 border transition-colors ${
              d.esHoy
                ? 'border-transparent font-bold shadow-sm'
                : 'border-border bg-surface-2/40 text-text-2'
            }`}
          >
            <span className="text-[10.5px] uppercase tracking-wider opacity-80">{d.dia}</span>
            <span className="text-[15px] font-bold tabular-nums leading-none">{d.num}</span>
            <span
              className="w-1.5 h-1.5 rounded-full"
              style={{
                backgroundColor: d.tieneSesion
                  ? (d.esHoy ? '#141417' : acento)
                  : 'transparent',
              }}
              aria-hidden="true"
            />
          </div>
        ))}
      </div>

      {proximas.length > 0 ? (
        <div className="divide-y divide-border pt-1">
          {proximas.map((s) => (
            <button
              key={s.id || s.titulo}
              type="button"
              onClick={onVerAgenda}
              className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-surface-2/40 rounded-xl px-2 -mx-2 transition-colors"
            >
              <div className="min-w-0">
                <strong className="block text-[14.5px] font-semibold text-text-1 truncate">{s.titulo}</strong>
                <span className="block text-[12.5px] text-text-2 truncate">
                  {s.ubicacion || 'Lugar por definir'}
                </span>
              </div>
              {s.inicio && (
                <span className="shrink-0 rounded-full bg-surface-2 px-2.5 py-1 text-[11.5px] font-semibold text-text-2 tabular-nums">
                  {new Date(s.inicio).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}
                </span>
              )}
            </button>
          ))}
        </div>
      ) : (
        <p className="text-[13.5px] text-text-2 pt-1">
          No hay sesiones programadas en esta semana todavía.
        </p>
      )}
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
