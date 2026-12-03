/* N2: un tipo de bloque (o de elemento del lienzo) igual a una clave del
 * prototipo —`constructor`, `__proto__`, `toString`…— no se trata como un
 * bloque. Antes `BLOCKS['constructor']` era truthy, su `.Preview` undefined, y
 * React lanzaba «Element type is invalid» tumbando la landing pública.
 * Además, un bloque que lanza al pintarse se omite (BloqueSeguro) en vez de
 * llevarse la página entera.
 *
 * Correr: node --test tests/tipoPropio.test.mjs */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { propio, propioConComponente } from '../src/lib/tipoPropio.js';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const PROTO = ['constructor', '__proto__', 'toString', 'hasOwnProperty', 'valueOf', 'isPrototypeOf', '__defineGetter__'];

test('propio: sólo claves propias del catálogo', () => {
  const Pv = () => null;
  const cat = { agenda: { label: 'Agenda', Preview: Pv }, roto: { label: 'Sin Preview' } };
  assert.equal(propio(cat, 'agenda'), cat.agenda);
  assert.equal(propioConComponente(cat, 'agenda', 'Preview'), cat.agenda);
  assert.equal(propio(cat, 'roto'), cat.roto);
  assert.equal(propioConComponente(cat, 'roto', 'Preview'), null, 'sin componente no se pinta');
  for (const k of [...PROTO, 'noExiste', '', null, undefined, 42, {}, ['agenda']]) {
    assert.equal(propio(cat, k), null, String(k));
    assert.equal(propioConComponente(cat, k, 'Preview'), null, String(k));
  }
  assert.equal(propio(null, 'agenda'), null);
});

test('ningún BLOCKS[...] / ELEMENTOS[...] indexado con un tipo que viene de datos', () => {
  for (const f of [
    'src/pages/public/EventoPublicoPage.jsx', 'src/pages/public/EmbedPage.jsx',
    'src/pages/events/editor/ExperienceBuilder.jsx', 'src/pages/events/editor/VistaDesarrollador.jsx',
    'src/pages/events/editor/canvas/elementos.jsx', 'src/pages/events/editor/canvas/CanvasEditor.jsx',
  ]) {
    const src = readFileSync(join(RAIZ, f), 'utf8');
    const usos = [...src.matchAll(/\b(BLOCKS|ELEMENTOS)\[([^\]]+)\]/g)].map(m => m[0])
      .filter(u => u !== 'BLOCKS[k]'); // Object.keys(BLOCKS).map(k => BLOCKS[k]): claves propias
    assert.deepEqual(usos, [], f);
  }
});

test('render: tipos del prototipo se omiten y un bloque que lanza se omite', async () => {
  const { build } = await import('esbuild');
  const dir = mkdtempSync(join(tmpdir(), 'tipo-propio-'));
  try {
    const abs = (p) => JSON.stringify(join(RAIZ, p));
    const entrada = join(dir, 'entrada.jsx');
    writeFileSync(entrada, `
      import { createElement as h } from 'react';
      import { renderToString } from 'react-dom/server';
      import { ElementoRender } from ${abs('src/pages/events/editor/canvas/elementos.jsx')};
      import { bloqueDe, infoBloque } from ${abs('src/pages/events/editor/blocks.jsx')};
      import BloqueSeguro from ${abs('src/components/public/BloqueSeguro.jsx')};
      export { h, renderToString, ElementoRender, bloqueDe, infoBloque, BloqueSeguro };
    `);
    const salida = join(dir, 'salida.cjs');
    await build({
      entryPoints: [entrada], bundle: true, platform: 'node', format: 'cjs', outfile: salida,
      jsx: 'automatic', logLevel: 'silent', nodePaths: [join(RAIZ, 'node_modules')],
      loader: { '.png': 'dataurl', '.jpg': 'dataurl', '.svg': 'dataurl', '.webp': 'dataurl', '.css': 'empty' },
      define: { 'import.meta.env': '{"DEV":false,"PROD":true,"MODE":"test"}', 'import.meta.url': '"file:///x"' },
    });
    // CJS: así react-dom/server puede hacer sus require('stream'). Un solo React (el del paquete).
    const m = createRequire(import.meta.url)(salida);
    const h = m.h;

    for (const k of PROTO) {
      assert.equal(m.bloqueDe(k), null, k);
      assert.equal(m.infoBloque(k), null, k);
      assert.doesNotThrow(() => m.renderToString(h(m.ElementoRender, { el: { id: 'e', type: 'bloque', props: { bloque: k } }, evento: {}, publico: true })), k);
    }
    assert.ok(m.bloqueDe('agenda'), 'un tipo real sigue existiendo');
    assert.ok(m.bloqueDe('tickets'));

    /* En el servidor React no aplica error boundaries, así que se comprueba el
       contrato de BloqueSeguro tal cual lo usa React en el navegador:
       getDerivedStateFromError → estado roto → render null, y el error a consola. */
    const B = m.BloqueSeguro;
    assert.deepEqual(B.getDerivedStateFromError(new Error('bloque roto')), { roto: true });
    const sano = new B({ nombre: 'agenda', children: 'HIJOS' });
    assert.equal(sano.render(), 'HIJOS');
    const roto = new B({ nombre: 'agenda', children: 'HIJOS' });
    roto.state = { ...roto.state, ...B.getDerivedStateFromError(new Error('x')) };
    assert.equal(roto.render(), null, 'el bloque roto se omite');
    const errores = [];
    const orig = console.error;
    console.error = (...a) => errores.push(a.map(String).join(' '));
    try { roto.componentDidCatch(new Error('bloque roto'), { componentStack: '' }); } finally { console.error = orig; }
    assert.equal(errores.length, 1);
    assert.match(errores[0], /agenda/);
    assert.match(errores[0], /bloque roto/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('valorPropio: tablas consultadas con un trozo de la URL', async () => {
  const { valorPropio } = await import('../src/lib/tipoPropio.js');
  const ESPECIALES = { agenda: () => null };
  const ALIAS = { boletas: 'boleteria' };
  for (const k of ['constructor', '__proto__', 'toString', 'hasOwnProperty', 'valueOf']) {
    assert.equal(valorPropio(ESPECIALES, k), undefined, k);
    assert.equal(valorPropio(ALIAS, k), undefined, k);
  }
  assert.equal(typeof valorPropio(ESPECIALES, 'agenda'), 'function');
  assert.equal(valorPropio(ALIAS, 'boletas'), 'boleteria');
  assert.equal(valorPropio(ALIAS, undefined), undefined);
});
