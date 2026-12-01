/* Desbordes a 390px: una grilla con columnas solo desde sm:/lg: tiene en móvil
 * una columna auto; un `truncate` dentro la ensancha hasta el texto completo y
 * la tarjeta se sale de la pantalla (sus botones quedan inalcanzables). */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leer = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');

test('Resumen: grilla de 3 columnas con base grid-cols-1 y min-w-0', () => {
  const s = leer('src/pages/events/workspace/ResumenSection.jsx');
  assert.match(s, /grid grid-cols-1 lg:grid-cols-3/);
  assert.match(s, /lg:col-span-2 space-y-5 min-w-0/);
  assert.match(s, /space-y-5 min-w-0">/);
});

test('Analytics: grilla base 1, nombre con min-w-0 y barras con altura', () => {
  const s = leer('src/pages/events/tabs/AnalyticsTab.jsx');
  assert.match(s, /grid grid-cols-1 lg:grid-cols-2/);
  assert.match(s, /truncate flex-1 min-w-0">\{t\.nombre\}/);
  assert.match(s, /key=\{d\.fecha\} className="flex-1 h-full flex flex-col-reverse/);
});

test('Ponentes, stands y vacantes: grid-cols-1 de base', () => {
  assert.match(leer('src/pages/events/tabs/agenda/AgendaSpeakers.jsx'), /grid grid-cols-1 sm:grid-cols-2/);
  assert.match(leer('src/pages/events/tabs/StandsTab.jsx'), /grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3/);
  const v = leer('src/pages/events/tabs/VacantesTab.jsx');
  assert.match(v, /grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3/);
  assert.match(v, /flex-1 min-w-0">\s*<p className="text-sm font-semibold text-text-1 truncate">\{v\.titulo\}/);
});

test('Mapa: grid-cols-1 antes de la columna de 280px', () => {
  assert.match(leer('src/pages/events/workspace/MapaSection.jsx'), /grid grid-cols-1 lg:grid-cols-\[1fr_280px\]/);
});

test('blocks.jsx: ninguna grilla responsive sin grid-cols base', () => {
  const s = leer('src/pages/events/editor/blocks.jsx');
  assert.match(s, /const grid = 'grid grid-cols-1 sm:grid-cols-2 gap-3'/);
  assert.doesNotMatch(s, /(?<![:\w-])grid (sm|md|lg):grid-cols/);
});

test('Networking: barra de sub-pestañas con scroll horizontal', () => {
  const s = leer('src/pages/events/tabs/NetworkingTab.jsx');
  assert.match(s, /rounded-xl p-1 overflow-x-auto no-scrollbar max-w-full/);
  assert.match(s, /shrink-0 whitespace-nowrap px-3 py-1\.5/);
});

test('.badge no parte la línea ni se encoge', () => {
  const s = leer('src/index.css');
  assert.match(s, /\.badge \{[^}]*whitespace-nowrap[^}]*flex-shrink-0/);
});
