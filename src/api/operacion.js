/* src/api/operacion.js — Cliente API de Operación de campo, custodia, suministros y actas (TR04–TR09). */

import client from './client.js';

export const operacionApi = {
  listarActivos: (eventoId) =>
    client.get(`/eventos/${eventoId}/operacion/activos`).then((r) => r.data),

  registrarActivo: (eventoId, body) =>
    client.post(`/eventos/${eventoId}/operacion/activos`, body).then((r) => r.data),

  prestarActivo: (eventoId, activoId, body) =>
    client.post(`/eventos/${eventoId}/operacion/activos/${activoId}/prestar`, body).then((r) => r.data),

  devolverActivo: (eventoId, activoId, body = {}) =>
    client.post(`/eventos/${eventoId}/operacion/activos/${activoId}/devolver`, body).then((r) => r.data),

  listarSuministros: (eventoId) =>
    client.get(`/eventos/${eventoId}/operacion/suministros`).then((r) => r.data),

  crearSuministro: (eventoId, body) =>
    client.post(`/eventos/${eventoId}/operacion/suministros`, body).then((r) => r.data),

  entregarSuministro: (eventoId, suministroId, cantidad) =>
    client.post(`/eventos/${eventoId}/operacion/suministros/${suministroId}/entregar`, { cantidad }).then((r) => r.data),

  ingresarLoteSuministro: (eventoId, suministroId, body) =>
    client.post(`/eventos/${eventoId}/operacion/suministros/${suministroId}/lotes`, body).then((r) => r.data),

  listarEntregasSuministro: (eventoId, suministroId) =>
    client.get(`/eventos/${eventoId}/operacion/suministros/${suministroId}/entregas`).then((r) => r.data),

  registrarEntregaNominal: (eventoId, suministroId, body) =>
    client.post(`/eventos/${eventoId}/operacion/suministros/${suministroId}/entregas`, body).then((r) => r.data),

  enrolarDispositivo: (eventoId, activoId, body = {}) =>
    client.post(`/eventos/${eventoId}/operacion/activos/${activoId}/enrolar`, body).then((r) => r.data),

  bloquearDispositivo: (eventoId, activoId, body = {}) =>
    client.post(`/eventos/${eventoId}/operacion/activos/${activoId}/bloquear`, body).then((r) => r.data),

  listarLatidosDispositivo: (eventoId, activoId, limit = 50) =>
    client.get(`/eventos/${eventoId}/operacion/activos/${activoId}/latidos`, { params: { limit } }).then((r) => r.data),

  enviarLatidoCustodia: (deviceToken, body = {}) =>
    client.post('/eventos/publicos/custodia/latido', body, {
      headers: deviceToken ? { Authorization: `Bearer ${deviceToken}` } : {},
    }).then((r) => r.data),

  listarDocumentosCpanel: (eventoId) =>
    client.get(`/eventos/${eventoId}/documentos`).then((r) => r.data),

  subirPdfCpanel: (eventoId, body) =>
    client.post(`/eventos/${eventoId}/documentos/pdf`, body).then((r) => r.data),

  resumenCierre: (eventoId) =>
    client.get(`/eventos/${eventoId}/operacion/cierre`).then((r) => r.data),

  listarActas: (eventoId) =>
    client.get(`/eventos/${eventoId}/torneos/actas`).then((r) => r.data),

  guardarActa: (eventoId, body) =>
    client.post(`/eventos/${eventoId}/torneos/actas`, body).then((r) => r.data),

  reclamoActa: (eventoId, actaId, motivo) =>
    client.post(`/eventos/${eventoId}/torneos/actas/${actaId}/reclamo`, { motivo }).then((r) => r.data),

  premioActa: (eventoId, actaId, body) =>
    client.post(`/eventos/${eventoId}/torneos/actas/${actaId}/premio`, body).then((r) => r.data),
};
