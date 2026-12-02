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

/* `pendiente` es la que enseña el aviso (puede venir sin `url_vista_previa`,
 * del estado). `pedir()` es `GET …/html/pendiente` → `{ pendiente }`.
 *
 * Devuelve `{ url, hash, pendiente }`: `hash` es el de la pendiente cuya
 * vista previa se va a abrir (el que luego se manda al confirmar) y
 * `pendiente` la versión fresca, por si cambió entre tanto. */
export async function vistaDeLaPendiente(pendiente, pedir) {
  if (!pendiente?.hash) throw new ErrorPendiente('No hay ninguna publicación pendiente.');
  if (pendiente.url_vista_previa) {
    return { url: pendiente.url_vista_previa, hash: pendiente.hash, pendiente };
  }
  const r = await pedir();
  const fresca = r?.pendiente || null;
  if (!fresca?.hash) throw new ErrorPendiente('La petición de publicar ya no existe.');
  if (!fresca.url_vista_previa) {
    throw new ErrorPendiente('No se pudo obtener la vista previa de lo que pidió tu agente. No se puede publicar sin verla.');
  }
  return { url: fresca.url_vista_previa, hash: fresca.hash, pendiente: fresca };
}

/* ¿Se puede confirmar ya? Sólo si se vio la vista previa de ESTA pendiente. */
export const puedeConfirmarPendiente = (pendiente, hashVisto) =>
  Boolean(pendiente?.hash) && pendiente.hash === hashVisto;
