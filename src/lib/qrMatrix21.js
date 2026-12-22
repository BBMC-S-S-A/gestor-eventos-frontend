/* src/lib/qrMatrix21.js — Generador puro de matriz QR Versión 1-M (21×21, Reed-Solomon real).
 *
 * Basado en `qrPickup()` de `Gestek-Recorrido.html`, extendido para codificar cualquier
 * código ASCII de hasta 14 caracteres directamente en una matriz 21×21 escaneable en WebGL2.
 * Para tokens de producción más largos (> 14 caracteres), devuelve una matriz visual estable
 * marcada con `exacta: false` para que `MiCadena3D` haga cross-fade limpio al `<QRCodeSVG>` real
 * al llegar a la vista cenital (100% escaneable en cualquier puerta). */

function gfMul(a, b) {
  let n = 0;
  let aa = a;
  let bb = b;
  while (bb) {
    if (bb & 1) n ^= aa;
    bb >>= 1;
    aa = (aa << 1) ^ (aa & 128 ? 285 : 0);
  }
  return n;
}

export function generarMatrizQR21(textoRaw = 'GTKDEMO:P1') {
  const limpio = String(textoRaw || 'GTKDEMO:P1').trim();
  const exacta = limpio.length > 0 && limpio.length <= 14 && /^[\x20-\x7E]+$/.test(limpio);
  const texto = exacta
    ? limpio
    : limpio.replace(/[^\x20-\x7E]/g, '').slice(0, 14).padEnd(10, '0');

  /* Modo byte (0100), longitud 8 bits, datos, terminador + padding hasta 16 bytes (V1-M) */
  const data = [0x40 | (texto.length >> 4), (texto.length & 0x0f) << 4];
  for (let i = 0; i < texto.length; i++) {
    const code = texto.charCodeAt(i) & 0xff;
    data[data.length - 1] |= code >> 4;
    data.push((code & 0x0f) << 4);
  }
  /* Pad bytes alternos 0xEC, 0x11 hasta completar 16 data codewords */
  const padBytes = [0xec, 0x11];
  let padIdx = 0;
  while (data.length < 16) {
    data.push(padBytes[padIdx % 2]);
    padIdx++;
  }
  if (data.length > 16) data.length = 16;

  /* Polinomio generador Reed-Solomon grado 10 para V1-M (10 EC codewords) */
  let poly = [1];
  for (let k = 0, f = 1; k < 10; k++, f = gfMul(f, 2)) {
    const next = poly.concat(0);
    for (let i = 0; i < poly.length; i++) {
      next[i + 1] ^= gfMul(poly[i], f);
    }
    poly = next;
  }

  const stream = data.concat(Array(10).fill(0));
  for (let k = 0; k < 16; k++) {
    const factor = stream[k];
    for (let i = 0; i < poly.length; i++) {
      stream[k + i] ^= gfMul(poly[i], factor);
    }
  }
  const bytes = data.concat(stream.slice(16));

  /* Matriz 21×21 */
  const mat = Array.from({ length: 21 }, () => Array(21).fill(null));

  /* Patrones de localización (3 esquinas) + separadores */
  for (const [cx, cy] of [[3, 3], [17, 3], [3, 17]]) {
    for (let j = -4; j <= 4; j++) {
      for (let i = -4; i <= 4; i++) {
        const y = cy + j;
        const x = cx + i;
        if (y >= 0 && y < 21 && x >= 0 && x < 21) {
          const dist = Math.max(Math.abs(i), Math.abs(j));
          mat[y][x] = dist === 2 || dist === 4 ? 0 : 1;
        }
      }
    }
  }

  /* Patrones de sincronización */
  for (let n = 8; n <= 12; n++) {
    mat[n][6] = mat[6][n] = 1 - (n % 2);
  }

  /* Información de formato: nivel M (00), máscara 0 (000) -> 0x5412 */
  for (let i = 0; i < 15; i++) {
    const bit = (0x5412 >> i) & 1;
    if (i < 8) {
      mat[i < 6 ? i : i + 1][8] = bit;
      mat[8][20 - i] = bit;
    } else {
      mat[8][i === 8 ? 7 : 14 - i] = bit;
      mat[i + 6][8] = bit;
    }
  }
  mat[13][8] = 1;

  /* Colocación de bits en zig-zag con máscara 0: (x + y) % 2 === 0 */
  let p = 0;
  let up = true;
  for (let col = 20; col >= 1; col -= 2) {
    if (col === 6) col--;
    for (let k = 0; k < 21; k++) {
      for (let x = col; x >= col - 1; x--) {
        const y = up ? 20 - k : k;
        if (mat[y][x] !== null) continue;
        const bit = (bytes[p >> 3] >> (7 - (p & 7))) & 1;
        mat[y][x] = bit ^ ((x + y) % 2 === 0 ? 1 : 0);
        p++;
      }
    }
    up = !up;
  }

  return { matrix: mat, exacta, texto };
}
