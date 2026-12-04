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
  /* La paleta sigue en el formulario; el tema le suma el estilo de los campos. */
  assert.match(pag, /<form onSubmit=\{submit\} className=\{`grid-form[^`]*`\}\s*style=\{\{ \.\.\.\(varsDeMarca\(paleta\) \|\| \{\}\), \.\.\.camposTema\.style \}\}/);
  assert.match(pag, /background: `linear-gradient\(135deg, \$\{paleta\.papel\} 0%, \$\{paleta\.papel\} 60%, \$\{paleta\.banda\} 100%\)`/);
  assert.match(pag, /chip-marca-activo/);
  const css = readFileSync('src/index.css', 'utf8');
  assert.match(css, /\.chip-marca-activo \{[\s\S]*?var\(--brand-primary, rgb\(var\(--color-accent\)\)\)/);
});

/* ── Vincular o no: «si es que se quiere» ───────────────────────────── */
test('apagar «Usar estos colores en la página» deja la página como estaba', () => {
  const diseno = { fondo: '#02ab9f', colores: { VIP: '#f47c22' } };
  assert.ok(paletaEscarapela(pj(diseno), 'VIP'));
  assert.equal(paletaEscarapela(pj({ ...diseno, vincular_paleta: false }), 'VIP'), null);
  // Sin la clave (eventos de antes) sigue vinculada: es lo que ya hacía.
  assert.ok(paletaEscarapela(pj({ ...diseno, vincular_paleta: undefined }), 'VIP'));
});

test('la paleta sale de la escarapela que se diseña e imprime, no de un carné por tipo', () => {
  /* Un carné digital propio para VIP (variante con `tipos: ['VIP']`) no
     tiene colores de papel: nadie los edita. La escarapela de VIP se imprime
     con la variante general, así que la página tiene que leer ésa. */
  const pageJson = { wallet: { variantes: [
    { id: 'v1', nombre: 'General', publico: 'asistentes', tipos: [], fondo: '#02ab9f', colores: { VIP: '#f47c22' } },
    { id: 'v2', nombre: 'Carné VIP', publico: 'asistentes', tipos: ['VIP'], estilo: 'oscuro' },
  ] } };
  const p = paletaEscarapela(pageJson, 'VIP');
  assert.equal(p?.banda, '#f47c22');
  assert.equal(p?.papel, '#02ab9f');
});

test('disenoDeEntrada: la misma boleta en la landing, la confirmación, /mi-ticket y la descarga', async () => {
  const { disenoDeEntrada } = await import('../src/lib/paletaEscarapela.js');
  const d = disenoDeEntrada(pj({ fondo: '#02ab9f', colores: { VIP: '#f47c22' } }), 'VIP');
  assert.equal(d.estilo, 'escarapela');
  assert.equal(d.banda, '#f47c22');
  // Apagado: el diseño del carné tal cual.
  assert.equal(disenoDeEntrada(pj({ fondo: '#02ab9f', vincular_paleta: false }), 'VIP').estilo, WALLET_DEFECTO.estilo);
  for (const f of ['src/pages/public/EventoPublicoPage.jsx', 'src/pages/public/MiTicketPage.jsx',
    'src/components/public/DescargarEntrada.jsx', 'src/components/public/EnviarEntrada.jsx',
    'src/pages/events/editor/blocks.jsx']) {
    assert.match(readFileSync(f, 'utf8'), /disenoDeEntrada\(/, `${f} no usa disenoDeEntrada`);
  }
});

test('la imagen PNG de la boleta también pinta el estilo escarapela', () => {
  const png = readFileSync('src/lib/tarjetaPng.jsx', 'utf8');
  assert.match(png, /d\.estilo === 'escarapela'/);
  assert.match(png, /const tinta = d\.estilo === 'escarapela' \? d\.texto/);
});

test('el interruptor está en Diseñar escarapela y se guarda con el diseño', () => {
  const ed = readFileSync('src/pages/events/workspace/asistentes/CredencialesSection.jsx', 'utf8');
  assert.match(ed, /checked=\{cfg\.vincular_paleta !== false\}/);
  assert.match(ed, /set\(\{ vincular_paleta: e\.target\.checked \}\)/);
});
