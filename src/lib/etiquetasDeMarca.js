/* Cómo se llaman los campos de la marca, en un solo sitio.
 *
 * ── El fallo que esto evita ──────────────────────────────────────────────
 *
 * Hay DOS pantallas que editan la misma marca:
 *
 *   · Ajustes → Identidad de la organización   (`settings/SettingsPage.jsx`)
 *   · Evento → Marca del evento                (`events/workspace/WhiteLabelSection.jsx`)
 *
 * Escriben los mismos cuatro campos de `branding`, y cada una se los llamaba
 * a su manera. Lo encontró un tester el 30 de noviembre de 2026:
 *
 *     campo      organización          evento
 *     ───────    ──────────────────    ────────────────────
 *     primary    Color primario        Color principal
 *     accent     Color accent     ←    Color de acento
 *     bg         Fondo público         Fondo de la página
 *     tagline    Frase / tagline       Tagline (opcional)
 *
 * «Color accent» además está a medias en inglés, que es lo que primero salta
 * a la vista. Pero lo de fondo es peor: quien configura la organización y
 * luego un evento no tiene forma de saber que «Fondo público» y «Fondo de la
 * página» son la MISMA cosa, así que lo natural es creer que son dos ajustes
 * distintos y ponerse a buscar el que falta.
 *
 * ── Por qué un archivo y no corregir los textos ──────────────────────────
 *
 * Porque corregirlos los deja iguales hoy y los vuelve a separar en cuanto
 * alguien toque una de las dos pantallas sin acordarse de la otra — que es
 * exactamente como llegaron a estar así. Mientras el texto viva en dos sitios,
 * son dos sitios que pueden discrepar.
 *
 * Es el mismo remedio que `apiUrl.js` (cinco copias de la URL de la API, con
 * cuatro respuestas distintas) y `fechaLocal.js` (el mismo desfase de día
 * arreglado tres veces por separado).
 *
 * ── Por qué estas palabras ───────────────────────────────────────────────
 *
 * Gana el lado del evento, que ya estaba en español y es el que más se usa.
 * «principal» y no «primario»: primario es calco del inglés y en español
 * suena a enseñanza primaria. El tagline pierde la barra —«Frase / tagline»
 * obliga a leer dos veces para entender que es un campo, no dos— y conserva
 * la palabra entre paréntesis, porque es la que usa quien viene de otra
 * herramienta.
 */

export const ETIQUETAS_DE_MARCA = {
  primary: 'Color principal',
  accent : 'Color de acento',
  bg     : 'Fondo de la página',
  tagline: 'Frase de marca (tagline)',
};
