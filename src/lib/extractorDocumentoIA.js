/* src/lib/extractorDocumentoIA.js — Lector de PDF, texto, JSON e imágenes para GestBot contextual.
 *
 * Reutiliza `extraerTextoPDF` (pdf.js local del mismo origen) y extrae campos estructurados
 * según la zona donde está el usuario (stand, boleta, diseño de boleta, sesión, zona, evento)
 * para pre-rellenar el formulario y que el usuario solo revise y guarde. */

import { extraerTextoPDF } from './pdfEvento.js';

export async function leerArchivoParaGestbot(file) {
  if (!file) return { texto: '', nombre: '', tipo: 'desconocido', previewUrl: null };
  const nombre = file.name || 'archivo';
  const ext = nombre.split('.').pop()?.toLowerCase() || '';

  if (file.type === 'application/pdf' || ext === 'pdf') {
    const res = await extraerTextoPDF(file, { maxPaginas: 6 });
    return {
      texto: res.texto || '',
      nombre,
      tipo: 'pdf',
      paginas: res.paginas,
      totalPaginas: res.total,
      previewUrl: null,
    };
  }

  if (file.type?.startsWith('image/') || ['png', 'jpg', 'jpeg', 'webp', 'svg'].includes(ext)) {
    const previewUrl = await new Promise((resolve) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : null);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    });
    return {
      texto: nombre.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' '),
      nombre,
      tipo: 'imagen',
      previewUrl,
    };
  }

  const texto = await file.text();
  return { texto: texto || '', nombre, tipo: ext || 'texto', previewUrl: null };
}

function limpiarLinea(s) {
  return String(s || '').replace(/\s+/g, ' ').trim();
}

function primeraCoincidencia(texto, patrones) {
  for (const re of patrones) {
    const m = texto.match(re);
    if (m && m[1]) return limpiarLinea(m[1]);
  }
  return '';
}

function extraerNumero(texto, patrones) {
  for (const re of patrones) {
    const m = texto.match(re);
    if (m && m[1]) {
      const limpio = m[1].replace(/[^\d]/g, '');
      const n = Number(limpio);
      if (Number.isFinite(n) && n >= 0) return n;
    }
  }
  return null;
}

export function extraerCamposPorContexto(texto, contexto = 'stand', { nombreArchivo = '', previewUrl = null } = {}) {
  const raw = String(texto || '').trim();
  const lineas = raw.split(/\r?\n/).map(limpiarLinea).filter(Boolean);
  const urlMatch = raw.match(/https?:\/\/[^\s),;"]+/i) || raw.match(/\bwww\.[a-z0-9.-]+\.[a-z]{2,}[^\s),;"]*/i);
  const sitioWeb = urlMatch ? (urlMatch[0].startsWith('http') ? urlMatch[0] : `https://${urlMatch[0]}`) : '';
  const emailMatch = raw.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);
  const nombreFallback = nombreArchivo ? nombreArchivo.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim() : '';

  if (contexto === 'stand') {
    const nombre = primeraCoincidencia(raw, [
      /(?:empresa|marca|expositor|nombre(?:\s+del\s+stand)?|stand\s+de)\s*[:\-–]\s*([^\n.,;]{2,80})/i,
      /(?:agrega|crea|añade|pon|llena)\s+(?:el\s+)?stand\s+(?:de\s+)?["«]?([A-ZÁÉÍÓÚÑ0-9][^,\n.;]{2,60})["»]?/i,
    ]) || (lineas[0] && lineas[0].length <= 64 ? lineas[0] : nombreFallback) || 'Nuevo Expositor';

    const stand = primeraCoincidencia(raw, [
      /(?:puesto|ubicación|ubicacion|caseta|local|módulo|modulo|código|codigo|stand)\s*(?:n[°º.#]?\s*)?[:\-–#]?\s*([A-Z]{1,3}[\s-]?\d{1,3}[A-Z]?)/i,
      /\b([A-Z]{1,2}-\d{1,3})\b/,
    ]);

    const descripcion = primeraCoincidencia(raw, [
      /(?:descripción|descripcion|acerca\s+de|sobre\s+nosotros|resumen|oferta|productos?)\s*[:\-–]\s*([^\n]{8,260})/i,
    ]) || lineas.slice(1, 3).join(' ').slice(0, 220) || (raw.length > 20 ? raw.slice(0, 220) : '');

    return {
      nombre,
      stand: stand || '',
      descripcion,
      sitio_web: sitioWeb,
      logo_url: previewUrl || '',
      correo: emailMatch ? emailMatch[0] : '',
    };
  }

  if (contexto === 'boleta' || contexto === 'diseno_boleta') {
    const low = raw.toLowerCase();
    const nombre = primeraCoincidencia(raw, [
      /(?:boleta|entrada|ticket|pase|localidad)\s*[:\-–]\s*([^\n.,;]{2,60})/i,
      /(?:crea|agrega|diseña|edita)\s+(?:una\s+|la\s+)?(?:boleta|entrada|pase)\s+["«]?([A-ZÁÉÍÓÚÑ0-9][^,\n.;]{2,50})["»]?/i,
    ]) || (low.includes('vip') ? 'Pase VIP' : low.includes('general') ? 'Pase General' : nombreFallback || 'Pase Especial');

    const precio = extraerNumero(raw, [
      /(?:precio|valor|tarifa|costo|\$|cop)\s*[:\-–$]?\s*([\d.,]{3,12})/i,
      /\$\s*([\d.,]{3,12})/,
    ]);
    const cupo = extraerNumero(raw, [
      /(?:cupo|cupos|capacidad|cantidad|aforo|entradas)\s*[:\-–]?\s*(\d{1,6})/i,
    ]);

    /* Inferencia visual para el diseño de la tarjeta de boleta (manual o vía GestBot/MCP) */
    const metal = low.includes('plata') || low.includes('silver') || low.includes('platead')
      ? 'plata'
      : low.includes('cobre') || low.includes('bronce') || low.includes('copper')
        ? 'cobre'
        : 'oro';

    const estilo = low.includes('oscuro') || low.includes('negr') || low.includes('dark') || low.includes('noche')
      ? 'oscuro'
      : low.includes('minimal') || low.includes('blanc') || low.includes('limpi')
        ? 'minimal'
        : low.includes('metal') || low.includes('dorad') || low.includes('oro') || low.includes('lujo')
          ? 'metalico'
          : 'cristal';

    const acento = low.includes('verde') || low.includes('esmeralda') ? '#14644E'
      : low.includes('azul') || low.includes('zafiro') ? '#2563EB'
      : low.includes('rojo') || low.includes('carmes') || low.includes('coral') ? '#DC2626'
      : low.includes('morado') || low.includes('violeta') ? '#7C3AED'
      : low.includes('cobre') || low.includes('naranja') ? '#D97742'
      : '#FFDB65';

    const insignia = low.includes('vip') ? 'VIP ACCESS'
      : low.includes('stand') || low.includes('expositor') ? 'EXPOSITOR'
      : low.includes('early') ? 'EARLY BIRD'
      : low.includes('prensa') ? 'PRENSA'
      : 'PASE OFICIAL';

    const diseno = {
      estilo,
      metal,
      acento,
      insignia,
      mostrar_qr: true,
      subtitulo: primeraCoincidencia(raw, [/(?:subt[ií]tulo|frase|etiqueta)\s*[:\-–]\s*([^\n]{3,70})/i]) || 'Acceso verificado · Cadena 3D Gestek',
    };

    return {
      nombre,
      ...(precio !== null ? { precio } : {}),
      ...(cupo !== null ? { cupo } : {}),
      descripcion: lineas.slice(0, 2).join(' ').slice(0, 180),
      diseno,
    };
  }

  if (contexto === 'sesion') {
    const titulo = primeraCoincidencia(raw, [
      /(?:charla|taller|sesión|sesion|ponencia|título|titulo)\s*[:\-–]\s*([^\n]{3,90})/i,
    ]) || lineas[0] || nombreFallback || 'Nueva actividad';
    const descripcion = lineas.slice(1, 4).join(' ').slice(0, 260);
    return { titulo, descripcion };
  }

  if (contexto === 'zona') {
    const nombre = primeraCoincidencia(raw, [
      /(?:zona|pabellón|pabellon|salón|salon|área|area|escenario)\s*[:\-–]\s*([^\n.,;]{2,70})/i,
    ]) || lineas[0] || nombreFallback || 'Nueva zona';
    const capacidad = extraerNumero(raw, [/(?:capacidad|aforo|cupo)\s*[:\-–]?\s*(\d{1,6})/i]);
    return {
      nombre,
      ...(capacidad !== null ? { capacidad } : {}),
      descripcion: lineas.slice(1, 3).join(' ').slice(0, 200),
    };
  }

  return {
    titulo: lineas[0] || nombreFallback || 'Contenido extraído',
    descripcion: raw.slice(0, 320),
    sitio_web: sitioWeb,
  };
}
