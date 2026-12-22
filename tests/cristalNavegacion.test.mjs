import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  PERSPECTIVAS_EVENTO,
  LISTA_PERSPECTIVAS,
  GLOBAL_MOBILE_BAR,
  perspectivasDisponibles,
  filtrarTabsPorModalidad,
} from '../src/app/navigation.config.js';
import { CRISTAL_A } from '../src/lib/cristalA.js';

const RAIZ = path.resolve(import.meta.dirname, '..');

test('Cristal A: tokens oficiales de color, tacto y tiempos de forja están fijados', () => {
  assert.equal(CRISTAL_A.color.brand, '#FFDB65');
  assert.equal(CRISTAL_A.color.success, '#14644E');
  assert.equal(CRISTAL_A.color.error, '#9D3432');
  assert.equal(CRISTAL_A.control.minTouchTargetPx, 44);
  assert.equal(CRISTAL_A.motion.hammerMs, 1509);
  assert.deepEqual(CRISTAL_A.motion.tensionMs, [2240, 2808]);
  assert.equal(CRISTAL_A.motion.forgeMs, 3280);
  assert.equal(CRISTAL_A.qr.quietZoneModules, 4);
});

test('Manifiesto único: existen 6 perspectivas con barra móvil de máx. 4 accesos y rutas directas', () => {
  assert.equal(LISTA_PERSPECTIVAS.length, 6);
  assert.ok(GLOBAL_MOBILE_BAR.length <= 4);

  for (const p of LISTA_PERSPECTIVAS) {
    assert.ok(p.mobileBar.length >= 1 && p.mobileBar.length <= 4, `${p.id} excede 4 accesos móviles`);
    assert.equal(typeof p.rutaDirecta('sofa-2026'), 'string');
  }
  assert.equal(PERSPECTIVAS_EVENTO.puerta.rutaDirecta('sofa-2026'), '/e/sofa-2026/puerta');
  assert.equal(PERSPECTIVAS_EVENTO.cocina.rutaDirecta('sofa-2026'), '/e/sofa-2026/cocina');
  assert.equal(PERSPECTIVAS_EVENTO.jurado.rutaDirecta('sofa-2026'), '/e/sofa-2026/jurado');
  assert.equal(PERSPECTIVAS_EVENTO.stand.rutaDirecta('sofa-2026'), '/e/sofa-2026/stand');
});

test('Perspectivas filtran por rol/permisos y el dueño siempre ve todas', () => {
  const dueno = perspectivasDisponibles({ soyOwner: true, permisos: [] });
  assert.equal(dueno.length, 6);

  const puerta = perspectivasDisponibles({ soyOwner: false, permisos: ['checkin'] });
  const idsPuerta = puerta.map(p => p.id);
  assert.ok(idsPuerta.includes('puerta'));
  assert.ok(idsPuerta.includes('visitante'));
  assert.ok(!idsPuerta.includes('jurado'));
  assert.ok(!idsPuerta.includes('cocina'));
});

test('filtrarTabsPorModalidad oculta módulos apagados del evento salvo con mostrarTodos', () => {
  const tabs = [{ id: 'general' }, { id: 'torneo' }, { id: 'networking' }, { id: 'gastronomia' }];
  const concierto = { page_json: { modulos: { torneos: false, rueda: false, gastronomia: false } } };

  const filtrados = filtrarTabsPorModalidad(tabs, concierto, false);
  assert.deepEqual(filtrados.map(t => t.id), ['general']);

  const todos = filtrarTabsPorModalidad(tabs, concierto, true);
  assert.equal(todos.length, 4);
});

test('Assets de audio de Forja 3D existen en public/sonido/', () => {
  assert.ok(fs.existsSync(path.join(RAIZ, 'public', 'sonido', 'Golpe-de-forja.wav')));
  assert.ok(fs.existsSync(path.join(RAIZ, 'public', 'sonido', 'Doble-clin.wav')));
});
