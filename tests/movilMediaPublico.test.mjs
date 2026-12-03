/* Móvil (390px) en pantallas públicas y listados: QR de /mi-ticket arriba,
   barra de compra fija, filtros plegables, tarjeta sin solape y tareas tocables. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leer = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const ticket = leer('src/pages/public/MiTicketPage.jsx');
const evento = leer('src/pages/public/EventoPublicoPage.jsx');
const lista = leer('src/pages/events/EventsListPage.jsx');
const espacio = leer('src/components/widgets/espacio/EspacioWidgets.jsx');

test('#27 mi-ticket: QR sube tras el título en móvil y Row no trunca', () => {
  assert.match(ticket, /flex flex-col sm:block/);
  assert.match(ticket, /order-\[-2\] sm:order-none[^"]*flex flex-col items-center/);
  assert.match(ticket, /aspect-\[3\/1\] sm:aspect-video/);
  assert.match(ticket, /flex-col[^"]*sm:flex-row/);
  assert.doesNotMatch(ticket, /text-right truncate/);
});

test('#28 landing: barra superior en una fila y Compartir solo icono', () => {
  /* La barra y su botón Compartir viven en BarraSalidas (texto e icono del tema). */
  const barra = leer('src/components/public/BarraSalidas.jsx');
  assert.match(barra, /flex-nowrap sm:flex-wrap/);
  assert.match(barra, /aria-label=\{cfg\.texto\}/);
  assert.match(barra, /hidden sm:inline/);
});

test('#28 landing: barra de compra fija solo móvil con condiciones de ocultado', () => {
  assert.match(evento, /sm:hidden fixed inset-x-0 bottom-0 z-30/);
  assert.match(evento, /safe-area-inset-bottom/);
  assert.match(evento, /!kiosco && !evento\.cancelado && tiposActivos\.length > 0 && !hayModal/);
  assert.match(evento, /tiposActivos\.length === 1\) setReservaTipo\(tiposActivos\[0\]\)/);
  assert.match(evento, /id=\{block\.type === 'tickets' \? 'boletas-de-la-pagina'/);
  assert.match(evento, /sm:hidden h-24/);
});

test('#29 /eventos: filtros tras botón en móvil', () => {
  assert.match(lista, /sm:hidden[^"]*"[^>]*>\s*\{t\('Filtros'\)\}\{nFiltros > 0/);
  assert.match(lista, /filtrosAbiertos \? 'flex' : 'hidden'\} sm:contents/);
});

test('#30 tarjeta de evento deja sitio al botón ⋯', () => {
  assert.match(lista, /p-4 pr-14 sm:pr-4/);
});

test('#31 mis tareas: zona de toque 40px y título a 2 líneas', () => {
  assert.match(espacio, /className="group\/c w-10 h-10/);
  assert.match(espacio, /w-\[18px\] h-\[18px\] rounded-full/);
  assert.match(espacio, /line-clamp-2[^>]*>\{t\.titulo\}/);
});
