/* Lógica pura de la cadena de casos y de la landing inmersiva del caso.
   Sin React ni DOM: se prueba con `node --test`.

   Regla de datos: TODO sale de la lista curada por soporte
   (`GET /eventos/publicos/casos`) y del caso curado (`caso.cifras`). Aquí no
   hay casos, cifras ni textos de ningún evento. */

/* ── Ruta del caso ─────────────────────────────────────────────────────────
   Se reutiliza `/casos/:slug`: ya existe, es compartible y la ruta vieja no
   queda huérfana. Volver a la cadena es `/#casos`. */
export const rutaDelCaso = (slug) => `/casos/${encodeURIComponent(String(slug || ''))}`;
export const RUTA_CADENA = '/#casos';
export const ANCLA_CADENA = 'casos';

/* ── Cifras «Más de X» que cuentan hacia arriba ────────────────────────────
   Entrada: el texto curado («Más de 5.000», «Más de 1.000», «Más de 70»).
   Salida: prefijo, número entero y sufijo, o null si no hay número que contar
   (entonces se muestra el texto tal cual, sin animar). El separador de miles
   es el punto de es-CO; un decimal con coma se respeta. */
export function leerCifra(valor) {
  const texto = String(valor ?? '').trim();
  const m = /^(.*?)(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d+))?(.*)$/.exec(texto);
  if (!m) return null;
  const entero = Number(m[2].replace(/\./g, ''));
  const decimales = m[3] ? m[3].length : 0;
  const numero = decimales ? Number(`${entero}.${m[3]}`) : entero;
  if (!Number.isFinite(numero)) return null;
  return { prefijo: m[1].trim(), numero, decimales, sufijo: m[4].trim(), original: texto };
}

const NF = new Intl.NumberFormat('es-CO');
export const formatoNumero = (n, decimales = 0) => (decimales
  ? new Intl.NumberFormat('es-CO', { minimumFractionDigits: decimales, maximumFractionDigits: decimales }).format(n)
  : NF.format(Math.round(n)));

export const suave = (t) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

/* El número a pintar con un progreso 0..1. Con 1 devuelve EXACTAMENTE el
   texto curado: lo que cuenta nunca puede terminar en otra cifra. */
export function numeroAnimado(cifra, progreso) {
  if (!cifra) return '';
  if (progreso >= 1) return formatoNumero(cifra.numero, cifra.decimales);
  return formatoNumero(cifra.numero * suave(progreso), cifra.decimales);
}

/* Las cifras de la landing del caso: SÓLO las curadas (`caso.cifras`). Nunca
   las métricas de las boletas de la plataforma, que pueden contradecir el
   relato (un evento con cuatro boletas de prueba no «tuvo 4 asistentes»). */
export function cifrasCuradas(caso) {
  const lista = Array.isArray(caso?.cifras) ? caso.cifras : [];
  return lista
    .filter(c => c && String(c.valor ?? '').trim() && String(c.etiqueta ?? '').trim())
    .map(c => ({ valor: String(c.valor).trim(), etiqueta: String(c.etiqueta).trim(), cifra: leerCifra(c.valor) }));
}

/* ── Escalonado de aparición ───────────────────────────────────────────── */
export const retraso = (i, paso = 80, tope = 640) => Math.min(tope, Math.max(0, i) * paso);

/* ── Paleta del caso a partir del branding del evento ───────────────────── */
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
export const hexSeguro = (c, def) => (HEX.test(String(c || '')) ? String(c) : def);

function rgbDe(hex) {
  let h = hex.slice(1);
  if (h.length === 3) h = h.split('').map(x => x + x).join('');
  return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16));
}
export function luminancia(hex) {
  const [r, g, b] = rgbDe(hex).map(v => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function paletaDelCaso(branding) {
  const primario = hexSeguro(branding?.primary, '#C9A227');
  const fondo = hexSeguro(branding?.bg, '#0B0F1A');
  const acento = hexSeguro(branding?.accent, primario);
  const oscuro = luminancia(fondo) < 0.4;
  return {
    primario, fondo, acento, oscuro,
    texto: oscuro ? '#F5F2EA' : '#14171F',
    suave: oscuro ? 'rgba(245,242,234,.72)' : 'rgba(20,23,31,.72)',
  };
}

/* ── La cadena: qué eslabones hay y dónde van ──────────────────────────────
   Se alternan eslabones de frente y de canto (como en un cable real). Los
   casos y el cierre van de frente. Con N casos: [relleno × extremos] +
   N casos + cierre + [relleno × extremos]. Un eslabón de canto entre cada dos
   de frente.

   Un eslabón j que pasa por el hueco del eslabón i queda a una distancia
       d = Li/2 + Lj/2 − ti − tj
   de él (largos Li, Lj y grosores ti, tj). Esa es la única geometría. */
export const TIPOS = {
  relleno: { largo: 88, ancho: 52, grueso: 10 },
  caso: { largo: 236, ancho: 156, grueso: 17 },
  cierre: { largo: 168, ancho: 108, grueso: 12 },
};

export const MAX_CASOS_EN_CADENA = 8;

export function planearCadena(casos, { extremos = 2 } = {}) {
  const lista = (Array.isArray(casos) ? casos : [])
    .filter(c => c && c.slug)
    .slice(0, MAX_CASOS_EN_CADENA);
  if (!lista.length) return [];
  const deFrente = [
    ...Array.from({ length: extremos }, () => ({ tipo: 'relleno' })),
    ...lista.map((c, i) => ({ tipo: 'caso', caso: c, indice: i })),
    { tipo: 'cierre' },
    ...Array.from({ length: extremos }, () => ({ tipo: 'relleno' })),
  ];
  const eslabones = [];
  deFrente.forEach((e, k) => {
    if (k > 0) eslabones.push({ tipo: 'relleno', canto: true });
    eslabones.push({ ...e, canto: false });
  });
  return eslabones.map((e, i) => ({ ...e, i, ...TIPOS[e.tipo] }));
}

/* Posición del centro de cada eslabón a lo largo del eje (0 = el primero) y
   largo total, en píxeles sin escalar. */
export function colocarCadena(eslabones) {
  let pos = 0;
  const centros = eslabones.map((e, i) => {
    if (i > 0) {
      const a = eslabones[i - 1];
      pos += a.largo / 2 + e.largo / 2 - a.grueso - e.grueso;
    }
    return pos;
  });
  if (!eslabones.length) return { centros: [], total: 0, desde: 0 };
  const desde = centros[0] - eslabones[0].largo / 2;
  const hasta = centros[centros.length - 1] + eslabones[eslabones.length - 1].largo / 2;
  /* Se devuelven centros relativos al borde de arranque. */
  return { centros: centros.map(c => c - desde), total: hasta - desde, desde };
}

/* Escala para que la cadena quepa en el espacio disponible (nunca crece). */
export const escalaParaCaber = (total, disponible) => (total > 0 && disponible > 0
  ? Math.min(1, Math.max(0.25, disponible / total)) : 1);

/* Giro de cada eslabón en grados alrededor del eje de la cadena. De frente 0;
   «de canto» no es 90° exactos (ahí el anillo se vuelve una raya y la cadena
   parece cortada, sobre todo quieta) sino 68°, más un vaivén suave y
   desfasado (sólo si hay movimiento). Es el único cálculo por fotograma. */
export const GIRO_CANTO = 68;
export function giroDelEslabon({ canto, i }, t, amplitud = 11) {
  const base = canto ? GIRO_CANTO : 0;
  if (!amplitud) return base;
  return base + Math.sin(t / 1700 + i * 0.7) * amplitud;
}

/* Inclinación de toda la escena según el puntero (-1..1 en cada eje). */
export const inclinacion = (px, py, max = 9) => ({
  ry: Math.max(-1, Math.min(1, px)) * max,
  rx: Math.max(-1, Math.min(1, py)) * -max * 0.6,
});

/* ¿Hay que animar? Una sola decisión, la misma para todo. */
export const sinMovimiento = (win) => {
  try { return !!win?.matchMedia?.('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
};

/* Texto de la ficha de un eslabón-caso (título, lugar y año de la lista curada). */
export function fichaDelCaso(c) {
  const lugar = c?.ciudad || c?.location_nombre || '';
  const d = c?.fecha_inicio ? new Date(c.fecha_inicio) : null;
  const anio = d && !Number.isNaN(d.getTime()) ? String(d.getUTCFullYear()) : '';
  return { titulo: c?.titulo || '', lugar, anio, linea: [lugar, anio].filter(Boolean).join(' · ') };
}
