/* El `href` de un enlace que pinta el editor (bloques y elementos del lienzo).
 *
 * Los `link`/`url` de los bloques y del lienzo los escribe el dueño, pero
 * también pueden llegar por el agente (MCP) o por otros caminos que no validan
 * el `canvas` (H1). React 18 no bloquea `javascript:` en un `href`; la CSP del
 * `index.html` lo para hoy, pero no debe ser la única barrera. Aquí se deja
 * pasar sólo:
 *   - `https:`, `http:` (con host), `mailto:` y `tel:`;
 *   - `#ancla`;
 *   - una ruta relativa (`/explorar/…`, `agenda`, `./x`, `?q=1`).
 * Cualquier otra cosa (`javascript:`, `data:`, `vbscript:`, `//otro.sitio`,
 * caracteres de control que el navegador se come…) → `null`: sin enlace.
 */

export const ESQUEMAS_PERMITIDOS = ['https:', 'http:', 'mailto:', 'tel:'];
const MAX_ENLACE = 2048;

export function enlaceSeguro(valor) {
  if (typeof valor !== 'string') return null;
  const s = valor.trim();
  if (!s || s.length > MAX_ENLACE) return null;
  /* El navegador quita tabuladores y saltos de línea dentro de la URL
     (`java\tscript:` es `javascript:`) y los demás controles no tienen nada
     que hacer en un enlace: fuera. */
  if (/[\u0000-\u001F\u007F]/.test(s)) return null;
  /* `\` cuenta como `/` en las URL http: `/\otro.sitio` sería de otro origen. */
  if (s.includes('\\')) return null;
  if (s.startsWith('#')) return s;
  if (s.startsWith('//')) return null;               // relativa al esquema: otro sitio
  const esquema = /^([a-z][a-z0-9+.-]*):/i.exec(s);
  if (esquema) {
    const proto = `${esquema[1].toLowerCase()}:`;
    if (!ESQUEMAS_PERMITIDOS.includes(proto)) return null;
    if (proto === 'http:' || proto === 'https:') {
      try {
        const u = new URL(s);
        if (!u.hostname) return null;
      } catch { return null; }
    }
    return s;
  }
  /* Sin esquema: ruta relativa. Un `:` antes del primer `/`, `?` o `#` lo
     leería el navegador como esquema: no es una ruta. */
  const primerTramo = s.split(/[/?#]/, 1)[0];
  if (primerTramo.includes(':')) return null;
  return s;
}

/* ¿Abre fuera (pestaña nueva)? Sólo para http(s). */
export function enlaceExterno(href) {
  return typeof href === 'string' && /^https?:/i.test(href);
}

/* ── Marca de la cuenta y redes (páginas públicas) ─────────────────────────
 * Para enlaces que SIEMPRE apuntan a otra web (sitio de la empresa, redes):
 * sólo http(s). Un dominio escrito sin esquema (`miweb.co/x`) se completa con
 * `https://`; con `enlaceSeguro` quedaría como ruta relativa rota dentro de la
 * propia página. El backend ya valida estas claves al guardar (PATCH /me); esto
 * es la segunda barrera para datos antiguos o que entraron por otro camino. */
export function enlaceWeb(url) {
  if (typeof url !== 'string') return null;
  let u = url.trim();
  if (!u || u.length > 2000) return null;
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(?:[/?#]|$)/i.test(u)) u = `https://${u}`;
  try {
    const parsed = new URL(u);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:' ? parsed.href : null;
  } catch {
    return null;
  }
}

/* Para `<img src>`: http(s), una imagen base64 incrustada o una ruta del
   propio sitio (`/archivos/...`, sin esquema, así que no ejecuta nada). */
export function imagenSegura(url) {
  if (typeof url !== 'string') return null;
  const u = url.trim();
  if (/^data:image\/(png|jpe?g|webp|gif|avif);base64,/i.test(u)) return u;
  if (/^\/(?![/\\])[^\s]*$/.test(u)) return u;
  return enlaceWeb(u);
}

/* Instagram: el backend guarda `https://instagram.com/usuario`, pero hay
   marcas antiguas con `@usuario` o `usuario`. Esas se convierten en la URL
   del perfil; cualquier otra cosa pasa por `enlaceWeb`. */
export function enlaceInstagram(valor) {
  if (typeof valor !== 'string') return null;
  const v = valor.trim();
  const usuario = v.replace(/^@/, '');
  if (/^[a-z0-9._]{1,30}$/i.test(usuario)) return `https://instagram.com/${usuario}`;
  return enlaceWeb(v);
}
