/* Regresión de Fase G y Fase H:
 *   - Corte 100 % cPanel por defecto en frontend (AUTH_PROPIA, ARCHIVOS_PROPIOS, sin @supabase/supabase-js).
 *   - Audio sintetizado de VideoBot seguro en Node y paleta oscuro + oro sin eventos reales.
 *   - Agenda semanal clicable y diagrama diario de registros vs puerta.
 *   - Ancho ultrawide, navbar centrada y riel lateral sin lag/rebote hover.
 *   - Sincronización REST optimista con reintento online en Torneos, Rueda B2B y Mapa 3D. */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { crearMotorAudioPromo } from '../src/lib/audioPromoGestek.js';

const leer = (ruta) => readFileSync(ruta, 'utf8');

test('corte cPanel por defecto en frontend sin dependencias ni env de Supabase', () => {
  const sesion = leer('src/lib/sesion.js');
  const subir = leer('src/lib/subirArchivo.js');
  const pkg = JSON.parse(leer('package.json'));
  const envExample = leer('.env.example');
  const envProd = leer('.env.production');

  assert.match(sesion, /export const AUTH_PROPIA = true;/);
  assert.match(subir, /VITE_ARCHIVOS_PROPIOS !== 'false'/);
  assert.equal(pkg.dependencies?.['@supabase/supabase-js'], undefined);
  assert.equal(pkg.devDependencies?.['@supabase/supabase-js'], undefined);
  assert.doesNotMatch(envExample, /VITE_SUPABASE_URL|VITE_SUPABASE_ANON_KEY/);
  assert.match(envExample, /VITE_ARCHIVOS_PROPIOS=true/);
  assert.doesNotMatch(envProd, /VITE_SUPABASE_URL|VITE_SUPABASE_ANON_KEY/);
  assert.match(envProd, /VITE_API_URL=https:\/\/api\.gestekeventost\.dpdns\.org/);
  assert.match(envProd, /VITE_AUTH_PROPIA=true/);
  assert.match(envProd, /VITE_ARCHIVOS_PROPIOS=true/);
});

test('audioPromoGestek funciona en silencio seguro cuando no existe AudioContext', () => {
  const motor = crearMotorAudioPromo();
  assert.equal(typeof motor.activar, 'function');
  assert.equal(typeof motor.detener, 'function');
  assert.equal(typeof motor.setHabilitado, 'function');
  assert.equal(typeof motor.reproducirEfecto, 'function');

  assert.doesNotThrow(() => {
    motor.activar();
    motor.reproducirEfecto('pop');
    motor.reproducirEfecto('whoosh');
    motor.reproducirEfecto('click');
    motor.reproducirEfecto('qr');
    motor.reproducirEfecto('eslabon', 3);
    motor.reproducirEfecto('caida');
    motor.reproducirEfecto('logo');
    motor.setHabilitado(false);
    motor.detener();
  });
});

test('VideoBot mantiene ancla, paleta oscura/dorada, 6 actos SVG y cero eventos reales en guion', () => {
  const src = leer('src/pages/public/landing/VideoBot.jsx');
  assert.match(src, /id="video-gestek"/);
  assert.match(src, /crearMotorAudioPromo/);
  assert.match(src, /#FFDB65/);
  assert.match(src, /QrRealistaSvg/);
  assert.match(src, /EslabonMetalicoSvg/);
  assert.match(src, /Somos Gestek/);

  const guionMatch = src.match(/const SUBTITULOS_PROMO = \[([\s\S]*?)\];/);
  assert.ok(guionMatch, 'falta SUBTITULOS_PROMO');
  assert.doesNotMatch(guionMatch[1], /SOFA|Festech|Honda|Ibagué/i);
});

test('GraficasEventoBento tiene agenda semanal clicable y diagrama diario con checked_in_at', () => {
  const src = leer('src/components/dashboard/GraficasEventoBento.jsx');
  assert.match(src, /export function TarjetaCalendarioSemanal/);
  assert.match(src, /aria-pressed=\{seleccionado\}/);
  assert.match(src, /Ir al próximo día con agenda/);
  assert.match(src, /export function TarjetaFlujoProduccionBento/);
  assert.match(src, /analyticsApi\.get/);
  assert.match(src, /clientesApi\.list/);
  assert.match(src, /checked_in_at/);
});

test('navbar centrada, contenido ancho ultrawide y riel lateral sincronizado sin rebote', () => {
  const navbar = leer('src/components/layout/PublicNavbar.jsx');
  const appLayout = leer('src/components/layout/AppLayout.jsx');
  const topBar = leer('src/components/layout/TopBar.jsx');
  const workspace = leer('src/pages/events/workspace/EventWorkspace.jsx');
  const sidebar = leer('src/components/layout/Sidebar.jsx');
  const css = leer('src/styles/cristal-a.css');

  assert.match(navbar, /max-w-\[1440px\]/);
  assert.doesNotMatch(appLayout, /max-w-\[1920px\]/);
  assert.doesNotMatch(topBar, /max-w-\[1920px\]/);
  assert.doesNotMatch(workspace, /max-w-\[1920px\]/);
  assert.match(appLayout, /gk-rail-main/);
  assert.match(workspace, /gk-rail-main/);
  assert.match(sidebar, /gk-rail-suppressed/);
  assert.match(workspace, /gk-rail-suppressed/);
  assert.match(css, /\.gk-rail-shell:not\(\.gk-rail-suppressed\)/);
  assert.match(css, /\.gk-rail-main/);
});

test('Torneos, Rueda B2B y Mapa 3D sincronizan REST con respaldo offline y reintento online', () => {
  const torneo = leer('src/pages/public/TorneoPublicoPage.jsx');
  const rueda = leer('src/pages/public/RuedaPublicaPage.jsx');
  const mapa = leer('src/features/mapa/MapaDualRecinto.jsx');

  assert.match(torneo, /eventosApi\.inscribirTorneoPublico/);
  assert.match(torneo, /addEventListener\('online'/);
  assert.match(torneo, /Reintentar sincronización/);
  assert.match(rueda, /eventosApi\.solicitarCitaRuedaPublica/);
  assert.match(rueda, /addEventListener\('online'/);
  assert.match(rueda, /Reintentar sincronización/);
  assert.match(mapa, /trazabilidadApi\.registrarVisitaStand/);
  assert.match(mapa, /eventosApi\.conectar/);
});

test('landing reemplaza AftermovieHero por VideoBot y corrige casos Festech Ibagué y Espinal e IV Fittca Honda', () => {
  const landing = leer('src/pages/public/LandingHomePage.jsx');
  const catalogo = leer('src/data/casosDestacadosCatalogo.js');

  assert.doesNotMatch(landing, /<AftermovieHero/);
  assert.match(landing, /<Hero[\s\S]*?\/>\s*<VideoBot \/>/);
  assert.match(catalogo, /slug:\s*'fittca-honda'/);
  assert.doesNotMatch(catalogo, /slug:\s*'festech-honda'/);
  assert.match(catalogo, /Ibagué y Espinal/);
});
