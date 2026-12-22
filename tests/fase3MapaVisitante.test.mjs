import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcularRutaRecinto, rutaPorGrafo } from '../src/lib/rutaRecinto.js';

test('rutaRecinto: calcula ruta ortogonal en dispositivo sin grafo explícito', () => {
  const ruta = calcularRutaRecinto({
    origen: { id: 'p1', x: 10, y: 20, nombre: 'Puerta Norte' },
    destino: { id: 'b12', x: 70, y: 50, nombre: 'Stand B12' },
    escalaMetros: 100,
  });

  assert.ok(ruta);
  assert.equal(ruta.puntos.length, 3);
  assert.equal(ruta.metros, 90);
  assert.ok(ruta.tiempoTexto.includes('min') || ruta.tiempoTexto.includes('s'));
  assert.ok(ruta.svgPoints.includes('10.00,20.00'));
  assert.ok(ruta.svgPoints.includes('70.00,50.00'));
  assert.equal(ruta.pasos.length, 3);
});

test('rutaRecinto: Dijkstra elige el camino más corto en un grafo de pasillos', () => {
  const grafo = {
    nodos: [
      { id: 'A', x: 0, y: 0, nombre: 'Entrada' },
      { id: 'B', x: 10, y: 0, nombre: 'Pasillo 1' },
      { id: 'C', x: 20, y: 0, nombre: 'Stand B12' },
      { id: 'D', x: 10, y: 50, nombre: 'Desvío largo' },
    ],
    aristas: [
      { a: 'A', b: 'B' },
      { a: 'B', b: 'C' },
      { a: 'A', b: 'D' },
      { a: 'D', b: 'C' },
    ],
  };

  const r = rutaPorGrafo(grafo, 'A', 'C');
  assert.ok(r);
  assert.deepEqual(r.puntos.map((p) => p.id), ['A', 'B', 'C']);
  assert.equal(Math.round(r.distanciaUnidades), 20);
});
