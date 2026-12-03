/* El hueco de video de la portada de GESTEK: de dónde sale lo que se enseña.
 *
 * Nada va escrito en el código. La URL del video, la de su portada y la de los
 * subtítulos viven en `public/video-bot.json`, que se edita en el servidor (el
 * Administrador de archivos de cPanel) y se lee en cada visita: cambiar el video
 * no pide compilar ni desplegar. Si ese archivo no existe o está vacío, se usan
 * `VITE_VIDEO_BOT_URL`, `VITE_VIDEO_BOT_POSTER` y `VITE_VIDEO_BOT_SUBTITULOS` del
 * build, y si tampoco hay, la sección enseña una portada limpia.
 *
 * Lo que llega se sanea: sólo https o rutas propias (`enlaceSeguro`), y el video
 * tiene que ser un archivo de video, los subtítulos un `.vtt` y la portada una
 * imagen sin caracteres que rompan un `url("…")`. Un valor que no pasa se
 * ignora, como si no estuviera. */

import { enlaceSeguro } from './enlaceSeguro.js';

const EXT_VIDEO = /\.(mp4|webm|ogv|m4v)$/i;
const EXT_VTT = /\.vtt$/i;

const sinConsulta = (u) => String(u).split(/[?#]/, 1)[0];
const esWebOPropia = (u) => /^https:\/\//i.test(u) || (u.startsWith('/') && !u.startsWith('//'));

function enlaceDe(valor, extension) {
  if (typeof valor !== 'string') return '';
  const s = enlaceSeguro(valor.trim());
  if (!s || !esWebOPropia(s)) return '';
  if (extension && !extension.test(sinConsulta(s))) return '';
  return s;
}

function imagenDe(valor) {
  const s = enlaceDe(valor, null);
  return s && !/["'()\s<>]/.test(s) ? s : '';
}

const texto = (v, max) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

export function configVideoBot(json, env = {}) {
  const j = json && typeof json === 'object' && !Array.isArray(json) ? json : {};
  const pick = (a, b) => (a !== undefined && a !== null && a !== '' ? a : b);
  return {
    url: enlaceDe(pick(j.url, env.url), EXT_VIDEO),
    poster: imagenDe(pick(j.poster, env.poster)),
    subtitulos: enlaceDe(pick(j.subtitulos, env.subtitulos), EXT_VTT),
    titulo: texto(j.titulo, 120),
    texto: texto(j.texto, 240),
  };
}
