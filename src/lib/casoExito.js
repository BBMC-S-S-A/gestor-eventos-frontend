/* Formato de las cifras de los casos de éxito (es-CO). */

export const fmtNum = (n) => new Intl.NumberFormat('es-CO').format(Number(n) || 0);

/* Una cifra de tarjeta: las curadas por soporte llegan como texto («Más de
   5.000») y se muestran tal cual; las de boletas llegan como número. */
export const valorDeCifra = (x) => (typeof x?.valor === 'string'
  ? x.valor
  : (x?.formato === 'porcentaje' ? `${fmtNum(x?.valor)}%` : fmtNum(x?.valor)));

export function fmtFecha(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });
}

const COLOR_OK = /^#[0-9a-f]{3,8}$/i;
/* Sólo un hex válido llega al style: el color viene de datos del evento. */
export const colorSeguro = (c, def) => (COLOR_OK.test(String(c || '')) ? c : def);

/* ── Texto ⇄ campos del relato (editor de soporte) ───────────────────────
   Se escribe en cajas de texto simples y el servidor sanea y recorta:
   · lista:     una línea por elemento.
   · cifras:    «valor | etiqueta», una por línea  (Más de 5.000 | asistentes).
   · secciones: «## Título» y debajo un elemento por línea. */
const lineas = (t) => String(t || '').split('\n').map(l => l.trim()).filter(Boolean);

export const listaATexto = (a) => (Array.isArray(a) ? a : []).join('\n');
export const textoALista = lineas;

export const cifrasATexto = (a) => (Array.isArray(a) ? a : []).map(c => `${c.valor} | ${c.etiqueta}`).join('\n');
export const textoACifras = (t) => lineas(t).map(l => {
  const i = l.indexOf('|');
  return i < 0 ? null : { valor: l.slice(0, i).trim(), etiqueta: l.slice(i + 1).trim() };
}).filter(c => c && c.valor && c.etiqueta);

export const seccionesATexto = (a) => (Array.isArray(a) ? a : [])
  .map(s => `## ${s.titulo}\n${(s.items || []).join('\n')}`).join('\n\n');
export const textoASecciones = (t) => {
  const out = [];
  for (const l of lineas(t)) {
    if (l.startsWith('##')) out.push({ titulo: l.replace(/^#+\s*/, ''), items: [] });
    else if (out.length) out[out.length - 1].items.push(l);
  }
  return out.filter(s => s.titulo && s.items.length);
};
