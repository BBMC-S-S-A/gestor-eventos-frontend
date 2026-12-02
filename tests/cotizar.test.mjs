/* «Cotiza tu evento»: ruta pública, 3 pasos, respaldo por correo y honeypot. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { mailtoCotizar, solucionPara, esGratis, resumenRespuestas, CORREO_COTIZAR } from '../src/lib/cotizar.js';

const leer = (f) => readFileSync(f, 'utf8');
const pagina = leer('src/pages/public/CotizarPage.jsx');

test('la ruta /cotizar existe dentro del layout público', () => {
  const app = leer('src/App.jsx');
  assert.match(app, /path="\/cotizar"\s+element=\{<CotizarPage \/>\}/);
  assert.ok(app.indexOf('path="/cotizar"') > app.indexOf('<PublicLayout />'));
});

test('tiene los tres pasos y los CTA', () => {
  for (const t of ['Tu evento', 'Lo que te preocupa', 'Tu solución', 'Solicitar una reunión', 'Empieza gratis', 'Puedes hacerlo gratis'])
    assert.ok(pagina.includes(t), t);
  assert.match(pagina, /to="\/privacidad"/);
  assert.match(pagina, /to="\/register"/);
  assert.match(pagina, /\/publico\/cotizacion/);
});

test('honeypot presente y se envía como `web`', () => {
  assert.match(pagina, /name="web"/);
  assert.match(pagina, /tabIndex=\{-1\}/);
});

test('mailto de respaldo a gestek02@gmail.com con el resumen', () => {
  assert.equal(CORREO_COTIZAR, 'gestek02@gmail.com');
  const m = mailtoCotizar({ tipo: 'feria', tamano: '1000-5000', preocupaciones: ['filas'] }, { nombre: 'Ana' });
  assert.ok(m.startsWith('mailto:gestek02@gmail.com?subject='));
  assert.ok(decodeURIComponent(m).includes('Feria o expo'));
  assert.ok(decodeURIComponent(m).includes('Filas en la puerta'));
});

test('lógica: gratis solo menos de 100 y solución por preocupación', () => {
  assert.equal(esGratis({ tamano: 'menos100' }), true);
  assert.equal(esGratis({ tamano: '100-1000' }), false);
  assert.equal(solucionPara({ preocupaciones: ['filas', 'web'] }).length, 2);
  assert.deepEqual(resumenRespuestas({ preocupaciones: ['xx'] }).preocupaciones, []);
});
