/* El prellenado por código del modal de sub-eventos espera a que se deje de
   teclear: antes pedía en cada letra y gastaba el límite de pruebas de códigos. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync('src/pages/public/InscripcionSesionModal.jsx', 'utf8');

test('el prellenado por código espera antes de preguntar y limpia el temporizador', () => {
  const i = src.indexOf('eventosApi.prellenarSesion');
  assert.ok(i > 0);
  assert.match(src.slice(Math.max(0, i - 700), i), /setTimeout\(\(\) => \{/, 'la petición ya no espera a que se deje de escribir');
  assert.match(src, /clearTimeout\(espera\)/, 'el temporizador no se cancela al cambiar el código');
});
