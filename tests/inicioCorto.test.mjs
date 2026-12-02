/* Inicio corto: orden de secciones, CTAs, franja de confianza real y sin
 * contenido retirado. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const leer = (rel) => fs.readFileSync(path.join(RAIZ, rel), 'utf8');
const home = leer('src/pages/public/LandingHomePage.jsx');

test('las secciones van en el orden pedido', () => {
  const orden = ['<Hero', '<FranjaConfianza', '<Problema', '<CasosDestacados', '<ComoFunciona', '<Producto', '<VideoDemo', '<Precio', '<Preguntas'];
  const pos = orden.map((m) => home.indexOf(m + ' '));
  pos.forEach((p, i) => assert.ok(p >= 0, `falta ${orden[i]}`));
  assert.deepEqual([...pos].sort((a, b) => a - b), pos);
});

test('la portada pide cotizar y empezar gratis', () => {
  assert.match(home, /La infraestructura de software para tu evento/);
  assert.match(home, /to="\/cotizar"/);
  assert.match(home, /to="\/register"/);
  assert.match(home, /Gratis hasta 100 entradas por evento\. Para eventos grandes, cotiza\./);
  assert.match(home, /to="\/precios"/);
});

test('las seis tarjetas del problema enlazan a Producto', () => {
  assert.equal((home.match(/ancla: '/g) || []).length, 6 + 3);
  assert.match(home, /to=\{`\/producto#\$\{p\.ancla\}`\}/);
  assert.match(home, /Ya tienes el lugar\. Te falta el software\./);
});

test('sin contenido retirado ni afirmaciones sin respaldo', () => {
  const todo = home + leer('src/pages/public/landing/Secciones.jsx');
  assert.doesNotMatch(todo, /En Pro:|Powered by GESTEK/);
  assert.doesNotMatch(todo, /33 funciones|InventarioModulos|FeatureSplit|Stats\(|Marquee/);
});

test('la franja de confianza sale de los casos publicados y calla si falla', () => {
  const s = leer('src/pages/public/landing/FranjaConfianza.jsx');
  assert.match(s, /casosPublicos\(\)/);
  assert.match(s, /if \(!datos\) return null/);
  assert.match(s, /\.catch\(/);
  assert.doesNotMatch(s, /\b\d{3,}\b/);
});

test('el video sigue oculto sin URL', () => {
  assert.match(leer('src/pages/public/landing/Secciones.jsx'), /export const VIDEO_URL = null/);
});
