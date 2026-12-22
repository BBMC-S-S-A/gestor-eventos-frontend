/* src/lib/esEventoDemo.js
 * Guarda estricta para separar el evento de demostración local (sofa-demo-2026)
 * de cualquier evento real en producción cuyo slug pueda contener "sofa". */

export const SLUG_EVENTO_DEMO = 'sofa-demo-2026';

export function esEventoDemo(slug) {
  return String(slug || '').trim().toLowerCase() === SLUG_EVENTO_DEMO;
}

export function permiteSimulacionDemo(slug) {
  return Boolean(esEventoDemo(slug) && import.meta.env.DEV);
}
