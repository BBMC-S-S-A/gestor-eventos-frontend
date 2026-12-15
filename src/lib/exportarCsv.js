/* src/lib/exportarCsv.js — Exportación CSV UTF-8 con BOM y separador ';' (Excel Colombia). */

function escapar(valor) {
  const txt = valor === null || valor === undefined ? '' : String(valor);
  if (/[;"\r\n]/.test(txt)) {
    return `"${txt.replace(/"/g, '""')}"`;
  }
  return txt;
}

export function generarCsv(columnas, filas) {
  const cabecera = columnas.map((c) => escapar(c.label)).join(';');
  const cuerpo = (filas || []).map((fila) =>
    columnas.map((c) => escapar(typeof c.get === 'function' ? c.get(fila) : fila[c.key])).join(';'),
  );
  return `\uFEFF${[cabecera, ...cuerpo].join('\r\n')}`;
}

export function descargarCsv(nombreArchivo, columnas, filas) {
  const contenido = generarCsv(columnas, filas);
  const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombreArchivo.endsWith('.csv') ? nombreArchivo : `${nombreArchivo}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
