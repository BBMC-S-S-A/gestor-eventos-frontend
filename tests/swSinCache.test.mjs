/* `sw.js` no se puede cachear un año.
 *
 * El .htaccess cachea todo `.js` como immutable por un año, que está bien
 * para los archivos con hash. `sw.js` no tiene hash: si se queda en caché,
 * el navegador nunca ve la versión nueva, no sale el aviso y F5 sirve la
 * vieja. Pasó el 1 de diciembre de 2026.
 *
 * Correr: node --test tests/ */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const ht = readFileSync('public/.htaccess', 'utf8').replace(/\r/g, '')
  .split('\n').filter(l => !l.trim().startsWith('#')).join('\n');

test('sw.js y el manifiesto van sin caché, después de la regla de los .js', () => {
  const reglaJs = ht.indexOf(String.raw`<FilesMatch "\.(js|css`);
  const reglaSw = ht.indexOf(String.raw`<FilesMatch "^(sw\.js|manifest\.webmanifest)$">`);
  assert.ok(reglaJs >= 0, 'falta la regla de los .js');
  assert.ok(reglaSw > reglaJs, 'la regla de sw.js tiene que ir DESPUÉS: con Header set gana la última');
  const bloque = ht.slice(reglaSw, ht.indexOf('</FilesMatch>', reglaSw));
  assert.match(bloque, /Header set Cache-Control "no-cache, no-store, must-revalidate"/);
});
