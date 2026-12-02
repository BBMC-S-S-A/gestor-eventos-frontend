/* Lote L1-A: tokens de contraste, objetivos táctiles, estados semánticos,
 * desborde de pestañas y la página de muestra sólo en desarrollo.
 * Correr: node --test tests/ */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { desbordeDe, scrollParaVer } from '../src/lib/desborde.js';

const css = readFileSync('src/index.css', 'utf8');
const tw = readFileSync('tailwind.config.js', 'utf8');

const L = (rgb) => {
  const c = rgb.map(v => v / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

// Bloques :root (claro) y .dark (oscuro) de index.css.
const claro = css.slice(css.indexOf(':root {'), css.indexOf('.dark {') > 0 ? css.indexOf('.dark {') : undefined);
const oscuro = css.slice(css.indexOf('.dark {'));
const token = (bloque, nombre) => {
  const m = bloque.match(new RegExp(`${nombre}\\s*:\\s*(\\d+) (\\d+) (\\d+)`));
  assert.ok(m, `falta ${nombre}`);
  return m.slice(1, 4).map(Number);
};

test('text-3 y el dorado como texto pasan AA (4,5:1) en claro', () => {
  for (const fondo of ['--color-bg', '--color-surface', '--color-surface-2']) {
    assert.ok(ratio(token(claro, '--color-text-3'), token(claro, fondo)) >= 4.5, `text-3 sobre ${fondo}`);
    assert.ok(ratio(token(claro, '--color-accent-text'), token(claro, fondo)) >= 4.5, `accent-text sobre ${fondo}`);
  }
  assert.ok(ratio(token(claro, '--color-on-accent'), token(claro, '--color-accent')) >= 4.5, 'tinta sobre latón');
});

test('text-3 y el dorado pasan AA en oscuro', () => {
  for (const fondo of ['--color-bg', '--color-surface', '--color-surface-2']) {
    assert.ok(ratio(token(oscuro, '--color-text-3'), token(oscuro, fondo)) >= 4.5, `text-3 sobre ${fondo}`);
    assert.ok(ratio(token(oscuro, '--color-accent-text'), token(oscuro, fondo)) >= 4.5, `accent-text sobre ${fondo}`);
  }
  assert.ok(ratio(token(oscuro, '--color-on-primary'), token(oscuro, '--color-primary')) >= 4.5, 'tinta sobre primary');
});

test('cada estado tiene texto AA sobre su fondo, en claro y en oscuro', () => {
  for (const e of ['info', 'progreso', 'ok', 'alerta', 'error', 'neutro']) {
    for (const [nombre, bloque] of [['claro', claro], ['oscuro', oscuro]]) {
      const r = ratio(token(bloque, `--estado-${e}-texto`), token(bloque, `--estado-${e}-fondo`));
      assert.ok(r >= 4.5, `${e} en ${nombre}: ${r.toFixed(2)}`);
    }
  }
});

test('badge-blue y badge-purple ya no son dorados', () => {
  assert.match(css, /\.badge-blue\s*\{[^}]*estado-info/);
  assert.match(css, /\.badge-purple\s*\{[^}]*estado-progreso/);
  assert.doesNotMatch(css, /\.badge-blue\s*\{[^}]*primary/);
});

test('el dorado sólo cambia como TEXTO: bg-accent sigue siendo el de marca', () => {
  assert.match(tw, /textColor:\s*\{[\s\S]*--color-accent-text/);
  assert.match(tw, /accent\s*:\s*\{\s*DEFAULT: 'rgb\(var\(--color-accent\)/);
});

test('objetivos táctiles de 44 px sólo con pointer: coarse', () => {
  const bloque = css.slice(css.indexOf('@media (pointer: coarse)'));
  assert.ok(bloque.length > 30, 'falta el bloque pointer: coarse');
  for (const sel of ['.btn', '.btn-sm', '.btn-icon', '.input', 'select']) assert.ok(bloque.includes(sel), sel);
  assert.match(bloque, /min-height: var\(--tactil-min\)/);
  assert.match(css, /--tactil-min\s*:\s*44px/);
});

test('desbordeDe dice por qué lado queda contenido', () => {
  assert.equal(desbordeDe({ scrollLeft: 0, scrollWidth: 300, clientWidth: 300 }), 'ninguno');
  assert.equal(desbordeDe({ scrollLeft: 0, scrollWidth: 301, clientWidth: 300 }), 'ninguno');
  assert.equal(desbordeDe({ scrollLeft: 0, scrollWidth: 600, clientWidth: 300 }), 'fin');
  assert.equal(desbordeDe({ scrollLeft: 150, scrollWidth: 600, clientWidth: 300 }), 'ambos');
  assert.equal(desbordeDe({ scrollLeft: 299.5, scrollWidth: 600, clientWidth: 300 }), 'inicio');
  assert.equal(desbordeDe({ scrollLeft: -150, scrollWidth: 600, clientWidth: 300 }), 'ambos');
  assert.equal(desbordeDe(), 'ninguno');
});

test('scrollParaVer trae la pestaña activa a la vista sin mover lo que ya se ve', () => {
  const fila = { scrollLeft: 0, clientWidth: 300 };
  assert.equal(scrollParaVer(fila, { offsetLeft: 100, offsetWidth: 80 }), 0);
  assert.equal(scrollParaVer(fila, { offsetLeft: 400, offsetWidth: 80 }), 400 + 80 + 32 - 300);
  assert.equal(scrollParaVer({ scrollLeft: 200, clientWidth: 300 }, { offsetLeft: 50, offsetWidth: 80 }), 18);
  assert.equal(scrollParaVer({ scrollLeft: 200, clientWidth: 300 }, { offsetLeft: 10, offsetWidth: 80 }), 0);
});

test('los componentes base existen y la muestra /dev/ui sólo vive en desarrollo', () => {
  for (const c of ['PageHeader', 'IconButton', 'StatusBadge', 'EmptyState', 'ErrorState', 'Skeleton', 'SaveBar', 'Tabs']) {
    assert.ok(existsSync(`src/components/ui/${c}.jsx`), c);
  }
  const app = readFileSync('src/App.jsx', 'utf8');
  assert.match(app, /import\.meta\.env\.DEV \? lazy\(\(\) => import\('\.\/pages\/dev\/MuestraUiPage\.jsx'\)\) : null/);
  assert.match(app, /\{MuestraUiPage && <Route path="\/dev\/ui"/);
});

test('IconButton exige nombre accesible y SaveBar avisa al salir', () => {
  const ib = readFileSync('src/components/ui/IconButton.jsx', 'utf8');
  assert.match(ib, /aria-label=\{label\}/);
  const sb = readFileSync('src/components/ui/SaveBar.jsx', 'utf8');
  assert.match(sb, /addEventListener\('beforeunload'/);
  assert.match(sb, /removeEventListener\('beforeunload'/);
});

test('los tonos de estado no se pierden del CSS aunque se compongan en tiempo de ejecución', () => {
  assert.match(tw, /safelist:\s*\[\{ pattern: \/\^estado-\(info\|progreso\|ok\|alerta\|error\|neutro\)\$\/ \}\]/);
});
