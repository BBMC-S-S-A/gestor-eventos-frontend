#!/usr/bin/env node
/* Capturas reales del producto para /producto y la portada.
 *
 * Fotografía la app de verdad con datos ficticios (nunca de clientes) y deja
 * WebP optimizados en public/producto/<bloque>-pc.webp y -cel.webp.
 *
 * Requisitos:
 *  - API de demostración con el evento 'abc' (slug 'festech2026') en
 *    API_URL (por defecto http://localhost:3999) y VITE_API_URL apuntando a ella.
 *  - Dos servidores de Vite desde este repo:
 *      npx vite --port 5176 --host 127.0.0.1                         (panel, con VITE_DEV_BYPASS_AUTH=1)
 *      VITE_DEV_BYPASS_AUTH=0 npx vite --port 5177 --host 127.0.0.1  (páginas públicas, sin sesión)
 *  - playwright global (el de @playwright/test del repo no trae navegador):
 *      NODE_PATH=$(npm root -g) node scripts/capturas-producto.mjs
 *  - sharp (si está) o, si no, Python con Pillow para convertir a WebP.
 *
 * Uso: node scripts/capturas-producto.mjs [bloque ...]   (sin args: todos)
 */
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const salida = join(raiz, 'public', 'producto');
const PANEL = process.env.PANEL_URL || 'http://127.0.0.1:5176';
const PUBLICO = process.env.PUBLICO_URL || 'http://127.0.0.1:5177';

// Primero el paquete global (trae navegador); si no, el del repo
function cargar(nombre) {
  try {
    const g = execFileSync('npm', ['root', '-g']).toString().trim();
    return createRequire(join(g, 'x.js'))(nombre);
  } catch { /* sigue */ }
  return require(nombre);
}
const { chromium } = cargar('playwright');
let sharp = null;
try { sharp = cargar('sharp'); } catch { /* usa Pillow */ }

/* Cada captura: ruta, base (panel o público), recorte en pc/cel y, si hace
   falta, cuánto bajar antes de fotografiar o una preparación (clic). */
const E = '/eventos/abc';
const CAPTURAS = [
  { id: 'boleteria', url: `${E}?s=comercial&t=boletas` },
  { id: 'dinero', url: `${E}?s=comercial&t=dinero`, soloPc: true },
  { id: 'pagina', base: PUBLICO, url: '/explorar/festech2026', scrollPc: 1500, scrollCel: 1750 },
  { id: 'editor', url: `${E}?s=pagina&t=landing`, soloPc: true },
  { id: 'puerta', url: `${E}?s=asistentes&t=acreditacion`, cel: `${E}?s=asistentes&t=checkin` },
  { id: 'agenda', url: `${E}?s=actividades&t=calendario`, scrollPc: 670, altoCel: 615 },
  { id: 'equipo', url: `${E}?s=equipo&t=tareas` },
  { id: 'marca', url: `${E}?s=pagina&t=whitelabel` },
];

// Fuera lo que estorba: avisos, errores de desarrollo, asistente flotante, animaciones.
const CSS = `
  vite-error-overlay, [data-sonner-toaster], .Toastify, [role="status"][class*="toast" i],
  [class*="toast" i], [aria-label*="Gestbot" i][class*="fixed"] { display: none !important; }
  *, *::before, *::after { animation-duration: 0s !important; transition-duration: 0s !important; caret-color: transparent !important; }
`;

async function sacar(browser, c, tipo) {
  const esCel = tipo === 'cel';
  const ctx = await browser.newContext({
    viewport: esCel ? { width: 390, height: 844 } : { width: 1280, height: 800 },
    deviceScaleFactor: 2,
    isMobile: esCel,
    hasTouch: esCel,
    serviceWorkers: 'block',
    bypassCSP: true,
    locale: 'es-CO',
    timezoneId: 'America/Bogota',
  });
  const p = await ctx.newPage();
  const ruta = esCel && c.cel ? c.cel : c.url;
  await p.goto((c.base || PANEL) + ruta, { waitUntil: 'networkidle' }).catch(() => {});
  await p.addStyleTag({ content: CSS });
  await p.waitForTimeout(1500);
  const y = esCel ? c.scrollCel : c.scrollPc;
  if (y) { await p.evaluate((v) => {
      window.scrollTo(0, v);
      // el panel desplaza dentro de su propio contenedor
      for (const el of document.querySelectorAll('*')) {
        const o = getComputedStyle(el).overflowY;
        if ((o === 'auto' || o === 'scroll') && el.scrollHeight > el.clientHeight + 50) el.scrollTop = v;
      }
    }, y); await p.waitForTimeout(600); }
  // Panel: se recorta lo de arriba/izquierda (barra lateral y superior); público: ventana entera
  const clip = c.base
    ? { x: 0, y: 0, width: esCel ? 390 : 1280, height: esCel ? 844 : 800 }
    : esCel
      ? { x: 0, y: 58, width: 390, height: c.altoCel || 786 }
      : { x: 264, y: 60, width: 1016, height: 740 };
  const png = join(tmpdir(), `gestek-${c.id}-${tipo}.png`);
  await p.screenshot({ path: png, clip });
  await ctx.close();
  return png;
}

function aWebp(png, destino) {
  if (sharp) {
    return sharp(png).webp({ quality: 80, effort: 5 }).toFile(destino);
  }
  const py = `from PIL import Image;import sys;Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2],'WEBP',quality=80,method=6)`;
  execFileSync('python3', ['-I', '-c', py, png, destino]);
}

const pedidos = process.argv.slice(2);
mkdirSync(salida, { recursive: true });
const browser = await chromium.launch();
let total = 0;
for (const c of CAPTURAS) {
  if (pedidos.length && !pedidos.includes(c.id)) continue;
  for (const tipo of c.soloPc ? ['pc'] : ['pc', 'cel']) {
    const png = await sacar(browser, c, tipo);
    const destino = join(salida, `${c.id}-${tipo}.webp`);
    await aWebp(png, destino);
    rmSync(png, { force: true });
    const kb = Math.round(statSync(destino).size / 1024);
    total += kb;
    console.log(`${c.id}-${tipo}.webp  ${kb} KB`);
  }
}
await browser.close();
console.log(`Total: ${total} KB`);
