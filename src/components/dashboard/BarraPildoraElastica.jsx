/* src/components/dashboard/BarraPildoraElastica.jsx
 * Barra de pestañas con píldora deslizante elástica inspirada en transiciones
 * asimétricas (transform + width con curvas suaves) y soporte de color por evento. */

import { useLayoutEffect, useRef, useState } from 'react';

export default function BarraPildoraElastica({
  items = [],
  activoId,
  onChange,
  acento = '',
  textoAcento = '',
  ariaLabel = 'Secciones',
  className = '',
  size = 'md',
}) {
  const contenedorRef = useRef(null);
  const botonesRef = useRef(new Map());
  const [indicador, setIndicador] = useState({ left: 0, width: 0, listo: false });

  useLayoutEffect(() => {
    const medir = () => {
      const btn = botonesRef.current.get(activoId);
      const cont = contenedorRef.current;
      if (!btn || !cont) {
        setIndicador((prev) => ({ ...prev, listo: false }));
        return;
      }
      setIndicador({
        left: btn.offsetLeft,
        width: btn.offsetWidth,
        listo: true,
      });
    };

    medir();
    let ro = null;
    if (typeof ResizeObserver !== 'undefined' && contenedorRef.current) {
      ro = new ResizeObserver(medir);
      ro.observe(contenedorRef.current);
    }
    window.addEventListener('resize', medir);
    return () => {
      window.removeEventListener('resize', medir);
      ro?.disconnect();
    };
  }, [activoId, items]);

  const pad = size === 'sm' ? 'px-3 py-1.5 text-[13px]' : 'px-4 py-2 text-[14.5px]';
  const usaColorMarca = Boolean(acento);

  return (
    <div className={`max-w-full overflow-x-auto no-scrollbar ${className}`}>
      <div
        ref={contenedorRef}
        role="tablist"
        aria-label={ariaLabel}
        className="relative inline-flex items-center gap-1 rounded-full border border-border bg-surface/85 p-1 backdrop-blur-md"
      >
        {/* Píldora elástica activa */}
        {indicador.listo && (
          <span
            aria-hidden="true"
            className={`absolute top-1 bottom-1 left-0 rounded-full shadow-sm pointer-events-none ${
              usaColorMarca ? '' : 'bg-[#141417] dark:bg-[#FFDB65]'
            }`}
            style={{
              width: `${indicador.width}px`,
              transform: `translateX(${indicador.left}px)`,
              backgroundColor: usaColorMarca ? acento : undefined,
              transition:
                'transform 360ms cubic-bezier(0.22, 1, 0.36, 1), width 460ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />
        )}

        {items.map((item) => {
          const activo = item.id === activoId;
          return (
            <button
              key={item.id}
              ref={(el) => {
                if (el) botonesRef.current.set(item.id, el);
                else botonesRef.current.delete(item.id);
              }}
              type="button"
              role="tab"
              aria-selected={activo}
              onClick={() => onChange?.(item.id)}
              style={activo && usaColorMarca ? { color: textoAcento || '#141417' } : undefined}
              className={`relative z-10 shrink-0 whitespace-nowrap rounded-full font-semibold transition-colors duration-200 ${pad} ${
                activo
                  ? (usaColorMarca ? '' : 'text-white dark:text-[#141417]')
                  : 'text-text-2 hover:text-text-1'
              }`}
            >
              <span>{item.label}</span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span
                  className={`ml-1.5 inline-flex items-center justify-center rounded-full px-1.5 py-0.2 text-[11px] font-bold tabular-nums ${
                    activo
                      ? 'bg-black/15 text-current'
                      : 'bg-surface-2 text-text-2'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
