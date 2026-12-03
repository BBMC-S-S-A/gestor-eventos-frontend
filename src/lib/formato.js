/* GESTEK — Números y dinero con el formato de Colombia (es-CO).

   Había tres formas de pintar un precio: `toLocaleString()` sin locale (que
   en un navegador en inglés pone «80,000»), plantillas `$${n}` e
   `Intl.NumberFormat` con opciones distintas en cada pantalla. Y cuando el
   dato no llegaba salía «$NaN» o «undefined».

   Aquí un valor ausente o no numérico da el respaldo ('—' por defecto), nunca
   NaN. Los pesos van sin decimales y las demás monedas con los suyos. */

const LOCALE = 'es-CO';
export const SIN_DATO = '—';

const cache = new Map();
function formateador(opciones) {
  const clave = JSON.stringify(opciones);
  if (!cache.has(clave)) cache.set(clave, new Intl.NumberFormat(LOCALE, opciones));
  return cache.get(clave);
}

/* Número o null. Acepta texto numérico ("80000", "80000.50") porque la API
   devuelve los DECIMAL de MySQL como texto. */
export function aNumero(valor) {
  if (valor === null || valor === undefined || valor === '' || typeof valor === 'boolean') return null;
  const n = typeof valor === 'number' ? valor : Number(String(valor).trim());
  return Number.isFinite(n) ? n : null;
}

/* «$ 80.000» · «US$ 25,50». COP sin decimales salvo que se pidan. */
export function fmtMoneda(valor, moneda = 'COP', { decimales, respaldo = SIN_DATO } = {}) {
  const n = aNumero(valor);
  if (n === null) return respaldo;
  const codigo = String(moneda || 'COP').toUpperCase();
  const d = decimales ?? (codigo === 'COP' || codigo === 'CLP' ? 0 : undefined);
  try {
    return formateador({
      style: 'currency',
      currency: codigo,
      ...(d !== undefined ? { minimumFractionDigits: d, maximumFractionDigits: d } : {}),
    }).format(n);
  } catch {
    // Código de moneda que Intl no acepta: el número con su código, mejor que nada.
    return `${fmtNumero(n, { decimales: d ?? 2 })} ${codigo}`;
  }
}

/* «1.234.567» · «12,5» */
export function fmtNumero(valor, { decimales, respaldo = SIN_DATO } = {}) {
  const n = aNumero(valor);
  if (n === null) return respaldo;
  return formateador(decimales !== undefined
    ? { minimumFractionDigits: decimales, maximumFractionDigits: decimales }
    : { maximumFractionDigits: 2 }).format(n);
}

/* «12,4%». Recibe el porcentaje (12.4), no la fracción (0.124). */
export function fmtPorcentaje(valor, { decimales = 1, respaldo = SIN_DATO } = {}) {
  const n = aNumero(valor);
  if (n === null) return respaldo;
  return formateador({ style: 'percent', minimumFractionDigits: 0, maximumFractionDigits: decimales }).format(n / 100);
}

/* «65,4 M» · «4,2 K» — para KPI donde no cabe la cifra entera. */
export function fmtCompacto(valor, { respaldo = SIN_DATO } = {}) {
  const n = aNumero(valor);
  if (n === null) return respaldo;
  return formateador({ notation: 'compact', maximumFractionDigits: 1 }).format(n);
}
