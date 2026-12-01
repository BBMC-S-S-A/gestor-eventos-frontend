/* Entradas privadas por lista de correos.
 *
 * Pedido el 1 de diciembre de 2026: tres entradas de una feria (rueda de
 * negocios, agenda académica, velada) sólo para invitados. El servidor ya
 * filtraba por `acceso_tipos_boleta`; faltaba la pantalla para escribir la
 * lista.
 *
 * Correr: node --test tests/ */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const api = readFileSync('src/api/tickets.js', 'utf8');
const tab = readFileSync('src/pages/events/tabs/TicketsTab.jsx', 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\{\/\*[\s\S]*?\*\/\}/g, '');

test('la API lee y guarda la lista en /tickets/:id/acceso', () => {
  assert.match(api, /leerAcceso:\s*\(eventoId, ticketId\) => client\.get\(`\/eventos\/\$\{eventoId\}\/tickets\/\$\{ticketId\}\/acceso`\)/);
  assert.match(api, /guardarAcceso:\s*\(eventoId, ticketId, correos\) => client\.put\(`\/eventos\/\$\{eventoId\}\/tickets\/\$\{ticketId\}\/acceso`, \{ correos \}\)/);
});

test('desmarcar la restricción manda null, no una lista vacía', () => {
  /* null = sin restricción; [] = nadie puede registrarse. Confundirlos
     cerraría la entrada a todo el mundo al "quitar" la lista. */
  assert.match(tab, /restringida \? lista\.split\([^)]*\)\.filter\(Boolean\) : null/);
});

test('la pantalla de acceso sale sólo para entradas ya creadas', () => {
  assert.match(tab, /\{initial\?\.id && \(\s*<AccesoEntrada /);
});

test('el acceso es UNA elección: pública, privada por enlace o por correos', () => {
  assert.match(tab, /ocultaEnPagina=\{!form\.visible_publico\}/);
  assert.match(tab, /const modo = restringida \? 'correos' : ocultaEnPagina \? 'enlace' : 'publica';/);
  assert.match(tab, /\['enlace', 'Privada por enlace'/);
  assert.match(tab, /\['correos', 'Privada por correos autorizados'/);
  assert.match(tab, /onCambiarVisible=\{\(v\) => update\('visible_publico', v\)\}/);
  // «Guardar acceso» guarda también si sale o no en la página.
  assert.match(tab, /if \(!restringida\) await ticketsApi\.editar\(eventoId, ticketId, \{ visible_publico: !ocultaEnPagina \}\);/);
});
