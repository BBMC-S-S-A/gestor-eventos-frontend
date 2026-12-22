/* src/lib/motorCadena3D.js — Motores 3D fieles de Gestek (portados de `Gestek-Recorrido.html`).
 *
 * Incluye los dos motores exactos de la propuesta audiovisual (`Forja-y-cadena-QR.mp4`):
 *   1. `renderizarForjaEslabones` (steel7):
 *        Ray-casting por cápsulas metálicas 3D con reflejos anisotrópicos, oclusión ambiental
 *        entre eslabones vecinos, destello incandescente de soldadura y 12 chispas radiales.
 *        Sirve tanto para la cadena de 6 eslabones de "Vida del evento" (OR01 / CU12)
 *        como para el teatro "Dos tirones, una unión" (2 eslabones en primer plano).
 *   2. `crearEscenaCadena13` + `proyectarCadenaQR` (makeLinks + accelerator9 + projectLinks):
 *        13 eslabones metálicos 3D entrelazados en 3 geometrías y aleaciones reales:
 *          · seed 0: Oro    · Ovalada  (Feria · Pase general)
 *          · seed 1: Plata  · Facetada (Torneo · Boleta de día)
 *          · seed 2: Cobre  · Trenzada (Rueda de negocios · Acreditación)
 *        Acelerado por WebGL2 (con fallback CPU exacto) proyectando la matriz QR 21×21
 *        directamente sobre los eslabones mientras la cámara sube de vista lateral a cenital. */

import { generarMatrizQR21 } from './qrMatrix21.js';

const clamp = (n, a = 0, b = 1) => Math.max(a, Math.min(n, b));
const smoother = (t) => t * t * (3 - 2 * t);
const easeRange = (x, a, b) => {
  const u = clamp((x - a) / (b - a));
  return u * u * (3 - 2 * u);
};

/* ══════════════════════════════════════════════════════════════════════
 * MOTOR 1 · VIDA DEL EVENTO Y FORJA DE ESLABONES (steel7)
 * ══════════════════════════════════════════════════════════════════════ */
export function renderizarForjaEslabones(canvas, estados, activeIndex, t, { big = false, hq = false } = {}) {
  if (!canvas || !canvas.isConnected) return null;
  const W = canvas.clientWidth;
  const H = canvas.clientHeight;
  if (!W || !H) return null;

  const density = hq ? Math.min(2.2, 2400 / W) : Math.min(1.22, 1520 / W);
  const w = Math.max(1, Math.round(W * density));
  const h = Math.max(1, Math.round(H * density));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const pic = ctx.createImageData(w, h);
  const pixels = pic.data;
  const total = w * h;
  const depth = new Float32Array(total).fill(-1e4);
  const nx = new Float32Array(total);
  const ny = new Float32Array(total);
  const nz = new Float32Array(total);
  const owner = new Uint8Array(total);

  const PI = Math.PI;
  const { cos, sin, sqrt: rt } = Math;

  const half = 0.94;
  const wire = 0.235;
  const stop = 2 * (1 + half - wire);
  const apart = 4.88;

  const move = easeRange(t, 0.055, 0.378);
  const turn = easeRange(t, 0.04, 0.29);
  const pull = Math.pow(easeRange(t, 0.523, 0.683), 1.17);
  const release = easeRange(t, 0.695, 0.763);
  const second = easeRange(t, 0.766, 0.856);

  const pulse = (p) => (p < 0 || p > 0.115 ? 0 : Math.sin(118 * p) * Math.exp(-34 * p) * (1 - easeRange(p, 0.078, 0.115)));
  const tremor = 0.049 * pulse(t - 0.683) + 0.032 * pulse(t - 0.856);
  const space = apart - (apart - 2.46) * move + (stop - 2.46) * pull - 0.245 * (release - second);
  const gap = 0.88 * easeRange(t, 0.07, 0.21) * (1 - easeRange(t, 0.346, 0.46));
  const activeTilt = 0.27 * sin(PI * move) - 0.16 * sin(PI * pull) + 0.069 * sin(PI * (release - second)) + tremor;

  const N = estados.length;
  const pos = [0];
  const ang = [];
  const joins = (k) => k > 0 && k < N && estados[k] && estados[k - 1];
  const affected = (k) => k === activeIndex || k === activeIndex + 1;

  for (let i = 0; i < N; i++) {
    if (i) pos[i] = pos[i - 1] + (joins(i) ? (affected(i) ? space : stop) : apart);
    const fixed = (joins(i) && !affected(i)) || (joins(i + 1) && !affected(i + 1));
    const angle = fixed ? 0.785398 : (joins(i) || joins(i + 1) ? 0.20 + 0.585398 * turn : 0.20);
    ang[i] = (i % 2 ? -1 : 1) * angle + 0.075 + (fixed ? 0 : (i === activeIndex ? activeTilt : -activeTilt * 0.5));
  }

  let extraSpan = 0;
  for (let k = 0; k < N; k++) {
    if (joins(k) && affected(k)) extraSpan += Math.max(0, stop - space);
  }
  const span = pos[N - 1] + 4.64 + extraSpan;
  const rad = Math.min(w / span, h / (big ? 2.86 : 2.60));
  const tube = wire * rad;
  const center = pos.map((x) => w / 2 + (x - pos[N - 1] / 2) * rad);
  const mid = h * 0.5;

  function capsule(a, b, id) {
    const [x, y, z] = a;
    const dx = b[0] - x;
    const dy = b[1] - y;
    const dz = b[2] - z;
    const len = dx * dx + dy * dy + 1e-8;
    const len3 = len + dz * dz;
    const r2 = tube * tube;
    const xmin = Math.max(0, Math.floor(Math.min(x, b[0]) - tube));
    const xmax = Math.min(w - 1, Math.ceil(Math.max(x, b[0]) + tube));
    const ymin = Math.max(0, Math.floor(Math.min(y, b[1]) - tube));
    const ymax = Math.min(h - 1, Math.ceil(Math.max(y, b[1]) + tube));

    for (let Y = ymin; Y <= ymax; Y++) {
      const v = Y - y;
      for (let X = xmin; X <= xmax; X++) {
        const u = X - x;
        const l = (u * dx + v * dy) / len;
        const d = r2 - (u - l * dx) ** 2 - (v - l * dy) ** 2;
        if (d < 0) continue;
        const f = clamp(l + dz * rt(d / (len * len3)));
        const xx = u - f * dx;
        const yy = v - f * dy;
        let zz = r2 - xx * xx - yy * yy;
        if (zz <= 0) continue;
        zz = rt(zz);
        const Z = z + dz * f + zz;
        const k = Y * w + X;
        if (Z <= depth[k]) continue;
        depth[k] = Z;
        nx[k] = xx / tube;
        ny[k] = yy / tube;
        nz[k] = zz / tube;
        owner[k] = id;
      }
    }
  }

  for (let i = 0; i < N; i++) {
    const C = center[i];
    const c = cos(ang[i]);
    const s = sin(ang[i]);
    const left = i === activeIndex && joins(i) ? gap : 0;
    const right = i === activeIndex && joins(i + 1) ? gap : 0;
    const yy = mid + (i === activeIndex ? (-0.20 * sin(PI * move) + 0.083 * sin(PI * pull) + 0.044 * sin(PI * (release - second))) * rad : 0);

    const drawArc = (start, end) => {
      let last = null;
      const steps = hq ? 112 : 72;
      for (let j = 0; j <= steps; j++) {
        const a = start + ((end - start) * j) / steps;
        const side = cos(a) >= 0 ? 1 : -1;
        const pt = [C + rad * (cos(a) + side * half), yy + rad * sin(a) * c, rad * sin(a) * s];
        if (last) capsule(last, pt, i);
        last = pt;
      }
    };
    drawArc(right, PI - left);
    drawArc(PI + left, 2 * PI - right);
  }

  const hot = easeRange(t, 0.418, 0.46) * (1 - easeRange(t, 0.46, 0.54));
  const stripe = (a, d) => Math.exp(-(a * a) / d);

  for (let k = 0; k < total; k++) {
    if (depth[k] < -9000) continue;
    const i = owner[k];
    const x = nx[k];
    const y = ny[k];
    const z = nz[k];
    const Y = 2 * y * z;
    const X = 2 * x * z;
    const Z = 2 * z * z - 1;
    const gold = estados[i] ? (i === activeIndex ? easeRange(t, 0.29, 0.46) : 1) : 0;

    const s = 0.21 * X - 0.9 * Y + 0.24 * Z;
    let l = 0.10 + 0.20 * (1 - y) + 0.28 * Math.max(0, s);
    l += 0.58 * stripe(s - 0.55, 0.029)
      + 0.33 * stripe(s + 0.64, 0.02)
      + 0.62 * stripe(X - 0.37 * Z + 0.12, 0.022)
      + 0.42 * stripe(X + 0.69 * Z, 0.01);
    l += 0.36 * (1 - z) ** 3;

    const xw = k % w;
    const yw = ((k / w) | 0) - mid;
    const zw = depth[k];
    let ao = 1;
    for (let j = i - 1; j <= i + 1; j += 2) {
      if (j >= 0 && j < N && Math.abs(xw - center[j]) < 2.8 * rad) {
        const u = (xw - center[j]) / rad;
        const v = yw / rad;
        const d = zw / rad;
        const sa = sin(ang[j]);
        const ca = cos(ang[j]);
        const D = rt((rt(Math.max(0, Math.abs(u) - half) ** 2 + (v * ca + d * sa) ** 2) - 1) ** 2 + (v * sa - d * ca) ** 2);
        ao *= 0.30 + 0.70 * easeRange(D, 0.21, 0.82);
      }
    }
    l *= ao;
    const shine = Math.max(0, l - 0.84);
    const glow = i === activeIndex ? hot : 0;

    pixels[k * 4] = l * (141 + 133 * gold) + shine * 102 + glow * 124;
    pixels[k * 4 + 1] = l * (163 + 30 * gold) + shine * 134 + glow * 70;
    pixels[k * 4 + 2] = l * (193 - 112 * gold) + shine * 234 + glow * 26;
    pixels[k * 4 + 3] = 255;
  }

  ctx.putImageData(pic, 0, 0);

  if (hot > 0.01) {
    for (const j of [activeIndex, activeIndex + 1]) {
      if (!joins(j)) continue;
      const px = (center[j] + center[j - 1]) / 2;
      const py = mid;
      const q = rad * 0.65;
      const g = ctx.createRadialGradient(px, py, 0, px, py, q);
      g.addColorStop(0, `rgba(255,244,197,${hot * 0.92})`);
      g.addColorStop(1, 'rgba(255,162,35,0)');
      ctx.fillStyle = g;
      ctx.fillRect(px - q, py - q, q * 2, q * 2);

      if (t > 0.46) {
        ctx.strokeStyle = `rgba(255,204,111,${hot})`;
        ctx.lineWidth = 1.6;
        for (let n = 0; n < 12; n++) {
          const a = n * 2.4;
          const dist = (t - 0.46) * rad * (3 + (n % 5));
          ctx.beginPath();
          ctx.moveTo(px + dist * cos(a), py + dist * sin(a));
          ctx.lineTo(px + 1.15 * dist * cos(a), py + 1.15 * dist * sin(a));
          ctx.stroke();
        }
      }
    }
  }

  return center.map((c) => ({ pct: (100 * c) / w, px: c / density, widthPct: Math.min((100 * 3.18 * rad) / w, 100 / N) }));
}

/* ══════════════════════════════════════════════════════════════════════
 * MOTOR 2 · MI CADENA 3D → QR EN WEBGL2 (makeLinks + accelerator9 + projectLinks)
 * ══════════════════════════════════════════════════════════════════════ */
export const VARIANTES_CADENA = [
  {
    id: 'oro',
    seed: 0,
    metalNombre: 'Oro',
    eventoTipo: 'Feria',
    paseTipo: 'Pase general',
    geometria: 'Ovalada',
    alloy: [1, 0.746, 0.345],
    esferaStyle: 'radial-gradient(circle at 34% 20%, #fff3e5, #f6c773 31%, #91601b 73%, #efcf91)',
  },
  {
    id: 'plata',
    seed: 1,
    metalNombre: 'Plata',
    eventoTipo: 'Torneo',
    paseTipo: 'Boleta de día',
    geometria: 'Facetada',
    alloy: [0.76, 0.865, 1],
    esferaStyle: 'radial-gradient(circle at 34% 20%, #ffffff, #d9dce4 34%, #5e636e 76%, #e1e4eb)',
  },
  {
    id: 'cobre',
    seed: 2,
    metalNombre: 'Cobre',
    eventoTipo: 'Rueda de negocios',
    paseTipo: 'Acreditación',
    geometria: 'Trenzada',
    alloy: [1, 0.548, 0.36],
    esferaStyle: 'radial-gradient(circle at 34% 20%, #ffece2, #ee8c5c 33%, #8d3d16 74%, #f4a47b)',
  },
];

function crearAceleradorWebGL2(scene) {
  try {
    const out = document.createElement('canvas');
    const gl = out.getContext('webgl2', {
      alpha: true,
      antialias: true,
      depth: true,
      powerPreference: 'low-power',
    });
    if (!gl) return null;

    const p = gl.createProgram();
    const compile = (type, src) => {
      const sh = gl.createShader(type);
      gl.shaderSource(sh, `#version 300 es\n${src}`);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh));
      gl.attachShader(p, sh);
    };

    compile(
      gl.VERTEX_SHADER,
      `precision highp float;
      layout(location=0) in vec3 pos;
      layout(location=1) in vec3 norm;
      uniform mat3 R;
      uniform vec2 scale;
      out vec2 uv;
      out vec3 normal;
      void main(){
        vec3 v = R * pos;
        gl_Position = vec4(v.xy * scale, -v.z / 278., 1.);
        normal = R * norm;
        uv = pos.xy + 10.5;
      }`,
    );

    compile(
      gl.FRAGMENT_SHADER,
      `precision highp float;
      in vec2 uv;
      in vec3 normal;
      uniform sampler2D bits;
      uniform vec3 alloy;
      uniform vec2 reveal;
      out vec4 col;
      void main(){
        vec3 N = normalize(normal);
        float y = N.y;
        float e = pow(1. - min(1., abs(N.z)), 3.);
        float v = .19 + .75 * clamp(.5 - .39 * y + .17 * N.x + .15 * N.z, 0., 1.)
          + .5 * e
          + .65 * pow(max(0., 1. - abs(y + .43) * 2.75), 2.)
          + .90 * pow(max(0., 1. - abs(y - .62) * 4.), 2.);
        vec3 base = clamp(alloy * v + (1. - alloy) * clamp((v - .89) * 1.65, 0., 1.), 0., 1.);
        bool mark = all(greaterThanEqual(uv, vec2(0.))) && all(lessThan(uv, vec2(21.)))
          && texelFetch(bits, ivec2(floor(uv)), 0).r > .5;
        col = vec4(mix(base, vec3(mark ? .039215686 : 1.), mark ? reveal.x : reveal.y), 1.);
      }`,
    );

    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
    gl.useProgram(p);

    const vs = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, vs);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(scene.verts.flat()), gl.STATIC_DRAW);
    for (let k = 0; k < 2; k++) {
      gl.enableVertexAttribArray(k);
      gl.vertexAttribPointer(k, 3, gl.FLOAT, false, 24, k * 12);
    }

    const ib = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(scene.faces.flat()), gl.STATIC_DRAW);

    const tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(
      gl.TEXTURE_2D,
      0,
      gl.R8,
      21,
      21,
      0,
      gl.RED,
      gl.UNSIGNED_BYTE,
      new Uint8Array(scene.matrix.flat().map((x) => 255 * x)),
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

    const uR = gl.getUniformLocation(p, 'R');
    const uScale = gl.getUniformLocation(p, 'scale');
    const uReveal = gl.getUniformLocation(p, 'reveal');
    gl.uniform3fv(gl.getUniformLocation(p, 'alloy'), scene.metal);
    gl.enable(gl.DEPTH_TEST);

    return (ctx, w, h, cos, sin, ax, az, cr, sr, zoom, ink, light) => {
      if (gl.isContextLost()) return false;
      if (out.width !== w || out.height !== h) {
        out.width = w;
        out.height = h;
        gl.viewport(0, 0, w, h);
      }
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix3fv(uR, false, [
        -cos * ax * cr + az * sr,
        cos * ax * sr + az * cr,
        ax * sin,
        -cos * az * cr - ax * sr,
        cos * az * sr - ax * cr,
        az * sin,
        sin * cr,
        -sin * sr,
        cos,
      ]);
      gl.uniform2f(uScale, (2 * zoom) / w, (-2 * zoom) / h);
      gl.uniform2f(uReveal, ink, light);
      gl.drawElements(gl.TRIANGLES, scene.faces.length * 3, gl.UNSIGNED_SHORT, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(out, 0, 0);
      return true;
    };
  } catch {
    return null;
  }
}

export function crearEscenaCadena13({ seed = 0, codigo = 'GTKDEMO:P1', titular = 'Mariana León' } = {}) {
  const sIdx = Math.max(0, Math.min(2, Number(seed) || 0));
  const variante = VARIANTES_CADENA[sIdx];
  const { matrix, exacta } = generarMatrizQR21(codigo);

  const verts = [];
  const faces = [];
  const step = 31.6 + sIdx * 1.15;
  const radius = 12.8 + sIdx * 0.52;
  const half = 9.8 + sIdx * 0.5;
  const around = 16;
  const sides = sIdx === 2 ? 66 : 42;
  const stamp = [...String(titular || 'Gestek')].reduce((a, c) => (31 * a + c.charCodeAt(0)) % 997, 1);

  for (let m = 0; m < 13; m++) {
    const vertical = m % 2 === 0;
    const idx = vertical ? m / 2 : (m - 1) / 2;
    const shift = (idx - (vertical ? 3 : 2.5)) * (3.32 + 0.15 * sIdx);
    const rho = 2.35 + 0.23 * Math.cos(m * 1.55 + sIdx * 2.4 + stamp * 0.04);
    const start = verts.length;

    for (let j = 0; j < sides; j++) {
      const isLeft = j >= sides / 2;
      const t = ((j % (sides / 2)) / (sides / 2 - 1)) * Math.PI + (isLeft ? Math.PI : 0);
      const bend = sIdx === 1
        ? Math.cos(Math.PI / 6) / Math.cos(((t + Math.PI / 6) % (Math.PI / 3)) - Math.PI / 6)
        : 1;
      const b = Math.cos(t) * bend;
      const a = Math.sin(t) * bend;
      const centerZ = (m - 6) * step + (isLeft ? -half : half);

      for (let k = 0; k < around; k++) {
        const alpha = (Math.PI * 2 * k) / around;
        const normal = Math.cos(alpha);
        const out = Math.sin(alpha);
        const braid = sIdx === 2 ? 1 + 0.15 * Math.sin(3 * alpha + 16 * t + m) : 1;
        const r = radius + rho * normal * braid;
        const u = r * b;
        const z = centerZ + r * a;
        const off = shift + rho * out * braid;
        if (vertical) verts.push([off, u, z, out, b * normal, a * normal]);
        else verts.push([u, off, z, b * normal, out, a * normal]);
      }
    }

    for (let j = 0; j < sides; j++) {
      for (let k = 0; k < around; k++) {
        const f = start + around * j;
        const g = start + around * ((j + 1) % sides);
        const k2 = (k + 1) % around;
        faces.push([f + k, g + k, f + k2], [g + k, g + k2, f + k2]);
      }
    }
  }

  const scene = {
    seed: sIdx,
    codigo,
    exacta,
    verts,
    faces,
    metal: variante.alloy,
    matrix,
    gpu: null,
  };
  scene.gpu = crearAceleradorWebGL2(scene);
  return scene;
}

export function proyectarCadenaQR(canvas, scene, progress, quality = 1) {
  if (!canvas || !scene || !canvas.isConnected) return;
  const ctx = canvas.getContext('2d', { alpha: true });
  if (!ctx) return;

  const rect = canvas.getBoundingClientRect();
  const w = Math.max(1, Math.round(rect.width * quality));
  const h = Math.max(1, Math.round(rect.height * quality));
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;

  const glide = (a, b) => smoother(clamp((progress - a) / (b - a)));
  const ph = Math.PI * (1 + (0.232 + 0.04 * scene.seed) * (1 - glide(0.045, 0.835)));
  const theta = 1.4577 * Math.pow(1 - progress, 4.4);
  const az = Math.sin(ph);
  const ax = Math.cos(ph);
  const sin = Math.sin(theta);
  const cos = Math.cos(theta);
  const twist = 0.235 * (1 - glide(0, 0.73));
  const cr = Math.cos(twist);
  const sr = Math.sin(twist);
  const zoom = Math.min(w / 159, h / 75) * (1 - glide(0.19, 0.953)) + (Math.min(w, h) / 30) * glide(0.19, 0.953);
  const light = glide(0.59, 0.994);
  const ink = 0.12 + 0.46 * glide(0.04, 0.62) + 0.42 * glide(0.61, 0.965);

  /* Usar GPU WebGL2 siempre que esté disponible (60 FPS fluidos en toda la curva) */
  if (scene.gpu?.(ctx, w, h, cos, sin, ax, az, cr, sr, zoom, ink, light)) {
    canvas.style.backgroundColor = `rgba(255,255,255,${light})`;
    canvas.dataset.progress = progress.toFixed(3);
    return;
  }

  /* Fallback CPU exacto si WebGL2 no está disponible */
  const { verts, faces, metal, matrix } = scene;
  const image = ctx.createImageData(w, h);
  const pixels = image.data;
  const buffer = new Float32Array(w * h).fill(-1e4);

  const projected = verts.map(([x, y, z, nx, ny, nz]) => {
    const a = x * ax + y * az;
    const u = -cos * a + sin * z;
    const v = x * az - y * ax;
    const nu = -(nx * ax + ny * az) * cos + nz * sin;
    const nv = nx * az - ny * ax;
    const nw = (nx * ax + ny * az) * sin + nz * cos;
    const nx2 = nu * cr + nv * sr;
    const ny2 = -nu * sr + nv * cr;
    const spec = clamp(0.5 - 0.39 * ny2 + 0.17 * nx2 + 0.15 * nw);
    const edge = Math.pow(1 - Math.abs(nw), 3);
    const reflection = Math.pow(Math.max(0, 1 - Math.abs(ny2 + 0.43) * 2.75), 2) * 0.65
      + Math.pow(Math.max(0, 1 - Math.abs(ny2 - 0.62) * 4), 2) * 0.9;
    const intensity = 0.19 + spec * 0.75 + reflection + 0.5 * edge;
    const highlight = clamp((intensity - 0.89) * 1.65);
    const rgb = metal.map((c) => Math.round(255 * clamp(c * intensity + (1 - c) * highlight)));
    return [w * 0.5 + zoom * (u * cr + v * sr), h * 0.5 + zoom * (-u * sr + v * cr), a * sin + z * cos, x, y, ...rgb];
  });

  for (let fi = 0; fi < faces.length; fi++) {
    const face = faces[fi];
    const p = projected[face[0]];
    const q = projected[face[1]];
    const r = projected[face[2]];
    const l = Math.max(0, Math.floor(Math.min(p[0], q[0], r[0])));
    const rr = Math.min(w - 1, Math.ceil(Math.max(p[0], q[0], r[0])));
    const top = Math.max(0, Math.floor(Math.min(p[1], q[1], r[1])));
    const bt = Math.min(h - 1, Math.ceil(Math.max(p[1], q[1], r[1])));
    if (rr < l || bt < top) continue;
    const dx = q[0] - p[0];
    const dy = q[1] - p[1];
    const ex = r[0] - p[0];
    const ey = r[1] - p[1];
    const den = dx * ey - ex * dy;
    if (Math.abs(den) < 1e-5) continue;

    for (let y = top; y <= bt; y++) {
      const py = y + 0.5 - p[1];
      for (let x = l; x <= rr; x++) {
        const px = x + 0.5 - p[0];
        const u = (px * ey - py * ex) / den;
        const v = (py * dx - px * dy) / den;
        const f = 1 - u - v;
        if (u < -1e-5 || v < -1e-5 || f < -1e-5) continue;
        const dep = f * p[2] + u * q[2] + v * r[2];
        const i = y * w + x;
        if (dep <= buffer[i]) continue;
        buffer[i] = dep;
        const cx = Math.floor(f * p[3] + u * q[3] + v * r[3] + 10.5);
        const cy = Math.floor(f * p[4] + u * q[4] + v * r[4] + 10.5);
        const mark = Boolean(matrix[cy]?.[cx]);
        const m = mark ? ink : light;
        const off = i * 4;
        for (let k = 0; k < 3; k++) {
          const color = f * p[5 + k] + u * q[5 + k] + v * r[5 + k];
          pixels[off + k] = color * (1 - m) + (mark ? 10 : 255) * m;
        }
        pixels[off + 3] = 255;
      }
    }
  }

  ctx.putImageData(image, 0, 0);
  canvas.style.backgroundColor = `rgba(255,255,255,${light})`;
  canvas.dataset.progress = progress.toFixed(3);
}
