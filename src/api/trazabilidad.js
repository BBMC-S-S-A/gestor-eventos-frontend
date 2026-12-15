/* src/api/trazabilidad.js
 * Cliente REST alineado 1-a-1 con gestor-eventos-backend/docs/CONTRATOS_V2.md. */
import client from './client.js';

export const trazabilidadApi = {
  registrarVisitaStand: (slug, standId, body = {}) =>
    client.post(`/eventos/publicos/slug/${encodeURIComponent(slug)}/stands/${encodeURIComponent(standId)}/visita`, body).then((r) => r.data),

  fichaStand: (slug, standId) =>
    client.get(`/eventos/publicos/slug/${encodeURIComponent(slug)}/stands/${encodeURIComponent(standId)}/ficha`).then((r) => r.data),

  mapaCalorPublico: (slug) =>
    client.get(`/eventos/publicos/slug/${encodeURIComponent(slug)}/mapa-calor`).then((r) => r.data),

  visitasStandsAdmin: (eventoId) =>
    client.get(`/eventos/${eventoId}/stands/visitas`).then((r) => r.data),

  rankingsEnVivo: (eventoId) =>
    client.get(`/eventos/${eventoId}/trazabilidad/rankings`).then((r) => r.data),
};
