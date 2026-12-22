import client from './client.js';
import { auth } from '../lib/sesion.js';

/* La página pública del evento la piden varias piezas a la vez al abrir
   —la barra, la página, el mapa…— y cada una lanzaba su propia petición por
   lo mismo. Se comparte la que está en vuelo y su respuesta durante 15 s; un
   fallo no se guarda, así el siguiente intento vuelve a preguntar. */
const EN_COMUN_MS = 15 * 1000;
const enComun = new Map(); // clave → { promesa, hasta }
function compartida(clave, pedir) {
  const r = enComun.get(clave);
  if (r && r.hasta > Date.now()) return r.promesa;
  const promesa = pedir().catch((e) => { enComun.delete(clave); throw e; });
  enComun.set(clave, { promesa, hasta: Date.now() + EN_COMUN_MS });
  return promesa;
}

export const eventosApi = {
  /* Privadas (requieren login) */
  list      : (params = {}) => client.get('/eventos',           { params }).then(r => r.data),
  get       : (id)          => client.get(`/eventos/${id}`).then(r => r.data),
  create    : (body)        => client.post('/eventos', body).then(r => r.data),
  update    : (id, body)    => client.patch(`/eventos/${id}`, body).then(r => r.data),
  delete    : (id)          => client.delete(`/eventos/${id}`).then(r => r.data),
  cambiarEstado: (id, estado) => client.post(`/eventos/${id}/estado`, { estado }).then(r => r.data),
  publicar  : (id) => client.post(`/eventos/${id}/estado`, { estado: 'publicado' }).then(r => r.data),
  cancelar  : (id) => client.post(`/eventos/${id}/estado`, { estado: 'cancelado' }).then(r => r.data),
  archivar  : (id) => client.post(`/eventos/${id}/estado`, { estado: 'archivado' }).then(r => r.data),
  duplicar  : (id, titulo) => client.post(`/eventos/${id}/duplicar`, titulo ? { titulo } : {}).then(r => r.data),
  /* Formulario personalizado de compra */
  getFormulario     : (id)        => client.get(`/eventos/${id}/formulario`).then(r => r.data),
  subirPadron  : (id, filas, origen) => client.post(`/eventos/${id}/padron`, { filas, origen }).then(r => r.data),
  padronEstado : (id)          => client.get(`/eventos/${id}/padron/estado`).then(r => r.data),
  borrarPadron : (id)          => client.delete(`/eventos/${id}/padron`).then(r => r.data),
  /* Qué columna del archivo llena cada pregunta. Por id de pregunta, no por
     su enunciado: renombrar una pregunta no debe romper el prellenado. */
  guardarMapeoPadron: (id, mapeo) => client.put(`/eventos/${id}/padron/mapeo`, { mapeo }).then(r => r.data),
  /* El TEMA de la página pública (diseño en JSON): borrador, pendiente, publicar. */
  temaVer           : (id) => client.get(`/eventos/${id}/tema`).then(r => r.data),
  temaValidar       : (id, tema) => client.post(`/eventos/${id}/tema/validar`, { tema }).then(r => r.data),
  temaGuardar       : (id, body) => client.put(`/eventos/${id}/tema/borrador`, body).then(r => r.data),
  temaDescartar     : (id) => client.delete(`/eventos/${id}/tema/borrador`).then(r => r.data),
  temaPublicar      : (id, hash) => client.post(`/eventos/${id}/tema/publicar`, { hash }).then(r => r.data),
  temaConfirmar     : (id, hash) => client.post(`/eventos/${id}/tema/pendiente/confirmar`, { hash }).then(r => r.data),
  temaRechazar      : (id) => client.post(`/eventos/${id}/tema/pendiente/rechazar`).then(r => r.data),
  /* El encargo para que una IA haga la página propia del evento (HTML). */
  promptPagina      : (id) => client.get(`/eventos/${id}/pagina/prompt`).then(r => r.data),
  /* Página hecha por IA (HTML), del lado del editor. El HTML vive aparte de
     `paginas` (tabla `paginas_html`) con un BORRADOR y un PUBLICADO: guardar
     no publica, y publicar exige el `hash` del borrador que se revisó.
     `pid` es el id de la página o `'nueva'`. */
  datosPagina       : (id) => client.get(`/eventos/${id}/pagina/datos`).then(r => r.data),
  paginaHtml        : (id, pid, incluir = 'nada') =>
    client.get(`/eventos/${id}/paginas/${encodeURIComponent(pid)}/html`, { params: { incluir } }).then(r => r.data),
  guardarBorradorHtml: (id, pid, body) =>
    client.put(`/eventos/${id}/paginas/${encodeURIComponent(pid)}/html/borrador`, body).then(r => r.data),
  descartarBorradorHtml: (id, pid) =>
    client.delete(`/eventos/${id}/paginas/${encodeURIComponent(pid)}/html/borrador`).then(r => r.data),
  publicarPaginaHtml: (id, pid, hash, nota) =>
    client.post(`/eventos/${id}/paginas/${encodeURIComponent(pid)}/html/publicar`, { hash, ...(nota ? { nota } : {}) }).then(r => r.data),
  versionesPaginaHtml: (id, pid) =>
    client.get(`/eventos/${id}/paginas/${encodeURIComponent(pid)}/html/versiones`).then(r => r.data),
  restaurarVersionHtml: (id, pid, v) =>
    client.post(`/eventos/${id}/paginas/${encodeURIComponent(pid)}/html/versiones/${v}/restaurar`).then(r => r.data),
  vistaPreviaHtml   : (id, pid) =>
    client.post(`/eventos/${id}/paginas/${encodeURIComponent(pid)}/html/vista-previa`).then(r => r.data),
  validarPaginaHtml : (id, html) => client.post(`/eventos/${id}/pagina/validar`, { html }).then(r => r.data),
  /* Publicar desde un agente (MCP) NO publica: deja una PUBLICACIÓN PENDIENTE
     que el dueño confirma o rechaza aquí, en el panel. Así un hash que el
     propio agente recibió no basta para publicar lo que ninguna persona vio.
     NOTA: nombres elegidos según la especificación mientras el backend
     (feat/pagina-ia-mcp-v2) publica las rutas; si cambian, cambiar sólo esto.
       GET  …/html/pendiente            → { pendiente: null | { hash, caracteres?, nota?, via?, solicitada_en?, url_vista_previa?, expira_en? } }
       POST …/html/pendiente/confirmar  { hash } → ResultadoPublicar (409 si el borrador cambió)
       POST …/html/pendiente/rechazar   → { ok: true } */
  publicacionPendiente: (id, pid) =>
    client.get(`/eventos/${id}/paginas/${encodeURIComponent(pid)}/html/pendiente`).then(r => r.data),
  confirmarPublicacionPendiente: (id, pid, hash) =>
    client.post(`/eventos/${id}/paginas/${encodeURIComponent(pid)}/html/pendiente/confirmar`, { hash }).then(r => r.data),
  rechazarPublicacionPendiente: (id, pid) =>
    client.post(`/eventos/${id}/paginas/${encodeURIComponent(pid)}/html/pendiente/rechazar`).then(r => r.data),
  guardarFormulario : (id, campos) => client.put(`/eventos/${id}/formulario`, { campos }).then(r => r.data),
  /* Casos de éxito: sólo cifras agregadas y anónimas. Guardar es de soporte. */
  guardarCasoExito  : (id, body) => client.put(`/eventos/${id}/caso-exito`, body).then(r => r.data),
  /* Públicas (sin auth) */
  casosPublicos     : (params = {}) => client.get('/eventos/publicos/casos', { params }).then(r => r.data),
  casoPublico       : (slug) => client.get(`/eventos/publicos/casos/${encodeURIComponent(slug)}`).then(r => r.data),
  publicos     : (params = {}) => client.get('/eventos/publicos', { params }).then(r => r.data),
  /* `seccion` es para el embed: el servidor devuelve SÓLO el bloque de esa
     sección en vez de la landing entera. Sin ella, incrustar «Cómo llegar» en
     una web ajena metía en su DOM todos los demás bloques con su configuración.
     Ver `bloqueDeSeccion` en el backend. */
  /* `inv` es el enlace personal de un invitado a una entrada privada: la
     respuesta cambia con él (trae su entrada y su correo), así que no se
     comparte con la de nadie más. Lo mismo `entrada`: el enlace de una
     entrada que no sale en la página (ver `firmaEnlaceEntrada` en el backend). */
  publicoBySlug: async (slug, seccion, inv, entrada) => {
    const { data } = await auth.getSession();
    const params = { ...(seccion ? { seccion } : {}), ...(inv ? { inv } : {}), ...(entrada ? { entrada } : {}) };
    const pedir = () => client.get(`/eventos/publicos/slug/${slug}`, {
      params: Object.keys(params).length ? params : undefined, sesionFijada: data.session ?? null,
    }).then(r => r.data);
    return data.session || inv || entrada ? pedir() : compartida(`${slug}|${seccion ?? ''}`, pedir);
  },
  /* «Tus invitaciones»: todas las entradas privadas de un invitado en los
     eventos de un mismo organizador, con su enlace único. */
  invitaciones : (slug, inv)   => client.get(`/eventos/publicos/slug/${slug}/invitaciones`, { params: { inv } }).then(r => r.data),
  /* Términos y privacidad PROPIOS del evento (migración 0059). El formulario
     de inscripción los enlaza siempre. */
  /* Lo mismo que lleva `GESTEK.evento`: sólo datos públicos, para refrescar
     la página hecha por IA sin volver a cargarla. */
  paginaDatosPublica: (slug, secciones) =>
    client.get(`/eventos/publicos/slug/${encodeURIComponent(slug)}/pagina-datos`, {
      params: secciones ? { secciones } : undefined,
    }).then(r => r.data),
  /* La vista previa firmada de un borrador (30 min, atada a su hash). */
  borradorDatos: (token) =>
    client.get(`/eventos/publicos/pagina-html/borrador/${encodeURIComponent(token)}/datos`).then(r => r.data),
  legalPublico : (slug)        => client.get(`/eventos/publicos/slug/${slug}/legal`).then(r => r.data),
  legal        : (id)          => client.get(`/eventos/${id}/legal`).then(r => r.data),
  guardarLegal : (id, body)    => client.put(`/eventos/${id}/legal`, body).then(r => r.data),
  reservar     : (slug, body)  => client.post(`/eventos/publicos/slug/${slug}/reservar`, body).then(r => r.data),
  /* Prellenar desde el padrón de eventos anteriores. Va por POST y no por GET:
     una cédula en la query string queda escrita en los logs de acceso del
     servidor y en el historial del navegador. */
  prellenar    : (slug, documento) => client.post(`/eventos/publicos/slug/${slug}/prellenar`, { documento }).then(r => r.data),
  /* A donde sube un archivo, y con que limites. Lo decide el SERVIDOR: si lo
     decidiera el navegador, bastaria con no creerselo para meter un documento
     sensible en el bucket publico y dejar su enlace eterno en el CSV. */
  destinoDeArchivo: (slug, campoId, extension) =>
    client.post(`/eventos/publicos/slug/${slug}/archivo/destino`, { campo_id: campoId, extension }).then(r => r.data),
  ticketByCode : (codigo)      => client.get(`/eventos/publicos/ticket/${codigo}`).then(r => r.data),
  /* «Ver mi entrada» sin sesión: el correo del registro Y el código. */
  miEntrada    : (slug, { email, codigo }) => client.post(`/eventos/publicos/slug/${encodeURIComponent(slug)}/mi-entrada`, { email, codigo }).then(r => r.data),
  /* La tarjeta de contacto que se ve al escanear una escarapela con el móvil.
     Sólo trae lo que esa persona escribió y encendió a propósito: nada del
     formulario de registro. */
  tarjetaContacto : (codigo)   => client.get(`/eventos/publicos/contacto/${codigo}`).then(r => r.data),
  /* Lo que leyó la cámara en la página de «conectar» de un evento: el código,
     la firma completa o el enlace impreso. El servidor lo entiende y lo acota
     a ese evento. */
  conectar : (slug, qr) => client.post(`/eventos/publicos/slug/${slug}/conectar`, { qr }).then(r => r.data),
  /* «No quiero que aparezcan mis datos». Sólo oculta o muestra: con los datos
     ocultos, el QR sigue sirviendo para entrar. */
  ocultarTarjetaContacto : (codigo, oculto) =>
    client.put(`/eventos/publicos/contacto/${codigo}`, { oculto }).then(r => r.data),
  /* Qué puede elegir el organizador para compartir, y qué no (con la misma
     regla con la que el servidor publica). */
  opcionesTarjetaContacto : (eventoId) =>
    client.get(`/eventos/${eventoId}/tarjeta-contacto`).then(r => r.data),
  /* «¿Esta boleta es real?», para quien la está COMPRANDO a otra persona.
     Es una ruta distinta de `ticketByCode` a propósito: aquella devuelve la
     entrada entera con su `qr_token`, así que enseñársela a quien todavía no ha
     pagado sería regalársela. Ésta dice lo justo para confiar. */
  /* Traer los datos de un registro anterior, de la BASE DE REGISTRADOS del
     evento y no del Excel que subió el organizador —que está desactualizado
     desde que alguien se inscribe—.
     Dos llaves: el código de la boleta, o documento MÁS correo. El documento
     nunca solo: una cédula no es un secreto y al otro lado hay datos
     sensibles. */
  prellenarRegistro: (slug, llave) =>
    client.post(`/eventos/publicos/slug/${slug}/prellenar-boleta`, llave).then(r => r.data),
  verificarBoleta : (codigo) => client.get(`/eventos/publicos/verificar/${codigo}`).then(r => r.data),
  completarFormularioTicket: (codigo, respuestas) =>
    client.post(`/eventos/publicos/ticket/${codigo}/formulario`, { respuestas }).then(r => r.data),
  fichaExpositor      : (codigo)          => client.get(`/eventos/publicos/expositor/${codigo}`).then(r => r.data),
  /* La rueda, del lado de quien participa: inscribirse con el código de su
     boleta y ver después su agenda con el mismo código. */
  inscribirRueda      : (slug, body)      => client.post(`/eventos/publicos/slug/${slug}/rueda/inscribir`, body).then(r => r.data),
  solicitarCitaRuedaPublica: (slug, body) => client.post(`/eventos/publicos/slug/${encodeURIComponent(slug)}/rueda/citas`, body).then(r => r.data),
  agendaRueda         : (codigo)          => client.get(`/eventos/publicos/expositor/${encodeURIComponent(codigo)}/citas`).then(r => r.data),
  guardarFichaExpositor: (codigo, body)   => client.put(`/eventos/publicos/expositor/${codigo}`, body).then(r => r.data),
  torneoPublico: (slug) => client.get(`/eventos/publicos/slug/${slug}/torneo`).then(r => r.data),
  torneoPublicoUno: (slug, torneoId) => client.get(`/eventos/publicos/slug/${slug}/torneos/${torneoId}`).then(r => r.data),
  inscribirTorneoPublico: (slug, torneoId, body) => client.post(`/eventos/publicos/slug/${encodeURIComponent(slug)}/torneos/${encodeURIComponent(torneoId)}/inscribir`, body).then(r => r.data),
  torneosResumen: (slug) => client.get(`/eventos/publicos/slug/${slug}/torneos-resumen`).then(r => r.data),
  rankingPublico: (slug) => client.get(`/eventos/publicos/slug/${slug}/ranking`).then(r => r.data),
  agendaPublica: (slug) => client.get(`/eventos/publicos/slug/${slug}/agenda`).then(r => r.data),
  /* Apuntarse a un sub-evento desde fuera del panel. Con `codigo` de boleta se
     cuelga de ella y no hay que volver a escribir los datos; sin código hacen
     falta nombre y correo. */
  /* Los sub-eventos con su cupo libre y sus preguntas, sin cuenta ni sesión.
     Es lo que permite ofrecer el segundo registro justo al terminar el
     primero, sin mandar a nadie a otra pantalla. */
  sesionesPublicas: (slug) => client.get(`/eventos/publicos/slug/${slug}/sesiones`).then(r => r.data),
  /* Lo que esta persona ya contesto al comprar su boleta, cruzado por etiqueta
     con lo que pregunta ESTE sub-evento. Sin esto, un taller que vuelve a
     preguntar «empresa» se la hace escribir dos veces — y las dos respuestas
     quedan en cajas distintas, asi que despues ni cuadran. */
  prellenarSesion: (slug, sesionId, codigo) =>
    client.get(`/eventos/publicos/slug/${slug}/sesiones/${sesionId}/prellenar`, { params: { codigo } })
      .then(r => r.data),
  inscribirSesion: (slug, sesionId, body) =>
    client.post(`/eventos/publicos/slug/${slug}/sesiones/${sesionId}/inscribir`, body).then(r => r.data),
  /* Catálogo */
  categorias: () => client.get('/categorias').then(r => r.data),
};
