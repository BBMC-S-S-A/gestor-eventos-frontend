/* src/components/ui/PerspectiveSwitcher.jsx — Selector de perspectiva de cristal (CU04).
 * Permite cambiar entre los 6 shells operativos del mismo evento y copiar el
 * enlace directo compartible (`/e/:slug/puerta`, `/e/:slug/cocina`, etc.). */

import { useState, useRef, useEffect } from 'react';
import { PERSPECTIVAS_EVENTO } from '../../app/navigation.config.js';

export default function PerspectiveSwitcher({
  actual = 'admin',
  disponibles = [],
  slug = '',
  onChange,
  onCopyLink,
}) {
  const [abierto, setAbierto] = useState(false);
  const [copiado, setCopiado] = useState(null);
  const ref = useRef(null);

  const infoActual = PERSPECTIVAS_EVENTO[actual] || PERSPECTIVAS_EVENTO.admin;

  useEffect(() => {
    if (!abierto) return;
    const onDocClick = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setAbierto(false);
    };
    const onEsc = (e) => { if (e.key === 'Escape') setAbierto(false); };
    document.addEventListener('mousedown', onDocClick);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDocClick);
      document.removeEventListener('keydown', onEsc);
    };
  }, [abierto]);

  const copiarEnlace = (p, e) => {
    e.stopPropagation();
    if (!slug) return;
    const url = `${window.location.origin}${p.rutaDirecta(slug)}`;
    /* En contextos HTTP sin permiso de portapapeles puede rechazarse; el usuario igual ve el enlace. */
    navigator.clipboard?.writeText(url).catch(() => { /* portapapeles no disponible */ });
    setCopiado(p.id);
    window.setTimeout(() => setCopiado(null), 1800);
    if (onCopyLink) onCopyLink(url, p);
  };

  return (
    <div ref={ref} className="relative inline-block" data-testid="perspective-switcher">
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        aria-expanded={abierto}
        aria-haspopup="listbox"
        className="cristal-glass cristal-press cristal-touch inline-flex items-center gap-2 rounded-2xl px-3.5 py-2 text-[13px] font-semibold text-text-1"
      >
        <span className="inline-block h-2 w-2 rounded-full bg-[#FFDB65] ring-2 ring-[#FFDB65]/40" />
        <span className="truncate max-w-[170px]">{infoActual.label}</span>
        <svg className={`w-4 h-4 text-text-2 transition-transform ${abierto ? 'rotate-180' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6" />
        </svg>
      </button>

      {abierto && (
        <div
          role="listbox"
          className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-3xl border border-border-2 bg-surface shadow-[0_24px_64px_rgba(0,0,0,0.65)] p-2.5 z-50"
        >
          <div className="px-3 py-1.5 text-[12px] font-medium text-text-2">
            Perspectiva dentro del evento
          </div>
          <div className="flex flex-col gap-1">
            {disponibles.map((p) => {
              const activo = p.id === actual;
              return (
                <div
                  key={p.id}
                  role="option"
                  aria-selected={activo}
                  onClick={() => { setAbierto(false); if (onChange) onChange(p.id); }}
                  className={`cristal-press flex cursor-pointer items-start justify-between gap-2 rounded-2xl px-3 py-2.5 text-left ${
                    activo ? 'bg-accent/20 text-text-1' : 'hover:bg-surface-2/70 text-text-1'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 text-[14px] font-semibold leading-snug">
                      <span>{p.label}</span>
                      {activo && (
                        <span className="rounded-full bg-[#14644E] px-2 py-0.5 text-[11px] font-medium text-white">
                          Activa
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[12px] leading-snug text-text-2">
                      {p.descripcion}
                    </p>
                  </div>
                  {slug && p.id !== 'admin' && (
                    <button
                      type="button"
                      onClick={(e) => copiarEnlace(p, e)}
                      title={`Copiar enlace directo ${p.rutaDirecta(slug)}`}
                      className="shrink-0 rounded-xl border border-border-1 bg-surface px-2 py-1 text-[12px] font-medium text-text-2 hover:text-text-1"
                    >
                      {copiado === p.id ? 'Copiado' : 'Enlace'}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
