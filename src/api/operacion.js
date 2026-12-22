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
