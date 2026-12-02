/* La publicación que pidió el agente: «Ver vista previa» enseña la PENDIENTE
 * (su URL firmada con su hash) y nunca la del borrador; «Publicar» sólo vale
 * con el hash de la pendiente que se vio.
 *
 * Correr: node --test tests/publicacionPendiente.test.mjs */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  vistaDeLaPendiente, puedeConfirmarPendiente, fechaDePendiente, ErrorPendiente,
} from '../src/lib/publicacionPendiente.js';

const H_PEND = 'a'.repeat(64);
const H_BOR = 'b'.repeat(64);
const URL_PEND = 'https://app/vista-previa/token-de-la-pendiente';
const URL_BOR = 'https://app/vista-previa/token-del-borrador';

test('si la pendiente trae su URL, se usa ésa y no se pide nada', async () => {
  let pedidas = 0;
  const r = await vistaDeLaPendiente({ hash: H_PEND, url_vista_previa: URL_PEND }, async () => { pedidas++; });
  assert.equal(r.url, URL_PEND);
  assert.equal(r.hash, H_PEND);
  assert.equal(pedidas, 0);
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

test('la fecha es `solicitada_en`, con `pedido_en` de respaldo', () => {
  assert.equal(fechaDePendiente({ solicitada_en: 'x' }), 'x');
  assert.equal(fechaDePendiente({ pedido_en: 'y' }), 'y');
  assert.equal(fechaDePendiente({}), null);
});
