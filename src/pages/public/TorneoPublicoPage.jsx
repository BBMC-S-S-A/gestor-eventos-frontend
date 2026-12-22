import { useCallback, useEffect, useState } from 'react';
import Icono from '../../components/ui/Iconos.jsx';
import { useParams, Link } from 'react-router-dom';
import { eventosApi } from '../../api/eventos.js';
import GLoader from '../../components/ui/GLoader.jsx';
import BarraEvento from '../../components/public/BarraEvento.jsx';
import EventoNoEncontrado from '../../components/public/EventoNoEncontrado.jsx';
import { esEventoDemo } from '../../lib/esEventoDemo.js';
import { eventoPublico } from '../../lib/eventoPublicoCache.js';
import { resolverTemaModulo } from '../../lib/temaModulosEvento.js';

/* Página pública /explorar/:slug/torneo — vista de SOLO LECTURA del
   bracket/tabla del torneo de un evento, accesible a cualquiera (no
   requiere login ni boleta, a diferencia de la Rueda de Negocios, ya
   que es información pública tipo "marcador deportivo"). */
/* Datos demo SOFA 2026 cuando el servidor local no tiene llaves sembradas */
const TORNEOS_SOFA_DEMO = [
  {
    torneo: { id: 'sofa-t1', nombre: 'Copa SOFA Esports · Valorant', disciplina: 'Esports 5v5', formato: 'eliminacion' },
    cuando: { inicio: '2026-10-17T15:00:00.000Z', ubicacion: 'Escenario Principal SOFA · Gran Salón' },
    equipos: [
      { id: 'eq1', nombre: 'Andes Gaming' },
      { id: 'eq2', nombre: 'Bogotá Valkyries' },
      { id: 'eq3', nombre: 'Tolima Cyber' },
      { id: 'eq4', nombre: 'Kitsune Squad' },
    ],
    partidos: [
      { id: 'p1', ronda: 1, orden: 1, equipo_a_id: 'eq1', equipo_b_id: 'eq2', marcador_a: 13, marcador_b: 9, ganador_id: 'eq1', estado: 'finalizado' },
      { id: 'p2', ronda: 1, orden: 2, equipo_a_id: 'eq3', equipo_b_id: 'eq4', marcador_a: 11, marcador_b: 13, ganador_id: 'eq4', estado: 'finalizado' },
      { id: 'p3', ronda: 2, orden: 1, equipo_a_id: 'eq1', equipo_b_id: 'eq4', marcador_a: 8, marcador_b: 7, ganador_id: null, estado: 'en_curso' },
    ],
  },
  {
    torneo: { id: 'sofa-t2', nombre: 'Torneo Abierto Smash Bros Ultimate', disciplina: 'Fighting Games', formato: 'eliminacion' },
    cuando: { inicio: '2026-10-18T14:00:00.000Z', ubicacion: 'Arena Torneos · Fighting y Smash' },
    equipos: [
      { id: 'sq1', nombre: 'SoraCol' },
      { id: 'sq2', nombre: 'PikaMaster' },
      { id: 'sq3', nombre: 'LinkBogotá' },
      { id: 'sq4', nombre: 'SamusPro' },
    ],
    partidos: [
      { id: 'sp1', ronda: 1, orden: 1, equipo_a_id: 'sq1', equipo_b_id: 'sq2', marcador_a: 3, marcador_b: 1, ganador_id: 'sq1', estado: 'finalizado' },
      { id: 'sp2', ronda: 1, orden: 2, equipo_a_id: 'sq3', equipo_b_id: 'sq4', marcador_a: 2, marcador_b: 3, ganador_id: 'sq4', estado: 'finalizado' },
      { id: 'sp3', ronda: 2, orden: 1, equipo_a_id: 'sq1', equipo_b_id: 'sq4', marcador_a: 0, marcador_b: 0, ganador_id: null, estado: 'pendiente' },
    ],
  },
];

export default function TorneoPublicoPage() {
  const { slug } = useParams();
  const [data, setData] = useState(undefined); // undefined = cargando
  const [torneosLista, setTorneosLista] = useState([]);
  const [selId, setSelId] = useState(null);
  const [error, setError] = useState('');
  const [eventoInfo, setEventoInfo] = useState(null);
  const [abrirInscripcion, setAbrirInscripcion] = useState(false);
  const [enviandoInscripcion, setEnviandoInscripcion] = useState(false);
  const [sincronizandoPendientes, setSincronizandoPendientes] = useState(false);
  const [formEquipo, setFormEquipo] = useState({ nombre: '', capitan: '', boleta: '' });
  const [equiposLocales, setEquiposLocales] = useState([]);

  useEffect(() => {
    if (!selId) return;
    try {
      const raw = localStorage.getItem(`gestek-torneo-equipos-v1:${slug}:${selId}`);
      setEquiposLocales(raw ? JSON.parse(raw) : []);
    } catch { setEquiposLocales([]); }
  }, [slug, selId]);

  const sincronizarPendientes = useCallback(async () => {
    if (!selId || sincronizandoPendientes) return;
    const pendientes = equiposLocales.filter((x) => !x.sincronizado);
    if (pendientes.length === 0) return;
    setSincronizandoPendientes(true);
    let huboCambio = false;
    const actualizados = [];
    for (const eq of equiposLocales) {
      if (eq.sincronizado) {
        actualizados.push(eq);
        continue;
      }
      try {
        const resp = await eventosApi.inscribirTorneoPublico(slug, selId, {
          nombre: eq.nombre,
          capitan: eq.capitan || '',
          boleta: eq.boleta || '',
        });
        actualizados.push({ ...eq, id: resp?.equipo?.id || eq.id, sincronizado: true });
        huboCambio = true;
      /* Permanece pendiente local si todavía no hay conexión o la ruta no responde. */
      } catch {
        actualizados.push(eq);
      }
    }
    if (huboCambio) {
      setEquiposLocales(actualizados);
      try { localStorage.setItem(`gestek-torneo-equipos-v1:${slug}:${selId}`, JSON.stringify(actualizados)); } catch { /* modo privado */ }
    }
    setSincronizandoPendientes(false);
  }, [equiposLocales, selId, slug, sincronizandoPendientes]);

  useEffect(() => {
    const alVolverRed = () => { sincronizarPendientes(); };
    window.addEventListener('online', alVolverRed);
    return () => window.removeEventListener('online', alVolverRed);
  }, [sincronizarPendientes]);

  const inscribirEquipo = async (e) => {
    e.preventDefault();
    if (!formEquipo.nombre.trim() || !selId || enviandoInscripcion) return;
    setEnviandoInscripcion(true);
    const payload = {
      nombre: formEquipo.nombre.trim(),
      capitan: formEquipo.capitan.trim(),
      boleta: formEquipo.boleta.trim().toUpperCase(),
    };
    let sincronizado = false;
    let idRemoto = null;
    try {
      const resp = await eventosApi.inscribirTorneoPublico(slug, selId, payload);
      idRemoto = resp?.equipo?.id || null;
      sincronizado = true;
    /* Si el usuario está sin red o el backend aún no publica la ruta, se guarda localmente. */
    } catch {
      sincronizado = false;
    }
    const nuevo = {
      id: idRemoto || `loc-${Date.now()}`,
      nombre: payload.nombre,
      capitan: payload.capitan,
      boleta: payload.boleta,
      sincronizado,
    };
    const next = [nuevo, ...equiposLocales];
    setEquiposLocales(next);
    try { localStorage.setItem(`gestek-torneo-equipos-v1:${slug}:${selId}`, JSON.stringify(next)); } catch { /* modo privado */ }
    setEnviandoInscripcion(false);
    setFormEquipo({ nombre: '', capitan: '', boleta: '' });
    setAbrirInscripcion(false);
  };

  useEffect(() => {
    let vivo = true;
    eventoPublico(slug)
      .then((ev) => { if (vivo) setEventoInfo(ev || null); })
      // Tema del torneo usa valores por defecto si no responde el metadata del evento
      .catch(() => {});
    const usarDemoSofa = () => {
      const primero = TORNEOS_SOFA_DEMO[0];
      setData({ ...primero, torneos: TORNEOS_SOFA_DEMO.map((x) => x.torneo) });
      setTorneosLista(TORNEOS_SOFA_DEMO.map((x) => x.torneo));
      setSelId(primero.torneo.id);
    };
    eventosApi.torneoPublico(slug)
      .then((d) => {
        if (!d?.torneo && esEventoDemo(slug)) {
          usarDemoSofa();
          return;
        }
        setData(d);
        setTorneosLista(d.torneos || (d.torneo ? [d.torneo] : []));
        setSelId(d.torneo?.id || null);
      })
      .catch((e) => {
        if (esEventoDemo(slug)) {
          usarDemoSofa();
        } else {
          setError(e.message);
        }
      });
    return () => { vivo = false; };
  }, [slug]);

  const cambiarTorneo = (torneoId) => {
    if (torneoId === selId) return;
    setSelId(torneoId);
    const demoMatch = esEventoDemo(slug) ? TORNEOS_SOFA_DEMO.find((x) => x.torneo.id === torneoId) : null;
    if (demoMatch) {
      setData({ ...demoMatch, torneos: TORNEOS_SOFA_DEMO.map((x) => x.torneo) });
      return;
    }
    setData(undefined);
    eventosApi.torneoPublicoUno(slug, torneoId)
      .then(d => setData({ ...d, torneos: torneosLista }))
      .catch(e => setError(e.message));
  };

  if (data === undefined && !error) return (
    <section className="px-5 py-20 max-w-2xl mx-auto"><GLoader message="Cargando torneo..." /></section>
  );

  if (error) return (
    <EventoNoEncontrado />
  );

  if (!data.torneo) {
    return (
      <section className="px-5 py-10 max-w-4xl mx-auto animate-[fadeUp_0.4s_ease_both]">
        <BarraEvento actual="torneo" />
        <div className="rounded-3xl border border-border bg-surface/40 px-6 py-16 text-center">
          <p className="text-sm text-text-3">Este evento todavía no tiene un torneo configurado.</p>
        </div>
      </section>
    );
  }

  const { torneo, equipos, partidos, cuando } = data;
  const temaTorneo = resolverTemaModulo(eventoInfo, 'torneo');
  const todosLosEquipos = [...equiposLocales, ...(equipos || [])];
  const equipoPorId = new Map(todosLosEquipos.map(e => [e.id, e]));
  const nombreFormato = torneo.formato === 'eliminacion' ? 'Eliminación'
    : torneo.formato === 'liga' ? 'Liga' : 'Grupos + Eliminación';

  return (
    <section className="px-4 sm:px-6 lg:px-10 py-10 max-w-[1440px] mx-auto animate-[fadeUp_0.4s_ease_both]">
      <BarraEvento actual="torneo" />
      <div className="mb-6">
        <p className="text-xs uppercase tracking-widest font-semibold mb-1" style={{ color: temaTorneo.acento }}>
          {temaTorneo.encabezado || 'Torneo'}
        </p>
        <div className="flex items-center gap-2 flex-wrap">
          <h1 className="text-2xl sm:text-3xl font-bold font-display tracking-tight text-text-1">{torneo.nombre}</h1>
          {torneo.disciplina && <span className="text-[10px] uppercase tracking-wide bg-surface-3 text-text-2 px-2 py-0.5 rounded">{torneo.disciplina}</span>}
          <span className="badge badge-blue text-[10px]">{nombreFormato}</span>
        </div>
        {temaTorneo.subtitulo && (
          <p className="text-sm text-text-2 mt-1">{temaTorneo.subtitulo}</p>
        )}

        {/* Cuándo y dónde. Esta página enseñaba el nombre, la disciplina, el
            formato y poco más — y es la que abre alguien para decidir si le
            interesa venir. El dato ya existía en el sub-evento vinculado. */}
        {(cuando || equipos.length > 0) && (
          <div className="flex items-center gap-3 flex-wrap mt-2 text-sm text-text-2">
            {cuando?.inicio && (
              <span className="flex items-center gap-1.5">
                <Icono nombre="calendario" className="w-3.5 h-3.5 text-text-3" />
                {new Date(cuando.inicio).toLocaleString('es-CO', {
                  weekday: 'long', day: '2-digit', month: 'long', hour: '2-digit', minute: '2-digit',
                })}
              </span>
            )}
            {cuando?.ubicacion && (
              <span className="flex items-center gap-1.5">
                <Icono nombre="pin" className="w-3.5 h-3.5 text-text-3" />{cuando.ubicacion}
              </span>
            )}
            {todosLosEquipos.length > 0 && (
              <span className="text-text-3">{todosLosEquipos.length} equipos</span>
            )}
            {temaTorneo.permitirInscripcion && (
              <button
                type="button"
                onClick={() => setAbrirInscripcion(true)}
                style={{ backgroundColor: temaTorneo.acento, color: temaTorneo.textoBoton }}
                className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-bold hover:opacity-90 transition-opacity"
              >
                Inscribirme al torneo
              </button>
            )}
            <Link
              to={`/explorar/${slug}/mapa?destino=${encodeURIComponent(data?.cuando?.ubicacion || 'Arena')}`}
              style={{ borderColor: `${temaTorneo.acento}73`, backgroundColor: `${temaTorneo.acento}1F`, color: temaTorneo.acento }}
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold hover:opacity-90 transition-opacity"
            >
              Ubicar arena en mapa 3D
            </Link>
          </div>
        )}

        {equiposLocales.length > 0 && (
          <div className="mt-4 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-3 space-y-2">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <p className="text-[13.5px] font-semibold text-emerald-700 dark:text-emerald-300">
                Equipos inscritos en {torneo.nombre}
              </p>
              <span className="inline-flex items-center gap-2 flex-wrap">
                {equiposLocales.some((x) => !x.sincronizado) && (
                  <button
                    type="button"
                    disabled={sincronizandoPendientes}
                    onClick={sincronizarPendientes}
                    className="rounded-full border border-[#D6A526]/45 bg-[#FFDB65]/20 px-3 py-1 text-[11px] font-bold text-[#7A5404] dark:text-[#FFE99E] hover:opacity-90 disabled:opacity-60"
                  >
                    {sincronizandoPendientes ? 'Sincronizando...' : 'Reintentar sincronización'}
                  </button>
                )}
                <span className="text-[11.5px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  {equiposLocales.length} registrado{equiposLocales.length === 1 ? '' : 's'}
                </span>
              </span>
            </div>
            <div className="flex flex-wrap gap-2">
              {equiposLocales.map((x) => (
                <span key={x.id} className="inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-bg/70 px-3 py-1.5 text-[12.5px] font-semibold text-text-1">
                  <span>{x.nombre}</span>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    x.sincronizado
                      ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                      : 'bg-[#FFDB65]/25 text-[#7A5404] dark:text-[#FFE99E]'
                  }`}>
                    {x.sincronizado ? 'Sincronizado' : 'Guardado local'}
                  </span>
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      {abrirInscripcion && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4" onClick={() => setAbrirInscripcion(false)}>
          <form
            onSubmit={inscribirEquipo}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl border border-[#FFDB65]/45 bg-surface p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFDB65]">Inscripción abierta</p>
                <h2 className="text-lg font-bold text-text-1">{torneo.nombre}</h2>
                <p className="text-xs text-text-2 mt-0.5">{torneo.disciplina || 'Torneo oficial'}</p>
              </div>
              <button type="button" onClick={() => setAbrirInscripcion(false)} className="text-xs font-bold text-text-3 hover:text-text-1">Cerrar</button>
            </div>
            <input
              required
              value={formEquipo.nombre}
              onChange={(e) => setFormEquipo((f) => ({ ...f, nombre: e.target.value }))}
              placeholder="Nombre de tu equipo o gamertag"
              className="input w-full"
            />
            <input
              required
              value={formEquipo.capitan}
              onChange={(e) => setFormEquipo((f) => ({ ...f, capitan: e.target.value }))}
              placeholder="Nombre del capitán o jugador"
              className="input w-full"
            />
            <input
              value={formEquipo.boleta}
              onChange={(e) => setFormEquipo((f) => ({ ...f, boleta: e.target.value.toUpperCase() }))}
              placeholder="Código de boleta (opcional, ej. GTK-DEMO1)"
              className="input w-full font-mono"
            />
            <button type="submit" disabled={enviandoInscripcion} className="w-full rounded-2xl bg-[#FFDB65] text-[#141417] py-2.5 text-sm font-bold hover:opacity-90 disabled:opacity-60">
              {enviandoInscripcion ? 'Registrando equipo...' : 'Confirmar inscripción'}
            </button>
          </form>
        </div>
      )}

      {/* Selector cuando el evento tiene varios torneos */}
      {torneosLista.length > 1 && (
        <div className="flex items-center gap-2 flex-wrap mb-6">
          {torneosLista.map(t => (
            <button key={t.id} onClick={() => cambiarTorneo(t.id)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium border transition-colors flex items-center gap-1.5
                ${selId === t.id ? 'border-primary bg-primary/10 text-text-1' : 'border-border text-text-3 hover:text-text-1'}`}>
              <Icono nombre="trofeo" className="w-3.5 h-3.5" />{t.nombre}
              {t.disciplina && <span className="text-[10px] uppercase tracking-wide opacity-70">{t.disciplina}</span>}
            </button>
          ))}
        </div>
      )}

      {partidos.length === 0 ? (
        /* Sin fixture había una sola frase y nada más: quien entra se queda sin
           saber siquiera quién va a jugar, aunque los equipos ya estén
           inscritos. Lo que todavía no se sabe es el cruce, no los
           participantes. */
        <div className="space-y-4">
          <div className="rounded-3xl border border-border bg-surface/40 px-6 py-8 text-center">
            <p className="text-sm text-text-2">Todavía no se sabe quién juega contra quién.</p>
            <p className="text-xs text-text-3 mt-1.5">
              {equipos.length > 0
                ? 'Los cruces se publican aquí en cuanto se sorteen.'
                : 'Cuando haya equipos inscritos aparecerán aquí.'}
            </p>
          </div>

          {equipos.length > 0 && (
            <div>
              <p className="text-xs uppercase tracking-widest text-text-3 font-semibold mb-2">
                Equipos inscritos
              </p>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {equipos.map(e => (
                  <div key={e.id} className="rounded-2xl border border-border bg-surface/40 p-3 flex items-center gap-2.5 min-w-0">
                    <div className="w-8 h-8 rounded-lg overflow-hidden bg-surface-2 flex items-center justify-center text-[11px] font-semibold text-text-2 flex-shrink-0">
                      {e.foto_url ? <img src={e.foto_url} alt="" className="w-full h-full object-cover" /> : (e.nombre?.[0]?.toUpperCase() || '?')}
                    </div>
                    <span className="text-sm text-text-1 truncate">{e.nombre}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : torneo.formato === 'eliminacion' ? (
        <BracketPublico partidos={partidos} equipoPorId={equipoPorId} />
      ) : (
        <LigaPublica partidos={partidos} equipos={equipos} equipoPorId={equipoPorId} />
      )}
    </section>
  );
}

function BracketPublico({ partidos, equipoPorId }) {
  const rondas = [...new Set(partidos.map(p => p.ronda))].sort((a, b) => a - b);
  const nombreRonda = (r, total) => {
    const restantes = total - r + 1;
    if (restantes === 1) return 'Final';
    if (restantes === 2) return 'Semifinal';
    if (restantes === 3) return 'Cuartos de final';
    return `Ronda ${r}`;
  };

  return (
    <div className="overflow-x-auto pb-4">
      <div className="flex gap-6 min-w-fit">
        {rondas.map(r => (
          <div key={r} className="flex flex-col gap-4 justify-around min-w-[220px]">
            <p className="text-xs uppercase tracking-widest text-text-3 font-semibold text-center">
              {nombreRonda(r, rondas.length)}
            </p>
            {partidos.filter(p => p.ronda === r).sort((a, b) => a.orden - b.orden).map(p => {
              const equipoA = p.equipo_a_id ? equipoPorId.get(p.equipo_a_id) : null;
              const equipoB = p.equipo_b_id ? equipoPorId.get(p.equipo_b_id) : null;
              const ganoA = p.estado === 'jugado' && p.marcador_a > p.marcador_b;
              const ganoB = p.estado === 'jugado' && p.marcador_b > p.marcador_a;
              const fechaTxt = p.fecha_hora
                ? new Date(p.fecha_hora).toLocaleString('es-CO', { weekday: 'short', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
                : null;
              return (
                <div key={p.id} className="rounded-2xl border border-border-2 overflow-hidden">
                  <EquipoSlotPublico equipo={equipoA} marcador={p.estado === 'jugado' ? p.marcador_a : null} gano={ganoA} />
                  <div className="h-px bg-border" />
                  <EquipoSlotPublico equipo={equipoB} marcador={p.estado === 'jugado' ? p.marcador_b : null} gano={ganoB} />
                  {(fechaTxt || p.cancha) && p.estado === 'pendiente' && (
                    <div className="px-3 py-1.5 bg-surface-2/60 border-t border-border text-[11px] text-text-3 truncate">
                      <Icono nombre="calendario" className="w-3 h-3 inline-block align-[-2px]" /> {fechaTxt}{p.cancha ? ` · ${p.cancha}` : ''}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

function EquipoSlotPublico({ equipo, marcador, gano }) {
  return (
    <div className={`flex items-center gap-2 px-3 py-2.5 ${gano ? 'bg-success/5' : ''}`}>
      <div className="w-6 h-6 rounded-md overflow-hidden bg-surface-2 flex items-center justify-center text-[10px] font-semibold text-text-2 flex-shrink-0">
        {equipo?.foto_url ? <img src={equipo.foto_url} alt="" className="w-full h-full object-cover" /> : (equipo?.nombre?.[0]?.toUpperCase() || '?')}
      </div>
      <span className={`text-sm flex-1 truncate ${gano ? 'font-semibold text-text-1' : 'text-text-2'}`}>
        {equipo?.nombre || 'Por definir'}
      </span>
      {marcador != null && (
        <span className={`text-sm tabular-nums font-bold ${gano ? 'text-success' : 'text-text-3'}`}>{marcador}</span>
      )}
    </div>
  );
}

function LigaPublica({ partidos, equipos, equipoPorId }) {
  const tabla = new Map(equipos.map(e => [e.id, {
    ...e, pj: 0, pg: 0, pe: 0, pp: 0, gf: 0, gc: 0, puntos: 0,
  }]));

  for (const p of partidos) {
    if (p.estado !== 'jugado') continue;
    const a = tabla.get(p.equipo_a_id);
    const b = tabla.get(p.equipo_b_id);
    if (!a || !b) continue;
    a.pj++; b.pj++;
    a.gf += p.marcador_a; a.gc += p.marcador_b;
    b.gf += p.marcador_b; b.gc += p.marcador_a;
    if (p.marcador_a > p.marcador_b) { a.pg++; a.puntos += 3; b.pp++; }
    else if (p.marcador_a < p.marcador_b) { b.pg++; b.puntos += 3; a.pp++; }
    else { a.pe++; b.pe++; a.puntos += 1; b.puntos += 1; }
  }
  const posiciones = [...tabla.values()].sort((x, y) => y.puntos - x.puntos || (y.gf - y.gc) - (x.gf - x.gc));

  return (
    <div className="space-y-6">
      <div className="rounded-3xl border border-border bg-surface/40 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table w-full text-sm">
            <thead>
              <tr className="border-b border-border">
                <th className="th text-left">#</th>
                <th className="th text-left">Equipo</th>
                <th className="th text-center">PJ</th>
                <th className="th text-center">PG</th>
                <th className="th text-center">PE</th>
                <th className="th text-center">PP</th>
                <th className="th text-center">GF</th>
                <th className="th text-center">GC</th>
                <th className="th text-center">Pts</th>
              </tr>
            </thead>
            <tbody>
              {posiciones.map((eq, i) => (
                <tr key={eq.id} className="tr">
                  <td className="td tabular-nums">{i + 1}</td>
                  <td className="td">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-md overflow-hidden bg-surface-2 flex-shrink-0">
                        {eq.foto_url && <img src={eq.foto_url} alt="" className="w-full h-full object-cover" />}
                      </div>
                      <span className="font-medium text-text-1 truncate">{eq.nombre}</span>
                    </div>
                  </td>
                  <td className="td text-center tabular-nums">{eq.pj}</td>
                  <td className="td text-center tabular-nums">{eq.pg}</td>
                  <td className="td text-center tabular-nums">{eq.pe}</td>
                  <td className="td text-center tabular-nums">{eq.pp}</td>
                  <td className="td text-center tabular-nums">{eq.gf}</td>
                  <td className="td text-center tabular-nums">{eq.gc}</td>
                  <td className="td text-center tabular-nums font-bold text-text-1">{eq.puntos}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div>
        <p className="text-xs uppercase tracking-widest text-text-3 font-semibold mb-3">Partidos</p>
        <div className="rounded-3xl border border-border bg-surface/40 divide-y divide-border overflow-hidden">
          {partidos.map(p => {
            const eqA = equipoPorId.get(p.equipo_a_id);
            const eqB = equipoPorId.get(p.equipo_b_id);
            const fechaTxt = p.fecha_hora
              ? new Date(p.fecha_hora).toLocaleString('es-CO', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })
              : null;
            return (
              <div key={p.id} className="flex items-center gap-3 px-5 py-3.5">
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-text-1 truncate">{eqA?.nombre} <span className="text-text-3">vs</span> {eqB?.nombre}</p>
                  {(fechaTxt || p.cancha) && p.estado === 'pendiente' && (
                    <p className="text-[11px] text-text-3 mt-0.5"><Icono nombre="calendario" className="w-3 h-3 inline-block align-[-2px]" /> {fechaTxt}{p.cancha ? ` · ${p.cancha}` : ''}</p>
                  )}
                </div>
                {p.estado === 'jugado' ? (
                  <span className="text-sm font-bold tabular-nums text-text-1 flex-shrink-0">{p.marcador_a} - {p.marcador_b}</span>
                ) : (
                  <span className="text-xs text-warning flex-shrink-0">Pendiente</span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
