/* src/api/experiencia.js — Cliente API Gestek v2 (Fases C-D):
 *   - Visitas QR de stands y Mapa de Calor en vivo
 *   - Perfil QR opt-in y enlace mágico /mi-ticket sin login
 *   - Manillas Web NFC (UID / NDEF)
 *   - Trazabilidad y Rankings en vivo (Staff y Stands) */

import client from './client.js';

export const experienciaApi = {
  /* ── Stands QR y Mapa de Calor ── */
  registrarVisitaStandQr: (slug, standId, body = {}) =>
    client.post(`/eventos/publicos/slug/${encodeURIComponent(slug)}/stands/${encodeURIComponent(standId)}/visita`, body).then((r) => r.data),

  fichaStandPublica: (slug, standId) =>
    client.get(`/eventos/publicos/slug/${encodeURIComponent(slug)}/stands/${encodeURIComponent(standId)}/ficha`).then((r) => r.data),

  mapaCalorPublico: (slug) =>
    client.get(`/eventos/publicos/slug/${encodeURIComponent(slug)}/mapa-calor`).then((r) => r.data),

  visitasStandsEvento: (eventoId) =>
    client.get(`/eventos/${eventoId}/stands/visitas`).then((r) => r.data),

  /* ── Perfil QR opt-in y enlace mágico /mi-ticket sin login ── */
  emitirEnlaceMagicoMiTicket: (codigo, body = {}) =>
    client.post(`/eventos/publicos/mi-ticket/${encodeURIComponent(codigo)}/enlace-magico`, body).then((r) => r.data),

  leerPerfilQrPublico: (codigo) =>
    client.get(`/eventos/publicos/mi-ticket/${encodeURIComponent(codigo)}/perfil-qr`).then((r) => r.data),

  actualizarPerfilQrMiTicket: (codigo, token, body = {}) =>
    client.put(`/eventos/publicos/mi-ticket/${encodeURIComponent(codigo)}/perfil-qr`, body, {
      headers: token ? { 'x-ticket-token': token } : {},
    }).then((r) => r.data),

  /* ── Manillas / Tags NFC (UID y NDEF) ── */
  vincularTagNfc: (eventoId, body) =>
    client.post(`/eventos/${eventoId}/nfc/vincular`, body).then((r) => r.data),

  leerTagNfc: (eventoId, body) =>
    client.post(`/eventos/${eventoId}/nfc/leer`, body).then((r) => r.data),

  revocarTagNfc: (eventoId, nfcUid) =>
    client.delete(`/eventos/${eventoId}/nfc/${encodeURIComponent(nfcUid)}`).then((r) => r.data),

  /* ── Trazabilidad y Rankings en vivo ── */
  rankingsTrazabilidad: (eventoId) =>
    client.get(`/eventos/${eventoId}/trazabilidad/rankings`).then((r) => r.data),
};

/* Helper progresivo de Web NFC (Android Chrome) con degradación limpia en escritorio/iOS. */
export function soportaWebNfc() {
  return typeof window !== 'undefined' && typeof window.NDEFReader === 'function';
}

export async function leerUnaManillaWebNfc({ signal } = {}) {
  if (!soportaWebNfc()) {
    throw new Error('Este navegador no soporta Web NFC. Ingresa el UID manualmente o usa el escáner QR.');
  }
  const lector = new window.NDEFReader();
  await lector.scan({ signal });
  return new Promise((resolve, reject) => {
    const onError = () => reject(new Error('No se pudo leer la manilla NFC. Acércala nuevamente al lector.'));
    const onReading = (ev) => {
      lector.removeEventListener('readingerror', onError);
      const uid = String(ev?.serialNumber || '').replace(/[\s:-]+/g, '').toUpperCase();
      let ndefPayload = null;
      try {
        const rec = ev?.message?.records?.[0];
        if (rec?.data) {
          ndefPayload = new TextDecoder().decode(rec.data).trim() || null;
        }
      } catch { /* sin texto NDEF */ }
      resolve({ nfc_uid: uid, ndef_payload: ndefPayload });
    };
    lector.addEventListener('reading', onReading, { once: true });
    lector.addEventListener('readingerror', onError, { once: true });
    if (signal) {
      signal.addEventListener('abort', () => reject(new Error('Lectura NFC cancelada.')), { once: true });
    }
  });
}
