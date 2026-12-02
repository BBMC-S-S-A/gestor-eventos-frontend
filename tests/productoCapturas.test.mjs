/* /producto: seis bloques con capturas reales (public/producto/*.webp), sin
 * maquetas grises, y la portada sin tarjetas de personas inventadas. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const leer = (rel) => fs.readFileSync(path.join(RAIZ, rel), 'utf8');
const producto = leer('src/pages/public/ProductoPage.jsx');
const marco = leer('src/pages/public/landing/MarcoDispositivo.jsx');
const home = leer('src/pages/public/LandingHomePage.jsx');

// nombres de captura usados en cualquier archivo público
const usadas = (src) => [...src.matchAll(/(?:pc|cel|nombre)[:=]\s*['"]([a-z]+-(?:pc|cel))['"]/g)].map((m) => m[1]);

test('ProductoPage tiene seis bloques', () => {
  assert.equal((producto.match(/ancla: '/g) || []).length, 6);
});

test('las capturas referenciadas existen en public/producto', () => {
  const nombres = new Set([...usadas(producto), ...usadas(home)]);
  assert.ok(nombres.size >= 10, 'se esperan al menos 10 capturas distintas');
  for (const n of nombres) {
    assert.ok(fs.existsSync(path.join(RAIZ, 'public/producto', `${n}.webp`)), `falta ${n}.webp`);
  }
  assert.match(marco, /\/producto\/\$\{nombre\}\.webp/);
});

test('cada bloque trae captura de computador y de celular, con alt', () => {
  for (const b of producto.split("ancla: '").slice(1)) {
    assert.match(b, /pc: '[a-z]+-pc'/);
    assert.match(b, /cel: '[a-z]+-cel'/);
    assert.match(b, /altPc: '.{20,}'/);
  }
});

test('imágenes con width/height y carga diferida', () => {
  assert.match(marco, /width=\{w\}/);
  assert.match(marco, /height=\{h\}/);
  assert.match(marco, /loading=/);
  assert.match(marco, /'lazy'/);
});

test('sin maquetas grises ni personas inventadas', () => {
  assert.doesNotMatch(producto, /aspect-\[16\/11\]|bg-text-3\/(10|15|20)/);
  assert.doesNotMatch(producto, /Lienzo|IMAGENES/);
  for (const src of [producto, home]) {
    assert.doesNotMatch(src, /Juan Medina|Laura Sánchez|Diego Restrepo|María Torres/);
    assert.doesNotMatch(src, /QRMockup|TeamMockup|PayMockup|CodeMockup|BrandMock/);
  }
});

test('el precio apunta a /precios y /cotizar', () => {
  assert.match(producto, /to="\/precios"/);
  assert.match(producto, /to="\/cotizar"/);
  assert.match(producto, /100 entradas/);
});

test('el peso total de las capturas es razonable (< 2,5 MB)', () => {
  const dir = path.join(RAIZ, 'public/producto');
  const total = fs.readdirSync(dir).filter((f) => f.endsWith('.webp'))
    .reduce((s, f) => s + fs.statSync(path.join(dir, f)).size, 0);
  assert.ok(total < 2.5 * 1024 * 1024, `pesan ${total} bytes`);
});
