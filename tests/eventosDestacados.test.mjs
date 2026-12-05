import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const leer = (r) => readFileSync(new URL('../' + r, import.meta.url), 'utf8');

test('/casos se llama «Eventos destacados» en el menú, el pie y la portada', () => {
  assert.match(leer('src/components/layout/PublicNavbar.jsx'), /label: 'Eventos destacados'/);
  assert.match(leer('src/components/layout/PublicFooter.jsx'), /'Eventos destacados'\]/);
  assert.doesNotMatch(leer('src/pages/public/landing/CasosDestacados.jsx'), /'Casos de éxito'/);
});

test('/casos usa la cadena de «Cómo funciona»: un eslabón por evento y uno final para cotizar', () => {
  const s = leer('src/pages/public/CasosPage.jsx');
  assert.match(s, /<CadenaEslabones pasos=\{pasos\}>/);
  assert.match(s, /cierre: true/);
  assert.match(s, /to="\/cotizar"/);
  assert.match(s, /onMouseEnter=\{\(\) => setAbierta\(true\)\}/);
  assert.match(s, /Los mejores eventos se promocionan solos/);
});
