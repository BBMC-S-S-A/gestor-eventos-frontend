/* src/pages/events/workspace/asistentes/TarjetaQrOverlay.jsx
 * Overlay animado de Tarjeta QR marca blanca que aparece al validar un asistente
 * (por cámara QR o manilla Web NFC) mostrando su foto, rol, empresa y redes sin login. */
import { useEffect } from 'react';
import GestekEstadoAnimado from '../../../../components/ui/GestekEstadoAnimado.jsx';

export default function TarjetaQrOverlay({ abierto, ticket, perfilQr, estado = 'hecho', mensaje = '', onCerrar }) {
  useEffect(() => {
    if (!abierto) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') onCerrar?.(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [abierto, onCerrar]);

  if (!abierto || !ticket) return null;

  const nombre = perfilQr?.nombre_publico || ticket.nombre || 'Asistente';
  const color = perfilQr?.tema_color || '#14644E';
  const enlaces = Array.isArray(perfilQr?.enlaces) ? perfilQr.enlaces : [];

  return (
    <div
      className="fixed inset-0 z-[10050] flex items-center justify-center bg-black/55 backdrop-blur-md p-4 animate-[fadeIn_0.18s_ease_both]"
      role="dialog"
      aria-modal="true"
      aria-label="Tarjeta QR validada"
      onClick={onCerrar}
    >
      <div
        className="w-full max-w-md rounded-[28px] border border-border bg-surface shadow-[0_28px_70px_rgba(0,0,0,0.45)] overflow-hidden animate-[fadeUp_0.24s_ease_both]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera de color de la tarjeta */}
        <div
          className="px-6 py-5 text-white flex items-center justify-between gap-3"
          style={{ background: `linear-gradient(135deg, ${color}, #141722)` }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center overflow-hidden shrink-0">
              {perfilQr?.avatar_url ? (
                <img src={perfilQr.avatar_url} alt={nombre} className="w-full h-full object-cover" />
              ) : (
                <span className="text-lg font-bold">{nombre.slice(0, 1).toUpperCase()}</span>
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-wider text-white/75 font-semibold">
                Tarjeta QR verificada
              </p>
              <h3 className="text-[18px] font-bold truncate">{nombre}</h3>
              {(perfilQr?.cargo || perfilQr?.empresa) && (
                <p className="text-[13px] text-white/85 truncate">
                  {[perfilQr?.cargo, perfilQr?.empresa].filter(Boolean).join(' en ')}
                </p>
              )}
            </div>
          </div>
          <GestekEstadoAnimado estado={estado} size={44} />
        </div>

        <div className="p-6 space-y-4">
          {mensaje && (
            <p className="rounded-2xl border border-border bg-surface-2 px-4 py-2.5 text-[14px] font-medium text-text-1">
              {mensaje}
            </p>
          )}

          <div className="grid grid-cols-2 gap-2.5 text-[13px]">
            <div className="rounded-2xl border border-border bg-surface-2/60 px-3.5 py-2.5">
              <span className="block text-[11px] uppercase tracking-wider text-text-3">Código</span>
              <span className="font-mono font-bold text-text-1">{ticket.codigo}</span>
            </div>
            <div className="rounded-2xl border border-border bg-surface-2/60 px-3.5 py-2.5">
              <span className="block text-[11px] uppercase tracking-wider text-text-3">Boleta</span>
              <span className="font-semibold text-text-1 truncate block">{ticket.tipo_nombre || ticket.estado || 'General'}</span>
            </div>
          </div>

          {perfilQr?.bio && (
            <p className="text-[14px] text-text-2 leading-relaxed">{perfilQr.bio}</p>
          )}

          {(perfilQr?.email_publico || perfilQr?.telefono || enlaces.length > 0) && (
            <div className="space-y-2 pt-1">
              <p className="text-[11px] font-bold uppercase tracking-wider text-text-3">Contacto compartido</p>
              <div className="flex flex-wrap gap-2">
                {perfilQr?.email_publico && (
                  <a
                    href={`mailto:${perfilQr.email_publico}`}
                    className="rounded-full border border-border bg-surface-2 px-3 py-1 text-[12.5px] font-medium text-text-1 hover:bg-surface-3"
                  >
                    {perfilQr.email_publico}
                  </a>
                )}
                {perfilQr?.telefono && (
                  <a
                    href={`tel:${perfilQr.telefono}`}
                    className="rounded-full border border-border bg-surface-2 px-3 py-1 text-[12.5px] font-medium text-text-1 hover:bg-surface-3"
                  >
                    {perfilQr.telefono}
                  </a>
                )}
                {enlaces.map((e, idx) => (
                  <a
                    key={`${e.url}-${idx}`}
                    href={e.url}
                    target="_blank"
                    rel="noreferrer"
                    className="rounded-full border border-[#D6A526]/45 bg-[#FFDB65]/15 px-3 py-1 text-[12.5px] font-semibold text-text-1 hover:bg-[#FFDB65]/25"
                  >
                    {e.etiqueta || e.tipo || 'Enlace'}
                  </a>
                ))}
              </div>
            </div>
          )}

          <div className="pt-2 flex justify-end">
            <button
              type="button"
              onClick={onCerrar}
              className="btn-primary rounded-full px-5 py-2.5 text-[14px] font-semibold"
            >
              Seguir escaneando
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
