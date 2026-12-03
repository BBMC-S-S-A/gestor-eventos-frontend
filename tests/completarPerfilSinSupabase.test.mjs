/* FL-03: Completar perfil escribía en `profiles` con el cliente de Supabase del
 * navegador. Con la autenticación propia ese cliente no tiene sesión y, sin
 * Supabase, bloquea el alta de todos los usuarios nuevos. Ahora va por
 * PATCH /me. Correr: node --test tests/ */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const pagina = readFileSync('src/pages/CompletarPerfilPage.jsx', 'utf8');

test('Completar perfil no usa el cliente de Supabase', () => {
  assert.doesNotMatch(pagina, /lib\/supabase/);
  assert.doesNotMatch(pagina, /\.from\(['"]profiles['"]\)/);
});

test('Completar perfil guarda la fila de profiles con PATCH /me', () => {
  assert.match(pagina, /import \{ meApi \} from '\.\.\/api\/me\.js';/);
  assert.match(pagina, /await meApi\.actualizar\(\{[\s\S]*telefono\s*: telefonoCompleto[\s\S]*\}\);/);
});
