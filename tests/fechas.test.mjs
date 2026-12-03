/* lib/fechas.js — las fechas de un evento salen en la hora DEL EVENTO (P03),
 * no en la del navegador. Se fuerza otra zona en el proceso para comprobar
 * que el resultado no depende de ella. Correr: node --test tests/ */
import { test } from 'node:test';
import assert from 'node:assert/strict';

process.env.TZ = 'UTC';
const f = await import('../src/lib/fechas.js');

// Intl separa «p. m.» y «$ 80.000» con espacios duros; para comparar, espacios normales.
const n = (s) => s.replace(/[  ]/g, ' ');

const INICIO = '2026-12-20T20:00:00-05:00'; // 20:00 en Bogotá = 01:00 UTC del 21
const FIN = '2026-12-21T02:00:00-05:00';

test('un evento a las 20:00 de Bogotá sale a las 20:00 aunque el navegador esté en UTC', () => {
  assert.equal(n(f.fmtHora(INICIO)), '8:00 p. m.');
  assert.equal(n(f.fmtHora(INICIO, { timezone: 'America/Bogota' })), '8:00 p. m.');
  assert.equal(f.diaEvento(INICIO), '2026-12-20');
  assert.equal(f.fmtFecha(INICIO), 'domingo, 20 de diciembre de 2026');
});

test('respeta la zona del evento y acepta el evento o la zona en texto', () => {
  assert.equal(n(f.fmtHora(INICIO, { timezone: 'Europe/Madrid' })), '2:00 a. m.');
  assert.equal(n(f.fmtHora(INICIO, 'Europe/Madrid')), '2:00 a. m.');
  assert.equal(f.diaEvento(INICIO, 'Europe/Madrid'), '2026-12-21');
  assert.equal(f.zonaDe({ zona_horaria: 'America/Mexico_City' }), 'America/Mexico_City');
});

test('sin zona o con una zona inválida cae a America/Bogota', () => {
  assert.equal(f.ZONA_POR_DEFECTO, 'America/Bogota');
  assert.equal(f.zonaDe(), 'America/Bogota');
  assert.equal(f.zonaDe({}), 'America/Bogota');
  assert.equal(f.zonaDe({ timezone: 'Nope/Nada' }), 'America/Bogota');
  assert.equal(f.zonaDe(null), 'America/Bogota');
});

test('fechas vacías o rotas no dan «Invalid Date»', () => {
  for (const malo of [null, undefined, '', 'no es fecha', NaN]) {
    assert.equal(f.fmtFecha(malo), '—');
    assert.equal(f.fmtFechaCorta(malo), '—');
    assert.equal(f.fmtHora(malo), '—');
    assert.equal(f.fmtFechaHora(malo), '—');
    assert.equal(f.fmtRango(malo, FIN), '—');
    assert.equal(f.diaEvento(malo), '');
  }
  assert.equal(f.fmtFecha('x', null, 'Por definir'), 'Por definir');
});

test('formato corto y con hora', () => {
  assert.equal(f.fmtFechaCorta(INICIO), '20 dic');
  assert.equal(n(f.fmtFechaHora(INICIO)), 'dom, 20 de dic, 8:00 p. m.');
  assert.equal(n(f.fmtFechaEvento(INICIO, null, { month: 'long' })), 'diciembre');
  assert.equal(n(f.fmtFechaHora(new Date('2026-12-21T01:00:00Z'))), 'dom, 20 de dic, 8:00 p. m.');
});

test('el rango no repite el día cuando empieza y acaba el mismo día', () => {
  assert.equal(n(f.fmtRango(INICIO, '2026-12-20T23:30:00-05:00')), 'dom, 20 de dic, 8:00 p. m. – 11:30 p. m.');
  assert.equal(n(f.fmtRango(INICIO, FIN)), 'dom, 20 de dic, 8:00 p. m. – lun, 21 de dic, 2:00 a. m.');
  assert.equal(n(f.fmtRango(INICIO, null)), 'dom, 20 de dic, 8:00 p. m.');
});

test('avisoDeZona sólo habla cuando quien mira está en otra zona', () => {
  assert.equal(f.avisoDeZona({}, 'America/Bogota'), '');
  assert.equal(f.avisoDeZona({}, 'UTC'), 'hora de Bogotá');
  assert.equal(f.avisoDeZona({ timezone: 'America/New_York' }, 'UTC'), 'hora de New York');
});

test('el respaldo de fechas sigue la convención de lib/formato: { respaldo }', () => {
  assert.equal(f.fmtFecha(null, undefined, { respaldo: 'Por definir' }), 'Por definir');
  assert.equal(f.fmtRango(null, FIN, undefined, { respaldo: '' }), '');
  assert.equal(f.fmtFechaEvento(null, undefined, {}, { respaldo: 'x' }), 'x');
  // Compatibilidad: el texto a secas también vale.
  assert.equal(f.fmtHora(null, undefined, 'sin hora'), 'sin hora');
});
