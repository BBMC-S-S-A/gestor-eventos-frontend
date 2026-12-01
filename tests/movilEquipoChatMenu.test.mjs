/* Arreglos de móvil (390px): equipo, chat y menú lateral. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leer = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const equipo = leer('src/pages/events/tabs/EquipoTab.jsx');
const chat   = leer('src/pages/events/tabs/ChatTab.jsx');
const hub    = leer('src/pages/chat/ChatHubPage.jsx');
const layout = leer('src/components/layout/AppLayout.jsx');

test('Equipo: la fila apila nombre y selector en móvil', () => {
  assert.match(equipo, /flex flex-wrap sm:flex-nowrap items-center/);
  assert.match(equipo, /w-full sm:w-auto">\s*<select/);
  assert.match(equipo, /flex-1 min-w-0 sm:flex-none w-full sm:w-auto text-sm/);
});

test('Chat: el botón del canal puede encogerse', () => {
  assert.match(chat, /flex-1 min-w-0 flex items-center gap-2 px-2\.5/);
});

test('Chat: iconos de acción de 32px en táctil', () => {
  assert.doesNotMatch(chat, /className=[`"{]+w-6 h-6 rounded-lg/);
  assert.ok((chat.match(/w-8 h-8 sm:w-6 sm:h-6/g) || []).length >= 5);
});

test('Chat: al elegir canal en pantalla estrecha se baja al panel', () => {
  assert.match(chat, /matchMedia\('\(max-width: 1023px\)'\)\.matches/);
  assert.match(chat, /scrollIntoView\(\{ behavior: 'smooth', block: 'start' \}\)/);
  assert.match(chat, /<section ref=\{panelRef\}/);
  assert.doesNotMatch(chat, /onClick=\{\(\) => setActiveId\((padre|hijo|dm)\.id\)\}/);
});

test('Hub: un panel a la vez bajo lg con botón de volver', () => {
  assert.match(hub, /sel \? 'hidden lg:flex' : 'flex'/);
  assert.match(hub, /w-full lg:w-\[260px\]/);
  assert.match(hub, /sel \? 'block' : 'hidden lg:block'/);
  assert.match(hub, /<Volver onClick=\{\(\) => setSel\(null\)\}[^>]*lg:hidden[^>]*>Mensajes<\/Volver>/);
});

test('Menú: drawer sobre la barra, alterna y es inerte cerrado', () => {
  assert.match(layout, /fixed inset-0 z-50/);
  assert.match(layout, /onMenu=\{\(\) => setOpen\(o => !o\)\}/);
  assert.match(layout, /inert=\{open \? undefined : ''\}/);
});
