/* GESTEK — ¿Hay contenido escondido a los lados de una fila con scroll?

   Lo usa <Tabs> para poner la máscara de degradado sólo en el lado por el
   que queda algo. Sin la máscara, la última pestaña cortada parecía el final
   de la lista (UI-05/UI-07) y nadie hacía scroll.

   Es puro para poder probarlo sin navegador. Devuelve 'ninguno', 'inicio',
   'fin' o 'ambos'. `tolerancia` absorbe el medio píxel que dejan los zooms
   y los scrollLeft fraccionarios de Safari. */
export function desbordeDe({ scrollLeft = 0, scrollWidth = 0, clientWidth = 0 } = {}, tolerancia = 2) {
  if (scrollWidth - clientWidth <= tolerancia) return 'ninguno';
  // En RTL el navegador da scrollLeft negativo: se mira la distancia, no el signo.
  const desdeInicio = Math.abs(scrollLeft);
  const hastaFin = scrollWidth - clientWidth - desdeInicio;
  const antes = desdeInicio > tolerancia;
  const despues = hastaFin > tolerancia;
  if (antes && despues) return 'ambos';
  if (antes) return 'inicio';
  if (despues) return 'fin';
  return 'ninguno';
}

/* El scrollLeft que deja un elemento hijo entero a la vista dentro de su
   fila, con un margen para que no quede pegado a la máscara. Si ya se ve,
   no se mueve (devuelve el mismo scrollLeft). */
export function scrollParaVer({ scrollLeft, clientWidth }, { offsetLeft, offsetWidth }, margen = 32) {
  const izq = offsetLeft - margen;
  const der = offsetLeft + offsetWidth + margen;
  if (izq < scrollLeft) return Math.max(0, izq);
  if (der > scrollLeft + clientWidth) return der - clientWidth;
  return scrollLeft;
}
