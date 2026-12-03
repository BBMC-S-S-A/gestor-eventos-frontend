/* El editor enseña lo mismo que la página publicada, el bloque de boletas se
 * acomoda a SU ancho, la lista de Boletas trae el enlace de cada entrada y la
 * vista previa de «Exportar como iframe» enseña lo que se exporta.
 * Correr: node --test tests/ */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leer = (f) => readFileSync(f, 'utf8');
const bloques = leer('src/pages/events/editor/blocks.jsx');
const css = leer('src/index.css');

test('el editor no enseña entradas privadas ni «solo por enlace»', () => {
  assert.match(bloques, /\.filter\(t => t\.visible_publico !== false && !t\.privada\);/);
});

test('la tarjeta de boleta decide por el ancho del bloque, no de la pantalla', () => {
  assert.match(bloques, /className=\{`boletas-cq /);
  assert.doesNotMatch(bloques, /sm:grid sm:grid-cols-\[minmax\(0,20rem\)_1fr\]/);
  assert.match(css, /\.boletas-cq \{ container: boletas \/ inline-size; \}/);
  assert.match(css, /@container boletas \(min-width: 34rem\)/);
});

test('el tamaño de la boleta se elige en el bloque', () => {
  assert.match(bloques, /const ANCHO_TARJETA = \{ pequena: '14rem', normal: '20rem', grande: '26rem' \};/);
  assert.match(bloques, /\['sin', 'Sin tarjeta'\]/);
  assert.match(bloques, /data\?\.tamano_tarjeta !== 'sin'/);
});

test('con el panel de propiedades abierto, la lista de secciones cede su sitio', () => {
  const ed = leer('src/pages/events/editor/ExperienceBuilder.jsx');
  assert.match(ed, /\$\{sel \? 'hidden 2xl:flex' : 'hidden lg:flex'\}/);
});

test('cada tarjeta de Boletas dice quién llega y copia su enlace', () => {
  const tab = leer('src/pages/events/tabs/TicketsTab.jsx');
  assert.match(tab, /<AccesoEnTarjeta ticket=\{ticket\} slug=\{slug\} \/>/);
  assert.match(tab, /\?entrada=\$\{ticket\.enlace_entrada\}/);
  assert.match(tab, /\/invitacion\?inv=\$\{e\.token\}/);
  assert.match(tab, /grid grid-cols-1 sm:grid-cols-2 gap-3/);
});

test('exportar «sólo el botón» enseña el botón, no la sección', () => {
  const m = leer('src/pages/events/editor/ExportIframeModal.jsx');
  assert.match(m, /alcance === 'boton' \? \(/);
  assert.match(m, /srcDoc=\{paginaDePrueba\(codigoFinal\)\}/);
  assert.match(m, /fondo-damero/);
});
