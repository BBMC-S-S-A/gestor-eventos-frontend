/* H1: el `href` de los enlaces del lienzo y de los bloques (`link`/`url`) se
 * sanea antes de pintarlo. Sólo http(s), mailto, tel, #ancla o ruta relativa.
 *
 * Correr: node --test tests/enlaceSeguro.test.mjs */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { enlaceSeguro, enlaceExterno } from '../src/lib/enlaceSeguro.js';

test('enlaceSeguro: deja pasar lo permitido', () => {
  for (const ok of [
    'https://gestek.example/explorar/feria', 'http://ejemplo.com', 'HTTPS://Ejemplo.com/a?b=1#c',
    'mailto:ana@ejemplo.com', 'tel:+573001234567', '#boletas', '#',
    '/explorar/feria-2027/agenda', 'agenda', './x', '../y', '?q=1', '/a:b',
  ]) assert.equal(enlaceSeguro(ok), ok, ok);
  assert.equal(enlaceSeguro('  https://ejemplo.com  '), 'https://ejemplo.com', 'recorta espacios');
});

test('enlaceSeguro: todo lo demás, sin enlace', () => {
  for (const malo of [
    'javascript:alert(1)', 'JavaScript:alert(1)', ' javascript:alert(1)', 'java\tscript:alert(1)',
    'java\nscript:alert(1)', '\u0000javascript:alert(1)', 'javascript&colon;alert(1)x:y',
    'data:text/html,<script>alert(1)</script>', 'vbscript:msgbox(1)', 'file:///etc/passwd',
    'blob:https://x/1', 'ftp://ejemplo.com', 'intent://x', '//evil.example', '/\\evil.example',
    '\\\\evil.example', 'https:', 'https://', 'x:y', '',  '   ',
    'https://' + 'a'.repeat(3000), null, undefined, 42, {}, ['https://x.y'],
  ]) assert.equal(enlaceSeguro(malo), null, JSON.stringify(malo));
});

test('enlaceExterno: sólo http(s) abre en pestaña nueva', () => {
  assert.equal(enlaceExterno('https://x.y'), true);
  assert.equal(enlaceExterno('http://x.y'), true);
  for (const no of ['#a', '/a', 'mailto:a@b.c', 'tel:1', null]) assert.equal(enlaceExterno(no), false, String(no));
});

test('el lienzo y los bloques pasan los enlaces por enlaceSeguro', () => {
  const lienzo = readFileSync(new URL('../src/pages/events/editor/canvas/elementos.jsx', import.meta.url), 'utf8');
  assert.match(lienzo, /enlaceSeguro\(p\.link\)/);
  assert.doesNotMatch(lienzo, /href=\{p\.link\}/);
  const bloques = readFileSync(new URL('../src/pages/events/editor/blocks.jsx', import.meta.url), 'utf8');
  for (const crudo of [/href=\{data\.url\}/, /href=\{data\.cta_url\}/, /href=\{l\.url\}/, /href=\{s\.url\}/,
    /href=\{u\}/, /href=\{all\[i\]\}/, /href=\{(?:sel\.data|x)\.sitio_web\}/]) {
    assert.doesNotMatch(bloques, crudo, String(crudo));
  }
});
