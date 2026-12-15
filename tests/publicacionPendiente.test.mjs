/* La publicación que pidió el agente: «Ver vista previa» enseña la PENDIENTE
 * (su URL firmada con su hash) y nunca la del borrador; «Publicar» sólo vale
 * con el hash de la pendiente que se vio.
 *
 * Correr: node --test tests/publicacionPendiente.test.mjs */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  vistaDeLaPendiente, puedeConfirmarPendiente, fechaDePendiente, ErrorPendiente,
  urlVigente, tokenDeVistaPrevia, sePuedeOirLaCarga, avisarVistaCargada, escucharVistasCargadas,
  CANAL_VISTA_PREVIA,
} from '../src/lib/publicacionPendiente.js';

const H_PEND = 'a'.repeat(64);
const H_BOR = 'b'.repeat(64);
const URL_PEND = 'https://app/vista-previa/token-de-la-pendiente';
const URL_BOR = 'https://app/vista-previa/token-del-borrador';

const AHORA = Date.parse('2026-12-02T10:00:00Z');
const EN = (min) => new Date(AHORA + min * 60000).toISOString();

test('si la pendiente trae su URL vigente, se usa ésa y no se pide nada', async () => {
  let pedidas = 0;
  const r = await vistaDeLaPendiente({ hash: H_PEND, url_vista_previa: URL_PEND, expira_en: EN(20) },
    async () => { pedidas++; }, { ahora: AHORA });
  assert.equal(r.url, URL_PEND);
  assert.equal(r.hash, H_PEND);
  assert.equal(pedidas, 0);
});

test('NR4: con la URL caducada (o sin `expira_en`) se pide una fresca antes de abrir', async () => {
  for (const vieja of [
    { hash: H_PEND, url_vista_previa: URL_PEND, expira_en: EN(-5) },   // ya caducó
    { hash: H_PEND, url_vista_previa: URL_PEND, expira_en: EN(0.5) },  // caduca antes de cargar
    { hash: H_PEND, url_vista_previa: URL_PEND },                      // no se sabe
    { hash: H_PEND, url_vista_previa: URL_PEND, expira_en: 'basura' },
  ]) {
    let pedidas = 0;
    const r = await vistaDeLaPendiente(vieja, async () => {
      pedidas++;
      return { pendiente: { hash: H_PEND, url_vista_previa: URL_PEND + '-nueva', expira_en: EN(30) } };
    }, { ahora: AHORA });
    assert.equal(pedidas, 1, JSON.stringify(vieja));
    assert.equal(r.url, URL_PEND + '-nueva');
    assert.equal(r.hash, H_PEND);
  }
});

test('NR4: si la URL «fresca» ya viene caducada, error (no se da por vista)', async () => {
  await assert.rejects(
    vistaDeLaPendiente({ hash: H_PEND }, async () => ({ pendiente: { hash: H_PEND, url_vista_previa: URL_PEND, expira_en: EN(-1) } }), { ahora: AHORA }),
    ErrorPendiente);
});

test('urlVigente', () => {
  assert.equal(urlVigente({ url_vista_previa: 'u', expira_en: EN(10) }, AHORA), true);
  assert.equal(urlVigente({ url_vista_previa: 'u', expira_en: EN(10) }, AHORA + 10 * 60000), false);
  assert.equal(urlVigente({ expira_en: EN(10) }, AHORA), false);
  assert.equal(urlVigente(null, AHORA), false);
});

test('el token sale de la URL de la vista previa', () => {
  assert.equal(tokenDeVistaPrevia('https://app.gestek.co/vista-previa/abc.DEF-_9'), 'abc.DEF-_9');
  assert.equal(tokenDeVistaPrevia('/vista-previa/tok'), 'tok');
  assert.equal(tokenDeVistaPrevia('https://app/otra/tok'), null);
  assert.equal(tokenDeVistaPrevia(''), null);
});

test('sólo se espera el aviso de carga si la vista previa es del mismo origen y hay BroadcastChannel', () => {
  class BC {}
  assert.equal(sePuedeOirLaCarga('https://app.gestek.co/vista-previa/t', 'https://app.gestek.co', BC), true);
  assert.equal(sePuedeOirLaCarga('/vista-previa/t', 'https://app.gestek.co', BC), true);
  assert.equal(sePuedeOirLaCarga('https://otra.co/vista-previa/t', 'https://app.gestek.co', BC), false);
  assert.equal(sePuedeOirLaCarga('https://app.gestek.co/vista-previa/t', 'https://app.gestek.co', null), false);
});

test('la pestaña de la vista previa avisa al editor por el canal, con su token', async () => {
  /* BroadcastChannel de Node: entre instancias del mismo proceso. */
  const recibidos = [];
  const dejar = escucharVistasCargadas(t => recibidos.push(t));
  avisarVistaCargada('tok-1');
  const otro = new BroadcastChannel(CANAL_VISTA_PREVIA);
  otro.postMessage({ gestek: 'otra-cosa', token: 'x' });
  otro.postMessage({ gestek: 'vista-previa-cargada', token: 5 });
  otro.close();
  await new Promise(r => setTimeout(r, 50));
  dejar();
  assert.deepEqual(recibidos, ['tok-1']);
});

test('el editor marca la pendiente como vista sólo cuando su vista previa carga', () => {
  const ed = readFileSync('src/pages/events/editor/PaginaPropiaHtml.jsx', 'utf8');
  const ver = ed.slice(ed.indexOf('async function verPendiente'), ed.indexOf('const pendienteVisto'));
  /* Al abrirla no se da por vista: se espera al aviso (o, sin forma de oírlo,
     a haber obtenido una URL vigente). */
  assert.match(ver, /setPendienteVista\(null\);\s*if \(sePuedeOirLaCarga\(r\.url\)\) setEsperandoVista/);
  assert.match(ed, /escucharVistasCargadas\(\(token\) => \{[\s\S]*?e\.token !== token\) return;\s*setPendienteVista\(e\.hash\)/);
  const vp = readFileSync('src/pages/public/VistaPreviaPaginaPage.jsx', 'utf8');
  /* Sólo avisa cuando el servidor aceptó el token. */
  assert.match(vp, /\.then\(d => \{[\s\S]*?avisarVistaCargada\(token\)[\s\S]*?\}\)\s*\.catch/);
});

test('sin URL en el estado, se pide GET …/html/pendiente y se usa su URL (no la del borrador)', async () => {
  /* El escenario de N1: pendiente ≠ borrador. La API del borrador existe, pero
     el flujo no debe tocarla nunca. */
  const api = {
    vistaPreviaHtml: async () => ({ hash: H_BOR, url_vista_previa: URL_BOR }),
    publicacionPendiente: async () => ({ pendiente: { hash: H_PEND, url_vista_previa: URL_PEND, solicitada_en: '2026-12-02T10:00:00Z' } }),
  };
  let usoBorrador = false;
  const vistaPreviaHtml = api.vistaPreviaHtml;
  api.vistaPreviaHtml = async (...a) => { usoBorrador = true; return vistaPreviaHtml(...a); };
  const r = await vistaDeLaPendiente({ hash: H_PEND, caracteres: 10 }, () => api.publicacionPendiente());
  assert.equal(r.url, URL_PEND);
  assert.notEqual(r.url, URL_BOR);
  assert.equal(r.hash, H_PEND);
  assert.equal(usoBorrador, false);
});

test('si la ruta de la pendiente no da URL, es un error: no se cae a la del borrador', async () => {
  await assert.rejects(
    vistaDeLaPendiente({ hash: H_PEND }, async () => ({ pendiente: { hash: H_PEND } })),
    ErrorPendiente);
  await assert.rejects(
    vistaDeLaPendiente({ hash: H_PEND }, async () => ({ pendiente: null })),
    ErrorPendiente);
  await assert.rejects(vistaDeLaPendiente(null, async () => ({})), ErrorPendiente);
});

test('si la pendiente cambió entre tanto, se enseña y se confirma la nueva', async () => {
  const nueva = { hash: 'c'.repeat(64), url_vista_previa: URL_PEND + '2' };
  const r = await vistaDeLaPendiente({ hash: H_PEND }, async () => ({ pendiente: nueva }));
  assert.equal(r.hash, nueva.hash);
  assert.equal(r.pendiente, nueva);
});

test('«Publicar» sólo con el hash de la pendiente que se vio', () => {
  const p = { hash: H_PEND };
  assert.equal(puedeConfirmarPendiente(p, null), false);
  assert.equal(puedeConfirmarPendiente(p, H_BOR), false);
  assert.equal(puedeConfirmarPendiente(p, H_PEND), true);
  assert.equal(puedeConfirmarPendiente(null, H_PEND), false);
});

test('NR5 y aviso: sin `publicar_evento` no se ofrece publicar, confirmar ni quitar; rechazar sí', () => {
  const ed = readFileSync('src/pages/events/editor/PaginaPropiaHtml.jsx', 'utf8');
  assert.match(ed, /disabled=\{Boolean\(ocupado\) \|\| !pendienteVisto \|\| !puedePublicar\}/);
  assert.match(ed, /disabled=\{!esHtml \|\| !hayBorrador \|\| sucio \|\| Boolean\(ocupado\) \|\| !puedePublicar\}/);
  assert.match(ed, /disabled=\{Boolean\(ocupado\) \|\| \(quitarlaEsDespublicar && !puedePublicar\)\}/);
  /* «Descartar» la petición no depende del permiso. */
  assert.match(ed, /disabled=\{Boolean\(ocupado\)\} onClick=\{descartarPendiente\}/);
  assert.match(ed, /El código lo escribió tu agente\. Revisa la vista previa; GESTEK limita lo que la página puede hacer, pero no garantiza su comportamiento\./);
  const ws = readFileSync('src/pages/events/workspace/EventWorkspace.jsx', 'utf8');
  assert.match(ws, /<TuPaginaEstudioSection evento=\{evento\}[\s\S]*?puedePublicar=\{puedeVer\('publicar_evento', soyOwner, permisos\)\}/);
  assert.match(readFileSync('src/pages/events/workspace/TuPaginaEstudioSection.jsx', 'utf8'), /<PaginaPublicaTab evento=\{evento\} puedePublicar=\{puedePublicar\} \/>/);
  assert.match(readFileSync('src/pages/events/tabs/PaginaPublicaTab.jsx', 'utf8'), /puedePublicar=\{puedePublicar\}/);
  const eb = readFileSync('src/pages/events/editor/ExperienceBuilder.jsx', 'utf8');
  assert.match(eb, /puedePublicar=\{puedePublicar\}/);
  assert.match(eb, /!puedePublicar && paginaHtmlPublicada\(/);
});

test('paginaHtmlPublicada', async () => {
  const { paginaHtmlPublicada } = await import('../src/lib/permisoPublicar.js');
  assert.equal(paginaHtmlPublicada({ modo: 'html', version: 2 }), true);
  assert.equal(paginaHtmlPublicada({ modo: 'html', version: 0 }), false);
  assert.equal(paginaHtmlPublicada({ modo: 'html', html: '<p>x</p>' }), true);
  assert.equal(paginaHtmlPublicada({ version: 3 }), false);
  assert.equal(paginaHtmlPublicada(null), false);
});

test('la fecha es `solicitada_en`, con `pedido_en` de respaldo', () => {
  assert.equal(fechaDePendiente({ solicitada_en: 'x' }), 'x');
  assert.equal(fechaDePendiente({ pedido_en: 'y' }), 'y');
  assert.equal(fechaDePendiente({}), null);
});
