/* Busca `clave` en un catálogo (BLOCKS, ELEMENTOS…) sólo entre sus claves
 * PROPIAS. `BLOCKS['constructor']`, `BLOCKS['toString']` o
 * `BLOCKS['__proto__']` devuelven cosas del prototipo de Object —truthy y sin
 * `Preview`— y React lanzaba «Element type is invalid» al pintarlas, tumbando
 * la landing pública entera. Un tipo que no es propio del catálogo se trata
 * como desconocido: `null`, y quien llama lo omite. */
export function propio(catalogo, clave) {
  if (typeof clave !== 'string' || !catalogo || typeof catalogo !== 'object') return null;
  if (!Object.prototype.hasOwnProperty.call(catalogo, clave)) return null;
  const v = catalogo[clave];
  return v && typeof v === 'object' ? v : null;
}

/* Igual que `propio`, pero además exige que la entrada tenga un componente
 * en `campo` (p. ej. `Preview`) para poder pintarla. */
export function propioConComponente(catalogo, clave, campo) {
  const v = propio(catalogo, clave);
  if (!v) return null;
  const C = v[campo];
  /* Componente de función, de clase, o envuelto (memo/lazy/forwardRef son objetos con $$typeof). */
  return (typeof C === 'function' || (C && typeof C === 'object' && C.$$typeof)) ? v : null;
}

/* Como `propio`, pero devuelve el valor sea del tipo que sea (un componente,
 * un texto…). Para tablas como ESPECIALES o EMBED_ALIAS, que se consultan con
 * un trozo de la URL: `/embed/x/constructor` no debe dar `Object`. */
export function valorPropio(tabla, clave) {
  if (typeof clave !== 'string' || !tabla || typeof tabla !== 'object') return undefined;
  return Object.prototype.hasOwnProperty.call(tabla, clave) ? tabla[clave] : undefined;
}
