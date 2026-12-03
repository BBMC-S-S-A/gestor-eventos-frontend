/* Casos de éxito: páginas públicas, rutas, API y editor de soporte.
 *
 * Sólo cifras agregadas y anónimas, y la identidad del EVENTO, no la de la
 * cuenta organizadora. Correr: node --test tests/ */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leer = (p) => readFileSync(p, 'utf8');
const app = leer('src/App.jsx');
const api = leer('src/api/eventos.js');
const lista = leer('src/pages/public/CasosPage.jsx');
const caso = leer('src/pages/public/CasoExitoPage.jsx');
const editor = leer('src/pages/events/workspace/CasoExitoSection.jsx');
const workspace = leer('src/pages/events/workspace/EventWorkspace.jsx');

test('las rutas /casos y /casos/:slug son públicas', () => {
  assert.match(app, /path="\/casos"\s+element=\{<CasosPage \/>\}/);
  assert.match(app, /path="\/casos\/:slug"\s+element=\{<CasoExitoPage \/>\}/);
  const publicas = app.indexOf('<PublicLayout />');
  assert.ok(app.indexOf('path="/casos"') > publicas && app.indexOf('path="/casos"') < app.indexOf('path="/login"'));
});

test('la API apunta a los endpoints de casos', () => {
  assert.match(api, /\/eventos\/publicos\/casos'/);
  assert.match(api, /\/eventos\/publicos\/casos\/\$\{encodeURIComponent\(slug\)\}/);
  assert.match(api, /client\.put\(`\/eventos\/\$\{id\}\/caso-exito`/);
});

test('el caso no muestra datos del organizador ni personales', () => {
  for (const src of [lista, caso]) {
    assert.doesNotMatch(src.replace(/\/\*[\s\S]*?\*\//g, ''), /organizador|owner|avatar|email|telefono|codigo/i);
  }
});

test('el caso trae estadísticas formateadas es-CO, funciones, galería, testimonio y CTA', () => {
  assert.match(leer('src/lib/casoExito.js'), /Intl\.NumberFormat\('es-CO'\)/);
  assert.match(caso, /Funciones de GESTEK que usó/);
  assert.match(caso, /ev\.gallery/);
  assert.match(caso, /caso\.testimonio/);
  assert.match(caso, /¿Quieres un evento así\?/);
  assert.match(caso, /to="\/register"/);
  assert.match(caso, /colorSeguro\(br\.primary/);
});

test('el ingreso sólo se pinta si el servidor lo mandó', () => {
  assert.match(caso, /m\.ingreso_total != null &&/);
});

test('el editor es sólo para soporte y guarda por la API', () => {
  assert.match(editor, /mi_rol === 'Soporte'/);
  assert.match(editor, /eventosApi\.guardarCasoExito\(evento\.id/);
  assert.match(editor, /Ver caso de éxito/);
  assert.match(workspace, /esSoporteDelEvento\(evento\) && <CasoExitoSection/);
});

test('la página del caso muestra necesidad, ayuda, cifras curadas y secciones; sin ceros falsos', () => {
  assert.match(caso, /caso\.necesidad/);
  assert.match(caso, /caso\.ayuda/);
  assert.match(caso, /caso\.cifras/);
  assert.match(caso, /caso\.secciones/);
  assert.match(caso, /m\.asistentes > 0/);
  assert.doesNotMatch(caso, /m\.asistentes != null/);
});

test('el editor de soporte carga y guarda necesidad, ayuda, cifras y secciones', async () => {
  assert.match(editor, /textoACifras\(f\.cifras\)/);
  assert.match(editor, /textoASecciones\(f\.secciones\)/);
  assert.match(editor, /placeholder="La necesidad/);
  const l = await import('../src/lib/casoExito.js');
  const cifras = [{ valor: 'Más de 5.000', etiqueta: 'asistentes' }];
  assert.deepEqual(l.textoACifras(l.cifrasATexto(cifras)), cifras);
  assert.deepEqual(l.textoACifras('sin barra\n | x\nMás de 3 | y'), [{ valor: 'Más de 3', etiqueta: 'y' }]);
  const sec = [{ titulo: 'Torneos', items: ['a', 'b'] }, { titulo: 'Charlas', items: ['c'] }];
  assert.deepEqual(l.textoASecciones(l.seccionesATexto(sec)), sec);
  assert.deepEqual(l.textoASecciones('suelta\n## Vacía\n## Otra\nx'), [{ titulo: 'Otra', items: ['x'] }]);
  assert.deepEqual(l.textoALista(l.listaATexto(['uno', 'dos'])), ['uno', 'dos']);
});
