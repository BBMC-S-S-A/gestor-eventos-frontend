import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../src/pages/public/landing/CadenaSerpiente.jsx', import.meta.url), 'utf8');
const pag = readFileSync(new URL('../src/pages/public/CasosPage.jsx', import.meta.url), 'utf8');

test('/casos: en escritorio los casos van en la cadena en serpiente; en el móvil, la lista', () => {
  assert.match(pag, /<div className="hidden md:block">\s*<CadenaSerpiente casos=\{casos\} \/>/);
  assert.match(pag, /md:hidden/);
});

test('cadena en serpiente: cada caso abre su vista previa con cursor o foco, y el último eslabón lleva a cotizar', () => {
  assert.match(src, /onMouseEnter=\{\(\) => setActivo\(i\)\} onFocus=\{\(\) => setActivo\(i\)\}/);
  assert.match(src, /Ver el caso completo/);
  assert.match(src, /to="\/cotizar"/);
  assert.match(src, /prefers-reduced-motion: reduce/);
});
