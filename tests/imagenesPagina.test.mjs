import test from 'node:test';
import assert from 'node:assert/strict';
import { nombreDeImagen, conImagen, sinImagen } from '../src/lib/imagenesPagina.js';

test('nombreDeImagen: del archivo a un nombre que la página puede pedir', () => {
  assert.equal(nombreDeImagen('Mano Izq.PNG'), 'mano-izq');
  assert.equal(nombreDeImagen('fondo.jpg'), 'fondo');
  assert.equal(nombreDeImagen('Juicé WRLD!!.webp'), 'juice-wrld');
  assert.equal(nombreDeImagen('***'), '');
  assert.equal(nombreDeImagen(''), '');
});

test('conImagen reemplaza por nombre y sinImagen la quita', () => {
  let l = conImagen([], 'fondo', 'https://a/1.png');
  l = conImagen(l, 'juice', 'https://a/2.png');
  l = conImagen(l, 'fondo', 'https://a/3.png');
  assert.deepEqual(l, [{ nombre: 'juice', url: 'https://a/2.png' }, { nombre: 'fondo', url: 'https://a/3.png' }]);
  assert.deepEqual(sinImagen(l, 'juice'), [{ nombre: 'fondo', url: 'https://a/3.png' }]);
});
