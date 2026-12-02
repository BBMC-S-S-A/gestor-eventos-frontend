/* Informe de QA del 1 de diciembre: «Guardar cambios» pisaba el acceso y la
 * importación aceptaba correos repetidos. Correr: node --test tests/ */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const tab = readFileSync('src/pages/events/tabs/TicketsTab.jsx', 'utf8');
const imp = readFileSync('src/pages/events/workspace/asistentes/ImportarAsistentes.jsx', 'utf8');

test('al editar, «Guardar cambios» no manda la visibilidad', () => {
  assert.match(tab, /\.\.\.\(initial\?\.id \? \{\} : \{ visible_publico: form\.visible_publico \}\)/);
  assert.doesNotMatch(tab, /^\s*visible_publico\s*: form\.visible_publico,$/m);
});

test('tras «Guardar acceso» se recarga la lista', () => {
  assert.match(tab, /onAccesoGuardado=\{reload\}/);
  assert.match(tab, /onGuardado\?\.\(\);/);
});

test('la importación descarta correos repetidos en el archivo y ofrece plantilla', () => {
  assert.match(imp, /fallo = 'Correo repetido en el archivo\.'/);
  assert.match(imp, /Descargar plantilla/);
});

test('una boleta gratis sin precio pagado dice «Gratis», no «Pendiente»', () => {
  const c = readFileSync('src/pages/events/tabs/ClientesTab.jsx', 'utf8');
  assert.match(c, /return Number\(cliente\.tipo\?\.precio\) > 0 \? 'Pendiente' : 'Gratis';/);
  assert.equal((c.match(/\{textoPrecio\(cliente, currency\)\}/g) || []).length, 2);
});
