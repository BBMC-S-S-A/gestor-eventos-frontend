/* La página pública presenta el EVENTO, no la cuenta que lo administra.
 *
 * Las cuentas de administración suelen ser de una agencia o profesionales:
 * «Presentado por <dueño>» y su avatar/nombre eran la identidad equivocada.
 * Ahora: logo del evento (si hay) + título + redes del bloque `redes`.
 *
 * Correr: node --test tests/ */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leer = f => readFileSync(f, 'utf8').replace(/\r/g, '');

test('la página pública ya no dice «Presentado por» ni pinta al dueño', () => {
  for (const f of ['src/pages/public/EventoPublicoPage.jsx', 'src/pages/events/editor/ExperienceBuilder.jsx']) {
    const src = leer(f);
    assert.doesNotMatch(src, /Presentado por/, f);
    assert.doesNotMatch(src, /organizador\??\.(empresa|nombre)\b/, f);
    assert.match(src, /redesDelEvento\(pages\)/, f);
  }
});

test('la identidad sale del evento: logo de su branding y su título', () => {
  const src = leer('src/components/public/EventChrome.jsx');
  const fn = src.slice(src.indexOf('export function resolveBranding'), src.indexOf('export function redesDelEvento'));
  assert.match(fn, /brandingEvento\.logo_url/);
  assert.match(fn, /evento\?\.titulo/);
  assert.doesNotMatch(fn, /organizador\?\.(empresa|nombre)/);
  assert.doesNotMatch(fn, /\.\.\.\(evento\?\.organizador \|\| \{\}\),/);
});

test('sin logo no se inventa nada: ni la inicial del dueño', () => {
  for (const f of ['src/pages/public/EventoPublicoPage.jsx', 'src/components/public/EventChrome.jsx', 'src/components/public/BarraEvento.jsx']) {
    assert.doesNotMatch(leer(f), /\(nombreOrg \|\| '[OE]'\)\.charAt/, f);
  }
});

test('la tarjeta wallet cae al título del evento, no a la empresa del dueño', () => {
  for (const f of ['src/components/public/WalletCard.jsx', 'src/lib/tarjetaPng.jsx']) {
    assert.doesNotMatch(leer(f), /organizador\?\.empresa/, f);
  }
});

test('las redes salen del bloque `redes` de la landing', () => {
  assert.match(leer('src/components/public/EventChrome.jsx'), /b\?\.type !== 'redes'/);
  assert.match(leer('src/pages/public/EventoPublicoPage.jsx'), /<RedesCompactas redes=\{redes\}/);
});
