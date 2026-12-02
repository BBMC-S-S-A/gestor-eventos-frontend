import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leer = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const reporte = leer('src/pages/events/tabs/ReporteTab.jsx');
const factura = leer('src/pages/events/workspace/comercial/FacturacionSection.jsx');
const dinero = leer('src/pages/events/workspace/comercial/DineroSection.jsx');

test('Reporte: tablas solo desde sm y tarjetas en móvil', () => {
  assert.equal((reporte.match(/hidden sm:block overflow-x-auto/g) || []).length, 2);
  assert.equal((reporte.match(/<ul className="sm:hidden/g) || []).length, 2);
});

test('Reporte: horas sin partirse y Operación en una columna en móvil', () => {
  assert.match(reporte, /whitespace-nowrap">\{HORA\(d\.primera\)\}/);
  assert.match(reporte, /grid-cols-1 sm:grid-cols-2[^"]*">\s*<Dato k="Tareas/);
});

test('Facturación: tarjeta por fila bajo sm y tabla desde sm', () => {
  assert.match(factura, /hidden sm:block rounded-2xl/);
  assert.match(factura, /<ul className="sm:hidden/);
  assert.match(factura, /\{f\.email\}/);
});

test('Dinero: tarjetas por tipo y estado de pasarela como insignia propia', () => {
  assert.match(dinero, /hidden sm:block overflow-x-auto/);
  assert.match(dinero, /<ul className="sm:hidden/);
  assert.match(dinero, /\['Por cobrar'/);
  assert.match(dinero, /claseEstado\(t\.estado\)/);
  assert.doesNotMatch(dinero, /\{t\.proveedor \|\| 'Pasarela'\} · \{t\.estado\}/);
});
