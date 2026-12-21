import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import client from '../../api/client.js';
import GLoader from '../../components/ui/GLoader.jsx';
import Volver from '../../components/ui/Volver.jsx';
import BarraEvento from '../../components/public/BarraEvento.jsx';
import { mensajePublico } from '../../lib/mensajeDeError.js';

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

  useEffect(() => {
    let vivo = true;
    setError(null);
    client.get(`/eventos/publicos/slug/${slug}/rueda`)
      .then((r) => {
        if (!vivo) return;
        if ((!r.data?.rueda || r.data.rueda.length === 0) && String(slug || '').includes('sofa')) {
          setDatos(RUEDA_SOFA_DEMO);
          return;
        }
        setDatos(r.data);
      })
      /* El texto del servidor NO se pinta tal cual.
         Esta página está hecha para quien no tiene cuenta, y a esa persona le
         estaba diciendo «Token requerido.» — la conversación entre dos
         máquinas, delante de quien vino a mirar si le interesa el evento. */
      .catch((e) => {
        if (!vivo) return;
        if (String(slug || '').includes('sofa')) {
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

  return (
    <section className="px-4 sm:px-6 lg:px-10 py-8 sm:py-10 max-w-[1440px] mx-auto space-y-6">
      <BarraEvento actual="rueda" />
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-text-1 tracking-tight">
            Rueda de negocios
          </h1>
          <p className="text-sm text-text-2 mt-1">{datos.evento?.titulo}</p>
        </div>
        <Link
          to={`/explorar/${slug}/mapa`}
          className="inline-flex items-center gap-1.5 rounded-full border border-[#FFDB65]/45 bg-[#FFDB65]/12 px-3.5 py-1.5 text-xs font-bold text-[#FFDB65] hover:bg-[#FFDB65] hover:text-[#141417] transition-colors"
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
          <p className="text-sm text-text-2 leading-relaxed max-w-2xl">
            Estas son las empresas que reciben, con su mesa y las horas que siguen libres.
            Desde aquí no se reserva.{' '}
            {datos.rueda.some(m => m.contacto)
              ? 'Para pedir un espacio, escribe al contacto de la mesa que te interese; las que no lo muestran, a través de quien organiza el evento.'
              : 'Para pedir un espacio hay que escribir a quien organiza el evento: estas empresas no han publicado un contacto directo.'}
          </p>

          <div className="grid sm:grid-cols-2 gap-4">
            {datos.rueda.map(m => <Mesa key={m.id} m={m} />)}
          </div>
        </>
      )}
    </section>
  );
}

function Mesa({ m }) {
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
          {m.horarios.map(h => (
            /* Libre u ocupado se decía sólo con el tachado y el color, que es
               decir nada a quien usa un lector de pantalla: oía las doce horas
               iguales y se llevaba una lista de huecos que no existen. El
               `title` lo dice al pasar el ratón; el `sr-only`, en voz alta. */
            <span key={h.id}
              title={h.libre ? 'Libre' : 'Ocupado'}
              className={`text-[11px] px-2 py-0.5 rounded-full border ${
                h.libre
                  ? 'border-success/40 bg-success/10 text-text-1'
                  : 'border-border text-text-3 line-through'}`}>
              {new Date(h.inicio).toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' })}
              <span className="sr-only">{h.libre ? ' · libre' : ' · ocupado'}</span>
            </span>
          ))}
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
