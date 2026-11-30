import assert from 'node:assert/strict';
import { test } from 'node:test';
import { diaDeAgenda, fechaHoraEnZona, horaDeAgenda, instanteDeAgenda } from '../src/lib/horarioAgenda.js';

test('la agenda usa el día y la hora del evento al leer y al guardar', () => {
  const bogota = 'America/Bogota';
  assert.equal(fechaHoraEnZona('2026-12-04T14:00:00+00:00', bogota), '2026-12-04T09:00');
  assert.equal(instanteDeAgenda('2026-12-04T09:00', bogota), '2026-12-04T14:00:00.000Z');
  assert.equal(instanteDeAgenda('2026-12-04T12:00', bogota), '2026-12-04T17:00:00.000Z');
  assert.equal(diaDeAgenda('2026-12-05T01:30:00Z', bogota), '2026-12-04');
  assert.equal(horaDeAgenda('2026-12-05T01:30:00Z', bogota), 20);
  assert.equal(instanteDeAgenda('2026-02-30T10:00', bogota), null);
});

test('las horas omitidas o repetidas por un cambio de reloj siguen siendo coherentes', () => {
  const ny = 'America/New_York';
  assert.equal(instanteDeAgenda('2026-03-08T02:30', ny), null);
  assert.equal(instanteDeAgenda('2026-11-01T01:30', ny), '2026-11-01T05:30:00.000Z');
  const segunda = '2026-11-01T06:30:00+00:00';
  assert.equal(instanteDeAgenda('2026-11-01T01:30', ny, segunda), segunda);
});
