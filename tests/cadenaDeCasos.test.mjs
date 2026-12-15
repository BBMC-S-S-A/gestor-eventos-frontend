/* La cadena 3D de casos y la landing inmersiva del caso.
 * Lógica pura (src/lib/cadenaCasos.js) y guardarraíles de las piezas:
 * reduced-motion, un solo observer/rAF, carga diferida y datos SÓLO de la
 * lista curada. Correr: node --test tests/ */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as L from '../src/lib/cadenaCasos.js';

const leer = (p) => readFileSync(p, 'utf8');
const sinComentarios = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
const cadena = leer('src/pages/public/landing/CadenaCasos3D.jsx');
const puerta = leer('src/pages/public/landing/CadenaCasos.jsx');
const css = leer('src/pages/public/landing/cadenaCasos.css');
const pagina = leer('src/pages/public/CasoExitoPage.jsx');
const escena = leer('src/pages/public/landing/caso/useEscena.js');
const cssCaso = leer('src/pages/public/landing/caso/casoInmersivo.css');
const home = leer('src/pages/public/LandingHomePage.jsx');
const app = leer('src/App.jsx');

/* ── cifras «Más de X» ── */
test('leerCifra separa prefijo, número (es-CO) y sufijo', () => {
  assert.deepEqual(L.leerCifra('Más de 5.000'), { prefijo: 'Más de', numero: 5000, decimales: 0, sufijo: '', original: 'Más de 5.000' });
  assert.equal(L.leerCifra('Más de 70').numero, 70);
  assert.equal(L.leerCifra('Más de 1.000').numero, 1000);
  assert.equal(L.leerCifra('Más de 1.250.000').numero, 1250000);
  assert.deepEqual(L.leerCifra('33,3 %'), { prefijo: '', numero: 33.3, decimales: 1, sufijo: '%', original: '33,3 %' });
  assert.equal(L.leerCifra('Muchísimos'), null);
  assert.equal(L.leerCifra(''), null);
  assert.equal(L.leerCifra(null), null);
});

test('la cuenta termina EXACTAMENTE en la cifra curada y nunca la pasa', () => {
  const c = L.leerCifra('Más de 5.000');
  assert.equal(L.numeroAnimado(c, 1), '5.000');
  assert.equal(L.numeroAnimado(c, 2), '5.000');
  assert.equal(L.numeroAnimado(c, 0), '0');
  let previo = -1;
  for (let p = 0; p <= 1.0001; p += 0.05) {
    const n = Number(L.numeroAnimado(c, Math.min(1, p)).replace(/\./g, ''));
    assert.ok(n >= previo && n <= 5000, `p=${p} n=${n}`);
    previo = n;
  }
  assert.equal(L.numeroAnimado(L.leerCifra('33,3 %'), 1), '33,3');
});

test('cifrasCuradas usa SÓLO caso.cifras y descarta las vacías', () => {
  const caso = {
    cifras: [{ valor: 'Más de 5.000', etiqueta: 'asistentes' }, { valor: '', etiqueta: 'x' }, { valor: 'Más de 70', etiqueta: '  ' }, null],
    metricas: { asistentes: 4, boletas_emitidas: 12, tasa_asistencia: 33.3 },
  };
  const r = L.cifrasCuradas(caso);
  assert.equal(r.length, 1);
  assert.equal(r[0].valor, 'Más de 5.000');
  assert.equal(r[0].cifra.numero, 5000);
  assert.deepEqual(L.cifrasCuradas({}), []);
  assert.deepEqual(L.cifrasCuradas(null), []);
});

/* ── la cadena ── */
const caso = (slug) => ({ slug, titulo: slug });

test('sin casos curados no hay cadena', () => {
  assert.deepEqual(L.planearCadena([]), []);
  assert.deepEqual(L.planearCadena(null), []);
  assert.deepEqual(L.planearCadena([{ titulo: 'sin slug' }]), []);
});

test('un caso: extremos de relleno, el caso y el cierre; de frente y de canto se alternan', () => {
  const p = L.planearCadena([caso('festech')]);
  assert.deepEqual(p.map(e => e.tipo), ['relleno', 'relleno', 'relleno', 'relleno', 'caso', 'relleno', 'cierre', 'relleno', 'relleno', 'relleno', 'relleno']);
  p.forEach((e, i) => assert.equal(e.canto, i % 2 === 1, `eslabón ${i}`));
  const deCanto = p.filter(e => e.canto);
  assert.ok(deCanto.every(e => e.tipo === 'relleno'), 'sólo los rellenos van de canto');
  assert.equal(p.filter(e => e.tipo === 'caso').length, 1);
  assert.equal(p.find(e => e.tipo === 'caso').caso.slug, 'festech');
});

test('cada caso de la lista es un eslabón y no se inventa ninguno', () => {
  const lista = ['a', 'b', 'c'].map(caso);
  const p = L.planearCadena(lista);
  assert.deepEqual(p.filter(e => e.tipo === 'caso').map(e => e.caso.slug), ['a', 'b', 'c']);
  assert.equal(p.filter(e => e.tipo === 'cierre').length, 1);
  const tope = L.planearCadena(Array.from({ length: 30 }, (_, i) => caso(`c${i}`)));
  assert.equal(tope.filter(e => e.tipo === 'caso').length, L.MAX_CASOS_EN_CADENA);
});

test('los eslabones se enlazan: la distancia es Li/2 + Lj/2 − ti − tj', () => {
  const p = L.planearCadena([caso('x')]);
  const g = L.colocarCadena(p);
  assert.equal(g.centros.length, p.length);
  for (let i = 1; i < p.length; i++) {
    const esperado = p[i - 1].largo / 2 + p[i].largo / 2 - p[i - 1].grueso - p[i].grueso;
    assert.ok(Math.abs(g.centros[i] - g.centros[i - 1] - esperado) < 1e-9);
    assert.ok(g.centros[i] - g.centros[i - 1] < (p[i - 1].largo + p[i].largo) / 2, 'se solapan: pasan uno por el hueco del otro');
  }
  assert.equal(g.centros[0], p[0].largo / 2);
  assert.ok(g.total > 0);
  assert.deepEqual(L.colocarCadena([]), { centros: [], total: 0, desde: 0 });
});

test('la escala nunca agranda y deja un mínimo legible', () => {
  assert.equal(L.escalaParaCaber(800, 1200), 1);
  assert.equal(L.escalaParaCaber(1000, 500), 0.5);
  assert.equal(L.escalaParaCaber(1000, 10), 0.25);
  assert.equal(L.escalaParaCaber(0, 500), 1);
});

test('el giro: de frente 0, de canto no es una raya, y sin amplitud no se mueve', () => {
  assert.equal(L.giroDelEslabon({ canto: false, i: 0 }, 12345, 0), 0);
  assert.equal(L.giroDelEslabon({ canto: true, i: 1 }, 12345, 0), L.GIRO_CANTO);
  assert.ok(L.GIRO_CANTO < 90 && L.GIRO_CANTO > 45);
  for (let t = 0; t < 20000; t += 700) {
    const g = L.giroDelEslabon({ canto: false, i: 3 }, t, 11);
    assert.ok(Math.abs(g) <= 11 + 1e-9);
  }
});

test('la inclinación del puntero se acota', () => {
  assert.deepEqual(L.inclinacion(0, 0), { ry: 0, rx: -0 });
  assert.equal(L.inclinacion(5, 5).ry, 9);
  assert.equal(L.inclinacion(-5, 0).ry, -9);
});

test('rutas: el caso vive en /casos/:slug (compartible) y volver es /#casos', () => {
  assert.equal(L.rutaDelCaso('festech'), '/casos/festech');
  assert.equal(L.rutaDelCaso('a b/c'), '/casos/a%20b%2Fc');
  assert.equal(L.RUTA_CADENA, '/#casos');
  assert.match(app, /path="\/casos\/:slug"\s+element=\{<CasoExitoPage \/>\}/);
  assert.match(puerta, /id=\{ANCLA_CADENA\}/);
  assert.equal(L.ANCLA_CADENA, 'casos');
});

test('la ficha del eslabón sale de la lista curada', () => {
  assert.deepEqual(L.fichaDelCaso({ titulo: 'T', ciudad: 'Ibagué', fecha_inicio: '2026-09-17T08:00:00-05:00' }),
    { titulo: 'T', lugar: 'Ibagué', anio: '2026', linea: 'Ibagué · 2026' });
  assert.equal(L.fichaDelCaso({ titulo: 'T' }).linea, '');
});

test('la paleta sólo acepta hex válidos y decide el tono por luminancia', () => {
  const d = L.paletaDelCaso({ primary: 'red; background:url(x)', bg: '#fff' });
  assert.equal(d.primario, '#C9A227');
  assert.equal(d.fondo, '#fff');
  assert.equal(d.oscuro, false);
  assert.equal(L.paletaDelCaso({}).oscuro, true);
  assert.equal(L.paletaDelCaso({ bg: '#000' }).texto, '#F5F2EA');
});

test('el escalonado se acota', () => {
  assert.equal(L.retraso(0), 0);
  assert.equal(L.retraso(3, 80), 240);
  assert.equal(L.retraso(99, 80, 640), 640);
});

/* ── guardarraíles ── */
test('reduced-motion: la cadena no corre bucle y navega sin zoom; el CSS lo apaga', () => {
  assert.match(cadena, /prefers-reduced-motion: reduce/);
  assert.match(cadena, /if \(quieto\) return undefined;/);
  assert.match(cadena, /if \(quieto\) \{ navigate\(ruta\); return; \}/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(css, /animation: none/);
  assert.match(cssCaso, /@media \(prefers-reduced-motion: reduce\)/);
  assert.match(cssCaso, /\[data-rev\] \{ opacity: 1; transform: none; transition: none; \}/);
  assert.match(escena, /sinMovimiento\(window\)/);
  assert.match(escena, /data-vista/);
});

test('rendimiento: un rAF, un observer de entrada, nada pesado antes de estar cerca', () => {
  /* Cadena: un solo requestAnimationFrame (el bucle) y se detiene fuera de pantalla. */
  assert.equal((sinComentarios(cadena).match(/requestAnimationFrame\(/g) || []).length, 2); // arranque del bucle y el propio bucle
  assert.match(cadena, /cancelAnimationFrame/);
  assert.match(cadena, /document\.hidden/);
  assert.match(cadena, /visibilitychange/);
  assert.equal((cadena.match(/new ResizeObserver/g) || []).length, 1);
  /* Puerta: el apartado y la lista no se piden hasta estar a 800 px. */
  assert.match(puerta, /lazy\(\(\) => import\('\.\/CadenaCasos3D\.jsx'\)\)/);
  assert.match(puerta, /rootMargin: '800px 0px'/);
  assert.match(puerta, /\{cerca && \(/);
  assert.doesNotMatch(home, /CadenaCasos3D/);
  /* Landing del caso: un listener de scroll, pasivo, un IntersectionObserver, un rAF. */
  assert.equal((escena.match(/addEventListener\('scroll'/g) || []).length, 1);
  assert.match(escena, /passive: true/);
  assert.equal((escena.match(/new IntersectionObserver/g) || []).length, 1);
  /* Una sola función `tic` y una sola variable `raf`: se agenda desde `agenda` y se continúa desde `tic`. */
  assert.equal((sinComentarios(escena).match(/const tic = /g) || []).length, 1);
  assert.equal((sinComentarios(escena).match(/let raf/g) || []).length, 1);
});

test('CadenaCasos3D sigue siendo CSS 3D puro (three sólo vive perezoso en VisorRecinto3D)', () => {
  const pkg = JSON.parse(leer('package.json'));
  const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }).join(' ');
  assert.doesNotMatch(deps, /gsap|framer-motion|react-spring|lottie/);
  for (const s of [cadena, pagina, escena]) {
    assert.doesNotMatch(s, /from ['"]three/);
  }
  assert.match(css, /transform-style: preserve-3d/);
  assert.match(css, /perspective: 1200px/);
});

test('sin autoplay raro: ni video, ni audio, ni sonido; las imágenes son perezosas', () => {
  for (const s of [cadena, pagina, escena]) {
    assert.doesNotMatch(sinComentarios(s), /<video|<audio|autoPlay|autoplay|new Audio|\.play\(/);
  }
  assert.match(cadena, /loading="lazy"/);
  assert.match(pagina, /loading="lazy"/);
});

test('datos sólo de la lista curada: ni casos ni cifras escritos en el código', () => {
  assert.match(cadena, /eventosApi\.casosPublicos\(\)/);
  assert.match(pagina, /eventosApi\.casoPublico\(slug\)/);
  for (const s of [cadena, pagina, escena]) {
    assert.doesNotMatch(sinComentarios(s), /festech|FESTECH|5\.000|Más de \d/i);
  }
  /* La landing del caso no usa las métricas de las boletas (pueden contradecir el relato). */
  const p = sinComentarios(pagina);
  assert.doesNotMatch(p, /metricas|funciones_usadas|ingreso_total|tasa_asistencia/);
  assert.match(p, /cifrasCuradas\(caso\)/);
  /* Y nada del organizador. */
  assert.doesNotMatch(p, /organizador|owner|avatar|email|telefono/i);
});

test('accesibilidad: botones reales, alternativa de lista, foco, Esc y cerrar', () => {
  assert.match(cadena, /<button key=\{i\} type="button" className="cc-boton"/);
  assert.match(cadena, /aria-label=\{`\$\{t\('Abrir el caso'\)\}: \$\{f\.titulo\}`\}/);
  assert.match(cadena, /role="group"/);
  assert.match(cadena, /<nav className="px-4 pb-6 sm:pb-8"/);
  assert.match(cadena, /aria-hidden="true"/);
  assert.match(cadena, /ArrowRight/);
  assert.match(css, /\.cc-boton:focus-visible/);
  assert.match(css, /min-height: 44px/);
  assert.match(pagina, /e\.key !== 'Escape'/);
  assert.match(pagina, /titulo\.current\?\.focus/);
  assert.match(pagina, /aria-label="Volver a la cadena de casos"/);
  assert.match(cssCaso, /\.ci-volver \{ position: fixed/);
  assert.match(cssCaso, /focus-visible/);
});

test('el inicio usa la cadena, baja a #casos y /casos y las piezas del inicio siguen en la misma lista', () => {
  assert.match(home, /<CadenaCasos \/>/);
  assert.match(home, /useIrAlAncla\(\)/);
  assert.match(home, /scrollIntoView/);
  assert.match(leer('src/pages/public/CasosPage.jsx'), /eventosApi\.casosPublicos\(\)/);
  assert.match(leer('src/pages/public/landing/CasosDestacados.jsx'), /eventosApi\.casosPublicos\(\)/);
  assert.match(leer('src/pages/public/landing/FigurasFondo.jsx'), /casosPublicos/);
});

test('móvil: la cadena se pone vertical y no hay ancho fijo mayor que la pantalla', () => {
  assert.match(cadena, /\(max-width: 767px\)/);
  assert.match(cadena, /touch-action|pointerType === 'touch'/);
  assert.match(css, /touch-action: pan-y/);
  assert.match(cssCaso, /overflow-x: clip/);
});

test('las tarjetas de /casos y del inicio muestran tal cual las cifras curadas (texto) y formatean las numéricas', async () => {
  const { valorDeCifra } = await import('../src/lib/casoExito.js');
  assert.equal(valorDeCifra({ etiqueta: 'a', valor: 'Más de 5.000' }), 'Más de 5.000');
  assert.equal(valorDeCifra({ etiqueta: 'a', valor: 1234 }), '1.234');
  assert.equal(valorDeCifra({ etiqueta: 'a', valor: 33.3, formato: 'porcentaje' }), '33,3%');
  assert.match(leer('src/pages/public/CasosPage.jsx'), /valorDeCifra\(x\)/);
  assert.match(leer('src/pages/public/landing/CasosDestacados.jsx'), /valorDeCifra\(x\)/);
});
