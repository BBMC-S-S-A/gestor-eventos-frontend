/* Lo que pone o quita algo del aire en la página del evento pide UN permiso,
 * `publicar_evento` («Publicar / cancelar»), igual que en el servidor
 * (`PERMS_EN_EL_AIRE` en `routes/eventos.js`):
 *   · publicar directo el borrador de la página hecha con IA,
 *   · confirmar la publicación que pidió un agente,
 *   · quitar una página publicada (PATCH de `paginas`),
 *   · recuperar una página eliminada.
 * Rechazar la petición del agente, guardar o descartar el borrador siguen con
 * `editar_pagina_publica`. Quién lo tiene lo decide `puedeVer` en
 * `EventWorkspace.jsx`; aquí sólo están las reglas y las palabras, para no
 * enseñar un botón que acaba en un 403. */

/* Una página hecha en HTML que ya salió al público (tiene versión publicada,
   o HTML heredado de antes de los borradores). Quitarla la saca del sitio. */
export const paginaHtmlPublicada = (p) => p?.modo === 'html' && (Number(p.version) > 0 || Boolean(p.html));

export const PERMISO_PUBLICAR = 'publicar_evento';
export const SIN_PERMISO_PUBLICAR = 'Necesitas el permiso «Publicar / cancelar» del evento. Pídeselo a quien lo organiza.';
export const AVISO_SIN_PERMISO_PUBLICAR = 'Necesitas el permiso «Publicar / cancelar» para quitar una página publicada.';
