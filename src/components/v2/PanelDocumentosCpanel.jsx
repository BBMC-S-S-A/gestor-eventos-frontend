import { useEffect, useState } from 'react';
import { operacionApi } from '../../api/operacion.js';
import { API } from '../../lib/apiUrl.js';

/* Biblioteca de Documentos PDF archivados en disco propio cPanel (GestBot y panel). */

export default function PanelDocumentosCpanel({ eventoId, puedeSubir = true }) {
  const [documentos, setDocumentos] = useState([]);
  const [subiendo, setSubiendo] = useState(false);
  const [aviso, setAviso] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const cargar = async () => {
    if (!eventoId) return;
    try {
      const res = await operacionApi.listarDocumentosCpanel(eventoId);
      setDocumentos(res?.documentos || []);
    } catch (e) {
      setErrorMsg(e.message || 'No se pudieron cargar los documentos de cPanel.');
    }
  };

  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventoId]);

  const onSeleccionarPdf = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.type !== 'application/pdf' && !/\.pdf$/i.test(file.name)) {
      setErrorMsg('Solo se admiten archivos PDF.');
      return;
    }
    setSubiendo(true);
    setErrorMsg('');
    setAviso('');
    try {
      const base64 = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('No se pudo leer el archivo PDF.'));
        reader.readAsDataURL(file);
      });
      await operacionApi.subirPdfCpanel(eventoId, {
        nombre: file.name,
        base64,
        origen: 'panel',
      });
      setAviso(`PDF "${file.name}" guardado en almacenamiento propio cPanel.`);
      cargar();
    } catch (err) {
      setErrorMsg(err.message || 'No se pudo subir el PDF.');
    } finally {
      setSubiendo(false);
      e.target.value = '';
    }
  };

  return (
    <section className="rounded-3xl border border-border bg-surface p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-text-1">Archivo PDF en almacenamiento propio cPanel</h3>
          <p className="text-xs text-text-2 mt-0.5">
            Incluye automáticamente cada PDF entregado a GestBot y los contratos subidos desde el panel.
          </p>
        </div>
        {puedeSubir && (
          <label className="btn-secondary btn-sm cursor-pointer">
            {subiendo ? 'Guardando PDF...' : 'Subir PDF a cPanel'}
            <input type="file" accept="application/pdf,.pdf" onChange={onSeleccionarPdf} className="hidden" />
          </label>
        )}
      </div>

      {errorMsg && <p className="text-xs text-danger font-medium">{errorMsg}</p>}
      {aviso && <p className="text-xs text-success font-medium">{aviso}</p>}

      {documentos.length === 0 ? (
        <p className="text-xs text-text-3">No hay PDFs archivados todavía en el disco propio del evento.</p>
      ) : (
        <div className="space-y-2">
          {documentos.map((doc) => (
            <div key={doc.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface-2 px-4 py-3">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-text-1 truncate">{doc.nombre}</p>
                <p className="text-xs text-text-2">
                  Origen: {doc.origen || 'panel'}
                  {doc.zona_contexto ? ` · ${doc.zona_contexto}` : ''}
                  {doc.bytes ? ` · ${Math.max(1, Math.round(doc.bytes / 1024))} KB` : ''}
                </p>
              </div>
              {doc.descarga_url && (
                <a
                  href={`${API}${doc.descarga_url}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary btn-sm"
                >
                  Descargar PDF
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
