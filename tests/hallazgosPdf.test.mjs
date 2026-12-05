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
