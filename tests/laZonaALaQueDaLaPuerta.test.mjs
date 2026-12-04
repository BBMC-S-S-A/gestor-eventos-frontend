/* El desplegable «A qué zona da» no ofrece las puertas.
 *
 * ── El hallazgo ──────────────────────────────────────────────────────────
 *
 * Encontrado el 4 de diciembre de 2026, el día de un evento, siguiendo la
 * cadena que reportó el organizador: «se crea un ingreso y no se guarda, y al
 * no guardarse no puede ser asignado a ninguna zona».
 *
 * La causa de fondo era del servidor y está arreglada aparte. Pero al mirar
 * esta pantalla apareció lo otro: desde la 0096 cada puerta se espeja en la
 * tabla de zonas con SU MISMO ID —para que quepa en el plano del recinto— y el
 * evento viaja con esa tabla dentro (`conZonas`). Así que la lista de zonas
 * que lee esta pantalla trae las puertas, y el desplegable las ofrecía como
 * destino:
 *
 *     Entrada principal  →  A qué zona da:  [ Entrada principal ▾ ]
 *
 * Quien abría la lista buscando la tarima encontraba sus propias puertas. Y
 * una puerta que da a una puerta no significa nada: `zona_destino` viaja en
 * las reglas hasta el control de ingreso.
 *
 * ── Qué se prueba ────────────────────────────────────────────────────────
 *
 * Que la lista se cruce contra `page_json.accesos`, que es el dueño de las
 * puertas, y que siga saliendo de las zonas del evento. Se comprueba sobre el
 * archivo porque esta pantalla no se puede montar sin un navegador.
 *
 * Correr: node --test tests/ */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const PANTALLA = 'src/pages/events/workspace/asistentes/AccesosSection.jsx';
const FUENTE = readFileSync(PANTALLA, 'utf8');
const limpio = FUENTE.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '');

/* El cuerpo del `useMemo`, SIN la lista de dependencias: incluirla haría pasar
   en falso cualquier comprobación que sólo busque el nombre `evento`. */
function elCalculo() {
  const i = limpio.indexOf('const zonasEvento');
  assert.ok(i > 0, 'ya no existe la lista de zonas de esta pantalla');
  const fin = limpio.indexOf('}, [', i);
  assert.ok(fin > i, 'no se encuentra el final del cálculo');
  return limpio.slice(i, fin);
}

test('las puertas no se ofrecen como zona de destino', () => {
  /* Sin el cruce, el desplegable ofrece «Entrada principal da a Entrada
     principal», y quien busca la tarima no la encuentra entre sus puertas. */
  const c = elCalculo();
  assert.match(c, /page_json\?\.accesos/,
    'la lista de zonas ya no sabe cuáles de ellas son puertas');
  assert.match(c, /\.filter\(/,
    'se leen las puertas pero no se quitan de la lista');
});

test('el cruce es por id, que es lo que comparten el acceso y su espejo', () => {
  /* El espejo de la 0096 conserva el `acc_…` del acceso a propósito, para que
     los marcadores del plano sigan apuntando a algo que existe. Cruzar por
     nombre dejaría pasar dos puertas que se llamaran igual y tiraría una zona
     que se llamara como una puerta. */
  const c = elCalculo();
  const m = c.match(/const (\w+)\s*=\s*new Set\(\(evento\.page_json\?\.accesos \|\| \[\]\)\.map\(a => a\?\.id\)/);
  assert.ok(m, 'las puertas ya no se recogen por su id');
  assert.match(c, new RegExp(`${m[1]}\\.has\\(z\\.id\\)`),
    'el filtro no cruza el id de la zona contra el de las puertas');
});

test('sigue saliendo de las zonas del evento, no de otra lista', () => {
  /* `zonasDelEvento` es el filtro compartido —con id y con nombre de verdad—,
     y está en `lib/zonas.js` justamente porque una de sus tres copias no lo
     tenía y ofrecía zonas en blanco. */
  assert.match(elCalculo(), /zonasDelEvento\(evento\)/,
    'la pantalla volvió a leer page_json.zonas crudo');
});

test('una puerta sin id no borra media lista', () => {
  /* `accesos` puede traer una fila a medio crear —se añade con el botón y
     todavía no se ha guardado—. Sin el `filter(Boolean)`, su `undefined`
     entraría en el Set y cualquier zona sin id se iría con él. */
  assert.match(elCalculo(), /\.filter\(Boolean\)/,
    'las puertas a medio crear entran en el cruce');
});

test('el desplegable sigue existiendo y es opcional', () => {
  /* La mayoría de las puertas dan al recinto entero. Si el filtro dejara la
     lista vacía la sección se esconde, que es lo correcto, pero la opción «Al
     recinto en general» no puede desaparecer cuando sí hay zonas. */
  assert.match(limpio, /zonasEvento\.length > 0 &&/,
    'la sección de zona ya no se esconde cuando no hay zonas');
  assert.match(FUENTE, /Al recinto en general/,
    'se perdió la opción de no apuntar a ninguna zona');
});
