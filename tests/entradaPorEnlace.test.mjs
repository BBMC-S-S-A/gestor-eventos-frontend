/* Entradas que no salen en la página, pero se reparten por enlace
 * (`?entrada=<firma>`). El servidor firma y resuelve; aquí se comprueba que
 * la página, el embed y el panel lo usen.
 * Correr: node --test tests/ */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const sinComentarios = (f) => readFileSync(f, 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');
const pagina = sinComentarios('src/pages/public/EventoPublicoPage.jsx');
const api = sinComentarios('src/api/eventos.js');
const panel = sinComentarios('src/pages/events/tabs/TicketsTab.jsx');
const embed = sinComentarios('src/pages/public/EmbedPage.jsx');
const bloques = sinComentarios('src/pages/events/editor/blocks.jsx');

test('idEnlace lee la entrada que abrió el enlace', async () => {
  const { idEnlace } = await import('../src/lib/invitacion.js');
  assert.equal(idEnlace({ enlace_entrada: { ticket_type_id: 'a' } }), 'a');
  assert.equal(idEnlace({}), null);
  assert.equal(idEnlace(null), null);
});

test('la página lee ?entrada, se lo pasa al servidor y no comparte la respuesta', () => {
  assert.match(pagina, /const entradaToken = params\.get\('entrada'\) \|\| '';/);
  assert.match(api, /\.\.\.\(entrada \? \{ entrada \} : \{\}\)/);
  assert.match(api, /data\.session \|\| inv \|\| entrada \? pedir\(\)/);
});

test('con el enlace, el formulario de esa entrada se abre solo una vez', () => {
  assert.match(pagina, /if \(abiertoPorEnlace\.current \|\| !evento \|\| evento\.cancelado\) return;/);
  assert.match(pagina, /\.find\(x => x\.id === idEnlace\(evento\)\)/);
  assert.match(pagina, /<AvisoEnlaceEntrada/);
});

test('la escondida del enlace va en su aviso, no en la lista de boletas', () => {
  assert.match(bloques, /\.filter\(t => !\(t\.id === idEnlace\(evento\) && t\.visible_publico === false\)\)/);
});

test('el embed también abre la entrada del enlace', () => {
  assert.match(embed, /eventosApi\.publicoBySlug\(slug, seccion, undefined, entradaParam \|\| undefined\)/);
  assert.match(embed, /boletaParam \|\| evento\?\.enlace_entrada\?\.ticket_type_id/);
});

test('el panel ofrece copiar el enlace directo de las entradas sin lista', () => {
  assert.match(panel, /const url = `\$\{base\}\/explorar\/\$\{slug\}\?entrada=\$\{token\}`;/);
  assert.match(panel, /\{!restringida && enlaceEntrada && \(/);
  assert.match(panel, /setEnlaceEntrada\(d\.enlace_entrada \|\| null\);/);
});
