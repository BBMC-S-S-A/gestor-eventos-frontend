/* Formato de las cifras de los casos de éxito (es-CO). */

export const fmtNum = (n) => new Intl.NumberFormat('es-CO').format(Number(n) || 0);

export function fmtFecha(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });
}

const COLOR_OK = /^#[0-9a-f]{3,8}$/i;
/* Sólo un hex válido llega al style: el color viene de datos del evento. */
export const colorSeguro = (c, def) => (COLOR_OK.test(String(c || '')) ? c : def);
