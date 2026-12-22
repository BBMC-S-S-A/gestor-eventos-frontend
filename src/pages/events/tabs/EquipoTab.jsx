import { useEffect, useState } from 'react';
import { confirmDialog } from '../../../components/ui/Confirm.jsx';
import { equipoApi } from '../../../api/equipo.js';
import { rolesApi }  from '../../../api/roles.js';
import { useToast }  from '../../../context/ToastContext.jsx';
import Spinner       from '../../../components/ui/Spinner.jsx';
import GLoader       from '../../../components/ui/GLoader.jsx';
import PermisosSelector from '../../../components/permisos/PermisosSelector.jsx';
import { useAuth } from '../../../context/AuthContext.jsx';

/* Tab Equipo y roles — flujo en dos pasos:
   1. Definir los roles del evento (vienen 6 defaults, puedes editar/crear/borrar)
   2. Invitar gente asignándolos a un rol existente */

export default function EquipoTab({ evento }) {
  const [equipo,  setEquipo]  = useState(null);
  const [roles,   setRoles]   = useState([]);
  /* El catalogo de permisos, tal como lo conoce el SERVIDOR. La lista local
     solo pone la redaccion; si el servidor conoce uno que aqui no esta, sale
     igual y se puede conceder. */
  const [catalogo, setCatalogo] = useState(null);
  const [loading, setLoading] = useState(true);
  /* Si se pudieron LEER los roles. Leerlos pide `gestionar_roles`, y a esta
     pestaña se entra tambien con `invitar_staff` o `remover_miembros`: quien
     tenia uno de esos dos veia la pestaña entera en blanco con un error, porque
     las dos peticiones iban en el mismo `Promise.all` y un 403 en los roles se
     llevaba por delante la lista del equipo. Sin poder hacer lo unico que si
     podia hacer. */
  const [hayRoles, setHayRoles] = useState(true);
  const { error: toastErr } = useToast();

  const reload = async () => {
    setLoading(true);
    try {
      /* Por separado y a proposito: cada peticion pide su permiso, asi que
         cada una tiene que poder fallar sola. */
      const eq = await equipoApi.list(evento.id);
      setEquipo(eq);
      const rs = await rolesApi.list(evento.id).catch(() => null);
      setHayRoles(Boolean(rs));
      setRoles(rs?.roles || []);
      setCatalogo(rs?.catalogo || null);
    } catch (e) {
      toastErr(e.message);
    } finally { setLoading(false); }
  };

  useEffect(() => { reload(); /* eslint-disable-next-line */ }, [evento.id]);

  if (loading) return (
    <GLoader message="Cargando equipo..." />
  );

  return (
    <div className="space-y-7">
      {/* Sin `gestionar_roles` no se leen ni se guardan: la seccion entera
          sobra, y enseñarla vacia invita a crear un rol que el servidor va a
          rechazar. */}
      {hayRoles && (
        <RolesSection
          eventoId={evento.id}
          roles={roles}
          catalogo={catalogo}
          onChange={reload}
        />
      )}

      <MiembrosSection
        eventoId={evento.id}
        equipo={equipo}
        roles={roles}
        onChange={reload}
      />

      <RankingEquipoSection eventoId={evento.id} />

      <AuditoriaSection eventoId={evento.id} />
    </div>
  );
}

/* ─────────── AUDITORÍA ─────────── */
const ACCION_LABEL = {
  'evento.crear'  : 'Creó el evento',
  'evento.editar' : 'Editó el evento',
  'evento.estado' : 'Cambió el estado',
  'evento.borrar' : 'Eliminó el evento',
  'equipo.invitar': 'Invitó a alguien',
  'equipo.rol'    : 'Cambió un rol',
  'equipo.quitar' : 'Quitó a un miembro',
  'rol.crear'     : 'Creó un rol',
  'rol.editar'    : 'Editó un rol',
  'rol.borrar'    : 'Borró un rol',
  'ticket.crear'  : 'Creó un tipo de boleta',
  'ticket.editar' : 'Editó un tipo de boleta',
  'ticket.borrar' : 'Borró un tipo de boleta',
  'sesion.crear'  : 'Agregó un sub-evento',
  'sesion.editar' : 'Editó un sub-evento',
  'sesion.borrar' : 'Borró un sub-evento',
  'aforo.limpiar' : 'Puso a cero el contador de una zona',
};

/* Cuántos apuntes por página. El mismo número que las demás listas del panel. */
const AUDITORIA_POR_PAGINA = 50;

function AuditoriaSection({ eventoId }) {
  const [log, setLog]       = useState([]);
  const [loading, setLoading] = useState(true);
  const [pro, setPro]       = useState(true);
  /* Se servían los últimos 100 y no se decía. En un evento con equipo, cien
     apuntes son un día: «quién tocó qué» contestaba sobre hoy y parecía
     contestar sobre el evento entero — y esa es justo la pregunta que se hace
     cuando algo salió mal la semana pasada. */
  const [pagina, setPagina] = useState(1);
  const [tramo, setTramo]   = useState({ total: 0, paginas: 1 });
  /* Qué acciones EXISTEN en este evento. Las manda el servidor: una lista de
     acciones posibles escrita a mano acaba ofreciendo una que ya nadie escribe
     y faltándole la nueva. */
  const [acciones, setAcciones] = useState([]);
  const [accion, setAccion] = useState('');

  useEffect(() => {
    let activo = true;
    import('../../../api/auditoria.js')
      .then(m => m.auditoriaApi.list(eventoId, {
        page: pagina, limit: AUDITORIA_POR_PAGINA, ...(accion ? { accion } : {}),
      }))
      .then(d => {
        if (!activo) return;
        setLog(d.auditoria || []);
        setTramo({ total: d.total ?? (d.auditoria || []).length, paginas: d.paginas ?? 1 });
        if (Array.isArray(d.acciones)) {
          setAcciones([...new Set(d.acciones.map((x) => (typeof x === 'string' ? x : x?.accion)).filter(Boolean))]);
        }
      })
      .catch(e => {
        if (e.response?.status === 402) { if (activo) setPro(false); }
      })
      .finally(() => { if (activo) setLoading(false); });
    return () => { activo = false; };
  }, [eventoId, pagina, accion]);

  const fmt = (iso) => new Date(iso).toLocaleString('es-CO', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

  return (
    <section>
      <div className="mb-3 flex items-center gap-2 flex-wrap">
        <h3 className="text-lg font-bold font-display text-text-1 tracking-tight">Auditoría</h3>
        <span className="badge badge-purple text-[10px]">Pro</span>
        {tramo.total > 0 && (
          <span className="text-xs text-text-3 tabular-nums">{tramo.total} apuntes</span>
        )}
        {/* Buscar a mano entre cien es viable; entre mil, no. Y este registro
            crece durante toda la vida del evento.
            Las opciones son las acciones que EXISTEN aquí, no un catálogo
            escrito a mano — y por eso una acción sin etiqueta sale con su id
            crudo en vez de desaparecer del filtro. */}
        {acciones.length > 1 && (
          <select
            value={accion}
            onChange={e => { setAccion(e.target.value); setPagina(1); }}
            className="input bg-surface-2 rounded-xl py-1.5 text-xs w-auto ml-auto">
            <option value="">Todo lo que pasó</option>
            {acciones.map(a2 => <option key={a2} value={a2}>{ACCION_LABEL[a2] || a2}</option>)}
          </select>
        )}
      </div>

      {loading ? (
        <div className="rounded-3xl border border-border bg-surface/40 p-6"><Spinner size="md" /></div>
      ) : !pro ? (
        <div className="rounded-3xl border border-accent/30 bg-accent/5 px-6 py-10 text-center">
          <p className="text-base font-semibold text-text-1 mb-1">Auditoría no disponible</p>
          <p className="text-sm text-text-2 max-w-sm mx-auto leading-relaxed">
            Registrá quién hizo qué en tu evento (cambios de roles, ediciones, tickets, equipo). Activá Pro desde Configuración → Pagos.
          </p>
        </div>
      ) : log.length === 0 ? (
        <div className="rounded-3xl border border-border bg-surface/40 px-6 py-10 text-center">
          <p className="text-sm text-text-3">Sin acciones registradas todavía.</p>
        </div>
      ) : (
        <div className="rounded-3xl border border-border bg-surface/40 overflow-hidden">
          {log.map(a => (
            <div key={a.id} className="flex items-center gap-3 px-5 py-3 border-b border-border last:border-0 hover:bg-surface-2/30 transition-colors">
              <div className="w-8 h-8 rounded-lg overflow-hidden bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
                {a.actor?.avatar_url
                  ? <img src={a.actor.avatar_url} alt="" className="w-full h-full object-cover" />
                  : (a.actor?.nombre?.[0] || a.actor_email?.[0] || '?').toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-text-1">
                  <span className="font-medium">{a.actor?.nombre || a.actor_email || 'Alguien'}</span>
                  {' · '}
                  <span className="text-text-2">{ACCION_LABEL[a.accion] || a.accion}</span>
                  {/* En el teléfono la fecha va en la misma línea del actor. */}
                  <span className="sm:hidden text-[11px] text-text-3 tabular-nums"> · {fmt(a.created_at)}</span>
                </p>
                {a.detalle && Object.keys(a.detalle).length > 0 && (
                  <p className="text-xs text-text-3 truncate">
                    {Object.entries(a.detalle).map(([k, v]) => `${k}: ${valorAuditoria(v)}`).join(' · ')}
                  </p>
                )}
              </div>
              <span className="hidden sm:block text-[11px] text-text-3 tabular-nums whitespace-nowrap">{fmt(a.created_at)}</span>
            </div>
          ))}
        </div>
      )}

      {/* El paginador. Sin el, el registro contestaba sobre el ultimo dia y
          parecia contestar sobre el evento entero. */}
      {!loading && pro && tramo.paginas > 1 && (
        <div className="flex items-center justify-between gap-3 mt-3 px-1">
          <p className="text-xs text-text-3 tabular-nums">
            {(pagina - 1) * AUDITORIA_POR_PAGINA + 1}–{(pagina - 1) * AUDITORIA_POR_PAGINA + log.length} de {tramo.total}
          </p>
          <div className="flex items-center gap-2">
            <button onClick={() => setPagina(p => Math.max(1, p - 1))} disabled={pagina <= 1}
              className="btn-secondary btn-sm">Anterior</button>
            <span className="text-xs text-text-3 tabular-nums px-1">{pagina} / {tramo.paginas}</span>
            <button onClick={() => setPagina(p => Math.min(tramo.paginas, p + 1))} disabled={pagina >= tramo.paginas}
              className="btn-secondary btn-sm">Siguiente</button>
          </div>
        </div>
      )}
    </section>
  );
}

/* ─────────── RANKING DE EQUIPO (gamificación por evento) ─────────── */
function RankingEquipoSection({ eventoId }) {
  const [ranking, setRanking] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let activo = true;
    import('../../../api/loyalty.js')
      .then(m => m.loyaltyApi.rankingEvento(eventoId))
      .then(d => { if (activo) setRanking(d.ranking || []); })
      /* El ranking de puntos es un añadido al final de la pestaña; el equipo y
         los roles, que es a lo que se viene, traen su propio error. */
      .catch(() => {})
      .finally(() => { if (activo) setLoading(false); });
    return () => { activo = false; };
  }, [eventoId]);

  return (
    <section>
      <div className="mb-3">
        <h3 className="text-lg font-bold font-display text-text-1 tracking-tight">Ranking del equipo</h3>
        <p className="text-sm text-text-2 mt-0.5">Puntos ganados por tareas completadas y check-ins operados en este evento.</p>
      </div>
      <div className="rounded-3xl border border-border bg-surface/40 overflow-hidden">
        {loading ? (
          <div className="p-6"><Spinner size="md" /></div>
        ) : ranking.length === 0 ? (
          <p className="text-sm text-text-3 text-center py-10">
            Todavía nadie sumó puntos en este evento. Completar tareas u operar check-ins otorga puntos al equipo.
          </p>
        ) : (
          ranking.map(r => (
            <div key={r.user_id}
              className={`flex items-center gap-3 px-5 py-3 border-b border-border last:border-0 ${r.es_yo ? 'bg-primary/10' : ''}`}>
              <span className={`w-7 text-center text-sm font-bold font-display tabular-nums ${r.posicion <= 3 ? 'text-warning' : 'text-text-3'}`}>
                {r.posicion}
              </span>
              <div className="w-8 h-8 rounded-lg overflow-hidden bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
                {r.avatar_url ? <img src={r.avatar_url} alt="" className="w-full h-full object-cover" /> : (r.nombre?.[0] || 'U').toUpperCase()}
              </div>
              <span className="flex-1 text-sm font-medium text-text-1 truncate">
                {r.nombre}{r.es_yo && <span className="text-xs text-primary-light ml-1.5">(vos)</span>}
              </span>
              <span className="text-sm font-bold text-text-1 tabular-nums">{r.puntos.toLocaleString('es-CO')} pts</span>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

/* ─────────── ROLES ─────────── */

function RolesSection({ eventoId, roles, catalogo, onChange }) {
  const [creating, setCreating] = useState(false);
  const [working, setWorking]   = useState(false);
  const [draft, setDraft]       = useState({ nombre: '', descripcion: '', permissions: [] });
  const [partirDe, setPartirDe] = useState('');
  /* Arriba, antes de `copiarDe`: funcionaba igual declarado abajo —el cierre se
     ejecuta mucho después— pero leerlo así hace dudar a cualquiera. */
  const { success, error: toastErr } = useToast();

  /* ── Partir de un rol que ya existe ──────────────────────────────────────
   *
   * De la capacitación de logística: «tuve que darle permisos muy altos para
   * que pudieran operar».
   *
   * El coste no está en los clics: medido sobre el rol de logística de
   * TechNova (8 permisos), desde cero son 8 clics y partiendo de «Atención»
   * son 5. La diferencia de verdad es que desde cero hay que LEER Y DECIDIR
   * las 31 casillas una por una, sabiendo de antemano cuál abre qué; partiendo
   * de un rol que ya funciona, se reconoce una forma y se recorta.
   *
   * Y por eso la lista dice cuántos permisos trae cada uno: partir de
   * «Coordinador» para este rol sale PEOR —13 clics, nueve de ellos quitando—
   * y el número lo dice antes de elegir.
   *
   * Copia SÓLO los permisos, no el nombre ni la descripción: son dos roles
   * distintos y llamarlos igual es de lo poco que no se puede deshacer desde
   * esta pantalla.
   *
   * Si ya había casillas marcadas se pregunta antes. Reemplazar en silencio lo
   * que alguien acaba de marcar es justo el fallo que llevamos toda la semana
   * quitando de otros sitios. */
  const copiarDe = async (id) => {
    const rol = roles.find(r => String(r.id) === String(id));
    if (!rol) { setPartirDe(''); setDraft(p => ({ ...p, permissions: [] })); return; }

    const suyos = rol.permissions || [];
    if (draft.permissions.length && !(await confirmDialog({
      title: `Partir de «${rol.nombre}»`,
      message: `Ya llevas ${draft.permissions.length} ${draft.permissions.length === 1 ? 'permiso marcado' : 'permisos marcados'}. Se reemplazan por los ${suyos.length} de «${rol.nombre}».`,
      confirmLabel: 'Reemplazar',
    }))) return;

    setPartirDe(String(id));
    setDraft(p => ({ ...p, permissions: [...suyos] }));
    success(`Copiados ${suyos.length} permisos de «${rol.nombre}». Quita lo que no haga falta.`);
  };
  const [editing, setEditing]   = useState(null); // id del rol en edición

  const onCrear = async (e) => {
    e.preventDefault();
    if (!draft.nombre.trim()) return;
    setWorking(true);
    try {
      await rolesApi.crear(eventoId, draft);
      success('Rol creado.');
      setDraft({ nombre: '', descripcion: '', permissions: [] });
      /* También el «partir de»: sin esto, el siguiente rol abre diciendo que
         parte de uno cuyas casillas ya no están marcadas. */
      setPartirDe('');
      setCreating(false);
      onChange();
    } catch (e) { toastErr(e.message); }
    finally    { setWorking(false); }
  };

  const onBorrar = async (rol) => {
    if (!(await confirmDialog({ message:(`¿Borrar el rol "${rol.nombre}"?`), danger:true }))) return;
    try {
      await rolesApi.borrar(eventoId, rol.id);
      success('Rol borrado.');
      onChange();
    } catch (e) { toastErr(e.message); }
  };

  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-text-3 font-semibold">Paso 1</p>
          <h2 className="text-2xl font-bold font-display text-text-1 tracking-tight mt-0.5">Roles del evento</h2>
          <p className="text-sm text-text-2 mt-1">
            Define qué roles necesita tu equipo. Después invitas y asignas.
          </p>
        </div>
        <button onClick={() => setCreating(v => !v)} className="btn-secondary btn-sm">
          <PlusIcon className="w-3.5 h-3.5" />
          Nuevo rol
        </button>
      </div>

      {creating && (
        <form onSubmit={onCrear}
          className="rounded-2xl border border-border bg-surface/40 p-5 animate-[fadeUp_0.3s_ease_both] space-y-4"
        >
          {/* Arriba de todo: es la primera decisión, no un extra. Puesto abajo,
              se encuentra cuando ya marcaste las casillas a mano. */}
          {roles.length > 0 && (
            <div className="field">
              <label className="label">Partir de un rol que ya existe</label>
              <select value={partirDe} onChange={e => copiarDe(e.target.value)} className="input-form">
                <option value="">Desde cero, sin permisos</option>
                {roles.map(r => (
                  <option key={r.id} value={r.id}>
                    {r.nombre} · {(r.permissions || []).length} permisos
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-text-3 mt-1.5">
                Copia sus permisos como punto de partida y después quitas lo que sobre.
                Elige uno parecido al que necesitas: partir de uno muy ancho da más trabajo
                que empezar de cero.
              </p>
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="field">
              <label className="label">Nombre *</label>
              <input
                value={draft.nombre}
                onChange={e => setDraft(p => ({ ...p, nombre: e.target.value }))}
                placeholder="Ej: Encargado de música"
                className="input-form"
                required autoFocus
              />
            </div>
            <div className="field">
              <label className="label">Descripción (opcional)</label>
              <input
                value={draft.descripcion}
                onChange={e => setDraft(p => ({ ...p, descripcion: e.target.value }))}
                placeholder="Qué hace este rol"
                className="input-form"
              />
            </div>
          </div>

          <PermisosSelector
            catalogo={catalogo}
            value={draft.permissions}
            onChange={v => setDraft(p => ({ ...p, permissions: v }))}
          />

          <div className="flex items-center justify-end gap-2">
            <button type="button"
              onClick={() => { setCreating(false); setPartirDe(''); setDraft({ nombre: '', descripcion: '', permissions: [] }); }}
              className="btn-ghost btn-sm">Cancelar</button>
            <button type="submit" disabled={working} className="btn-primary btn-sm">
              {working ? <><Spinner size="sm" /> Creando...</> : 'Crear rol'}
            </button>
          </div>
        </form>
      )}

      <div className="grid sm:grid-cols-2 gap-3">
        {roles.map(r => (
          <RolCard
            key={r.id}
            rol={r}
            eventoId={eventoId}
            catalogo={catalogo}
            isEditing={editing === r.id}
            onStartEdit={() => setEditing(r.id)}
            onCancelEdit={() => setEditing(null)}
            onSaved={() => { setEditing(null); onChange(); }}
            onDelete={() => onBorrar(r)}
          />
        ))}
      </div>
    </section>
  );
}

function RolCard({ rol, eventoId, catalogo, isEditing, onStartEdit, onCancelEdit, onSaved, onDelete }) {
  const [draft, setDraft] = useState({
    nombre: rol.nombre,
    descripcion: rol.descripcion || '',
    permissions: rol.permissions || [],
  });
  const [saving, setSaving] = useState(false);
  const { success, error: toastErr } = useToast();

  const save = async () => {
    if (!draft.nombre.trim()) return;
    setSaving(true);
    try {
      await rolesApi.editar(eventoId, rol.id, draft);
      success('Rol actualizado.');
      onSaved();
    } catch (e) { toastErr(e.message); }
    finally    { setSaving(false); }
  };

  if (isEditing) {
    return (
      <div className="sm:col-span-2 rounded-2xl border border-primary/30 bg-surface/40 p-5 space-y-4 animate-[fadeUp_0.2s_ease_both]">
        <div className="grid sm:grid-cols-2 gap-3">
          <input
            value={draft.nombre}
            onChange={e => setDraft(p => ({ ...p, nombre: e.target.value }))}
            className="input-form font-medium"
            autoFocus
          />
          <input
            value={draft.descripcion}
            onChange={e => setDraft(p => ({ ...p, descripcion: e.target.value }))}
            placeholder="Descripción"
            className="input-form"
          />
        </div>
        <PermisosSelector
          catalogo={catalogo}
          value={draft.permissions}
          onChange={v => setDraft(p => ({ ...p, permissions: v }))}
        />
        <div className="flex items-center justify-end gap-2">
          <button onClick={onCancelEdit} className="btn-ghost btn-sm">Cancelar</button>
          <button onClick={save} disabled={saving} className="btn-primary btn-sm">
            {saving ? 'Guardando...' : 'Guardar'}
          </button>
        </div>
      </div>
    );
  }

  const numPerms = (rol.permissions || []).length;

  return (
    <div className="rounded-2xl border border-border bg-surface/40 p-4 group hover:border-border-2 transition-all">
      <div className="flex items-start justify-between gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <p className="text-sm font-semibold text-text-1">{rol.nombre}</p>
            {rol.is_system && (
              <span className="text-[9px] uppercase tracking-widest text-text-3 font-medium">default</span>
            )}
          </div>
          {rol.descripcion && <p className="text-xs text-text-2 mt-1 leading-relaxed">{rol.descripcion}</p>}
          <p className="text-[11px] text-text-3 mt-2">
            {numPerms === 0 ? 'Sin permisos asignados' : `${numPerms} ${numPerms === 1 ? 'permiso' : 'permisos'}`}
          </p>
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button onClick={onStartEdit} aria-label="Editar"
            className="w-7 h-7 rounded-lg text-text-3 hover:text-text-1 hover:bg-surface-2 flex items-center justify-center">
            <EditIcon className="w-3.5 h-3.5" />
          </button>
          <button onClick={onDelete} aria-label="Borrar"
            className="w-7 h-7 rounded-lg text-text-3 hover:text-danger hover:bg-danger/10 flex items-center justify-center">
            <TrashIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ─────────── PermisosSelector ─────────── */


/* ─────────── MIEMBROS ─────────── */

function MiembrosSection({ eventoId, equipo, roles, onChange }) {
  /* Quien esta mirando, para no ofrecerle cambiarse el rol a si mismo. */
  const { usuario } = useAuth();
  const [showInvite, setShowInvite] = useState(false);
  const [invite, setInvite] = useState({ email: '', nombre_invitado: '', rol_id: '' });
  const [working, setWorking] = useState(false);
  const { success, error: toastErr } = useToast();

  const miembros = equipo?.miembros || [];

  const onInvitar = async (e) => {
    e.preventDefault();
    if (!invite.email.trim()) return toastErr('Email requerido.');
    if (!invite.rol_id)        return toastErr('Selecciona un rol.');
    setWorking(true);
    try {
      await equipoApi.invitar(eventoId, invite);
      success('Invitación enviada.');
      setInvite({ email: '', nombre_invitado: '', rol_id: '' });
      setShowInvite(false);
      onChange();
    } catch (e) { toastErr(e.message); }
    finally    { setWorking(false); }
  };

  const onCambiarRol = async (miembroId, rol_id) => {
    try {
      await equipoApi.cambiarRol(eventoId, miembroId, rol_id);
      success('Rol actualizado.');
      onChange();
    } catch (e) { toastErr(e.message); }
  };

  const onRemover = async (miembroId, label) => {
    if (!(await confirmDialog({ message:(`Quitar a ${label} del equipo?`), danger:true }))) return;
    try {
      await equipoApi.remover(eventoId, miembroId);
      success('Miembro removido.');
      onChange();
    } catch (e) { toastErr(e.message); }
  };

  return (
    <section className="space-y-3">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <p className="text-[11px] uppercase tracking-widest text-text-3 font-semibold">Paso 2</p>
          <h2 className="text-2xl font-bold font-display text-text-1 tracking-tight mt-0.5">Miembros</h2>
          <p className="text-sm text-text-2 mt-1">
            {miembros.length + 1} {miembros.length + 1 === 1 ? 'persona con acceso' : 'personas con acceso'}.
          </p>
        </div>
        <button
          onClick={() => setShowInvite(v => !v)}
          disabled={roles.length === 0}
          className="btn-gradient btn-sm disabled:opacity-50"
          title={roles.length === 0 ? 'Primero crea o conserva al menos un rol' : ''}
        >
          <PlusIcon className="w-3.5 h-3.5" />
          Invitar a alguien
        </button>
      </div>

      {showInvite && (
        <form onSubmit={onInvitar}
          className="rounded-2xl border border-border bg-surface/40 p-5 animate-[fadeUp_0.3s_ease_both]"
        >
          <div className="grid sm:grid-cols-[2fr_2fr_1.5fr] gap-3">
            <div className="field">
              <label className="label">Email *</label>
              <input
                type="email" required
                value={invite.email}
                onChange={e => setInvite(p => ({ ...p, email: e.target.value }))}
                placeholder="alguien@empresa.com"
                className="input-form"
              />
            </div>
            <div className="field">
              <label className="label">Nombre (opcional)</label>
              <input
                value={invite.nombre_invitado}
                onChange={e => setInvite(p => ({ ...p, nombre_invitado: e.target.value }))}
                placeholder="Cómo lo llamas"
                className="input-form"
              />
            </div>
            <div className="field">
              <label className="label">Rol *</label>
              <select
                required
                value={invite.rol_id}
                onChange={e => setInvite(p => ({ ...p, rol_id: e.target.value }))}
                className="input bg-surface-2 rounded-2xl py-3 text-base"
              >
                <option value="">Seleccionar...</option>
                {roles.map(r => <option key={r.id} value={r.id}>{r.nombre}</option>)}
              </select>
            </div>
          </div>
          <p className="text-xs text-text-3 mt-3 leading-relaxed">
            Si la persona no tiene cuenta GESTEK aún, queda invitada y se activa cuando se registre con ese email.
          </p>
          <div className="flex items-center justify-end gap-2 mt-4">
            <button type="button" onClick={() => setShowInvite(false)} className="btn-ghost btn-sm">Cancelar</button>
            <button type="submit" disabled={working} className="btn-primary btn-sm">
              {working ? <><Spinner size="sm" /> Enviando...</> : 'Enviar invitación'}
            </button>
          </div>
        </form>
      )}

      <div className="rounded-3xl border border-border bg-surface/40 overflow-hidden">
        {equipo?.owner && (
          <MiembroRow
            avatarUrl={equipo.owner.avatar_url}
            nombre={equipo.owner.nombre || 'Tú'}
            email={equipo.owner.email}
            rolLabel="Owner"
            isOwner
          />
        )}
        {miembros.map(m => (
          <MiembroRow
            key={m.id}
            avatarUrl={m.profile?.avatar_url}
            nombre={m.profile?.nombre || m.nombre_invitado || m.email}
            email={m.email}
            rolId={m.rol_id}
            rolLabel={m.rol_detail?.nombre || m.rol}
            status={m.status}
            invitedAt={m.invited_at}
            roles={roles}
            /* En tu propia fila no sale el selector: el servidor rechaza que
               alguien se cambie el rol a si mismo —un clic de «Logistica» a
               «Administrador» no lo aprueba nadie— y ofrecer el control para
               luego negarlo es peor que no ofrecerlo. Quien creo el evento si
               puede: no tiene a quien pedirselo. */
            soyYo={Boolean(usuario?.id) && String(m.user_id || m.profile?.id) === String(usuario.id)}
            onChangeRol={r => onCambiarRol(m.id, r)}
            onRemove={() => onRemover(m.id, m.profile?.nombre || m.email)}
          />
        ))}
      </div>
    </section>
  );
}

function MiembroRow({ avatarUrl, nombre, email, rolId, rolLabel, status, invitedAt, isOwner, soyYo = false, roles = [], onChangeRol, onRemove }) {
  const initials = (nombre || email || 'U').split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
  return (
    <div className="flex flex-wrap sm:flex-nowrap items-center gap-x-4 gap-y-3 px-4 sm:px-6 py-4 border-b border-border last:border-0 hover:bg-surface-2/30 transition-colors group">
      <div className="w-11 h-11 rounded-2xl overflow-hidden bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white font-semibold text-sm flex-shrink-0">
        {avatarUrl ? <img src={avatarUrl} alt="" className="w-full h-full object-cover" /> : initials}
      </div>
      <div className="flex-1 min-w-0 basis-[calc(100%-3.75rem)] sm:basis-0">
        <div className="flex items-center gap-2 flex-wrap">
          <p className="text-base font-medium text-text-1 truncate">{nombre}</p>
          {status === 'invited' && (
            <span className="text-[10px] uppercase tracking-widest text-warning bg-warning/10 border border-warning/20 px-2 py-0.5 rounded-full font-semibold">
              Pendiente
            </span>
          )}
        </div>
        <p className="text-xs text-text-3 truncate mt-0.5">
          {email}
          {invitedAt && status === 'invited' && ` · invitado ${new Date(invitedAt).toLocaleDateString('es-CO', { day: '2-digit', month: 'short' })}`}
        </p>
      </div>

      {isOwner || soyYo ? (
        /* Tu propia fila enseña tu rol y no lo deja cambiar: eso lo hace otra
           persona, que es lo que significa que alguien te lo haya dado. */
        <span className="text-xs uppercase tracking-widest text-text-3 font-semibold px-3 py-1 rounded-full border border-border">
          {rolLabel}{soyYo ? ' · tú' : ''}
        </span>
      ) : (
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <select
            value={rolId || ''}
            onChange={e => onChangeRol(e.target.value)}
            className="flex-1 min-w-0 sm:flex-none w-full sm:w-auto text-sm bg-surface-2 border border-border rounded-xl px-3 py-1.5 text-text-1 hover:border-border-2 focus:outline-none focus:ring-1 focus:ring-primary/50 transition-colors"
          >
            {roles.map(r => <option key={r.id} value={r.id}>{r.nombre}</option>)}
          </select>
          <button
            onClick={onRemove}
            aria-label="Quitar del equipo"
            className="w-9 h-9 rounded-xl text-text-3 hover:text-danger hover:bg-danger/10 flex items-center justify-center transition-colors opacity-0 group-hover:opacity-100"
          >
            <TrashIcon className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}

function PlusIcon({ className }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v16m8-8H4" /></svg>;
}
function EditIcon({ className }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>;
}
function TrashIcon({ className }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>;
}

/* Un valor del detalle de la auditoría, legible. Los de las herramientas del
   agente son objetos: pintados tal cual salían «[object Object]». */
function valorAuditoria(v) {
  if (v == null) return '—';
  if (Array.isArray(v)) return v.map(valorAuditoria).join(', ');
  if (typeof v === 'object') {
    const partes = Object.entries(v).filter(([, x]) => x != null && x !== '').slice(0, 4)
      .map(([k, x]) => `${k}=${typeof x === 'object' ? JSON.stringify(x) : String(x)}`);
    const t = partes.join(', ');
    return t.length > 120 ? t.slice(0, 117) + '…' : (t || '—');
  }
  return String(v);
}
