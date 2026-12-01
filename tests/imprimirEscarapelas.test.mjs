/* Imprimir escarapelas: con sus colores y en una hoja limpia.
 *
 * 1 de diciembre de 2026: salían en blanco (el navegador quita los fondos al
 * imprimir si la página no pide lo contrario) y flotando a media hoja con el
 * encabezado y el pie del navegador (se imprimía la página entera con todo
 * escondido por `visibility`).
 *
 * Correr: node --test tests/ */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const crudo = readFileSync('src/pages/events/workspace/asistentes/CredencialesSection.jsx', 'utf8');
/* Sin comentarios: el archivo EXPLICA el fallo de antes, y sus palabras no
   pueden contar como si el código lo siguiera haciendo. */
const src = crudo.replace(/\/\*[\s\S]*?\*\//g, '');

test('la hoja se cuelga de <body> con un portal', () => {
  assert.match(src, /import \{ createPortal \} from 'react-dom';/);
  assert.match(src, /createPortal\(\s*<div className="hoja-escarapelas"/);
  assert.match(src, /document\.body,\s*\)/);
});

test('al imprimir se quita todo lo demás y no hay márgenes del navegador', () => {
  assert.match(src, /@page \{ size: auto; margin: 0; \}/);
  assert.match(src, /body > \*:not\(\.hoja-escarapelas\) \{ display: none !important; \}/);
  assert.doesNotMatch(src, /visibility: hidden/);
});

test('se imprimen los colores', () => {
  assert.match(src, /-webkit-print-color-adjust: exact !important;/);
  assert.match(src, /print-color-adjust: exact !important;/);
});

test('cada escarapela a su tamaño en milímetros y sin partirse entre hojas', () => {
  assert.match(src, /width: \$\{tam\.w\}mm !important; height: \$\{tam\.h\}mm !important;/);
  assert.match(src, /break-inside: avoid;/);
});
