/* src/lib/rutaRecinto.js — Cálculo de ruta interior en dispositivo (privacidad total).
 *
 * Implementa el trazado "Caminar al stand" (Manual pág. 99):
 *   - Si el evento define un grafo de pasillos (`nodos`, `aristas`), ejecuta Dijkstra.
 *   - Si no hay grafo manual, calcula una ruta ortogonal limpia entre origen y destino
 *     en coordenadas de plano (0–100 %), con distancia y tiempo estimados (~1,2 m/s). */

export function distanciaEuclidiana(a, b) {
  const dx = Number(b.x || 0) - Number(a.x || 0);
  const dy = Number(b.y || 0) - Number(a.y || 0);
  return Math.hypot(dx, dy);
}

/* Dijkstra sobre grafo opcional { nodos: [{id, x, y, nombre}], aristas: [{a, b, peso?}] }. */
export function rutaPorGrafo(grafo, origenId, destinoId) {
  if (!grafo?.nodos?.length || !grafo?.aristas?.length) return null;
  const mapaNodos = new Map(grafo.nodos.map((n) => [String(n.id), n]));
  const o = String(origenId);
  const d = String(destinoId);
  if (!mapaNodos.has(o) || !mapaNodos.has(d)) return null;

  const adj = new Map();
  for (const n of grafo.nodos) adj.set(String(n.id), []);
  for (const ar of grafo.aristas) {
    const u = String(ar.a);
    const v = String(ar.b);
    const nu = mapaNodos.get(u);
    const nv = mapaNodos.get(v);
    if (!nu || !nv) continue;
    const peso = Number(ar.peso) > 0 ? Number(ar.peso) : distanciaEuclidiana(nu, nv);
    adj.get(u).push({ id: v, peso });
    adj.get(v).push({ id: u, peso });
  }

  const dist = new Map([[o, 0]]);
  const prev = new Map();
  const visitados = new Set();

  while (visitados.size < mapaNodos.size) {
    let actual = null;
    let mejor = Infinity;
    for (const [id, val] of dist.entries()) {
      if (!visitados.has(id) && val < mejor) {
        mejor = val;
        actual = id;
      }
    }
    if (!actual || actual === d) break;
    visitados.add(actual);

    for (const vecino of adj.get(actual) || []) {
      if (visitados.has(vecino.id)) continue;
      const cand = mejor + vecino.peso;
      if (cand < (dist.get(vecino.id) ?? Infinity)) {
        dist.set(vecino.id, cand);
        prev.set(vecino.id, actual);
      }
    }
  }

  if (!dist.has(d)) return null;
  const caminoIds = [];
  let cur = d;
  while (cur) {
    caminoIds.unshift(cur);
    cur = prev.get(cur) || null;
  }
  const puntos = caminoIds.map((id) => mapaNodos.get(id));
  return { puntos, distanciaUnidades: dist.get(d) };
}

/* Calcula ruta peatonal en el plano (escala por defecto: 100 % ≈ 120 m de recinto). */
export function calcularRutaRecinto({
  origen,
  destino,
  grafo = null,
  escalaMetros = 120,
} = {}) {
  if (!origen || !destino) return null;

  let puntos = null;
  let distUnidades = 0;

  if (grafo && origen.id && destino.id) {
    const res = rutaPorGrafo(grafo, origen.id, destino.id);
    if (res) {
      puntos = res.puntos;
      distUnidades = res.distanciaUnidades;
    }
  }

  if (!puntos) {
    /* Ruta ortogonal por pasillo intermedio para que no atraviese stands en diagonal. */
    const ox = Number(origen.x || 0);
    const oy = Number(origen.y || 0);
    const dx = Number(destino.x || 0);
    const dy = Number(destino.y || 0);
    const pivote = Math.abs(dx - ox) >= Math.abs(dy - oy)
      ? { x: dx, y: oy }
      : { x: ox, y: dy };
    puntos = [
      { x: ox, y: oy, nombre: origen.nombre || 'Inicio' },
      { ...pivote, nombre: 'Pasillo' },
      { x: dx, y: dy, nombre: destino.nombre || 'Destino' },
    ];
    distUnidades = distanciaEuclidiana(puntos[0], puntos[1]) + distanciaEuclidiana(puntos[1], puntos[2]);
  }

  const metros = Math.max(5, Math.round((distUnidades / 100) * escalaMetros));
  const segundos = Math.max(10, Math.round(metros / 1.2));
  const minutos = segundos >= 60 ? `${Math.ceil(segundos / 60)} min` : `${segundos} s`;

  return {
    puntos,
    metros,
    segundos,
    tiempoTexto: minutos,
    svgPoints: puntos.map((p) => `${Number(p.x).toFixed(2)},${Number(p.y).toFixed(2)}`).join(' '),
    pasos: [
      `Desde ${origen.nombre || 'tu ubicación actual'}`,
      `Recorre aprox. ${metros} m (${minutos} caminando)`,
      `Llega a ${destino.nombre || 'el punto seleccionado'}`,
    ],
  };
}
