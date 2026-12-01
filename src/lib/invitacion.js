/* Las entradas que abre el enlace personal de un invitado.
 *
 * Desde el 1 de diciembre de 2026 hay UN enlace por invitado (por organizador
 * y correo), que puede abrir varias entradas: el servidor las manda en
 * `evento.invitacion.ticket_type_ids`. `ticket_type_id` es la forma de antes,
 * de una sola, y se sigue leyendo. */
/* La entrada que abre el enlace de una entrada (`?entrada=`), o null. A
 * diferencia de la invitación, no es personal: lo usa quien lo tenga. */
export function idEnlace(evento) {
  return evento?.enlace_entrada?.ticket_type_id || null;
}

export function idsInvitados(evento) {
  const inv = evento?.invitacion;
  if (!inv) return [];
  if (Array.isArray(inv.ticket_type_ids)) return inv.ticket_type_ids;
  return inv.ticket_type_id ? [inv.ticket_type_id] : [];
}
