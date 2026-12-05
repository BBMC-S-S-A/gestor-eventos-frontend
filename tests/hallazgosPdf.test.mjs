import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const jsx = (d) => readdirSync(d).flatMap(n => { const p = join(d, n); return statSync(p).isDirectory() ? jsx(p) : (p.endsWith('.jsx') ? [p] : []); });

test('Marca ya no ofrece ocultar la firma de GESTEK (es un invariante)', () => {
  const s = readFileSync('src/pages/events/workspace/WhiteLabelSection.jsx', 'utf8');
  assert.doesNotMatch(s, /ocultar_marca/);
  assert.match(s, /va siempre al pie de la página pública/);
});

test('la auditoría no pinta objetos como [object Object]', () => {
  const s = readFileSync('src/pages/events/tabs/EquipoTab.jsx', 'utf8');
  assert.match(s, /valorAuditoria\(v\)/);
  assert.match(s, /function valorAuditoria/);
});

test('tuteo: no quedan formas de voseo en los textos de la interfaz', () => {
  const VOS = /["'`>][^"'`<]*\b(podés|tenés|querés|sabés|pegás|subís|cerrás|reiniciás|escuchás|participás|Activá|escribinos|Pagá|Escaneá)\b/;
  const malos = jsx('src').filter(f => VOS.test(readFileSync(f, 'utf8')));
  assert.deepEqual(malos, []);
});

test('Mi Espacio y Explorar siguen el parámetro de la URL aunque ya estés en la página', () => {
  const me = readFileSync('src/pages/espacio/MiEspacioPage.jsx', 'utf8');
  assert.match(me, /const \{ search \} = useLocation\(\);[\s\S]*get\('tab'\)/);
  const ex = readFileSync('src/pages/public/ExplorarPage.jsx', 'utf8');
  assert.match(ex, /const \{ search \} = useLocation\(\);[\s\S]*get\('ver'\) === 'vacantes'/);
});

test('Analytics: la asistencia se mide sobre boletas válidas', () => {
  assert.match(readFileSync('src/pages/events/tabs/AnalyticsTab.jsx', 'utf8'), /tickets_validos \?\? r\.tickets_pagados/);
});
