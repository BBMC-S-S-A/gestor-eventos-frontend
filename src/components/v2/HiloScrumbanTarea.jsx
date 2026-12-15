import { useEffect, useState } from 'react';
import { tareasApi } from '../../api/tareas.js';

/* Hilo Scrumban de comentarios por tarea con atajos /modulo, menciones @persona/@rol
   y botón Reportar novedad conectado a Mensajes del evento (Fase E). */

const MODULOS_SUGERIDOS = ['/puerta', '/boletas', '/recinto', '/stands', '/gastronomia', '/agenda', '/finanzas', '/logistica'];

export default function HiloScrumbanTarea({ eventoId, tareaId, onModuloClick }) {
  const [comentarios, setComentarios] = useState([]);
  const [texto, setTexto] = useState('');
  const [reportarChat, setReportarChat] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [aviso, setAviso] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const cargar = async () => {
    if (!eventoId || !tareaId) return;
    try {
      const res = await tareasApi.comentarios(eventoId, tareaId);
      setComentarios(res?.comentarios || []);
    } catch (e) {
      setErrorMsg(e.message || 'No se pudo cargar el hilo de comentarios.');
    }
  };

  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventoId, tareaId]);

  const insertarAtajo = (snippet) => {
    setTexto((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}${snippet} `);
  };

  const enviar = async (e) => {
    e.preventDefault();
    const limpio = texto.trim();
    if (!limpio) return;
    setEnviando(true);
    setErrorMsg('');
    setAviso('');
    try {
      const res = await tareasApi.agregarComentario(eventoId, tareaId, {
        texto: limpio,
        reportar_novedad: reportarChat,
      });
      setTexto('');
      setReportarChat(false);
      if (res?.chat_reporte?.channel_id) {
        setAviso('Comentario guardado y novedad enviada a Mensajes del equipo.');
      } else {
        setAviso('Comentario agregado al hilo.');
      }
      cargar();
    } catch (err) {
      setErrorMsg(err.message || 'No se pudo enviar el comentario.');
    } finally {
      setEnviando(false);
    }
  };

  const enviarSoloNovedad = async () => {
    const limpio = texto.trim();
    if (!limpio) {
      setErrorMsg('Escribe primero la novedad que deseas reportar.');
      return;
    }
    setEnviando(true);
    setErrorMsg('');
    setAviso('');
    try {
      await tareasApi.reportarNovedad(eventoId, tareaId, limpio);
      setTexto('');
      setAviso('Novedad publicada en Mensajes del equipo.');
    } catch (err) {
      setErrorMsg(err.message || 'No se pudo reportar la novedad.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="space-y-3 border-t border-border pt-4">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-xs font-semibold uppercase tracking-wider text-text-3">
          Hilo Scrumban ({comentarios.length})
        </h4>
        <div className="flex flex-wrap gap-1">
          {MODULOS_SUGERIDOS.slice(0, 5).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => insertarAtajo(m)}
              className="px-2 py-0.5 rounded-lg text-xs font-medium bg-surface-2 border border-border text-text-2 hover:text-text-1"
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
        {comentarios.length === 0 ? (
          <p className="text-xs text-text-3">Sin comentarios todavía. Usa /modulo o @rol para coordinar.</p>
        ) : (
          comentarios.map((c) => (
            <div key={c.id} className="rounded-xl border border-border bg-surface-2 p-3 space-y-1.5">
              <p className="text-sm text-text-1 whitespace-pre-wrap">{c.texto}</p>
              <div className="flex flex-wrap items-center gap-1.5">
                {(c.modulos || []).map((mod) => (
                  <button
                    key={mod}
                    type="button"
                    onClick={() => onModuloClick && onModuloClick(mod)}
                    className="px-2 py-0.5 rounded-md text-xs font-medium bg-primary/10 text-primary"
                  >
                    {mod}
                  </button>
                ))}
                {(c.menciones || []).map((men) => (
                  <span key={men} className="px-2 py-0.5 rounded-md text-xs font-medium bg-surface border border-border text-text-2">
                    @{men}
                  </span>
                ))}
                {c.reportado_chat_channel_id && (
                  <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-success/10 text-success">
                    Reportado en Mensajes
                  </span>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      <form onSubmit={enviar} className="space-y-2">
        <textarea
          rows={2}
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Escribe una actualización con /puerta o @logistica..."
          className="input w-full text-sm"
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="inline-flex items-center gap-2 text-xs text-text-2 cursor-pointer">
            <input
              type="checkbox"
              checked={reportarChat}
              onChange={(e) => setReportarChat(e.target.checked)}
              className="rounded border-border"
            />
            Enviar también a Mensajes
          </label>
          <div className="flex items-center gap-2">
            <button type="button" onClick={enviarSoloNovedad} disabled={enviando} className="btn-secondary btn-sm">
              Reportar novedad
            </button>
            <button type="submit" disabled={enviando || !texto.trim()} className="btn-gradient btn-sm">
              {enviando ? 'Enviando...' : 'Comentar'}
            </button>
          </div>
        </div>
        {errorMsg && <p className="text-xs text-danger font-medium">{errorMsg}</p>}
        {aviso && <p className="text-xs text-success font-medium">{aviso}</p>}
      </form>
    </div>
  );
}
