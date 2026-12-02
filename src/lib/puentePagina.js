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
export const ACCIONES = ['lista', 'altura', 'registrar', 'inscribir', 'abrir', 'ir', 'datos'];
export const DESTINOS = ['agenda', 'mapa', 'mi-entrada', 'rueda', 'rueda-inscribirse', 'ranking', 'legal', 'torneos', 'networking', 'conectar'];
export const EVENTOS_HOST = ['contexto', 'datos', 'registrado'];
export const SECCIONES = ['evento', 'boletas', 'agenda', 'speakers', 'expositores', 'recompensas', 'torneos'];

/* Las acciones que abren algo en la página de GESTEK. Sólo se aceptan con un
   gesto real del visitante (ver `PaginaHtmlPropia`). */
export const ACCIONES_DE_UI = ['registrar', 'inscribir', 'abrir'];

export const ALTO_MIN = 200;
export const ALTO_MAX = 40000;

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
    default:
      return null;
  }
}

/* A dónde lleva cada destino. Rutas que ya existen en `App.jsx`.
 *
 * `mi-entrada` usa el código de la boleta que este navegador ya conoce (el que
 * se guarda al reservar). Ese código se usa AQUÍ, en el host: nunca se manda
 * al iframe, porque con él se ve el QR de la entrada. */
export function rutaDeDestino(slug, destino, codigoGuardado) {
  if (!DESTINOS.includes(destino)) return null;
  const base = `/explorar/${encodeURIComponent(slug)}`;
  if (destino === 'mi-entrada') {
    return codigoGuardado ? `/mi-ticket/${encodeURIComponent(codigoGuardado)}` : '/mis-boletas';
  }
  if (destino === 'rueda-inscribirse') return `${base}/rueda/inscribirse`;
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

/* La hora a la que caduca una vista previa, «HH:MM» en hora local. */
export function horaDeCaducidad(expiraEn) {
  const d = new Date(typeof expiraEn === 'number' && expiraEn < 1e12 ? expiraEn * 1000 : expiraEn);
  if (Number.isNaN(d.getTime())) return '';
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
