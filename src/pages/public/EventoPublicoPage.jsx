import { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import { useAvisoAlSalir } from '../../components/ui/cierreSeguro.js';
import { useParams, Link, useSearchParams, useNavigate } from 'react-router-dom';
import { eventosApi } from '../../api/eventos.js';
import { pagosApi }   from '../../api/pagos.js';
import { promocionesApi } from '../../api/promociones.js';
import { waitlistApi } from '../../api/waitlist.js';
import { BLOCK_TYPES_SISTEMA, bloqueDe } from '../events/editor/blocks.jsx';
import BloqueSeguro from '../../components/public/BloqueSeguro.jsx';
import { BrandingProvider, BrandHeader, RedesCompactas } from '../../components/public/Branding.jsx';
import MarcaAgua from '../../components/public/MarcaAgua.jsx';
import { useDesdeExplorador } from '../../lib/origenExplorador.js';
import { blocksVisibles, redesDelEvento, resolveBranding, coverLayout } from '../../components/public/EventChrome.jsx';
import BarraSalidas from '../../components/public/BarraSalidas.jsx';
import { TemaContext, CajaAnimada, useTema } from '../../components/public/TemaContext.jsx';
import { temaDe, estiloFondo, animacionDe, CLASE_ANIM_PROPIA, ALINEA_TEXTO, atributosLienzo, estiloLienzo, ordenarBloques, ANCHO_BLOQUE, ESPACIADO, ESTILO_MODAL, ANCHO_COMPRA, estiloCompra, formularioDeBoleta, cabeceraFormulario, camposFormulario } from '../../lib/temaPagina.js';
import CanvasPublico from '../events/editor/canvas/CanvasPublico.jsx';
import Turnstile, { turnstileActivo } from '../../components/public/Turnstile.jsx';
import CampoFormulario, { fallosDe, ocupaFila } from '../../components/ui/CampoFormulario.jsx';
import { camposVisibles } from '../../lib/camposCondicionales.js';
import { useAuth } from '../../context/AuthContext.jsx';
/* `verificar` y no `verificarCorreo`: la primera añade la pista cruzada
   —«eso parece un teléfono, aquí va el correo»—, que es justo lo que hace
   falta en la casilla de al lado. Llamar a la comprobación base se saltaba esa
   pista precisamente en el sitio donde más sirve. */
import { verificar } from '../../lib/validarDato.js';
import AceptarTerminos, { useLegalEvento } from '../../components/public/AceptarTerminos.jsx';
import { dividirEnModulos, convienePaginar } from '../../lib/modulosFormulario.js';
import WalletCard from '../../components/public/WalletCard.jsx';
import PaginaHtmlPropia from '../../components/public/PaginaHtmlPropia.jsx';
import InscripcionSesionModal from './InscripcionSesionModal.jsx';
import { enlaceBoleta } from '../../lib/enlacesPublicos.js';
import BoletaConocida, { guardarBoleta, codigoDeBoletaConocida } from '../../components/public/BoletaConocida.jsx';
import { useT, getLang } from '../../lib/i18n.js';
import { resolverBoleta, rutaDeDestino, hashSeguro } from '../../lib/puentePagina.js';
import { irAPagar } from '../../lib/embed.js';
import DescargarEntrada from '../../components/public/DescargarEntrada.jsx';
import { guardarProgreso, leerProgreso, olvidarProgreso } from '../../lib/registroEnCurso.js';
import { esKiosco, useVueltaAlInicio, AVISO } from '../../lib/kiosco.js';
import { datosIniciales } from '../../lib/datosDeQuienEntra.js';
import { disenoDeEntrada, paletaEscarapela, varsDeMarca } from '../../lib/paletaEscarapela.js';
import { idEnlace, idsInvitados } from '../../lib/invitacion.js';
import ElegirSitio from '../../components/public/ElegirSitio.jsx';
import { planoApi, sesionDelCarrito } from '../../api/espacios.js';
import Instrucciones from '../../components/public/Instrucciones.jsx';
import AvisoYaRegistrado from '../../components/public/AvisoYaRegistrado.jsx';
import { sinBoletaQueMostrar } from '../../lib/confirmacionReserva.js';
import { loQueQueda, textoDeLoQueFalta } from '../../lib/loQueFalta.js';
import Volver from '../../components/ui/Volver.jsx';
import { esEventoDemo } from '../../lib/esEventoDemo.js';

/* Tamaño del recuadro de compra/confirmación, configurable por el organizador en
   Event Experience → Proceso de compra (`page_json.checkout.modal_ancho` /
   `modal_alto`). Lo pidió Festech: incrustado por iframe en su web se veía
   estrecho y con mucho scroll. Catálogo cerrado —no un número libre— para que
   las clases de Tailwind sean literales y no se purguen en el build. */
export const ANCHO_MODAL = {
  sm:  'sm:max-w-md',
  md:  'sm:max-w-lg',
  lg:  'sm:max-w-2xl',
  xl:  'sm:max-w-3xl',
  xxl: 'sm:max-w-5xl',
};
/* `dvh` y no `vh`, y esto costó registros de verdad.
 *
 * En un móvil `vh` es el viewport GRANDE: el que habría si las barras del
 * navegador estuvieran escondidas. Lo que se ve es el PEQUEÑO, un 15-20% menos
 * en iOS Safari. Con `max-h-[90vh]` la tarjeta podía medir el 90% del grande
 * estando anclada abajo (`items-end`), así que su parte final —donde está el
 * botón de «Continuar»— quedaba por debajo de lo visible.
 *
 * Y no había forma de llegar a él: `overflow-y-auto` de la tarjeta no scrollea
 * porque el contenido NO desborda la tarjeta —es la tarjeta la que desborda la
 * pantalla—, y `ModalShell` bloquea el scroll del documento mientras el modal
 * está abierto. Resultado: gente que abría el formulario, lo rellenaba y no
 * podía enviarlo.
 *
 * `dvh` mide el viewport visible de verdad y se actualiza cuando las barras
 * aparecen o desaparecen. La variante `completo` ya lo usaba —alguien topó con
 * esto y arregló sólo ese caso—; ahora lo usan las tres. */
export const ALTO_MODAL = {
  normal:   'max-h-[90dvh]',
  alto:     'max-h-[95dvh]',
  completo: 'max-h-[100dvh] sm:max-h-[97dvh]',
};
/* `porDefecto` es la clase que ese modal usaba antes: sin configurar nada, nada
   cambia. */
export const anchoModal = (v, porDefecto) => ANCHO_MODAL[v] || porDefecto;
export const altoModal  = (v) => ALTO_MODAL[v] || ALTO_MODAL.normal;

/* Los mismos bloques que siembra el editor, y en su orden: así lo que ve el
   público sin que nadie haya tocado nada es lo que el organizador se
   encontrará el día que abra el editor, no otra página distinta. */
function bloquesSistema() {
  return BLOCK_TYPES_SISTEMA.map(type => ({ id: `sys_${type}`, type, data: {} }));
}

export default function EventoPublicoPage() {
  const { slug } = useParams();
  const { t } = useT();
  const [params, setParams] = useSearchParams();
  const [evento,  setEvento]  = useState(null);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  /* El tema que se está probando: el BORRADOR (`?vista_tema=borrador`, sólo el
     dueño, con su sesión) o lo que le manda el panel en vivo
     (`?vista_tema=editor`, por postMessage, sólo del mismo origen). Sin
     ninguno de los dos, la página usa el tema publicado. */
  const [temaPrueba, setTemaPrueba] = useState(null);
  const [reservaTipo, setReservaTipo] = useState(null);
  /* La silla que la página HTML ya eligió en su plano (retenida aquí). */
  const [sitioInicial, setSitioInicial] = useState(null);
  const [reservaOk,   setReservaOk]   = useState(null);
  const [waitlistTipo, setWaitlistTipo] = useState(null);
  const [boletasEnVista, setBoletasEnVista] = useState(false);

  /* Oculta la barra móvil "Entradas desde $X · Comprar" cuando el usuario ya está viendo las boletas */
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined;
    const el = document.getElementById('boletas-de-la-pagina');
    if (!el) return undefined;
    const io = new IntersectionObserver(
      (entries) => setBoletasEnVista(Boolean(entries[0]?.isIntersecting)),
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [evento?.id, loading]);

  const isStandalone = params.get('standalone') === '1';
  /* Pantalla táctil del recinto. Ver `lib/kiosco.js`: la MISMA landing, sin
     salidas fuera del evento, que vuelve sola al inicio y no deja rastro del
     anterior. */
  const kiosco = esKiosco(params);

  /* Volver al inicio: se cierra lo que esté abierto y se sube arriba del todo.
     `key` cambia para que el formulario se monte de cero — reiniciar sus
     campos uno a uno es la clase de lista que se queda corta el día que se
     añade uno. */
  const [vuelta, setVuelta] = useState(0);
  const alInicio = useCallback(() => {
    setReservaTipo(null);
    setReservaOk(null);
    setWaitlistTipo(null);
    setVuelta(v => v + 1);
    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);
  const quedan = useVueltaAlInicio({ activo: kiosco, alVolver: alInicio });

  /* Lista de espera: `?cupo=<token>` es el enlace del correo `cupo_liberado`.
     Se comprueba nada más entrar —antes de que la persona escriba nada— para
     poder decirle si su cupo sigue guardado y hasta cuándo. `null` mientras se
     consulta, `false` si ya no vale. */
  const cupoToken = params.get('cupo') || '';
  const [cupo, setCupo] = useState(null);

  /* Enlace personal de invitación a una entrada privada: `?inv=<token>`. El
     servidor lo resuelve y, si vale, devuelve esa entrada y el correo del
     invitado en `evento.invitacion`. */
  const invToken = params.get('inv') || '';

  /* Enlace de UNA entrada: `?entrada=<firma>`. Para entradas que no salen en
     la página —un formulario para un colegio, los ponentes, un patrocinador—
     o para llevar a alguien directo al formulario de una que sí sale. El
     servidor la resuelve y la devuelve en `evento.enlace_entrada`. */
  const entradaToken = params.get('entrada') || '';
  const navigate = useNavigate();
  /* ¿Llegó desde el explorador de GESTEK? Sólo entonces hay un «Explorar
     eventos» al que volver (invariante del tema; ver lib/origenExplorador.js). */
  const desdeExplorador = useDesdeExplorador();

  /* ¿Hay sesión? La página pública no lo preguntaba nunca, y por eso el
     organizador que entraba a ver su propio evento publicado se encontraba la
     vista de un desconocido: sin panel, sin vuelta al panel, y con los enlaces
     de salida llevándolo fuera de GESTEK. Aquí sólo se usa para dos cosas —a
     dónde vuelve y ofrecerle su panel—; el CONTENIDO del evento sigue siendo
     el mismo para todo el mundo, que es lo correcto: esta página es la que ve
     el público y el organizador tiene que verla tal cual. */
  const { token } = useAuth();
  const conSesion = Boolean(token);

  /* Aquí vivía un `ResizeObserver` que medía la barra de salidas para que la
     segunda barra —la píldora de páginas— se pegara justo debajo sin
     solaparse. Ya no hace falta: las páginas se movieron DENTRO de la barra de
     salidas y sólo queda una. El desplazamiento que había que calcular era el
     precio de tener dos barras fijas, no un requisito. */

  useEffect(() => {
    if (!cupoToken) { setCupo(false); return; }
    let vivo = true;
    waitlistApi.verificarCupo(cupoToken)
      /* Cuando no vale, el motivo viaja igual: `false` a secas obligaba a
         contestar lo mismo a quien ya compro y a quien llego tarde. */
      .then(d => { if (vivo) setCupo(d?.valida ? d : { valida: false, motivo: d?.motivo }); })
      .catch(() => { if (vivo) setCupo({ valida: false }); });
    return () => { vivo = false; };
  }, [cupoToken]);

  useEffect(() => {
    setLoading(true);
    eventosApi.publicoBySlug(slug, undefined, invToken || undefined, entradaToken || undefined)
      .then(d => setEvento(d.evento))
      .catch(e => setError(e.message))
      .finally(() => setLoading(false));
  }, [slug, invToken, entradaToken]);

  const modoVistaTema = params.get('vista_tema');
  useEffect(() => {
    if (modoVistaTema !== 'borrador' || !evento?.id || !token) return undefined;
    let vivo = true;
    eventosApi.temaVer(evento.id)
      .then(r => { if (vivo) setTemaPrueba(r.borrador?.tema ?? r.publicado ?? null); })
      /* Sin permiso o sin borrador, la vista previa muestra el tema publicado: es lo correcto. */
      .catch(() => {});
    return () => { vivo = false; };
  }, [modoVistaTema, evento?.id, token]);
  useEffect(() => {
    if (modoVistaTema !== 'editor') return undefined;
    const alRecibir = (e) => {
      if (e.origin !== window.location.origin || e.source !== window.parent) return;
      if (e.data?.tipo === 'gestek-tema') setTemaPrueba(e.data.tema && typeof e.data.tema === 'object' ? e.data.tema : {});
    };
    window.addEventListener('message', alRecibir);
    window.parent?.postMessage({ tipo: 'gestek-tema-listo' }, window.location.origin);
    return () => window.removeEventListener('message', alRecibir);
  }, [modoVistaTema]);
  const tema = useMemo(() => temaDe(evento, temaPrueba ?? undefined), [evento, temaPrueba]);

  /* Con el enlace de una entrada, el formulario se abre solo, una vez: quien
     llega por ese enlace viene a inscribirse en ESA entrada. Si lo cierra,
     el aviso de arriba tiene el botón para volver a abrirlo. */
  const abiertoPorEnlace = useRef(false);
  useEffect(() => {
    if (abiertoPorEnlace.current || !evento || evento.cancelado) return;
    const t = (evento.ticket_types || []).find(x => x.id === idEnlace(evento));
    if (!t) return;
    abiertoPorEnlace.current = true;
    setReservaTipo(t);
  }, [evento]);

  /* Suelo de la página pública: un evento publicado tiene que poder venderse
     aunque nadie haya abierto el editor visual.

     `crear_evento` —la vía del conector de Claude— deja `page_json` con
     `pages: []` y `blocks: []`. Ese array vacío entraba en la rama de abajo y
     se envolvía en una página sin un solo bloque: quien abría el enlace veía
     el logo del organizador y nada más. Sin título, sin fecha, sin lugar y
     —lo que importa— sin boletas, mientras la API devolvía los tipos de
     boleta correctamente. O sea que el organizador comparte su evento y no se
     puede comprar.

     El editor ya caía a los bloques del sistema en el mismo caso
     (`defaultPages`, PageBuilder). El público era el único lado sin suelo, y
     es el que vende. */
  const pages = useMemo(() => {
    if (!evento) return [];
    const pj = evento.page_json;
    /* Una página hecha por IA que todavía no se ha publicado nunca
       (`tiene_html === false`) no sale en el menú: se vería en blanco. */
    if (pj?.pages?.length) {
      const visibles = pj.pages.filter(p => !(p?.modo === 'html' && p?.tiene_html === false));
      if (visibles.length) return visibles;
    }
    const propios = Array.isArray(pj?.blocks) && pj.blocks.length ? pj.blocks : bloquesSistema();
    return [{ id: 'inicio', nombre: 'Inicio', blocks: propios }];
  }, [evento]);

  /* Favicon, título y metadatos SEO (page_json.seo) en el <head> */
  useEffect(() => {
    if (!evento) return;
    const seo = evento.page_json?.seo || {};
    document.title = seo.title?.trim() || brandingEventoTitulo(evento);

    const fav = evento.page_json?.branding?.favicon_url;
    if (fav) {
      let link = document.querySelector("link[rel~='icon']");
      if (!link) { link = document.createElement('link'); link.rel = 'icon'; document.head.appendChild(link); }
      link.href = fav;
    }

    /* Si no hay contenido, se QUITA el tag: al navegar entre eventos (SPA) el
       <head> es global y si no, quedarían pegados los metadatos del anterior. */
    const setMeta = (selector, attr, key, content) => {
      let el = document.head.querySelector(selector);
      if (!content) { if (el) el.remove(); return; }
      if (!el) { el = document.createElement('meta'); el.setAttribute(attr, key); document.head.appendChild(el); }
      el.setAttribute('content', content);
    };
    const desc  = seo.description?.trim() || evento.descripcion || evento.titulo || '';
    const img   = seo.og_image || evento.cover_url || '';
    const title = seo.title?.trim() || evento.titulo;
    const url   = seo.canonical?.trim() || `${window.location.origin}/explorar/${evento.slug}`;
    setMeta('meta[name="description"]', 'name', 'description', desc);
    setMeta('meta[name="keywords"]', 'name', 'keywords', seo.keywords);
    setMeta('meta[property="og:title"]', 'property', 'og:title', title);
    setMeta('meta[property="og:description"]', 'property', 'og:description', desc);
    setMeta('meta[property="og:image"]', 'property', 'og:image', img);
    setMeta('meta[property="og:url"]', 'property', 'og:url', url);
    setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', title);
    setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', desc);
    setMeta('meta[name="twitter:image"]', 'name', 'twitter:image', img);

    let canon = document.head.querySelector("link[rel='canonical']");
    if (!canon) { canon = document.createElement('link'); canon.rel = 'canonical'; document.head.appendChild(canon); }
    canon.href = url;
  }, [evento]);

  const pageIdx = (() => {
    /* Blindado contra ?p= no numérico o decimal (NaN dejaba la página en blanco). */
    const raw = Number(params.get('p'));
    const p = Number.isFinite(raw) ? Math.floor(raw) : 1;
    return Math.max(1, Math.min(pages.length || 1, p));
  })();

  const activePage = pages[pageIdx - 1];

  /* ── Página hecha por IA (HTML aislado): la página pide, aquí se decide ──
     Las boletas se resuelven contra `datosPagina.boletas` —las PÚBLICAS, las
     mismas que la página recibe en `GESTEK.evento`—, no contra todos los
     tipos activos: así una página no puede abrir una boleta oculta, privada o
     de lista de correos con sólo conocer su id. */
  const [datosPagina, setDatosPagina] = useState(null);
  /* A pantalla completa la página tiene su propio scroll y avisa si llegó al
     final (`final` del puente). `null` = no avisa (puente viejo): entonces la
     marca va debajo, como siempre. */
  const [alFinal, setAlFinal] = useState(null);
  const [avisoRegistrado, setAvisoRegistrado] = useState(null);
  const esPaginaHtml = activePage?.modo === 'html';
  /* Landing a pantalla completa: la página HTML ES la landing. GESTEK no pinta
     su barra, su portada, el pie del tema ni la barra de compra del móvil; sólo
     el formulario de compra (cuando la página lo pide) y la marca de agua. */
  const completa = esPaginaHtml && Boolean(activePage?.tiene_html) && activePage?.pantalla_completa === true;
  useEffect(() => {
    if (!esPaginaHtml || !slug) return undefined;
    let vivo = true;
    eventosApi.paginaDatosPublica(slug)
      .then(d => { if (vivo) setDatosPagina(d?.evento || null); })
      .catch(() => { if (vivo) setDatosPagina(null); });
    return () => { vivo = false; };
  }, [esPaginaHtml, slug]);

  const contextoPagina = useMemo(() => ({
    tema: typeof document !== 'undefined' && document.documentElement.classList.contains('dark') ? 'oscuro' : 'claro',
    idioma: getLang() === 'en' ? 'en' : 'es',
    invitado: Boolean(evento?.invitacion),
    hash: typeof window !== 'undefined' ? hashSeguro(window.location.hash) : '',
    desde_explorador: Boolean(desdeExplorador) && !isStandalone,
    pantalla_completa: completa,
  }), [evento?.invitacion, desdeExplorador, isStandalone, completa]);

  const resolverAccionPagina = useCallback((accion, payload) => {
    if (!evento) return;
    if (accion === 'registrar') {
      /* `payload.cantidad` (1..10) llega validada, pero no se usa: ReservaModal
         reserva de una en una (no tiene prop de cantidad). */
      const invitada = (evento.ticket_types || []).find(x => idsInvitados(evento).includes(x.id)) || null;
      const r = resolverBoleta(datosPagina?.boletas, payload.boleta, { invitacion: invitada });
      const bajar = () => document.getElementById('boletas-de-la-pagina')?.scrollIntoView({ behavior: 'smooth' });
      if (!r) { bajar(); return; }
      if (r.bajarA) {
        const destino = document.getElementById(r.bajarA);
        if (destino) { destino.scrollIntoView({ behavior: 'smooth' }); return; }
        /* A pantalla completa no hay lista de GESTEK a la que bajar: se abre
           la primera boleta a la venta. */
        const primera = (datosPagina?.boletas || []).find(b => ['disponible', 'pocas'].includes(b?.estado));
        const t = primera && (evento.ticket_types || []).find(x => x.id === primera.id);
        if (t) setReservaTipo(t);
        return;
      }
      /* El objeto completo del tipo lo tiene el host; el id ya se comprobó
         contra la lista pública (o es la invitación de quien mira). */
      const tipo = (evento.ticket_types || []).find(x => x.id === (r.listaEspera || r.boleta).id);
      if (!tipo) { bajar(); return; }
      if (r.listaEspera) { setWaitlistTipo(tipo); return; }
      /* Con silla: sólo si está en el plano público, libre y es de ESTA boleta.
         Se retiene aquí (el servidor decide si sigue libre) y el formulario
         abre con ella ya puesta. Si falla, se abre sin silla y se elige allí. */
      if (payload.espacio) {
        const silla = (datosPagina?.plano?.sillas || []).find(s => s && s.id === payload.espacio);
        if (silla && silla.libre && silla.boleta === tipo.id) {
          const sesion = sesionDelCarrito();
          planoApi.retener(slug, silla.id, sesion)
            .then(() => { setSitioInicial({ id: silla.id, nombre: silla.nombre, sesion }); setReservaTipo(tipo); })
            .catch(() => { setSitioInicial(null); setReservaTipo(tipo); });
          return;
        }
      }
      setSitioInicial(null);
      setReservaTipo(tipo);
      return;
    }
    if (accion === 'inscribir') {
      navigate(`/explorar/${slug}/agenda#sesion-${encodeURIComponent(payload.sesion)}`);
      return;
    }
    if (accion === 'abrir') {
      const ruta = rutaDeDestino(slug, payload.destino, codigoDeBoletaConocida(slug), { conSesion });
      if (ruta) navigate(ruta);
    }
  }, [evento, datosPagina, slug, navigate, conSesion]);

  if (loading) return (
    <section className="px-5 sm:px-8 py-12 max-w-5xl mx-auto">
      <div className="h-64 rounded-3xl bg-surface/40 border border-border animate-pulse" />
    </section>
  );

  if (error || !evento) return (
    <section className="px-5 sm:px-8 py-20 max-w-3xl mx-auto text-center">
      <p className="text-xs uppercase tracking-widest text-danger mb-3">Evento no encontrado</p>
      <h1 className="text-3xl font-bold font-display tracking-tight text-text-1 mb-4">
        {t('evento.no_encontrado_titulo')}
      </h1>
      <Link to="/explorar" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-border-2 text-sm hover:bg-surface">
        {t('evento.volver_explorar')}
      </Link>
    </section>
  );

  /* ── Modo de publicación (migración 0060) ──
     Si el organizador dijo que su evento vive en su propia web, aquí no hay
     landing que pintar: se sale. Dos excepciones, ambas necesarias:
       - `?standalone=1`, que es como el iframe abre el checkout — si eso
         rebotara a la web del organizador, comprar desde un embed no
         terminaría nunca;
       - `?gestek=1`, para que el propio organizador pueda ver su landing de
         respaldo sin tener que cambiar el modo de ida y vuelta.
     Y si la URL está vacía o mal, se pinta la landing igual: dejar al
     visitante en blanco es peor que enseñarle la página que sí existe. */
  const salidaExterna = !isStandalone
    && params.get('gestek') !== '1'
    && (evento.modo_publico === 'externa' || evento.modo_publico === 'iframe')
    && urlExternaValida(evento.url_externa);

  if (salidaExterna) return <SalidaAWebPropia evento={evento} />;

  /* Barra de compra móvil (ver más abajo). */
  const tiposActivos = (evento.ticket_types || []).filter(x => x.activo);
  const hayModal = Boolean(reservaTipo || reservaOk || waitlistTipo);
  const barraCompra = (!completa && !kiosco && !evento.cancelado && tiposActivos.length > 0 && !hayModal)
    ? {
        desde: Math.min(...tiposActivos.map(x => Number(x.precio) || 0)),
        etiqueta: tiposActivos.every(x => !(Number(x.precio) > 0)) ? tema.boletas.boton.texto_gratis : tema.boletas.boton.texto,
      }
    : null;
  const irAComprar = () => {
    if (tiposActivos.length === 1) setReservaTipo(tiposActivos[0]);
    else document.getElementById('boletas-de-la-pagina')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const hasCover = Boolean(evento.cover_url);
  /* White Label del evento (page_json.branding) pisa el branding del
     organizador SOLO en esta página — corazón de iFrame. */
  /* Identidad del EVENTO (logo + título + sus redes), no la de la cuenta
     que lo administra. `organizador` queda sólo para el tema de marca. */
  const { organizador, logoUrl, identidad } = resolveBranding(evento);
  const redes = redesDelEvento(pages);

  return (
    <TemaContext.Provider value={tema}>
    <BrandingProvider organizador={organizador} fondo={estiloFondo(tema.fondo)}>
    {/* En kiosco, `pantalla-kiosco` esconde lo que lleva fuera del evento: el
        pie de GESTEK y las redes del organizador. No es marca blanca, es que
        una pantalla del recinto no puede acabar en Instagram y quedarse ahí
        hasta que alguien del equipo lo note. */}
    <section {...atributosLienzo(tema)} style={estiloLienzo(tema)}
      className={`${completa ? 'w-full' : 'px-4 sm:px-6 lg:px-10 py-5 sm:py-8 max-w-[1440px] mx-auto'}${kiosco ? ' pantalla-kiosco' : ''}`}>

    {/* La cuenta atrás, sólo mientras avisa. Tocar cualquier sitio la cancela
        —lo hace el propio `useVueltaAlInicio`—, así que esto sólo informa; no
        lleva botón de «seguir» porque el botón sería un sitio más al que
        apuntar con el dedo para hacer justo lo que hace tocar en cualquier
        parte. */}
    {quedan != null && quedan <= AVISO && (
      <div role="status" aria-live="polite"
        className="fixed inset-x-0 bottom-0 z-[9995] px-5 py-4 text-center
                   bg-surface border-t border-border shadow-2xl">
        <p className="text-sm text-text-1">
          Volvemos al inicio en <span className="font-bold tabular-nums">{quedan}</span>…
          <span className="text-text-3"> toca la pantalla para seguir.</span>
        </p>
      </div>
    )}

      {/* Evento cancelado.
          Va lo primero y no se puede cerrar: quien llega aquí con una boleta
          comprada viene a preguntar exactamente esto, y hasta hoy la respuesta
          era un 404 de «este evento no existe» — con el dinero cobrado y el
          correo en la bandeja. Las boletas siguen abriéndose desde su enlace;
          lo que ya no hay es venta, y el servidor rechaza las cuatro rutas de
          compra por su cuenta, así que esto es el aviso, no el candado. */}
      {/* Vuelta de una pasarela que rechazó el pago.
       *
       * La pasarela devuelve aquí con `?pago=fallo` y hasta ahora no lo leía
       * NADIE: se volvía de que te rechazaran la tarjeta a la página del
       * evento, igual que si no hubiera pasado nada. Y la duda que trae a esa
       * persona es una sola —«¿me han cobrado?»—, así que eso es lo primero
       * que hay que contestar, antes de invitarla a intentarlo otra vez.
       *
       * Se quita de la dirección al leerlo: si no, recargar o compartir el
       * enlace repetiría el susto sin motivo. */}
      {params.get('pago') === 'fallo' && (
        <div role="alert" className="mb-6 rounded-2xl border border-warning/50 bg-warning/10 px-5 py-4">
          <p className="text-xs uppercase tracking-widest text-warning font-semibold">El pago no se completó</p>
          <p className="text-sm text-text-1 mt-1 leading-relaxed">
            <b>No se te cobró nada.</b> Puede haber sido la tarjeta, el banco o que se cerrara la
            ventana. Puedes intentarlo otra vez desde las boletas, aquí abajo.
          </p>
          <button onClick={() => { const p = new URLSearchParams(params); p.delete('pago'); setParams(p, { replace: true }); }}
            className="mt-2 text-xs text-text-2 hover:text-text-1 underline">
            Entendido
          </button>
        </div>
      )}

      {evento.cancelado && (
        <div role="alert" className="mb-6 rounded-2xl border border-danger/40 bg-danger/10 px-5 py-4">
          <p className="text-xs uppercase tracking-widest text-danger font-semibold">Evento cancelado</p>
          <p className="text-sm text-text-1 mt-1 leading-relaxed">
            {evento.titulo} no se va a realizar. Si ya tenías una boleta, sigue funcionando el enlace
            que te llegó por correo — para lo del reembolso, escribe a quien organiza.
          </p>
        </div>
      )}

      {/* La barra de salidas: sale entera del tema (qué botones, con qué
          texto e icono, en qué orden, fija o no, con qué fondo). Ver
          components/public/BarraSalidas.jsx. */}
      {!completa && <BarraSalidas tema={tema} evento={evento} slug={slug} conSesion={conSesion} standalone={isStandalone} desdeExplorador={desdeExplorador}
        pages={pages} pageIdx={pageIdx} logoUrl={logoUrl}
        onPagina={(n) => setParams(prev => { const x = new URLSearchParams(prev); x.set('p', String(n)); return x; })} />}

      {/* Quien ya tiene boleta: reconocerlo y darle sus dos salidas (ver la
          boleta, apuntarse a actividades) en vez de sólo el botón de
          registrarse otra vez. */}
      {!completa && <BoletaConocida slug={slug} tema={tema.aviso_entrada} />}

      {/* Contenedor único que envuelve TODO el contenido restante (imagen + bloques + footer):
          la píldora es sticky dentro de este contenedor, así que se mantiene visible mientras
          se hace scroll por toda la página, no solo mientras se ve la imagen de portada. */}
      <div className="relative">
        {/* La píldora va por debajo de la barra de salidas, que ahora también
            es fija: a `top-4` quedaría tapada por ella. El desplazamiento es
            la altura REAL de esa barra (medida con ResizeObserver arriba), no
            un número fijo — en móvil, con los enlaces envueltos a dos filas,
            72px deja de ser cierto y las dos barras se solapan. */}
        {completa ? null : hasCover ? (
          <div className="mb-8">
            {(() => {
              /* Tamaño de la portada según el bloque "Portada" (full-bleed o
                 contenida, con proporción configurable). */
              const portadaData = (activePage?.blocks || []).find(b => b.type === 'portada')?.data || {};
              const { contenido, ratio } = coverLayout(portadaData);
              return contenido ? (
                <div className="overflow-hidden border border-border rounded-3xl bg-surface-2" style={{ aspectRatio: ratio }}>
                  <ImagenPortada src={evento.cover_url} alt={evento.titulo} ratio={ratio} />
                </div>
              ) : (
                /* Full-bleed: se sale del ancho máximo y llega de borde a borde de la pantalla. */
                <div className="relative left-1/2 right-1/2 -mx-[50vw] w-screen overflow-hidden border-y sm:border border-border sm:rounded-3xl -mt-[52px] pt-[52px]">
                  {/* Con tope de alto SIN cambiar la proporción.

                      De borde a borde y en 21:9, en un PC de 1440px medía 617px
                      —la pantalla entera—. El primer arreglo le puso sólo
                      `maxHeight`, y eso estiraba el recuadro a lo ancho: la
                      imagen se recortaba arriba y abajo (se perdía «Feria
                      Internacional de Turismo»). Ahora, cuando llega al tope de
                      alto, también se limita el ancho a lo que esa proporción
                      permite, y queda centrada. */}
                  <div className="mx-auto bg-surface-2"
                    style={{ aspectRatio: ratio, maxHeight: '58vh', maxWidth: `calc(58vh * ${numeroDeProporcion(ratio)})` }}>
                    <ImagenPortada src={evento.cover_url} alt={evento.titulo} ratio={ratio} />
                  </div>
                </div>
              );
            })()}

            {redes.length > 0 && <div className="mt-3"><RedesCompactas redes={redes} /></div>}
          </div>
        ) : (
          <>
            {/* Fallback sin portada: logo grande centrado + pestañas como antes */}
            {(logoUrl || redes.length > 0) && (
              <div className="mb-8 space-y-3">
                {logoUrl && tema.logo.visible_en_encabezado && <BrandHeader organizador={identidad} size="lg" logoTema={tema.logo} />}
                <RedesCompactas redes={redes} />
              </div>
            )}
          </>
        )}

        {/* Lista de espera: el aviso de que este cupo es suyo va arriba del
            todo y antes de las boletas. Si el enlace ya caducó también se
            dice, porque la alternativa es que la persona lo descubra tras
            rellenar el formulario. */}
        {cupoToken && cupo !== null && (
          <AvisoCupo
            cupo={cupo}
            /* El tipo de boleta puede haber dejado de estar a la venta desde
               que salió el correo. Sin esto el botón «Tomar mi cupo» no hacía
               NADA al pulsarlo: ni abría el formulario ni decía por qué, que
               es la peor forma de negarse. */
            tipoDisponible={(evento.ticket_types || []).some(x => x.id === cupo?.ticket_type_id)}
            onTomar={() => {
              const t = (evento.ticket_types || []).find(x => x.id === cupo?.ticket_type_id);
              if (t) setReservaTipo(t);
            }} />
        )}

        {entradaToken && !invToken && (
          <AvisoEnlaceEntrada
            tipo={(evento.ticket_types || []).find(x => x.id === idEnlace(evento))}
            pageJson={evento.page_json}
            onRegistrarme={(t) => setReservaTipo(t)} />
        )}

        {invToken && (
          <AvisoInvitacion
            invitacion={evento.invitacion}
            tipos={(evento.ticket_types || []).filter(x => idsInvitados(evento).includes(x.id))}
            pageJson={evento.page_json}
            onRegistrarme={(t) => setReservaTipo(t)} />
        )}

        {/* Contenido de la página: HTML propio, lienzo libre o bloques */}
        {activePage?.modo === 'html' && activePage?.tiene_html ? (
          /* La página hecha con IA, aislada. Pide; aquí se decide: registrarse
             abre el formulario de GESTEK, y los destinos son una lista cerrada. */
          <div key={activePage?.id}>
            <div className={completa ? '' : '-mx-4 sm:mx-0 rounded-none sm:rounded-3xl overflow-hidden'}>
              <PaginaHtmlPropia slug={slug} paginaId={activePage.id}
                altoVentana={completa}
                contexto={contextoPagina}
                onAccion={resolverAccionPagina}
                onDatos={setDatosPagina}
                onFinal={setAlFinal}
                avisoRegistrado={avisoRegistrado} />
            </div>
            {/* Fuera del iframe, donde la página no lo puede tapar: lo de
                arriba lo escribió el organizador (o su IA), no GESTEK. */}
            {!(completa && alFinal !== null) && (
              <p data-aviso-organizador className="mt-1.5 px-4 sm:px-1 text-[11px] text-text-3 text-right">
                Contenido creado por el organizador
              </p>
            )}
            {/* Si la página pide registrarse sin decir en qué boleta y hay
                varias, se baja aquí a elegirla. */}
            {!completa && ((datosPagina?.boletas?.length ?? (evento.ticket_types || []).filter(t => t.activo).length) > 1) && (
              <div id="boletas-de-la-pagina" className="px-4 sm:px-0 mt-6 scroll-mt-24">
                <BloqueBoletasCanvas evento={evento} onReservar={setReservaTipo} onWaitlist={setWaitlistTipo} />
              </div>
            )}
          </div>
        ) : activePage?.modo === 'lienzo' && activePage?.canvas?.elementos?.length > 0 ? (
          <div key={activePage?.id} className={animacionDe(tema, 0).clase || undefined} style={animacionDe(tema, 0).estilo}>
            <CanvasPublico
              canvas={activePage.canvas}
              evento={evento}
              boletasRender={
                <div id="boletas-de-la-pagina" className="scroll-mt-24"><BloqueBoletasCanvas evento={evento} onReservar={setReservaTipo} onWaitlist={setWaitlistTipo} /></div>
              }
            />
          </div>
        ) : (
        <div className={ESPACIADO[tema.disposicion.espaciado] || ESPACIADO.normal} key={activePage?.id}>
          {ordenarBloques(blocksVisibles(activePage, hasCover), tema.disposicion).map((block, idx) => {
            /* La animación de entrada sale del tema; un bloque con `_anim`
               propio (editor visual) la conserva. */
            const animTema = animacionDe(tema, idx);
            if (block.type === 'lienzo') {
              return (
                <CajaAnimada key={block.id} revelar={animTema.revelar} className={`${animTema.clase} -mx-4 sm:mx-0`} style={animTema.estilo}>
                  <BloqueSeguro nombre="lienzo">
                    <CanvasPublico
                      canvas={block.data?.canvas}
                      evento={evento}
                      boletasRender={<BloqueBoletasCanvas evento={evento} onReservar={setReservaTipo} onWaitlist={setWaitlistTipo} />}
                    />
                  </BloqueSeguro>
                </CajaAnimada>
              );
            }
            /* Sólo tipos propios de BLOCKS con Preview: un `constructor` o
               `toString` guardado se omite en vez de tumbar la página. */
            const B = bloqueDe(block.type);
            if (!B) return null;
            const Preview = B.Preview;
            const propia = CLASE_ANIM_PROPIA[block.data?._anim];
            const animCls = propia || animTema.clase;
            const animStyle = propia ? { animationDuration: `${block.data?._animDur || 0.8}s`, animationDelay: `${block.data?._animDelay || 0}s` } : animTema.estilo;
            const ancho = block.data?._ancho === 'full' ? '' : block.data?._ancho === 'angosto' ? 'max-w-xl mx-auto' : (ANCHO_BLOQUE[tema.disposicion.ancho] ?? 'max-w-4xl mx-auto');
            return (
              <CajaAnimada key={block.id} revelar={!propia && animTema.revelar} id={block.type === 'tickets' ? 'boletas-de-la-pagina' : undefined}
                className={`gk-bloque ${block.type === 'tickets' ? 'scroll-mt-24' : ''} ${animCls} ${ancho}`} style={animStyle}>
                <BloqueSeguro nombre={block.type}>
                  <Preview data={block.data || {}} evento={evento} onReservar={setReservaTipo} onWaitlist={setWaitlistTipo} />
                </BloqueSeguro>
              </CajaAnimada>
            );
          })}
        </div>
        )}

        {/* Hub conectado del evento: muestra Mapa 3D/2D, Torneos, Plazoleta POS, Programa y Rueda directo en la página */}
        {!completa && !kiosco && <ModulosDelEventoHub evento={evento} slug={slug} />}

        {/* Volver a explorar (oculto en modo standalone).
            El enlace va `inline-block` con aire: siendo `inline`, su caja medía
            sólo la altura del texto —15 px— y quedaba por debajo de cualquier
            recomendación de zona de toque. */}
        {/* El pie PROPIO del evento: se puede apagar o rediseñar desde el tema.
            «Volver a explorar» sólo sale si se llegó desde el explorador. */}
        {tema.pie.visible && !completa && (
          <div data-tema-pie className={`mt-12 ${ALINEA_TEXTO[tema.pie.alineacion] || 'text-center'}`}>
            {!isStandalone && desdeExplorador && tema.pie.mostrar_volver && (
              <Link to={conSesion ? '/app/explorar' : '/explorar'}
                className="inline-block py-2.5 sm:py-0 text-xs text-text-3 hover:text-text-1 transition-colors">
                {tema.pie.texto_volver}
              </Link>
            )}
            {tema.pie.texto && <p className="text-xs text-text-2 mt-4">{tema.pie.texto}</p>}
          </div>
        )}
        {/* La marca de agua de GESTEK: INVARIANTE. Va fuera de `tema.pie` a
            propósito —ni el tema, ni la marca blanca, ni `?standalone` la
            apagan— y sólo su diseño sale del tema (`marca_agua`). */}
        {completa && alFinal !== null ? (
          /* A pantalla completa la marca FLOTA abajo y sólo cuando la página
             llegó a su final: antes iba debajo del marco y, como el scroll lo
             lleva la página, al bajar del todo la ventana se corría hasta ella
             y ya no volvía al subir. Así la ventana no se mueve nunca. */
          <div data-marca-flotante={alFinal ? 'visible' : 'oculta'} aria-hidden={!alFinal}
            className={`fixed inset-x-0 bottom-0 z-40 px-4 pt-10 pb-3 bg-gradient-to-t from-black/70 via-black/35 to-transparent transition-all duration-300 ${alFinal ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-full pointer-events-none'}`}>
            <p data-aviso-organizador className="text-[11px] text-white/75 text-right">Contenido creado por el organizador</p>
            <MarcaAgua tema={tema} textoPropio={organizador?.branding?.footer || ''} />
          </div>
        ) : (
          <MarcaAgua tema={tema} textoPropio={organizador?.branding?.footer || ''} />
        )}
      </div>

      {/* Barra de compra fija, solo móvil: la acción principal queda al alcance
          del pulgar sin buscar las boletas. Fuera en kiosco (su cuenta atrás
          ya va fija abajo), cancelado, sin boletas activas o con un modal abierto. */}
      {barraCompra && (
        <>
          <div className="sm:hidden h-24" aria-hidden="true" />
          <div className={`sm:hidden fixed inset-x-0 bottom-0 z-30 border-t border-border bg-bg/95 backdrop-blur-md px-4 pt-3 flex items-center gap-3 transition-all duration-200 ${boletasEnVista ? 'translate-y-full opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'}`}
               style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 0.75rem)' }}>
            <div className="min-w-0 flex-1">
              <p className="text-[10.5px] uppercase tracking-widest text-text-3 font-semibold">{barraCompra.desde > 0 ? 'Entradas desde' : 'Entrada'}</p>
              <p className="text-lg font-bold text-[#FFDB65] tabular-nums truncate">
                {barraCompra.desde > 0 ? `$${barraCompra.desde.toLocaleString('es-CO', { maximumFractionDigits: 0 })} COP` : 'Gratis'}
              </p>
            </div>
            <button type="button" onClick={irAComprar}
              className="bg-[#FFDB65] text-[#141417] hover:opacity-90 transition-opacity px-6 py-2.5 rounded-full text-sm font-bold flex-shrink-0">
              {barraCompra.etiqueta}
            </button>
          </div>
        </>
      )}

      {/* Modales */}
      {reservaTipo && (
        <ReservaModal
          key={`reserva-${vuelta}`}
          kiosco={kiosco}
          tipo={reservaTipo}
          slug={slug}
          sitioInicial={sitioInicial && reservaTipo ? sitioInicial : null}
          currency={evento.currency}
          evento={evento}
          /* Sólo si la oferta es para ESTA boleta: el token guarda un cupo
             concreto, no una entrada libre a cualquier tipo del evento. */
          cupoToken={cupo && cupo.ticket_type_id === reservaTipo.id ? cupoToken : ''}
          invitacion={idsInvitados(evento).includes(reservaTipo.id)
            ? { token: invToken, email: evento.invitacion.email } : null}
          onClose={() => setReservaTipo(null)}
          onSuccess={(t) => {
            setReservaTipo(null);
            setReservaOk(t);
            /* Para que al volver a esta página se le reconozca (§4.2). */
            if (t?.codigo) guardarBoleta(slug, t.codigo);
          }}
        />
      )}
      {reservaOk && (
        <ConfirmacionModal ticket={reservaOk} evento={evento} slug={slug} checkout={evento.page_json?.checkout || {}}
          onClose={() => {
            /* La página hecha por IA se entera de que hubo registro (sólo el
               id de la boleta, nada personal) y refresca sus datos una vez. */
            const boleta = reservaOk?.ticket_type_id || reservaOk?.tipo?.id || null;
            setReservaOk(null);
            if (activePage?.modo === 'html') setAvisoRegistrado({ boleta, n: Date.now() });
          }} />
      )}
      {waitlistTipo && (
        <WaitlistModal
          tipo={waitlistTipo}
          slug={slug}
          onClose={() => setWaitlistTipo(null)}
        />
      )}
    </section>
    </BrandingProvider>
    </TemaContext.Provider>
  );
}

/* ─────────── Modal lista de espera ─────────── */
function WaitlistModal({ tipo, slug, onClose }) {
  /* Mismo motivo que en la reserva: quien se apunta a la lista de espera ya
     entró, y sus datos están a mano. Volvió a nacer en blanco en el refactor
     del 7-sep; se restaura. */
  const { usuario } = useAuth();
  const [form, setForm] = useState(() => datosIniciales(usuario));
  const [working, setWorking] = useState(false);
  const [done, setDone] = useState(null);
  const [err, setErr] = useState('');
  const [captcha, setCaptcha] = useState(null);
  /* Mismo cerrojo que en la reserva: dos toques seguidos apuntaban dos veces
     a la misma persona y le daban dos puestos en la fila. */
  const enviando = useRef(false);

  const submit = async (e) => {
    e.preventDefault();
    if (turnstileActivo && !captcha) { setErr('Completá la verificación anti-bot.'); return; }
    if (enviando.current) return;
    enviando.current = true;
    setWorking(true); setErr('');
    try {
      const { waitlistApi } = await import('../../api/waitlist.js');
      const r = await waitlistApi.join(slug, {
        ticket_type_id: tipo.id,
        nombre: form.nombre, email: form.email,
        captcha_token: captcha,
      });
      setDone({ posicion: r.entry?.posicion });
    } catch (e) {
      setErr(e.response?.data?.error || e.message);
    } finally { enviando.current = false; setWorking(false); }
  };

  return (
    <ModalShell onClose={onClose}>
      {done ? (
        <div className="text-center py-3">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-warning/15 border border-warning/30 mb-5">
            <svg className="w-7 h-7 text-warning" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold font-display text-text-1 tracking-tight mb-2">¡Estás en la lista!</h2>
          <p className="text-sm text-text-2 mb-5 leading-relaxed max-w-sm mx-auto">
            Sos el <strong className="text-text-1">#{done.posicion}</strong> en la lista de espera de <strong className="text-text-1">{tipo.nombre}</strong>. Si se libera un cupo, el organizador te contactará por email.
          </p>
          <button onClick={onClose} className="btn-marca px-5 py-2.5 rounded-full text-sm font-semibold transition-all">
            Entendido
          </button>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-5">
          <div>
            <p className="text-xs uppercase tracking-widest text-text-3 font-semibold mb-2">Lista de espera</p>
            <h2 className="text-2xl font-bold font-display text-text-1 tracking-tight">{tipo.nombre}</h2>
            <p className="text-sm text-text-2 mt-2 leading-relaxed">
              Este tipo de boleta está agotado. Anotate y te avisamos si se libera un cupo.
            </p>
          </div>
          {err && <div className="px-4 py-3 rounded-2xl bg-danger/10 border border-danger/20 text-danger-light text-sm">{err}</div>}
          <div className="field">
            <label className="label">Nombre completo *</label>
            <input required autoComplete="name" value={form.nombre} onChange={e => setForm(f => ({...f, nombre: e.target.value}))}
              className="input-form" placeholder="Tu nombre" autoFocus />
          </div>
          <div className="field">
            <label className="label">Email *</label>
            <input required type="email" value={form.email} onChange={e => setForm(f => ({...f, email: e.target.value}))}
              className="input-form" placeholder="tu@email.com" />
          </div>
          <div className="field">
            <label className="label">Teléfono <span className="lowercase tracking-normal font-normal text-text-3">(opcional)</span></label>
            <input value={form.telefono} onChange={e => setForm(f => ({...f, telefono: e.target.value}))}
              className="input-form" placeholder="300 000 0000" />
          </div>
          <Turnstile onToken={setCaptcha} />
          <div className="flex items-center justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-full text-sm text-text-2 hover:text-text-1">Cancelar</button>
            <button type="submit" disabled={working}
              className="px-5 py-2.5 rounded-full bg-warning/90 text-bg hover:bg-warning text-sm font-semibold disabled:opacity-60 transition-all">
              {working ? 'Anotando...' : 'Anotarme en la lista'}
            </button>
          </div>
        </form>
      )}
    </ModalShell>
  );
}


/* ─────────── Modales de reserva ─────────── */
/* Aviso del cupo que llegó por correo. Dos caras: la buena, con el plazo a la
   vista, y la de "llegaste tarde", que hay que decir igual — enterarse al
   pulsar Reservar, después de escribirlo todo, es peor. */
/* Por qué no vale un enlace de cupo, dicho para cada caso.
 *
 * Antes los tres compartían una frase: «o se usó, o se pasó el plazo… sigues
 * en la fila». A quien YA COMPRÓ con ese enlace eso le dice que espere un
 * correo que no va a llegar —ya tiene su boleta—, y encima puede hacerle
 * comprar otra vez. Una frase que vale para todos no vale para ninguno. */
const CUPO_NO_VALE = {
  ya_usado: {
    titulo: 'Ese cupo ya lo tomaste',
    texto: 'Tu boleta está emitida. Búscala en el correo que te llegó al reservarla; si no aparece, mira también en spam.',
  },
  vencido: {
    titulo: 'Se pasó el plazo de tu cupo',
    texto: 'El sitio que te guardamos volvió a la lista. Sigues en la fila: si se libera otro, te avisamos.',
  },
  paso_al_siguiente: {
    titulo: 'Ese cupo ya le tocó a otra persona',
    texto: 'Sigues en la fila: si se libera otro, te volvemos a avisar.',
  },
  desconocido: {
    titulo: 'Ese enlace de cupo ya no vale',
    texto: 'O se usó, o se pasó el plazo y le tocó al siguiente de la lista.',
  },
};

/* «21 / 9» → 2.333… */
function numeroDeProporcion(ratio) {
  const [a, b] = String(ratio).split('/').map(n => Number(n.trim()));
  return a > 0 && b > 0 ? a / b : 21 / 9;
}

/* La imagen de portada: llena el recuadro (`cover`) salvo cuando su
   proporción se aparta más de un 5 % de la del recuadro. Una portada que es
   un logo en franja —la de FITTCA mide 2,62:1 en un recuadro 21:9 (2,33)—
   perdía con `cover` las letras de los lados; ahí se enseña entera
   (`contain`) sobre el fondo del recuadro. Una foto con la proporción del
   recuadro sigue llenándolo. */
function ImagenPortada({ src, alt, ratio }) {
  const [ajuste, setAjuste] = useState('cover');
  return (
    <img src={src} alt={alt} className="w-full h-full" style={{ objectFit: ajuste }}
      onLoad={(e) => {
        const { naturalWidth: w, naturalHeight: h } = e.currentTarget;
        if (!w || !h) return;
        const dif = (w / h) / numeroDeProporcion(ratio);
        setAjuste(dif > 1.05 || dif < 0.95 ? 'contain' : 'cover');
      }} />
  );
}

/* El aviso de arriba para quien llega con su enlace personal. Si el enlace no
   vale —se quitó su correo, o está mal copiado— se dice aquí, antes de que
   busque una entrada que no le va a aparecer. */
/* El aviso del enlace de una entrada (`?entrada=`). Como el de la
   invitación, pero sin correo: el enlace es de quien lo tenga. */
function AvisoEnlaceEntrada({ tipo, pageJson, onRegistrarme }) {
  if (!tipo) {
    return (
      <div role="status" className="mx-auto max-w-3xl my-4 rounded-2xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
        Este enlace de inscripción no es válido o la entrada ya no está disponible. Si crees que es un error, escríbele a la organización.
      </div>
    );
  }
  const paleta = paletaEscarapela(pageJson, tipo.nombre);
  return (
    <div role="status"
      className="mx-auto max-w-3xl my-4 rounded-2xl border border-border bg-surface px-4 py-3 sm:px-5 sm:py-4 text-sm flex flex-wrap items-center gap-3"
      style={paleta ? {
        ...varsDeMarca(paleta),
        background: `linear-gradient(135deg, ${paleta.papel} 0%, ${paleta.papel} 70%, ${paleta.banda} 100%)`,
        color: paleta.texto, borderColor: 'transparent',
      } : undefined}>
      <div className="flex-1 min-w-[12rem]">
        <p className="font-semibold text-base">Inscripción a «{tipo.nombre}»</p>
        <p className={`text-xs ${paleta ? '' : 'text-text-3'}`} style={paleta ? { opacity: 0.8 } : undefined}>
          Llegaste con un enlace directo a esta entrada.
        </p>
      </div>
      <button type="button"
        className="btn-marca px-5 py-2.5 rounded-full text-sm font-semibold w-full sm:w-auto"
        onClick={() => onRegistrarme(tipo)}>
        Registrarme
      </button>
    </div>
  );
}

function AvisoInvitacion({ invitacion, tipos, pageJson, onRegistrarme }) {
  if (!invitacion || !tipos.length) {
    return (
      <div role="status" className="mx-auto max-w-3xl my-4 rounded-2xl border border-warning/40 bg-warning/10 px-4 py-3 text-sm">
        Este enlace de invitación no es válido o ya no está vigente. Si crees que es un error, escríbele a la organización.
      </div>
    );
  }
  /* Con los colores de la escarapela: es SU invitación, y tiene que parecerse
     a la escarapela que va a llevar puesta. El recuadro toma la primera
     entrada; cada botón, la suya. */
  const paleta = paletaEscarapela(pageJson, tipos[0].nombre);
  const varias = tipos.length > 1;
  return (
    <div role="status"
      className="mx-auto max-w-3xl my-4 rounded-2xl border border-border bg-surface px-4 py-3 sm:px-5 sm:py-4 text-sm space-y-3"
      style={paleta ? {
        ...varsDeMarca(paleta),
        background: `linear-gradient(135deg, ${paleta.papel} 0%, ${paleta.papel} 70%, ${paleta.banda} 100%)`,
        color: paleta.texto, borderColor: 'transparent',
      } : undefined}>
      <div>
        <p className="font-semibold text-base">
          {varias
            ? `Tienes ${tipos.length} invitaciones personales en este evento`
            : `Tienes una invitación personal a «${tipos[0].nombre}»`}
        </p>
        <p className={`text-xs ${paleta ? '' : 'text-text-3'}`} style={paleta ? { opacity: 0.8 } : undefined}>
          Para {invitacion.email}. Es personal: no la compartas.
        </p>
      </div>
      <ul className="space-y-2">
        {tipos.map(t => (
          <li key={t.id} className="flex flex-wrap items-center gap-2 sm:gap-3"
            style={varsDeMarca(paletaEscarapela(pageJson, t.nombre))}>
            {varias && <span className="flex-1 min-w-[10rem] font-semibold">{t.nombre}</span>}
            <button type="button"
              className={`btn-marca px-5 py-2.5 rounded-full text-sm font-semibold w-full sm:w-auto ${varias ? '' : 'sm:ml-auto'}`}
              onClick={() => onRegistrarme(t)}>
              Registrarme
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function AvisoCupo({ cupo, onTomar, tipoDisponible = true }) {
  if (!cupo?.valida) {
    const { titulo, texto } = CUPO_NO_VALE[cupo?.motivo] || CUPO_NO_VALE.desconocido;
    return (
      <div className="mb-8 rounded-2xl border border-warning/30 bg-warning/5 px-5 py-4">
        <p className="text-sm font-semibold text-text-1">{titulo}</p>
        <p className="text-sm text-text-2 mt-1">{texto}</p>
      </div>
    );
  }

  const expira = cupo.expira ? new Date(cupo.expira) : null;
  const cuando = expira && !Number.isNaN(expira.getTime())
    ? expira.toLocaleString('es-CO', { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' })
    : null;

  return (
    <div className="mb-8 rounded-2xl border border-success/40 bg-success/5 px-5 py-4 flex items-start justify-between gap-4 flex-wrap">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-text-1">
          Se liberó un cupo y es tuyo{cupo.ticket_type_nombre ? ` · ${cupo.ticket_type_nombre}` : ''}
        </p>
        <p className="text-sm text-text-2 mt-1">
          {cuando
            ? <>Te lo guardamos hasta el <strong className="text-text-1">{cuando}</strong>. Pasado ese momento le toca al siguiente de la lista.</>
            : 'Te lo guardamos un rato. Después le toca al siguiente de la lista.'}
        </p>
      </div>
      {tipoDisponible
        ? <button onClick={onTomar} className="btn-gradient flex-shrink-0">Tomar mi cupo</button>
        : <p className="text-sm text-text-2 flex-shrink-0">
            Esa boleta ya no está a la venta. Escribe a quien organiza el evento
            con este correo a mano.
          </p>}
    </div>
  );
}

export function ReservaModal({ tipo, slug, currency, evento, cupoToken = '', invitacion = null, origen = '', onClose, onSuccess, embebido = false, kiosco = false, sitioInicial = null }) {
  /* El diseño del formulario: `tema.compra` con encima el `formulario` del
     diseño de ESTA boleta (`boletas.disenos[]`), si lo tiene. */
  const temaPagina = useTema();
  const compraTema = useMemo(() => formularioDeBoleta(temaPagina, tipo?.id), [temaPagina, tipo?.id]);
  const cabeceraTema = useMemo(() => cabeceraFormulario(compraTema), [compraTema]);
  const camposTema = useMemo(() => camposFormulario(compraTema), [compraTema]);
  /* Los colores de la escarapela de ESTA entrada, si el evento la diseñó
     (ver lib/paletaEscarapela.js). `null` → el formulario de siempre. */
  const paleta = useMemo(() => paletaEscarapela(evento?.page_json, tipo?.nombre), [evento?.page_json, tipo?.nombre]);
  /* Cabecera con franja de color (la del tema o la de la escarapela) y si su
     texto lleva color propio en vez de los grises del tema de GESTEK. */
  const franja = cabeceraTema ? cabeceraTema.franja : Boolean(paleta);
  const conColor = cabeceraTema ? Boolean(cabeceraTema.style) : Boolean(paleta);
  /* Lo que ya había escrito, si volvió a abrir esta misma boleta sin haber
     terminado. `useState(() => …)` para que `leerProgreso` (localStorage +
     JSON.parse) se ejecute una sola vez, en el primer render, y no en cada
     uno. Ver `lib/registroEnCurso.js`. */
  const { usuario } = useAuth();
  /* El sitio elegido, si este evento vende por plano. NO va en el borrador de
     `registroEnCurso`: una retención dura diez minutos, así que restaurar «tu
     silla es la C-14» media hora después sería mentirle a alguien sobre algo
     que ya no tiene. Lo escrito se recupera; la silla se vuelve a elegir. */
  const [sitio, setSitio] = useState(sitioInicial);
  /* En kiosco no se lee lo guardado: el progreso es de OTRA persona, la que
     usó la pantalla antes. Es el detalle que convierte «vuelve al inicio» en
     algo que de verdad protege — sin esto, el formulario se reabre con el
     nombre y el correo del anterior ya puestos. */
  const [progresoInicial] = useState(() => (kiosco ? null : leerProgreso(slug, tipo.id)));
  /* El borrador guardado manda —es lo que esta persona escribió—; si no hay,
     se arranca con quien entró. El refactor del 7-sep trajo el borrador (bien)
     y de paso quitó el prellenado (mal): las dos cosas caben, y sin ellas un
     usuario con cuenta vuelve a teclear su nombre y su correo. */
  /* Con invitación, el correo es el de la invitación y no se cambia: el
     servidor rechaza cualquier otro. Ni lo guardado a medias ni la cuenta con
     la que se entró lo pisan. */
  const [form, setForm] = useState(() => {
    const base = progresoInicial?.form || datosIniciales(usuario);
    return invitacion ? { ...base, email: invitacion.email } : base;
  });
  const [respuestas, setRespuestas] = useState(() => progresoInicial?.respuestas || {});
  /* Lo que trajo el padrón, para poder decir qué queda por rellenar. */
  const [prellenado, setPrellenado] = useState(null);
  const [working, setWorking] = useState(false);
  /* Ver el cerrojo en `submit`: `working` pinta, esto impide. */
  const enviando = useRef(false);

  /* Que el navegador pregunte antes de perder el formulario a medias.
   *
   * Es el sitio donde más duele de toda la aplicación: quien escribe aquí no
   * es del equipo, no va a volver a teclear veintiuna preguntas — se va. Y no
   * había un solo `beforeunload` en el proyecto, así que rozar «atrás» o
   * recargar borraba todo sin decir nada.
   *
   * Lo prellenado no cuenta, y aquí eso no es un detalle: `datosIniciales`
   * rellena nombre y correo con los de la cuenta de quien entró, y el padrón
   * rellena respuestas por cédula. Comparando contra «vacío», el aviso saltaría
   * al salir sin haber tecleado NADA — y un aviso que sale cuando no hay nada
   * que perder se aprende a despachar sin leerlo. Se compara contra lo que
   * había al abrir.
   *
   * Mientras se envía tampoco, para que no salte justo al redirigir a la
   * pasarela de pago — que es una salida de la página, pero la buena. */
  const partida = useRef(null);
  if (partida.current === null) partida.current = JSON.stringify([form, respuestas]);
  const escritoPorLaPersona = !working
    && JSON.stringify([form, respuestas]) !== partida.current;
  useAvisoAlSalir(escritoPorLaPersona);
  const [err, setErr] = useState('');
  const [captcha, setCaptcha] = useState(null);
  const [acepta, setAcepta] = useState(false);
  const [confirmaEdad, setConfirmaEdad] = useState(false);
  const hasEarly = tipo.early_bird_precio != null && tipo.early_bird_hasta && new Date(tipo.early_bird_hasta) > new Date();
  const precioLista = hasEarly ? Number(tipo.early_bird_precio) : Number(tipo.precio);

  /* Código de descuento.
     El panel deja crear promociones desde hace tiempo y aquí no había dónde
     escribirlas: el organizador anunciaba un código y la página cobraba el
     precio entero. Lo que se manda al servidor es el CÓDIGO; el importe lo
     calcula él y lo vuelve a calcular al cobrar. Esto de aquí sólo pinta. */
  const [promoCodigo, setPromoCodigo] = useState(() => progresoInicial?.promoCodigo || '');
  const [promo, setPromo] = useState(null);
  const [promoErr, setPromoErr] = useState('');
  const [promoBusy, setPromoBusy] = useState(false);

  const precio = promo ? promo.precio : precioLista;
  /* Gratis de salida o gratis por un código del 100 %: en los dos casos no hay
     nada que cobrar y la boleta se reserva sin pasar por la pasarela —que
     rechaza cobros de cero—. */
  const isFree = precio === 0;
  const tienePagoSimple = Boolean(evento?.pago_llave || evento?.pago_qr_url);
  const pagoWompi = Boolean(evento?.pago_wompi);
  const pagoMp = Boolean(evento?.pago_mp);
  const gatewayRef = useRef(pagoWompi ? 'wompi' : 'mp');
  /* Campos aplicables a ESTE tipo de boleta: los globales + los propios del
     tipo, y de esos, los que las respuestas de ahora dejan ver.

     Va aquí y no al pintar cada campo porque de esta lista salen también los
     módulos, el paginado y la validación: si el filtro estuviera más abajo, un
     paso podría quedarse sin ninguna pregunta visible y aun así aparecer como
     un paso vacío que hay que pasar. */
  const camposDelTipo = (evento?.campos_formulario || []).filter(c => !c.ticket_type_id || c.ticket_type_id === tipo.id);
  const camposForm = camposVisibles(camposDelTipo, respuestas);
  const checkout = evento?.page_json?.checkout || {};
  /* Nombre y correo siguen siendo obligatorios por defecto (`undefined` cuenta
     como «sí exigido») — así ningún evento existente cambia de comportamiento
     sin que el organizador lo apague a propósito, igual que ya pasa con
     `requiere_telefono` pero en la dirección contraria. */
  const requiereNombre = checkout.requiere_nombre !== false;
  const requiereEmail  = checkout.requiere_email  !== false;

  /* Módulos. El reparto lo decide la columna «Grupo» de la plantilla, no este
     archivo: ver lib/modulosFormulario.js para por qué por grupo y no cada N.

     El paso 0 son siempre los datos de la persona. Nombre y correo no son
     preguntas del organizador: son lo que necesita la plataforma para emitir
     la boleta y mandarla, así que van primero y aparte. */
  const modulos = dividirEnModulos(camposForm);
  const paginado = convienePaginar(modulos, camposForm.length);
  const pasos = paginado ? ['Tus datos', ...modulos.map(m => m.titulo)] : [];
  /* Si el paso guardado ya no cabe —el organizador quitó preguntas y ahora
     hay menos pasos que antes— se cae al último válido y no a uno que ya no
     existe. */
  const [paso, setPaso] = useState(() => {
    const guardadoPaso = progresoInicial?.paso;
    if (!paginado || typeof guardadoPaso !== 'number') return 0;
    return Math.min(Math.max(guardadoPaso, 0), pasos.length - 1);
  });
  /* Hacia dónde se fue el último cambio, para que el bloque de campos entre
     por el lado que corresponde: desde la derecha al avanzar, desde la
     izquierda al volver. Sin esto los campos se sustituyen de golpe y en
     catorce pasos seguidos no hay forma de saber si uno avanzó o retrocedió. */
  const [haciaAdelante, setHaciaAdelante] = useState(true);
  const irAPaso = (n) => {
    setHaciaAdelante(prev => (typeof n === 'number' ? n >= paso : prev));
    setPaso(n);
  };
  const enUltimo = !paginado || paso >= pasos.length - 1;
  /* Los del paso que se está mirando; en el 0 no hay ninguno del organizador. */
  const camposDelPaso = paginado ? (modulos[paso - 1]?.campos || []) : camposForm;

  /* La entrada va en CADA campo y no en un envoltorio: son hijos directos de
     la rejilla y meter un div en medio rompería las dos columnas. Doce píxeles
     y 180 ms — lo justo para leer la dirección del cambio sin que catorce
     pasos seguidos se sientan lentos.

     Las dos clases van escritas ENTERAS y no armadas con plantilla: Tailwind
     las genera leyendo el código, y una clase construida en tiempo de
     ejecución no la ve nadie — el estilo no existiría.

     SIN `_both` a propósito: con `both` el `transform` del último fotograma se
     queda pegado en cada campo para siempre, y un `transform` —aunque sea la
     identidad y no mueva nada— crea un contexto de apilamiento. Eso encerraba
     la lista de `SelectorBuscable` (que es `absolute z-30`) dentro de su
     propio campo: su z-index no podía subir por encima del campo siguiente y
     la lista salía DEBAJO del `<select>` que venía después. Sin fill-mode el
     transform desaparece al acabar la animación (180 ms) y el apilamiento con
     él; el estado final —opacity 1, sin desplazamiento— es el natural del
     campo, así que no se nota ningún salto al terminar. */
  const claseEntrada = !paginado ? ''
    : haciaAdelante
      ? 'animate-[pasoAdelante_180ms_cubic-bezier(0.16,1,0.3,1)]'
      : 'animate-[pasoAtras_180ms_cubic-bezier(0.16,1,0.3,1)]';

  const setRespuesta = (id, value) => setRespuestas(r => ({ ...r, [id]: value }));

  /* Guarda el progreso a cada cambio, para encontrarlo donde se dejó si la
     persona cierra el formulario, se le va la conexión o recarga la página a
     mitad de camino. Se borra solo si vuelve a quedar en blanco (para no
     dejar un registro fantasma) y se borra también al terminar —una vez
     enviado, ya no es "en curso". Ver `submit`, más abajo. */
  useEffect(() => {
    /* En una pantalla compartida, guardar el progreso es peor que no guardarlo:
       sobrevive al reinicio y se lo encuentra el siguiente. Se borra además lo
       que hubiera de antes, por si la pantalla se abrió sin `?kiosco=1` alguna
       vez. */
    if (kiosco) { olvidarProgreso(slug, tipo.id); return; }
    const vacio = paso === 0 && !form.nombre && !form.email && !form.telefono
      && Object.keys(respuestas).length === 0 && !promoCodigo;
    if (vacio) { olvidarProgreso(slug, tipo.id); return; }
    guardarProgreso(slug, tipo.id, { form, respuestas, paso, promoCodigo });
  }, [kiosco, slug, tipo.id, form, respuestas, paso, promoCodigo]);

  /* Términos PROPIOS del evento (0059). Si el organizador los publicó, la
     casilla es obligatoria y la aceptación queda registrada con la boleta. */
  const legal = useLegalEvento(slug);

  /* Los errores se guardan POR CAMPO y se pintan en el campo. El cuadro de
     arriba sigue para lo que no pertenece a ninguno (captcha, términos). */
  const [errCampos, setErrCampos] = useState({});
  const [errForm, setErrForm] = useState({});

  /* Avanzar valida SÓLO el módulo que se está mirando. Dejarlo todo para el
     final significa pulsar «Confirmar» y que te manden tres pantallas atrás,
     que es la forma más rápida de perder a alguien que ya escribió veinte
     respuestas. Devuelve cuántos fallos encontró. */
  const validarPasoActual = () => {
    if (paso === 0) {
      const mal = {
        email: verificar('email', form.email),
        telefono: verificar('telefono', form.telefono),
      };
      setErrForm(mal);
      /* El `required` del HTML no sirve con módulos: al cambiar de paso el
         campo sale del DOM y el navegador deja de mirarlo. */
      if (requiereNombre && !form.nombre.trim()) { setErr('Necesitamos tu nombre.'); return 1; }
      if (requiereEmail && !form.email.trim()) { setErr('Necesitamos tu correo.'); return 1; }
      if (checkout.requiere_telefono && !form.telefono.trim()) { setErr('El teléfono es obligatorio.'); return 1; }
      const cuantos = Object.values(mal).filter(Boolean).length;
      setErr(cuantos ? 'Revisa el dato marcado abajo.' : '');
      return cuantos;
    }
    const fallos = fallosDe(camposDelPaso, respuestas, tipo.id);
    setErrCampos(prev => ({ ...prev, ...fallos }));
    const cuantos = Object.keys(fallos).length;
    setErr(cuantos === 0 ? ''
      : cuantos === 1 ? 'Revisa el dato marcado abajo.'
      : `Faltan ${cuantos} datos de este bloque.`);
    return cuantos;
  };

  /* Llevar a lo que falta, no sólo decirlo.
   *
   * El aviso dice «Revisa el dato marcado abajo» y hasta ahora no llevaba a
   * ningún sitio. Con el teclado abierto —que se come media pantalla— eso deja
   * un final ciego: se pulsa «Continuar», la pantalla no se mueve, el aviso
   * queda fuera por arriba y lo que parece es que el botón no funciona.
   * Medido a 375×420, que es un móvil con el teclado abierto: el aviso a
   * −138 px y la página sin moverse.
   *
   * Se lleva al CAMPO y no al aviso: el aviso dice que hay un problema, el
   * campo es donde se arregla. Y se le da el foco, que en un móvil abre el
   * teclado justo donde toca escribir.
   *
   * Va en un EFECTO y no en un `requestAnimationFrame` justo después de
   * validar. Probado: con `rAF` el marcado todavía no está en el DOM —React
   * agrupa y pinta después— así que no se encontraba nada y el foco se quedaba
   * donde estaba. El efecto corre cuando el marcado ya existe, que es la única
   * forma de estar seguro. */
  const [buscarFallo, setBuscarFallo] = useState(0);
  const irAloQueFalta = () => setBuscarFallo(n => n + 1);

  useEffect(() => {
    if (!buscarFallo) return;
    const malo = document.querySelector('[aria-invalid="true"]');
    if (!malo) return;
    malo.scrollIntoView({ block: 'center', behavior: 'smooth' });
    /* `preventScroll` para que el foco no deshaga el desplazamiento suave con
       un salto seco. */
    try { malo.focus({ preventScroll: true }); } catch { malo.focus(); }
  }, [buscarFallo]);

  const avanzar = () => {
    if (validarPasoActual() > 0) { irAloQueFalta(); return; }
    irAPaso(Math.min(paso + 1, pasos.length - 1));
  };

  /* Comprobar el código antes de pagar. Contesta el servidor —con la MISMA
     función con la que va a cobrar un minuto después—, así que lo que se
     enseña aquí y lo que se cobra no pueden discrepar. Si el código no vale,
     dice por qué: «no existe», «ya venció» y «es para otra boleta» son
     problemas distintos y con arreglos distintos. */
  const aplicarPromo = async () => {
    const codigo = promoCodigo.trim().toUpperCase();
    if (!codigo) return;
    setPromoBusy(true); setPromoErr('');
    try {
      const r = await promocionesApi.validar(slug, { codigo, ticket_id: tipo.id, cantidad: 1 });
      if (!r.valida) { setPromo(null); setPromoErr(r.motivo || 'Ese código no vale para esta boleta.'); return; }

      /* El precio tiene que venir del servidor, y tiene que ser un número.
       *
       * Esto no es paranoia: es la ventana entre desplegar esta pantalla y
       * desplegar la API. La versión anterior de `/promocion/validar` contesta
       * `{ valida: true, tipo, valor, min_cantidad }` y **no manda `precio`**.
       * Sin esta guarda, `promo.precio` sería `undefined`, y la cabecera hace
       * `precio.toLocaleString(...)` — o sea que el modal de compra reventaría
       * entero en vez de cobrar mal, que es lo único peor que cobrar mal.
       *
       * Calcularlo aquí con `tipo` y `valor` sería peor todavía: enseñaría un
       * descuento que la API vieja no va a aplicar al cobrar. Mejor decir que
       * ahora no se puede. */
      const precioServidor = Number(r.precio);
      if (!Number.isFinite(precioServidor)) {
        setPromo(null);
        setPromoErr('Los códigos no se pueden aplicar ahora mismo. Vuelve a intentarlo en un rato.');
        return;
      }
      setPromo({
        ...r,
        codigo,
        precio: precioServidor,
        precio_lista: Number.isFinite(Number(r.precio_lista)) ? Number(r.precio_lista) : precioLista,
        ahorro: Number(r.ahorro) || Math.max(0, precioLista - precioServidor),
      });
    } catch (e) {
      setPromoErr(e.response?.data?.error || 'No se pudo comprobar el código.');
    } finally { setPromoBusy(false); }
  };

  const submit = async (e) => {
    e.preventDefault();
    /* Con módulos, pulsar Enter dentro de un campo también llega aquí. Si
       todavía no es el último paso, esto es un «Continuar» y no un envío. */
    if (!enUltimo) { avanzar(); return; }
    if (turnstileActivo && !captcha) { setErr('Completá la verificación anti-bot.'); return; }
    if (requiereNombre && !form.nombre.trim()) { setErr('Necesitamos tu nombre.'); return; }
    if (requiereEmail && !form.email.trim()) { setErr('Necesitamos tu correo.'); return; }
    if (checkout.requiere_telefono && !form.telefono.trim()) { setErr('El teléfono es obligatorio.'); return; }
    if (checkout.edad_minima && !confirmaEdad) { setErr(`Debes confirmar que tienes al menos ${checkout.edad_minima} años.`); return; }
    if ((legal.exige || checkout.terminos_activo) && !acepta) { setErr('Debes aceptar los términos para continuar.'); return; }
    /* Misma regla que aplica el servidor (lib/formularioCampos.js). Antes aquí
       sólo se miraba el hueco: un correo mal escrito o una selección fuera de
       la lista pasaban el filtro y el rechazo llegaba del backend con las 22
       preguntas ya llenas. */
    /* Todos los fallos de golpe, no el primero: con 22 preguntas, corregir de
       una en una son 22 intentos. Se marcan en su campo y el cuadro de arriba
       sólo dice cuántos faltan. */
    const fallos = fallosDe(camposForm, respuestas, tipo.id);
    const malFormulario = {
      email: verificar('email', form.email),
      telefono: verificar('telefono', form.telefono),
    };
    setErrCampos(fallos);
    setErrForm(malFormulario);
    const cuantos = Object.keys(fallos).length + Object.values(malFormulario).filter(Boolean).length;
    if (cuantos > 0) {
      /* Con módulos, un fallo puede estar en una pantalla que ya no se ve.
         Marcarlo «abajo» sería mentira: hay que volver a donde está. La
         comprobación al avanzar hace esto raro, pero puede pasar si el
         organizador cambia el formulario a mitad del registro. */
      if (paginado) {
        const roto = Object.keys(fallos)[0];
        const iMod = roto ? modulos.findIndex(m => m.campos.some(c => String(c.id) === String(roto))) : -1;
        const destino = Object.values(malFormulario).some(Boolean) ? 0 : (iMod >= 0 ? iMod + 1 : 0);
        if (destino !== paso) {
          irAPaso(destino);
          setErr('Falta un dato en este bloque.');
          irAloQueFalta();
          return;
        }
      }
      setErr(cuantos === 1 ? 'Revisa el dato marcado abajo.' : `Revisa los ${cuantos} datos marcados abajo.`);
      irAloQueFalta();
      return;
    }
    /* Cerrojo del doble toque.
     *
     * `disabled={working}` no llega: el botón se deshabilita cuando React
     * pinta, y dos toques en el mismo fotograma —lo normal en un móvil con
     * un botón que tarda— entran los dos antes de eso. Cada uno emite SU
     * boleta: la misma persona acaba con dos, y en un tipo con cupo son dos
     * sitios ocupados. Un `ref` cambia en el acto, sin esperar a pintar. */
    if (enviando.current) return;
    enviando.current = true;
    setWorking(true); setErr('');
    try {
      /* El token del correo viaja con la compra: es lo que le da derecho al
         cupo que el servidor le está guardando. Sin él, el backend ve el sitio
         como reservado para otro y la venta se rechaza. */
      if (isFree || tienePagoSimple) {
        const res = await eventosApi.reservar(slug, {
          ticket_type_id: tipo.id,
          nombre: form.nombre, email: form.email, telefono: form.telefono,
          captcha_token: captcha, respuestas,
          ...(acepta ? { legal_aceptado: true } : {}),
          ...(cupoToken ? { waitlist_token: cupoToken } : {}),
          ...(invitacion ? { invitacion: invitacion.token } : {}),
          ...(origen ? { origen } : {}),
          ...(promo ? { promocion_codigo: promo.codigo } : {}),
          /* La silla y el carrito que la retiene. El servidor comprueba que la
             retención sea de este carrito y siga viva ANTES de emitir. */
          ...(sitio ? { espacio_id: sitio.id, sesion_espacio: sitio.sesion } : {}),
        });
        /* Ya no está "en curso": se emitió la boleta. Si volviera a abrir
           esta misma pantalla más adelante, tiene que empezar de cero y no
           encontrar un formulario viejo con una reserva que ya existe. */
        olvidarProgreso(slug, tipo.id);
        /* El PDF de la boleta se arma en el navegador con lo que se acaba de
           escribir: la respuesta de `reservar` sólo trae id, código y estado.
           Si no viajaran aquí, el archivo saldría sin nombre ni respuestas y
           habría que ir a buscarlas al servidor para nada. */
        onSuccess({
          ...res.ticket, requierePago: !isFree, tipo, pagoSimple: tienePagoSimple && !isFree,
          /* El servidor reconocio a esta persona: ya estaba registrada en esta
             misma boleta y devolvio la que ya tenia en vez de emitir otra. Sin
             decirlo, la pantalla diria «reserva confirmada» y quien acaba de
             registrarse por segunda vez seguiria sin entender por que no le
             llego un correo nuevo. */
          yaEstaba: Boolean(res.ya_estaba), mensajeServidor: res.mensaje || '',
          asistente: { nombre: form.nombre, email: form.email, telefono: form.telefono },
          respuestas,
        });
      } else {
        const body = { ticket_type_id: tipo.id, nombre: form.nombre, email: form.email, telefono: form.telefono, captcha_token: captcha, respuestas,
          ...(acepta ? { legal_aceptado: true } : {}),
          ...(cupoToken ? { waitlist_token: cupoToken } : {}),
          ...(origen ? { origen } : {}),
          /* El código, no el precio. Si aquí viajara el importe, cambiarlo en
             las herramientas del navegador sería comprar a lo que uno quisiera:
             a la pasarela le decimos nosotros cuánto cobrar. */
          ...(promo ? { promocion_codigo: promo.codigo } : {}),
          /* La silla también en el camino de pago, no sólo en el gratuito.
             Sin esto, un concierto emitiría la boleta y dejaría la silla
             retenida hasta caducar — y se vendería a otra persona con la
             primera ya pagada. */
          ...(sitio ? { espacio_id: sitio.id, sesion_espacio: sitio.sesion } : {}) };
        /* `irAPagar` navega igual que siempre en la página pública. Dentro del
           botón incrustado en la web de otro, en cambio, le pide al anfitrión
           que abra la pasarela en una pestaña de verdad: un checkout dentro de
           un iframe ajeno se rompe por las cookies de terceros, por el 3-D
           Secure —que se niega a cargarse enmarcado— y por la redirección de
           vuelta, que aterrizaría dentro del recuadro. */
        if (gatewayRef.current === 'wompi') {
          const res = await pagosApi.comprarWompi(slug, body);
          const url = res.checkout?.url;
          if (!url) throw new Error('Wompi no devolvió el link de pago.');
          /* La reserva ya quedó creada en el servidor (pendiente de pago); el
             formulario ya cumplió su parte. Volver a esta pantalla más tarde
             no debe reabrir un formulario viejo. */
          olvidarProgreso(slug, tipo.id);
          irAPagar(url);
        } else {
          const res = await pagosApi.comprar(slug, body);
          const url = res.checkout?.init_point || res.checkout?.sandbox_init_point;
          if (!url) throw new Error('Mercado Pago no devolvió el link de pago.');
          olvidarProgreso(slug, tipo.id);
          irAPagar(url);
        }
      }
    } catch (e) { setErr(e.response?.data?.error || e.message); }
    /* Se suelta el cerrojo pase lo que pase: si falló, tiene que poder
       reintentar. Lo que no puede es salir dos veces a la vez. */
    finally    { enviando.current = false; setWorking(false); }
  };

  return (
    /* Ancho de verdad: con `max-w-md` (400px) menos el padding quedaban 352px,
       y dos columnas de 166px son peores que una. Con `3xl` quedan ~700px
       utiles, o sea dos columnas de ~340px, que es donde un correo o una
       direccion se leen enteros. El organizador puede subirlo o bajarlo desde
       Proceso de compra (`checkout.modal_ancho` / `modal_alto`). */
    <ModalShell onClose={onClose} embebido={embebido} compraPropia={compraTema}
      ancho={anchoModal(checkout.modal_ancho, 'sm:max-w-3xl')}
      alto={altoModal(checkout.modal_alto)}>
      {/* Botones, foco y barra de pasos con la banda de la escarapela de
          esta entrada (ver lib/paletaEscarapela.js). */}
      <form onSubmit={submit} className={`grid-form${compraTema?.columnas === '1' ? ' una-columna' : ''}`}
        style={{ ...(varsDeMarca(paleta) || {}), ...camposTema.style }} {...camposTema.attrs}>
        {/* La cabecera manda sobre todo lo demas: es el que y el cuanto. Ocupa
            la fila entera y el precio sube de tamano, que es el dato por el que
            la gente decide. */}
        <div className="ancho">
          {/* Con escarapela diseñada, la cabecera es una franja con sus colores
              —papel que se va a la banda, letras de la escarapela—: es lo
              primero que se ve y lo que dice «esto es de este evento». Los
              campos siguen sobre el fondo de siempre, que es donde se leen. */}
          <div data-cabecera-compra={compraTema?.cabecera || 'auto'}
            className={franja ? 'rounded-2xl px-5 py-4 sm:px-6 sm:py-5' : ''}
            style={cabeceraTema ? cabeceraTema.style : (paleta ? {
              background: `linear-gradient(135deg, ${paleta.papel} 0%, ${paleta.papel} 60%, ${paleta.banda} 100%)`,
              color: paleta.texto,
            } : undefined)}>
          <p className={`text-xs uppercase tracking-widest font-semibold mb-2 ${conColor ? '' : 'text-text-3'}`}
            style={conColor ? { opacity: 0.8 } : undefined}>
            {compraTema?.titulo || (isFree ? 'Reserva tu cupo' : 'Compra tu boleta')}
          </p>
          <h2 className={`text-2xl sm:text-3xl font-bold font-display tracking-tight ${conColor ? '' : 'text-text-1'}`}>{tipo.nombre}</h2>
          <div className="flex items-baseline gap-2 mt-2 flex-wrap">
            {/* Con descuento se enseñan los dos: el de antes tachado y el de
                ahora. Enseñar sólo el nuevo esconde justo lo que la persona
                quiere ver, que es cuánto se ahorró. */}
            {promo && promo.precio_lista > promo.precio && (
              <p className={`text-lg line-through tabular-nums ${conColor ? 'opacity-70' : 'text-text-3'}`}>
                ${promo.precio_lista.toLocaleString('es-CO', { maximumFractionDigits: 0 })}
              </p>
            )}
            <p className={`text-3xl font-bold font-display tabular-nums ${conColor ? '' : 'text-text-1'}`}>
              {isFree ? 'Gratis' : `$${precio.toLocaleString('es-CO', { maximumFractionDigits: 0 })}`}
            </p>
            {!isFree && <span className={`text-xs ${conColor ? 'opacity-70' : 'text-text-3'}`}>{tipo.currency || currency}</span>}
            {promo && (
              <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                {promo.codigo} · ahorras ${Number(promo.ahorro || 0).toLocaleString('es-CO', { maximumFractionDigits: 0 })}
              </span>
            )}
          </div>
          {compraTema?.nota && <p className={`mt-2 text-sm ${conColor ? 'opacity-90' : 'text-text-2'}`}>{compraTema.nota}</p>}
          </div>
          {/* Sólo si hay algo que descontar: en una boleta gratis un campo de
              código es una pregunta sin respuesta posible. */}
          {precioLista > 0 && (
            <div className="mt-3">
              {promo ? (
                <button type="button"
                  onClick={() => { setPromo(null); setPromoCodigo(''); setPromoErr(''); }}
                  className="text-xs text-text-3 underline hover:text-text-1">
                  Quitar el código {promo.codigo}
                </button>
              ) : (
                <div className="flex gap-2 items-start">
                  <input
                    value={promoCodigo}
                    onChange={(e) => { setPromoCodigo(e.target.value.toUpperCase()); setPromoErr(''); }}
                    placeholder={compraTema?.texto_codigo || '¿Tienes un código?'}
                    aria-label="Código de descuento"
                    className="input flex-1 max-w-[14rem] font-mono uppercase" />
                  <button type="button" disabled={!promoCodigo.trim() || promoBusy}
                    onClick={aplicarPromo}
                    className="btn-ghost text-sm shrink-0">
                    {promoBusy ? 'Comprobando…' : 'Aplicar'}
                  </button>
                </div>
              )}
              {promoErr && <p className="text-xs text-danger mt-1">{promoErr}</p>}
            </div>
          )}
        </div>
        {/* Dónde estoy y cuánto falta. Con veintidós preguntas repartidas, un
            formulario sin esto se siente infinito: no se sabe si quedan dos
            pantallas o diez, y esa duda es la que hace abandonar. */}
        {paginado && (
          <div className="ancho">
            <div className="flex items-baseline justify-between gap-3 mb-2">
              <p className="text-sm font-semibold text-text-1">{pasos[paso]}</p>
              <p className="text-[11px] text-text-3 tabular-nums whitespace-nowrap">Paso {paso + 1} de {pasos.length}</p>
            </div>
            <div className="flex gap-1" role="presentation">
              {pasos.map((t, i) => (
                <span key={t + i} title={t}
                  className={`h-1 flex-1 rounded-full transition-colors ${i <= paso ? 'paso-marca' : 'bg-surface-2'}`} />
              ))}
            </div>
          </div>
        )}

        {/* Qué le queda por rellenar de lo que trajimos.
         *
         * Se recalcula con las respuestas de AHORA: lo que ya escribió mientras
         * avanzaba deja de contar como pendiente, que es lo que convierte esto
         * en un avance y no en un reproche fijo. Es el único sitio que lo dice
         * —el aviso verde de «Traer mis datos» ya no lo repite— y por eso vive
         * fuera de la barra de pasos: un formulario corto no la pinta, y ahí se
         * habría quedado sin decirlo nadie. */}
        {prellenado?.encontrado && (() => {
          const quedan = loQueQueda(prellenado.faltan, respuestas);
          return quedan.length
            ? <p className="ancho text-[11px] text-text-3">{textoDeLoQueFalta(quedan)}</p>
            : <p className="ancho text-[11px] text-success">Ya no falta nada de lo que traíamos.</p>;
        })()}

        {err && <div className="ancho px-4 py-3 rounded-2xl bg-danger/10 border border-danger/20 text-danger-light text-sm">{err}</div>}

        {/* Nombre y correo ocupan fila entera: los dos se leen enteros o no se
            leen. Un correo cortado a 21 caracteres obliga a hacer scroll dentro
            del campo para releer lo que uno escribio. */}
        {/* El paso 0 también entra: si no, volver a él desde el 1 se siente
            como un salto seco justo después de haber visto deslizarse el resto. */}
        {(!paginado || paso === 0) && (<>
        {compraTema?.mostrar_ya_registrado !== false && <TraerMisDatos slug={slug} campos={camposDelTipo}
          onEncontrado={(r) => {
            setRespuestas(prev => ({ ...prev, ...r.respuestas }));
            /* Nombre y correo también: son lo que más se teclea, y no son
               preguntas del organizador sino lo que la plataforma necesita
               para emitir la boleta. No se pisa lo que ya escribió a mano. */
            setForm(f => ({
              ...f,
              nombre: f.nombre || r.nombre || '',
              email: f.email || r.email || '',
            }));
            setPrellenado(r);
          }} />}
        <div className={`field ancho ${claseEntrada}`}>
          <label className="label" htmlFor="res-nombre">Nombre completo {requiereNombre
            ? <span className="text-danger-light">*</span>
            : <span className="lowercase tracking-normal font-normal text-text-3">(opcional)</span>}</label>
          {/* `autocomplete="name"`: el correo y el teléfono ya lo tenían y el
              nombre no, que es justo donde el móvil más escritura ahorra — y
              además es el primero, con el teclado recién abierto. Sin esto el
              teléfono no ofrece el nombre guardado. */}
          <input id="res-nombre" required={requiereNombre} autoComplete="name"
            value={form.nombre} onChange={e => setForm(f => ({...f, nombre: e.target.value}))}
            className="input-form" placeholder="Tu nombre" autoFocus />
        </div>
        <div className={`field ancho ${claseEntrada}`}>
          <label className="label" htmlFor="res-email">Email {requiereEmail
            ? <span className="text-danger-light">*</span>
            : <span className="lowercase tracking-normal font-normal text-text-3">(opcional)</span>}</label>
          <input id="res-email" required={requiereEmail} type="email" inputMode="email" autoComplete="email"
            value={form.email} onChange={e => setForm(f => ({...f, email: e.target.value}))}
            readOnly={Boolean(invitacion)} title={invitacion ? 'El correo de tu invitación' : undefined}
            onBlur={() => setErrForm(v => ({ ...v, email: verificar('email', form.email) }))}
            aria-invalid={Boolean(errForm.email)}
            className={`input-form ${errForm.email ? 'field-error' : ''}`} placeholder="tu@email.com" />
          {errForm.email && <p className="text-[11px] text-danger-light mt-1">{errForm.email}</p>}
        </div>
        {/* El telefono si cabe en media: son diez digitos de forma conocida. */}
        <div className={`field ${claseEntrada}`}>
          <label className="label" htmlFor="res-tel">Teléfono {checkout.requiere_telefono
            ? <span className="text-danger-light">*</span>
            : <span className="lowercase tracking-normal font-normal text-text-3">(opcional)</span>}</label>
          <input id="res-tel" type="tel" inputMode="tel" autoComplete="tel"
            value={form.telefono} required={Boolean(checkout.requiere_telefono)}
            onChange={e => setForm(f => ({...f, telefono: e.target.value}))}
            onBlur={() => setErrForm(v => ({ ...v, telefono: verificar('telefono', form.telefono) }))}
            aria-invalid={Boolean(errForm.telefono)}
            className={`input-form ${errForm.telefono ? 'field-error' : ''}`} placeholder="300 000 0000" />
          {errForm.telefono && <p className="text-[11px] text-danger-light mt-1">{errForm.telefono}</p>}
        </div>
        </>)}

        {/* Cada pregunta decide su ancho segun su tipo: lo corto y de forma
            conocida en media columna, el resto entero. La regla vive en
            CampoFormulario, que es el unico que sabe de tipos. */}
        {camposDelPaso.map(c => (
          /* La clave lleva el paso para que React remonte el campo al cambiar
             de módulo; sin eso reutilizaría el nodo y la entrada no se
             dispararía. */
          <div key={`${paso}:${c.id}`} className={`${ocupaFila(c) ? 'ancho ' : ''}${claseEntrada}`}>
            <CampoFormulario campo={c} value={respuestas[c.id]} onChange={v => setRespuesta(c.id, v)}
              eventoId={evento?.id} error={errCampos[c.id]} />
          </div>
        ))}

        {/* El cierre —edad, términos, anti-bot, pago— sólo en el último paso.
            Pedir la aceptación de unas condiciones en la primera pantalla, con
            la mitad del formulario aún por delante, es pedirla antes de que
            haya nada que aceptar. */}
        {enUltimo && (<>
        {checkout.edad_minima > 0 && (
          <label className="ancho flex items-start gap-2.5 text-sm text-text-2 cursor-pointer">
            <input type="checkbox" checked={confirmaEdad} onChange={e => setConfirmaEdad(e.target.checked)} className="w-4 h-4 mt-0.5 rounded accent-primary" />
            <span>Confirmo que tengo al menos <strong className="text-text-1">{checkout.edad_minima}</strong> años.</span>
          </label>
        )}
        {/* Los del EVENTO (0059). Si el organizador no publicó los suyos, este
            componente enlaza los de GESTEK y no bloquea. El `terminos_activo`
            viejo de page_json se respeta como casilla extra sólo si el
            organizador lo dejó encendido y no tiene documentos propios. */}
        <div className="ancho">
          {/* Si el evento no vende por plano, esto no pinta nada. */}
          <ElegirSitio slug={slug} ticketTypeId={tipo.id} valor={sitio?.id || null}
            onElegir={setSitio} onError={setErr} />

          <AceptarTerminos slug={slug} estado={legal} aceptado={acepta} onChange={setAcepta} />
        </div>
        {!legal.exige && checkout.terminos_activo && (
          <label className="flex items-start gap-2.5 text-sm text-text-2 cursor-pointer">
            <input type="checkbox" checked={acepta} onChange={e => setAcepta(e.target.checked)} className="w-4 h-4 mt-0.5 rounded accent-primary" />
            <span>
              {checkout.terminos_texto || 'He leído y acepto los términos y condiciones.'}
              {checkout.terminos_url && <> <a href={checkout.terminos_url} target="_blank" rel="noreferrer noopener" className="text-primary-light hover:underline">Ver términos</a></>}
            </span>
          </label>
        )}
        {!isFree && tienePagoSimple && (
          <div className="rounded-2xl bg-warning/10 border border-warning/25 px-4 py-3 text-xs text-text-2 leading-relaxed space-y-2">
            <p className="font-semibold text-warning-light">Pago manual vía Mercado Pago</p>
            {evento.pago_llave && (
              <p>Paga <strong className="text-text-1">${precio.toLocaleString('es-CO')} {tipo.currency || currency}</strong> a la llave/alias <span className="font-mono text-text-1">{evento.pago_llave}</span> en tu app de MP.</p>
            )}
            {evento.pago_qr_url && (
              <div className="mt-2">
                <p className="mb-2">Escanea este QR desde tu app de MP:</p>
                <img src={evento.pago_qr_url} alt="QR Mercado Pago" className="w-40 h-40 rounded-xl bg-white object-contain mx-auto p-2" />
              </div>
            )}
            {evento.pago_instrucciones && (
              <p className="text-text-3 mt-1">{evento.pago_instrucciones}</p>
            )}
            <p className="text-text-3 mt-2 pt-2 border-t border-warning/15">
              Al continuar, tu boleta queda <strong className="text-text-1">reservada</strong> pero pendiente de confirmación. El organizador la valida cuando reciba el pago.
            </p>
          </div>
        )}
        {!isFree && !tienePagoSimple && (pagoWompi || pagoMp) && (
          <div className="rounded-2xl bg-primary/10 border border-primary/20 px-4 py-3 text-xs text-text-2 leading-relaxed">
            Al continuar serás redirigido a la pasarela para completar el pago de forma segura. Al volver verás tu boleta con QR.
          </div>
        )}
        {!isFree && !tienePagoSimple && !pagoWompi && !pagoMp && (
          <div className="rounded-2xl bg-danger/10 border border-danger/20 px-4 py-3 text-xs text-danger-light leading-relaxed">
            El organizador aún no configuró un método de pago online para este evento.
          </div>
        )}
        <Turnstile onToken={setCaptcha} />
        </>)}

        <div className="flex items-center justify-end gap-2 pt-2 flex-wrap">
          {/* Sin la flecha. Se pidió quitar «← Atrás» porque se ve mal, y la
              flecha era lo que se veía mal: el botón en sí es la navegación de
              un formulario de cuatro pasos, y sin él alguien que va por el
              tercero se queda encerrado. Así queda con el mismo peso visual
              que «Cancelar», que es lo que es — una salida secundaria. */}
          {paginado && paso > 0
            ? <button type="button" onClick={() => { setErr(''); irAPaso(Math.max(0, paso - 1)); }}
                className="px-4 py-2.5 rounded-full text-sm text-text-2 hover:text-text-1">Atrás</button>
            : <button type="button" onClick={onClose} className="px-4 py-2.5 rounded-full text-sm text-text-2 hover:text-text-1">{compraTema?.texto_cancelar || 'Cancelar'}</button>}
          {!enUltimo ? (
            <button type="button" onClick={avanzar}
              className="btn-marca px-5 py-2.5 rounded-full text-sm font-semibold transition-all">
              Continuar
            </button>
          ) : (isFree || tienePagoSimple) ? (
            <button type="submit" disabled={working}
              className="btn-marca px-5 py-2.5 rounded-full text-sm font-semibold disabled:opacity-60 transition-all">
              {working ? 'Reservando...' : (compraTema?.texto_boton || (isFree ? 'Confirmar reserva' : 'Apartar boleta'))}
            </button>
          ) : (<>
            {pagoWompi && (
              <button type="submit" disabled={working} onClick={() => { gatewayRef.current = 'wompi'; }}
                className="btn-marca px-5 py-2.5 rounded-full text-sm font-semibold disabled:opacity-60 transition-all">
                {working ? 'Redirigiendo…' : 'Pagar con Wompi'}
              </button>
            )}
            {pagoMp && (
              <button type="submit" disabled={working} onClick={() => { gatewayRef.current = 'mp'; }}
                className={`px-5 py-2.5 rounded-full text-sm font-semibold disabled:opacity-60 transition-all ${pagoWompi ? 'border border-border-2 text-text-1 hover:bg-surface-2' : 'btn-marca'}`}>
                {working ? 'Redirigiendo…' : 'Pagar con Mercado Pago'}
              </button>
            )}
          </>)}
        </div>
      </form>
    </ModalShell>
  );
}

/* El «track» sólo dice algo si el evento tiene varias líneas. Medido contra
   Festech: su única actividad con inscripción viene con `track: "principal"`,
   que es el valor por defecto de la agenda. Enseñarlo es peor que no enseñar
   nada — llena el hueco de la descripción con algo que parece información. */
const TRACKS_VACIOS = new Set(['principal', 'general', 'default', 'main']);
const trackUtil = (t) => {
  const v = String(t ?? '').trim();
  return TRACKS_VACIOS.has(v.toLowerCase()) ? '' : v;
};

export function ConfirmacionModal(props) {
  /* Quien ya estaba registrado no recibe aquí su código (D-04, backend): la
     boleta se le reenvía a su correo. Sin código, la tarjeta, el QR, el enlace,
     la descarga y los sub-eventos serían de mentira; se enseña sólo el mensaje
     del servidor. Ver `lib/confirmacionReserva.js`. */
  if (sinBoletaQueMostrar(props.ticket)) {
    const checkout = props.checkout || {};
    return (
      <ModalShell onClose={props.onClose} embebido={props.embebido}
        ancho={anchoModal(checkout.modal_ancho, 'sm:max-w-md')}
        alto={altoModal(checkout.modal_alto)}>
        <AvisoYaRegistrado mensaje={props.ticket?.mensajeServidor} onClose={props.onClose} />
      </ModalShell>
    );
  }
  return <ConfirmacionConBoleta {...props} />;
}

function ConfirmacionConBoleta({ ticket, evento = {}, slug, checkout = {}, onClose, embebido = false }) {
  const qrValue = ticket.qr_token || ticket.codigo;
  const [bajando, setBajando] = useState(false);

  /* El segundo registro, aquí mismo.
     La entrada al evento no da acceso a los talleres que piden inscripción
     aparte, y hasta ahora enterarse de eso dependía de volver a la agenda por
     tu cuenta días después. Este es el único momento en que la persona está
     mirando: acaba de reservar y tiene su código delante.
     No hace falta cuenta en GESTEK: la boleta recién emitida es la
     identificación, y el modal de inscripción la da por buena sin pedir
     nombre ni correo otra vez. */
  const [subeventos, setSubeventos] = useState([]);
  const [preguntas, setPreguntas] = useState({});
  const [inscribiendo, setInscribiendo] = useState(null);
  const [inscritas, setInscritas] = useState(new Set());
  /* Dos vistas dentro de la misma confirmación: la boleta, y la lista de
     sub-eventos. Se pidió que «Listo» pasara a «Ver sub-eventos» y que apuntarse
     a varios fuera el paso siguiente, no una tarjeta al margen.

     Y una tercera, la despedida: «Listo» devolvía a la página de boletas —con
     «Reservar» otra vez delante de quien acababa de reservar—, así que el
     flujo no terminaba, se repetía. Ahora cierra con un cierre. */
  const [vista, setVista] = useState('boleta');   // 'boleta' | 'subeventos' | 'cierre'
  const [apuntando, setApuntando] = useState(null); // id del sub-evento en curso

  useEffect(() => {
    if (!slug) return;
    let vivo = true;
    eventosApi.sesionesPublicas(slug)
      .then(d => {
        if (!vivo) return;
        setSubeventos((d.sesiones || []).filter(s => s.requiere_inscripcion && !s.lleno));
        setPreguntas(d.preguntas || {});
      })
      .catch(() => { /* sin agenda o sin sub-eventos: no se ofrece nada */ });
    return () => { vivo = false; };
  }, [slug]);

  const pendientes = subeventos.filter(s => !inscritas.has(s.id));

  /* Apuntar sin abrir formulario: para los sub-eventos que no piden datos, la
     boleta ya identifica a la persona y basta un toque. Los que sí piden datos
     (modo 'propio' con preguntas) abren InscripcionSesionModal. */
  const apuntarDirecto = async (s) => {
    setApuntando(s.id);
    try {
      await eventosApi.inscribirSesion(slug, s.id, { codigo: ticket.codigo });
      setInscritas(prev => new Set(prev).add(s.id));
      setSubeventos(prev => prev.map(x => x.id === s.id
        ? { ...x, libres: x.libres == null ? null : Math.max(0, x.libres - 1) }
        : x));
    } catch (e) {
      alert(e.response?.data?.error || e.message || 'No se pudo apuntar. Puedes intentarlo desde la agenda del evento.');
    } finally { setApuntando(null); }
  };

  /* La fecha para la despedida. Sin hora: lo que hay que recordar al salir es
     el día. Si el evento no tiene fecha, la frase se queda sin ella en vez de
     decir «Invalid Date». */
  const fechaEvento = useMemo(() => {
    const d = evento.fecha_inicio ? new Date(evento.fecha_inicio) : null;
    if (!d || Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });
  }, [evento.fecha_inicio]);

  const redirectUrl = checkout.redirect_url;
  /* A dónde vuelve la persona para ver su boleta. Vacío → la página /mi-ticket de
     GESTEK. Con enlace propio (Festech quiere el suyo) → ese, con `{codigo}`
     reemplazado y abriéndose en pestaña nueva por ser externo. */
  const enlacePropio = checkout.enlace_boleta?.trim();
  const urlBoleta = enlacePropio
    ? enlacePropio.replace('{codigo}', encodeURIComponent(ticket.codigo))
    : `/mi-ticket/${ticket.codigo}`;
  const textoBoleta = enlacePropio ? urlBoleta : enlaceBoleta(evento, ticket.codigo);
  useEffect(() => {
    /* Sin redirección automática mientras la persona está mirando los
       sub-eventos: sacarla de la pantalla a media inscripción sería peor que no
       redirigir. */
    if (redirectUrl && checkout.redirect_auto && vista === 'boleta') {
      const t = setTimeout(() => { window.location.href = redirectUrl; }, 5000);
      return () => clearTimeout(t);
    }
  }, [redirectUrl, checkout.redirect_auto, vista]);
  return (
    <ModalShell onClose={onClose} embebido={embebido}
      ancho={anchoModal(checkout.modal_ancho, 'sm:max-w-md')}
      alto={altoModal(checkout.modal_alto)}>
      {vista === 'cierre' ? (
        /* M8 · El cierre. Antes «Listo» devolvía a la lista de boletas, con
           «Reservar» delante de alguien que ya tenía la suya: el flujo no
           acababa, daba la vuelta. Esto se despide, dice cuándo es el evento y
           se va solo. */
        <div className="text-center py-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-success/15 border border-success/30 mb-5">
            <svg className="w-8 h-8 text-success" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <h2 className="text-2xl font-bold font-display text-text-1 tracking-tight mb-3">
            {checkout.cierre_titulo?.trim() || '¡Gracias por inscribirte!'}
          </h2>
          <p className="text-sm text-text-2 leading-relaxed max-w-sm mx-auto mb-2">
            {checkout.cierre_texto?.trim()
              || (fechaEvento ? `Te esperamos el ${fechaEvento}.` : 'Te esperamos en el evento.')}
          </p>
          <p className="text-xs text-text-3 mb-6">
            Tu entrada queda guardada en <span className="font-mono text-text-2">{ticket.codigo}</span>.
            {' '}Puedes volver a verla cuando quieras en{' '}
            <a href={urlBoleta} {...(enlacePropio ? { target: '_blank', rel: 'noreferrer noopener' } : {})}
              className="text-primary-light hover:underline break-all">{textoBoleta}</a>.
          </p>
          <button onClick={onClose}
            className="btn-marca px-8 py-3 rounded-full text-sm font-semibold transition-all">
            Cerrar
          </button>
        </div>
      ) : vista === 'subeventos' ? (
        <div className="py-2">
          <Volver onClick={() => setVista('boleta')} className="mb-3">Volver a mi entrada</Volver>
          <h2 className="text-xl font-bold font-display text-text-1 tracking-tight mb-1">Actividades con inscripción</h2>
          <p className="text-sm text-text-2 mb-4 leading-relaxed">
            Tu entrada no las incluye: cada una se apunta aparte y tiene cupo. Con la boleta que acabas de
            sacar no tienes que volver a escribir tus datos.
          </p>
          <ul className="space-y-2">
            {subeventos.map(s => {
              const ya = inscritas.has(s.id);
              const cargando = apuntando === s.id;
              return (
                <li key={s.id} className="flex items-start gap-3 rounded-2xl border border-border bg-surface/60 px-4 py-3">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-text-1">{s.titulo}</p>
                    {/* M7 · Antes sólo salía «título · fecha · cupos · sala»: no
                        había con qué decidir si apuntarse. La descripción y
                        quién la da ya venían en la respuesta, sin pintar. */}
                    {s.descripcion?.trim() && (
                      <p className="text-xs text-text-2 mt-1 leading-relaxed line-clamp-3">{s.descripcion.trim()}</p>
                    )}
                    {(s.speaker?.nombre || trackUtil(s.track)) && (
                      <p className="text-[11px] text-text-2 mt-1">
                        {s.speaker?.nombre && <>Con <span className="font-medium text-text-1">{s.speaker.nombre}</span>{s.speaker.empresa ? ` · ${s.speaker.empresa}` : ''}</>}
                        {s.speaker?.nombre && trackUtil(s.track) ? ' · ' : ''}
                        {trackUtil(s.track)}
                      </p>
                    )}
                    <p className="text-[11px] text-text-3 mt-0.5">
                      {s.inicio ? new Date(s.inicio).toLocaleString('es-CO', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}
                      {s.libres != null ? ` · ${s.libres} cupo${s.libres === 1 ? '' : 's'}` : ''}
                      {s.ubicacion ? ` · ${s.ubicacion}` : ''}
                    </p>
                  </div>
                  {ya ? (
                    <span className="text-xs font-semibold text-success flex-shrink-0">Apuntado ✓</span>
                  ) : s.lleno ? (
                    <span className="text-xs text-text-3 flex-shrink-0">Sin cupo</span>
                  ) : s.pide_datos ? (
                    <button type="button" onClick={() => setInscribiendo(s)}
                      className="text-xs font-semibold px-4 py-2 rounded-full border border-border-2 text-text-1 hover:bg-surface-2 transition-colors flex-shrink-0">
                      Apuntarme
                    </button>
                  ) : (
                    <button type="button" onClick={() => apuntarDirecto(s)} disabled={cargando}
                      className="btn-marca text-xs font-semibold px-4 py-2 rounded-full transition-colors flex-shrink-0 disabled:opacity-60">
                      {cargando ? '…' : 'Apuntarme'}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="flex items-center justify-end gap-2 mt-6">
            <button onClick={() => setVista('cierre')} className="btn-marca px-6 py-3 rounded-full text-sm font-semibold transition-all">
              Listo
            </button>
          </div>
        </div>
      ) : (
      <div className="text-center py-3">
        <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-success/15 border border-success/30 mb-5">
          <svg className="w-7 h-7 text-success" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold font-display text-text-1 tracking-tight mb-2">
          {ticket.yaEstaba
            ? 'Ya estabas registrado'
            : (checkout.confirmacion_titulo?.trim() || (ticket.requierePago ? '¡Boleta apartada!' : '¡Reserva confirmada!'))}
        </h2>
        <p className="text-sm text-text-2 mb-5 leading-relaxed max-w-sm mx-auto">
          {/* Se dice, y no se calla.
              El servidor reconoce a quien ya tenia esta misma boleta gratuita y
              le devuelve la suya en vez de emitir otra. Si la pantalla dijera
              «reserva confirmada» a secas, esa persona se quedaria esperando un
              correo que no va a llegar —porque el correo se envio la primera
              vez— y volveria a intentarlo, que es como se llega a tres boletas.
              Su codigo es el mismo de siempre, y eso tranquiliza mas que
              cualquier otra cosa que se pueda escribir aqui. */}
          {ticket.yaEstaba
            ? (ticket.mensajeServidor || 'Ésta es la boleta que ya tenías: no hemos creado otra. El correo con ella salió cuando te registraste la primera vez.')
            : (checkout.confirmacion_texto?.trim() || 'Muestra este QR en la entrada del evento. También puedes mostrar el código.')}
        </p>
        {/* Lo que tiene que hacer QUIEN COMPRÓ ESTA boleta, encima de la
            tarjeta: si va debajo, queda tras el QR y el código, que es donde
            deja de leerse. */}
        <Instrucciones texto={ticket.tipo?.instrucciones} className="max-w-sm mx-auto mb-4" />

        {/* La tarjeta entera, no un QR suelto. Es la misma que verá en
            /mi-ticket y la misma que se imprime, con el diseño del
            organizador: lo que se guarda en este momento —que es cuando la
            gente guarda— se parece a la boleta de verdad. */}
        <div className="max-w-sm mx-auto mb-4">
          <WalletCard
            design={disenoDeEntrada(evento.page_json, ticket.tipo?.nombre)}
            evento={evento} ticket={ticket} puntos={null} />
        </div>
        <div className="rounded-2xl border border-border-2 bg-surface px-4 py-3 mb-4">
          <p className="text-[10px] uppercase tracking-widest text-text-3 font-semibold mb-1">Código alternativo</p>
          <p className="font-mono text-xl font-bold text-text-1 tabular-nums tracking-widest">{ticket.codigo}</p>
        </div>
        <p className="text-xs text-text-3 mb-5">
          {enlacePropio ? 'Vuelve a tu registro en:' : 'Guarda este link para volver a verlo:'} <br/>
          <a href={urlBoleta} {...(enlacePropio ? { target: '_blank', rel: 'noreferrer noopener' } : {})}
            className="text-primary-light hover:underline break-all">
            {textoBoleta}
          </a>
        </p>
        {pendientes.length > 0 && (
          <button type="button" onClick={() => setVista('subeventos')}
            className="w-full flex items-center gap-3 rounded-2xl border border-accent/40 bg-accent/5 hover:bg-accent/10 p-4 mb-5 text-left transition-colors">
            <div className="flex-1 min-w-0">
              {/* M5 · Decía «Falta un paso» con el registro ya hecho. No falta
                  nada: esto es algo que se puede hacer, no un trámite a medias. */}
              <p className="text-xs uppercase tracking-widest text-accent-light font-semibold mb-0.5">
                Si quieres seguir explorando el evento
              </p>
              <p className="text-sm text-text-2">
                {pendientes.length === 1
                  ? 'Hay 1 actividad que se apunta aparte y tiene cupo.'
                  : `Hay ${pendientes.length} actividades que se apuntan aparte y tienen cupo.`}
                {' '}Con esta boleta no vuelves a escribir tus datos.
              </p>
            </div>
            <span className="text-sm font-semibold text-accent-light flex-shrink-0">Ver →</span>
          </button>
        )}

        {/* M6 · Un solo «Descargar», y el formato después. Vive en
            [[DescargarEntrada]] porque `/mi-ticket` —donde la gente vuelve el
            día del evento— tenía los tres botones sueltos de antes: el arreglo
            no había llegado al sitio donde más se usa. */}
        <div className="flex items-center justify-center gap-2 flex-wrap">
          <DescargarEntrada evento={evento} ticket={ticket} qrValue={qrValue} />
          {pendientes.length > 0 && (
            <button onClick={() => setVista('subeventos')}
              className="px-6 py-3 rounded-full bg-accent text-white hover:brightness-110 text-sm font-semibold transition-all">
              Ver sub-eventos
            </button>
          )}
          <button onClick={() => setVista('cierre')}
            className={`px-6 py-3 rounded-full text-sm font-semibold transition-all ${pendientes.length > 0
              ? 'border border-border-2 text-text-1 hover:bg-surface-2'
              : 'btn-marca'}`}>
            Listo
          </button>
          {redirectUrl && (
            <a href={redirectUrl} className="px-6 py-3 rounded-full border border-border-2 text-text-1 hover:bg-surface-2 text-sm font-semibold transition-all">
              Continuar →
            </a>
          )}
        </div>
        {redirectUrl && checkout.redirect_auto && (
          <p className="text-[11px] text-text-3 mt-3">Te redirigiremos automáticamente en unos segundos…</p>
        )}
      </div>
      )}

      {/* Se monta por encima de esta confirmación (portal, z mayor): la boleta
          recién emitida entra como identificación, así que no vuelve a pedir
          nombre ni correo. */}
      {inscribiendo && (
        <InscripcionSesionModal
          slug={slug}
          sesion={inscribiendo}
          preguntas={preguntas[inscribiendo.id] || []}
          boleta={{ codigo: ticket.codigo, nombre: ticket.asistente?.nombre }}
          onClose={() => setInscribiendo(null)}
          onTerminar={() => { setInscribiendo(null); onClose(); }}
          onInscrito={(id) => {
            setInscritas(prev => new Set(prev).add(id));
            setSubeventos(prev => prev.map(x => x.id === id
              ? { ...x, libres: x.libres == null ? null : Math.max(0, x.libres - 1) }
              : x));
          }}
        />
      )}
    </ModalShell>
  );
}

/* El contenedor de los modales del checkout.

   Dos arreglos que se ven poco y molestan mucho:

   · El boton de cerrar era `sticky float-right` y el contenido subia con
     `-mt-9` para meterse debajo. Resultado: la primera linea del formulario
     nacia 36px mas estrecha que el resto —ahi empezaba la sensacion de
     "hay campos donde no se ve el resto de la informacion"— y la «x» quedaba
     flotando ENCIMA de los campos durante todo el scroll. Ahora es una
     cabecera propia con su franja: no roba ancho a nada.

   · `ancho` es un parametro porque el mismo cascaron sirve para un formulario
     de dos campos y para uno de veinte. Fijarlo en `max-w-md` obligaba a que
     todo cupiera en 400px, que es de donde viene la columna larguisima. */
function ModalShell({ children, onClose, ancho = 'sm:max-w-md', alto = 'max-h-[90vh]', embebido = false, compraPropia }) {
  /* El diseño del formulario de compra (`tema.compra`, o el de la boleta que
     se está reservando si su diseño trae `formulario`). Sin proveedor —el
     embebido, las pruebas— no hay tema y queda el aspecto de siempre. */
  const compraDelTema = useTema()?.compra;
  const compra = compraPropia || compraDelTema;
  useEffect(() => {
    /* Bloquear el scroll del fondo tiene sentido cuando el modal tapa TODA la
       pantalla — dentro de un iframe embebido no la tapa (ver abajo), y
       bloquear el scroll del documento del iframe no sirve de nada: quien
       scrollea es la página del cliente, por fuera del iframe. */
    if (embebido) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [embebido]);

  /* Embebido: sin fondo oscuro ni tarjeta, en el flujo normal del documento
     en vez de `fixed inset-0`. Es lo que pidió el cliente al incrustar el
     registro en su web — que se vea como parte de su página, no como un
     recuadro de software ajeno flotando encima. De paso, esto es lo que deja
     que `EmbedPage` mida el alto con el mismo ResizeObserver de siempre: un
     modal `fixed` no se puede medir (mide casi cero, fuera del flujo), que es
     por lo que hoy existe el truco de pedir un alto fijo de 20000px mientras
     hay un modal abierto. En flujo normal, ese truco deja de hacer falta. */
  if (embebido) {
    return (
      <div className="relative w-full animate-[fadeIn_0.2s_ease_both]">
        <div className="flex items-center justify-end mb-1">
          <button onClick={onClose} aria-label="Cerrar"
            className="w-9 h-9 rounded-xl text-text-3 hover:text-text-1 hover:bg-surface-2/60 flex items-center justify-center transition-colors">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        {children}
      </div>
    );
  }

  /* `inset-x-0 top-0 alto-visible` y NO `inset-0`. Medido en navegador con una
     barra de 122px simulada, y es la parte que de verdad arregla el fallo:

       tarjeta 90vh  + overlay inset-0        → el botón se sale 98px
       tarjeta 90dvh + overlay inset-0        → el botón se sale 98px  ← igual
       tarjeta 90dvh + overlay alto-visible   → el botón entra

     Acotar la tarjeta no basta, porque sigue anclada al fondo de un overlay
     que abarca el viewport grande. Lo que hay que acotar es el overlay; la
     tarjeta va después. (El por qué está en `.alto-visible`, en index.css.)

     Y dos scrolls, los dos necesarios: el de la TARJETA es el normal —un
     formulario largo se recorre dentro de su recuadro— y el del OVERLAY es la
     red de seguridad para cuando la tarjeta aun acotada no cabe: un navegador
     sin `dvh`, o el teclado abierto, que encoge la pantalla sin que `dvh` se
     entere. Sin esa segunda salida el modal se queda sin ninguna, porque el
     scroll del documento está bloqueado arriba.
     `overscroll-contain` evita que al llegar al final se arrastre la página de
     detrás, que en móvil se siente como que el modal «salta». */
  return (
    <div
      className="fixed inset-x-0 top-0 alto-visible z-50 overflow-y-auto overscroll-contain bg-bg/80 backdrop-blur-md animate-[fadeIn_0.2s_ease_both]"
      onClick={onClose}
    >
      <div className="flex min-h-full items-end sm:items-center justify-center p-0 sm:p-4">
        <div
          data-compra="" data-bf={compra?.boton_forma} data-be={compra?.boton_estilo}
          data-compra-texto={compra?.colores?.texto || compra?.colores?.fondo ? '' : undefined}
          style={estiloCompra(compra)}
          className={`relative w-full ${ANCHO_COMPRA[compra?.ancho] || ancho} rounded-t-3xl sm:rounded-3xl border-t sm:border ${ESTILO_MODAL[compra?.estilo] || ESTILO_MODAL.predeterminado} shadow-2xl ${alto} overflow-y-auto animate-[authCardIn_0.35s_cubic-bezier(0.16,1,0.3,1)_both]`}
          onClick={e => e.stopPropagation()}
        >
          <div className="sticky top-0 z-10 flex items-center justify-end px-4 sm:px-6 py-2.5 bg-inherit backdrop-blur border-b border-border">
            <button onClick={onClose} aria-label="Cerrar"
              className="w-9 h-9 rounded-xl text-text-3 hover:text-text-1 hover:bg-surface-2 flex items-center justify-center transition-colors">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          {/* `pb` extra en móvil: deja aire por debajo del último control para
              que el botón de enviar no quede pegado al borde de la pantalla ni
              debajo de la barra de gestos del sistema. */}
          <div className="p-6 sm:p-8 pb-[max(1.5rem,env(safe-area-inset-bottom))] sm:pb-8">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

function brandingEventoTitulo(evento) {
  const marca = evento.page_json?.branding?.plataforma;
  return marca ? `${evento.titulo} · ${marca}` : `${evento.titulo} · GESTEK`;
}

/* Sólo http/https. La columna la valida la API al guardarla, pero esto se
   pinta con lo que devuelve el servidor y acaba en un `href`: una fila vieja
   o tocada a mano no puede convertirse en un `javascript:` clicable. */
function urlExternaValida(url) {
  if (typeof url !== 'string' || !url.trim()) return false;
  try {
    const u = new URL(url.trim());
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch { return false; }
}

/* Pantalla de salida cuando el evento vive en la web del organizador.

   Redirige, pero no en blanco: se dice a dónde va y se deja el enlace a mano.
   Si el navegador bloquea la redirección —o si tarda— el visitante tiene algo
   que tocar en vez de una pantalla muerta. `replace` y no `href` para que el
   botón de atrás vuelva de donde vino y no rebote otra vez hacia fuera. */
function SalidaAWebPropia({ evento }) {
  const destino = evento.url_externa.trim();
  const anfitrion = (() => { try { return new URL(destino).hostname.replace(/^www\./, ''); } catch { return destino; } })();

  useEffect(() => {
    const id = setTimeout(() => { window.location.replace(destino); }, 400);
    return () => clearTimeout(id);
  }, [destino]);

  return (
    <section className="px-5 py-24 max-w-md mx-auto text-center">
      <p className="text-xs uppercase tracking-widest text-text-3 mb-3">{evento.titulo}</p>
      <h1 className="text-2xl font-bold font-display tracking-tight text-text-1 mb-2">
        Te llevamos a {anfitrion}
      </h1>
      <p className="text-sm text-text-2 mb-6">
        Este evento se publica en la web de su organizador.
      </p>
      <a href={destino} rel="noreferrer noopener"
         className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-border-2 text-sm hover:bg-surface">
        Ir ahora →
      </a>
    </section>
  );
}

/* Boletas funcionales incrustadas en el lienzo libre */
export function BloqueBoletasCanvas({ evento, onReservar, onWaitlist }) {
  const B = bloqueDe('tickets');
  if (!B) return null;
  const Preview = B.Preview;
  return <Preview data={{}} evento={evento} onReservar={onReservar} onWaitlist={onWaitlist} />;
}

/* ─────────── Traer mis datos de un registro anterior ───────────

   Quien ya se registró no debería volver a escribirlo todo. Y menos en un
   evento con varias boletas: quien tiene la entrada general y quiere además
   una actividad estaba tecleando diez preguntas por segunda vez.

   ── De dónde salen los datos ─────────────────────────────────────────────

   De la base de registrados del evento, no de un Excel. El padrón que sube el
   organizador está desactualizado desde el momento en que alguien se registra;
   quien ya se inscribió está en sus boletas, con lo que él mismo escribió.

   ── Dos llaves, y una de ellas nunca va sola ─────────────────────────────

   EL CÓDIGO basta por sí solo: es largo y aleatorio, le llegó a su correo, y no
   abre ninguna puerta nueva —`/mi-ticket/:codigo` ya enseña esa boleta a quien
   lo tenga—.

   EL DOCUMENTO no. Una cédula no es un secreto: está impresa, se fotocopia, se
   deja en porterías. Y lo que hay al otro lado son las respuestas del
   formulario, que en una ficha de caracterización incluyen fecha de nacimiento,
   comuna, identidad de género, autorreconocimiento étnico, situación de víctima
   y discapacidad. Con el documento suelto esto sería un buscador de personas,
   así que va siempre con el correo.

   Es opcional a propósito: si alguien es nuevo, el formulario sigue igual. Un
   atajo que no encuentra nada no puede bloquear un registro. */
function TraerMisDatos({ slug, campos, onEncontrado }) {
  /* Con el código o con documento y correo. Empieza en el código porque es una
     sola casilla y no pide ningún dato personal. */
  const [modo, setModo] = useState('codigo');
  const [codigo, setCodigo] = useState('');
  const [doc, setDoc] = useState('');
  const [correo, setCorreo] = useState('');
  const [buscando, setBuscando] = useState(false);
  const [resultado, setResultado] = useState(null);

  /* Si el formulario no pregunta nada, no hay nada que prellenar. */
  if (!campos?.length) return null;

  const listo = modo === 'codigo'
    ? codigo.trim().length >= 4
    : Boolean(doc.trim() && correo.includes('@'));

  const buscar = async () => {
    if (!listo || buscando) return;
    setBuscando(true);
    try {
      const llave = modo === 'codigo'
        ? { codigo: codigo.trim() }
        : { documento: doc.trim(), email: correo.trim() };
      const r = await eventosApi.prellenarRegistro(slug, llave);
      setResultado(r);
      if (r.encontrado) onEncontrado?.(r);
    } catch {
      /* Incluye el 429 del limitador. Se trata como «no encontrado»: el
         registro tiene que poder seguir aunque esto falle. */
      setResultado({ encontrado: false });
    } finally { setBuscando(false); }
  };

  const alPulsarEnter = (e) => { if (e.key === 'Enter') { e.preventDefault(); buscar(); } };

  /* Cuántos campos se rellenaron de verdad.
   *
   * Se cuenta lo que trae valor, no las claves: una respuesta guardada vacía
   * —o una casilla múltiple sin nada marcado— viaja igual y contarla haría
   * prometer un relleno que no se ve por ningún lado. Nombre y correo cuentan
   * como uno cada uno: son dos campos menos que teclear. */
  const conValor = (v) => !(v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length));
  const rellenados = resultado?.encontrado
    ? Object.values(resultado.respuestas || {}).filter(conValor).length
      + (conValor(resultado.nombre) ? 1 : 0)
      + (conValor(resultado.email) ? 1 : 0)
    : 0;

  return (
    <div className="ancho rounded-2xl border border-border bg-surface-2/40 px-4 py-3 space-y-2">
      <label className="label text-xs">
        ¿Ya te registraste antes? <span className="text-text-3 font-normal">(opcional)</span>
      </label>

      {/* Las dos formas, a la vista. Escondida detrás de un enlace, la segunda
          no la encuentra quien perdió el correo — que es justo quien la
          necesita. */}
      <div className="flex gap-1.5">
        {[['codigo', 'Con el código de mi boleta'], ['documento', 'Con mi documento']].map(([id, texto]) => (
          <button key={id} type="button" onClick={() => { setModo(id); setResultado(null); }}
            className={`px-2.5 py-1 rounded-full text-[11px] border transition-colors
              ${modo === id ? 'chip-marca-activo text-text-1' : 'border-border text-text-3 hover:text-text-1'}`}>
            {texto}
          </button>
        ))}
      </div>

      {modo === 'codigo' ? (
        <div className="flex gap-2">
          <input value={codigo} onChange={e => setCodigo(e.target.value.toUpperCase())}
            onKeyDown={alPulsarEnter} autoComplete="off" spellCheck={false}
            aria-label="Código de tu boleta anterior"
            className="input-form flex-1 min-w-0 font-mono tracking-widest"
            placeholder="Código de tu boleta" />
          <button type="button" onClick={buscar} disabled={buscando || !listo}
            className="btn-secondary btn-sm flex-shrink-0 disabled:opacity-40">
            {buscando ? 'Buscando…' : 'Traer mis datos'}
          </button>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="grid sm:grid-cols-2 gap-2">
            <input value={doc} onChange={e => setDoc(e.target.value)}
              onKeyDown={alPulsarEnter} inputMode="numeric" autoComplete="off"
              aria-label="Tu número de documento"
              className="input-form min-w-0" placeholder="Tu número de documento" />
            <input value={correo} onChange={e => setCorreo(e.target.value)}
              onKeyDown={alPulsarEnter} type="email" autoComplete="email"
              aria-label="El correo con el que te registraste"
              className="input-form min-w-0" placeholder="Con qué correo te registraste" />
          </div>
          <button type="button" onClick={buscar} disabled={buscando || !listo}
            className="btn-secondary btn-sm disabled:opacity-40">
            {buscando ? 'Buscando…' : 'Traer mis datos'}
          </button>
          {/* Se dice por qué se piden los dos. Sin explicación, pedir dos datos
              donde antes bastaba uno se lee como un trámite de más. */}
          <p className="text-[11px] text-text-3">
            Pedimos los dos para que nadie más pueda traer tus datos con sólo tu número de cédula.
          </p>
        </div>
      )}

      {resultado && (
        resultado.encontrado ? (
          /* Dice lo que HIZO, y nada más.
           *
           * Llevaba pegada detrás la lista de lo que faltaba, que es lo mismo
           * que dice la barra de progreso tres centímetros más arriba. Dos
           * sitios contando lo mismo es cómo se llegó al muro de cuarenta
           * etiquetas: se acorta uno y el otro sigue creciendo.
           *
           * Y de los dos, éste era el peor: se calcula en el momento de buscar
           * y ahí se queda. Quien rellenaba tres campos seguía leyendo que le
           * faltaban treinta y ocho. La barra sí se recalcula con lo escrito.
           *
           * Queda el número de lo rellenado porque algo tiene que confirmar
           * que el botón funcionó — sin ninguna respuesta, quien lo pulsó no
           * sabe si pasó algo. Cuántos campos se llenaron es la respuesta
           * corta a esa pregunta, y no la repite nadie más. */
          <p className="text-[11px] text-success">
            {rellenados === 0
              ? 'Te encontramos, pero no había respuestas guardadas que traer.'
              : `Listo, rellenamos ${rellenados} ${rellenados === 1 ? 'dato' : 'datos'} que ya sabíamos.`}
          </p>
        ) : (
          /* No se dice cuál de las dos cosas falló, ni si esa persona existe:
             distinguirlo es lo que haría útil ir probando. */
          <p className="text-[11px] text-text-3">
            No encontramos un registro con eso. Sigue y llena el formulario normalmente.
          </p>
        )
      )}
    </div>
  );
}

/* Hub interactivo conectado dentro de la página oficial del evento:
 * muestra mapa 3D/2D, torneos, plazoleta gastronómica, programa, rueda B2B y app visitante
 * justo debajo de la boletería para que todo el evento esté unido en un solo lugar. */
function ModulosDelEventoHub({ evento, slug }) {
  const mods = Array.isArray(evento?.page_json?.modulos) ? evento.page_json.modulos : [];
  const esSofa = esEventoDemo(slug || evento?.slug);
  const tieneMapa = Boolean(evento?.page_json?.mapa || mods.includes('mapa') || esSofa);
  const tieneTorneos = Boolean(evento?.tiene_torneo || mods.includes('torneos') || esSofa);
  const tieneGastro = Boolean(mods.includes('gastronomia') || evento?.page_json?.escalaGastro || esSofa);
  const tieneAgenda = Boolean(evento?.tiene_espacio || evento?.tiene_agenda || mods.includes('agenda') || esSofa);
  const tieneRueda = Boolean(evento?.tiene_networking || mods.includes('networking') || esSofa);

  const tarjetas = [
    tieneMapa && {
      id: 'mapa',
      etiqueta: 'Recinto interactivo',
      titulo: 'Mapa 3D con Avatar y Mapa 2D',
      desc: 'Camina por el recinto con tu GestBot, desbloquea Paradas en los stands o toca el plano 2D para ver qué hay en cada lugar.',
      cta: 'Abrir mapa',
      to: `/explorar/${slug}/mapa`,
      destacada: true,
    },
    tieneTorneos && {
      id: 'torneo',
      etiqueta: 'Competencias',
      titulo: 'Torneos y Arena en vivo',
      desc: 'Consulta llaves actualizadas, resultados en tiempo real, equipos inscritos y ubicación de la arena.',
      cta: 'Ver torneos',
      to: `/explorar/${slug}/torneo`,
    },
    tieneGastro && {
      id: 'gastronomia',
      etiqueta: 'Sin hacer fila',
      titulo: 'Plazoleta Gastronómica POS',
      desc: 'Explora los locales abiertos, pide desde tu celular y retira en barra mostrando tu código QR.',
      cta: 'Pedir comida',
      to: `/explorar/${slug}/gastronomia`,
    },
    tieneAgenda && {
      id: 'agenda',
      etiqueta: 'Cronograma',
      titulo: 'Programa y Agenda',
      desc: 'Revisa charlas, pasarelas, talleres y guarda tus actividades favoritas para organizar tu visita.',
      cta: 'Ver programa',
      to: `/explorar/${slug}/agenda`,
    },
    tieneRueda && {
      id: 'rueda',
      etiqueta: 'Networking',
      titulo: 'Rueda de Negocios B2B',
      desc: 'Conoce las empresas y mesas participantes, consulta horarios libres y conecta tu tarjeta QR.',
      cta: 'Ver mesas B2B',
      to: `/explorar/${slug}/rueda`,
    },
  ].filter(Boolean);

  if (tarjetas.length <= 1) return null;

  return (
    <section className="mt-12 max-w-[1440px] mx-auto space-y-5" aria-label="Experiencias dentro del evento">
      <div className="space-y-1">
        <p className="text-[12px] font-bold uppercase tracking-widest text-[#FFDB65]">
          Dentro del evento
        </p>
        <h2 className="text-2xl sm:text-3xl font-bold font-display tracking-tight text-text-1">
          Explora todo lo que pasa en {evento.titulo}
        </h2>
        <p className="text-[15px] text-text-2">
          Todas las zonas, actividades y servicios del recinto conectados en una sola plataforma.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {tarjetas.map((item) => (
          <Link
            key={item.id}
            to={item.to}
            className={`group rounded-3xl border p-5 flex flex-col justify-between gap-4 transition-all hover:scale-[1.01] ${
              item.destacada
                ? 'border-[#FFDB65]/60 bg-gradient-to-br from-[#FFDB65]/15 via-surface to-surface shadow-lg'
                : 'border-border-2 bg-surface/80 hover:border-[#FFDB65]/50'
            }`}
          >
            <div className="space-y-2">
              <span className={`inline-block rounded-full px-3 py-0.5 text-[11px] font-bold uppercase tracking-wider ${
                item.destacada
                  ? 'bg-[#FFDB65] text-[#141417]'
                  : 'bg-surface-2 text-text-2'
              }`}>
                {item.etiqueta}
              </span>
              <h3 className="text-[18px] font-bold text-text-1 leading-snug group-hover:text-[#FFDB65] transition-colors">
                {item.titulo}
              </h3>
              <p className="text-[13.5px] text-text-2 leading-relaxed">
                {item.desc}
              </p>
            </div>
            <span className={`inline-flex items-center justify-center rounded-2xl px-4 py-2.5 text-[13.5px] font-bold transition-colors ${
              item.destacada
                ? 'bg-[#FFDB65] text-[#141417]'
                : 'border border-border-2 bg-bg text-text-1 group-hover:border-[#FFDB65] group-hover:text-[#FFDB65]'
            }`}>
              {item.cta}
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
