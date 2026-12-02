/* Saneador de enlaces e imágenes que vienen de datos del organizador.
 *
 * La marca de la cuenta (`profiles.branding`) y las redes del evento se pintan
 * en las páginas públicas dentro de `<a href>` e `<img src>`. React 18 sólo
 * avisa de un `javascript:` en un href, no lo bloquea: si un valor así llega
 * a la base, es XSS almacenado en la página de cada visitante.
 *
 * El backend ya valida esas claves al guardar (PATCH /me). Esto es la segunda
 * barrera, para datos antiguos o que entraron por otro camino: lo que no sea
 * http(s) no se pinta.
 */

/* Devuelve la URL si es http(s), o null. Un dominio escrito sin esquema
   (`miweb.co/x`) se completa con `https://`: antes acababa en un enlace
   relativo roto dentro de la propia página. */
export function enlaceSeguro(url) {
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
  return enlaceSeguro(u);
}

/* Instagram: el backend guarda `https://instagram.com/usuario`, pero hay
   marcas antiguas con `@usuario` o `usuario`. Esas se convierten en la URL
   del perfil; cualquier otra cosa pasa por `enlaceSeguro`. */
export function enlaceInstagram(valor) {
  if (typeof valor !== 'string') return null;
  const v = valor.trim();
  const usuario = v.replace(/^@/, '');
  if (/^[a-z0-9._]{1,30}$/i.test(usuario)) return `https://instagram.com/${usuario}`;
  return enlaceSeguro(v);
}
