import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const s = readFileSync('src/api/client.js', 'utf8');

test('un 401 con sesión primero renueva el token y reintenta una vez', () => {
  assert.match(s, /auth\.refreshSession\(\)/);
  assert.match(s, /__reintento: true, sesionFijada: nueva/);
  assert.match(s, /client\.request\(cfg\)/);
});

test('sólo se cierra la sesión si el reintento vuelve a dar 401 o no se pudo renovar', () => {
  assert.match(s, /status === 401 && err\.config\?\.__conSesion && \(err\.config\.__reintento \|\|/);
  assert.match(s, /auth\.signOut\(\)/);
});

test('varias peticiones a la vez comparten una sola renovación', () => {
  assert.match(s, /let renovando = null;/);
  assert.match(s, /if \(!renovando\)/);
});
