/* src/api/gastronomia.js — Cliente API del módulo Gastronomía y POS (PO01–PO16). */

import client from './client.js';

export const gastronomiaApi = {
  plazoletaPublica: (eventoId) =>
    client.get(`/gastronomia/publico/${eventoId}/plazoleta`).then((r) => r.data),

  postularLocal: (eventoId, body) =>
    client.post(`/gastronomia/publico/${eventoId}/postular`, body).then((r) => r.data),

  crearPedidoApp: (eventoId, localId, body) =>
    client.post(`/gastronomia/publico/${eventoId}/locales/${localId}/pedidos`, body).then((r) => r.data),

  localesAdmin: (eventoId) =>
    client.get(`/gastronomia/eventos/${eventoId}/locales`).then((r) => r.data),

  asignarPunto: (eventoId, localId, body) =>
    client.post(`/gastronomia/eventos/${eventoId}/locales/${localId}/asignar`, body).then((r) => r.data),

  registrarInscripcionPagada: (eventoId, localId) =>
    client.post(`/gastronomia/eventos/${eventoId}/locales/${localId}/inscripcion-pagada`).then((r) => r.data),

  actualizarLocal: (eventoId, localId, patch) =>
    client.patch(`/gastronomia/eventos/${eventoId}/locales/${localId}`, patch).then((r) => r.data),

  conectarPasarela: (eventoId, localId, body) =>
    client.post(`/gastronomia/eventos/${eventoId}/locales/${localId}/pasarela`, body).then((r) => r.data),

  estadoPasarela: (eventoId, localId) =>
    client.get(`/gastronomia/eventos/${eventoId}/locales/${localId}/pasarela`).then((r) => r.data),

  listarPlatos: (eventoId, localId) =>
    client.get(`/gastronomia/eventos/${eventoId}/locales/${localId}/platos`).then((r) => r.data),

  guardarPlato: (eventoId, localId, body) =>
    client.post(`/gastronomia/eventos/${eventoId}/locales/${localId}/platos`, body).then((r) => r.data),

  tableroCocina: (eventoId, localId) =>
    client.get(`/gastronomia/eventos/${eventoId}/locales/${localId}/cocina`).then((r) => r.data),

  avanzarEstado: (eventoId, localId, pedidoId, estado) =>
    client.patch(`/gastronomia/eventos/${eventoId}/locales/${localId}/pedidos/${pedidoId}/estado`, { estado }).then((r) => r.data),

  entregarPedido: (eventoId, localId, body) =>
    client.post(`/gastronomia/eventos/${eventoId}/locales/${localId}/entregar`, body).then((r) => r.data),

  ventaMostrador: (eventoId, localId, body) =>
    client.post(`/gastronomia/eventos/${eventoId}/locales/${localId}/mostrador`, body).then((r) => r.data),

  arqueoDiario: (eventoId, localId) =>
    client.get(`/gastronomia/eventos/${eventoId}/locales/${localId}/arqueo`).then((r) => r.data),
};
