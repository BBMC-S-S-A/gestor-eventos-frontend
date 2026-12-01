/* Colorear la banda de cada tipo de boleta, antes de que llegue nadie.
 *
 * ── Los dos fallos ───────────────────────────────────────────────────────
 *
 * Encontrados el 1 de diciembre de 2026, preparando las escarapelas de una
 * feria con CUATRO tipos de boleta y UNA sola persona registrada.
 *
 *   1. La sección «Color por tipo de asistente» salía de `filas`, que está
 *      filtrado por la caja de búsqueda. Escribir un nombre para encontrar a
 *      alguien hacía desaparecer la sección entera, y quien la estaba usando
 *      no tenía por qué atar una cosa con la otra: buscó a una persona y se
 *      le fue un ajuste del diseño.
 *
 *   2. Sólo listaba los tipos de la gente YA REGISTRADA. Con cuatro tipos y
 *      una persona, tres quedaban sin poder configurarse — y son justo los
 *      que hay que dejar listos ANTES de que llegue nadie, porque las
 *      escarapelas se imprimen antes del evento.
 *
 * El segundo dejaba al organizador sin salida dentro del producto: para
 * colorear un tipo había que conseguir primero que alguien lo comprara.
 *
 * ── Qué se prueba ────────────────────────────────────────────────────────
 *
 * Que la lista de tipos NO dependa del filtro y que incluya los del evento.
 * Son los dos fallos, uno por prueba, y se comprueban sobre el archivo porque
 * esta pantalla no se puede montar sin un navegador.
 *
 * Correr: node --test tests/ */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const PANTALLA = 'src/pages/events/workspace/asistentes/CredencialesSection.jsx';
const FUENTE = readFileSync(PANTALLA, 'utf8');
const limpio = FUENTE.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

/* El cuerpo del `useMemo`, SIN la lista de dependencias.
 *
 * Incluirla hacía que las pruebas pasaran en falso: `[tiposEvento, clientes]`
 * nombra las dos cosas, así que una comprobación que sólo busque esos nombres
 * pasa aunque el cálculo deje de usarlos. Lo cazaron dos mutaciones que
 * quitaban cada uno del `Set` y las seis pruebas seguían en verde. */
function elCalculo() {
  const i = limpio.indexOf('const tiposPresentes');
  assert.ok(i > 0, 'ya no existe la lista de tipos');
  const fin = limpio.indexOf('}, [', i);
  assert.ok(fin > i, 'no se encuentra el final del cálculo');
  return limpio.slice(i, fin);
}

/* Sólo lo que se devuelve: la expresión que de verdad arma la lista. */
function loQueDevuelve() {
  const c = elCalculo();
  const i = c.lastIndexOf('return ');
  assert.ok(i > 0, 'el cálculo ya no devuelve nada');
  return c.slice(i);
}

test('la lista de tipos NO depende de la caja de búsqueda', () => {
  /* `filas` es la lista filtrada. Si la sección de colores sale de ahí,
     buscar a una persona hace desaparecer un ajuste del diseño. */
  const calculo = elCalculo();
  assert.ok(!/\bfilas\b/.test(calculo),
    'los tipos vuelven a salir de `filas`, que está filtrado por el buscador');
});

test('incluye los tipos del evento, no sólo los que ya tienen gente', () => {
  /* Sin esto, para colorear un tipo hay que conseguir primero que alguien lo
     compre — y las escarapelas se imprimen ANTES del evento. */
  assert.match(loQueDevuelve(), /tiposEvento/,
    'no se usan los tipos del evento: los que no tienen gente quedan sin configurar');
});

test('también incluye los tipos que aparecen entre los asistentes', () => {
  /* Una boleta borrada o renombrada deja gente con un tipo que ya no está en
     la lista del evento. Esa banda también tiene que poder colorearse, o
     saldría del color por defecto sin que nadie pueda cambiarlo. */
  const c = elCalculo();
  const m = c.match(/const (\w+)\s*=\s*clientes\.map/);
  assert.ok(m, 'ya no se leen los tipos de los asistentes');
  assert.match(loQueDevuelve(), new RegExp(m[1]),
    'se calculan los tipos de los asistentes pero no se usan en la lista');
});

test('los tipos del evento se piden al servidor', () => {
  assert.match(limpio, /ticketsApi\.list\(/,
    'no se leen los tipos de boleta del evento');
});

test('si esa lectura falla, la pantalla sigue sirviendo', () => {
  /* A esta pantalla se entra a IMPRIMIR. Que una lectura secundaria la tumbe
     sería cambiar un problema pequeño —no poder colorear un tipo— por uno
     grande: no poder sacar las escarapelas el día del evento. */
  const i = limpio.indexOf('ticketsApi.list(');
  const bloque = limpio.slice(i, i + 320);
  assert.match(bloque, /\.catch\(/,
    'la lectura de los tipos no tiene red: si falla, se cae la pantalla de imprimir');
});

test('no se repiten los tipos que están en los dos sitios', () => {
  /* Un tipo que existe en el evento Y tiene gente aparecería dos veces, con
     dos selectores de color para la misma banda. El segundo pisaría al
     primero y quien lo use no sabría cuál manda. */
  assert.match(loQueDevuelve(), /new Set\(/,
    'no se quitan los repetidos al juntar los dos orígenes');
});
