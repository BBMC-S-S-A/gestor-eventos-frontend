import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leer = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), 'utf8');

test('#45 campana: panel fijo con margen en móvil', () => {
  assert.match(leer('components/layout/TopBar.jsx'), /fixed left-3 right-3 top-14 sm:absolute/);
});
test('#47 MiTrabajoWidget traduce el estado', () => {
  const s = leer('components/widgets/items/MiTrabajoWidget.jsx');
  assert.match(s, /en_revision: 'En revisión'/);
  assert.match(s, /etiquetaEstado\(s\.estado\)/);
});
test('#48 MiTicket: botones tipo pill y compartir condicionado', () => {
  const s = leer('pages/public/MiTicketPage.jsx');
  assert.match(s, /rounded-full px-4 py-2\.5/);
  assert.match(s, /typeof navigator\.share === 'function'/);
  assert.match(s, /navigator\.share\(/);
});
test('#49 WalletCard: nombre en dos líneas', () => {
  assert.match(leer('components/public/WalletCard.jsx'), /line-clamp-2 break-words">\{nombre\}/);
});
test('#50 Cómo funciona: viñetas dentro', () => {
  assert.match(leer('pages/settings/SettingsPage.jsx'), /list-disc list-inside/);
});
test('#51 sin textos de desarrollador ni secciones viejas', () => {
  assert.doesNotMatch(leer('pages/events/workspace/comercial/EmailsSection.jsx'), /disparador en el backend/);
  assert.doesNotMatch(leer('pages/events/workspace/DocumentosSection.jsx'), /pendiente de backend/);
  assert.match(leer('pages/events/workspace/comercial/SeoSection.jsx'), /Resumen → Analytics/);
  assert.match(leer('pages/events/workspace/IntegracionesSection.jsx'), /<b>Entradas y dinero → Pagos<\/b>/);
  assert.match(leer('pages/events/workspace/asistentes/InvitacionesSection.jsx'), /Asistentes → Acreditación/);
  assert.doesNotMatch(leer('pages/events/workspace/comercial/CheckoutSection.jsx'), /en Comercial → Boletas/);
  assert.doesNotMatch(leer('pages/events/editor/canvas/CanvasEditor.jsx'), /Comercial → Boletas/);
});
test('#52 Automatizaciones: sin Guardar si no hay reglas', () => {
  assert.match(leer('pages/events/workspace/AutomatizacionesSection.jsx'), /reglas\.length === 0 \? 'hidden' : 'btn-primary'/);
});
