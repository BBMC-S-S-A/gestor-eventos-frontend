import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const pagina = readFileSync('src/pages/public/ComoFuncionaPage.jsx', 'utf8');
const cadena = readFileSync('src/pages/public/landing/CadenaEslabones.jsx', 'utf8');

test('Cómo funciona usa la cadena de eslabones', () => {
  assert.match(pagina, /import CadenaEslabones from '\.\/landing\/CadenaEslabones\.jsx'/);
  assert.match(pagina, /<CadenaEslabones pasos=\{STEPS\}>/);
  assert.doesNotMatch(pagina, /CadenaHelice/);
});

test('la cadena respeta prefers-reduced-motion y termina en el logo', () => {
  assert.match(cadena, /prefers-reduced-motion: reduce/);
  assert.match(cadena, /quieta/);
  assert.match(cadena, /assets\/logo-g\.svg/);
});

test('un solo listener de scroll, pasivo y con requestAnimationFrame', () => {
  assert.equal((cadena.match(/addEventListener\('scroll'/g) || []).length, 1);
  assert.match(cadena, /passive: true/);
  assert.match(cadena, /requestAnimationFrame/);
  assert.match(cadena, /strokeDashoffset/);
});

test('los textos de los pasos no nombran al proveedor', () => {
  const bloque = pagina.slice(pagina.indexOf('const STEPS'), pagina.indexOf('const USE_CASES'));
  assert.ok(bloque.length > 200);
  assert.doesNotMatch(bloque, /supabase/i);
});
