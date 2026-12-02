import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leer = (r) => readFileSync(new URL(`../src/pages/events/${r}`, import.meta.url), 'utf8');

test('#35 documento editable de al menos 36px en teléfono', () => {
  const s = leer('tabs/AcreditadosTab.jsx');
  assert.match(s, /!h-9 sm:!h-6/);
  assert.match(s, /PencilIcon/);
  assert.doesNotMatch(s, /<> · <span className="font-mono">/);
});

test('#36 tareas: TouchSensor con retardo y selector de estado en móvil', () => {
  const s = leer('tabs/TareasTab.jsx');
  assert.match(s, /TouchSensor/);
  assert.match(s, /delay: 200, tolerance: 5/);
  assert.match(s, /w-full sm:hidden/);
  assert.match(s, /onMover\(tarea\.id, e\.target\.value\)/);
});

test('#37 derechos: chevron y segunda línea para activo/eliminar', () => {
  const s = leer('tabs/DerechosTab.jsx');
  assert.match(s, /aria-expanded=\{abierto\}/);
  assert.match(s, /basis-full sm:basis-0/);
  assert.match(s, /M9 6l6 6-6 6/);
});

test('#38 auditoría: fecha bajo el actor en teléfono', () => {
  const s = leer('tabs/EquipoTab.jsx');
  assert.match(s, /sm:hidden text-\[11px\][^>]*> · \{fmt\(a\.created_at\)\}/);
  assert.match(s, /hidden sm:block text-\[11px\][^>]*>\{fmt\(a\.created_at\)\}/);
});

test('#39 franjas por aprobar: botones en segunda línea', () => {
  const s = leer('tabs/AgendaTab.jsx');
  assert.match(s, /flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2\.5/);
  assert.match(s, /basis-full sm:basis-0/);
});

test('#40 participación: no muestra porcentajes mayores de 100', () => {
  const s = leer('tabs/agenda/ParticipacionResumen.jsx');
  assert.match(s, /pctBruto <= 100/);
});

test('#41 torneo: insignia de formato sin partirse', () => {
  const s = leer('tabs/TorneoTab.jsx');
  assert.match(s, /flex items-center gap-2 flex-wrap/);
  assert.match(s, /badge badge-blue text-\[10px\] whitespace-nowrap/);
});

test('#43 marca: botón Ver vista previa en teléfono', () => {
  const s = leer('workspace/WhiteLabelSection.jsx');
  assert.match(s, /Ver vista previa/);
  assert.match(s, /lg:hidden mt-4/);
  assert.match(s, /hidden lg:block lg:sticky/);
});

test('#44 analytics: rango de fechas en su línea', () => {
  const s = leer('tabs/AnalyticsTab.jsx');
  assert.match(s, /justify-between flex-wrap gap-x-4 gap-y-1 mt-3 text-xs/);
  assert.match(s, /tabular-nums w-full sm:w-auto/);
});
