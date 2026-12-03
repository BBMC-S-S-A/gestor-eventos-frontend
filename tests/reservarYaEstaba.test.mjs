/* Registrarse otra vez en la misma boleta (backend #138, D-04).
 *
 * El servidor ya no devuelve el código a quien repite el registro: responde
 * `{ ticket: null, ya_estaba: true, reenviada: true, mensaje }` y reenvía la
 * boleta al correo registrado. La confirmación tenía que dejar de pintar una
 * tarjeta con un QR vacío, un enlace a `/mi-ticket/undefined`, una descarga
 * sin código y sub-eventos que se inscriben con `codigo: undefined`.
 *
 *   · la regla (`sinBoletaQueMostrar`) se prueba sola;
 *   · el aviso se PINTA de verdad (esbuild + react-dom/server) y se mira que
 *     sólo diga el mensaje;
 *   · y en el modal se comprueba que la regla va antes que la tarjeta.
 *
 * Correr: node --test tests/ */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createRequire } from 'node:module';
import { buildSync } from 'esbuild';
import { sinBoletaQueMostrar, MENSAJE_YA_ESTABA } from '../src/lib/confirmacionReserva.js';

const MENSAJE = 'Ya estabas registrado. Te reenviamos tu boleta a tu correo.';

test('sin código no hay boleta que enseñar', () => {
  assert.equal(sinBoletaQueMostrar(null), true);
  assert.equal(sinBoletaQueMostrar(undefined), true);
  /* Lo que arma ReservaModal con `{ ...res.ticket }` cuando `ticket` es null. */
  assert.equal(sinBoletaQueMostrar({ yaEstaba: true, mensajeServidor: MENSAJE, tipo: {} }), true);
  assert.equal(sinBoletaQueMostrar({ yaEstaba: true, codigo: '' }), true);
  /* Con la sesión de su mismo correo el servidor sí devuelve el código. */
  assert.equal(sinBoletaQueMostrar({ yaEstaba: true, codigo: 'ABCD1234' }), false);
  assert.equal(sinBoletaQueMostrar({ yaEstaba: false, codigo: 'ABCD1234' }), false);
  assert.equal(MENSAJE_YA_ESTABA, MENSAJE);
});

function pintarAviso(props) {
  const dir = mkdtempSync(join(tmpdir(), 'aviso-'));
  try {
    const salida = join(dir, 'aviso.cjs');
    const r = buildSync({
      stdin: {
        contents: `
          import { renderToStaticMarkup } from 'react-dom/server';
          import { createElement } from 'react';
          import Aviso from './src/components/public/AvisoYaRegistrado.jsx';
          export const pintar = (p) => renderToStaticMarkup(createElement(Aviso, p));`,
        resolveDir: resolve('.'),
        loader: 'jsx',
      },
      bundle: true, format: 'cjs', platform: 'node', jsx: 'automatic',
      write: false, logLevel: 'silent',
    });
    writeFileSync(salida, r.outputFiles[0].text);
    const { pintar } = createRequire(import.meta.url)(salida);
    return pintar(props);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

test('el aviso dice sólo el mensaje del servidor: sin QR, enlace, código ni descarga', async () => {
  const html = pintarAviso({ mensaje: MENSAJE, onClose: () => {} });
  assert.match(html, /Ya estabas registrado/);
  assert.ok(html.includes(MENSAJE), html);
  assert.equal(/undefined/.test(html), false, html);
  assert.equal(/mi-ticket|<a |<img|<canvas|Código alternativo|Descargar|sub-evento/i.test(html), false, html);
  assert.match(html, /Listo/);

  /* Sin mensaje del servidor, el de siempre. */
  const porDefecto = pintarAviso({ onClose: () => {} });
  assert.ok(porDefecto.includes(MENSAJE));
});

test('ConfirmacionModal mira la regla antes de pintar la tarjeta (página y embed)', () => {
  const src = readFileSync('src/pages/public/EventoPublicoPage.jsx', 'utf8');
  const i = src.indexOf('export function ConfirmacionModal(');
  assert.ok(i > 0);
  const envoltura = src.slice(i, src.indexOf('function ConfirmacionConBoleta(', i));
  assert.match(envoltura, /if \(sinBoletaQueMostrar\(props\.ticket\)\)/);
  assert.match(envoltura, /<AvisoYaRegistrado /);
  assert.equal(/WalletCard|DescargarEntrada|mi-ticket|sesionesPublicas/.test(envoltura), false,
    'la rama sin boleta pinta algo de la boleta');

  /* EmbedPage usa este mismo modal y no le pasa `codigo: undefined` al anfitrión. */
  const embed = readFileSync('src/pages/public/EmbedPage.jsx', 'utf8');
  assert.match(embed, /import \{ ReservaModal, ConfirmacionModal \} from '\.\/EventoPublicoPage\.jsx'/);
  assert.match(embed, /reservaOk\?\.codigo \? \{ codigo: reservaOk\.codigo \} : \{\}/);
});
