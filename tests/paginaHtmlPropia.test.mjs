/* Página propia en HTML: aislada en un iframe con sandbox, y conectada a
 * GESTEK sólo por mensajes de su propio iframe, validados (puente v2).
 * Correr: node --test tests/ */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leer = (f) => readFileSync(f, 'utf8');
const sinComentarios = (s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');

test('el HTML propio va en un iframe aislado, nunca en la página de GESTEK', () => {
  const c = leer('src/components/public/PaginaHtmlPropia.jsx');
  const codigo = sinComentarios(c);
  assert.match(c, /sandbox=\{SANDBOX\}/);
  assert.doesNotMatch(codigo, /allow-same-origin/);
  /* Sin navegación de la ventana principal: la página no se lleva a nadie. */
  assert.doesNotMatch(codigo, /allow-top-navigation/);
  assert.doesNotMatch(c, /dangerouslySetInnerHTML/);
  assert.match(c, /e\.source !== iframe\.contentWindow/);
  /* Todo mensaje pasa por el validador del contrato. */
  assert.match(c, /validarMensaje\(e\.data\)/);
  /* `e.origin` no distingue nada con un origen opaco: no se usa. */
  assert.doesNotMatch(codigo, /e\.origin/);
});

test('las acciones que abren algo exigen gesto del visitante y tienen tope', () => {
  const c = leer('src/components/public/PaginaHtmlPropia.jsx');
  assert.match(c, /navigator\.userActivation\?\.isActive === true/);
  assert.match(c, /limitador\(5, 10000\)/);
  assert.match(c, /if \(!hayGesto\(\)\) return;/);
});

test('al iframe sólo van contexto, datos y registrado', () => {
  const c = sinComentarios(leer('src/components/public/PaginaHtmlPropia.jsx'));
  const tipos = [...c.matchAll(/gestek: '([a-z]+)'/g)].map(m => m[1]);
  assert.deepEqual([...new Set(tipos)].sort(), ['contexto', 'datos', 'pintar', 'registrado']);
  /* `pintar` es sólo del editor (HTML sin guardar del propio organizador). */
});

test('la página pública la usa y decide qué hacer con lo que pide', () => {
  const p = leer('src/pages/public/EventoPublicoPage.jsx');
  assert.match(p, /activePage\?\.modo === 'html' && activePage\?\.tiene_html/);
  assert.match(p, /<PaginaHtmlPropia slug=\{slug\} paginaId=\{activePage\.id\}/);
  /* Las boletas se resuelven contra las PÚBLICAS, no contra los tipos activos. */
  assert.match(p, /resolverBoleta\(datosPagina\?\.boletas/);
  assert.doesNotMatch(p, /onRegistrar=\{\(boleta\) => \{\s*const tipos = \(evento\.ticket_types/);
  /* El código de la boleta se usa en el host para «mi entrada». */
  assert.match(p, /rutaDeDestino\(slug, payload\.destino, codigoDeBoletaConocida\(slug\), \{ conSesion \}\)/);
  /* Una página HTML nunca publicada no sale en el menú. */
  assert.match(p, /p\?\.modo === 'html' && p\?\.tiene_html === false/);
  /* El aviso de autoría va FUERA del iframe. */
  assert.match(p, /data-aviso-organizador[\s\S]{0,200}Contenido creado por el organizador/);
  /* El `#` de la página padre va filtrado. */
  assert.match(p, /hashSeguro\(window\.location\.hash\)/);
});

test('sandbox mínimo: sólo scripts, sin ventanas, formularios ni escape', () => {
  const c = leer('src/components/public/PaginaHtmlPropia.jsx');
  assert.match(c, /SANDBOX/);
  const l = leer('src/lib/puentePagina.js');
  assert.match(l, /export const SANDBOX = 'allow-scripts';/);
  for (const f of ['src/lib/puentePagina.js', 'src/components/public/PaginaHtmlPropia.jsx',
    'src/pages/public/VistaPreviaPaginaPage.jsx', 'src/pages/events/editor/PaginaPropiaHtml.jsx']) {
    assert.doesNotMatch(sinComentarios(leer(f)), /allow-forms|allow-popups/, f);
  }
  /* La e2e simula la CSP del backend: el mismo sandbox. */
  assert.doesNotMatch(leer('tests/e2e/paginaPropia.spec.js'), /allow-popups/);
});

test('la vista previa del aviso es la de la PENDIENTE, nunca la del borrador', () => {
  const e = leer('src/pages/events/editor/PaginaPropiaHtml.jsx');
  const ver = e.slice(e.indexOf('async function verPendiente'), e.indexOf('async function publicarPendiente'));
  assert.ok(ver.length > 0);
  assert.doesNotMatch(sinComentarios(ver), /vistaPreviaHtml/);
  assert.match(ver, /vistaDeLaPendiente\(pendiente,\s*\(\) => eventosApi\.publicacionPendiente\(evento\.id, pagina\.id\)\)/);
  /* Se publica el hash que se vio, y no antes de verlo. */
  assert.match(e, /confirmarPublicacionPendiente\(evento\.id, pagina\.id, hashVisto\)/);
  assert.match(e, /disabled=\{Boolean\(ocupado\) \|\| !pendienteVisto \|\| !puedePublicar\}/);
  /* La fecha viene en `solicitada_en`. */
  assert.match(e, /fechaDePendiente\(pendiente\)/);
});

test('un alto desbocado no se reactiva más de una vez', () => {
  const c = sinComentarios(leer('src/components/public/PaginaHtmlPropia.jsx'));
  assert.match(c, /vigiaAltura\(\)/);
  assert.match(c, /const a = vigia\(/);
});

test('el host: datos agrupados, hash filtrado, ir con tope, recarga si navega, externo confirmado', () => {
  const c = sinComentarios(leer('src/components/public/PaginaHtmlPropia.jsx'));
  assert.match(c, /agrupador\(/);
  assert.match(c, /intervaloMs: 5000/);
  assert.match(c, /if \(accion === 'datos'\) \{ solicitarDatos\(\); return; \}/);
  /* El contexto sale por `contextoParaPagina` (sólo los campos del contrato,
     sin `vista_previa`, y con el `#` filtrado: ver tests/puentePagina). */
  assert.match(c, /contextoParaPagina\(contexto,/);
  assert.match(leer('src/lib/puentePagina.js'), /c\.hash = hashSeguro\(c\.hash\)/);
  assert.match(c, /if \(!permitirIr\(\)\) return;/);
  /* Una segunda carga que no pidió el host vuelve a `src`. */
  assert.match(c, /onLoad=\{alCargar\}/);
  assert.match(c, /iframe\.src = src/);
  /* WebKit: el foco cuenta 1,5 s desde el blur de la ventana, no para siempre. */
  assert.match(c, /window\.addEventListener\('blur'/);
  assert.match(leer('src/components/public/PaginaHtmlPropia.jsx'), /VENTANA_FOCO_MS = 1500/);
  /* Enlaces externos: confirmación y noopener,noreferrer. */
  assert.match(c, /Vas a salir de la página del evento/);
  assert.match(c, /window\.open\(url, '_blank', 'noopener,noreferrer'\)/);
});

test('el modo desarrollador: prompt, borrador, validar, vista previa y publicar con hash', () => {
  const e = leer('src/pages/events/editor/PaginaPropiaHtml.jsx');
  assert.match(e, /eventosApi\.promptPagina\(evento\.id\)/);
  assert.match(e, /Copiar prompt para tu IA/);
  assert.match(e, /eventosApi\.guardarBorradorHtml\(/);
  assert.match(e, /eventosApi\.validarPaginaHtml\(/);
  assert.match(e, /eventosApi\.vistaPreviaHtml\(/);
  assert.match(e, /eventosApi\.publicarPaginaHtml\(evento\.id, pagina\.id, h\)/);
  assert.match(e, /El borrador cambió; vuelve a revisar la vista previa/);
  assert.match(e, /eventosApi\.datosPagina\(evento\.id\)/);
  assert.match(e, /<GuiaConexionMcp eventoId=\{evento\.id\} \/>/);
  /* Lo que publica el agente queda pendiente y lo confirma el dueño aquí. */
  assert.match(e, /Tu agente pidió publicar una nueva versión/);
  for (const f of ['publicacionPendiente', 'confirmarPublicacionPendiente', 'rechazarPublicacionPendiente']) {
    assert.match(e, new RegExp(`eventosApi\\.${f}\\(`), f);
  }
  assert.match(e, /Ver vista previa/);
  /* El HTML ya no viaja dentro de la landing. */
  const b = leer('src/pages/events/editor/ExperienceBuilder.jsx');
  assert.doesNotMatch(b, /\{ \.\.\.p, modo: 'html', html \}/);
  assert.match(b, /onPaginaHtml=/);
});

test('la vista previa firmada es una página del frontend con insignia fuera del iframe', () => {
  const v = leer('src/pages/public/VistaPreviaPaginaPage.jsx');
  assert.match(v, /Vista previa — sin publicar/);
  assert.match(v, /caduca a las/);
  assert.match(v, /Este enlace de vista previa caducó o no es válido/);
  assert.match(v, /El borrador cambió; pide una vista previa nueva/);
  assert.match(v, /'noindex'/);
  assert.match(v, /vistaPrevia=\{\{ token \}\}/);
  assert.match(leer('src/App.jsx'), /path="\/vista-previa\/:token"/);
});

test('la guía MCP trae claude.ai, Claude Code, genérico y el encargo', () => {
  const g = leer('src/components/ajustes/GuiaConexionMcp.jsx');
  assert.match(g, /Ajustes → Conectores → «Añadir conector personalizado»/);
  assert.match(g, /claude mcp add --transport http gestek/);
  assert.match(g, /mcpServers/);
  assert.match(g, /oauth-protected-resource/);
  for (const paso of ['ver_contrato_pagina', 'ver_datos_pagina', 'ver_imagenes_evento', 'validar_pagina_html',
    'guardar_pagina_html', 'url_vista_previa', 'editar_pagina_html', 'publicar_pagina_html']) {
    assert.match(g, new RegExp(paso), paso);
  }
});

test('la autorización OAuth acota: leer fijo, página por defecto, el resto sin marcar', () => {
  const a = leer('src/pages/conectar/AutorizarPage.jsx');
  assert.match(a, /\{ id: 'leer', fijo: true/);
  assert.match(a, /\{ id: 'pagina', porDefecto: true/);
  for (const id of ['montar', 'publicar', 'dinero']) {
    assert.doesNotMatch(a, new RegExp(`\\{ id: '${id}'[^}]*porDefecto`), id);
  }
  assert.match(a, /scope: scopeDe\(marcadas\)/);
  assert.match(a, /\['mcp', \.\.\./);
});

test('la CSP deja enmarcar la página propia desde la API', () => {
  for (const f of ['index.html', 'public/.htaccess', 'public/_headers']) {
    assert.match(leer(f), /frame-src 'self' https:\/\/api\.gestekeventost\.dpdns\.org/, f);
  }
  /* Y el build añade el origen de VITE_API_URL (y localhost:3000 en desarrollo). */
  const v = leer('vite.config.js');
  assert.match(v, /transformIndexHtml/);
  assert.match(v, /http:\/\/localhost:3000/);
});

test('NR1: el bloque «Código propio» va con el mismo sandbox mínimo (sin ventanas ni formularios)', async () => {
  const { SANDBOX } = await import('../src/lib/puentePagina.js');
  assert.equal(SANDBOX, 'allow-scripts');
  const b = leer('src/pages/events/editor/blocks.jsx');
  const preview = b.slice(b.indexOf('function CodigoPreview'), b.indexOf('function CTAPreview'));
  assert.match(preview, /srcDoc=\{html\}/);
  assert.match(preview, /sandbox=\{SANDBOX\}/);
  assert.match(b, /import \{ SANDBOX \} from '\.\.\/\.\.\/\.\.\/lib\/puentePagina\.js';/);
  /* Ningún srcDoc de contenido del usuario con más permisos que ése. */
  for (const f of ['src/pages/events/editor/blocks.jsx', 'src/pages/events/editor/ExportIframeModal.jsx',
    'src/components/public/PaginaHtmlPropia.jsx']) {
    const c = sinComentarios(leer(f));
    assert.doesNotMatch(c, /allow-popups|allow-forms|allow-same-origin|allow-top-navigation/, f);
  }
  /* El código del botón tocado a mano también va aislado. */
  assert.match(leer('src/pages/events/editor/ExportIframeModal.jsx'), /sandbox=\{tocado !== null && tocado !== snippet \? SANDBOX : undefined\}/);
});
