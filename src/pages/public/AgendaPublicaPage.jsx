import { useEffect, useState, useMemo } from 'react';
import { useParams, Link, useLocation, useSearchParams } from 'react-router-dom';
import client from '../../api/client.js';
import { eventosApi } from '../../api/eventos.js';
import { agendaApi } from '../../api/agenda.js';
import { useAuth } from '../../context/AuthContext.jsx';
import GLoader from '../../components/ui/GLoader.jsx';
import { TIPO_DEFECTO, tipoEspacio, tipoEstilo, tiposDelEvento } from '../../lib/espacio.js';
import { diaDeAgenda, horaDeAgenda, horaCorta } from '../../lib/horarioAgenda.js';
import Icono from '../../components/ui/Iconos.jsx';
import InscripcionSesionModal from './InscripcionSesionModal.jsx';
import BarraEvento from '../../components/public/BarraEvento.jsx';
import EventoNoEncontrado from '../../components/public/EventoNoEncontrado.jsx';
import { useTemaEvento } from '../../components/public/useTemaEvento.js';
import { ESTILO_TARJETA, ESTILO_CONTENEDOR, estiloEspacio } from '../../lib/temaPagina.js';
import { esEventoDemo } from '../../lib/esEventoDemo.js';

/* Página pública /explorar/:slug/agenda — "Espacio del evento": el calendario
   público de todo lo que pasa dentro (charlas, stands, competencias, shows…),
   de solo lectura, con itinerario personal opcional (favoritos) para quien
   tenga boleta e inicie sesión, y enlace a las llaves de las competencias. */
const AGENDA_SOFA_DEMO = [
  {
    id: 'sofa-ag-1',
    titulo: 'Apertura oficial y recorrido por Corferias Gran Salón',
    descripcion: 'Bienvenida a expositores, artistas invitados y presentación de las zonas interactivas de SOFA 2026.',
    inicio: '2026-10-16T15:00:00.000Z',
    fin: '2026-10-16T16:00:00.000Z',
    ubicacion: 'Escenario Principal SOFA',
    track: 'Escenario Principal',
    tipo: 'charla',
    speaker_nombre: 'Dirección Creativa SOFA',
  },
  {
    id: 'sofa-ag-2',
    titulo: 'Clasificatorias Abiertas Smash Bros Ultimate',
    descripcion: 'Rondas eliminatorias con jurado en mesa y transmisión en pantallas de la Arena.',
    inicio: '2026-10-16T17:00:00.000Z',
    fin: '2026-10-16T19:00:00.000Z',
    ubicacion: 'Arena Torneos · Fighting y Smash',
    track: 'Arena Torneos',
    tipo: 'competencia',
    speaker_nombre: 'Comité Esports SOFA',
  },
  {
    id: 'sofa-ag-3',
    titulo: 'Taller de Armaduras 3D y Props para Cosplay',
    descripcion: 'Técnicas de termoformado en espuma EVA, pintura metálica y acabado profesional.',
    inicio: '2026-10-17T15:30:00.000Z',
    fin: '2026-10-17T17:00:00.000Z',
    ubicacion: 'Cosplay Forge · Taller y Fotos',
    track: 'Pabellón Cultura Geek',
    tipo: 'taller',
    speaker_nombre: 'Valentina Ríos',
  },
  {
    id: 'sofa-ag-4',
    titulo: 'Panel: Cómo publicar tu primer videojuego indie desde Colombia',
    descripcion: 'Conversatorio con estudios de Artist Alley sobre financiamiento, Steam y comunidades.',
    inicio: '2026-10-17T18:00:00.000Z',
    fin: '2026-10-17T19:15:00.000Z',
    ubicacion: 'Artist Alley · Ilustradores Indie',
    track: 'Pabellón Cultura Geek',
    tipo: 'charla',
    speaker_nombre: 'Mateo Herrera',
  },
  {
    id: 'sofa-ag-5',
    titulo: 'Pasarela Nacional Cosplay SOFA 2026',
    descripcion: 'Desfile oficial de finalistas con jurado internacional, iluminación escénica y premiación.',
    inicio: '2026-10-17T20:00:00.000Z',
    fin: '2026-10-17T22:00:00.000Z',
    ubicacion: 'Escenario Principal SOFA',
    track: 'Escenario Principal',
    tipo: 'show',
    speaker_nombre: 'Jurado Internacional Cosplay',
  },
  {
    id: 'sofa-ag-6',
    titulo: 'Gran Final Copa SOFA Esports · Valorant 5v5',
    descripcion: 'Final en pantalla gigante LED con casters en vivo y entrega de trofeo oficial.',
    inicio: '2026-10-18T19:00:00.000Z',
    fin: '2026-10-18T21:30:00.000Z',
    ubicacion: 'Escenario Principal SOFA',
    track: 'Escenario Principal',
    tipo: 'competencia',
    speaker_nombre: 'Camila Duarte',
  },
];

export default function AgendaPublicaPage() {
  const { slug } = useParams();
  const location = useLocation();
  const { usuario, loading: authLoading } = useAuth();
  const [evento, setEvento] = useState(undefined);
  /* El diseño del Espacio (`tema.espacio`): vista, estilo, colores… */
  const { tema } = useTemaEvento(slug);
  const E = tema.espacio;
  const [sessions, setSessions] = useState([]);
  const [favoritos, setFavoritos] = useState(new Set());
  const [soloFavoritos, setSoloFavoritos] = useState(false);
  const [bloqueado, setBloqueado] = useState(null);
  const [error, setError] = useState('');
  /* Inscripción a sub-eventos: qué preguntas tiene cada uno y cuál se está
     abriendo ahora. `inscritas` recuerda las de esta visita para que el botón
     no siga diciendo "Apuntarme" después de haberse apuntado — el servidor lo
     sabe, pero la agenda pública no vuelve a preguntárselo. */
  const [preguntas, setPreguntas] = useState({});
  const [inscribiendo, setInscribiendo] = useState(null);
  const [detalleSesion, setDetalleSesion] = useState(null);
  const [inscritas, setInscritas] = useState(() => {
    try {
      const raw = localStorage.getItem(`gestek-agenda-inscritas-v1:${slug}`);
      return new Set(raw ? JSON.parse(raw) : []);
    } catch { return new Set(); }
  });

  /* Quién es el que mira, si se puede saber sin preguntárselo.

     Apuntarse a un torneo pedía escribir a mano el código de ocho caracteres
     de la boleta. Quien acaba de comprar lo tiene en un correo, en otra
     pestaña, o en ningún sitio: ahí es donde se caía el registro a los
     sub-eventos, no en el formulario.

     Dos vías, y ninguna obliga a escribir nada:
       · `?boleta=CODIGO`, que es lo que arrastra el enlace desde la boleta.
         Se comprueba contra el servidor antes de dar por buena a la persona —
         si no, bastaría con inventar un código en la barra de direcciones para
         que la pantalla dijera el nombre de otro.
       · La sesión iniciada, buscando entre las boletas de quien entró. */
  const [params] = useSearchParams();
  const codigoUrl = (params.get('boleta') || '').trim().toUpperCase();
  /* `?sesion=<id>` acota la agenda a UN sub-evento. Lo pone el botón que se
     pega en otra web: hasta ahora ese botón sólo sabía abrir el registro del
     evento, así que un taller con su propio formulario no tenía puerta desde
     fuera — la agenda entera sí, una actividad concreta no.
     Es un filtro, no una pantalla nueva: la agenda ya sabe inscribir y ya
     pinta el formulario propio de cada sesión. */
  const sesionUrl = (params.get('sesion') || '').trim();
  const [boleta, setBoleta] = useState(null);

  useEffect(() => {
    let vivo = true;
    if (codigoUrl) {
      eventosApi.ticketByCode(codigoUrl)
        .then(d => {
          const t = d?.ticket;
          if (vivo && t?.evento?.slug === slug) setBoleta({ codigo: t.codigo, nombre: t.guest_nombre });
        })
        .catch(() => { /* código inventado o de otro evento: se pide a mano */ });
      return () => { vivo = false; };
    }
    if (!usuario) return;
    client.get('/me/boletas')
      .then(r => {
        const suya = (r.data?.boletas || []).find(b => b.evento?.slug === slug);
        if (vivo && suya) setBoleta({ codigo: suya.codigo, nombre: usuario.nombre || suya.guest_nombre });
      })
      .catch(() => { /* sin boleta propia: el modal la pedirá */ });
    return () => { vivo = false; };
  }, [codigoUrl, usuario, slug]);

  useEffect(() => {
    eventosApi.agendaPublica(slug)
      .then(d => {
        setEvento({ id: d.evento_id || (esEventoDemo(slug) ? 'ev-sofa-demo' : null), timezone: d.evento?.timezone || 'America/Bogota' });
        const abierta = d.inscripcion_lista !== false;
        const lista = Array.isArray(d.sessions) && d.sessions.length > 0
          ? d.sessions
          : (esEventoDemo(slug) ? AGENDA_SOFA_DEMO : []);
        setSessions(lista.map(x => ({ ...x, inscripcion_abierta: abierta })));
        setPreguntas(d.preguntas || {});
      })
      .catch(e => {
        if (esEventoDemo(slug)) {
          setEvento({ id: 'ev-sofa-demo', timezone: 'America/Bogota' });
          setSessions(AGENDA_SOFA_DEMO);
        } else {
          setError(e.message);
        }
      });
  }, [slug]);

  useEffect(() => {
    if (!evento?.id || !usuario) return;
    agendaApi.misFavoritos(evento.id)
      .then(d => setFavoritos(new Set(d.favoritos || [])))
      .catch(e => setBloqueado(e.response?.data?.error || null));
  }, [evento, usuario]);

  /* Los días de la agenda siguen el calendario del lugar del evento. */
  const dias = useMemo(() => {
    const map = {};
    for (const s of sessions) {
      const k = diaDeAgenda(s.inicio, evento?.timezone);
      if (!k) continue;
      (map[k] = map[k] || []).push(s);
    }
    return Object.keys(map).sort().map(k => ({ fecha: k, sesiones: map[k].sort((a, b) => new Date(a.inicio) - new Date(b.inicio)) }));
  }, [sessions, evento?.timezone]);

  const [diaActivo, setDiaActivo] = useState(0);
  const [filtroTipo, setFiltroTipo] = useState('');
  const [filtroExpo, setFiltroExpo] = useState('');

  const tiposPresentes = useMemo(() => {
    const set = new Set(sessions.map(s => s.tipo || TIPO_DEFECTO));
    /* Con los tipos propios del evento: si no, un sub-evento de un tipo que
       el organizador se creó no tendría chip de filtro y además se pintaría
       como «Charla», que es el tipo por defecto. */
    return tiposDelEvento(evento).filter(t => set.has(t.id));
  }, [sessions, evento]);

  /* Expositores que tienen franjas en el cronograma. */
  const expositoresPresentes = useMemo(() => {
    const map = new Map();
    for (const s of sessions) if (s.expositor?.id) map.set(s.expositor.id, s.expositor);
    return [...map.values()];
  }, [sessions]);

  const toggleFavorito = async (sessionId) => {
    if (!usuario) return;
    const yaEs = favoritos.has(sessionId);
    setFavoritos(prev => {
      const next = new Set(prev);
      yaEs ? next.delete(sessionId) : next.add(sessionId);
      return next;
    });
    try {
      if (yaEs) await agendaApi.quitarFavorito(evento.id, sessionId);
      else await agendaApi.marcarFavorito(evento.id, sessionId);
    } catch {
      /* revertir en caso de error */
      setFavoritos(prev => {
        const next = new Set(prev);
        yaEs ? next.add(sessionId) : next.delete(sessionId);
        return next;
      });
    }
  };

  if (evento === undefined && !error) return (
    <section className="px-5 py-20 max-w-2xl mx-auto"><GLoader message="Cargando agenda..." /></section>
  );

  if (error) return (
    <EventoNoEncontrado />
  );

  if (sessions.length === 0) {
    /* La barra también aquí: una pantalla vacía sin salida es donde más se
       nota que no hay por dónde volver. */
    return (
      <section className="px-5 py-10 max-w-4xl mx-auto animate-[fadeUp_0.4s_ease_both]">
        <BarraEvento actual="agenda" />
        <div className="rounded-3xl border border-border bg-surface/40 px-6 py-16 text-center">
          <p className="text-sm text-text-3">Este evento todavía no tiene sesiones publicadas en su agenda.</p>
        </div>
      </section>
    );
  }

  /* Si el id no aparece —la sesión se borró, o el botón lleva un id viejo—,
     `enfocada` es null y se enseña la agenda entera. Un botón viejo pegado en
     una web ajena no puede convertirse en una pantalla vacía.

     Acota la LISTA y esconde los filtros; no es una pantalla aparte. Escribí
     una y llevaba su propia copia del modal de inscripción — con `onInscrito`
     de otra forma y sin `onRegistroGeneral`, o sea sin la salida para quien
     llega sin boleta. Es exactamente cómo se separan las cosas aquí. */
  const enfocada = sesionUrl ? sessions.find(s => String(s.id) === sesionUrl) || null : null;

  const tracks = [...new Set(sessions.map(s => s.track || 'principal'))];
  const esMultiSala = tracks.length > 1;

  const diaMostrado = dias[diaActivo];
  const sesionesDelDia = enfocada ? [enfocada] : (E.agrupar_por_dia ? (diaMostrado?.sesiones || []) : dias.flatMap(d => d.sesiones))
    .filter(s => !soloFavoritos || favoritos.has(s.id))
    .filter(s => !filtroTipo || (s.tipo || TIPO_DEFECTO) === filtroTipo)
    .filter(s => !filtroExpo || s.expositor?.id === filtroExpo);

  return (
    <section className="px-4 sm:px-6 lg:px-10 py-10 max-w-[1440px] mx-auto animate-[fadeUp_0.4s_ease_both]">
      <BarraEvento actual="agenda" />
      <div className="mb-6 flex items-end justify-between gap-3 flex-wrap">
        <div>
          <p className="text-xs uppercase tracking-widest text-text-3 font-semibold mb-1">Programa del evento</p>
          <h1 className="text-2xl sm:text-3xl font-bold font-display tracking-tight text-text-1">
            {enfocada ? enfocada.titulo : (E.encabezado || (esMultiSala ? 'Programa completo' : 'Todo lo que pasa dentro'))}
          </h1>
          {enfocada && (
            <Link to={`/explorar/${slug}/agenda`} className="text-xs text-text-3 hover:text-text-1 underline mt-1 inline-block">
              Ver todo lo que pasa en el evento
            </Link>
          )}
        </div>
        <Link
          to={`/explorar/${slug}/mapa`}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#FFDB65]/45 bg-[#FFDB65]/12 px-4 py-1.5 text-xs font-bold text-[#FFDB65] hover:bg-[#FFDB65] hover:text-[#141417] transition-colors"
        >
          Ubicar escenarios en mapa
        </Link>
      </div>

      {!enfocada && tiposPresentes.length > 1 && (
        <div className="flex items-center gap-1.5 flex-wrap mb-5">
          <button onClick={() => setFiltroTipo('')}
            className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors
              ${filtroTipo === '' ? 'border-primary bg-primary/10 text-text-1' : 'border-border text-text-3 hover:text-text-1'}`}>
            Todo
          </button>
          {tiposPresentes.map(t => (
            <button key={t.id} onClick={() => setFiltroTipo(filtroTipo === t.id ? '' : t.id)}
              style={filtroTipo === t.id ? tipoEstilo(t.id, evento) : undefined}
              className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors flex items-center gap-1
                ${filtroTipo === t.id ? '' : 'border-border text-text-3 hover:text-text-1'}`}>
              <Icono nombre={t.icono} className="w-3.5 h-3.5" />{t.label}
            </button>
          ))}
        </div>
      )}

      {!enfocada && expositoresPresentes.length > 0 && (
        <div className="flex items-center gap-1.5 flex-wrap mb-5">
          <span className="text-[11px] text-text-3 mr-1">Expositores:</span>
          <button onClick={() => setFiltroExpo('')}
            className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors
              ${filtroExpo === '' ? 'border-primary bg-primary/10 text-text-1' : 'border-border text-text-3 hover:text-text-1'}`}>
            Todos
          </button>
          {expositoresPresentes.map(x => (
            <button key={x.id} onClick={() => setFiltroExpo(filtroExpo === x.id ? '' : x.id)}
              className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors flex items-center gap-1.5
                ${filtroExpo === x.id ? 'border-primary bg-primary/10 text-text-1' : 'border-border text-text-3 hover:text-text-1'}`}>
              {x.logo_url && <img src={x.logo_url} alt="" className="w-4 h-4 rounded object-cover" />}
              <Icono nombre="empresa" className="w-3.5 h-3.5" />{x.nombre}
            </button>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between gap-3 flex-wrap mb-6">
        {!enfocada && E.agrupar_por_dia && dias.length > 1 && (
          <div className="flex items-center gap-1 bg-surface-2 border border-border rounded-xl p-1 flex-wrap">
            {dias.map((d, i) => (
              <button key={d.fecha} onClick={() => setDiaActivo(i)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${diaActivo === i ? 'bg-surface-3 text-text-1' : 'text-text-3 hover:text-text-2'}`}>
                {new Date(d.fecha + 'T12:00:00').toLocaleDateString('es-CO', { weekday: 'short', day: '2-digit', month: 'short' })}
              </button>
            ))}
          </div>
        )}

        {!enfocada && usuario && !bloqueado && (
          <label className="flex items-center gap-2 text-sm text-text-2 cursor-pointer">
            <input type="checkbox" checked={soloFavoritos} onChange={e => setSoloFavoritos(e.target.checked)}
              className="w-4 h-4 rounded accent-primary" />
            Solo mis favoritas
          </label>
        )}
      </div>

      {!usuario && (
        <div className="rounded-2xl border border-primary/25 bg-primary/5 px-4 py-3 mb-6 text-sm text-text-2 flex items-center justify-between gap-3 flex-wrap">
          <span>Inicia sesión para marcar tus charlas favoritas y armar tu itinerario personal.</span>
          <Link to="/login" state={{ from: location.pathname }} className="text-primary-light hover:underline whitespace-nowrap font-medium">Iniciar sesión</Link>
        </div>
      )}
      {usuario && bloqueado && (
        <div className="rounded-2xl border border-warning/25 bg-warning/5 px-4 py-3 mb-6 text-sm text-text-2">
          {bloqueado}
        </div>
      )}

      {sesionesDelDia.length === 0 ? (
        <div className="rounded-3xl border border-border bg-surface/40 px-6 py-16 text-center">
          <p className="text-sm text-text-3">{soloFavoritos ? 'No has marcado ninguna sesión de este día como favorita.' : 'Sin sesiones este día.'}</p>
        </div>
      ) : esMultiSala ? (
        <AgendaGridSalas
          evento={evento}
          sesiones={sesionesDelDia} tracks={tracks} favoritos={favoritos}
          puedeMarcar={usuario && !bloqueado} onToggle={toggleFavorito} slug={slug}
          inscritas={inscritas} onInscribir={setInscribiendo} onVerDetalle={setDetalleSesion}
        />
      ) : (
        <AgendaLista
          evento={evento} diseno={E}
          sesiones={sesionesDelDia} favoritos={favoritos}
          puedeMarcar={usuario && !bloqueado} onToggle={toggleFavorito} slug={slug}
          inscritas={inscritas} onInscribir={setInscribiendo} onVerDetalle={setDetalleSesion}
        />
      )}

      {detalleSesion && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4"
          onClick={() => setDetalleSesion(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg rounded-3xl border border-[#FFDB65]/45 bg-surface p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1.5 min-w-0 flex-1">
                <span className="inline-block rounded-full bg-[#FFDB65]/18 px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#FFDB65]">
                  {tipoEspacio(detalleSesion.tipo, evento).label} · {detalleSesion.track || 'Principal'}
                </span>
                <h3 className="text-xl font-bold text-text-1 leading-snug">{detalleSesion.titulo}</h3>
              </div>
              <button
                type="button"
                onClick={() => setDetalleSesion(null)}
                className="shrink-0 rounded-xl border border-border-2 px-3 py-1.5 text-xs font-bold text-text-2 hover:text-text-1"
              >
                Cerrar
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              <div className="rounded-xl border border-border-2 bg-bg/70 p-3">
                <span className="block text-text-3 uppercase">Horario</span>
                <strong className="text-sm text-text-1">
                  {horaCorta(detalleSesion.inicio, evento?.timezone)}
                  {detalleSesion.fin ? ` a ${horaCorta(detalleSesion.fin, evento?.timezone)}` : ''}
                </strong>
              </div>
              <div className="rounded-xl border border-border-2 bg-bg/70 p-3">
                <span className="block text-text-3 uppercase">Lugar</span>
                <strong className="text-sm text-text-1 block">
                  {detalleSesion.ubicacion || detalleSesion.track || 'Recinto principal'}
                </strong>
              </div>
            </div>

            {(detalleSesion.speaker?.nombre || detalleSesion.speaker_nombre) && (
              <p className="text-sm text-text-2">
                <strong className="text-text-1">Encargado:</strong> {detalleSesion.speaker?.nombre || detalleSesion.speaker_nombre}
              </p>
            )}

            <p className="text-sm text-text-2 leading-relaxed">
              {detalleSesion.descripcion || 'Actividad oficial dentro del cronograma del evento. Acércate con tu pase QR 10 minutos antes del inicio.'}
            </p>

            <div className="flex items-center gap-2 pt-2 flex-wrap">
              {inscritas.has(detalleSesion.id) ? (
                <span className="rounded-2xl border border-emerald-500/45 bg-emerald-500/15 px-4 py-2.5 text-sm font-bold text-emerald-300">
                  Cupo reservado en tu agenda
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    if (detalleSesion.requiere_inscripcion) {
                      setInscribiendo(detalleSesion);
                      setDetalleSesion(null);
                    } else {
                      setInscritas((prev) => {
                        const next = new Set(prev).add(detalleSesion.id);
                        try { localStorage.setItem(`gestek-agenda-inscritas-v1:${slug}`, JSON.stringify([...next])); } catch { /* modo privado */ }
                        return next;
                      });
                    }
                  }}
                  className="rounded-2xl bg-[#FFDB65] text-[#141417] px-4 py-2.5 text-sm font-bold hover:opacity-90"
                >
                  Apuntarme a esta actividad
                </button>
              )}
              <Link
                to={`/explorar/${slug}/mapa?destino=${encodeURIComponent(detalleSesion.ubicacion || detalleSesion.titulo || '')}`}
                onClick={() => setDetalleSesion(null)}
                className="rounded-2xl border border-border-2 bg-bg px-4 py-2.5 text-sm font-bold text-text-1 hover:border-[#FFDB65]"
              >
                Ver en mapa
              </Link>
              {detalleSesion.tipo === 'competencia' && (
                <Link
                  to={`/explorar/${slug}/torneo`}
                  onClick={() => setDetalleSesion(null)}
                  className="rounded-2xl border border-[#FFDB65]/40 bg-[#FFDB65]/10 px-4 py-2.5 text-sm font-bold text-[#FFDB65]"
                >
                  Ver llaves del torneo
                </Link>
              )}
            </div>
          </div>
        </div>
      )}

      {inscribiendo && (
        <InscripcionSesionModal
          slug={slug}
          sesion={inscribiendo}
          preguntas={preguntas[inscribiendo.id] || []}
          boleta={boleta}
          /* Quien llega a la agenda sin boleta se apuntaría a un taller y se
             quedaría creyendo que ya está adentro — y el día del evento se lo
             encuentra la persona de la puerta principal, no la del taller.
             Esto lo lleva al registro del evento, que es donde se resuelve. */
          onRegistroGeneral={() => { window.location.href = `/explorar/${slug}`; }}
          onClose={() => setInscribiendo(null)}
          onInscrito={(id) => {
            setInscritas(prev => new Set(prev).add(id));
            /* El contador local sube solo: recargar la agenda entera por una
               inscripción sería tirar la lista y el día que se estaba mirando. */
            setSessions(prev => prev.map(s => s.id === id
              ? { ...s, inscritos: (s.inscritos || 0) + 1,
                  libres: s.libres == null ? null : Math.max(0, s.libres - 1),
                  lleno: s.cupo != null && (s.inscritos || 0) + 1 >= s.cupo }
              : s));
          }}
        />
      )}
    </section>
  );
}

function AgendaLista({ evento, diseno, sesiones, favoritos, puedeMarcar, onToggle, slug, inscritas, onInscribir, onVerDetalle }) {
  const D = diseno || null;
  const estilo = estiloEspacio(D);
  const filas = sesiones.map(s => (
    <SesionRow key={s.id} evento={evento} diseno={D} sesion={s} esFavorita={favoritos.has(s.id)} puedeMarcar={puedeMarcar} onToggle={onToggle} slug={slug}
      yaInscrito={inscritas?.has(s.id)} onInscribir={onInscribir} onVerDetalle={onVerDetalle} />
  ));
  /* `tarjetas`: una caja por sesión, en rejilla. `lista` y `compacta`: filas
     dentro de UNA caja, como siempre. */
  if (D?.vista === 'tarjetas') {
    return <div className="grid sm:grid-cols-2 gap-3">{filas}</div>;
  }
  return (
    <div className={`border divide-y divide-border overflow-hidden ${D ? ESTILO_CONTENEDOR[D.estilo] || ESTILO_CONTENEDOR.predeterminada : 'border-border bg-surface/40'} ${D ? '' : 'rounded-3xl'}`}
      style={D ? { ...estilo } : undefined} data-espacio-texto={D?.colores?.texto ? '' : undefined}>
      {filas}
    </div>
  );
}

function AgendaGridSalas({ evento, sesiones, tracks, favoritos, puedeMarcar, onToggle, slug, inscritas, onInscribir, onVerDetalle }) {
  const horas = [...new Set(sesiones.map(s => horaDeAgenda(s.inicio, evento?.timezone)))].sort((a, b) => a - b);

  return (
    <div className="overflow-x-auto">
      <div className="rounded-3xl border border-border bg-surface/40 overflow-hidden" style={{ minWidth: `${80 + tracks.length * 220}px` }}>
        <div className="flex border-b border-border bg-surface-2/40">
          <div className="w-20 flex-shrink-0 px-3 py-3 text-xs uppercase tracking-widest text-text-3 font-semibold">Hora</div>
          {tracks.map(t => (
            <div key={t} className="flex-1 min-w-[220px] px-3 py-3 border-l border-border">
              <p className="text-sm font-bold text-text-1 truncate">{t === 'principal' ? 'Principal' : t}</p>
            </div>
          ))}
        </div>
        {horas.map(h => (
          <div key={h} className="flex border-b border-border last:border-b-0">
            <div className="w-20 flex-shrink-0 px-3 py-3 text-right text-xs font-mono tabular-nums text-text-3">
              {String(h).padStart(2, '0')}:00
            </div>
            {tracks.map(t => {
              const items = sesiones.filter(s => (s.track || 'principal') === t && horaDeAgenda(s.inicio, evento?.timezone) === h);
              return (
                <div key={t} className="flex-1 min-w-[220px] border-l border-border px-2 py-2 space-y-1.5">
                  {items.map(s => (
                    <SesionChipPublica key={s.id} evento={evento} sesion={s} esFavorita={favoritos.has(s.id)} puedeMarcar={puedeMarcar} onToggle={onToggle} slug={slug}
                      yaInscrito={inscritas?.has(s.id)} onInscribir={onInscribir} onVerDetalle={onVerDetalle} />
                  ))}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

/* Botón de apuntarse. Sólo aparece en los sub-eventos que lo piden: en los
   demás la entrada al evento basta, y un botón de inscripción donde no hace
   falta hace dudar de si la boleta sirve. */
function BotonInscribir({ sesion, yaInscrito, onInscribir, compacto, sinCupos = false }) {
  if (!sesion.requiere_inscripcion) return null;

  /* `!== false` y no `=== true`: si el campo no viniera —una API anterior a
     esto— se sigue enseñando el botón, que es como funcionaba antes. Un
     despliegue no puede quitar una función que ya estaba. */
  const abierta = sesion.inscripcion_abierta !== false;

  /* Un botón que no puede funcionar no se enseña. Se dice, y en pequeño: quien
     mira la agenda no tiene que entender por qué, sólo saber que hoy no puede
     y que la actividad sigue en pie. */
  if (!abierta) {
    return (
      <span className={`${compacto ? 'text-[11px]' : 'text-xs'} text-text-3`}>
        Inscripciones no disponibles
      </span>
    );
  }

  const clase = compacto
    ? 'text-[11px] font-medium px-2 py-0.5 rounded-full border'
    : 'btn-sm rounded-full';

  if (yaInscrito) {
    return (
      <span className={`${clase} border-success/40 bg-success/10 text-success ${compacto ? '' : 'px-3 py-1.5 border'}`}>
        ✓ Apuntado
      </span>
    );
  }
  if (sesion.lleno) {
    return (
      <span className={`${clase} border-border text-text-3 ${compacto ? '' : 'px-3 py-1.5 border'}`}>
        Sin lugares
      </span>
    );
  }
  return (
    <button onClick={() => onInscribir?.(sesion)}
      className={compacto
        ? 'text-[11px] font-medium px-2 py-0.5 rounded-full border border-accent/50 bg-accent/10 text-text-1 hover:bg-accent/20 transition-colors'
        : 'btn-primary btn-sm rounded-full'}>
      Apuntarme
      {!sinCupos && sesion.libres != null && sesion.libres <= 5 && ` · quedan ${sesion.libres}`}
    </button>
  );
}

function SesionRow({ evento, diseno, sesion, esFavorita, puedeMarcar, onToggle, slug, yaInscrito, onInscribir, onVerDetalle }) {
  const hi = horaCorta(sesion.inicio, evento?.timezone);
  const hf = sesion.fin ? horaCorta(sesion.fin, evento?.timezone) : null;
  const tip = tipoEspacio(sesion.tipo, evento);
  const D = diseno;
  const comoTarjeta = D?.vista === 'tarjetas';
  const compacta = D?.vista === 'compacta';
  const acento = D?.colores?.acento ? { color: D.colores.acento } : undefined;
  return (
    <div
      onClick={() => onVerDetalle?.(sesion)}
      className={`flex items-start gap-4 px-5 py-4 cursor-pointer hover:bg-surface-2/50 transition-colors ${comoTarjeta ? `border ${ESTILO_TARJETA[D.estilo] || ESTILO_TARJETA.predeterminada}` : ''}`}
      style={{ boxShadow: `inset 3px 0 0 ${tip.color}`, ...(comoTarjeta ? estiloEspacio(D) : {}) }}
      data-espacio-texto={comoTarjeta && D?.colores?.texto ? '' : undefined}>
      <div className="text-text-1 font-display font-bold tabular-nums text-base w-20 flex-shrink-0 leading-tight" style={acento}>
        {hi}
        {hf && <span className="block text-xs text-text-3 font-sans font-normal mt-0.5">a {hf}</span>}
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-xs font-medium px-2 py-0.5 rounded-full border inline-flex items-center gap-1" style={tipoEstilo(sesion.tipo, evento)}>
            <Icono nombre={tip.icono} className="w-3.5 h-3.5" />{tip.label}
          </span>
          {/* H2 y no H3: los días son pestañas, no encabezados, así que
              debajo del título de la página no hay ningún nivel intermedio.
              Saltar de H1 a H3 le dice a un lector de pantalla —y a un
              buscador— que falta una sección por medio que no existe. */}
          <h2 className="text-base font-semibold text-text-1">{sesion.titulo}</h2>
          {sesion.track && sesion.track !== 'principal' && (
            <span className="text-xs uppercase tracking-widest text-primary-light bg-primary/10 border border-primary/20 px-2 py-0.5 rounded-full">{sesion.track}</span>
          )}
        </div>
        {sesion.descripcion && !compacta && <p className="text-sm text-text-2 mt-1 leading-relaxed">{sesion.descripcion}</p>}
        <div className="flex items-center gap-3 mt-2 text-sm text-text-3 flex-wrap">
          {sesion.ubicacion && <span className="inline-flex items-center gap-1"><Icono nombre="pin" className="w-3.5 h-3.5" />{sesion.ubicacion}</span>}
          {sesion.speaker && (!D || D.mostrar_ponentes) && (
            <span className="inline-flex items-center gap-2">
              {sesion.speaker.foto_url
                ? <img src={sesion.speaker.foto_url} alt="" className="w-5 h-5 rounded-full object-cover" />
                : <span className="w-5 h-5 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center text-white text-[10px] font-bold">{sesion.speaker.nombre.charAt(0)}</span>}
              <span>{sesion.speaker.nombre}{sesion.speaker.empresa ? ` · ${sesion.speaker.empresa}` : ''}</span>
            </span>
          )}
          {sesion.torneo_id && slug && (
            <Link to={`/explorar/${slug}/torneo`} className="inline-flex items-center gap-1 text-primary-light hover:underline font-medium">
              <Icono nombre="trofeo" className="w-3.5 h-3.5" />Ver llaves
            </Link>
          )}
        </div>
        {sesion.requiere_inscripcion && (
          <div className="mt-3">
            <BotonInscribir sesion={sesion} yaInscrito={yaInscrito} onInscribir={onInscribir} sinCupos={D ? !D.mostrar_cupos : false} />
          </div>
        )}
      </div>
      {puedeMarcar && (
        <button onClick={() => onToggle(sesion.id)} aria-label="Marcar favorita"
          className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 transition-colors ${esFavorita ? 'text-warning bg-warning/10' : 'text-text-3 hover:text-warning hover:bg-warning/10'}`}>
          <svg className="w-5 h-5" fill={esFavorita ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.196-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
          </svg>
        </button>
      )}
    </div>
  );
}

function SesionChipPublica({ evento, sesion, esFavorita, puedeMarcar, onToggle, slug, yaInscrito, onInscribir, onVerDetalle }) {
  const tip = tipoEspacio(sesion.tipo, evento);
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onVerDetalle?.(sesion)}
      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onVerDetalle?.(sesion); } }}
      className="rounded-xl border px-3 py-2.5 relative cursor-pointer hover:border-[#FFDB65] transition-all"
      style={esFavorita ? { borderColor: 'rgba(234,179,8,0.4)', background: 'rgba(234,179,8,0.1)' } : tipoEstilo(sesion.tipo, evento)}>
      <p className="text-[11px] font-mono tabular-nums opacity-80 pr-6">
        <Icono nombre={tip.icono} className="w-3 h-3 inline-block align-[-2px]" /> {horaCorta(sesion.inicio, evento?.timezone)}
        {yaInscrito && <span className="ml-2 text-emerald-400 font-bold">· Apuntado</span>}
      </p>
      <p className="text-sm font-semibold text-text-1 truncate pr-6">{sesion.titulo}</p>
      {(sesion.speaker?.nombre || sesion.speaker_nombre) && (
        <p className="text-xs text-text-3 truncate">{sesion.speaker?.nombre || sesion.speaker_nombre}</p>
      )}
      <p className="text-[11px] font-semibold text-[#FFDB65] mt-1">Toca para ver detalles</p>
      {sesion.torneo_id && slug && (
        <Link to={`/explorar/${slug}/torneo`} className="text-[11px] text-primary-light hover:underline font-medium"><Icono nombre="trofeo" className="w-3.5 h-3.5" />Ver llaves</Link>
      )}
      {sesion.requiere_inscripcion && (
        <div className="mt-1.5">
          <BotonInscribir sesion={sesion} yaInscrito={yaInscrito} onInscribir={onInscribir} compacto />
        </div>
      )}
      {puedeMarcar && (
        <button onClick={() => onToggle(sesion.id)} aria-label="Marcar favorita"
          className={`absolute top-1.5 right-1.5 w-5 h-5 flex items-center justify-center ${esFavorita ? 'text-warning' : 'text-text-3 hover:text-warning'}`}>
          <svg className="w-3.5 h-3.5" fill={esFavorita ? 'currentColor' : 'none'} viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.196-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
          </svg>
        </button>
      )}
    </div>
  );
}
