/* Las dos pantallas que editan la marca la llaman igual.
 *
 * ── El hallazgo ──────────────────────────────────────────────────────────
 *
 * Lo encontró un tester el 30 de noviembre de 2026. Hay dos pantallas que
 * escriben los mismos campos de `branding`, y cada una se los llamaba a su
 * manera:
 *
 *     campo      organización        evento
 *     ───────    ────────────────    ──────────────────
 *     primary    Color primario      Color principal
 *     accent     Color accent   ←    Color de acento
 *     bg         Fondo público       Fondo de la página
 *     tagline    Frase / tagline     Tagline (opcional)
 *
 * «Color accent» es lo que salta a la vista por estar a medias en inglés.
 * Pero el de fondo hace más daño: quien configura la organización y luego un
 * evento no tiene cómo saber que «Fondo público» y «Fondo de la página» son
 * el MISMO ajuste, así que lo razonable es creer que son dos y buscar el que
 * falta.
 *
 * ── Qué se prueba, y por qué así ─────────────────────────────────────────
 *
 * No que los textos sean unos concretos —eso es gusto, y cambiarlo no es un
 * fallo— sino que NINGUNA de las dos pantallas los escriba a mano. Mientras
 * el texto viva en los dos archivos, son dos sitios que pueden discrepar, y
 * así fue como llegaron a discrepar.
 *
 * Correr: node --test tests/ */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { ETIQUETAS_DE_MARCA } from '../src/lib/etiquetasDeMarca.js';

/* Las dos que editan la misma marca. Si aparece una tercera, va aquí. */
const PANTALLAS = [
  'src/pages/settings/SettingsPage.jsx',
  'src/pages/events/workspace/WhiteLabelSection.jsx',
];

const CAMPOS = ['primary', 'accent', 'bg', 'tagline'];

/* Los textos exactos que tenía cada pantalla antes. Se nombran uno a uno —y
   no con un patrón— para que la prueba diga qué volvió, y no sólo que algo
   volvió. */
const LOS_VIEJOS = [
  'Color primario', 'Color accent', 'Fondo público', 'Frase / tagline',
  'Color principal', 'Color de acento', 'Fondo de la página', 'Tagline (opcional)',
];

test('las dos pantallas sacan las etiquetas del mismo sitio', () => {
  for (const p of PANTALLAS) {
    const fuente = readFileSync(p, 'utf8');
    assert.match(fuente, /ETIQUETAS_DE_MARCA/,
      `${p} no usa las etiquetas compartidas: puede volver a discrepar con la otra pantalla`);
  }
});

test('ninguna escribe a mano una etiqueta de marca', () => {
  for (const p of PANTALLAS) {
    /* Sin comentarios: el archivo de etiquetas explica el fallo citando los
       textos viejos, y citarlos para contar la historia no es reescribirlos. */
    const codigo = readFileSync(p, 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');
    for (const viejo of LOS_VIEJOS) {
      assert.ok(!codigo.includes(`"${viejo}"`) && !codigo.includes(`'${viejo}'`),
        `${p} escribe «${viejo}» a mano en vez de usar ETIQUETAS_DE_MARCA`);
    }
  }
});

test('están los cuatro campos y ninguno vacío', () => {
  for (const c of CAMPOS) {
    const v = ETIQUETAS_DE_MARCA[c];
    assert.ok(typeof v === 'string' && v.trim(), `falta la etiqueta de \`${c}\``);
  }
});

test('ninguna etiqueta se quedó a medias en inglés', () => {
  /* Lo que el tester vio primero. «tagline» se permite entre paréntesis
     porque es la palabra que usa quien viene de otra herramienta; lo que no
     se permite es que sea el nombre del campo. */
  const ANGLICISMOS = ['accent', 'background', 'color primary', 'primary color'];
  for (const [campo, texto] of Object.entries(ETIQUETAS_DE_MARCA)) {
    const t = texto.toLowerCase();
    for (const a of ANGLICISMOS) {
      assert.ok(!t.includes(a), `la etiqueta de \`${campo}\` («${texto}») está en inglés`);
    }
  }
});

test('ninguna obliga a leer dos veces para saber si es un campo o dos', () => {
  /* «Frase / tagline» era eso: una barra en medio hace dudar de si son dos
     ajustes. Un paréntesis no, porque se lee como aclaración. */
  for (const [campo, texto] of Object.entries(ETIQUETAS_DE_MARCA)) {
    assert.ok(!texto.includes('/'), `la etiqueta de \`${campo}\` («${texto}») lleva una barra`);
  }
});
