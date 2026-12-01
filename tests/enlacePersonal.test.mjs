/* Enlace personal de invitación a una entrada privada (?inv=<token>).
 * El servidor firma y resuelve; aquí se comprueba que la página lo use.
 * Correr: node --test tests/ */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const sinComentarios = (f) => readFileSync(f, 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
const pagina = sinComentarios('src/pages/public/EventoPublicoPage.jsx');
const api = sinComentarios('src/api/eventos.js');
const panel = sinComentarios('src/pages/events/tabs/TicketsTab.jsx');

test('la página lee ?inv y se lo pasa al servidor', () => {
  assert.match(pagina, /const invToken = params\.get\('inv'\) \|\| '';/);
  assert.match(pagina, /eventosApi\.publicoBySlug\(slug, undefined, invToken \|\| undefined\)/);
  assert.match(pagina, /\}, \[slug, invToken\]\);/);
});

test('con invitación la respuesta no se comparte con la de otros', () => {
  assert.match(api, /\.\.\.\(inv \? \{ inv \} : \{\}\)/);
  assert.match(api, /return data\.session \|\| inv \? pedir\(\) : compartida\(/);
});

test('el registro manda la invitación y fija el correo', () => {
  assert.match(pagina, /\.\.\.\(invitacion \? \{ invitacion: invitacion\.token \} : \{\}\)/);
  assert.match(pagina, /return invitacion \? \{ \.\.\.base, email: invitacion\.email \} : base;/);
  assert.match(pagina, /readOnly=\{Boolean\(invitacion\)\}/);
  // Sólo para la entrada de la invitación, no para cualquier otra del evento.
  assert.match(pagina, /evento\.invitacion\.ticket_type_id === reservaTipo\.id/);
});

test('el panel ofrece el enlace de cada invitado', () => {
  assert.match(panel, /const url = \(token\) => `\$\{base\}\/explorar\/\$\{slug\}\?inv=\$\{token\}`;/);
  assert.match(panel, /<EnlacesPersonales enlaces=\{enlaces\} slug=\{slug\} \/>/);
  assert.match(panel, /recibir\(await ticketsApi\.leerAcceso\(eventoId, ticketId\)\)/);
});

test('con el enlace, la entrada privada no va en la lista de boletas, sólo en el aviso', () => {
  const bloques = sinComentarios('src/pages/events/editor/blocks.jsx');
  assert.match(bloques, /const privadaInvitada = evento\.invitacion\?\.ticket_type_id;/);
  assert.match(bloques, /\.filter\(t => t\.activo && t\.id !== privadaInvitada\)/);
  // El aviso la sigue encontrando: sale de evento.ticket_types, no de la lista pintada.
  assert.match(pagina, /tipo=\{\(evento\.ticket_types \|\| \[\]\)\.find\(x => x\.id === evento\.invitacion\?\.ticket_type_id\)\}/);
});
