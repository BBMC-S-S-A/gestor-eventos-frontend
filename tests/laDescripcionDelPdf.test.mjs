/* Qué párrafo del PDF se propone como descripción del evento.
 *
 * ── El hallazgo ──────────────────────────────────────────────────────────
 *
 * Lo encontró un tester el 30 de noviembre de 2026, importando un PDF de una
 * feria de emprendimiento. La descripción que proponía la plataforma era:
 *
 *     «No se realizan devoluciones de dinero bajo ninguna circunstancia…»
 *
 * Que es el párrafo de POLÍTICAS, no el de Descripción.
 *
 * La causa era la heurística: «el párrafo más largo». Y el de condiciones
 * gana casi siempre, porque las condiciones de un evento se escriben largas
 * por obligación legal mientras que la descripción se escribe corta por
 * oficio. No fue mala suerte con ese PDF: era lo que iba a pasar con la
 * mayoría de ellos.
 *
 * Lo que lo hace peor que dejar el campo vacío es que el texto propuesto se
 * LEE bien —es español correcto, sacado del mismo documento— así que quien
 * revisa deprisa lo da por bueno, y la ficha pública del evento acaba
 * empezando por la letra pequeña.
 *
 * El tester vio además que el texto aplicado terminaba en «…apto para mayores
 * de», sin el «16 años». Eso era el recorte: cortaba en el último espacio
 * antes del tope y dejaba la frase a medias, dando a entender algo distinto
 * de lo que el documento dice.
 *
 * Correr: node --test tests/ */
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { parsearEvento } from '../src/lib/pdfEvento.js';

/* El documento del tester, reconstruido con su misma forma: una sección de
   descripción corta y una de políticas más larga. */
const PDF_DE_LA_FERIA = `Feria de Emprendimiento Tolima 2027
Evento: Feria de Emprendimiento Tolima 2027
Categoría: Negocios

Descripción
La Feria de Emprendimiento Tolima 2027 reúne durante dos días a emprendedores, inversionistas y entidades de apoyo del departamento para mostrar proyectos y conectar con mentores. Es un evento familiar apto para mayores de 16 años.

Fecha: 15 de mayo de 2027
Lugar: Centro de Convenciones Alfonso López
Aforo: 500 personas

Políticas
No se realizan devoluciones de dinero bajo ninguna circunstancia una vez efectuada la compra de la boleta. El organizador se reserva el derecho de admisión y podrá modificar la programación sin previo aviso. La boleta es personal e intransferible y debe presentarse en formato digital o impreso junto con el documento de identidad del titular. El ingreso de menores de edad requiere acompañamiento de un adulto responsable durante toda la jornada.`;

test('la descripción sale de la sección Descripción, no de Políticas', () => {
  const { campos } = parsearEvento(PDF_DE_LA_FERIA);
  assert.match(campos.descripcion, /^La Feria de Emprendimiento Tolima 2027 reúne/,
    `propuso: «${campos.descripcion?.slice(0, 70)}…»`);
  assert.ok(!/devoluciones/i.test(campos.descripcion),
    'volvió a proponer la letra pequeña como descripción del evento');
});

test('aunque el párrafo de políticas sea mucho más largo', () => {
  /* Es la condición que hacía fallar al anterior, así que se prueba sola: sin
     esto, una prueba podría pasar sólo porque el PDF de ejemplo tiene las
     políticas cortas. */
  const { campos } = parsearEvento(PDF_DE_LA_FERIA);
  const politicas = PDF_DE_LA_FERIA.split('Políticas\n')[1].trim();
  const descripcion = PDF_DE_LA_FERIA.split('Descripción\n')[1].split('\n')[0].trim();
  assert.ok(politicas.length > descripcion.length,
    'el ejemplo ya no reproduce el fallo: las políticas tienen que ser más largas');
  assert.match(campos.descripcion, /^La Feria/);
});

test('el encabezado manda aunque otro párrafo sea más largo', () => {
  /* Sin esto, la regla del encabezado no se prueba de verdad: en un PDF
     normal la descripción ya es el párrafo limpio más largo, así que el
     respaldo acierta solo y borrar la regla no rompe nada. Lo cazó una
     mutación que ignoraba el encabezado y las siete pruebas pasaban igual.

     Aquí «Cómo llegar» es más largo y NO es letra pequeña: sólo gana la
     descripción si se está leyendo el encabezado. */
  const conSeccionLarga = `Cumbre Logística 2027

Descripción
Dos días de conferencias sobre cadena de suministro en el eje cafetero.

Cómo llegar
El recinto queda a cuarenta minutos del aeropuerto por la vía principal y cuenta con parqueadero propio para más de trescientos vehículos, además de una zona de descargue habilitada para los expositores que lleguen con mercancía el día anterior al montaje.`;
  const { campos } = parsearEvento(conSeccionLarga);
  assert.match(campos.descripcion, /^Dos días de conferencias/,
    `propuso: «${campos.descripcion?.slice(0, 70)}…»`);
});

test('sin encabezado de descripción, la letra pequeña sigue descartada', () => {
  /* Muchos PDFs no rotulan la descripción. Entonces vuelve a mandar «el más
     largo» — pero entre los que NO están bajo un encabezado de condiciones. */
  const sinRotulo = `Congreso de Innovación 2027

Durante tres días, el Congreso de Innovación reúne a investigadores y empresas para presentar avances en inteligencia artificial aplicada a la industria regional del departamento.

Términos y condiciones
No se realizan devoluciones de dinero bajo ninguna circunstancia una vez efectuada la compra. El organizador se reserva el derecho de admisión y podrá modificar la programación sin previo aviso alguno. La boleta es personal e intransferible y debe presentarse junto al documento de identidad del titular en el acceso.`;
  const { campos } = parsearEvento(sinRotulo);
  assert.match(campos.descripcion, /^Durante tres días/,
    `propuso: «${campos.descripcion?.slice(0, 70)}…»`);
});

test('si TODO es letra pequeña, se propone algo en vez de nada', () => {
  /* Un campo vacío no ayuda más que un texto flojo, y éste va marcado como no
     seguro igual que los demás: quien revisa lo ve y lo cambia. Devolver null
     aquí sería cambiar un acierto dudoso por una pantalla en blanco. */
  const soloLegal = `Evento X

Condiciones
No se realizan devoluciones de dinero bajo ninguna circunstancia una vez efectuada la compra de la boleta correspondiente al evento.`;
  const { campos } = parsearEvento(soloLegal);
  assert.ok(campos.descripcion && campos.descripcion.length > 0,
    'se quedó sin proponer nada, que no es mejor que proponer la letra pequeña');
});

test('el recorte no deja la frase a medias', () => {
  /* Lo que vio el tester: «…apto para mayores de», sin el «16 años». Una
     frase cortada ahí no es un texto incompleto, es un texto que dice otra
     cosa. */
  const frase = 'Un evento con muchas actividades para toda la familia. ';
  const largo = `Gran Feria

Descripción
${frase.repeat(30)}`;
  const { campos } = parsearEvento(largo);
  assert.ok(campos.descripcion.length <= 601, 'no recortó');
  /* Tiene que terminar en PUNTO, no en puntos suspensivos: cortar por el
     último espacio también acaba «bien» a la vista —le pega un «…»— y deja la
     frase a medias igual que antes. Era el hueco que dejaba pasar la mutación
     que quitaba el corte por frase. */
  assert.ok(campos.descripcion.trim().endsWith('.'),
    `termina en «${campos.descripcion.slice(-40)}», a mitad de frase`);
  assert.ok(!campos.descripcion.includes('…'),
    'recortó por el espacio, no por el final de una frase');
});

test('lo que cabe entero no se toca', () => {
  const { campos } = parsearEvento(PDF_DE_LA_FERIA);
  assert.ok(!campos.descripcion.endsWith('…'),
    'le puso puntos suspensivos a un texto que cabía entero');
  assert.match(campos.descripcion, /16 años\.$/,
    'recortó una descripción que cabía');
});

test('la descripción sigue marcada como no segura', () => {
  /* Es una suposición de una heurística, no algo que el documento afirme. Si
     saliera como dato seguro, el organizador dejaría de revisarla — y es el
     texto que leen todos los asistentes. */
  const { detectados } = parsearEvento(PDF_DE_LA_FERIA);
  const d = detectados.find(x => x.campo === 'Descripción');
  assert.ok(d, 'ya no se informa de la descripción');
  assert.equal(d.seguro, false, 'la descripción se está presentando como dato seguro');
});
