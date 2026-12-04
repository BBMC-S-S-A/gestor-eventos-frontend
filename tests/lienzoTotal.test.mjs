/* «Lienzo total»: el diseño de la página pública del evento es del cliente, con
 * tres cosas que GESTEK protege (integridad de los datos, marca de agua, y
 * «Explorar eventos» sólo desde el explorador). */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  resolverTema, TEMA_DEFECTO, ordenarBloques, textoSobre, atributosLienzo, estiloLienzo, estiloCompra, estiloTarjetaBoleta, estiloEspacio,
} from '../src/lib/temaPagina.js';
import ESQUEMA from '../src/lib/temaEsquema.js';
import { vinoDelExplorador, arrastrarOrigen, ESTADO_EXPLORADOR } from '../src/lib/origenExplorador.js';

const leer = (p) => readFileSync(p, 'utf8');

/* ── Tema ───────────────────────────────────────────────────────────────── */

test('el tema trae tipografía, disposición, compra, Espacio y marca de agua, con los defectos de siempre', () => {
  const t = resolverTema({});
  for (const k of ['tipografia', 'disposicion', 'compra', 'espacio', 'marca_agua']) assert.ok(t[k], k);
  assert.equal(t.tipografia.titulos, 'marca');
  assert.equal(t.boletas.contenedor, false);
  assert.equal(t.compra.texto_codigo, '¿Tienes un código?');
});

test('el tema se sanea al pintar: una fuente o un color fuera de contrato vuelven al defecto', () => {
  const t = resolverTema({
    tipografia: { titulos: 'x; } *{display:none', escala: 9 },
    compra: { colores: { acento: 'red; position:fixed' } },
    disposicion: { orden_bloques: ['tickets', 'tickets'] },
  });
  assert.equal(t.tipografia.titulos, 'marca');
  assert.equal(t.tipografia.escala, 1);
  assert.equal(t.compra.colores.acento, null);
  assert.deepEqual(t.disposicion.orden_bloques, []);
});

test('cada fuente del esquema tiene su regla en el CSS (nada llega a font-family sin pasar por la lista)', () => {
  const css = leer('src/index.css');
  const fuentes = ESQUEMA.reglas['tipografia.titulos'].v;
  for (const f of fuentes.filter(x => x !== 'marca')) {
    assert.match(css, new RegExp(`\\[data-ft="${f}"\\]`), `títulos ${f}`);
    assert.match(css, new RegExp(`\\[data-fx="${f}"\\]`), `texto ${f}`);
  }
  const a = atributosLienzo(resolverTema({ tipografia: { titulos: 'serif', mayusculas_titulos: true } }));
  assert.equal(a['data-ft'], 'serif');
  assert.ok('data-mayus' in a);
});

test('escala: sólo hay estilo cuando difiere de 1', () => {
  assert.equal(estiloLienzo(resolverTema({})), undefined);
  assert.deepEqual(estiloLienzo(resolverTema({ tipografia: { escala: 1.1 } })), { zoom: 1.1 });
});

test('ordenarBloques: lo nombrado va primero, el resto conserva su orden, y la compra nunca se oculta', () => {
  const b = ['portada', 'texto', 'tickets', 'faq', 'texto'].map((type, i) => ({ type, id: i }));
  assert.deepEqual(ordenarBloques(b, { orden_bloques: [] }).map(x => x.id), [0, 1, 2, 3, 4]);
  assert.deepEqual(ordenarBloques(b, { orden_bloques: ['tickets', 'faq'] }).map(x => x.type), ['tickets', 'faq', 'portada', 'texto', 'texto']);
  assert.deepEqual(ordenarBloques(b, { ocultar_bloques: ['faq', 'texto', 'tickets'] }).map(x => x.type), ['portada', 'tickets']);
  assert.deepEqual(ordenarBloques(null, {}), []);
});

test('textoSobre elige blanco u oscuro según el acento', () => {
  assert.equal(textoSobre('#FFD400'), '#15171C');
  assert.equal(textoSobre('#1B1240'), '#FFFFFF');
  assert.equal(textoSobre('rgb(250, 250, 250)'), '#15171C');
  assert.equal(textoSobre('var(--brand-primary)'), '#FFFFFF');
});

test('compra, tarjeta y Espacio traducen colores a estilo, sin tocar lo que no se pidió', () => {
  assert.equal(estiloCompra(resolverTema({}).compra), undefined);
  const c = estiloCompra(resolverTema({ compra: { radio: 'sm', colores: { fondo: '#111111', acento: '#E5322D' } } }).compra);
  assert.equal(c.background, '#111111');
  assert.equal(c['--brand-boton'], '#E5322D');
  assert.equal(c['--brand-boton-texto'], '#FFFFFF');
  assert.equal(c.borderRadius, '6px');
  assert.deepEqual(estiloTarjetaBoleta(null), {});
  assert.equal(estiloTarjetaBoleta({ borde: '#fff' }).borderColor, '#fff');
  assert.equal(estiloEspacio({ colores: { acento: '#0f0' }, radio: 'md' })['--gk-acento'], '#0f0');
});

/* ── Origen: «Explorar eventos» sólo desde el explorador ──────────────── */

test('sólo cuenta como «vino del explorador» la señal explícita de la navegación', () => {
  assert.equal(vinoDelExplorador(ESTADO_EXPLORADOR), true);
  for (const s of [undefined, null, {}, { desdeExplorador: 'si' }, { desdeExplorador: 1 }]) assert.equal(vinoDelExplorador(s), false);
  assert.deepEqual(arrastrarOrigen(true), { state: ESTADO_EXPLORADOR });
  assert.deepEqual(arrastrarOrigen(false), {});
});

test('la tarjeta del explorador pone la señal; la barra y el pie la exigen; las secciones la arrastran', () => {
  assert.match(leer('src/pages/public/ExplorarPage.jsx'), /state=\{ESTADO_EXPLORADOR\}/);
  const barra = leer('src/components/public/BarraSalidas.jsx');
  assert.match(barra, /standalone \|\| !desdeExplorador \|\| !nav\.explorar\.visible/);
  assert.match(barra, /arrastrarOrigen\(desdeExplorador\)/);
  const pagina = leer('src/pages/public/EventoPublicoPage.jsx');
  assert.match(pagina, /!isStandalone && desdeExplorador && tema\.pie\.mostrar_volver/);
  assert.match(pagina, /desdeExplorador=\{desdeExplorador\}/);
  assert.match(leer('src/components/public/BarraEvento.jsx'), /arrastrarOrigen\(desde\)/);
});

/* ── Marca de agua ────────────────────────────────────────────────────── */

test('la marca de agua va fuera de `tema.pie`, sin interruptor, y las sub-páginas y la boleta también la llevan', () => {
  const pagina = leer('src/pages/public/EventoPublicoPage.jsx');
  assert.match(pagina, /<MarcaAgua tema=\{tema\}/);
  assert.doesNotMatch(pagina, /PoweredBy/, 'la marca blanca ya no puede apagar la marca de agua');
  const i = pagina.indexOf('<MarcaAgua');
  const abre = pagina.lastIndexOf('{tema.pie.visible && (', i);
  const cierraPie = pagina.indexOf(')}', abre);
  assert.ok(cierraPie < i, '<MarcaAgua> quedó dentro del bloque que `pie.visible` apaga');
  const marca = leer('src/components/public/MarcaAgua.jsx').replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(marca, /visible|ocultar|sinFirma/, 'MarcaAgua no puede tener un interruptor');
  assert.match(marca, /Eventos gestionados con/);
  const layout = leer('src/components/layout/PublicLayout.jsx');
  assert.match(layout, /<MarcoTemaEvento/);
  assert.match(layout, /esPaginaTicket && <MarcaAguaEvento/);
  assert.match(leer('src/components/public/MarcoTemaEvento.jsx'), /<MarcaAgua tema=\{tema\}/);
});

/* ── Boletas, compra y entrada ────────────────────────────────────────── */

test('la lista de boletas va suelta por defecto (sin la caja duplicada «Boletas disponibles»)', () => {
  const b = leer('src/pages/events/editor/blocks.jsx');
  assert.match(b, /!B \|\| B\.contenedor \?/);
  assert.match(b, /TT\?\.etiqueta_agotado/);
  assert.match(b, /TT\?\.etiqueta_gratis/);
});

test('el formulario de compra obedece al tema y el código promocional va en tuteo', () => {
  const p = leer('src/pages/public/EventoPublicoPage.jsx');
  assert.doesNotMatch(p, /Tienés/);
  assert.match(p, /compraTema\?\.texto_codigo \|\| '¿Tienes un código\?'/);
  assert.match(p, /ESTILO_MODAL\[compra\?\.estilo\]/);
  assert.match(p, /data-compra/);
});

test('«Ver mi entrada» sin sesión pide correo Y código, y no queda tapada por la portada', () => {
  const b = leer('src/components/public/BoletaConocida.jsx');
  assert.match(b, /eventosApi\.miEntrada\(slug, \{ email/);
  assert.match(b, /type="email"/);
  assert.match(b, /relative z-10/);
  assert.match(leer('src/api/eventos.js'), /\/mi-entrada/);
});

test('el Espacio del evento obedece a `tema.espacio`', () => {
  const a = leer('src/pages/public/AgendaPublicaPage.jsx');
  assert.match(a, /useTemaEvento\(slug\)/);
  assert.match(a, /E\.encabezado \|\|/);
  assert.match(a, /D\?\.vista === 'tarjetas'/);
});

test('disenos de boleta: el saneado conserva varios diseños con sus tipos y descarta ids inválidos', async () => {
  const { resolverTema } = await import('../src/lib/temaPagina.js');
  const t = resolverTema({ version: 1, boletas: { disenos: [
    { nombre: 'Oro', tipos: ['a1', 'b2', 'mal id'], etiqueta: 'VIP', colores: { acento: '#FFD60A' } },
    { nombre: 'Noche', tipos: ['c3'], estilo: 'cristal' },
  ] } });
  assert.equal(t.boletas.disenos.length, 2);
  assert.deepEqual(t.boletas.disenos[0].tipos, ['a1', 'b2']);
  assert.equal(t.boletas.disenos[0].colores.acento, '#FFD60A');
  assert.equal(t.boletas.disenos[0].estilo, 'heredar');
  assert.equal(t.boletas.disenos[1].estilo, 'cristal');
});
