import { useEffect, useMemo, useState } from 'react';
import { confirmDialog } from '../../../components/ui/Confirm.jsx';
import { useAuth } from '../../../context/AuthContext.jsx';
import { useToast } from '../../../context/ToastContext.jsx';
import { useSearchParams } from 'react-router-dom';
import { agendaApi } from '../../../api/agenda.js';
import { eventosApi } from '../../../api/eventos.js';
import { torneosApi } from '../../../api/torneos.js';
import { ruedaEncendida } from '../../../lib/ajustesRueda.js';
import GLoader from '../../../components/ui/GLoader.jsx';
import { TIPO_DEFECTO, tipoEstilo, tiposDelEvento } from '../../../lib/espacio.js';
import { ymdLocal as ymd } from '../../../lib/fechaLocal.js';
import { diaDeAgenda, horaCorta } from '../../../lib/horarioAgenda.js';
import PedirDinamica from '../../../components/eventos/PedirDinamica.jsx';
import Icono from '../../../components/ui/Iconos.jsx';
import {
  horaDelCalendario, hoyDelCalendario, MES_LARGO, DIA_SEMANA,
  startOfDay, startOfMonth, startOfWeek, addDays, dmy,
  PlusIcon, ChevL, ChevR, EmptyState,
} from './agenda/agendaComun.jsx';
import SessionForm from './agenda/SessionForm.jsx';
import ParticipacionResumen from './agenda/ParticipacionResumen.jsx';
import TipoPropioModal from './agenda/TipoPropioModal.jsx';
import { networkingApi } from '../../../api/networking.js';
import { ticketsApi } from '../../../api/tickets.js';
import SessionsList from './agenda/AgendaLista.jsx';
import SalasGrid from './agenda/SalasGrid.jsx';
import { MesGrid, SemanaGrid, DiaTimeline } from './agenda/AgendaVistas.jsx';
import SpeakersList, { SpeakerForm } from './agenda/AgendaSpeakers.jsx';

/* "Espacio del evento" — el calendario de TODO lo que pasa dentro del evento:
   charlas, stands, competencias, shows… (antes solo "agenda"). Cada sub-evento
   tiene un tipo (color) y, si es competitivo, enlaza a las llaves del torneo.
   Vistas: Lista / Día / Semana / Mes / Salas. Disponible para cualquier evento.

   Aquí queda el armazón: cargar los datos, el conmutador de vistas y el
   reparto. Cada vista y el formulario viven en `agenda/`, porque el archivo
   pasaba de 1.200 líneas y las cinco vistas comparten helpers que estaban al
   final, después de todo lo demás. */

/* `vistaFija` separa «Speakers» a su propia pestaña del menú. Era un
   conmutador dentro del Calendario y por eso no se encontraba: para ver los
   ponentes había que entrar a las sesiones primero. Sin `vistaFija` el
   conmutador sigue estando, que es lo que quiere quien ya está aquí dentro. */
export default function AgendaTab({ evento, vistaFija = null, recargarEvento = null }) {
  const { usuario } = useAuth();
  const [, setSearchParams] = useSearchParams();
  const [cambiandoRueda, setCambiandoRueda] = useState(false);
  const ruedaActiva = ruedaEncendida(evento);
  const [sessions, setSessions] = useState([]);
  /* `null` = no se pudieron leer (o todavia no llegaron). Se distingue de `[]`
     —«no hay ninguno»— porque la sub-vista de Speakers sólo tiene sentido en el
     segundo caso: leerlos pide más permiso que leer la agenda. */
  const [speakers, setSpeakers] = useState(null);
  const puedeSpeakers = speakers !== null;
  const [torneos,  setTorneos]  = useState([]);
  /* Para poder decir QUIÉN da cada actividad y CON QUÉ boleta se entra.
     Las dos relaciones ya estaban en la tabla y ninguna pantalla las
     rellenaba. Si alguna de las dos peticiones falla —falta de permiso,
     por ejemplo— el formulario simplemente no ofrece ese campo. */
  const [expositores, setExpositores] = useState([]);
  const [tiposBoleta, setTiposBoleta] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [view,     setView]     = useState(vistaFija || 'sessions'); // sessions | speakers
  const [subView,  setSubView]  = useState('lista');    // lista | dia | semana | mes | salas
  const zonaHoraria = evento.timezone;
  const [cursor,   setCursor]   = useState(() => startOfMonth(hoyDelCalendario(zonaHoraria)));
  const [creating, setCreating] = useState(false);
  /* Los tipos propios viven en `page_json`, así que al crear uno hay que releer
     el evento: sin eso, el tipo recién creado no aparece hasta recargar. */
  const [tipoOpen, setTipoOpen] = useState(false);
  const [prefillDate, setPrefillDate] = useState(null);
  const [editing,  setEditing]  = useState(null);
  const [pedirOpen, setPedirOpen] = useState(false);
  const [filtroTipo, setFiltroTipo] = useState('');    // '' = todos
  const [verChoques, setVerChoques] = useState(false);
  const { success, error: toastErr } = useToast();

  /* "Salas" (calendario en paralelo por track) ahora está disponible siempre:
     un espacio con varios escenarios/salas lo necesita sea cual sea la categoría. */
  const permiteSalas = true;

  const reload = async () => {
    setLoading(true);
    try {
      /* `speakers` con su red, como sus tres vecinas.
       *
       * Era la unica del `Promise.all` sin `.catch`, y leerla pide
       * `PERMS_AGENDA` mientras leer las sesiones acepta tambien `checkin`
       * —para eso existe `PERMS_AGENDA_LEER`—. O sea que quien esta en la
       * puerta abria la pestana, el 403 de speakers tumbaba el `Promise.all`
       * entero, y se quedaba sin ver la agenda que SI podia leer. Un toast
       * rojo y la pantalla vacia.
       *
       * Las sesiones ya traen su speaker dentro (`speaker:speakers!speaker_id`),
       * asi que esta lista es solo para la sub-vista de gestionarlos: sin ella
       * la agenda se ve entera. */
      const [s, sp, tr, ex, tt] = await Promise.all([
        agendaApi.sessions(evento.id),
        agendaApi.speakers(evento.id).catch(() => ({ speakers: null })),
        torneosApi.list(evento.id).catch(() => ({ torneos: [] })),
        networkingApi.expositoresAdmin(evento.id).catch(() => ({ expositores: [] })),
        ticketsApi.list(evento.id).catch(() => ({ tickets: [] })),
      ]);
      setSessions(s.sessions || []);
      /* `null` es «no se pudieron leer» y `[]` es «no hay»: son cosas
         distintas y la sub-vista de Speakers sólo tiene sentido en la
         segunda. */
      setSpeakers(sp.speakers);
      setTorneos((tr.torneos || []).filter(Boolean));
      setExpositores(ex.expositores || []);
      setTiposBoleta(tt.tickets || tt.ticket_types || []);
    } catch (e) { toastErr(e.message); }
    finally    { setLoading(false); }
  };

  useEffect(() => { reload(); /* eslint-disable-next-line */ }, [evento.id]);

  /* Filtro por tipo: se aplica a TODAS las vistas de forma consistente. */
  const sessionsVista = useMemo(
    () => filtroTipo ? sessions.filter(s => (s.tipo || TIPO_DEFECTO) === filtroTipo) : sessions,
    [sessions, filtroTipo],
  );

  /* Qué tipos hay realmente cargados, para no mostrar filtros vacíos. */
  const tiposPresentes = useMemo(() => {
    const set = new Set(sessions.map(s => s.tipo || TIPO_DEFECTO));
    /* Los once de GESTEK más los que este evento se haya creado: si no, un
       sub-evento de un tipo propio no tendría con qué filtrarse. */
    return tiposDelEvento(evento).filter(t => set.has(t.id));
  }, [sessions]);

  /* Index de sesiones por día para Mes/Semana (ya filtrado) */
  const sessionsByDay = useMemo(() => {
    const map = {};
    for (const s of sessionsVista) {
      if (!s.inicio) continue;
      const k = diaDeAgenda(s.inicio, zonaHoraria);
      (map[k] = map[k] || []).push(s);
    }
    for (const k of Object.keys(map)) {
      map[k].sort((a, b) => new Date(a.inicio) - new Date(b.inicio));
    }
    return map;
  }, [sessionsVista, zonaHoraria]);

  /* Cronograma maestro: choques de horario = dos sub-eventos en la MISMA sala
     (track) cuyos intervalos [inicio, fin) se solapan. Se calcula sobre TODAS
     las sesiones (no el filtro por tipo) para no ocultar conflictos. */
  const conflictos = useMemo(() => {
    const con = [];
    const porTrack = {};
    for (const s of sessions) {
      if (!s.inicio || !s.fin || !(s.track || '').trim()) continue;
      const k = s.track.trim().toLowerCase();
      (porTrack[k] = porTrack[k] || []).push(s);
    }
    for (const arr of Object.values(porTrack)) {
      arr.sort((a, b) => new Date(a.inicio) - new Date(b.inicio));
      for (let i = 0; i < arr.length; i++) {
        for (let j = i + 1; j < arr.length; j++) {
          if (new Date(arr[j].inicio) < new Date(arr[i].fin)) con.push({ a: arr[i], b: arr[j] });
          else break;   // ordenado por inicio: los siguientes tampoco solapan con arr[i]
        }
      }
    }
    return con;
  }, [sessions]);

  /* Franjas que propuso un expositor y esperan aprobación del organizador. */
  const pendientes = useMemo(() => sessions.filter(s => s.moderacion === 'pendiente'), [sessions]);

  const moderar = async (s, estado) => {
    try {
      await agendaApi.editarSession(evento.id, s.id, { moderacion: estado });
      success(estado === 'aprobado' ? 'Franja aprobada — ya es pública.' : 'Franja rechazada.');
      reload();
    } catch (e) { toastErr(e.response?.data?.error || e.message); }
  };

  const nudge = (delta) => {
    const d = new Date(cursor);
    if (subView === 'mes') { d.setMonth(d.getMonth() + delta); setCursor(startOfMonth(d)); }
    else if (subView === 'dia' || subView === 'salas') { d.setDate(d.getDate() + delta); setCursor(startOfDay(d)); }
    else { d.setDate(d.getDate() + delta * 7); setCursor(startOfWeek(d)); }
  };
  const goHoy = () => setCursor(
    subView === 'mes' ? startOfMonth(hoyDelCalendario(zonaHoraria))
    : (subView === 'dia' || subView === 'salas') ? startOfDay(hoyDelCalendario(zonaHoraria))
    : startOfWeek(hoyDelCalendario(zonaHoraria))
  );

  const openCreate = (date = null) => {
    setPrefillDate(date);
    setEditing(null);
    setCreating(true);
  };

  if (loading) return <GLoader message="Cargando el espacio del evento..." />;

  const toggleRueda = async () => {
    if (cambiandoRueda) return;
    setCambiandoRueda(true);
    try {
      await eventosApi.update(evento.id, { networking_activo: !ruedaActiva });
      await recargarEvento?.();
      success(!ruedaActiva ? 'Rueda de negocios activada en Actividades.' : 'Rueda de negocios pausada.');
    } catch (e) {
      toastErr(e?.response?.data?.error || e.message);
    } finally {
      setCambiandoRueda(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl font-bold font-display text-text-1 tracking-tight">
            {vistaFija === 'speakers' ? 'Encargados' : 'Agenda y encargados'}
          </h2>
          <p className="text-sm text-text-2 mt-1">
            {vistaFija === 'speakers'
              ? 'Ponentes, jueces y responsables de cada actividad del evento.'
              : 'Programación completa de charlas, actividades en stands, torneos y sus encargados.'}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <div className={`items-center gap-1 bg-surface-2 border border-border rounded-xl p-1 ${vistaFija ? 'hidden' : 'flex'}`}>
            {/* «Encargados» sólo si se pudieron leer: gestionarlos pide
                `gestionar_agenda` o `editar_evento`, y quien entra con
                `checkin` viene a mirar la agenda. Un botón que abre una lista
                vacía por falta de permiso es peor que no tenerlo. */}
            {[['sessions', 'Agenda'], ...(puedeSpeakers ? [['speakers', 'Encargados']] : [])].map(([k, l]) => (
              <button key={k} onClick={() => setView(k)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${view === k ? 'bg-surface-3 text-text-1' : 'text-text-3 hover:text-text-2'}`}>
                {l}
              </button>
            ))}
          </div>
          {/* Crear pide `PERMS_AGENDA`, igual que leer los speakers: si eso
              falló, este botón tampoco va a funcionar. */}
          {puedeSpeakers && (
            <button onClick={() => openCreate()} className="btn-gradient btn-sm">
              <PlusIcon className="w-3.5 h-3.5" />
              {view === 'sessions' ? 'Nueva actividad' : 'Nuevo encargado'}
            </button>
          )}
        </div>
      </div>

      {/* Activación rápida de dinámicas dentro de Actividades (Rueda de negocios y Torneos) */}
      {!vistaFija && puedeSpeakers && (
        <div className="gk-sheet p-3.5 sm:p-4 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5 flex-wrap">
            <span className="text-[12px] font-bold uppercase tracking-wider text-text-3">Dinámicas activas</span>
            <button
              type="button"
              disabled={cambiandoRueda}
              onClick={toggleRueda}
              className={`px-3.5 py-1.5 rounded-full text-[13px] font-semibold border transition-all ${
                ruedaActiva
                  ? 'bg-[#FFF3CE] text-[#141417] dark:bg-[#FFDB65]/20 dark:text-[#FFE99E] border-[#D6A526]'
                  : 'bg-surface-2 text-text-2 border-border hover:text-text-1'
              }`}
            >
              Rueda de negocios · {ruedaActiva ? 'Activa' : 'Apagada'}
            </button>
            <button
              type="button"
              onClick={() => setSearchParams({ s: 'actividades', t: 'torneos' })}
              className="px-3.5 py-1.5 rounded-full text-[13px] font-semibold border bg-surface-2 text-text-2 border-border hover:text-text-1 transition-all"
            >
              Torneos · {torneos.length > 0 ? `${torneos.length} activo${torneos.length !== 1 ? 's' : ''}` : 'Configurar'}
            </button>
          </div>
          <span className="text-[12.5px] text-text-3">
            Puedes vincular cada actividad o torneo directamente a un stand o zona del recinto.
          </span>
        </div>
      )}

      {/* Cronograma maestro — aviso de choques de horario por sala */}
      {view === 'sessions' && conflictos.length > 0 && (
        <div className="rounded-2xl border border-warning/40 bg-warning/10 overflow-hidden">
          <button onClick={() => setVerChoques(v => !v)} className="w-full flex items-center gap-3 px-4 py-3 text-left">
            <svg className="w-5 h-5 text-warning flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M5.07 19h13.86c1.54 0 2.5-1.67 1.73-3L13.73 4a2 2 0 00-3.46 0L3.34 16c-.77 1.33.19 3 1.73 3z" /></svg>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-text-1">{conflictos.length} choque{conflictos.length !== 1 ? 's' : ''} de horario</p>
              <p className="text-xs text-text-3">Sub-eventos que se solapan en la misma sala. Toca para ver el detalle.</p>
            </div>
            <span className="text-text-3 text-xs flex-shrink-0">{verChoques ? '▲' : '▼'}</span>
          </button>
          {verChoques && (
            <ul className="divide-y divide-warning/20 border-t border-warning/20">
              {conflictos.map(({ a, b }, i) => (
                <li key={i} className="px-4 py-2.5 text-xs">
                  <p className="text-text-2">
                    <span className="font-medium text-text-1">{a.track}</span> · {horaCorta(a.inicio, zonaHoraria)}–{horaCorta(a.fin, zonaHoraria)} vs {horaCorta(b.inicio, zonaHoraria)}–{horaCorta(b.fin, zonaHoraria)}
                  </p>
                  <p className="text-text-3 truncate">«{a.titulo}» choca con «{b.titulo}»</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Moderación — franjas propuestas por expositores que esperan aprobación */}
      {view === 'sessions' && pendientes.length > 0 && (
        <div className="rounded-2xl border border-accent/40 bg-accent/5 overflow-hidden">
          <div className="px-4 py-2.5 border-b border-accent/20">
            <p className="text-sm font-semibold text-text-1">{pendientes.length} franja{pendientes.length !== 1 ? 's' : ''} por aprobar</p>
            <p className="text-xs text-text-3">Sub-eventos que propusieron los expositores. No son públicos hasta que los apruebes.</p>
          </div>
          <ul className="divide-y divide-accent/15">
            {pendientes.map(s => (
              <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5">
                <div className="flex-1 min-w-0 basis-full sm:basis-0">
                  <p className="text-sm text-text-1 truncate">{s.titulo}</p>
                  <p className="text-xs text-text-3 truncate">{s.track ? `${s.track} · ` : ''}{horaCorta(s.inicio, zonaHoraria)}{s.fin ? `–${horaCorta(s.fin, zonaHoraria)}` : ''}</p>
                </div>
                <button onClick={() => moderar(s, 'aprobado')} className="btn-primary btn-sm flex-shrink-0 min-h-[36px] sm:min-h-0">Aprobar</button>
                <button onClick={() => moderar(s, 'rechazado')} className="btn-ghost btn-sm text-text-3 flex-shrink-0 min-h-[36px] sm:min-h-0">Rechazar</button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Switcher de vista (solo en sesiones) */}
      {view === 'sessions' && (
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-1 bg-surface-2 border border-border rounded-xl p-1 flex-wrap">
            {[['lista', 'Lista'], ['dia', 'Día'], ['semana', 'Semana'], ['mes', 'Mes'],
              ...(permiteSalas ? [['salas', 'Salas']] : [])].map(([k, l]) => (
              <button key={k}
                onClick={() => {
                  setSubView(k);
                  if (k === 'mes') setCursor(startOfMonth(cursor));
                  else if (k === 'semana') setCursor(startOfWeek(cursor));
                  else if (k === 'dia' || k === 'salas') setCursor(startOfDay(hoyDelCalendario(zonaHoraria)));
                }}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${subView === k ? 'bg-surface-3 text-text-1' : 'text-text-3 hover:text-text-2'}`}>
                {l}
              </button>
            ))}
          </div>

          {subView !== 'lista' && (
            <div className="flex items-center gap-2">
              <button onClick={() => nudge(-1)} aria-label="Anterior"
                className="w-8 h-8 rounded-lg text-text-2 hover:text-text-1 hover:bg-surface-2 flex items-center justify-center transition-colors">
                <ChevL />
              </button>
              <h3 className="text-base font-bold font-display tracking-tight text-text-1 min-w-[180px] text-center" key={cursor.toISOString()}>
                {subView === 'mes'
                  ? `${MES_LARGO[cursor.getMonth()]} ${cursor.getFullYear()}`
                  : (subView === 'dia' || subView === 'salas')
                  ? `${DIA_SEMANA[(cursor.getDay()+6)%7]} ${cursor.getDate()} ${MES_LARGO[cursor.getMonth()].toLowerCase()}`
                  : `${dmy(cursor)} — ${dmy(addDays(cursor, 6))}`}
              </h3>
              <button onClick={() => nudge(1)} aria-label="Siguiente"
                className="w-8 h-8 rounded-lg text-text-2 hover:text-text-1 hover:bg-surface-2 flex items-center justify-center transition-colors">
                <ChevR />
              </button>
              <button onClick={goHoy} className="ml-1 px-3 py-1.5 rounded-lg border border-border hover:bg-surface-2 hover:border-border-2 text-sm font-medium transition-all">
                Hoy
              </button>
            </div>
          )}
        </div>
      )}

      {/* Cómo va la agenda, antes de la agenda. La pregunta de mitad de evento
          no es cuántas boletas se vendieron —eso ya se sabe— sino si la gente
          está entrando a las actividades. Sólo en la vista de sesiones: en
          Speakers no viene a cuento. */}
      {view === 'sessions' && <ParticipacionResumen evento={evento} />}

      {/* Form de creación */}
      {creating && view === 'sessions' && (
        <SessionForm
          speakers={speakers || []}
          torneos={torneos}
          evento={evento}
          sessions={sessions}
          expositores={expositores}
          tiposBoleta={tiposBoleta}
          prefillDate={prefillDate}
          onCancel={() => { setCreating(false); setPrefillDate(null); }}
          onSave={async (payload) => {
            try {
              await agendaApi.crearSession(evento.id, payload);
              success('Sub-evento creado.');
              setCreating(false);
              setPrefillDate(null);
              reload();
            } catch (e) { toastErr(e.message); }
          }}
        />
      )}

      {creating && view === 'speakers' && (
        <SpeakerForm
          ownerId={usuario?.id}
          onCancel={() => setCreating(false)}
          onSave={async (payload) => {
            try {
              await agendaApi.crearSpeaker(evento.id, payload);
              success('Speaker agregado.');
              setCreating(false);
              reload();
            } catch (e) { toastErr(e.message); }
          }}
        />
      )}

      {/* Filtro por tipo de sub-evento (todas las vistas) */}
      {view === 'sessions' && tiposPresentes.length > 1 && (
        <div className="flex items-center gap-1.5 flex-wrap">
          <button onClick={() => setFiltroTipo('')}
            className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors
              ${filtroTipo === '' ? 'border-accent bg-accent/10 text-text-1' : 'border-border text-text-3 hover:text-text-1'}`}>
            Todos
          </button>
          {tiposPresentes.map(t => (
            <button key={t.id} onClick={() => setFiltroTipo(filtroTipo === t.id ? '' : t.id)}
              style={filtroTipo === t.id ? tipoEstilo(t.id) : undefined}
              className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors flex items-center gap-1
                ${filtroTipo === t.id ? '' : 'border-border text-text-3 hover:text-text-1'}`}>
              <Icono nombre={t.icono} className="w-3.5 h-3.5" />{t.label}
            </button>
          ))}
        </div>
      )}

      {/* Pedir una dinamica que no existe. Va junto al filtro de tipos porque
          es justo donde alguien descubre que el suyo no esta en la lista. */}
      {view === 'sessions' && (
        pedirOpen
          ? <PedirDinamica eventoId={evento?.id} onCerrar={() => setPedirOpen(false)} />
          : (
            <button onClick={() => setPedirOpen(true)}
              className="text-xs text-text-3 hover:text-primary-light transition-colors underline underline-offset-2">
              ¿Falta tu tipo de sub-evento? Pídenoslo
            </button>
          )
      )}
      {view === 'sessions' && (
        <button onClick={() => setTipoOpen(true)}
          className="text-xs text-text-3 hover:text-primary-light transition-colors underline underline-offset-2 ml-3">
          o créalo tú
        </button>
      )}
      {tipoOpen && (
        <TipoPropioModal
          evento={evento}
          onCerrar={() => setTipoOpen(false)}
          onCreado={() => { setTipoOpen(false); recargarEvento?.(); }}
        />
      )}

      {/* Sesiones — vistas */}
      {view === 'sessions' && subView === 'lista' && (
        sessionsVista.length === 0
          ? <EmptyState title={filtroTipo ? 'Nada de este tipo' : 'Espacio vacío'} desc={filtroTipo ? 'No hay sub-eventos de este tipo todavía.' : 'Crea tu primer sub-evento: una charla, un stand, una competencia…'} />
          : <SessionsList
              sessions={sessionsVista}
              editing={editing}
              speakers={speakers || []}
              torneos={torneos}
              evento={evento}
              expositores={expositores}
              tiposBoleta={tiposBoleta}
              onEdit={setEditing}
              onSave={async (id, payload) => {
                try { await agendaApi.editarSession(evento.id, id, payload); success('Sub-evento actualizado.'); setEditing(null); reload(); }
                catch (e) { toastErr(e.message); }
              }}
              onDelete={async (s) => {
                if (!(await confirmDialog({ message:(`¿Borrar "${s.titulo}"?`), danger:true }))) return;
                try { await agendaApi.borrarSession(evento.id, s.id); success('Sesión borrada.'); reload(); }
                catch (e) { toastErr(e.message); }
              }}
            />
      )}

      {view === 'sessions' && subView === 'dia' && (
        <DiaTimeline
          cursor={cursor}
          zonaHoraria={zonaHoraria}
          sesiones={sessionsByDay[ymd(cursor)] || []}
          onCrearAt={(date) => openCreate(date)}
          onEditar={(s) => { setSubView('lista'); setEditing(s.id); }}
          onDelete={async (s) => {
            if (!(await confirmDialog({ message:(`¿Borrar "${s.titulo}"?`), danger:true }))) return;
            try { await agendaApi.borrarSession(evento.id, s.id); success('Sesión borrada.'); reload(); }
            catch (e) { toastErr(e.message); }
          }}
        />
      )}

      {view === 'sessions' && subView === 'semana' && (
        <SemanaGrid cursor={cursor} sessionsByDay={sessionsByDay} zonaHoraria={zonaHoraria} onPickDay={dia => openCreate(horaDelCalendario(dia))} />
      )}

      {view === 'sessions' && subView === 'mes' && (
        <MesGrid cursor={cursor} sessionsByDay={sessionsByDay} zonaHoraria={zonaHoraria} onPickDay={dia => openCreate(horaDelCalendario(dia))} />
      )}

      {view === 'sessions' && subView === 'salas' && (
        <SalasGrid
          cursor={cursor}
          zonaHoraria={zonaHoraria}
          sesiones={sessionsByDay[ymd(cursor)] || []}
          onCrearAt={(date) => openCreate(date)}
          onEditar={(s) => { setSubView('lista'); setEditing(s.id); }}
        />
      )}

      {/* Speakers */}
      {view === 'speakers' && (
        speakers.length === 0
          ? <EmptyState title="Sin speakers" desc="Agrega speakers para luego asignarlos a sesiones." />
          : <SpeakersList
              speakers={speakers}
              ownerId={usuario?.id}
              editing={editing}
              onEdit={setEditing}
              onSave={async (id, payload) => {
                try { await agendaApi.editarSpeaker(evento.id, id, payload); success('Speaker actualizado.'); setEditing(null); reload(); }
                catch (e) { toastErr(e.message); }
              }}
              onDelete={async (s) => {
                if (!(await confirmDialog({ message:(`¿Borrar a "${s.nombre}"?`), danger:true }))) return;
                try { await agendaApi.borrarSpeaker(evento.id, s.id); success('Speaker borrado.'); reload(); }
                catch (e) { toastErr(e.message); }
              }}
            />
      )}
    </div>
  );
}

/* ─────────── Vista Salas (calendario en paralelo por track) ─────────── */
