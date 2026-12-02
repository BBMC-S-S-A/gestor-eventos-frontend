/* lib/formato.js — dinero y números con Intl es-CO; sin «$NaN» ni
 * «undefined» cuando el dato no llega. Correr: node --test tests/ */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aNumero, fmtMoneda, fmtNumero, fmtPorcentaje, fmtCompacto, SIN_DATO } from '../src/lib/formato.js';

const n = (s) => s.replace(/[  ]/g, ' ');

test('pesos colombianos sin decimales y con punto de miles', () => {
  assert.equal(n(fmtMoneda(80000)), '$ 80.000');
  assert.equal(n(fmtMoneda(65400000, 'cop')), '$ 65.400.000');
  assert.equal(n(fmtMoneda(1999.6)), '$ 2.000');
  assert.equal(n(fmtMoneda(0)), '$ 0');
});

test('otras monedas con sus decimales y coma decimal', () => {
  assert.equal(n(fmtMoneda(25.5, 'USD')), 'US$ 25,50');
  assert.equal(n(fmtMoneda('25.5', 'USD')), 'US$ 25,50');
  assert.equal(n(fmtMoneda(10, 'COP', { decimales: 2 })), '$ 10,00');
});

test('acepta los DECIMAL de MySQL que llegan como texto', () => {
  assert.equal(aNumero('80000.00'), 80000);
  assert.equal(aNumero(' 12 '), 12);
  assert.equal(n(fmtMoneda('80000.00')), '$ 80.000');
});

test('un dato ausente o roto da el respaldo, nunca NaN ni undefined', () => {
  for (const malo of [null, undefined, '', 'abc', NaN, Infinity, true, {}]) {
    assert.equal(fmtMoneda(malo), SIN_DATO);
    assert.equal(fmtNumero(malo), SIN_DATO);
    assert.equal(fmtPorcentaje(malo), SIN_DATO);
    assert.equal(fmtCompacto(malo), SIN_DATO);
  }
  assert.equal(fmtMoneda(undefined, 'COP', { respaldo: 'Gratis' }), 'Gratis');
  assert.equal(fmtNumero(null, { respaldo: '0' }), '0');
});

test('una moneda que Intl no conoce no rompe la pantalla', () => {
  assert.equal(n(fmtMoneda(5, 'ZZZZ')), '5,00 ZZZZ');
  assert.equal(n(fmtMoneda(5, null)), '$ 5');
});

test('números, porcentajes y cifras compactas', () => {
  assert.equal(fmtNumero(1234567), '1.234.567');
  assert.equal(fmtNumero(1234567.891), '1.234.567,89');
  assert.equal(fmtNumero(12.5, { decimales: 0 }), '13');
  assert.match(n(fmtPorcentaje(12.4)), /^12,4 ?%$/);
  assert.match(n(fmtCompacto(65400000)), /^65,4 M/);
  assert.match(n(fmtCompacto(4210)), /^4,2 (K|mil)/);
});
