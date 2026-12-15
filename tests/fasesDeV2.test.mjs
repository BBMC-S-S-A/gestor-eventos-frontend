import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

/* Verificación estática de los módulos v2 (Fases D y E):
   - Sin diálogos nativos del navegador (alert/confirm/prompt)
   - Sin URLs fijas a Render/Vercel
   - Cobertura completa de endpoints de docs/CONTRATOS_V2.md */

const RAIZ = process.cwd();
const leer = (rel) => readFileSync(join(RAIZ, rel), 'utf8');

test('src/api/experiencia.js expone todos los endpoints de Fases C-D', () => {
  const src = leer('src/api/experiencia.js');
  for (const ruta of [
    '/stands/',
    '/mapa-calor',
    '/mi-ticket/',
    '/enlace-magico',
    '/perfil-qr',
    '/nfc/vincular',
    '/nfc/leer',
    '/trazabilidad/rankings',
  ]) {
    assert.ok(src.includes(ruta), `Falta endpoint ${ruta} en src/api/experiencia.js`);
  }
});

test('src/api/operacion.js y src/api/tareas.js cubren todos los endpoints de Fase E', () => {
  const op = leer('src/api/operacion.js');
  for (const ruta of [
    '/lotes',
    '/entregas',
    '/enrolar',
    '/bloquear',
    '/latidos',
    '/eventos/publicos/custodia/latido',
    '/documentos/pdf',
  ]) {
    assert.ok(op.includes(ruta), `Falta endpoint ${ruta} en src/api/operacion.js`);
  }

  const tar = leer('src/api/tareas.js');
  assert.ok(tar.includes('/comentarios'), 'Falta endpoint /comentarios en src/api/tareas.js');
  assert.ok(tar.includes('/reportar-novedad'), 'Falta endpoint /reportar-novedad en src/api/tareas.js');
});

test('componentes v2 respetan calidad visual Cristal A sin diálogos nativos ni URLs viejas', () => {
  const archivos = [
    'src/components/v2/TarjetaQrEditable.jsx',
    'src/components/v2/PanelNfcYTrazabilidad.jsx',
    'src/components/v2/HiloScrumbanTarea.jsx',
    'src/components/v2/PanelLogisticaCustodiaV2.jsx',
    'src/components/v2/PanelDocumentosCpanel.jsx',
  ];
  for (const rel of archivos) {
    const src = leer(rel);
    assert.doesNotMatch(src, /\bwindow\.(alert|confirm|prompt)\b/, `${rel} usa diálogo nativo`);
    assert.doesNotMatch(src, /onrender\.com|vercel\.app/i, `${rel} referencia Render o Vercel`);
  }
});
