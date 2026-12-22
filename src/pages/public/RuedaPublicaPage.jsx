import { useCallback, useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import client from '../../api/client.js';
import { eventosApi } from '../../api/eventos.js';
import GLoader from '../../components/ui/GLoader.jsx';
import Volver from '../../components/ui/Volver.jsx';
import BarraEvento from '../../components/public/BarraEvento.jsx';
import { mensajePublico } from '../../lib/mensajeDeError.js';
import { esEventoDemo } from '../../lib/esEventoDemo.js';
import { eventoPublico } from '../../lib/eventoPublicoCache.js';
import { resolverTemaModulo } from '../../lib/temaModulosEvento.js';

const RUEDA_SOFA_DEMO = {
  evento: { titulo: 'SOFA 2026 · Industrias Creativas y Cultura Geek' },
  total: 4,
  rueda: [
    {
      id: 'mesa-1',
      nombre: 'Estudio Pixel Sur',
      mesa: 'Mesa 01',
      sector: 'Videojuegos Indie',
      descripcion: 'Publicación de títulos indie colombianos, co-desarrollo y licencias.',
      contacto: 'alianzas@pixelsur.co',
      horarios: [
        { hora: '10:30', libre: true },
        { hora: '11:00', libre: false },
        { hora: '11:30', libre: true },
        { hora: '14:30', libre: true },
      ],
    },
    {
      id: 'mesa-2',
      nombre: 'Editorial Manga Andina',
      mesa: 'Mesa 02',
      sector: 'Cómic y Novela Gráfica',
      descripcion: 'Convocatoria de ilustradores, distribución nacional y derechos de autor.',
      contacto: 'editorial@mangaandina.co',
      horarios: [
        { hora: '10:30', libre: false },
        { hora: '11:00', libre: true },
        { hora: '15:00', libre: true },
      ],
    },
    {
      id: 'mesa-3',
      nombre: 'Cosplay Forge Colombia',
      mesa: 'Mesa 03',
      sector: 'Producción y Props 3D',
      descripcion: 'Alianzas con marcas para activaciones, vestuario escénico e impresión 3D.',
      contacto: 'hola@cosplayforge.co',
      horarios: [
        { hora: '11:00', libre: true },
        { hora: '14:00', libre: true },
        { hora: '16:00', libre: false },
      ],
    },
    {
      id: 'mesa-4',
      nombre: 'Hardware Lab Bogotá',
      mesa: 'Mesa 04',
      sector: 'Esports y Tecnología',
      descripcion: 'Patrocinios de equipos competitivos, PC modding y arenas de torneos.',
      contacto: 'partners@hardwarelab.co',
      horarios: [
        { hora: '10:30', libre: true },
        { hora: '14:30', libre: false },
        { hora: '15:30', libre: true },
      ],
    },
  ],
};

/* La rueda de negocios, para quien todavía no es nadie aquí.
 *
 * ── Por qué existe, y por qué es sólo lectura ────────────────────────────
 *
 * La otra pantalla de networking pide sesión y boleta, y está bien: es donde
 * quien va al evento reserva. Pero antes de eso hay alguien mirando desde
 * fuera y preguntándose si le interesa venir — y a esa persona no se le puede
 * pedir una cuenta para contestarle.
 *
 * Aquí se ve quién recibe, en qué mesa, a qué horas queda sitio y un contacto
 * si esa persona quiso publicarlo. **No se reserva.** Los vendedores no se
 * registran solos: los sienta quien gestiona la rueda, o se ponen en contacto
 * por fuera. Un botón de «reservar» sin cuenta convertiría esto en una lista
 * de nombres que cualquiera puede llenar.
 *
 * ── Lo que NO se enseña ──────────────────────────────────────────────────
 *
 * Quién ocupa cada hora. Que una mesa esté llena a las diez es información
 * útil; quién está sentado, no es de nadie. El servidor manda `libre: true` o
 * `false` y ni siquiera envía el nombre.
 *
 * Y los contactos: sólo los de quien lo autorizó. Eso se filtra en el
 * servidor, no aquí — filtrarlo en la pantalla dejaría los datos viajando en
 * la respuesta, y una respuesta se abre con la consola del navegador.
 */
export default function RuedaPublicaPage() {
  const { slug } = useParams();
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(null);
  const [intento, setIntento] = useState(0);
  const [eventoInfo, setEventoInfo] = useState(null);
  const [solicitando, setSolicitando] = useState(null); // { mesa, horario, horaTexto }
  const [enviandoCita, setEnviandoCita] = useState(false);
  const [sincronizandoPendientes, setSincronizandoPendientes] = useState(false);
  const [formCita, setFormCita] = useState({ nombre: '', empresa: '', boleta: '', nota: '' });
  const [misCitas, setMisCitas] = useState(() => {
    try {
      const raw = localStorage.getItem(`gestek-citas-rueda-v1:${slug}`);
      return raw ? JSON.parse(raw) : [];
    } catch { return []; }
  });

  const sincronizarPendientes = useCallback(async () => {
    if (sincronizandoPendientes) return;
    const pendientes = misCitas.filter((c) => !c.sincronizado);
    if (pendientes.length === 0) return;
    setSincronizandoPendientes(true);
    let huboCambio = false;
    const actualizadas = [];
    for (const cita of misCitas) {
      if (cita.sincronizado) {
        actualizadas.push(cita);
        continue;
      }
      try {
        await eventosApi.solicitarCitaRuedaPublica(slug, {
          mesa_id: cita.mesaId,
          horario_id: cita.horarioId || null,
          horario: cita.hora,
          nombre: cita.nombre,
          empresa: cita.empresa || 'Visitante',
          boleta: cita.boleta || '',
          nota: cita.nota || '',
        });
        actualizadas.push({ ...cita, sincronizado: true });
        huboCambio = true;
      /* Permanece pendiente local si no hay conexión o el backend aún no responde. */
      } catch {
        actualizadas.push(cita);
      }
    }
    if (huboCambio) {
      setMisCitas(actualizadas);
      try { localStorage.setItem(`gestek-citas-rueda-v1:${slug}`, JSON.stringify(actualizadas)); } catch { /* almacenamiento privado */ }
    }
    setSincronizandoPendientes(false);
  }, [misCitas, slug, sincronizandoPendientes]);

  useEffect(() => {
    const alVolverRed = () => { sincronizarPendientes(); };
    window.addEventListener('online', alVolverRed);
    return () => window.removeEventListener('online', alVolverRed);
  }, [sincronizarPendientes]);

  const confirmarCita = async (e) => {
    e.preventDefault();
    if (!solicitando || !formCita.nombre.trim() || enviandoCita) return;
    setEnviandoCita(true);
    const payload = {
      mesa_id: solicitando.mesa.id,
      horario_id: solicitando.horario?.id || null,
      horario: solicitando.horaTexto,
      nombre: formCita.nombre.trim(),
      empresa: formCita.empresa.trim() || 'Visitante',
      boleta: formCita.boleta.trim().toUpperCase(),
      nota: formCita.nota.trim(),
    };
    let sincronizado = false;
    try {
      await eventosApi.solicitarCitaRuedaPublica(slug, payload);
      sincronizado = true;
    /* Si el visitante está sin conexión o backend aún no publica la ruta, se guarda localmente. */
    } catch {
      sincronizado = false;
    }
    const nueva = {
      id: `${solicitando.mesa.id}-${solicitando.horaTexto}`,
      mesaId: solicitando.mesa.id,
      horarioId: solicitando.horario?.id || null,
      mesaNombre: solicitando.mesa.nombre,
      mesaNum: solicitando.mesa.mesa || '',
      hora: solicitando.horaTexto,
      nombre: payload.nombre,
      empresa: payload.empresa,
      boleta: payload.boleta,
      nota: payload.nota,
      sincronizado,
    };
    const next = [nueva, ...misCitas.filter((c) => c.id !== nueva.id)];
    setMisCitas(next);
    try { localStorage.setItem(`gestek-citas-rueda-v1:${slug}`, JSON.stringify(next)); } catch { /* almacenamiento privado */ }
    setEnviandoCita(false);
    setSolicitando(null);
    setFormCita({ nombre: '', empresa: '', boleta: '', nota: '' });
  };

  useEffect(() => {
    let vivo = true;
    setError(null);
    eventoPublico(slug)
      .then((ev) => { if (vivo) setEventoInfo(ev || null); })
      // Si el metadata del evento no responde se usan valores visuales por defecto
      .catch(() => {});
    client.get(`/eventos/publicos/slug/${slug}/rueda`)
      .then((r) => {
        if (!vivo) return;
        if ((!r.data?.rueda || r.data.rueda.length === 0) && esEventoDemo(slug)) {
          setDatos(RUEDA_SOFA_DEMO);
          return;
        }
        setDatos(r.data);
      })
      .catch((e) => {
        if (!vivo) return;
        if (esEventoDemo(slug)) {
          setDatos(RUEDA_SOFA_DEMO);
          return;
        }
        setError(mensajePublico(e, 'La rueda de negocios no está disponible ahora mismo.'));
      });
    return () => { vivo = false; };
  }, [slug, intento]);

  if (error) return (
    <section className="px-5 sm:px-8 py-16 max-w-3xl mx-auto text-center space-y-3">
      <p className="text-sm text-text-1">{error.texto}</p>
      {error.reintentable && (
        <button onClick={() => setIntento(n => n + 1)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-border
                     text-sm text-text-1 hover:bg-surface-2 transition-colors">
          Reintentar
        </button>
      )}
      <div><Volver a={`/explorar/${slug}`} tono="chip">Ver el evento</Volver></div>
    </section>
  );
  if (!datos) return <GLoader message="Cargando la rueda…" />;

  const temaRueda = resolverTemaModulo(eventoInfo, 'rueda');

  return (
    <section className="px-4 sm:px-6 lg:px-10 py-8 sm:py-10 max-w-[1440px] mx-auto space-y-6">
      <BarraEvento actual="rueda" />
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-text-1 tracking-tight">
            {temaRueda.encabezado || 'Rueda de negocios'}
          </h1>
          <p className="text-sm text-text-2 mt-1">{temaRueda.subtitulo || datos.evento?.titulo}</p>
        </div>
        <Link
          to={`/explorar/${slug}/mapa?destino=Rueda`}
          style={{ borderColor: `${temaRueda.acento}73`, backgroundColor: `${temaRueda.acento}1F`, color: temaRueda.acento }}
          className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold hover:opacity-90 transition-opacity"
        >
          Ubicar Lounge B2B en mapa 3D
        </Link>
      </div>

      {datos.total === 0 ? (
        /* «Todavía no» y «no hay» se leen igual en una pantalla vacía, y son
           cosas distintas: la primera invita a volver. */
        <div className="rounded-3xl border border-border bg-surface/40 px-6 py-16 text-center">
          <p className="text-sm text-text-2">Todavía no hay mesas publicadas para esta rueda.</p>
          <p className="text-xs text-text-3 mt-1">Vuelve a mirar más cerca de la fecha.</p>
        </div>
      ) : (
        <>
          {/* El texto tiene que decir lo que de verdad se puede hacer AQUÍ.
            *
            * Decía siempre «escribe al contacto de la mesa que te interese», y
            * el contacto sólo se pinta cuando la empresa encendió
            * `contacto_publico` — que nace apagado a propósito desde la 0105,
            * porque son datos personales y publicarlos no se deshace.
            *
            * Medido en producción: de seis fichas, CERO lo tienen encendido. O
            * sea que la única instrucción de la página era imposible de seguir
            * en todas las tarjetas, y quien llegaba se quedaba sin saber a
            * dónde ir. El valor por defecto es el correcto; lo que estaba mal
            * era el texto, que prometía algo que ese valor impide. */}
          <p className="text-sm text-text-2 leading-relaxed max-w-3xl">
            Toca cualquier horario libre en verde para solicitar una cita de 15 minutos con esa mesa.{' '}
            {datos.rueda.some(m => m.contacto)
              ? 'También puedes escribir directo al contacto publicado de la mesa.'
              : 'Si necesitas otro horario, coordínalo con quien organiza el evento.'}
          </p>

          {misCitas.length > 0 && (
            <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <p className="text-[12px] font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-400">
                  Tus citas solicitadas ({misCitas.length})
                </p>
                {misCitas.some((c) => !c.sincronizado) && (
                  <button
                    type="button"
                    disabled={sincronizandoPendientes}
                    onClick={sincronizarPendientes}
                    className="rounded-full border border-[#D6A526]/45 bg-[#FFDB65]/20 px-3 py-1 text-[11px] font-bold text-[#7A5404] dark:text-[#FFE99E] hover:opacity-90 disabled:opacity-60"
                  >
                    {sincronizandoPendientes ? 'Sincronizando...' : 'Reintentar sincronización'}
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {misCitas.map((c) => (
                  <span key={c.id} className="inline-flex items-center gap-2 rounded-xl border border-emerald-400/35 bg-bg/70 px-3 py-1.5 text-[12.5px] font-semibold text-text-1">
                    <span>{c.mesaNombre} · {c.hora} ({c.nombre})</span>
                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      c.sincronizado
                        ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300'
                        : 'bg-[#FFDB65]/25 text-[#7A5404] dark:text-[#FFE99E]'
                    }`}>
                      {c.sincronizado ? 'Sincronizada' : 'Guardada local'}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {datos.rueda.map((m) => (
              <Mesa
                key={m.id}
                m={m}
                misCitas={misCitas}
                onElegirHora={(horario, horaTexto) => {
                  if (temaRueda.permitirCitas) setSolicitando({ mesa: m, horario, horaTexto });
                }}
              />
            ))}
          </div>

          {solicitando && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 backdrop-blur-sm p-4" onClick={() => setSolicitando(null)}>
              <form
                onSubmit={confirmarCita}
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-md rounded-3xl border border-[#FFDB65]/45 bg-surface p-6 space-y-4 shadow-2xl"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFDB65]">Solicitar cita B2B</p>
                    <h3 className="text-lg font-bold text-text-1">{solicitando.mesa.nombre}</h3>
                    <p className="text-xs text-text-2 mt-0.5">
                      {solicitando.mesa.mesa ? `Mesa ${solicitando.mesa.mesa} · ` : ''}Horario: {solicitando.horaTexto}
                    </p>
                  </div>
                  <button type="button" onClick={() => setSolicitando(null)} className="text-xs font-bold text-text-3 hover:text-text-1">Cerrar</button>
                </div>

                <input
                  required
                  value={formCita.nombre}
                  onChange={(e) => setFormCita((f) => ({ ...f, nombre: e.target.value }))}
                  placeholder="Tu nombre completo"
                  className="input w-full"
                />
                <input
                  value={formCita.empresa}
                  onChange={(e) => setFormCita((f) => ({ ...f, empresa: e.target.value }))}
                  placeholder="Empresa, proyecto o rol"
                  className="input w-full"
                />
                <input
                  value={formCita.boleta}
                  onChange={(e) => setFormCita((f) => ({ ...f, boleta: e.target.value.toUpperCase() }))}
                  placeholder="Código de tu boleta (opcional, ej. GTK-DEMO1)"
                  className="input w-full font-mono"
                />
                <textarea
                  rows={2}
                  value={formCita.nota}
                  onChange={(e) => setFormCita((f) => ({ ...f, nota: e.target.value }))}
                  placeholder="Tema breve que quieres tratar en la reunión"
                  className="input w-full"
                />
                <button type="submit" disabled={enviandoCita} className="w-full rounded-2xl bg-[#FFDB65] text-[#141417] py-2.5 text-sm font-bold hover:opacity-90 disabled:opacity-60">
                  {enviandoCita ? 'Enviando solicitud...' : 'Confirmar solicitud de cita'}
                </button>
              </form>
            </div>
          )}
        </>
      )}
    </section>
  );
}

function Mesa({ m, misCitas = [], onElegirHora }) {
  const libres = m.horarios.filter(h => h.libre);

  return (
    <article className="rounded-2xl border border-border bg-surface/40 p-5 space-y-3">
      <header className="flex items-start gap-3">
        {m.logo_url
          ? <img src={m.logo_url} alt="" className="w-12 h-12 rounded-xl object-cover border border-border flex-shrink-0" />
          : <div className="w-12 h-12 rounded-xl bg-surface-2 text-text-3 flex items-center justify-center font-semibold flex-shrink-0">
              {(m.nombre || '?').charAt(0).toUpperCase()}
            </div>}
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-text-1 truncate">{m.nombre}</h2>
          <p className="text-xs text-text-3">
            {m.mesa ? `Mesa ${m.mesa}` : 'Mesa por asignar'}
            {m.categoria ? ` · ${m.categoria}` : ''}
          </p>
        </div>
      </header>

      {m.descripcion && (
        <p className="text-sm text-text-2 leading-relaxed line-clamp-3">{m.descripcion}</p>
      )}

      <div>
        <p className="text-[11px] uppercase tracking-wide text-text-3 mb-1.5">
          {libres.length > 0
            ? `${libres.length} de ${m.horarios.length} horas libres`
            : m.horarios.length > 0 ? 'Sin horas libres' : 'Sin horario publicado'}
        </p>
        {/* Las ocupadas se enseñan tachadas en vez de esconderlas: saber que la
            mesa está llena a las diez es tan útil como saber que a las once
            hay sitio, y esconderlas haría parecer que el día es más corto. */}
        <div className="flex flex-wrap gap-1.5">
          {m.horarios.map((h, idx) => {
            const horaTexto = h.inicio
              ? new Date(h.inicio).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })
              : (h.hora || `Turno ${idx + 1}`);
            const yaPedida = misCitas.some((c) => c.mesaId === m.id && c.hora === horaTexto);
            if (!h.libre && !yaPedida) {
              return (
                <span key={h.id || idx} title="Ocupado" className="text-[11.5px] px-2.5 py-1 rounded-full border border-border text-text-3 line-through">
                  {horaTexto}
                  <span className="sr-only">{h.libre ? ' · libre' : ' · ocupado'}</span>
                </span>
              );
            }
            return (
              <button
                key={h.id || idx}
                type="button"
                onClick={() => onElegirHora?.(h, horaTexto)}
                title={yaPedida ? 'Cita solicitada' : 'Libre'}
                className={`text-[11.5px] px-2.5 py-1 rounded-full border font-semibold transition-all cursor-pointer ${
                  yaPedida
                    ? 'border-[#FFDB65] bg-[#FFDB65] text-[#141417]'
                    : 'border-emerald-500/45 bg-emerald-500/12 text-emerald-300 hover:border-[#FFDB65] hover:bg-[#FFDB65]/20 hover:text-text-1'
                }`}
              >
                {horaTexto}{yaPedida ? ' · Tu cita' : ''}
                <span className="sr-only">{h.libre ? ' · libre' : ' · ocupado'}</span>
              </button>
            );
          })}
        </div>
      </div>

      {m.contacto && (
        <div className="pt-3 border-t border-border space-y-0.5">
          <p className="text-[11px] uppercase tracking-wide text-text-3">Contacto</p>
          {m.contacto.nombre && <p className="text-sm text-text-1">{m.contacto.nombre}</p>}
          {m.contacto.email && (
            <a href={`mailto:${m.contacto.email}`} className="text-sm text-primary-light hover:underline block truncate">
              {m.contacto.email}
            </a>
          )}
          {m.contacto.telefono && (
            <a href={`tel:${m.contacto.telefono}`} className="text-sm text-primary-light hover:underline block">
              {m.contacto.telefono}
            </a>
          )}
        </div>
      )}

      {m.sitio_web && (
        <a href={m.sitio_web} target="_blank" rel="noreferrer noopener"
           className="text-xs text-text-3 hover:text-text-1 hover:underline block truncate">
          {m.sitio_web}
        </a>
      )}
    </article>
  );
}
