/* src/lib/webNfc.js
 * Adaptador Web NFC (NDEFReader) para leer y vincular manillas NFC en Android Chrome,
 * con respaldo limpio por ingreso manual o cámara QR en navegadores sin Web NFC. */

export function soportaWebNfc() {
  return typeof window !== 'undefined' && 'NDEFReader' in window;
}

export function normalizarUidNfc(raw = '') {
  return String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
}

function decodificarTextoNdef(message) {
  if (!message?.records?.length) return '';
  for (const rec of message.records) {
    try {
      if (rec.recordType === 'text' || rec.recordType === 'url') {
        const decoder = new TextDecoder(rec.encoding || 'utf-8');
        const txt = decoder.decode(rec.data);
        if (txt) return txt.trim();
      }
    } catch {
      /* registro no textual */
    }
  }
  return '';
}

/* Inicia una lectura única o continua de manillas NFC. Devuelve una función para detenerla. */
export async function iniciarLecturaNfc({ onLectura, onError }) {
  if (!soportaWebNfc()) {
    throw new Error('Este navegador no tiene Web NFC. Usa la cámara QR o escribe el código UID de la manilla.');
  }
  const ctrl = new AbortController();
  const reader = new window.NDEFReader();
  reader.onreading = (ev) => {
    const nfcUid = normalizarUidNfc(ev.serialNumber || '');
    const ndefPayload = decodificarTextoNdef(ev.message);
    onLectura?.({ nfcUid, ndefPayload });
  };
  reader.onreadingerror = () => {
    onError?.(new Error('No pudimos leer esa manilla NFC. Acércala de nuevo a la parte trasera del teléfono.'));
  };
  await reader.scan({ signal: ctrl.signal });
  return () => ctrl.abort();
}

/* Escribe el enlace o código de boleta en una manilla NDEF virgen si el navegador lo permite. */
export async function escribirTagNfc(payload) {
  if (!soportaWebNfc()) {
    throw new Error('Este dispositivo no soporta escritura Web NFC.');
  }
  const reader = new window.NDEFReader();
  await reader.write(String(payload || ''));
}
