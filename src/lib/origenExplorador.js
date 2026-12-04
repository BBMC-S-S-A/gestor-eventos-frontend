/* ¿Esta persona llegó al evento desde el explorador de GESTEK?
 *
 * El enlace «Explorar eventos» / «Volver a explorar» solo tiene sentido para
 * quien venía de la vitrina de GESTEK: con un enlace directo (WhatsApp, el
 * correo, la web del organizador) no hay nada a lo que volver, y ese botón
 * saca de la página del evento hacia un sitio que la persona nunca pidió.
 * Es un INVARIANTE del tema: el organizador no puede forzarlo.
 *
 * La señal es el `state` de la navegación (react-router): lo pone la tarjeta del
 * explorador al hacer clic y viaja por los enlaces internos del evento (barra,
 * secciones). Un enlace pegado en la barra de direcciones no lo trae; recargar la
 * página SÍ lo conserva (es del historial, no del almacenamiento), así que no
 * hay nada que limpiar ni nada que quede pegado entre visitas. */

import { useLocation } from 'react-router-dom';

export const ESTADO_EXPLORADOR = Object.freeze({ desdeExplorador: true });

/* Pura, para poder probarla sin router. */
export const vinoDelExplorador = (state) => state?.desdeExplorador === true;

export function useDesdeExplorador() {
  const { state } = useLocation();
  return vinoDelExplorador(state);
}

/* Las props de un `<Link>` interno del evento: arrastra la señal si la hay. */
export const arrastrarOrigen = (desde) => (desde ? { state: ESTADO_EXPLORADOR } : {});
