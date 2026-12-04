/* El evento público de un slug, pedido UNA vez por visita a sus páginas.
 *
 * La barra del marco, la marca de agua y la página de Espacio necesitan el
 * mismo `GET /eventos/publicos/slug/:slug` (el tema vive en su `page_json`).
 * Sin esto eran tres peticiones iguales por pantalla. Se guarda la promesa, no
 * el resultado, para que dos componentes que piden a la vez compartan la
 * misma; y caduca pronto (60 s) porque el organizador puede publicar un tema
 * nuevo y quien recarga no debería ver el viejo. Un fallo no se guarda. */

import { eventosApi } from '../api/eventos.js';

const CADUCA_MS = 60_000;
const cache = new Map();

export function eventoPublico(slug) {
  const k = String(slug || '');
  const hit = cache.get(k);
  if (hit && Date.now() - hit.t < CADUCA_MS) return hit.p;
  const p = eventosApi.publicoBySlug(k).then(d => d.evento).catch((e) => { cache.delete(k); throw e; });
  cache.set(k, { p, t: Date.now() });
  return p;
}

/* Para pruebas. */
export const _vaciarCache = () => cache.clear();
