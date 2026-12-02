import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leer = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8');
const formulario = leer('pages/events/tabs/FormularioTab.jsx');
const checkout = leer('pages/events/workspace/comercial/CheckoutSection.jsx');
const emails = leer('pages/events/workspace/comercial/EmailsSection.jsx');
const credenciales = leer('pages/events/workspace/asistentes/CredencialesSection.jsx');
const agenda = leer('pages/events/tabs/agenda/AgendaLista.jsx');
const promos = leer('pages/events/workspace/comercial/PromocionesSection.jsx');

const barra = /sticky bottom-0 z-20[^"]*env\(safe-area-inset-bottom\)[^"]*border-t[^"]*sm:static/;

test('#18 barra de guardado pegajosa en móvil', () => {
  for (const [n, s] of [['formulario', formulario], ['checkout', checkout], ['emails', emails], ['credenciales', credenciales]]) {
    assert.match(s, barra, n);
  }
});

test('#34 pie de plantillas de correo apilado en móvil', () => {
  assert.match(emails, /flex-col-reverse sm:flex-row/);
  assert.match(emails, /btn-primary w-full sm:w-auto/);
});

test('#32 acciones de pregunta en su propia fila en móvil', () => {
  assert.match(formulario, /flex flex-col sm:flex-row sm:items-start gap-2/);
  assert.match(formulario, /justify-end gap-1 sm:pt-6/);
});

test('#19 lista de agenda: hora arriba en móvil', () => {
  assert.match(agenda, /flex flex-col sm:flex-row/);
  assert.match(agenda, /sm:w-20/);
  assert.match(agenda, /whitespace-nowrap[^"]*uppercase tracking-widest/);
  assert.match(agenda, /sm:opacity-0 sm:group-hover:opacity-100/);
});

test('#25 promociones: grids de una columna y formulario plegado en móvil', () => {
  assert.doesNotMatch(promos, /className="grid grid-cols-2 gap-3"/);
  assert.match(promos, /grid-cols-1 sm:grid-cols-2/);
  assert.match(promos, /matchMedia\??\.?\('\(max-width: 639px\)'\)/);
  assert.match(promos, /hidden sm:block/);
});
