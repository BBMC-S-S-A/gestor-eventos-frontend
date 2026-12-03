/* El hueco de video de la portada (src/lib/videoBot.js, landing/VideoBot.jsx). */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { configVideoBot } from '../src/lib/videoBot.js';

test('sin nada configurado no hay video: portada limpia', () => {
  for (const j of [null, undefined, {}, [], 'x', { url: '' }]) {
    const c = configVideoBot(j, {});
    assert.equal(c.url, '');
    assert.equal(c.poster, '');
    assert.equal(c.subtitulos, '');
  }
});

test('lee url, portada y subtítulos del JSON; el JSON manda sobre el build', () => {
  const c = configVideoBot(
    { url: 'https://cdn.gestek.co/bot.mp4?v=2', poster: '/video/bot.jpg', subtitulos: '/video/bot.vtt', titulo: ' Hola ', texto: 'Un bot' },
    { url: 'https://otro.co/viejo.mp4' },
  );
  assert.equal(c.url, 'https://cdn.gestek.co/bot.mp4?v=2');
  assert.equal(c.poster, '/video/bot.jpg');
  assert.equal(c.subtitulos, '/video/bot.vtt');
  assert.equal(c.titulo, 'Hola');
  assert.equal(configVideoBot({}, { url: 'https://otro.co/viejo.mp4' }).url, 'https://otro.co/viejo.mp4');
});

test('sólo https o rutas propias, y cada cosa con su tipo de archivo', () => {
  for (const malo of ['http://x.co/a.mp4', 'javascript:alert(1)', '//otro.co/a.mp4', 'data:video/mp4;base64,AA', 'https://x.co/pagina.html', 'https://x.co/a.mp4.exe', 'mailto:a@b.co']) {
    assert.equal(configVideoBot({ url: malo }).url, '', malo);
  }
  assert.equal(configVideoBot({ subtitulos: 'https://x.co/a.srt' }).subtitulos, '');
  for (const malo of ['javascript:1', 'https://x.co/a"b.jpg', 'https://x.co/a(1).jpg', 'https://x.co/a b.jpg', 'http://x.co/a.jpg']) {
    assert.equal(configVideoBot({ poster: malo }).poster, '', malo);
  }
});

test('el componente es perezoso, sin autoplay silencioso, con subtítulos y respeta movimiento reducido', () => {
  const src = readFileSync('src/pages/public/landing/VideoBot.jsx', 'utf8');
  assert.match(src, /IntersectionObserver/, 'no espera a estar cerca de la pantalla');
  assert.match(src, /fetch\('\/video-bot\.json'/, 'la configuración no sale del archivo');
  assert.match(src, /jugando/, 'el video se crea sin que nadie lo pida');
  assert.match(src, /<track kind="subtitles"/, 'faltan los subtítulos');
  assert.match(src, /motion-reduce:/, 'no respeta prefers-reduced-motion');
  assert.doesNotMatch(src, /\bmuted\b|loop\b/, 'reproducción silenciosa o en bucle');
  assert.match(src, /loading="lazy"/, 'la portada no es diferida');
});

test('el hueco va justo después de «Ya tienes el lugar…» en la portada', () => {
  const src = readFileSync('src/pages/public/LandingHomePage.jsx', 'utf8');
  assert.match(src, /<Problema \/>\s*<VideoBot \/>/);
});
