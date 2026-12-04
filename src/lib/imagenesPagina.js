/* Las imágenes con nombre de la página HTML (`page_json.imagenes_pagina`).
   Las mismas reglas que `imagenesDePagina` en el backend (lib/datosPagina.js). */
export const TIPOS_IMAGEN = ['image/png', 'image/jpeg', 'image/webp'];
export const MAX_IMAGENES = 40;
export const MAX_BYTES_IMAGEN = 8 * 1024 * 1024;

/* «Mano Izq.png» → «mano-izq». Devuelve '' si no queda nada válido. */
export function nombreDeImagen(texto) {
  const n = String(texto || '')
    .replace(/\.(png|jpe?g|webp)$/i, '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().trim()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return /^[a-z0-9][a-z0-9_-]{0,39}$/.test(n) ? n : '';
}

export function conImagen(lista, nombre, url) {
  const base = Array.isArray(lista) ? lista.filter(x => x && x.nombre !== nombre) : [];
  return [...base, { nombre, url }];
}

export function sinImagen(lista, nombre) {
  return (Array.isArray(lista) ? lista : []).filter(x => x && x.nombre !== nombre);
}
