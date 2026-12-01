/* Precios del PDF: cupos no son precios y cada precio lleva su boleta.
 *
 * Un tester importó un PDF de 2 páginas (Feria de Emprendimiento) y la
 * plataforma propuso «$40, $60, $80.000, $120.000»: 40 y 60 eran CUPOS, no
 * detectó la boleta gratuita y no decía qué precio era de cuál boleta.
 *
 * Correr: node --test tests/ */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { parsearEvento, detectarPrecios } from '../src/lib/pdfEvento.js';

const PDF = `Feria de Emprendimiento Tolima 2027
Fecha: 12 de marzo de 2027
Lugar: Centro de Convenciones Ibagué

Descripción
Una feria para conocer emprendedores del Tolima y hacer networking.

Cupos: 40
Aforo máximo 60 personas

Boleta Precio Cupo
General — $80.000
Emprendedor: Gratis
VIP | $120.000 COP
Entrada general 80.000 40 cupos

Políticas
No se realizan devoluciones de dinero.`;

test('los cupos 40 y 60 no se proponen como precios', () => {
  const { campos } = parsearEvento(PDF);
  assert.deepEqual(campos.precios_sugeridos, [80000, 120000]);
  assert.ok(!campos.precios_sugeridos.includes(40));
  assert.ok(!campos.precios_sugeridos.includes(60));
});

test('detecta las 3 boletas con su precio y la gratuita', () => {
  const { campos, detectados } = parsearEvento(PDF);
  assert.deepEqual(campos.boletas_sugeridas, [
    { nombre: 'General', precio: 80000 },
    { nombre: 'Emprendedor', precio: 0 },
    { nombre: 'VIP', precio: 120000 },
  ]);
  const d = detectados.find(x => x.campo === 'Precios detectados');
  assert.equal(d.valor, 'General: $80.000 · Emprendedor: Gratis · VIP: $120.000');
});

test('separadores de miles con punto o coma', () => {
  const { precios } = detectarPrecios('Plata $80.000\nOro COP 120,000\nBronce precio: $15.500,50');
  assert.deepEqual(precios, [15500.5, 80000, 120000]);
});

test('sin nombres de boleta, cae al listado de precios', () => {
  const { campos, detectados } = parsearEvento('Evento\nEntradas desde $50.000.');
  assert.deepEqual(campos.precios_sugeridos, [50000]);
  assert.equal(detectados.find(x => x.campo === 'Precios detectados').valor, '$50.000');
});

test('máximo 8 boletas y sin repetir nombre', () => {
  const t = Array.from({ length: 12 }, (_, i) => `Zona${i} $${(i + 1) * 1000}`).join('\n') + '\nZona0: $9.999';
  const { boletas } = detectarPrecios(t);
  assert.equal(boletas.length, 8);
  assert.equal(new Set(boletas.map(b => b.nombre)).size, 8);
});
