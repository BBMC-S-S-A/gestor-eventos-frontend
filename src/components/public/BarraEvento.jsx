import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { eventoPublico } from '../../lib/eventoPublicoCache.js';
import Icono from '../ui/Iconos.jsx';
import { resolveBranding, seccionesDe } from './EventChrome.jsx';
import { temaDe, TEMA_DEFECTO, FORMA_LOGO, FORMA_BOTON, estiloBoton } from '../../lib/temaPagina.js';
import { claseEnlaceSeccion, estiloEnlaceSeccion } from '../../lib/enlaceSeccion.js';
import { useDesdeExplorador, arrastrarOrigen } from '../../lib/origenExplorador.js';

/* GESTEK — El marco del evento: lo que hace que sus páginas se sientan una sola.
 *
 * ── El problema, dicho por quien lo usa ──────────────────────────────────
 *
 * «Al seleccionar Mapa del evento, y al darle en Rueda de negocios, es como si
 * redirigiera a otra página». Y es literal, aunque el enlace fuera correcto:
 * la portada llevaba el logo del organizador, su marca y su navbar; la agenda,
 * el torneo, el mapa y el ranking llevaban otra cosa —esta barra, con el título
 * dentro de un botón de volver y nada más—. No es que el visitante saliera del
 * evento: es que el evento dejaba de verse.
 *
 * Así que aquí vive esa ropa, una sola vez y para todas: quién organiza esto,
 * cómo se llama el evento y a qué otras partes suyas se puede ir. Moverse entre
 * ellas pasa a ser cambiar de sección, no de sitio.
 *
 * ── Un solo color, y la actual marcada ───────────────────────────────────
 *
 * Los botones estaban pintados de cinco colores distintos —dorado, ámbar, verde
 * y dos grises— sin que el color significara nada: la rueda de negocios no es
 * más importante que el mapa. Cinco cosas del mismo tipo pintadas de cinco
 * maneras es media respuesta a por qué algo «se ve hecho a medias». Ahora todas
 * se ven igual y **la actual se marca**, que es la única diferencia que un
 * visitante necesita para saber dónde está.
 *
 * ── Por qué ya no hay un «volver» ────────────────────────────────────────
 *
 * Antes el evento era un botón de volver con una flecha. Pero desde la agenda
 * no se «vuelve» al evento: se va a Inicio, que es una sección más de la misma
 * lista. Y quien llega desde una búsqueda nunca pasó por la portada, así que no
 * tiene a dónde volver. El nombre del evento sigue llevando a la portada
 * —encabeza el marco— y eso es lo que hace de casa.
 *
 * Dentro de un iframe NO se pinta: ahí el visitante está en la web de otro y
 * estos enlaces lo sacarían del sitio que estaba mirando; el embed ya trae su
 * propia regla de que todo abra en pestaña nueva.
 */

/* Los ids que usaban las páginas antes de que la lista fuera compartida. Se
   aceptan los dos para no tener que tocar once llamadas por un cambio de
   nombre —y porque «agenda» sigue siendo como la llama la ruta. */
const ALIAS = { agenda: 'espacio' };

export default function BarraEvento({ actual, evento: eventoProp = null }) {
  const { slug } = useParams();
  const { pathname } = useLocation();
  const [evento, setEvento] = useState(eventoProp);
  const desde = useDesdeExplorador();

  const enEmbed = pathname.startsWith('/embed/');

  useEffect(() => {
    if (enEmbed || eventoProp || !slug) return;
    let vivo = true;
    eventoPublico(slug)
      .then(e => { if (vivo) setEvento(e); })
      /* Si no carga, el marco desaparece y la página sigue siendo legible.
         Nunca al revés: un fallo del marco no puede tumbar el contenido. */
      .catch(() => {});
    return () => { vivo = false; };
  }, [slug, eventoProp, enEmbed]);

  if (enEmbed || !evento) return null;

  /* El marco de las sub-páginas obedece al MISMO tema que la barra de la
     portada: si el organizador ocultó la barra, la renombró o le cambió los
     iconos, la agenda, el torneo y el mapa no pueden seguir con la de GESTEK. */
  const tema = temaDe(evento);
  const nav = tema.navbar;
  if (!nav.visible) return null;
  const { logoUrl, nombreOrg } = resolveBranding(evento);
  const logoSrc = tema.logo.imagen_url || logoUrl;
  const modos = { secciones: Object.fromEntries(Object.keys(TEMA_DEFECTO.navbar.secciones).filter(k => nav.secciones[k]?.modo).map(k => [k, nav.secciones[k].modo])) };
  const secciones = nav.secciones.visible ? seccionesDe(evento, modos) : [];
  const aqui = ALIAS[actual] || actual;
  const forma = FORMA_BOTON[nav.forma_botones] || FORMA_BOTON.pildora;

  return (
    <header className="mb-6 space-y-3">
      <Link to={`/explorar/${slug}`} {...arrastrarOrigen(desde)} className="flex items-center gap-3 min-w-0 group w-fit">
        {logoSrc && tema.logo.visible_en_barra && (
          <img src={logoSrc} alt="" className={`${FORMA_LOGO[tema.logo.forma_barra] || FORMA_LOGO.circulo} flex-shrink-0`}
            style={{ width: Math.max(tema.logo.tamano_barra, 40), height: Math.max(tema.logo.tamano_barra, 40) }} />
        )}
        <div className="min-w-0">
          <p className="text-base font-bold font-display text-text-1 tracking-tight truncate group-hover:underline">
            {evento.titulo}
          </p>
          {nombreOrg && nombreOrg !== evento.titulo && (
            <p className="text-[11px] text-text-3 truncate">{nombreOrg}</p>
          )}
        </div>
      </Link>

      {secciones.length > 0 && (
        <nav aria-label="Secciones del evento" className="flex items-center gap-2 flex-wrap">
          {secciones.map(s => {
            const esta = s.id === aqui;
            const cfg = nav.secciones[s.id] || {};
            const texto = cfg.texto && cfg.texto !== TEMA_DEFECTO.navbar.secciones[s.id]?.texto ? cfg.texto : s.label;
            const icono = !cfg.icono || cfg.icono === 'por_defecto' ? s.icono : cfg.icono;
            return (
              <Link key={s.id}
                to={`/explorar/${slug}${s.ruta ? `/${s.ruta}` : ''}`} {...arrastrarOrigen(desde)}
                aria-current={esta ? 'page' : undefined}
                className={claseEnlaceSeccion(esta).replace('rounded-full', forma)}
                style={{ ...estiloEnlaceSeccion(esta), ...estiloBoton(nav, esta) }}>
                {icono !== 'ninguno' && <Icono nombre={icono} className="w-4 h-4" />}{texto}
              </Link>
            );
          })}
          {!secciones.some((s) => s.id === 'espacio' || s.ruta === 'agenda') && (
            <Link
              to={`/explorar/${slug}/agenda`}
              aria-current={actual === 'agenda' || actual === 'espacio' ? 'page' : undefined}
              className={`cristal-press inline-flex items-center gap-1.5 rounded-2xl border px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
                actual === 'agenda' || actual === 'espacio'
                  ? 'border-[#FFDB65] bg-[#FFDB65]/20 text-text-1'
                  : 'border-border-1 bg-surface text-text-1 hover:bg-surface-2'
              }`}
            >
              Programa
            </Link>
          )}
          {!secciones.some((s) => s.id === 'torneo' || s.ruta === 'torneo') && (
            <Link
              to={`/explorar/${slug}/torneo`}
              aria-current={actual === 'torneo' ? 'page' : undefined}
              className={`cristal-press inline-flex items-center gap-1.5 rounded-2xl border px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
                actual === 'torneo'
                  ? 'border-[#FFDB65] bg-[#FFDB65]/20 text-text-1'
                  : 'border-border-1 bg-surface text-text-1 hover:bg-surface-2'
              }`}
            >
              Torneos
            </Link>
          )}
          {!secciones.some((s) => s.id === 'rueda' || s.ruta === 'rueda') && (
            <Link
              to={`/explorar/${slug}/rueda`}
              aria-current={actual === 'rueda' ? 'page' : undefined}
              className={`cristal-press inline-flex items-center gap-1.5 rounded-2xl border px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
                actual === 'rueda'
                  ? 'border-[#FFDB65] bg-[#FFDB65]/20 text-text-1'
                  : 'border-border-1 bg-surface text-text-1 hover:bg-surface-2'
              }`}
            >
              Rueda B2B
            </Link>
          )}
          <Link
            to={`/explorar/${slug}/gastronomia`}
            aria-current={actual === 'gastronomia' ? 'page' : undefined}
            className={`cristal-press inline-flex items-center gap-1.5 rounded-2xl border px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
              actual === 'gastronomia'
                ? 'border-[#FFDB65] bg-[#FFDB65]/20 text-text-1'
                : 'border-border-1 bg-surface text-text-1 hover:bg-surface-2'
            }`}
          >
            Plazoleta POS
          </Link>
          <Link
            to={`/e/${slug}`}
            className="cristal-press inline-flex items-center gap-1.5 rounded-2xl bg-[#FFDB65] px-3.5 py-1.5 text-[13px] font-bold text-[#141417]"
          >
            App Visitante
          </Link>
        </nav>
      )}
    </header>
  );
}
