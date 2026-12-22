/* src/api/faseE.js
 * Cliente REST de Fase E alineado 1-a-1 con gestor-eventos-backend/docs/CONTRATOS_V2.md:
 *   - Scrumban: comentarios por tarea y botón Reportar novedad a chat
 *   - Suministros: lotes adicionales y entregas nominales por staff logístico
 *   - Custodia electrónica: enrolamiento, latido IP/GPS opt-in y bloqueo remoto
 *   - Documentos PDF de GestBot y panel almacenados en disco propio cPanel */
import client from './client.js';

export const faseEApi = {
  /* 5. Scrumban en Tareas y Reporte a Chat */
  listarComentariosTarea: (eventoId, tareaId) =>
    client.get(`/eventos/${eventoId}/tareas/${tareaId}/comentarios`).then((r) => r.data),

  crearComentarioTarea: (eventoId, tareaId, body = {}) =>
    client.post(`/eventos/${eventoId}/tareas/${tareaId}/comentarios`, body).then((r) => r.data),

  reportarNovedadTarea: (eventoId, tareaId, body = {}) =>
    client.post(`/eventos/${eventoId}/tareas/${tareaId}/reportar-novedad`, body).then((r) => r.data),

  /* 6. Suministros: lotes y entregas nominales */
  ingresarLoteSuministro: (eventoId, suministroId, body = {}) =>
    client.post(`/eventos/${eventoId}/operacion/suministros/${suministroId}/lotes`, body).then((r) => r.data),

  listarEntregasSuministro: (eventoId, suministroId) =>
    client.get(`/eventos/${eventoId}/operacion/suministros/${suministroId}/entregas`).then((r) => r.data),

  registrarEntregaNominal: (eventoId, suministroId, body = {}) =>
    client.post(`/eventos/${eventoId}/operacion/suministros/${suministroId}/entregas`, body).then((r) => r.data),

  /* 7. Custodia electrónica de equipos */
  enrolarActivo: (eventoId, activoId, body = { gps_opt_in: true }) =>
    client.post(`/eventos/${eventoId}/operacion/activos/${activoId}/enrolar`, body).then((r) => r.data),

  enviarLatidoCustodia: (deviceToken, body = {}) =>
    client.post('/eventos/publicos/custodia/latido', body, {
      headers: { Authorization: `Bearer ${deviceToken}` },
    }).then((r) => r.data),

  bloquearActivoRemoto: (eventoId, activoId, body = {}) =>
    client.post(`/eventos/${eventoId}/operacion/activos/${activoId}/bloquear`, body).then((r) => r.data),

  listarLatidosActivo: (eventoId, activoId, limit = 30) =>
    client.get(`/eventos/${eventoId}/operacion/activos/${activoId}/latidos`, { params: { limit } }).then((r) => r.data),

  /* 8. Documentos PDF en disco propio cPanel */
  listarDocumentosEvento: (eventoId) =>
    client.get(`/eventos/${eventoId}/documentos`).then((r) => r.data),

  subirDocumentoPdf: (eventoId, body = {}) =>
    client.post(`/eventos/${eventoId}/documentos/pdf`, body).then((r) => r.data),

  urlDescargaDocumento: (eventoId, documentoId) => {
    const base = String(client.defaults?.baseURL || '/api').replace(/\/$/, '');
    return `${base}/eventos/${eventoId}/documentos/${documentoId}/descargar`;
  },
};
