import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { formularioDeBoleta, cabeceraFormulario, camposFormulario, estiloCompra, TEMA_DEFECTO } from '../src/lib/temaPagina.js';

/* El formulario de reserva se diseña desde el tema: `compra` para todo el
   evento y `boletas.disenos[].formulario` para las boletas de un diseño. */

const TEMA = {
  compra: { ...TEMA_DEFECTO.compra, titulo: 'Reserva tu cupo', cabecera: 'solida', colores: { ...TEMA_DEFECTO.compra.colores, cabecera: '#F47C22', acento: '#02AB9F' } },
  boletas: { disenos: [
    { nombre: 'Muestra', tipos: ['t-muestra'], formulario: { titulo: 'Tu cupo en la feria', cabecera: 'heredar', campos: 'linea', nota: null, colores: { cabecera: '#0E372E', campo_fondo: '#FFFFFF' } } },
    { nombre: 'Sin formulario', tipos: ['t-otra'] },
  ] },
};

test('formularioDeBoleta: el diseño de la boleta manda y lo que deja en null o heredar sale de compra', () => {
  const f = formularioDeBoleta(TEMA, 't-muestra');
  assert.equal(f.titulo, 'Tu cupo en la feria');
  assert.equal(f.cabecera, 'solida', '«heredar» se queda con la de compra');
  assert.equal(f.campos, 'linea');
  assert.equal(f.colores.cabecera, '#0E372E');
  assert.equal(f.colores.acento, '#02AB9F', 'los colores que no dice vienen de compra');
  assert.equal(f.colores.campo_fondo, '#FFFFFF');
});

test('formularioDeBoleta: boletas sin diseño o con diseño sin formulario usan compra tal cual', () => {
  assert.equal(formularioDeBoleta(TEMA, 't-otra'), TEMA.compra);
  assert.equal(formularioDeBoleta(TEMA, 'x'), TEMA.compra);
  assert.equal(formularioDeBoleta(null, 'x'), null);
});

test('cabeceraFormulario: auto deja la de siempre; sólida, degradado, imagen y ninguna se pintan', () => {
  assert.equal(cabeceraFormulario({ cabecera: 'auto' }), null);
  const s = cabeceraFormulario({ cabecera: 'solida', colores: { cabecera: '#F47C22' } });
  assert.equal(s.franja, true);
  assert.equal(s.style.background, '#F47C22');
  assert.ok(s.style.color, 'elige un color de texto que se lea');
  const d = cabeceraFormulario({ cabecera: 'degradado', colores: { cabecera: '#F47C22', acento: '#FFB700', cabecera_texto: '#2B1B0B' } });
  assert.match(d.style.background, /linear-gradient\(135deg, #F47C22 0%, #FFB700 100%\)/);
  assert.equal(d.style.color, '#2B1B0B');
  const i = cabeceraFormulario({ cabecera: 'imagen', cabecera_imagen: 'https://x.test/a.jpg', colores: {} });
  assert.match(i.style.background, /url\("https:\/\/x\.test\/a\.jpg"\)/);
  const mala = cabeceraFormulario({ cabecera: 'imagen', cabecera_imagen: 'javascript:alert(1)', colores: { cabecera: '#111111' } });
  assert.doesNotMatch(mala.style.background, /javascript/);
  assert.equal(cabeceraFormulario({ cabecera: 'ninguna', colores: {} }).franja, false);
});

test('camposFormulario: sólo pone atributos y variables de lo que el tema dice', () => {
  assert.deepEqual(camposFormulario({ campos: 'relleno', colores: {} }), { attrs: {}, style: {} });
  const c = camposFormulario({ campos: 'contorno', colores: { campo_fondo: '#fff', campo_borde: '#ccc' } });
  assert.equal(c.attrs['data-campos'], 'contorno');
  assert.equal(c.style['--campo-fondo'], '#fff');
  assert.equal(c.style['--campo-borde'], '#ccc');
  assert.ok(!('--campo-texto' in c.style));
  const b = camposFormulario({ colores: { acento: '#0E372E', boton_texto: '#FBF3DB' } });
  assert.equal(b.style['--brand-boton'], '#0E372E', 'el botón del tema manda sobre el de la escarapela');
  assert.equal(b.style['--brand-boton-texto'], '#FBF3DB');
});

test('estiloCompra: el color del texto del botón se puede fijar', () => {
  const s = estiloCompra({ colores: { acento: '#02AB9F', boton_texto: '#111111' } });
  assert.equal(s['--brand-boton'], '#02AB9F');
  assert.equal(s['--brand-boton-texto'], '#111111');
});

test('el formulario de reserva usa el diseño de su boleta y deja ocultar «¿Ya te registraste antes?»', () => {
  const src = readFileSync(new URL('../src/pages/public/EventoPublicoPage.jsx', import.meta.url), 'utf8');
  assert.match(src, /formularioDeBoleta\(temaPagina, tipo\?\.id\)/);
  assert.match(src, /compraPropia=\{compraTema\}/);
  assert.match(src, /compraTema\?\.mostrar_ya_registrado !== false && <TraerMisDatos/);
  assert.match(src, /compraTema\?\.texto_cancelar \|\| 'Cancelar'/);
  assert.doesNotMatch(src, /Pagá|Escaneá/, 'tuteo, no voseo');
});

test('estiloCompra: con fondo propio y sin texto, el texto del modal es el que se lee sobre ese fondo', () => {
  assert.equal(estiloCompra({ colores: { fondo: '#FBF3DB' } })['--compra-texto'], '#15171C', 'crema → texto oscuro');
  assert.equal(estiloCompra({ colores: { fondo: '#0E372E' } })['--compra-texto'], '#FFFFFF', 'verde oscuro → texto claro');
  assert.equal(estiloCompra({ colores: { fondo: '#FBF3DB', texto: '#0E372E' } })['--compra-texto'], '#0E372E', 'el texto propio manda');
  assert.ok(!('--compra-texto' in (estiloCompra({ colores: { acento: '#02AB9F' } }) || {})), 'sin fondo ni texto, nada');
});

test('index.css: dentro de un modal con texto propio, campos, recuadros y botones secundarios toman ese color', () => {
  const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
  assert.match(css, /\[data-compra-texto\] :is\(\.input, \.input-form\) \{ background-color: color-mix/);
  assert.match(css, /\[data-compra-texto\] :is\(\.btn-secondary, \.btn-ghost\)/);
  assert.match(css, /\.bg-bg\) \{ background-color: color-mix/);
  const src = readFileSync(new URL('../src/pages/public/EventoPublicoPage.jsx', import.meta.url), 'utf8');
  assert.match(src, /data-compra-texto=\{compra\?\.colores\?\.texto \|\| compra\?\.colores\?\.fondo \? '' : undefined\}/);
});

test('agenda: el color de texto de tema.espacio llega a los títulos y textos de cada sesión', () => {
  const css = readFileSync(new URL('../src/index.css', import.meta.url), 'utf8');
  assert.match(css, /\[data-espacio-texto\] \.text-text-1 \{ color: var\(--esp-texto\); \}/);
  const pag = readFileSync(new URL('../src/pages/public/AgendaPublicaPage.jsx', import.meta.url), 'utf8');
  assert.equal((pag.match(/data-espacio-texto=/g) || []).length, 2, 'en la lista y en cada tarjeta');
});
