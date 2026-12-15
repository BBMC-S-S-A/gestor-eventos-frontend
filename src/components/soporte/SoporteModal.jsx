/* src/components/soporte/SoporteModal.jsx — Buzón de solicitudes y contacto de soporte GESTEK.
 *
 * Se abre desde el menú de cuenta, la barra lateral, el pie de página o cualquier tarjeta de error
 * mediante el evento global `gestek:abrir-soporte`. Envía la solicitud por correo al equipo de
 * soporte vía POST /soporte/solicitudes. */

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import client from '../../api/client.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import EstadoAnimado from '../ui/EstadoAnimado.jsx';

const CATEGORIAS = [
  { id: 'soporte',    label: 'Soporte técnico',       desc: 'Ayuda con una función o acceso' },
  { id: 'mejora',     label: 'Solicitud de función',  desc: 'Proponer una mejora o módulo' },
  { id: 'error',      label: 'Reportar un error',     desc: 'Algo no cargó o falló' },
  { id: 'comercial',  label: 'Facturación / Evento',  desc: 'Cotización o planes a medida' },
];

export default function SoporteModal() {
  const { usuario } = useAuth();
  const { success, error: toastErr } = useToast();

  const [abierto, setAbierto] = useState(false);
  const [categoria, setCategoria] = useState('soporte');
  const [nombre, setNombre] = useState('');
  const [correo, setCorreo] = useState('');
  const [asunto, setAsunto] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [web, setWeb] = useState(''); // honeypot anti-bots
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState(null); // { ticketId, destino }
  const [errMsg, setErrMsg] = useState('');

  useEffect(() => {
    const onOpen = (e) => {
      const detail = e?.detail || {};
      setCategoria(detail.categoria || 'soporte');
      setAsunto(detail.asunto || '');
      setMensaje(detail.mensaje || '');
      setNombre((prev) => prev || usuario?.nombre || '');
      setCorreo((prev) => prev || usuario?.email || '');
      setResultado(null);
      setErrMsg('');
      setAbierto(true);
    };
    window.addEventListener('gestek:abrir-soporte', onOpen);
    return () => window.removeEventListener('gestek:abrir-soporte', onOpen);
  }, [usuario]);

  useEffect(() => {
    if (!abierto) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setAbierto(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [abierto]);

  const enviar = async (e) => {
    e.preventDefault();
    if (!correo.trim() || !mensaje.trim()) {
      setErrMsg('Escribe tu correo y el detalle de tu solicitud.');
      return;
    }
    setEnviando(true);
    setErrMsg('');
    try {
      const rutaActual = typeof window !== 'undefined'
        ? `${window.location.pathname}${window.location.search}`
        : '';
      const { data } = await client.post('/soporte/solicitudes', {
        categoria,
        nombre: nombre.trim() || usuario?.nombre || 'Usuario Gestek',
        correo: correo.trim(),
        asunto: asunto.trim() || `Solicitud (${categoria})`,
        mensaje: mensaje.trim(),
        ruta: rutaActual,
        web,
      });
      const ticketId = data?.ticket_id || `SOL-${Date.now().toString().slice(-6)}`;
      setResultado({ ticketId, destino: data?.destino || 'gestek02@gmail.com' });
      success(`Solicitud ${ticketId} enviada al equipo de soporte.`);
    } catch (err) {
      const msg = err?.response?.data?.error || err?.message || 'No pudimos enviar el correo ahora.';
      setErrMsg(msg);
      toastErr(msg);
    } finally {
      setEnviando(false);
    }
  };

  if (!abierto || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[10020] flex items-center justify-center p-4 bg-[#111218]/55 backdrop-blur-md"
      onClick={() => setAbierto(false)}
      role="dialog"
      aria-modal="true"
      aria-labelledby="soporte-modal-titulo"
      data-testid="soporte-modal"
    >
      <div
        className="w-full max-w-[620px] max-h-[90vh] overflow-y-auto rounded-[28px] bg-surface text-text-1 p-6 sm:p-7 border border-border-2 shadow-2xl gk-drop-panel"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="gk-eyebrow">GESTEK · BUZÓN DE SOPORTE</p>
            <h2 id="soporte-modal-titulo" className="gk-display text-[28px] sm:text-[32px] text-text-1 mt-1">
              ¿En qué te podemos ayudar?
            </h2>
            <p className="text-[15px] text-text-2 mt-1">
              Tu solicitud llega directo a nuestro correo de soporte para atenderte lo antes posible.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAbierto(false)}
            aria-label="Cerrar buzón"
            className="w-10 h-10 rounded-full bg-surface-2 hover:bg-surface-3 flex items-center justify-center text-xl text-text-1 shrink-0 transition-colors"
          >
            ×
          </button>
        </div>

        {resultado ? (
          <div className="mt-5">
            <EstadoAnimado
              tipo="exito"
              compacto
              titulo={`Solicitud recibida (${resultado.ticketId})`}
              descripcion={`Enviamos tu mensaje a ${resultado.destino} y responderemos a ${correo}.`}
              accionLabel="Cerrar"
              onAccion={() => setAbierto(false)}
            />
          </div>
        ) : enviando ? (
          <div className="mt-5">
            <EstadoAnimado tipo="cargando" compacto titulo="Enviando tu solicitud por correo…" />
          </div>
        ) : (
          <form onSubmit={enviar} className="mt-5 space-y-4">
            {/* Categoría */}
            <div>
              <span className="block text-[13px] font-semibold uppercase tracking-wider text-text-2 mb-2">
                Tipo de solicitud
              </span>
              <div className="grid grid-cols-2 gap-2.5">
                {CATEGORIAS.map((c) => {
                  const act = categoria === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => setCategoria(c.id)}
                      className={`text-left rounded-[16px] px-3.5 py-2.5 border transition-all cristal-press ${
                        act
                          ? 'bg-[#FFF5D4] dark:bg-[#FFDB65]/15 border-[#D6A526] text-text-1 shadow-sm'
                          : 'bg-surface-2/60 border-border hover:border-border-2 text-text-2'
                      }`}
                    >
                      <strong className="block text-[14.5px] font-semibold text-text-1">{c.label}</strong>
                      <small className="block text-[12.5px] text-text-2 mt-0.5">{c.desc}</small>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="field">
                <label className="label">Tu nombre</label>
                <input
                  type="text"
                  value={nombre}
                  onChange={(e) => setNombre(e.target.value)}
                  placeholder="Ej. María Gómez"
                  className="input"
                />
              </div>
              <div className="field">
                <label className="label">Correo de respuesta *</label>
                <input
                  type="email"
                  required
                  value={correo}
                  onChange={(e) => setCorreo(e.target.value)}
                  placeholder="tu@correo.com"
                  className="input"
                />
              </div>
            </div>

            <div className="field">
              <label className="label">Asunto</label>
              <input
                type="text"
                value={asunto}
                onChange={(e) => setAsunto(e.target.value)}
                placeholder="Resumen corto de tu solicitud"
                className="input"
              />
            </div>

            <div className="field">
              <label className="label">Cuéntanos los detalles *</label>
              <textarea
                required
                rows={4}
                value={mensaje}
                onChange={(e) => setMensaje(e.target.value)}
                placeholder="Describe qué necesitas, el evento o el paso donde ocurrió…"
                className="input resize-none"
              />
            </div>

            {/* Campo trampa oculto para bots */}
            <input
              type="text"
              name="web"
              value={web}
              onChange={(e) => setWeb(e.target.value)}
              tabIndex={-1}
              autoComplete="off"
              className="hidden"
              aria-hidden="true"
            />

            {errMsg && (
              <div className="rounded-2xl border border-danger/35 bg-danger/10 px-4 py-3 text-[14px] text-danger gk-error-shake flex items-center justify-between gap-3 flex-wrap">
                <span>{errMsg}</span>
                <a
                  href={`mailto:gestek02@gmail.com?subject=${encodeURIComponent(asunto || 'Soporte Gestek')}&body=${encodeURIComponent(mensaje)}`}
                  className="font-semibold underline shrink-0"
                >
                  Abrir cliente de correo
                </a>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 pt-2 flex-wrap">
              <span className="text-[13px] text-text-3">
                También puedes escribirnos a <strong className="text-text-2">gestek02@gmail.com</strong>
              </span>
              <div className="flex items-center gap-2.5">
                <button type="button" onClick={() => setAbierto(false)} className="gk-btn">
                  Cancelar
                </button>
                <button type="submit" className="gk-btn gk-btn-primary">
                  Enviar solicitud
                </button>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body,
  );
}
