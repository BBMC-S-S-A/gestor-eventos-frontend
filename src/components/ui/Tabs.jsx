import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { desbordeDe, scrollParaVer } from '../../lib/desborde.js';

/* Pestañas con desborde visible.

   Cuando no caben, la fila hace scroll horizontal y una máscara de degradado
   marca el lado por el que queda contenido (`data-desborde`, estilos en
   index.css → `.tabs-scroll`). Al cambiar de pestaña, la activa se desplaza
   hasta verse entera: en el móvil la pestaña elegida desde un enlace podía
   quedar fuera de la pantalla.

   Accesible como tablist: flechas izquierda/derecha, Inicio y Fin, y sólo la
   pestaña activa entra en el orden de tabulación.

   <Tabs etiqueta="Secciones" value={tab} onChange={setTab}
         items={[{ id: 'resumen', label: 'Resumen' }, { id: 'clientes', label: 'Clientes', badge: 12 }]} />

   Enlace con los paneles (tabpanel): pasa `idBase` y usa los mismos helpers
   para los ids, así la pestaña apunta a su panel (`aria-controls`) y el panel
   se nombra con su pestaña (`aria-labelledby`):

   <Tabs idBase="ev" … />
   <div role="tabpanel" id={idPanel('ev', 'resumen')} aria-labelledby={idPestana('ev', 'resumen')}>…</div>

   Con `idBase`, cada pestaña lleva `aria-controls={idPanel(idBase, id)}`;
   pinta el panel de la activa con ese id (los demás pueden no existir).
   Si un item trae `panel` (el id de su panel, cualquiera), ése manda. Sin
   `idBase` ni `panel` no hay `aria-controls` y los ids son internos.

   `badge` se lee tras una coma («Clientes, 12»), no pegado al nombre. */
export const idPestana = (idBase, id) => `${idBase}-tab-${id}`;
export const idPanel = (idBase, id) => `${idBase}-panel-${id}`;

export default function Tabs({ items = [], value, onChange, etiqueta = 'Pestañas', className = '', variante = 'subrayado', idBase }) {
  const fila = useRef(null);
  const interno = useId();
  const base = idBase || interno;
  const [desborde, setDesborde] = useState('ninguno');

  const medir = useCallback(() => {
    const el = fila.current;
    if (el) setDesborde(desbordeDe(el));
  }, []);

  useLayoutEffect(() => {
    medir();
    const el = fila.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, [medir, items.length]);

  // La activa, entera a la vista. Se mueve la fila y no la página: con
  // scrollIntoView el navegador también desplazaba la ventana en vertical.
  useEffect(() => {
    const el = fila.current;
    const activa = el?.querySelector('[aria-selected="true"]');
    if (!el || !activa) return;
    const destino = scrollParaVer(el, activa);
    if (destino !== el.scrollLeft) {
      const suave = !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      el.scrollTo?.({ left: destino, behavior: suave ? 'smooth' : 'auto' });
    }
  }, [value]);

  const alTeclado = (e) => {
    const i = items.findIndex(t => t.id === value);
    let j = null;
    if (e.key === 'ArrowRight') j = (i + 1) % items.length;
    else if (e.key === 'ArrowLeft') j = (i - 1 + items.length) % items.length;
    else if (e.key === 'Home') j = 0;
    else if (e.key === 'End') j = items.length - 1;
    if (j === null) return;
    e.preventDefault();
    let k = j;
    // Salta las deshabilitadas en la dirección de la tecla.
    const paso = e.key === 'ArrowLeft' || e.key === 'End' ? -1 : 1;
    for (let n = 0; n < items.length && items[k]?.disabled; n++) k = (k + paso + items.length) % items.length;
    if (items[k] && !items[k].disabled) {
      onChange?.(items[k].id);
      // Sin preventScroll el navegador desplazaba también la página en
      // vertical; el desplazamiento horizontal lo hace el efecto de arriba.
      document.getElementById(idPestana(base, items[k].id))?.focus({ preventScroll: true });
    }
  };

  const estilo = variante === 'pildora'
    ? (activa) => `rounded-full px-3.5 py-1.5 ${activa ? 'bg-surface-3 text-text-1' : 'text-text-2 hover:text-text-1 hover:bg-surface-2'}`
    : (activa) => `px-3 py-2.5 border-b-2 rounded-t-md ${activa ? 'border-primary text-text-1' : 'border-transparent text-text-2 hover:text-text-1 hover:border-border-2'}`;

  return (
    <div className={variante === 'subrayado' ? `border-b border-border ${className}` : className}>
      <div
        ref={fila}
        role="tablist"
        aria-label={etiqueta}
        data-desborde={desborde}
        onScroll={medir}
        onKeyDown={alTeclado}
        className="tabs-scroll"
      >
        {items.map(t => {
          const activa = t.id === value;
          return (
            <button
              key={t.id}
              id={idPestana(base, t.id)}
              type="button"
              role="tab"
              aria-selected={activa}
              aria-controls={t.panel ?? (idBase ? idPanel(idBase, t.id) : undefined)}
              tabIndex={activa ? 0 : -1}
              disabled={t.disabled}
              onClick={() => onChange?.(t.id)}
              className={`shrink-0 inline-flex items-center gap-2 text-sm font-medium whitespace-nowrap transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/60 disabled:opacity-40 ${estilo(activa)}`}
            >
              {t.icon}
              {t.label}
              {t.badge != null && t.badge !== '' && (
                <><span className="sr-only">, </span><span className="min-w-[20px] px-1.5 rounded-full bg-surface-2 border border-border text-xs leading-5 text-text-2 text-center">{t.badge}</span></>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
