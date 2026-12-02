/* El puente entre la página hecha por IA (iframe aislado) y GESTEK, del lado
 * del host: qué mensajes se aceptan, a dónde lleva cada destino y qué boleta
 * abre un «registrar». Todo lo que llega del iframe es NO confiable.
 *
 * La instantánea compara las listas con `tests/__fixtures__/contratoPagina.json`,
 * copia de `GET /eventos/publicos/pagina-html/contrato` del backend. Se
 * actualiza A MANO cuando cambie el contrato: que falle es el aviso de que los
 * dos repositorios se separaron.
 *
 * Correr: node --test tests/puentePagina.test.mjs */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  VERSION_PUENTE, ACCIONES, DESTINOS, EVENTOS_HOST, SECCIONES,
  validarMensaje, rutaDeDestino, resolverBoleta, limitador, horaDeCaducidad,
} from '../src/lib/puentePagina.js';

const CONTRATO = JSON.parse(readFileSync(new URL('./__fixtures__/contratoPagina.json', import.meta.url), 'utf8'));

test('instantánea: las listas son las del contrato del backend', () => {
  assert.equal(VERSION_PUENTE, CONTRATO.version);
  assert.deepEqual(ACCIONES, CONTRATO.acciones);
  assert.deepEqual(DESTINOS, CONTRATO.destinos);
  assert.deepEqual(EVENTOS_HOST, CONTRATO.eventos_host);
  assert.deepEqual(SECCIONES, CONTRATO.secciones);
});

test('validarMensaje: sólo mensajes del puente con una acción conocida', () => {
  assert.equal(validarMensaje(null), null);
  assert.equal(validarMensaje('lista'), null);
  assert.equal(validarMensaje({ accion: 'lista' }), null, 'sin gestek:true');
  assert.equal(validarMensaje({ gestek: 'true', accion: 'lista' }), null, 'gestek debe ser true, no un texto');
  assert.equal(validarMensaje({ gestek: true, accion: 'navegar' }), null);
  assert.equal(validarMensaje({ gestek: true, accion: 'pintar' }), null, 'pintar es del host, no del iframe');
  assert.equal(validarMensaje({ gestek: true, accion: 'toString' }), null);
  assert.deepEqual(validarMensaje({ gestek: true, accion: 'lista', extra: 'x' }), { accion: 'lista', payload: {} });
});

test('validarMensaje: ids de 1 a 64 caracteres', () => {
  assert.deepEqual(validarMensaje({ gestek: true, accion: 'registrar', boleta: 'b1' }),
    { accion: 'registrar', payload: { boleta: 'b1' } });
  assert.equal(validarMensaje({ gestek: true, accion: 'registrar', boleta: 'x'.repeat(65) }), null);
  assert.ok(validarMensaje({ gestek: true, accion: 'registrar', boleta: 'x'.repeat(64) }));
  assert.equal(validarMensaje({ gestek: true, accion: 'registrar', boleta: 42 }), null);
  assert.equal(validarMensaje({ gestek: true, accion: 'registrar', boleta: { id: 'b1' } }), null);
  assert.deepEqual(validarMensaje({ gestek: true, accion: 'registrar' }), { accion: 'registrar', payload: {} });
  assert.equal(validarMensaje({ gestek: true, accion: 'inscribir' }), null);
  assert.equal(validarMensaje({ gestek: true, accion: 'inscribir', sesion: '' }), null);
  assert.equal(validarMensaje({ gestek: true, accion: 'inscribir', sesion: 's'.repeat(65) }), null);
  assert.deepEqual(validarMensaje({ gestek: true, accion: 'inscribir', sesion: 's1' }),
    { accion: 'inscribir', payload: { sesion: 's1' } });
});

test('validarMensaje: cantidad entera de 1 a 10', () => {
  for (const mala of [0, 11, 1.5, -1, '2', NaN]) {
    assert.equal(validarMensaje({ gestek: true, accion: 'registrar', boleta: 'b1', cantidad: mala }), null, String(mala));
  }
  assert.deepEqual(validarMensaje({ gestek: true, accion: 'registrar', boleta: 'b1', cantidad: 10 }).payload,
    { boleta: 'b1', cantidad: 10 });
  assert.deepEqual(validarMensaje({ gestek: true, accion: 'registrar', cantidad: 1 }).payload, { cantidad: 1 });
});

test('validarMensaje: y de 0 a 40000 y alto de 200 a 40000', () => {
  for (const mala of [-1, 40001, Infinity, NaN, '10', null]) {
    assert.equal(validarMensaje({ gestek: true, accion: 'ir', y: mala }), null, `y=${mala}`);
  }
  assert.deepEqual(validarMensaje({ gestek: true, accion: 'ir', y: 0 }).payload, { y: 0 });
  assert.deepEqual(validarMensaje({ gestek: true, accion: 'ir', y: 40000 }).payload, { y: 40000 });
  for (const malo of [199, 40001, -5, 'alto']) {
    assert.equal(validarMensaje({ gestek: true, accion: 'altura', alto: malo }), null, `alto=${malo}`);
  }
  assert.deepEqual(validarMensaje({ gestek: true, accion: 'altura', alto: 812.4 }).payload, { alto: 812 });
});

test('validarMensaje: destinos y secciones en lista cerrada', () => {
  for (const d of DESTINOS) assert.ok(validarMensaje({ gestek: true, accion: 'abrir', destino: d }), d);
  for (const malo of ['https://evil.example', '/ajustes', 'javascript:alert(1)', 'AGENDA', '', undefined]) {
    assert.equal(validarMensaje({ gestek: true, accion: 'abrir', destino: malo }), null, String(malo));
  }
  assert.deepEqual(validarMensaje({ gestek: true, accion: 'datos' }).payload, {});
  assert.deepEqual(validarMensaje({ gestek: true, accion: 'datos', seccion: 'agenda' }).payload, { seccion: 'agenda' });
  assert.equal(validarMensaje({ gestek: true, accion: 'datos', seccion: 'asistentes' }), null);
});

test('rutaDeDestino: los 10 destinos', () => {
  const esperado = {
    agenda: '/explorar/feria/agenda',
    mapa: '/explorar/feria/mapa',
    'mi-entrada': '/mis-boletas',
    rueda: '/explorar/feria/rueda',
    'rueda-inscribirse': '/explorar/feria/rueda/inscribirse',
    ranking: '/explorar/feria/ranking',
    legal: '/explorar/feria/legal',
    torneos: '/explorar/feria/torneos',
    networking: '/explorar/feria/networking',
    conectar: '/explorar/feria/conectar',
  };
  assert.deepEqual(Object.keys(esperado).sort(), [...DESTINOS].sort());
  for (const [d, ruta] of Object.entries(esperado)) assert.equal(rutaDeDestino('feria', d, ''), ruta, d);
  assert.equal(rutaDeDestino('feria', 'ajustes', ''), null);
});

test('rutaDeDestino: mi-entrada con y sin código guardado', () => {
  assert.equal(rutaDeDestino('feria', 'mi-entrada', 'FT123456'), '/mi-ticket/FT123456');
  assert.equal(rutaDeDestino('feria', 'mi-entrada', ''), '/mis-boletas');
  assert.equal(rutaDeDestino('feria', 'mi-entrada', null), '/mis-boletas');
});

const BOLETAS = [
  { id: 'gen', nombre: 'General', estado: 'disponible', lista_espera: false },
  { id: 'vip', nombre: 'VIP', estado: 'agotada', lista_espera: true },
  { id: 'est', nombre: 'Estudiante', estado: 'agotada', lista_espera: false },
  { id: 'pre', nombre: 'Preventa', estado: 'pocas', lista_espera: false },
  { id: 'nue', nombre: 'Próxima', estado: 'proximamente', lista_espera: false },
];

test('resolverBoleta: sólo las públicas', () => {
  assert.deepEqual(resolverBoleta(BOLETAS, 'gen'), { boleta: BOLETAS[0] });
  assert.deepEqual(resolverBoleta(BOLETAS, 'pre'), { boleta: BOLETAS[3] });
  /* Privada u oculta: no está en `GESTEK.evento.boletas`, así que no existe. */
  assert.equal(resolverBoleta(BOLETAS, 'privada-de-prensa'), null);
  assert.equal(resolverBoleta(undefined, 'gen'), null);
  /* Agotada sin lista, o que aún no se vende: nada que abrir. */
  assert.equal(resolverBoleta(BOLETAS, 'est'), null);
  assert.equal(resolverBoleta(BOLETAS, 'nue'), null);
});

test('resolverBoleta: agotada con lista de espera', () => {
  assert.deepEqual(resolverBoleta(BOLETAS, 'vip'), { listaEspera: BOLETAS[1] });
});

test('resolverBoleta: sin id, la invitación, la única disponible o bajar a elegir', () => {
  assert.deepEqual(resolverBoleta([BOLETAS[0], BOLETAS[1]], undefined), { boleta: BOLETAS[0] });
  assert.deepEqual(resolverBoleta(BOLETAS, null), { bajarA: 'boletas-de-la-pagina' });
  assert.deepEqual(resolverBoleta([], ''), { bajarA: 'boletas-de-la-pagina' });
  const inv = { id: 'inv', nombre: 'Invitado' };
  assert.deepEqual(resolverBoleta(BOLETAS, null, { invitacion: inv }), { boleta: inv });
});

test('limitador: como mucho 5 cada 10 s', () => {
  let t = 0;
  const pasa = limitador(5, 10000, () => t);
  for (let i = 0; i < 5; i++) assert.equal(pasa(), true);
  assert.equal(pasa(), false);
  t = 9999; assert.equal(pasa(), false);
  t = 10000; assert.equal(pasa(), true);
});

test('horaDeCaducidad: HH:MM, en segundos o en ISO', () => {
  const d = new Date(2026, 11, 2, 9, 5);
  assert.equal(horaDeCaducidad(d.toISOString()), '09:05');
  assert.equal(horaDeCaducidad(Math.floor(d.getTime() / 1000)), '09:05');
  assert.equal(horaDeCaducidad('no'), '');
});
