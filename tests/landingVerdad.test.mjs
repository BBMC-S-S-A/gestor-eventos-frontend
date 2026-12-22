/* Landing verdadera: sin integraciones ni proveedores inventados, navegación
 * nueva, /precios, franja de casos destacados y cláusula de cifras agregadas. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const leer = (rel) => fs.readFileSync(path.join(RAIZ, rel), 'utf8');

const PUBLICAS = [
  'src/pages/public/LandingHomePage.jsx',
  'src/pages/public/ComoFuncionaPage.jsx',
  'src/pages/public/ProductoPage.jsx',
  'src/pages/public/PreciosPage.jsx',
  'src/pages/public/FAQPage.jsx',
  'src/pages/public/landing/Secciones.jsx',
  'src/pages/public/landing/CasosDestacados.jsx',
  'src/components/layout/PublicNavbar.jsx',
  'src/components/layout/PublicFooter.jsx',
];

test('las páginas públicas no nombran integraciones ni proveedores', () => {
  for (const f of PUBLICAS) {
    assert.doesNotMatch(leer(f), /HubSpot|Salesforce|Zapier|Mailchimp|n8n|Supabase|Vercel|Render\b/, f);
  }
});

test('Cómo funciona: sin casos inventados y con la franja real', () => {
  const s = leer('src/pages/public/ComoFuncionaPage.jsx');
  assert.doesNotMatch(s, /USE_CASES|Kick-off anual|Semana de innovación/);
  assert.match(s, /<CasosDestacados/);
  assert.match(s, /API REST y webhooks para conectarlo con tu CRM, tu correo o tus hojas de cálculo/);
});

test('el video no se pinta mientras no haya URL', () => {
  const s = leer('src/pages/public/landing/Secciones.jsx');
  assert.match(s, /export const VIDEO_URL = null/);
  assert.match(s, /if \(!VIDEO_URL\) return null/);
  assert.doesNotMatch(s, /Video en camino/i);
});

test('el inicio no presume cifras que no se pueden demostrar', () => {
  const s = leer('src/pages/public/LandingHomePage.jsx');
  assert.doesNotMatch(s, /funciones construidas/);
  assert.match(s, /<CadenaCasos/);
});

test('la barra y el pie traen los enlaces nuevos', () => {
  const n = leer('src/components/layout/PublicNavbar.jsx');
  for (const to of ["'/casos'", "'/precios'", "'/explorar'"]) assert.ok(n.includes(`to: ${to}`), to);
  assert.doesNotMatch(n, /to: '\/faq'/);
  assert.match(n, /to:\s*'\/cotizar'|to="\/cotizar"/);
  assert.match(n, /Cotiza tu evento/);
  assert.match(n, /Iniciar sesión/);
  const f = leer('src/components/layout/PublicFooter.jsx');
  assert.match(f, /'\/faq'|to="\/faq"/);
  assert.match(f, /\/precios/);
});

test('/precios existe, con los dos planes y el correo', () => {
  assert.match(leer('src/App.jsx'), /path="\/precios"/);
  const p = leer('src/pages/public/PreciosPage.jsx');
  assert.match(p, /Hasta 100 entradas por evento/);
  assert.match(p, /to="\/register"|to="\/register"/);
  assert.match(p, /to="\/cotizar"/);
  assert.match(p, /mailto:\$\{CORREO_COTIZACION\}/);
  assert.match(leer('src/lib/enlacesPublicos.js'), /CORREO_COTIZACION = 'gestek02@gmail\.com'/);
  assert.doesNotMatch(p, /\$\s?\d|COP\s?\d/);
});

test('la franja del inicio pide la lista única de casos y calla si falla', () => {
  const s = leer('src/pages/public/landing/CasosDestacados.jsx');
  assert.match(s, /casosPublicos\(\)/);
  /* Ya no hay un campo «destacado» aparte (el rótulo «Eventos destacados» sí). */
  assert.doesNotMatch(s, /\.destacados?|destacados?\s*[:=]/);
  assert.match(s, /if \(!casos\.length\) return null/);
  assert.match(s, /\.catch\(/);
  assert.match(leer('src/api/eventos.js'), /casosPublicos\s*: \(params = \{\}\)/);
});

test('el editor de soporte publica y ordena; ya no hay un «destacado» aparte', () => {
  const s = leer('src/pages/events/workspace/CasoExitoSection.jsx');
  assert.match(s, /Publicado/);
  assert.match(s, /Orden/);
  assert.doesNotMatch(s, /destacado/);
});

test('piezas del inicio, franja y /casos salen de la MISMA lista (casosPublicos)', () => {
  const figuras = leer('src/pages/public/landing/FigurasFondo.jsx');
  assert.match(figuras, /eventosApi\.casosPublicos\(\)/);
  assert.doesNotMatch(figuras, /eventosApi\.publicos\(/);
  assert.match(figuras, /to=\{`\/casos\/\$\{ev\.slug\}`\}/);
  assert.match(leer('src/pages/public/CasosPage.jsx'), /casosPublicos\(/);
});

test('los términos incluyen la cláusula de cifras agregadas', () => {
  const s = leer('src/pages/public/TerminosPage.jsx');
  assert.match(s, /Uso de cifras agregadas de los eventos/);
  assert.match(s, /anónimas/);
  assert.match(s, /Nunca publicamos ni compartimos datos personales/);
});
