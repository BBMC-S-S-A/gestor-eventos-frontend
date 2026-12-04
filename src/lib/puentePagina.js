/* El contrato entre la página hecha por una IA (un iframe aislado) y GESTEK.
 *
 * La página PIDE por postMessage; el host DECIDE. Este archivo es la parte
 * pura de esa decisión: qué mensajes se aceptan, a dónde lleva cada destino y
 * qué boleta abre un «registrar». Sin React y sin navegador, para poder
 * probarlo con `node --test`.
 *
 * Las listas son copia literal de las del backend (`lib/paginaHtml.js`), que
 * las publica en `GET /eventos/publicos/pagina-html/contrato`. Si se separan,
 * una página válida para el servidor pediría cosas que aquí se ignoran en
 * silencio. Lo vigila `tests/puentePagina.test.mjs` contra la copia guardada
 * en `tests/__fixtures__/contratoPagina.json` (se actualiza a mano cuando
 * cambie el contrato). */

export const VERSION_PUENTE = 2;
export const ACCIONES = ['lista', 'altura', 'final', 'registrar', 'inscribir', 'abrir', 'ir', 'datos', 'externo'];
export const DESTINOS = ['agenda', 'mapa', 'mi-entrada', 'rueda', 'rueda-inscribirse', 'ranking', 'legal', 'torneos', 'networking', 'conectar', 'explorar', 'panel'];
export const EVENTOS_HOST = ['contexto', 'datos', 'registrado'];
export const SECCIONES = ['evento', 'boletas', 'agenda', 'speakers', 'expositores', 'recompensas', 'torneos', 'plano'];

/* Las acciones que abren algo en la página de GESTEK (o una pestaña nueva,
   `externo`). Sólo se aceptan con un gesto real del visitante (ver
   `PaginaHtmlPropia`). */
export const ACCIONES_DE_UI = ['registrar', 'inscribir', 'abrir', 'externo'];

/* El sandbox del iframe. Igual al de la CSP que manda el backend
   (`cabecerasPagina`): sólo `allow-scripts`. Sin `allow-same-origin`, sin
   `allow-top-navigation*`, sin `allow-forms` (un formulario no se envía: la
   página usa botones y los formularios de verdad los pinta GESTEK) y sin
   `allow-popups`: la página no puede abrir ventanas (`window.open`,
   `target="_blank"`), que servían para sacar datos o imitar un inicio de
   sesión. Los enlaces a otras webs los abre el host con la acción `externo`. */
export const SANDBOX = 'allow-scripts';

/* Lo más largo que se acepta en una URL de `externo`. */
export const URL_MAX = 2048;

export const ALTO_MIN = 200;
export const ALTO_MAX = 40000;

/* Vigía del alto, del lado del host. Una página con `100vh` (o `h-screen`)
 * dentro del iframe crece cada vez que el host le da más alto: el puente del
 * backend lo detecta y se congela, pero cada interacción lo reactiva y la
 * página crece otro tramo por clic.
 *
 * Aquí se cuentan los TRAMOS desbocados: una racha de `saltos` subidas
 * seguidas de más de `salto` px cada una (o `seguidas` subidas de cualquier
 * tamaño). El primer tramo se tolera (el puente ya se congeló); se permite UNA
 * reactivación, y al segundo tramo el alto queda topado para siempre: lo que
 * suba de ahí se ignora y lo que baje se acepta.
 *
 * Los umbrales van un poco por debajo de los del puente (5 saltos de más de
 * 500 px o 50 subidas, y la que lo dispara ya no se manda), para que el host
 * cuente el primer tramo justo cuando el puente se congela.
 *
 * `vigiaAltura()` → `(alto) => alto a aplicar | null` (null = no cambiar). */
export function vigiaAltura({ salto = 500, saltos = 4, seguidas = 45, tramosPermitidos = 2 } = {}) {
  let ultimo = 0;
  let grandes = 0;
  let subidas = 0;
  let tramos = 0;
  let tope = null;
  return (alto) => {
    if (!Number.isFinite(alto)) return null;
    if (tope != null) {
      if (alto > tope) return null;
      ultimo = alto;
      return alto;
    }
    if (ultimo && alto > ultimo) {
      subidas += 1;
      grandes = alto - ultimo > salto ? grandes + 1 : 0;
      if (grandes >= saltos || subidas >= seguidas) {
        tramos += 1;
        grandes = 0; subidas = 0;
        if (tramos >= tramosPermitidos) { tope = ultimo; return null; }
      }
    } else if (alto < ultimo) {
      grandes = 0; subidas = 0;
    }
    ultimo = alto;
    return alto;
  };
}

const esId = (v) => typeof v === 'string' && v.length >= 1 && v.length <= 64;
const esEntero = (v) => typeof v === 'number' && Number.isInteger(v);
const enRango = (v, min, max) => typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max;

/* Un mensaje que llega del iframe → `{accion, payload}` limpio, o `null`.
 *
 * Todo lo que llega del iframe es NO confiable: el HTML lo escribió un tercero
 * (una IA, el organizador) y además el iframe puede navegarse a sí mismo a
 * cualquier sitio. Por eso se valida tipo, longitud y rango de cada campo, y
 * lo que sobra no pasa: el payload se rehace con lo que se reconoce. */
export function validarMensaje(d) {
  if (!d || typeof d !== 'object' || d.gestek !== true) return null;
  const accion = d.accion;
  if (typeof accion !== 'string' || !ACCIONES.includes(accion)) return null;

  switch (accion) {
    case 'lista':
      return { accion, payload: {} };
    /* A pantalla completa: la página llegó (o dejó de estar) al final de su scroll. */
    case 'final':
      return { accion, payload: { al_final: d.al_final === true } };
    case 'altura': {
      const alto = Number(d.alto);
      if (!enRango(alto, ALTO_MIN, ALTO_MAX)) return null;
      return { accion, payload: { alto: Math.round(alto) } };
    }
    case 'registrar': {
      const payload = {};
      if (d.boleta != null && d.boleta !== '') {
        if (!esId(d.boleta)) return null;
        payload.boleta = d.boleta;
      }
      if (d.cantidad != null) {
        if (!esEntero(d.cantidad) || d.cantidad < 1 || d.cantidad > 10) return null;
        payload.cantidad = d.cantidad;
      }
      /* La silla elegida en el plano de la página. Se comprueba contra el plano
         PÚBLICO antes de retenerla (ver EventoPublicoPage). */
      if (d.espacio != null && d.espacio !== '') {
        if (!esId(d.espacio)) return null;
        payload.espacio = d.espacio;
      }
      return { accion, payload };
    }
    case 'inscribir':
      if (!esId(d.sesion)) return null;
      return { accion, payload: { sesion: d.sesion } };
    case 'abrir':
      if (typeof d.destino !== 'string' || !DESTINOS.includes(d.destino)) return null;
      return { accion, payload: { destino: d.destino } };
    case 'ir':
      if (!enRango(d.y, 0, ALTO_MAX)) return null;
      return { accion, payload: { y: d.y } };
    case 'datos':
      if (d.seccion == null || d.seccion === '') return { accion, payload: {} };
      if (typeof d.seccion !== 'string' || !SECCIONES.includes(d.seccion)) return null;
      return { accion, payload: { seccion: d.seccion } };
    case 'externo': {
      const url = urlExterna(d.url);
      return url ? { accion, payload: { url } } : null;
    }
    default:
      return null;
  }
}

/* Una URL de `externo` → su forma normalizada, o `null`. Sólo `http(s)`
   absolutas, sin usuario ni contraseña (`https://gestek@evil`), y de largo
   acotado. */
export function urlExterna(v) {
  if (typeof v !== 'string' || v.length === 0 || v.length > URL_MAX) return null;
  let u;
  try { u = new URL(v); } catch { return null; }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  if (u.username || u.password) return null;
  return u.href;
}

/* El `hash` de la página padre que se le pasa a la página en `contexto`. Se
   filtra con la misma regla que el servidor (`contextoCompleto`): sólo
   `#nombre-corto`. Así nunca viaja al iframe un token que otra ruta hubiera
   dejado en el fragmento (`#access_token=…`). */
export const HASH_VALIDO = /^#?[\w-]{0,64}$/;
export function hashSeguro(h) {
  return typeof h === 'string' && HASH_VALIDO.test(h) ? h : '';
}

/* Los campos del mensaje `contexto` (y de `GESTEK.contexto`): los mismos que
   el backend (`CONTEXTO_POR_DEFECTO` y la lista blanca del puente en
   lib/paginaHtml.js). Sin `vista_previa`, a propósito: la página no debe
   saber si está en vista previa (se porta igual en los dos sitios). El host
   sí lo sabe, pero no lo manda. */
export const CAMPOS_CONTEXTO = ['tema', 'idioma', 'invitado', 'hash', 'alto_vista', 'desde_explorador', 'pantalla_completa'];
const CONTEXTO_BASE = { tema: 'oscuro', idioma: 'es', invitado: false, hash: '', alto_vista: 800, desde_explorador: false, pantalla_completa: false };

/* El contexto que el host manda al iframe: sólo `CAMPOS_CONTEXTO`, con el
   `hash` filtrado. Cualquier otra clave que venga (p. ej. `vista_previa`) se
   descarta aquí, antes de salir. */
export function contextoParaPagina(contexto, altoVista) {
  const c = {};
  for (const k of CAMPOS_CONTEXTO) {
    c[k] = contexto && Object.prototype.hasOwnProperty.call(contexto, k) ? contexto[k] : CONTEXTO_BASE[k];
  }
  if (Number.isFinite(altoVista) && altoVista > 0) c.alto_vista = altoVista;
  c.hash = hashSeguro(c.hash);
  return c;
}

/* A dónde lleva cada destino. Rutas que ya existen en `App.jsx`.
 *
 * `mi-entrada` usa el código de la boleta que este navegador ya conoce (el que
 * se guarda al reservar). Ese código se usa AQUÍ, en el host: nunca se manda
 * al iframe, porque con él se ve el QR de la entrada. Sin código: con sesión,
 * `/mis-boletas`; sin sesión, `/verificar`, donde se busca la boleta con el
 * código del correo (`/mis-boletas` exige cuenta y mandaba al visitante
 * anónimo al login). */
export function rutaDeDestino(slug, destino, codigoGuardado, { conSesion = false } = {}) {
  if (!DESTINOS.includes(destino)) return null;
  const base = `/explorar/${encodeURIComponent(slug)}`;
  if (destino === 'mi-entrada') {
    if (codigoGuardado) return `/mi-ticket/${encodeURIComponent(codigoGuardado)}`;
    return conSesion ? '/mis-boletas' : '/verificar';
  }
  if (destino === 'rueda-inscribirse') return `${base}/rueda/inscribirse`;
  /* Los dos botones de GESTEK en la barra de una landing a pantalla completa. */
  if (destino === 'explorar') return conSesion ? '/app/explorar' : '/explorar';
  if (destino === 'panel') return conSesion ? '/inicio' : '/login';
  return `${base}/${destino}`;
}

const DISPONIBLE = ['disponible', 'pocas'];

/* Qué hacer con un «registrar» de la página.
 *
 * Sólo se busca en `boletas` —las PÚBLICAS de `GESTEK.evento.boletas`—. Antes
 * se buscaba en todos los tipos activos del evento, y una página podía abrir
 * el formulario de una boleta oculta, privada o de lista de correos con sólo
 * conocer su id.
 *
 *   con id, y existe y está a la venta  → { boleta }
 *   con id, agotada y con lista de espera → { listaEspera: boleta }
 *   con id que no está (privada, ausente) o no se vende → null
 *   sin id: la de la invitación (`opciones.invitacion`, la pone el host) o la
 *   única disponible → { boleta }; si no, → { bajarA: 'boletas-de-la-pagina' } */
export function resolverBoleta(boletas, id, opciones = {}) {
  const lista = Array.isArray(boletas) ? boletas : [];
  if (id != null && id !== '') {
    const b = lista.find(x => x && x.id === id);
    if (!b) return null;
    if (DISPONIBLE.includes(b.estado)) return { boleta: b };
    if (b.estado === 'agotada' && b.lista_espera) return { listaEspera: b };
    return null;
  }
  if (opciones.invitacion) return { boleta: opciones.invitacion };
  const disponibles = lista.filter(b => b && DISPONIBLE.includes(b.estado));
  if (disponibles.length === 1) return { boleta: disponibles[0] };
  return { bajarA: 'boletas-de-la-pagina' };
}

/* Límite de acciones de UI: como mucho `max` en `ventanaMs`. Devuelve una
   función que dice si la siguiente se deja pasar. */
export function limitador(max = 5, ventanaMs = 10000, ahora = () => Date.now()) {
  let marcas = [];
  return () => {
    const t = ahora();
    marcas = marcas.filter(m => t - m < ventanaMs);
    if (marcas.length >= max) return false;
    marcas.push(t);
    return true;
  };
}

/* Agrupa y espacia las peticiones de datos frescos que pide la página
 * (`GESTEK.datos()`): como mucho UNA en vuelo y UNA cada `intervaloMs`. Lo que
 * llega mientras tanto se contesta con la última copia (o nada, si aún no
 * hay: la página ya tiene los datos inyectados). Sin esto, un
 * `setInterval(GESTEK.datos, 10)` en la página hacía que cada visitante
 * agotara el límite por IP de la API —y en un recinto detrás de una sola NAT,
 * dejaba sin página a todos—.
 *
 *   pedir()            → promesa con los datos frescos (o null).
 *   entregar(v, fresca) → se llama con lo fresco o con la copia.
 *
 * Devuelve `solicitar(forzar?)`, que dice qué hizo: 'pedida', 'copia' o
 * 'en-vuelo'. `forzar` salta el espaciado (tras una reserva), pero no la
 * regla de una en vuelo: si hay una, se repite al terminar. */
export function agrupador(pedir, entregar, { intervaloMs = 5000, ahora = () => Date.now() } = {}) {
  let enVuelo = false;
  let ultima = -Infinity;
  let copia;
  let repetir = false;

  const lanzar = () => {
    enVuelo = true;
    ultima = ahora();
    Promise.resolve()
      .then(pedir)
      .then(
        (v) => { if (v != null) { copia = v; entregar(v, true); } },
        () => { if (copia !== undefined) entregar(copia, false); },
      )
      .finally(() => {
        enVuelo = false;
        if (repetir) { repetir = false; lanzar(); }
      });
  };

  return function solicitar(forzar = false) {
    if (enVuelo) { if (forzar) repetir = true; return 'en-vuelo'; }
    if (!forzar && ahora() - ultima < intervaloMs) {
      if (copia !== undefined) entregar(copia, false);
      return 'copia';
    }
    lanzar();
    return 'pedida';
  };
}

/* La hora a la que caduca una vista previa, «HH:MM» en hora local. */
export function horaDeCaducidad(expiraEn) {
  const d = new Date(typeof expiraEn === 'number' && expiraEn < 1e12 ? expiraEn * 1000 : expiraEn);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
