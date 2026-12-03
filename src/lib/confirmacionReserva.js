/* Qué puede enseñar la confirmación de `/reservar`.
 *
 * Cuando el servidor reconoce a alguien que ya estaba registrado en esa boleta
 * (`ya_estaba`), NO devuelve el código: quien repite el registro puede ser
 * cualquiera que sepa el nombre y el correo de otra persona. Responde
 * `{ ticket: null, ya_estaba: true, reenviada: true, mensaje }` y reenvía la
 * boleta al correo registrado (backend, D-04). Sólo vuelve el código si la
 * sesión es de ese mismo correo.
 *
 * Sin código no hay boleta que enseñar: una tarjeta con un QR de una cadena
 * vacía, un enlace a `/mi-ticket/undefined`, una entrada descargable sin código
 * o sub-eventos que se inscriben con `codigo: undefined` parecen válidos y no
 * sirven. En ese caso la confirmación dice sólo lo que dijo el servidor. */

export const MENSAJE_YA_ESTABA = 'Ya estabas registrado. Te reenviamos tu boleta a tu correo.';

export function sinBoletaQueMostrar(ticket) {
  if (!ticket) return true;
  return Boolean(ticket.yaEstaba) && !ticket.codigo;
}
