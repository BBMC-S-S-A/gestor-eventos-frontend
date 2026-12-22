/* src/lib/eventoActivo.js
 * Estado compartido del evento (proyecto) activo del organizador entre TopBar,
 * Sidebar, Dashboard (/inicio) y EventWorkspace (/eventos/:id). */

export const CLAVE_EVENTO_ACTIVO = 'gestek-evento-activo-id';
export const EVENTO_ACTIVO_CAMBIO = 'gestek:evento-activo';

export function leerEventoActivoId() {
  try {
    return localStorage.getItem(CLAVE_EVENTO_ACTIVO) || '';
  } catch {
    return '';
  }
}

export function guardarEventoActivoId(id) {
  const limpio = id ? String(id) : '';
  try {
    if (limpio) localStorage.setItem(CLAVE_EVENTO_ACTIVO, limpio);
    else localStorage.removeItem(CLAVE_EVENTO_ACTIVO);
  } catch { /* almacenamiento no disponible */ }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(EVENTO_ACTIVO_CAMBIO, { detail: limpio }));
  }
}

export function elegirEventoActivo(lista = [], idPreferido = '') {
  if (!Array.isArray(lista) || lista.length === 0) return null;
  const objetivo = idPreferido || leerEventoActivoId();
  if (objetivo) {
    const exacto = lista.find((e) => String(e.id) === String(objetivo));
    if (exacto) return exacto;
  }
  return lista.find((e) => ['publicado', 'en_curso'].includes(e.estado)) || lista[0] || null;
}
