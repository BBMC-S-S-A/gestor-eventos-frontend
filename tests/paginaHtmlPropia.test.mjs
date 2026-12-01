/* Página propia en HTML: aislada en un iframe con sandbox, y conectada a
 * GESTEK sólo por mensajes de su propio iframe. Correr: node --test tests/ */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leer = (f) => readFileSync(f, 'utf8');

test('el HTML propio va en un iframe aislado, nunca en la página de GESTEK', () => {
  const c = leer('src/components/public/PaginaHtmlPropia.jsx');
  assert.match(c, /sandbox=\{SANDBOX\}/);
  assert.doesNotMatch(c, /allow-same-origin/);
  assert.doesNotMatch(c, /dangerouslySetInnerHTML/);
  assert.match(c, /e\.source !== ref\.current\.contentWindow/);
});

test('la página pública la usa y decide qué hacer con lo que pide', () => {
  const p = leer('src/pages/public/EventoPublicoPage.jsx');
  assert.match(p, /activePage\?\.modo === 'html' && activePage\?\.tiene_html/);
  assert.match(p, /<PaginaHtmlPropia slug=\{slug\} paginaId=\{activePage\.id\}/);
});

test('el modo desarrollador ofrece el prompt y pegar el HTML', () => {
  const e = leer('src/pages/events/editor/PaginaPropiaHtml.jsx');
  assert.match(e, /eventosApi\.promptPagina\(evento\.id\)/);
  assert.match(e, /Copiar prompt para tu IA/);
  assert.match(e, /guardar_pagina_html/);
  assert.match(leer('src/pages/events/editor/ExperienceBuilder.jsx'), /\{ \.\.\.p, modo: 'html', html \}/);
});

test('la CSP deja enmarcar la página propia desde la API', () => {
  for (const f of ['index.html', 'public/.htaccess', 'vercel.json']) {
    assert.match(leer(f), /frame-src 'self' https:\/\/api\.gestekeventost\.dpdns\.org/, f);
  }
});
