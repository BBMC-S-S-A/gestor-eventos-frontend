/* El botón «Actualizar» del aviso de versión nueva tiene que funcionar.
 *
 * `registerSW(...)(true)` le manda `{ type: 'SKIP_WAITING' }` al service
 * worker que espera. Con injectManifest, si `src/sw.js` no escucha ese
 * mensaje, el botón no hace nada. Pasó: ver el comentario en src/sw.js.
 *
 * Y la otra mitad: que `skipWaiting()` sólo corra por ese mensaje, nunca solo,
 * para no cambiarle la versión a quien está escaneando en la puerta.
 *
 * Correr: node --test tests/ */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const sw = readFileSync('src/sw.js', 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

test('el service worker atiende SKIP_WAITING', () => {
  assert.match(sw, /addEventListener\('message',[\s\S]*?type === 'SKIP_WAITING'\) self\.skipWaiting\(\)/);
});

test('skipWaiting sólo se llama desde el mensaje', () => {
  assert.equal((sw.match(/skipWaiting\(/g) || []).length, 1);
});

test('el aviso sigue siendo `prompt`, no recarga solo', () => {
  const cfg = readFileSync('vite.config.js', 'utf8');
  assert.match(cfg, /registerType: 'prompt'/);
});
