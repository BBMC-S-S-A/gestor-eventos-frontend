/* La página pública toma los colores de la escarapela del evento.
 * Ver src/lib/paletaEscarapela.js.
 * Correr: node --test tests/ */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { paletaEscarapela, varsDeMarca, disenoConEscarapela } from '../src/lib/paletaEscarapela.js';
import { WALLET_DEFECTO } from '../src/lib/wallet.js';

const pj = (v) => ({ wallet: { variantes: [{ id: 'v1', nombre: 'A', publico: 'asistentes', tipos: [], ...v }] } });

test('un evento que no diseñó su escarapela no cambia de aspecto', () => {
  assert.equal(paletaEscarapela(pj({}), 'General'), null);
  assert.equal(paletaEscarapela(pj({ fondo: '#ffffff' }), 'General'), null);
  assert.equal(paletaEscarapela(null, 'General'), null);
  assert.equal(varsDeMarca(null), undefined);
});

test('cada evento usa SUS colores: papel, banda del tipo y texto', () => {
  const p = paletaEscarapela(pj({ fondo: '#02ab9f', colores: { VIP: '#f47c22' }, texto: '#fbf3db' }), 'VIP');
  assert.equal(p.papel, '#02ab9f');
  assert.equal(p.banda, '#f47c22');
  assert.equal(p.texto, '#fbf3db');
  // Otro tipo sin banda propia usa el papel como acento.
  assert.equal(paletaEscarapela(pj({ fondo: '#02ab9f' }), 'General').banda, '#02ab9f');
  // El papel por tipo gana al general.
  assert.equal(paletaEscarapela(pj({ fondo: '#02ab9f', fondos: { VIP: '#111111' } }), 'VIP').papel, '#111111');
});

test('el botón siempre se lee, aunque la banda sea clara', () => {
  const clara = paletaEscarapela(pj({ colores: { VIP: '#fbf3db' } }), 'VIP');
  assert.notEqual(clara.botonTexto.toLowerCase(), '#fbf3db');
  const v = varsDeMarca(clara);
  assert.equal(v['--brand-boton'], clara.boton);
  assert.equal(v['--brand-boton-texto'], clara.botonTexto);
});

test('la tarjeta digital hereda la escarapela sólo si sigue con los colores de fábrica', () => {
  const p = paletaEscarapela(pj({ fondo: '#02ab9f', colores: { VIP: '#f47c22' } }), 'VIP');
  assert.equal(disenoConEscarapela({ ...WALLET_DEFECTO }, p).estilo, 'escarapela');
  const propia = { ...WALLET_DEFECTO, color1: '#123456' };
  assert.deepEqual(disenoConEscarapela(propia, p), propia);
  assert.deepEqual(disenoConEscarapela({ ...WALLET_DEFECTO, estilo: 'oscuro' }, p).estilo, 'oscuro');
  assert.deepEqual(disenoConEscarapela({ ...WALLET_DEFECTO }, null).estilo, 'gradiente');
});

test('la tarjeta crece con su contenido y no corta el logo', () => {
  const card = readFileSync('src/components/public/WalletCard.jsx', 'utf8')
    .replace(/\/\*[\s\S]*?\*\//g, '');
  assert.doesNotMatch(card, /minHeight: 220/);
  assert.doesNotMatch(card, /aspect-\[16\/10\]|aspectRatio: '16 \/ 10'/);
  assert.match(card, /sm:min-h-\[220px\]/);
  assert.match(card, /h-8 sm:h-10 w-auto max-w-\[4\.5rem\] sm:max-w-\[6rem\] object-contain/);
});

test('la portada tiene tope de alto SIN cambiar su proporción', () => {
  const pag = readFileSync('src/pages/public/EventoPublicoPage.jsx', 'utf8');
  assert.match(pag, /aspectRatio: ratio, maxHeight: '58vh', maxWidth: `calc\(58vh \* \$\{numeroDeProporcion\(ratio\)\}\)`/);
  assert.match(pag, /setAjuste\(dif > 1\.05 \|\| dif < 0\.95 \? 'contain' : 'cover'\)/);
});

test('el formulario de registro lleva la paleta: franja de cabecera, botones y opción elegida', () => {
  const pag = readFileSync('src/pages/public/EventoPublicoPage.jsx', 'utf8');
  assert.match(pag, /const paleta = useMemo\(\(\) => paletaEscarapela\(evento\?\.page_json, tipo\?\.nombre\)/);
  assert.match(pag, /<form onSubmit=\{submit\} className="grid-form" style=\{varsDeMarca\(paleta\)\}>/);
  assert.match(pag, /background: `linear-gradient\(135deg, \$\{paleta\.papel\} 0%, \$\{paleta\.papel\} 60%, \$\{paleta\.banda\} 100%\)`/);
  assert.match(pag, /chip-marca-activo/);
  const css = readFileSync('src/index.css', 'utf8');
  assert.match(css, /\.chip-marca-activo \{[\s\S]*?var\(--brand-primary, rgb\(var\(--color-accent\)\)\)/);
});
