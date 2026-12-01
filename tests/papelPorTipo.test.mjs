/* Papel de la escarapela por tipo de boleta.
 *
 * Pedido el 1 de diciembre de 2026: con la banda por tipo no alcanzaba, el
 * organizador quería que cada tipo de boleta tuviera también su propio papel.
 *
 * Lo que no puede pasar: que una escarapela ya diseñada cambie sola. Un tipo
 * sin papel propio sigue usando el «Papel» general (`fondo`).
 *
 * Correr: node --test tests/ */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { impresionConfig, variantesConImpresion, IMPRESION_DEFECTO } from '../src/lib/wallet.js';

const PANTALLA = 'src/pages/events/workspace/asistentes/CredencialesSection.jsx';
const limpio = readFileSync(PANTALLA, 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

const pj = (v = {}) => ({ wallet: { variantes: [{ id: 'v1', nombre: 'A', publico: 'asistentes', tipos: [], ...v }] } });

test('por defecto no hay papeles por tipo', () => {
  assert.deepEqual(IMPRESION_DEFECTO.fondos, {});
  assert.deepEqual(impresionConfig(pj({ fondo: '#02ab9f' }), { publico: 'asistentes' }).fondos, {});
});

test('el papel por tipo se guarda y se vuelve a leer', () => {
  const antes = pj({ fondo: '#02ab9f', colores: { VIP: '#e8c170' } });
  const cfg = { ...impresionConfig(antes, { publico: 'asistentes' }), fondos: { VIP: '#fbf3db' } };
  const variantes = variantesConImpresion(antes, cfg, { publico: 'asistentes' });
  const despues = impresionConfig({ wallet: { variantes } }, { publico: 'asistentes' });
  assert.deepEqual(despues.fondos, { VIP: '#fbf3db' });
  // Lo que ya estaba no se toca.
  assert.equal(despues.fondo, '#02ab9f');
  assert.deepEqual(despues.colores, { VIP: '#e8c170' });
});

test('la escarapela usa el papel del tipo y, si no tiene, el general', () => {
  assert.match(limpio, /const fondo = cfg\.fondos\?\.\[f\.tipo\] \|\| cfg\.fondo \|\| '#FFFFFF';/);
});

test('cada tipo tiene selector de papel que escribe en `fondos`', () => {
  assert.match(limpio, /set\(\{ fondos: \{ \.\.\.\(cfg\.fondos \|\| \{\}\), \[t\]: e\.target\.value \} \}\)/);
});

test('hay una vista previa por cada tipo de boleta', () => {
  assert.match(limpio, /const muestras = tiposPresentes\.length\s*\?\s*tiposPresentes\.map\(/);
  assert.match(limpio, /muestras\.map\(m => \(/);
  assert.match(limpio, /<Escarapela f=\{m\}/);
});
