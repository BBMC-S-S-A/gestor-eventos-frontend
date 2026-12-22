/* src/api/trazabilidad.js
 * Cliente REST alineado 1-a-1 con gestor-eventos-backend/docs/CONTRATOS_V2.md. */
import client from './client.js';

export const trazabilidadApi = {
  /* Fase C: Visitas QR de stands y mapa de calor en vivo */
  registrarVisitaStand: (slug, standId, body = {}) =>
    client.post(`/eventos/publicos/slug/${encodeURIComponent(slug)}/stands/${encodeURIComponent(standId)}/visita`, body).then((r) => r.data),

  fichaStand: (slug, standId) =>
    client.get(`/eventos/publicos/slug/${encodeURIComponent(slug)}/stands/${encodeURIComponent(standId)}/ficha`).then((r) => r.data),

  mapaCalorPublico: (slug) =>
    client.get(`/eventos/publicos/slug/${encodeURIComponent(slug)}/mapa-calor`).then((r) => r.data),

  visitasStandsAdmin: (eventoId) =>
    client.get(`/eventos/${eventoId}/stands/visitas`).then((r) => r.data),

  /* Fase D: Trazabilidad y rankings por operador y stand */
  rankingsEnVivo: (eventoId) =>
    client.get(`/eventos/${eventoId}/trazabilidad/rankings`).then((r) => r.data),

  /* Fase D: Perfil QR opt-in y enlace mágico /mi-ticket sin login */
  solicitarEnlaceMagico: (codigo, body = {}) =>
    client.post(`/eventos/publicos/mi-ticket/${encodeURIComponent(codigo)}/enlace-magico`, body).then((r) => r.data),

  obtenerPerfilQr: (codigo) =>
    client.get(`/eventos/publicos/mi-ticket/${encodeURIComponent(codigo)}/perfil-qr`).then((r) => r.data),

  guardarPerfilQr: (codigo, body = {}, token = '') =>
    client.put(
      `/eventos/publicos/mi-ticket/${encodeURIComponent(codigo)}/perfil-qr`,
      body,
      token ? { headers: { 'x-ticket-token': token } } : undefined,
    ).then((r) => r.data),

  /* Fase D: Manillas y tags NFC (UID y NDEF) */
  vincularNfc: (eventoId, body = {}) =>
    client.post(`/eventos/${eventoId}/nfc/vincular`, body).then((r) => r.data),

  leerNfc: (eventoId, body = {}) =>
    client.post(`/eventos/${eventoId}/nfc/leer`, body).then((r) => r.data),

  revocarNfc: (eventoId, nfcUid) =>
    client.delete(`/eventos/${eventoId}/nfc/${encodeURIComponent(nfcUid)}`).then((r) => r.data),
};
