/* Móvil (390px): escáner de puerta, lista de clientes, previa de acreditación y aforo.
 * Correr: node --test tests/ */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leer = p => readFileSync(p, 'utf8');
const CHECKIN = leer('src/pages/events/tabs/CheckinTab.jsx');
const CLIENTES = leer('src/pages/events/tabs/ClientesTab.jsx');
const CRED = leer('src/pages/events/workspace/asistentes/CredencialesSection.jsx');
const AFORO = leer('src/pages/events/workspace/asistentes/AforoSection.jsx');

test('escáner: cámara por defecto en táctil y modo recordado', () => {
  assert.match(CHECKIN, /matchMedia\('\(pointer: coarse\)'\)/);
  assert.match(CHECKIN, /localStorage\.setItem\('gestek-modo-escaneo'/);
  assert.match(CHECKIN, /min-h-10 sm:min-h-0/);
});

test('código manual: sin autocapitalizar ni autocorregir y cabe en móvil', () => {
  assert.match(CHECKIN, /autoCapitalize="characters" autoCorrect="off" autoComplete="off" spellCheck=\{false\}/);
  assert.match(CHECKIN, /text-lg sm:text-2xl/);
  assert.match(CHECKIN, /tracking-normal sm:tracking-widest/);
});

test('clientes: ojo oculto en móvil y estado bajo el nombre', () => {
  assert.match(CLIENTES, /hidden sm:flex w-8 h-8/);
  assert.match(CLIENTES, /sm:hidden inline-block mt-1/);
  assert.match(CLIENTES, /px-4 sm:px-5/);
});

test('acreditación: previa de una columna en móvil y filtro fluido', () => {
  assert.match(CRED, /grid-cols-1 sm:grid-cols-2 md:grid-cols-3/);
  assert.match(CRED, /w-full sm:w-64/);
});

test('aforo: reporte y limpiar son botones táctiles', () => {
  assert.match(AFORO, /btn-ghost btn-sm min-h-9">Tomar reporte/);
  assert.match(AFORO, /btn-ghost btn-sm min-h-9 hover:text-danger">Limpiar/);
});
