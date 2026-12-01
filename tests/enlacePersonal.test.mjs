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
  assert.match(pagina, /eventosApi\.publicoBySlug\(slug, undefined, invToken \|\| undefined, entradaToken \|\| undefined\)/);
  assert.match(pagina, /\}, \[slug, invToken, entradaToken\]\);/);
});

test('con invitación la respuesta no se comparte con la de otros', () => {
  assert.match(api, /\.\.\.\(inv \? \{ inv \} : \{\}\)/);
  assert.match(api, /return data\.session \|\| inv \|\| entrada \? pedir\(\) : compartida\(/);
});

test('el registro manda la invitación y fija el correo', () => {
  assert.match(pagina, /\.\.\.\(invitacion \? \{ invitacion: invitacion\.token \} : \{\}\)/);
  assert.match(pagina, /return invitacion \? \{ \.\.\.base, email: invitacion\.email \} : base;/);
  assert.match(pagina, /readOnly=\{Boolean\(invitacion\)\}/);
  // Sólo para la entrada de la invitación, no para cualquier otra del evento.
  assert.match(pagina, /idsInvitados\(evento\)\.includes\(reservaTipo\.id\)/);
});

test('el panel ofrece el enlace de cada invitado', () => {
  assert.match(panel, /const url = \(token\) => `\$\{base\}\/explorar\/\$\{slug\}\/invitacion\?inv=\$\{token\}`;/);
  assert.match(panel, /<EnlacesPersonales enlaces=\{enlaces\} slug=\{slug\} \/>/);
  assert.match(panel, /recibir\(await ticketsApi\.leerAcceso\(eventoId, ticketId\)\)/);
});

test('con el enlace, la entrada privada no va en la lista de boletas, sólo en el aviso', () => {
  const bloques = sinComentarios('src/pages/events/editor/blocks.jsx');
  assert.match(bloques, /const invitadas = idsInvitados\(evento\);/);
  assert.match(bloques, /\.filter\(t => t\.activo && !invitadas\.includes\(t\.id\)\)/);
  // El aviso la sigue encontrando: sale de evento.ticket_types, no de la lista pintada.
  assert.match(pagina, /tipos=\{\(evento\.ticket_types \|\| \[\]\)\.filter\(x => idsInvitados\(evento\)\.includes\(x\.id\)\)\}/);
});

/* ── Un enlace por invitado ─────────────────────────────────────────── */
test('idsInvitados lee la forma nueva (varias) y la de antes (una)', async () => {
  const { idsInvitados } = await import('../src/lib/invitacion.js');
  assert.deepEqual(idsInvitados({ invitacion: { ticket_type_ids: ['a', 'b'], ticket_type_id: 'a' } }), ['a', 'b']);
  assert.deepEqual(idsInvitados({ invitacion: { ticket_type_id: 'a' } }), ['a']);
  assert.deepEqual(idsInvitados({}), []);
});

test('el aviso lista todas las entradas, cada una con su botón', () => {
  assert.match(pagina, /tipos=\{\(evento\.ticket_types \|\| \[\]\)\.filter\(x => idsInvitados\(evento\)\.includes\(x\.id\)\)\}/);
  assert.match(pagina, /\{tipos\.map\(t => \(/);
  assert.match(pagina, /onClick=\{\(\) => onRegistrarme\(t\)\}/);
});

test('«Tus invitaciones» existe y salta directo cuando hay un solo evento', () => {
  const app = readFileSync('src/App.jsx', 'utf8');
  assert.match(app, /<Route path="\/explorar\/:slug\/invitacion" element=\{<InvitacionesPage \/>\} \/>/);
  const hub = sinComentarios('src/pages/public/InvitacionesPage.jsx');
  assert.match(hub, /eventosApi\.invitaciones\(slug, inv\)/);
  assert.match(hub, /if \(d\.invitaciones\?\.length === 1\) \{/);
  assert.match(hub, /navigate\(`\/explorar\/\$\{d\.invitaciones\[0\]\.slug\}\?inv=\$\{encodeURIComponent\(inv\)\}`, \{ replace: true \}\)/);
});
