/* La publicación que pidió el agente (MCP): qué se enseña en «Ver vista
 * previa» y qué se confirma en «Publicar».
 *
 * La regla: se confirma LO QUE SE VIO. La vista previa del aviso es la de la
 * PENDIENTE (firmada con su hash), nunca la del borrador: si fueran distintas,
 * un agente podría dejar pendiente un HTML malicioso, guardar uno inocente como
 * borrador y conseguir que el dueño apruebe el primero mirando el segundo.
 *
 * Por eso aquí NO existe camino hacia `vistaPreviaHtml` (que firma el
 * borrador). Si no hay URL de la pendiente, es un error, y «Publicar» sigue
 * deshabilitado. */

export class ErrorPendiente extends Error {}

/* La fecha de la petición: el backend manda `solicitada_en`; `pedido_en` era
   el nombre provisional de la especificación. */
export const fechaDePendiente = (p) => p?.solicitada_en || p?.pedido_en || null;

/* ¿La URL firmada de la pendiente sigue valiendo? El token dura 30 minutos
 * (`expira_en`). Sin `expira_en` no se sabe, y se trata como caducada: con el
 * editor abierto mucho rato, abrir una URL vieja daba un 404 y aun así
 * habilitaba «Publicar» sin haber visto nada (NR4). `margenMs` deja tiempo
 * para que la pestaña cargue antes de que caduque. */
export const MARGEN_CADUCIDAD_MS = 60 * 1000;
export function urlVigente(p, ahora = Date.now(), margenMs = MARGEN_CADUCIDAD_MS) {
  if (!p?.url_vista_previa || !p.expira_en) return false;
  const t = Date.parse(p.expira_en);
  return Number.isFinite(t) && t - margenMs > ahora;
}

/* `pendiente` es la que enseña el aviso (puede venir sin `url_vista_previa`,
 * del estado). `pedir()` es `GET …/html/pendiente` → `{ pendiente }`.
 *
 * Si la URL que trae falta o ya caducó (o va a caducar), se pide una fresca.
 *
 * Devuelve `{ url, hash, pendiente }`: `hash` es el de la pendiente cuya
 * vista previa se va a abrir (el que luego se manda al confirmar) y
 * `pendiente` la versión fresca, por si cambió entre tanto. */
export async function vistaDeLaPendiente(pendiente, pedir, { ahora = Date.now() } = {}) {
  if (!pendiente?.hash) throw new ErrorPendiente('No hay ninguna publicación pendiente.');
  if (urlVigente(pendiente, ahora)) {
    return { url: pendiente.url_vista_previa, hash: pendiente.hash, pendiente };
  }
  const r = await pedir();
  const fresca = r?.pendiente || null;
  if (!fresca?.hash) throw new ErrorPendiente('La petición de publicar ya no existe.');
  if (!fresca.url_vista_previa) {
    throw new ErrorPendiente('No se pudo obtener la vista previa de lo que pidió tu agente. No se puede publicar sin verla.');
  }
  /* Recién firmada no debería venir caducada; si viene (reloj del equipo muy
     desfasado o servidor raro), mejor no dar por vista una URL muerta. Sin
     `expira_en` se acepta: el servidor la acaba de firmar. */
  if (fresca.expira_en && !urlVigente(fresca, ahora, 0)) {
    throw new ErrorPendiente('La vista previa que dio el servidor ya caducó. Revisa la hora de tu equipo y vuelve a intentarlo.');
  }
  return { url: fresca.url_vista_previa, hash: fresca.hash, pendiente: fresca };
}

/* ── «La vista previa cargó» ───────────────────────────────────────────
 *
 * «Publicar» no se habilita al pulsar «Ver vista previa», sino cuando la
 * pestaña de la vista previa (`/vista-previa/:token`, misma app) confirma que
 * el servidor aceptó el token y le dio los datos. Lo avisa por un
 * BroadcastChannel, que sólo oyen las pestañas del MISMO origen: la página
 * del agente vive en un iframe con origen opaco y no lo puede fingir.
 *
 * Si la URL es de otro origen (o no hay BroadcastChannel), no hay manera de
 * oír a esa pestaña y se vuelve a lo mínimo: basta con haber abierto una URL
 * vigente. */
export const CANAL_VISTA_PREVIA = 'gestek-vista-previa';

export function tokenDeVistaPrevia(url) {
  try {
    const u = new URL(url, 'http://x.invalid');
    const m = u.pathname.match(/\/vista-previa\/([^/]+)\/?$/);
    return m ? decodeURIComponent(m[1]) : null;
  } catch { return null; }
}

/* ¿Se puede esperar el aviso de carga de esta URL desde este origen? */
export function sePuedeOirLaCarga(url, origen = globalThis.location?.origin, BC = globalThis.BroadcastChannel) {
  if (typeof BC !== 'function' || !origen || !tokenDeVistaPrevia(url)) return false;
  try { return new URL(url, origen).origin === origen; } catch { return false; }
}

function abrirCanal(BC = globalThis.BroadcastChannel) {
  try { return typeof BC === 'function' ? new BC(CANAL_VISTA_PREVIA) : null; } catch { return null; }
}

/* Lo llama la pestaña de la vista previa cuando el servidor aceptó el token. */
export function avisarVistaCargada(token, BC) {
  const c = abrirCanal(BC);
  if (!c || !token) return;
  try { c.postMessage({ gestek: 'vista-previa-cargada', token: String(token) }); } finally { c.close(); }
}

/* Lo usa el editor: `alCargar(token)` por cada vista previa que cargó.
   Devuelve la función que deja de escuchar. */
export function escucharVistasCargadas(alCargar, BC) {
  const c = abrirCanal(BC);
  if (!c) return () => {};
  c.onmessage = (e) => {
    const d = e?.data;
    if (d && d.gestek === 'vista-previa-cargada' && typeof d.token === 'string') alCargar(d.token);
  };
  return () => c.close();
}

/* ¿Se puede confirmar ya? Sólo si se vio la vista previa de ESTA pendiente. */
export const puedeConfirmarPendiente = (pendiente, hashVisto) =>
  Boolean(pendiente?.hash) && pendiente.hash === hashVisto;
