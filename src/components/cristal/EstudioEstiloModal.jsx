/* src/components/cristal/EstudioEstiloModal.jsx — Selector interactivo de Estilo (Cristal / Ranura / Editorial).
 *
 * Replica el diálogo `styleDialog()` de `Gestek-Recorrido.html`:
 *   - Vista previa viva sobre fotografía ("Una noche en vivo" + botones Mi pase / Ver mi cadena)
 *   - Selector de Tipografía (Sistema · Bahnschrift · Georgia)
 *   - Selector de Botones (Cristal · Ranura · Sólido)
 *   - Selector de Entrada de pantalla (Deslizar · Acercar · Aparecer · Sin animación)
 *   - Enlace a la comparativa completa (/estilos) */

import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import {
  useDesignStyle,
  DESIGN_OPTIONS,
} from '../../context/DesignStyleContext.jsx';

export default function EstudioEstiloModal() {
  const { design, setOption, modalAbierto, closeStyleModal } = useDesignStyle();
  const { token } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!modalAbierto) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') closeStyleModal(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modalAbierto, closeStyleModal]);

  if (!modalAbierto || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#11111c]/55 backdrop-blur-md"
      onClick={closeStyleModal}
      role="dialog"
      aria-modal="true"
      aria-labelledby="estilo-dialog-title"
      data-testid="estudio-estilo-modal"
    >
      <div
        className="w-full max-w-[540px] max-h-[92dvh] overflow-y-auto rounded-[26px] bg-surface text-text-1 p-6 shadow-2xl border border-border-2 gk-drop-panel"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 mb-2">
          <span className="text-xs font-bold uppercase tracking-[0.12em] text-text-2">
            Personalizar interfaz
          </span>
          <button
            type="button"
            onClick={closeStyleModal}
            aria-label="Cerrar"
            className="w-9 h-9 rounded-full bg-surface-2 hover:bg-surface-3 flex items-center justify-center text-lg font-semibold text-text-1 transition-colors"
          >
            ×
          </button>
        </div>

        <h2 id="estilo-dialog-title" className="gk-display text-[28px] text-text-1 mb-4">
          Estilo de Gestek
        </h2>

        {/* Vista previa fotográfica viva */}
        <div
          className="relative min-h-[178px] rounded-[20px] overflow-hidden p-5 flex flex-col justify-end gap-3.5 mb-5"
          style={{
            backgroundImage:
              'linear-gradient(100deg, rgba(11,17,32,0.72), rgba(11,17,32,0.22)), url("/destacados/festech/02-espinal-escenario.webp")',
            backgroundSize: 'cover',
            backgroundPosition: 'center',
          }}
        >
          <div className="gk-display text-[32px] text-white leading-tight">
            Una noche en vivo
          </div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <button
              type="button"
              onClick={() => { closeStyleModal(); navigate('/mis-boletas'); }}
              className="gk-btn gk-btn-primary !min-h-[38px] !px-4 !py-2 !text-sm"
            >
              Mi pase
            </button>
            <button
              type="button"
              onClick={() => { closeStyleModal(); navigate('/mi-cadena'); }}
              className="gk-btn !min-h-[38px] !px-4 !py-2 !text-sm"
              style={
                design.material === 'glass'
                  ? {
                      background: 'linear-gradient(125deg, rgba(255,255,255,0.26), rgba(255,255,255,0.10))',
                      color: '#FFFFFF',
                      borderColor: 'rgba(255,255,255,0.45)',
                      backdropFilter: 'blur(22px)',
                    }
                  : undefined
              }
            >
              Ver mi cadena
            </button>
          </div>
        </div>

        {/* Tipografía de los títulos */}
        <div className="mb-4">
          <h3 className="text-[16px] font-semibold text-text-1 mb-2">Tipografía de los títulos</h3>
          <div className="flex flex-wrap gap-2">
            {DESIGN_OPTIONS.font.map((opt) => {
              const active = design.font === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setOption('font', opt.value)}
                  className={`px-3.5 py-2.5 rounded-xl text-[14px] font-medium transition-colors ${
                    active
                      ? 'bg-[#1c1c21] text-white dark:bg-[#FFDB65] dark:text-[#141417] font-semibold'
                      : 'bg-surface-2 text-text-2 hover:text-text-1'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Botones (Cristal / Ranura / Sólido) */}
        <div className="mb-4">
          <h3 className="text-[16px] font-semibold text-text-1 mb-2">Botones y modelación</h3>
          <div className="flex flex-wrap gap-2">
            {DESIGN_OPTIONS.material.map((opt) => {
              const active = design.material === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setOption('material', opt.value)}
                  className={`px-3.5 py-2.5 rounded-xl text-[14px] font-medium transition-colors ${
                    active
                      ? 'bg-[#1c1c21] text-white dark:bg-[#FFDB65] dark:text-[#141417] font-semibold'
                      : 'bg-surface-2 text-text-2 hover:text-text-1'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Entrada de pantalla */}
        <div className="mb-6">
          <h3 className="text-[16px] font-semibold text-text-1 mb-2">Entrada de pantalla</h3>
          <div className="flex flex-wrap gap-2">
            {DESIGN_OPTIONS.motion.map((opt) => {
              const active = design.motion === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setOption('motion', opt.value)}
                  className={`px-3.5 py-2.5 rounded-xl text-[14px] font-medium transition-colors ${
                    active
                      ? 'bg-[#1c1c21] text-white dark:bg-[#FFDB65] dark:text-[#141417] font-semibold'
                      : 'bg-surface-2 text-text-2 hover:text-text-1'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap pt-2 border-t border-border">
          <button
            type="button"
            onClick={closeStyleModal}
            className="gk-btn gk-btn-primary"
          >
            Ver en esta pantalla
          </button>
          <button
            type="button"
            onClick={() => {
              closeStyleModal();
              navigate(token ? '/app/estilos' : '/estilos');
            }}
            className="gk-btn"
          >
            Comparar las tres
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
