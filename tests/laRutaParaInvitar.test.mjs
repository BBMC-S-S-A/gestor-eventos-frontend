/* Dónde se dice que se invita a alguien al equipo.
 *
 * ── El hallazgo ──────────────────────────────────────────────────────────
 *
 * Lo encontró un tester el 30 de noviembre de 2026, en Ajustes →
 * Organización. El texto decía:
 *
 *     «Se invita desde cada evento, en Organización → Equipo y roles»
 *
 * Que se contradice en la misma frase: primero manda al evento y después al
 * menú de Organización, que son dos sitios distintos. Y en ese menú no hay
 * «Equipo y roles» — sólo Organización, Espacio de Trabajo, Conexiones y
 * Preferencias.
 *
 * «Equipo y roles» es una pestaña DENTRO de un evento. Así que a quien
 * todavía no ha creado ninguno —que es justo quien lee ese texto, porque sale
 * cuando no hay nadie invitado— se le manda a buscar una opción que no puede
 * existir todavía. Se pone a rebuscar en Ajustes y no está.
 *
 * Lo charro es que el mismo archivo, veinte líneas más arriba, ya lo decía
 * bien: «el evento → Equipo y roles». Dos textos sobre lo mismo, uno bueno y
 * uno malo, en el mismo archivo.
 *
 * ── Qué se prueba ────────────────────────────────────────────────────────
 *
 * Que ningún texto de la pantalla mande a «Organización → Equipo y roles»,
 * que es una ruta que no existe. No se prueba la redacción: eso es gusto.
 *
 * Correr: node --test tests/ */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const PANTALLA = 'src/pages/ajustes/AjustesPage.jsx';

const sinComentarios = (s) =>
  s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

test('no se manda a nadie a «Organización → Equipo y roles», que no existe', () => {
  const codigo = sinComentarios(readFileSync(PANTALLA, 'utf8'));
  /* Las flechas se escriben de varias formas y el texto puede partirse en
     varias líneas por el JSX, así que se busca la pareja de palabras con
     cualquier cosa corta en medio. */
  assert.ok(!/Organizaci[óo]n[\s\S]{0,40}Equipo y roles/i.test(codigo),
    'vuelve a decir que «Equipo y roles» está bajo Organización; es una pestaña del evento');
});

/* El párrafo que sale cuando no hay nadie invitado, y sólo ése.
 *
 * Mirar el archivo entero no vale: «de cada evento» aparece en otros tres
 * sitios legítimos de esta misma pantalla, así que una comprobación global
 * pasa aunque este párrafo pierda la explicación. Lo cazó una mutación que
 * borraba justo esa frase y ninguna prueba se quejaba. */
function elParrafoDelVacio() {
  const codigo = sinComentarios(readFileSync(PANTALLA, 'utf8'));
  const i = codigo.indexOf('Todavía no has invitado a nadie');
  assert.ok(i > 0, 'se fue el texto de cuando no hay nadie invitado');
  return codigo.slice(i, codigo.indexOf('</p>', i));
}

test('quien no tiene a nadie invitado sabe que es cosa de cada evento', () => {
  /* Sin esto, el arreglo podría ser borrar la ruta mala y dejar a la persona
     sin saber adónde ir — que es peor que una ruta equivocada, porque al
     menos esa se puede descartar probando. */
  const parrafo = elParrafoDelVacio();
  assert.match(parrafo, /Equipo y roles/,
    'ya no se nombra la pestaña donde de verdad se invita');
  assert.match(parrafo, /de cada evento/i,
    'no se dice que los equipos son de cada evento, que es el porqué de todo esto');
});

test('y se le deja un camino, no sólo el nombre de la pestaña', () => {
  /* La pestaña está dentro de un evento: sin ningún evento creado, nombrarla
     no alcanza. El enlace a la lista de eventos es lo que convierte la
     explicación en algo que se puede hacer. */
  assert.match(elParrafoDelVacio(), /to="\/eventos"/,
    'no hay enlace a los eventos: se nombra la pestaña pero no se lleva hasta ella');
});
