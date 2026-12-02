// @ts-check
/* La página hecha por IA (HTML aislado en un iframe), del lado del host.
 *
 * No necesita cuenta ni datos reales: la API se simula con `page.route` (que
 * también intercepta lo que pide el iframe), y el HTML trae un puente v2
 * mínimo que habla el contrato de `src/lib/puentePagina.js`. Lo que se prueba
 * es el HOST: qué hace la página de GESTEK con lo que la página le pide.
 *
 *   - un clic en data-gestek="registrar" data-boleta=<id> abre la reserva;
 *   - con la boleta agotada y lista de espera, abre la lista de espera;
 *   - data-gestek="agenda" lleva a /explorar/:slug/agenda;
 *   - GESTEK.registrar() al cargar, sin clic, no abre NADA;
 *   - href="#x" hace scroll en la página padre;
 *   - /vista-previa/:token enseña la insignia y un clic da un aviso, no el modal;
 *   - `externo` pide confirmar y abre una pestaña nueva sin `opener`;
 *   - si el iframe navega por su cuenta, el host vuelve a cargar la página;
 *   - el aviso «Contenido creado por el organizador» va fuera del iframe.
 *
 * Correr contra un servidor propio (en Chromium y WebKit):
 *   E2E_BASE_URL=http://127.0.0.1:5173 npx playwright test tests/e2e/paginaPropia.spec.js
 */
import { test, expect } from '@playwright/test';

const SLUG = 'feria-ia';

const DATOS = {
  id: 'ev1', slug: SLUG, titulo: 'Feria IA', descripcion: 'Prueba', url_publica: `/explorar/${SLUG}`,
  fecha_inicio: '2027-03-10T14:00:00Z', fecha_fin: '2027-03-10T23:00:00Z', timezone: 'America/Bogota',
  modalidad: 'fisico', lugar: 'Recinto', direccion: '', lat: null, lng: null, edad_minima: null, cancelado: false,
  portada: null, galeria: [], marca: { color_primario: '#d4a017', color_secundario: '#111', logo: null },
  organizador: { nombre: 'Org', empresa: '', logo: null }, enlaces: [],
  boletas: [
    { id: 'gen', nombre: 'General', descripcion: '', moneda: 'COP', precio: 0, precio_base: 0, precio_formateado: '$ 0', preventa_hasta: null, venta_hasta: null, estado: 'disponible', lista_espera: false, tipo: 'general' },
    { id: 'vip', nombre: 'VIP', descripcion: '', moneda: 'COP', precio: 100000, precio_base: 100000, precio_formateado: '$ 100.000', preventa_hasta: null, venta_hasta: null, estado: 'agotada', lista_espera: true, tipo: 'general' },
  ],
  agenda: [], speakers: [], expositores: [], recompensas: [], torneos: [], destinos: ['agenda'],
};

const EVENTO = {
  id: 'ev1', slug: SLUG, titulo: 'Feria IA', estado: 'publicado', currency: 'COP',
  fecha_inicio: DATOS.fecha_inicio, fecha_fin: DATOS.fecha_fin, timezone: 'America/Bogota',
  ticket_types: [
    { id: 'gen', nombre: 'General', precio: 0, cupo: 100, activo: true, visible_publico: true, currency: 'COP', orden: 1 },
    { id: 'vip', nombre: 'VIP', precio: 100000, cupo: 10, activo: true, visible_publico: true, currency: 'COP', orden: 2, agotado: true },
    { id: 'prensa', nombre: 'Prensa', precio: 0, cupo: 5, activo: true, visible_publico: false, currency: 'COP', orden: 3 },
  ],
  page_json: { pages: [{ id: 'ia', nombre: 'Inicio', modo: 'html', version: 1, tiene_html: true }] },
};

/* Un puente v2 mínimo (el de verdad lo inyecta el backend). */
const PUENTE = `(function(){var G=window.GESTEK;
function post(a,p){if(window.parent===window)return;var m={gestek:true,v:2,accion:a};for(var k in p)m[k]=p[k];window.parent.postMessage(m,'*')}
G.externo=function(u){post('externo',{url:String(u)})};G.registrar=function(b){post('registrar',b?{boleta:String(b)}:{})};G.abrir=function(d){post('abrir',{destino:d})};
G.irA=function(id){var el=document.getElementById(id);if(el)post('ir',{y:Math.round(el.getBoundingClientRect().top+window.scrollY)})};
document.addEventListener('click',function(e){var a=e.target.closest('[data-gestek],a[href]');if(!a)return;e.preventDefault();var g=a.getAttribute('data-gestek');
 if(g==='registrar')G.registrar(a.getAttribute('data-boleta'));else if(g==='externo')G.externo(a.getAttribute('href'));else if(g)G.abrir(g);else{var h=a.getAttribute('href');if(h.charAt(0)==='#')G.irA(h.slice(1))}});
window.addEventListener('load',function(){post('lista',{});post('altura',{alto:document.documentElement.scrollHeight})});})();`;

const pagina = (extra = '') => `<!doctype html><html><head><meta charset="utf-8">
<script>window.GESTEK={version:2,evento:${JSON.stringify(DATOS)},contexto:{}};</script><script>${PUENTE}</script></head>
<body style="margin:0;font-family:sans-serif">
<a id="ir" href="#boletas">Ver boletas</a> <button id="agenda" data-gestek="agenda">Agenda</button>
<div style="height:2500px">Arriba</div>
<section id="boletas"><button id="b-gen" data-gestek="registrar" data-boleta="gen">General</button>
<button id="b-vip" data-gestek="registrar" data-boleta="vip">VIP</button>
<button id="b-prensa" data-gestek="registrar" data-boleta="prensa">Prensa</button></section>${extra}</body></html>`;

async function simularApi(page, { html = pagina() } = {}) {
  const json = (b, status = 200) => ({ status, contentType: 'application/json', body: JSON.stringify(b) });
  await page.route(/\/eventos\/publicos\/slug\/feria-ia(\/.*)?(\?.*)?$/, (route) => {
    const u = new URL(route.request().url());
    if (u.pathname.endsWith(`/slug/${SLUG}`)) return route.fulfill(json({ evento: EVENTO }));
    if (u.pathname.endsWith('/pagina-datos')) return route.fulfill(json({ evento: DATOS }));
    if (u.pathname.includes('/pagina-html/')) {
      return route.fulfill({ status: 200, contentType: 'text/html', body: html,
        headers: { 'content-security-policy': "sandbox allow-scripts allow-popups; form-action 'none'" } });
    }
    return route.fulfill(json({}));
  });
  await page.route(/\/eventos\/publicos\/pagina-html\/borrador\/[^/]+(\/datos)?$/, (route) => {
    const u = new URL(route.request().url());
    if (u.pathname.endsWith('/datos')) {
      return route.fulfill(json({ evento_id: 'ev1', slug: SLUG, titulo: 'Feria IA', pagina: { id: 'ia', nombre: 'Inicio' },
        expira_en: new Date(Date.now() + 30 * 60e3).toISOString(), evento: DATOS }));
    }
    return route.fulfill({ status: 200, contentType: 'text/html', body: html });
  });
}

const modalAbierto = (page) => page.evaluate(() => document.body.style.overflow === 'hidden');

test.describe('página hecha por IA: la página pide, el host decide', () => {
  test('registrar con data-boleta abre la reserva de ESA boleta', async ({ page }) => {
    await simularApi(page);
    await page.goto(`/explorar/${SLUG}`);
    const f = page.frameLocator('iframe[title="Página del evento"]');
    await f.locator('#b-gen').click();
    await expect.poll(() => modalAbierto(page)).toBe(true);
  });

  test('boleta agotada con lista de espera abre la lista de espera', async ({ page }) => {
    await simularApi(page);
    await page.goto(`/explorar/${SLUG}`);
    await page.frameLocator('iframe[title="Página del evento"]').locator('#b-vip').click();
    await expect(page.getByText(/lista de espera/i).first()).toBeVisible();
  });

  test('una boleta que no es pública (prensa) no abre nada', async ({ page }) => {
    await simularApi(page);
    await page.goto(`/explorar/${SLUG}`);
    await page.frameLocator('iframe[title="Página del evento"]').locator('#b-prensa').click();
    await page.waitForTimeout(800);
    expect(await modalAbierto(page)).toBe(false);
  });

  test('data-gestek="agenda" lleva a la agenda del evento', async ({ page }) => {
    await simularApi(page);
    await page.goto(`/explorar/${SLUG}`);
    await page.frameLocator('iframe[title="Página del evento"]').locator('#agenda').click();
    await expect(page).toHaveURL(new RegExp(`/explorar/${SLUG}/agenda$`));
  });

  test('GESTEK.registrar() al cargar, sin clic, no abre nada', async ({ page }) => {
    await simularApi(page, { html: pagina('<script>setTimeout(function(){GESTEK.registrar("gen");GESTEK.abrir("agenda")},300)</script>') });
    await page.goto(`/explorar/${SLUG}`);
    await page.waitForTimeout(1500);
    expect(await modalAbierto(page)).toBe(false);
    await expect(page).toHaveURL(new RegExp(`/explorar/${SLUG}$`));
  });

  test('href="#x" hace scroll en la página padre', async ({ page }) => {
    await simularApi(page);
    await page.goto(`/explorar/${SLUG}`);
    const antes = await page.evaluate(() => window.scrollY);
    await page.frameLocator('iframe[title="Página del evento"]').locator('#ir').click();
    await expect.poll(() => page.evaluate(() => window.scrollY), { timeout: 5000 }).toBeGreaterThan(antes + 1000);
  });

  test('/vista-previa/:token: insignia fuera del iframe y aviso en vez de modal', async ({ page }) => {
    await simularApi(page);
    await page.goto('/vista-previa/token-de-prueba');
    await expect(page.locator('[data-insignia-vista-previa]')).toContainText('Vista previa — sin publicar');
    await page.frameLocator('iframe[title="Página del evento"]').locator('#b-gen').click();
    await expect(page.getByText('Vista previa: registrar → General')).toBeVisible();
    expect(await modalAbierto(page)).toBe(false);
  });

  test('externo: confirma «Vas a salir» y abre pestaña nueva sin opener', async ({ page, context }) => {
    await simularApi(page, { html: pagina('<a id="ext" data-gestek="externo" href="https://example.com/x">Fuera</a>') });
    await context.route('https://example.com/**', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<p>fuera</p>' }));
    await page.goto(`/explorar/${SLUG}`);
    await page.frameLocator('iframe[title="Página del evento"]').locator('#ext').click();
    await expect(page.getByText('Vas a salir de la página del evento')).toBeVisible();
    const [nueva] = await Promise.all([
      context.waitForEvent('page'),
      page.getByRole('button', { name: 'Continuar' }).click(),
    ]);
    await nueva.waitForLoadState();
    expect(nueva.url()).toContain('example.com/x');
    expect(await nueva.evaluate(() => window.opener)).toBeNull();
  });

  test('externo por script, sin clic, no abre nada', async ({ page }) => {
    await simularApi(page, { html: pagina('<script>setTimeout(function(){GESTEK.externo("https://example.com")},300)</script>') });
    await page.goto(`/explorar/${SLUG}`);
    await page.waitForTimeout(1500);
    await expect(page.getByText('Vas a salir de la página del evento')).toHaveCount(0);
  });

  test('si el iframe navega por su cuenta, el host vuelve a cargar src (y al final lo detiene)', async ({ page }) => {
    /* La página se va a otra URL cada vez que carga: el host recarga `src` y,
       tras 3 intentos, deja de mostrarla. */
    const pedidas = [];
    await simularApi(page, { html: pagina('<script>if(!/x=1/.test(location.search))setTimeout(function(){location.href=location.pathname+"?x=1"},200)</script>') });
    page.on('request', (r) => { if (/\/pagina-html\/ia/.test(r.url())) pedidas.push(new URL(r.url()).search); });
    await page.goto(`/explorar/${SLUG}`);
    await expect(page.getByText('Esta página intentó salir de su marco y se detuvo.')).toBeVisible({ timeout: 10000 });
    /* Cargas del host (sin ?x=1) intercaladas con las de la página. */
    expect(pedidas.filter(q => q === '').length).toBeGreaterThanOrEqual(3);
  });

  test('aviso «Contenido creado por el organizador» fuera del iframe', async ({ page }) => {
    await simularApi(page);
    await page.goto(`/explorar/${SLUG}`);
    await expect(page.locator('[data-aviso-organizador]')).toHaveText('Contenido creado por el organizador');
  });
});
