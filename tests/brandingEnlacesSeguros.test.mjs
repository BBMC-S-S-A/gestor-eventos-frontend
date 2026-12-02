/* Enlaces de la marca en las páginas públicas.
 *
 * La marca del organizador (`branding.web`, `branding.instagram`, el logo) y
 * las redes del evento se pintan en `<a href>` e `<img src>`. React 18 no
 * bloquea un `javascript:` en un href: si un valor así llega a la base es XSS
 * almacenado para cada visitante. El backend lo valida al guardar; esto es la
 * segunda barrera.
 *
 * Correr: node --test tests/ */

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { enlaceSeguro, imagenSegura, enlaceInstagram } from '../src/lib/enlaceSeguro.js';

const PELIGROSOS = [
  'javascript:alert(1)',
  'JaVaScRiPt:alert(document.cookie)',
  '  javascript:alert(1)',
  'java\tscript:alert(1)',
  'vbscript:msgbox(1)',
  'data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==',
  'file:///etc/passwd',
  'blob:https://x.co/1',
  '//evil.co/x',
  '/ruta/relativa',
];

test('enlaceSeguro sólo deja pasar http(s)', () => {
  for (const v of PELIGROSOS) assert.equal(enlaceSeguro(v), null, JSON.stringify(v));
  for (const v of [null, undefined, 42, {}, ['https://a.co'], '']) assert.equal(enlaceSeguro(v), null);
  assert.equal(enlaceSeguro('https://mi-empresa.co'), 'https://mi-empresa.co/');
  assert.equal(enlaceSeguro(' http://a.co/x?y=1 '), 'http://a.co/x?y=1');
  assert.equal(enlaceSeguro('mi-empresa.co/eventos'), 'https://mi-empresa.co/eventos');
});

test('imagenSegura admite http(s), imágenes base64 y rutas del propio sitio', () => {
  for (const v of PELIGROSOS.filter(v => v !== '/ruta/relativa')) {
    assert.equal(imagenSegura(v), null, JSON.stringify(v));
  }
  assert.equal(imagenSegura('/archivos/logo.png'), '/archivos/logo.png');
  assert.equal(imagenSegura('/\\evil.co/x.png'), null);
  assert.equal(imagenSegura('data:image/png;base64,AAAA'), 'data:image/png;base64,AAAA');
  assert.equal(imagenSegura('data:image/svg+xml;base64,AAAA'), null);
  assert.equal(imagenSegura('https://cdn.co/l.png'), 'https://cdn.co/l.png');
});

test('enlaceInstagram convierte @usuario y usuario en la URL del perfil', () => {
  assert.equal(enlaceInstagram('@miempresa'), 'https://instagram.com/miempresa');
  assert.equal(enlaceInstagram('mi.empresa_2'), 'https://instagram.com/mi.empresa_2');
  assert.equal(enlaceInstagram('https://instagram.com/miempresa'), 'https://instagram.com/miempresa');
  for (const v of PELIGROSOS) assert.equal(enlaceInstagram(v), null, JSON.stringify(v));
  assert.equal(enlaceInstagram(null), null);
});

test('Branding.jsx pasa todos los href y el src del logo por el saneador', () => {
  const src = readFileSync(new URL('../src/components/public/Branding.jsx', import.meta.url), 'utf8');
  assert.match(src, /from '\.\.\/\.\.\/lib\/enlaceSeguro\.js'/);
  assert.match(src, /enlaceSeguro\(b\.web\)/);
  assert.match(src, /enlaceInstagram\(b\.instagram\)/);
  assert.match(src, /imagenSegura\(organizador\.empresa_logo_url\)/);
  assert.match(src, /enlaceSeguro\(r\?\.url\)/);
  /* Ningún href toma el valor crudo de la marca. */
  assert.doesNotMatch(src, /href:\s*b\.(web|instagram)/);
  assert.match(src, /seguras\.map\(/);
});
