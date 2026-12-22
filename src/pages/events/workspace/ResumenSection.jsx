import { useState, useEffect, useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { tareasApi } from '../../../api/tareas.js';
import { auditoriaApi } from '../../../api/auditoria.js';
import { agendaApi } from '../../../api/agenda.js';
import { equipoApi } from '../../../api/equipo.js';
import { useAuth } from '../../../context/AuthContext.jsx';
import { useI18n } from '../../../context/I18nContext.jsx';
import { useAsistenciaEnVivo } from '../../../hooks/useAsistenciaEnVivo.js';
import VidaDelEventoCadena from '../../../components/cristal/VidaDelEventoCadena.jsx';
import NumeroOdometro from '../../../components/dashboard/NumeroOdometro.jsx';
import {
  TarjetaOcupacionBoletas,
  TarjetaFlujoProduccionBento,
  TarjetaCalendarioSemanal,
} from '../../../components/dashboard/GraficasEventoBento.jsx';
import { colorAcentoEvento } from '../../../lib/temaModulosEvento.js';

/* ──────────────────────────────────────────────────────────────────
   Resumen del evento — Rework Fase 3 (según PDF)
   "Debe responder en menos de diez segundos cómo se encuentra el evento."
   KPIs → actividad → mi trabajo → calendario → Gestbot → info general
   ────────────────────────────────────────────────────────────────── */

export default function ResumenSection({ evento, soyOwner, onEditar, onAnuncio, onEliminar }) {
  const { usuario } = useAuth();
  const { t, lang } = useI18n();
  const [, setSearchParams] = useSearchParams();
  const [tareas, setTareas]       = useState([]);
  const [actividad, setActividad] = useState(null); /* null = sin acceso */
  const [sesiones, setSesiones]   = useState([]);
  const [equipo, setEquipo]       = useState(null);

  /* El resumen es un tablero de cuatro fuentes independientes, y cada una cae
     por su lado a propósito: que la auditoría no responda no puede dejar sin
     tareas a quien abre el evento por la mañana.
     Se traga el error porque cada tarjeta ya dice lo suyo cuando llega vacía, y
     cuatro avisos de error apilados encima del resumen tapan justo lo que se
     vino a mirar. Lo que NO se hace aquí es afirmar nada: ninguna tarjeta dice
     «no hay tareas», dicen «nada por ahora». */
  useEffect(() => {
    // Sin tareas la tarjeta dice «nada por ahora», no «no hay tareas».
    tareasApi.list(evento.id).then(d => setTareas(d.tareas || [])).catch(() => {});
    auditoriaApi.list(evento.id, 12).then(d => setActividad(d.acciones || d.registros || d.auditoria || [])).catch(() => setActividad(null));
    // Igual con el programa: la agenda completa vive en su propia pantalla.
    agendaApi.sessions(evento.id).then(d => setSesiones(d.sesiones || [])).catch(() => {});
    equipoApi.list(evento.id).then(d => setEquipo(d)).catch(() => setEquipo(null));
  }, [evento.id]);

  const miembros = useMemo(() => {
    if (!equipo) return [];
    const lista = [];
    if (equipo.owner) lista.push({ id: 'owner', nombre: equipo.owner.nombre || 'Organizador', avatar: equipo.owner.avatar_url, rol: 'Owner', email: equipo.owner.email, owner: true });
    for (const m of (equipo.miembros || [])) {
      lista.push({ id: m.id, nombre: m.profile?.nombre || m.nombre_invitado || m.email, avatar: m.profile?.avatar_url, rol: m.rol_detail?.nombre || m.rol || 'Miembro', email: m.email, status: m.status });
    }
    return lista;
  }, [equipo]);

  const { ingresados, total: boletasReales } = useAsistenciaEnVivo(evento.id);

  /* Las boletas vendidas, contando filas y no leyendo el contador.
   *
   * `evento.aforo_vendido` es una columna denormalizada que el backend lleva a
   * mano —no hay disparador que la mantenga— y se queda corta: en FESTECH
   * IBAGUÉ marcaba 4.273 con 4.485 boletas emitidas, y el desfase crece
   * mientras el evento vende. Esta pantalla es la primera que se abre por la
   * mañana, así que era el número equivocado en el sitio más visible.
   *
   * `total` sale de la misma petición que ya hace el contador de ingresos justo
   * encima, así que no cuesta una llamada más. `aforo_vendido` queda de
   * respaldo para el primer pintado, antes de que la lista conteste. */
  const vendidas = boletasReales ?? evento.aforo_vendido ?? 0;

  const pct = evento.aforo_total > 0 ? Math.min(100, Math.round(vendidas / evento.aforo_total * 100)) : null;
  const diasRestantes = evento.fecha_inicio
    ? Math.ceil((new Date(evento.fecha_inicio) - new Date()) / 86400000)
    : null;

  /* Mi rol en ESTE evento, sacado de la lista del equipo.
     `equipoApi.list` devuelve `{ owner, miembros }` y no un `mi_rol_id`; la
     fila propia se reconoce por el perfil, que es lo que trae el join. Se
     deriva y no se inventa el campo: pedirle al objeto algo que no manda es
     exactamente el fallo que se está arreglando dos líneas más abajo. */
  const miRolId = useMemo(
    () => (equipo?.miembros || []).find(m => String(m.profile?.id) === String(usuario?.id))?.rol_id || null,
    [equipo, usuario?.id],
  );

  /* «Mis tareas» enseñaba las de TODO el mundo.
     La condición era `!t.asignado_id`, y `asignado_id` no existe en ninguna
     parte: la columna se llama `asignado_user_id`. Así que era siempre cierta
     y pasaban todas. No fallaba —mostraba de más—, que es justo lo que hace
     que nadie lo note.
     Y cuentan también las asignadas a un ROL que sea el mío: una tarea puesta
     a «Puerta» es mía si soy de Puerta, y quedaba fuera igual. */
  const misTareas = useMemo(() =>
    tareas.filter(t => t.estado !== 'hecho' && (
      (!t.asignado_user_id && !t.asignado_rol_id) ||
      String(t.asignado_user_id) === String(usuario?.id) ||
      (t.asignado_rol_id && String(t.asignado_rol_id) === String(miRolId))
    )).slice(0, 5),
  [tareas, usuario?.id, miRolId]);
  const vencidas = useMemo(() =>
    tareas.filter(t => t.estado !== 'hecho' && t.vence_at && new Date(t.vence_at) < new Date()),
  [tareas]);

  /* Gestbot: diagnóstico proactivo del evento */
  const sugerencias = [];
  if (['borrador', 'configuracion'].includes(evento.estado)) sugerencias.push(t('El evento aún no está publicado.'));
  if (vencidas.length > 0) sugerencias.push(vencidas.length === 1
      ? t('Detecté 1 tarea vencida.')
      : t('Detecté {n} tareas vencidas.', { n: vencidas.length }));
  if (pct !== null && pct >= 90) sugerencias.push(t('El aforo va en {pct}%. Considera abrir lista de espera.', { pct }));
  if (!evento.cover_url) sugerencias.push(t('La landing no tiene imagen de portada.'));
  if (sugerencias.length === 0) sugerencias.push(t('Todo en orden por ahora. Pregúntame lo que necesites.'));

  const proximas = useMemo(() => {
    const ahora = new Date();
    return (sesiones || [])
      /* `inicio`, no `inicio_at`. La columna se llama `inicio` y `inicio_at`
         no existe, así que este filtro descartaba TODAS las sesiones y
         «Próximas actividades» salía siempre vacío — en un evento con la
         agenda entera cargada. Un tablero que dice «nada» sin que falle nada. */
      .filter(s => s.inicio && new Date(s.inicio) >= ahora)
      .sort((a, b) => new Date(a.inicio) - new Date(b.inicio))
      .slice(0, 4);
  }, [sesiones]);

  const irATareas = () => setSearchParams({ s: 'equipo', t: 'tareas' });
  const modulosActivos = Array.isArray(evento?.page_json?.modulos) ? evento.page_json.modulos : null;
  const mostrarGastronomia = modulosActivos
    ? modulosActivos.includes('gastronomia')
    : ['feria', 'festival', 'gastronomia'].includes(String(evento?.modalidad || '').toLowerCase());

  const acento = colorAcentoEvento(evento);
  const tiposBoleta = Array.isArray(evento?.ticket_types) ? evento.ticket_types : [];
  const recaudoEstimado = tiposBoleta.reduce(
    (acc, tt) => acc + Number(tt.vendidos || 0) * Number(tt.precio || 0),
    0,
  );
  const tareasAbiertas = tareas.filter(x => x.estado !== 'hecho').length;

  return (
    <div className="space-y-6">
      {/* ── OR01 / CU12 · Vida del evento (Cadena metálica 3D de 6 eslabones + Unión 3D con sonido) ── */}
      <VidaDelEventoCadena
        evento={evento}
        sesiones={sesiones}
        sesionesCount={sesiones.length}
        vendidas={vendidas}
        ingresados={ingresados}
        miembros={miembros}
        onConfigurar={(eslabon) => setSearchParams({ s: eslabon.s, t: eslabon.t })}
        onVerBoletas={() => setSearchParams({ s: 'comercial', t: 'boletas' })}
      />

      {/* ── Franja rápida de Gastronomía (solo cuando aplica al evento) ── */}
      {mostrarGastronomia && (
        <div className="rounded-[20px] bg-[#202126] text-white px-5 py-3.5 flex items-center justify-between gap-3 flex-wrap">
          <span className="text-[15px] font-medium flex items-center gap-2.5">
            <span className="text-[#FFDB65]">●</span>
            Gastronomía y plazoleta POS · Locales y cocina en vivo
          </span>
          <button
            type="button"
            onClick={() => setSearchParams({ s: 'zonas', t: 'gastronomia' })}
            className="rounded-full bg-white text-[#141417] px-4 py-2 text-[14px] font-semibold hover:brightness-95 transition"
          >
            Gestionar plazoleta
          </button>
        </div>
      )}

      {/* ── Operación de la jornada (KPIs Bento con odómetros y acceso directo) ── */}
      <h2 className="gk-display text-[26px] text-text-1 pt-1">Operación de la jornada</h2>
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <button
          type="button"
          onClick={() => setSearchParams({ s: 'comercial', t: 'boletas' })}
          className="gk-sheet p-4 sm:p-5 text-left hover:border-border-2 transition-all hover:-translate-y-0.5 space-y-2"
        >
          <span className="block text-[12px] font-semibold text-text-2">{t('Boletas vendidas')}</span>
          <NumeroOdometro valor={vendidas} className="gk-display text-[28px] sm:text-[32px] leading-none text-text-1" />
          <div className="h-1.5 rounded-full bg-surface-2 overflow-hidden">
            <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.max(pct ?? 0, vendidas > 0 ? 6 : 0)}%`, backgroundColor: acento }} />
          </div>
        </button>

        <button
          type="button"
          onClick={() => setSearchParams({ s: 'zonas', t: 'aforo' })}
          className="gk-sheet p-4 sm:p-5 text-left hover:border-border-2 transition-all hover:-translate-y-0.5 space-y-1.5"
        >
          <span className="block text-[12px] font-semibold text-text-2">{t('Aforo')}</span>
          {pct !== null
            ? <NumeroOdometro valor={pct} sufijo="%" className="gk-display text-[28px] sm:text-[32px] leading-none text-text-1" />
            : <span className="block gk-display text-[24px] leading-none text-text-1">{t('Sin tope')}</span>}
          {evento.aforo_total ? (
            <span className="block text-[12px] text-text-3 tabular-nums">{vendidas} de {evento.aforo_total}</span>
          ) : null}
        </button>

        <button
          type="button"
          onClick={() => setSearchParams({ s: 'asistentes', t: 'checkin' })}
          className="gk-sheet p-4 sm:p-5 text-left hover:border-border-2 transition-all hover:-translate-y-0.5 space-y-1.5"
        >
          <span className="block text-[12px] font-semibold text-text-2">{t('En el evento ahora')}</span>
          <NumeroOdometro valor={Number(ingresados ?? 0)} className="gk-display text-[28px] sm:text-[32px] leading-none text-text-1" />
          <span className="block text-[12px] text-emerald-600 dark:text-emerald-400 font-medium">Abrir puerta</span>
        </button>

        <button
          type="button"
          onClick={() => setSearchParams({ s: 'equipo', t: 'tareas' })}
          className="gk-sheet p-4 sm:p-5 text-left hover:border-border-2 transition-all hover:-translate-y-0.5 space-y-1.5"
        >
          <span className="block text-[12px] font-semibold text-text-2">{t('Tareas abiertas')}</span>
          <NumeroOdometro valor={tareasAbiertas} className="gk-display text-[28px] sm:text-[32px] leading-none text-text-1" />
          {vencidas.length > 0 && (
            <span className="block text-[12px] text-danger font-semibold">{t('{n} vencidas', { n: vencidas.length })}</span>
          )}
        </button>

        <button
          type="button"
          onClick={() => setSearchParams({ s: 'comercial', t: 'dinero' })}
          className="gk-sheet p-4 sm:p-5 text-left hover:border-border-2 transition-all hover:-translate-y-0.5 space-y-1.5 col-span-2 lg:col-span-1"
        >
          <span className="block text-[12px] font-semibold text-text-2">
            {recaudoEstimado > 0 ? 'Recaudo estimado' : (diasRestantes !== null && diasRestantes >= 0 ? t('Días para el evento') : t('Estado'))}
          </span>
          {recaudoEstimado > 0
            ? <NumeroOdometro valor={recaudoEstimado} prefijo="$" className="gk-display text-[24px] sm:text-[26px] leading-none text-text-1" />
            : (diasRestantes !== null && diasRestantes >= 0
              ? <NumeroOdometro valor={diasRestantes} className="gk-display text-[28px] sm:text-[32px] leading-none text-text-1" />
              : <span className="block gk-display text-[24px] leading-none text-text-1 capitalize">{evento.estado || 'Activo'}</span>)}
          <span className="block text-[12px] text-text-3 font-medium">Ver finanzas</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* ── Columna principal ── */}
        <div className="lg:col-span-2 space-y-5 min-w-0">
          <TarjetaOcupacionBoletas
            evento={evento}
            vendidas={vendidas}
            acento={acento}
            onIrABoletas={() => setSearchParams({ s: 'comercial', t: 'boletas' })}
          />
          <TarjetaFlujoProduccionBento
            evento={evento}
            acento={acento}
            onVerAnalytics={() => setSearchParams({ s: 'resumen', t: 'analytics' })}
            onVerPuerta={() => setSearchParams({ s: 'asistentes', t: 'checkin' })}
          />
          <TarjetaCalendarioSemanal
            sesiones={sesiones}
            fechaEvento={evento?.fecha_inicio}
            acento={acento}
            onVerAgenda={() => setSearchParams({ s: 'actividades', t: 'calendario' })}
          />
          {/* Mi trabajo */}
          <Card titulo={t('Mi trabajo')} accion={<button onClick={irATareas} className="text-sm font-medium text-accent hover:underline">{t('Ver tareas')}</button>}>
            {misTareas.length === 0 ? (
              <p className="text-sm text-text-2 py-2">{t('No tienes tareas pendientes en este evento.')}</p>
            ) : (
              <ul className="divide-y divide-border -mx-5">
                {misTareas.map(t => {
                  const vencida = t.vence_at && new Date(t.vence_at) < new Date();
                  return (
                    <li key={t.id} className="flex items-center gap-3 px-5 py-2.5">
                      <span className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${vencida ? 'bg-danger' : t.prioridad === 'alta' ? 'bg-warning' : 'bg-primary'}`} />
                      <p className="text-sm text-text-1 flex-1 truncate">{t.titulo}</p>
                      {t.vence_at && (
                        <span className={`text-xs tabular-nums ${vencida ? 'text-danger' : 'text-text-3'}`}>
                          {new Date(t.vence_at).toLocaleDateString('es-CO', { day: '2-digit', month: 'short' })}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>

          {/* Equipo del evento — quién trabaja y su rol */}
          {miembros.length > 0 && (
            <Card titulo={t('Equipo del evento')}
              accion={(
                <div className="flex items-center gap-3">
                  <div className="hidden sm:flex -space-x-2" aria-hidden="true">
                    {miembros.slice(0, 4).map((m) => (
                      <span
                        key={m.id}
                        className="w-7 h-7 rounded-full border-2 border-surface bg-surface-2 flex items-center justify-center text-[10px] font-bold text-text-1 overflow-hidden"
                      >
                        {m.avatar ? <img src={m.avatar} alt="" className="w-full h-full object-cover" /> : (m.nombre || m.email || 'U').slice(0, 1).toUpperCase()}
                      </span>
                    ))}
                    {miembros.length > 4 && (
                      <span className="w-7 h-7 rounded-full border-2 border-surface bg-surface-3 flex items-center justify-center text-[10px] font-bold text-text-1">
                        +{miembros.length - 4}
                      </span>
                    )}
                  </div>
                  <Link to="?s=equipo&t=equipo" className="text-sm font-medium text-accent hover:underline">{t('Gestionar equipo')}</Link>
                </div>
              )}>
              <ul className="divide-y divide-border -mx-5">
                {miembros.map(m => (
                  <li key={m.id} className="flex items-center gap-3 px-5 py-2.5">
                    <div className="w-9 h-9 rounded-xl overflow-hidden bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white font-semibold text-xs flex-shrink-0">
                      {m.avatar ? <img src={m.avatar} alt="" className="w-full h-full object-cover" /> : (m.nombre || m.email || 'U').slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-text-1 truncate">{m.nombre}</p>
                      {m.email && <p className="text-[11px] text-text-3 truncate">{m.email}</p>}
                    </div>
                    <span className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-1 rounded-md flex-shrink-0
                      ${m.owner ? 'bg-accent/15 text-accent' : 'bg-surface-2 text-text-2'}`}>{m.rol}</span>
                    {m.status === 'pendiente' && <span className="text-[10px] text-warning">pendiente</span>}
                  </li>
                ))}
              </ul>
              <Link to="?s=mensajes&t=chat" className="block mt-3 text-sm font-medium text-accent hover:underline">{t('Escribir al equipo en los chats')}</Link>
            </Card>
          )}

          {/* Actividad reciente (auditoría) */}
          {Array.isArray(actividad) && actividad.length > 0 && (
            <Card titulo={t('Actividad reciente')}>
              <ul className="space-y-2.5">
                {actividad.slice(0, 8).map((a, i) => {
                  const detalle = detalleAccion(a);
                  return (
                    <li key={a.id || i} className="flex items-start gap-2.5">
                      <Avatar actor={a.actor} correo={a.actor_email} />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm text-text-1 leading-snug">
                          <span className="font-medium">{nombreDelActor(a)}</span>
                          {' '}<span className="text-text-2">{describirAccion(a.accion)}</span>
                        </p>
                        {detalle && <p className="text-[13px] text-text-2 leading-snug">{detalle}</p>}
                        {/* La hora exacta, no «hace 18h». Un registro de
                            auditoría se consulta para cuadrar cuándo pasó algo
                            con lo que alguien cuenta que pasó, y para eso
                            «hace 18h» obliga a hacer la resta a mano. Lo
                            relativo se queda en el `title`, que es donde
                            sirve: para leer «ah, fue hoy» de un vistazo. */}
                        <p className="text-[11px] text-text-3 tabular-nums"
                          title={a.created_at ? relativo(a.created_at) : ''}>
                          {a.created_at ? fechaHora(a.created_at) : ''}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </Card>
          )}

          {/* Próximas actividades */}
          {proximas.length > 0 && (
            <Card titulo={t('Próximas actividades')}>
              <ul className="divide-y divide-border -mx-5">
                {proximas.map(s => (
                  <li key={s.id} className="flex items-center gap-3 px-5 py-2.5">
                    <div className="w-11 rounded-lg bg-surface-2 text-center py-1 flex-shrink-0">
                      <p className="text-[9px] uppercase text-text-3 leading-none">{new Date(s.inicio).toLocaleDateString('es-CO', { month: 'short' }).replace('.', '')}</p>
                      <p className="text-sm font-bold font-display text-text-1">{new Date(s.inicio).getDate()}</p>
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-text-1 truncate">{s.titulo}</p>
                      {/* `ubicacion`, que es la columna. `lugar` no existe, así
                          que la sede nunca se enseñaba — y no se notaba porque
                          la lista entera salía vacía por el filtro de arriba. */}
                      <p className="text-xs text-text-3">{new Date(s.inicio).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}{s.ubicacion ? ` · ${s.ubicacion}` : ''}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        {/* ── Columna derecha ── */}
        <div className="space-y-5 min-w-0">
          {/* Gestbot */}
          <div className="rounded-3xl border border-accent/25 bg-gradient-to-br from-accent/15 to-transparent p-5">
            <div className="flex items-center gap-2.5 mb-3">
              <span className="w-8 h-8 rounded-xl bg-accent/25 text-accent flex items-center justify-center">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z" /></svg>
              </span>
              <h3 className="text-sm font-semibold text-text-1">{t('Sugerencias de Gestbot')}</h3>
            </div>
            <ul className="space-y-2 mb-4">
              {sugerencias.slice(0, 3).map((s, i) => (
                <li key={i} className="text-sm text-text-1 leading-snug flex gap-2">
                  <span className="text-accent flex-shrink-0">·</span>{s}
                </li>
              ))}
            </ul>
            <Link to={`/gestbot?evento=${evento.id}&nom=${encodeURIComponent(evento.titulo || '')}`} className="block text-center text-sm font-medium text-white bg-accent hover:bg-accent-light rounded-xl py-2.5 transition-colors">
              Revisar ahora
            </Link>
          </div>

          {/* Información general */}
          <Card titulo={t('Información general')}>
            <div className="space-y-2.5 text-sm">
              <Fila k="Estado" v={evento.estado} />
              <Fila k="Inicio" v={fmt(evento.fecha_inicio)} />
              <Fila k="Fin" v={fmt(evento.fecha_fin)} />
              {evento.categoria?.nombre && <Fila k="Categoría" v={evento.categoria.nombre} />}
              {evento.location_nombre && <Fila k="Lugar" v={evento.location_nombre} />}
              <Fila k="URL pública" v={<a className="text-accent hover:underline font-mono text-xs" href={`/explorar/${evento.slug}`} target="_blank" rel="noreferrer">/{evento.slug}</a>} />
            </div>
          </Card>

          {/* Acciones del evento (movidas aquí desde el header).
              Sin `soyOwner`: quien llama ya decidió cuáles ofrece, y cada una
              llega en `null` si no. Comprobarlo otra vez aquí escondía
              «Redactar anuncio» a quien tiene `publicar_anuncios`, que es una
              función escondida a quien puede usarla — no da error y no se
              descubre. */}
          {(onEditar || onAnuncio || onEliminar) && (
            <Card titulo={t('Acciones del evento')}>
              <div className="space-y-2">
                {onEditar && (
                  <button onClick={onEditar} className="w-full text-left px-3.5 py-2.5 rounded-xl text-sm text-text-2 hover:text-text-1 hover:bg-surface-2 transition-colors flex items-center gap-2.5">
                    <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                    Editar información del evento
                  </button>
                )}
                {onAnuncio && (
                  <button onClick={onAnuncio} className="w-full text-left px-3.5 py-2.5 rounded-xl text-sm text-text-2 hover:text-text-1 hover:bg-surface-2 transition-colors flex items-center gap-2.5">
                    <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z" /></svg>
                    Enviar anuncio al equipo
                  </button>
                )}
                {onEliminar && (
                  <button onClick={onEliminar} className="w-full text-left px-3.5 py-2.5 rounded-xl text-sm text-danger/90 hover:text-danger hover:bg-danger/10 transition-colors flex items-center gap-2.5">
                    <svg className="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    Eliminar evento
                  </button>
                )}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}

function Kpi({ label, valor, sub, alerta }) {
  return (
    <div className="gk-sheet px-5 py-4">
      <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-text-2">{label}</p>
      <p className="gk-display text-[34px] text-text-1 tabular-nums capitalize mt-1.5 leading-none">{valor}</p>
      {sub && <p className="text-[13px] text-text-2 mt-1.5">{sub}</p>}
      {alerta && <p className="text-[13px] text-danger font-semibold mt-1">{alerta}</p>}
    </div>
  );
}
function Card({ titulo, accion, children }) {
  return (
    <section className="rounded-3xl border border-border bg-surface/60 overflow-hidden">
      <header className="flex items-center justify-between px-5 py-3.5 border-b border-border">
        <h2 className="text-sm font-semibold text-text-1">{titulo}</h2>
        {accion}
      </header>
      <div className="px-5 py-4">{children}</div>
    </section>
  );
}
function Fila({ k, v }) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="text-text-3 flex-shrink-0">{k}</span>
      <span className="text-text-1 text-right capitalize">{v || '—'}</span>
    </div>
  );
}
function fmt(d) {
  return d ? new Date(d).toLocaleString('es-CO', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';
}
function relativo(iso) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 3600)  return `hace ${Math.max(1, Math.floor(diff / 60))}m`;
  if (diff < 86400) return `hace ${Math.floor(diff / 3600)}h`;
  return `hace ${Math.floor(diff / 86400)}d`;
}

/* El día y la hora, que es lo que se le pide a un registro de auditoría.
   Mismo formato que la tabla de Auditoría en Equipo y roles, para que las dos
   pantallas no cuenten la misma hora de dos maneras. El año sólo si no es
   este: en un evento que dura una semana, «2 sep, 14:32» se lee mejor. */
function fechaHora(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const esteAno = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleString('es-CO', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
    ...(esteAno ? {} : { year: 'numeric' }),
  });
}

/* La foto de quien hizo el cambio, con su inicial de respaldo.
   El endpoint de auditoría ya devolvía `actor.avatar_url` desde el principio
   —la consulta lo pide— y esta pantalla lo ignoraba: pintaba un punto de
   color. Ver quién fue de un vistazo es la mitad de para qué sirve un
   registro de actividad. */
function Avatar({ actor, correo }) {
  const inicial = (actor?.nombre?.[0] || correo?.[0] || '?').toUpperCase();
  return (
    <div className="w-7 h-7 rounded-full overflow-hidden bg-gradient-to-br from-primary to-accent
                    flex items-center justify-center text-white text-[10px] font-semibold flex-shrink-0 mt-0.5">
      {actor?.avatar_url
        ? <img src={actor.avatar_url} alt="" className="w-full h-full object-cover" />
        : inicial}
    </div>
  );
}
/* Cada acción que el backend audita, dicha como se lo contarías a alguien.

   El diccionario cubría ocho y el backend registra catorce, así que las que
   faltaban caían al `replace(/\./g,' ')` de abajo y salían como
   «alguien equipo invitar»: el identificador interno con los puntos
   cambiados por espacios. No es que estuviera mal traducido — es que no
   estaba traducido.

   Si mañana aparece una acción nueva sin entrada aquí, se dice «hizo un
   cambio (id.interno)»: sigue siendo legible y además delata que falta
   añadirla, en vez de disfrazarse de frase. */
const ACCIONES = {
  'evento.crear'            : 'creó el evento',
  'evento.editar'           : 'editó el evento',
  'evento.borrar'           : 'borró el evento',
  'evento.estado'           : 'cambió el estado del evento',
  'evento.publicar'         : 'publicó el evento',
  'evento.formulario.editar': 'cambió el formulario de compra',
  'pagina.editar'           : 'editó la página pública',
  'equipo.invitar'          : 'invitó a alguien al equipo',
  'equipo.quitar'           : 'quitó a alguien del equipo',
  'equipo.rol'              : 'cambió el rol de un miembro',
  'rol.crear'               : 'creó un rol',
  'rol.editar'              : 'editó un rol',
  'rol.borrar'              : 'borró un rol',
  'ticket.crear'            : 'creó un tipo de boleta',
  'ticket.editar'           : 'editó un tipo de boleta',
  'ticket.borrar'           : 'borró un tipo de boleta',
  'tarea.crear'             : 'creó una tarea',
  'tarea.editar'            : 'actualizó una tarea',
  /* La agenda no se auditaba y es de lo que más se toca entre varias
     personas: quien monta el programa, quien lo corrige y quien mueve una
     charla de sala suelen ser tres distintas. */
  'sesion.crear'            : 'agregó un sub-evento',
  'sesion.editar'           : 'editó un sub-evento',
  'sesion.borrar'           : 'borró un sub-evento',
  'aforo.limpiar'           : 'puso a cero el contador de una zona',
};

function describirAccion(a) {
  if (!a) return 'hizo un cambio';
  return ACCIONES[a] || `hizo un cambio (${a})`;
}

/* A quién señalar. La API devuelve el perfil en `actor` —así se llama la
   relación en la consulta— y la pantalla leía `usuario` y `autor`, que no
   existen. Por eso TODAS las líneas decían «Alguien», incluso las del propio
   dueño del evento.

   Si el perfil se borró queda el correo, que se guarda aparte justo para
   esto; y sólo si tampoco está, «Alguien». */
function nombreDelActor(a) {
  const n = a?.actor?.nombre?.trim();
  if (n) return n;
  const correo = a?.actor_email?.trim();
  if (correo) return correo.split('@')[0];
  return 'Alguien';
}

/* Lo que se tocó, cuando el registro lo sabe. «editó el evento» es cierto
   pero no dice nada; «editó el evento · título, aforo» sí. */
function detalleAccion(a) {
  const d = a?.detalle;
  if (!d || typeof d !== 'object') return '';
  if (Array.isArray(d.campos) && d.campos.length) {
    return d.campos.slice(0, 4).join(', ') + (d.campos.length > 4 ? '…' : '');
  }
  return [d.titulo, d.nombre, d.email, d.rol, d.estado].find(v => typeof v === 'string' && v.trim()) || '';
}
