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
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import {
  VERSION_PUENTE, ACCIONES, DESTINOS, EVENTOS_HOST, SECCIONES,
  validarMensaje, rutaDeDestino, resolverBoleta, limitador, horaDeCaducidad,
  urlExterna, hashSeguro, agrupador, ACCIONES_DE_UI,
  SANDBOX, CAMPOS_CONTEXTO, contextoParaPagina,
} from '../src/lib/puentePagina.js';

const CONTRATO = JSON.parse(readFileSync(new URL('./__fixtures__/contratoPagina.json', import.meta.url), 'utf8'));

test('instantánea: las listas son las del contrato del backend', () => {
  assert.equal(VERSION_PUENTE, CONTRATO.version);
  assert.deepEqual(ACCIONES, CONTRATO.acciones);
  assert.deepEqual(DESTINOS, CONTRATO.destinos);
  assert.deepEqual(EVENTOS_HOST, CONTRATO.eventos_host);
  assert.deepEqual(SECCIONES, CONTRATO.secciones);
});

test('instantánea: el sandbox y los campos de contexto son los del backend', () => {
  assert.equal(SANDBOX, CONTRATO.sandbox);
  assert.deepEqual(CAMPOS_CONTEXTO, CONTRATO.campos_contexto);
  assert.ok(!CONTRATO.campos_contexto.includes('vista_previa'), 'la página no sabe si es vista previa');
});

/* Si el backend está al lado (y en una rama con el puente v2), se compara el
   fixture con sus constantes de verdad. Si no, se omite. */
const RUTA_BACK = new URL('../../gestor-eventos-backend/lib/paginaHtml.js', import.meta.url);
let BACK = null;
try { if (existsSync(RUTA_BACK)) BACK = createRequire(import.meta.url)(RUTA_BACK.pathname); } catch { BACK = null; }
const conBackend = BACK?.SANDBOX && BACK?.CONTEXTO_POR_DEFECTO;
test('fixture contra el backend: sandbox y campos del contexto', { skip: conBackend ? false : 'sin el backend con el puente v2 al lado' }, () => {
  assert.equal(CONTRATO.sandbox, BACK.SANDBOX);
  assert.deepEqual(CONTRATO.campos_contexto, Object.keys(BACK.CONTEXTO_POR_DEFECTO));
});

test('contextoParaPagina: el host manda exactamente los campos del contrato', () => {
  const c = contextoParaPagina({ vista_previa: true, tema: 'claro', hash: '#agenda', token: 'x' }, 900);
  assert.deepEqual(Object.keys(c).sort(), [...CONTRATO.campos_contexto].sort());
  assert.equal(c.tema, 'claro');
  assert.equal(c.hash, '#agenda');
  assert.equal(c.alto_vista, 900);
  assert.equal('vista_previa' in c, false);
  const vacio = contextoParaPagina(null);
  assert.deepEqual(Object.keys(vacio).sort(), [...CONTRATO.campos_contexto].sort());
  assert.deepEqual(vacio, { tema: 'oscuro', idioma: 'es', invitado: false, hash: '', alto_vista: 800, desde_explorador: false, pantalla_completa: false });
  assert.equal(contextoParaPagina({ hash: '#access_token=abc.def' }).hash, '', 'el # se filtra');
});

test('los hosts no mandan `vista_previa` en el contexto', () => {
  for (const f of ['../src/components/public/PaginaHtmlPropia.jsx', '../src/pages/public/VistaPreviaPaginaPage.jsx',
    '../src/pages/public/EventoPublicoPage.jsx']) {
    const codigo = readFileSync(new URL(f, import.meta.url), 'utf8');
    assert.doesNotMatch(codigo, /\bvista_previa\s*:/, f);
  }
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

test('rutaDeDestino: los 12 destinos', () => {
  const esperado = {
    agenda: '/explorar/feria/agenda',
    mapa: '/explorar/feria/mapa',
    'mi-entrada': '/verificar',
    rueda: '/explorar/feria/rueda',
    'rueda-inscribirse': '/explorar/feria/rueda/inscribirse',
    ranking: '/explorar/feria/ranking',
    legal: '/explorar/feria/legal',
    torneos: '/explorar/feria/torneos',
    networking: '/explorar/feria/networking',
    conectar: '/explorar/feria/conectar',
    explorar: '/explorar',
    panel: '/login',
  };
  assert.deepEqual(Object.keys(esperado).sort(), [...DESTINOS].sort());
  for (const [d, ruta] of Object.entries(esperado)) assert.equal(rutaDeDestino('feria', d, ''), ruta, d);
  assert.equal(rutaDeDestino('feria', 'ajustes', ''), null);
});

test('rutaDeDestino: explorar y panel cambian con la sesión', () => {
  assert.equal(rutaDeDestino('feria', 'explorar', '', { conSesion: true }), '/app/explorar');
  assert.equal(rutaDeDestino('feria', 'panel', '', { conSesion: true }), '/inicio');
});

test('rutaDeDestino: mi-entrada con y sin código guardado, con y sin sesión', () => {
  assert.equal(rutaDeDestino('feria', 'mi-entrada', 'FT123456'), '/mi-ticket/FT123456');
  assert.equal(rutaDeDestino('feria', 'mi-entrada', 'FT123456', { conSesion: true }), '/mi-ticket/FT123456');
  /* Anónimo: /mis-boletas exige cuenta y lo mandaba al login. */
  assert.equal(rutaDeDestino('feria', 'mi-entrada', ''), '/verificar');
  assert.equal(rutaDeDestino('feria', 'mi-entrada', null), '/verificar');
  assert.equal(rutaDeDestino('feria', 'mi-entrada', '', { conSesion: true }), '/mis-boletas');
});

test('externo: sólo http(s) absolutas, sin credenciales y acotadas; exige gesto', () => {
  assert.ok(ACCIONES_DE_UI.includes('externo'));
  assert.deepEqual(validarMensaje({ gestek: true, accion: 'externo', url: 'https://ejemplo.com/a?b=1' }),
    { accion: 'externo', payload: { url: 'https://ejemplo.com/a?b=1' } });
  assert.equal(urlExterna('http://ejemplo.com'), 'http://ejemplo.com/');
  for (const mala of ['javascript:alert(1)', 'data:text/html,x', '/explorar/x', '//evil.example', 'https://gestek@evil.example',
    'https://u:p@evil.example', 'ftp://x', '', null, 42, `https://x.co/${'a'.repeat(2048)}`]) {
    assert.equal(validarMensaje({ gestek: true, accion: 'externo', url: mala }), null, String(mala).slice(0, 40));
  }
  /* Lo que sobra no pasa. */
  assert.deepEqual(validarMensaje({ gestek: true, accion: 'externo', url: 'https://a.co', features: 'opener' }).payload,
    { url: 'https://a.co/' });
});

test('hashSeguro: sólo #nombre-corto, como el servidor', () => {
  assert.equal(hashSeguro('#boletas'), '#boletas');
  assert.equal(hashSeguro('agenda_2'), 'agenda_2');
  assert.equal(hashSeguro(''), '');
  assert.equal(hashSeguro('#access_token=abc&type=recovery'), '');
  assert.equal(hashSeguro(`#${'a'.repeat(65)}`), '');
  assert.equal(hashSeguro('#a b'), '');
  assert.equal(hashSeguro(undefined), '');
});

test('agrupador: una en vuelo, una cada 5 s, y si no la última copia', async () => {
  let t = 0;
  let pedidas = 0;
  let soltar;
  const entregas = [];
  const pedir = () => { pedidas++; return new Promise(r => { soltar = r; }); };
  const solicitar = agrupador(pedir, (v, fresca) => entregas.push([v, fresca]), { intervaloMs: 5000, ahora: () => t });
  const tic = () => new Promise(r => setTimeout(r, 0));

  assert.equal(solicitar(), 'pedida');
  await tic();
  for (let i = 0; i < 50; i++) assert.equal(solicitar(), 'en-vuelo');
  assert.equal(pedidas, 1);
  soltar({ v: 1 }); await tic(); await tic();
  assert.deepEqual(entregas, [[{ v: 1 }, true]]);

  t = 4999;
  assert.equal(solicitar(), 'copia');
  assert.deepEqual(entregas.at(-1), [{ v: 1 }, false]);
  assert.equal(pedidas, 1);

  t = 5000;
  assert.equal(solicitar(), 'pedida');
  await tic();
  assert.equal(pedidas, 2);
  /* Forzar (tras una reserva) con una en vuelo: se repite al terminar. */
  assert.equal(solicitar(true), 'en-vuelo');
  soltar({ v: 2 }); await tic(); await tic(); await tic();
  assert.equal(pedidas, 3);
  soltar({ v: 3 }); await tic(); await tic();
  assert.deepEqual(entregas.slice(-2), [[{ v: 2 }, true], [{ v: 3 }, true]]);
});

test('agrupador: si falla, contesta con la copia (o nada si no hay)', async () => {
  const entregas = [];
  let fallar = true;
  let t = 0;
  const solicitar = agrupador(() => (fallar ? Promise.reject(new Error('x')) : Promise.resolve({ ok: 1 })),
    (v) => entregas.push(v), { intervaloMs: 5000, ahora: () => t });
  solicitar();
  await new Promise(r => setTimeout(r, 5));
  assert.deepEqual(entregas, []);
  fallar = false; t = 6000; solicitar();
  await new Promise(r => setTimeout(r, 5));
  fallar = true; t = 12000; solicitar();
  await new Promise(r => setTimeout(r, 5));
  assert.deepEqual(entregas, [{ ok: 1 }, { ok: 1 }]);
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

test('vigiaAltura: un tramo desbocado se tolera, una reactivación, y al segundo queda topado', async () => {
  const { vigiaAltura } = await import('../src/lib/puentePagina.js');
  const v = vigiaAltura();
  /* Carga normal y un <details> que abre y cierra. */
  assert.equal(v(2000), 2000);
  assert.equal(v(2600), 2600);
  assert.equal(v(2000), 2000);
  /* Primer tramo (100vh): 4 saltos de 600 → el puente se congela. */
  let h = 2000;
  for (let i = 0; i < 4; i++) { h += 600; assert.equal(v(h), h); }
  /* Un clic lo reactiva: crece otro tramo y, al completarlo, se topa. */
  for (let i = 0; i < 3; i++) { h += 600; assert.equal(v(h), h); }
  const tope = h;
  assert.equal(v(h + 600), null);
  /* Más clics: ya no crece otro tramo. */
  for (let i = 0; i < 10; i++) assert.equal(v(tope + 600 * (i + 1)), null);
  /* Bajar sí se acepta, y volver a subir hasta el tope también. */
  assert.equal(v(tope - 1000), tope - 1000);
  assert.equal(v(tope), tope);
  assert.equal(v(tope + 1), null);
});

test('vigiaAltura: muchas subidas pequeñas también cuentan como tramo', async () => {
  const { vigiaAltura } = await import('../src/lib/puentePagina.js');
  const v = vigiaAltura();
  let h = 1000; v(h);
  let nulos = 0;
  for (let i = 0; i < 200; i++) { h += 100; if (v(h) === null) nulos++; }
  assert.ok(nulos > 0);
  assert.ok(nulos < 200);
});
