/* El tema de la página pública, del lado de quien la pinta (src/lib/temaPagina.js).
   Lo que se prueba es la SEGUNDA barrera: aunque el servidor dejara pasar algo
   (un tema guardado por una versión vieja, un agente), la página no lo pinta. */

import test from 'node:test';
import assert from 'node:assert/strict';
import {
  resolverTema, temaDe, TEMA_DEFECTO, estiloFondo, estiloBarra, animacionDe, claseBotonBoleta, colorSeguro, imagenSegura, FORMA_BOTON,
} from '../src/lib/temaPagina.js';

test('sin tema, el resultado ES el defecto (el aspecto de siempre)', () => {
  assert.deepEqual(resolverTema(undefined, undefined), TEMA_DEFECTO);
  assert.deepEqual(resolverTema({}, {}), TEMA_DEFECTO);
  assert.deepEqual(resolverTema('x', 5), TEMA_DEFECTO);
  assert.equal(TEMA_DEFECTO.navbar.explorar.texto, 'Explorar eventos');
  assert.equal(TEMA_DEFECTO.aviso_entrada.texto_enlace, 'Ver mi entrada');
  assert.equal(TEMA_DEFECTO.boletas.boton.texto, 'Comprar');
  assert.equal(TEMA_DEFECTO.pie.texto_volver, 'Volver a explorar');
});

test('lo guardado pisa al defecto y lo demás se queda', () => {
  const t = resolverTema({ navbar: { panel: { visible: false }, estilo: 'transparente' }, logo: { tamano_barra: 48 } });
  assert.equal(t.navbar.panel.visible, false);
  assert.equal(t.navbar.panel.texto, 'Mi panel');
  assert.equal(t.navbar.estilo, 'transparente');
  assert.equal(t.logo.tamano_barra, 48);
  assert.equal(t.logo.forma_barra, 'circulo');
});

test('un valor que no encaja con su regla cae al defecto, sin romper el resto', () => {
  const t = resolverTema({
    navbar: { estilo: 'neon', fija: 'si', colores: { texto: 'red; background:url(//x)', borde: '#fff' } },
    logo: { tamano_barra: 5000 },
    animaciones: { duracion: -1, entrada: 'subir' },
    clave_inventada: { a: 1 },
  });
  assert.equal(t.navbar.estilo, 'difuminada');
  assert.equal(t.navbar.fija, true);
  assert.equal(t.navbar.colores.texto, null);
  assert.equal(t.navbar.colores.borde, '#fff');
  assert.equal(t.logo.tamano_barra, 32);
  assert.equal(t.animaciones.duracion, 0.4);
  assert.equal(t.animaciones.entrada, 'subir');
  assert.equal(t.clave_inventada, undefined);
});

test('los enlaces propios pasan por enlaceSeguro', () => {
  const t = resolverTema({ navbar: { enlaces: [
    { texto: 'Bien', url: 'https://x.co/a' },
    { texto: 'Mal', url: 'javascript:alert(1)' },
    { texto: 'Mal2', url: ' java\tscript:x' },
    { texto: 'Mal3', url: '//otro.co' },
    { texto: '', url: '#a' },
    { texto: 'Ancla', url: '#agenda' },
  ] } });
  assert.deepEqual(t.navbar.enlaces.map(e => e.texto), ['Bien', 'Ancla']);
});

test('colores e imágenes: nada de CSS libre', () => {
  for (const ok of ['#fff', '#FFAA0080', 'rgb(1, 2, 3)', 'hsl(10 20% 30%)', 'transparent', 'var(--brand-primary)']) assert.ok(colorSeguro(ok), ok);
  for (const mal of ['red', 'url(x)', 'red;x', 'expression(1)', 'var(--otra)', 12, null]) assert.equal(colorSeguro(mal), null, String(mal));
  assert.equal(imagenSegura('https://cdn.x.co/a.png'), 'https://cdn.x.co/a.png');
  assert.equal(imagenSegura('/img/a.jpg'), '/img/a.jpg');
  for (const mal of ['javascript:1', 'https://x.co/a"b', "https://x.co/a'b", 'https://x.co/a(1)', 'https://x.co/a b', 'data:image/png;base64,AA', 'mailto:a@b.co', '#x']) {
    assert.equal(imagenSegura(mal), null, mal);
  }
  const t = resolverTema({ logo: { imagen_url: 'https://x.co/a"onerror=1' }, fondo: { tipo: 'imagen', imagen: { url: 'javascript:1' } } });
  assert.equal(t.logo.imagen_url, null);
  assert.equal(t.fondo.imagen.url, null);
});

test('el navbar de antes del tema sigue mandando donde el tema no dice nada', () => {
  const legado = { mostrar_explorar: false, mostrar_compartir: false, alineacion: 'right', enlaces: [{ label: 'Blog', url: 'https://b.co' }], secciones: { torneo: 'no', mapa: 'si' } };
  const t = resolverTema(undefined, legado);
  assert.equal(t.navbar.explorar.visible, false);
  assert.equal(t.navbar.compartir.visible, false);
  assert.equal(t.navbar.distribucion, 'fin');
  assert.equal(t.navbar.secciones.torneo.modo, 'no');
  assert.equal(t.navbar.secciones.mapa.modo, 'si');
  assert.equal(t.navbar.enlaces[0].texto, 'Blog');
  // El tema gana.
  const t2 = resolverTema({ navbar: { explorar: { visible: true } } }, legado);
  assert.equal(t2.navbar.explorar.visible, true);
  assert.equal(t2.navbar.compartir.visible, false);
});

test('temaDe lee page_json.tema y el navbar legado del evento', () => {
  const ev = { page_json: { tema: { navbar: { fija: false } }, navbar: { mostrar_compartir: false } } };
  const t = temaDe(ev);
  assert.equal(t.navbar.fija, false);
  assert.equal(t.navbar.compartir.visible, false);
  // La vista previa pasa su propio tema y manda sobre el publicado.
  assert.equal(temaDe(ev, { navbar: { fija: true } }).navbar.fija, true);
});

test('estiloFondo: la marca no toca nada; color, degradado, imagen y patrón sí', () => {
  assert.equal(estiloFondo(resolverTema({}).fondo), undefined);
  assert.equal(estiloFondo(resolverTema({ fondo: { tipo: 'color', color: '#112233' } }).fondo).backgroundColor, '#112233');
  const g = estiloFondo(resolverTema({ fondo: { tipo: 'degradado', degradado: { angulo: 90, colores: ['#000', '#fff'] } } }).fondo);
  assert.match(g.backgroundImage, /linear-gradient\(90deg, #000, #fff\)/);
  const i = estiloFondo(resolverTema({ fondo: { tipo: 'imagen', imagen: { url: 'https://x.co/f.jpg', oscurecer: 0.5, fija: true } } }).fondo);
  assert.match(i.backgroundImage, /rgba\(0,0,0,0\.5\).*url\("https:\/\/x\.co\/f\.jpg"\)/);
  assert.match(i.backgroundAttachment, /fixed/);
  const p = estiloFondo(resolverTema({ fondo: { tipo: 'color', color: '#000000', patron: { tipo: 'rejilla', opacidad: 0.1 } } }).fondo);
  assert.equal((p.backgroundImage.match(/linear-gradient/g) || []).length, 2);
  // Imagen sin URL válida: no hay fondo de imagen.
  assert.equal(estiloFondo(resolverTema({ fondo: { tipo: 'imagen', imagen: { url: 'javascript:1' } } }).fondo), undefined);
});

test('animacionDe: defecto, apagada, escalonada, al scroll y movimiento reducido', () => {
  const d = animacionDe(resolverTema({}), 3);
  assert.match(d.clase, /animate-\[fadeUp_0\.4s_ease_both\]/);
  assert.equal(d.estilo.animationDelay, undefined);
  assert.equal(animacionDe(resolverTema({ animaciones: { activas: false } }), 0).clase, '');
  assert.equal(animacionDe(resolverTema({ animaciones: { entrada: 'ninguna' } }), 0).clase, '');
  const e = animacionDe(resolverTema({ animaciones: { entrada: 'zoom', duracion: 1.2, escalonado: 0.1, al_scroll: true } }), 4);
  assert.match(e.clase, /gk-anim-zoom/);
  assert.match(e.clase, /gk-revelar/);
  assert.equal(e.estilo.animationDuration, '1.2s');
  assert.equal(e.estilo.animationDelay, '0.4s');
  assert.equal(e.revelar, true);
  assert.match(e.clase, /gk-respeta-movimiento/);
  assert.doesNotMatch(animacionDe(resolverTema({ animaciones: { respetar_movimiento_reducido: false } }), 0).clase, /gk-respeta-movimiento/);
});

test('estiloBarra y botón de boletas siguen el tema', () => {
  assert.match(estiloBarra(resolverTema({}).navbar).clase, /gradient/);
  assert.equal(estiloBarra(resolverTema({ navbar: { estilo: 'solida' } }).navbar).clase, 'bg-bg');
  assert.equal(estiloBarra(resolverTema({ navbar: { estilo: 'transparente' } }).navbar).estilo.borderBottom, 'none');
  assert.match(claseBotonBoleta(resolverTema({ boletas: { boton: { estilo: 'contorno', forma: 'cuadrado' } } }).boletas.boton, null), /border-2.*|rounded-md/);
  assert.ok(claseBotonBoleta(TEMA_DEFECTO.boletas.boton, null).includes(FORMA_BOTON.pildora));
});
