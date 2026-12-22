/* src/lib/perspectivaActiva.js
 * Perspectiva / rol activo para separar de forma realista las vistas de
 * Organizador, Visitante, Personal de acceso, Expositor, Local de comida y Jurado. */

const KEY = 'gestek-perspectiva-activa';
export const EVENTO_PERSPECTIVA = 'gestek:perspectiva-cambio';

export function detectarPerspectivaPorRuta(pathname = '') {
  if (pathname.includes('/puerta')) return 'puerta';
  if (pathname.includes('/cocina')) return 'cocina';
  if (pathname.includes('/stand')) return 'stand';
  if (pathname.includes('/jurado')) return 'jurado';
  if (/^\/e\/[^/]+(\/)?$/.test(pathname) || pathname.startsWith('/mis-boletas') || pathname.startsWith('/mi-cadena') || pathname.startsWith('/app/explorar')) {
    return 'visitante';
  }
  if (
    pathname.startsWith('/eventos')
    || pathname.startsWith('/inicio')
    || pathname.startsWith('/modulos')
    || pathname.startsWith('/gestbot')
    || pathname.startsWith('/ajustes')
  ) {
    return 'admin';
  }
  return null;
}

export function leerPerspectiva(pathname = '') {
  const porRuta = detectarPerspectivaPorRuta(pathname);
  if (porRuta) return porRuta;
  try {
    return localStorage.getItem(KEY) || 'admin';
  } catch {
    return 'admin';
  }
}

export function guardarPerspectiva(id) {
  try {
    localStorage.setItem(KEY, id);
  } catch {
    /* modo privado sin almacenamiento */
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(EVENTO_PERSPECTIVA, { detail: id }));
  }
}
