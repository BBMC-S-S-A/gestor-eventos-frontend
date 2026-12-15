/* src/components/ui/EstadoAnimado.jsx — Estados animados Cristal A (Carga, Éxito, Error, Vacío). */

import GLoader from './GLoader.jsx';

export default function EstadoAnimado({
  tipo = 'cargando', // 'cargando' | 'exito' | 'error' | 'vacio'
  titulo = '',
  descripcion = '',
  accionLabel = '',
  onAccion = null,
  mostrarSoporte = false,
  compacto = false,
}) {
  const pad = compacto ? 'py-8 px-5' : 'py-14 px-6';

  if (tipo === 'cargando') {
    return (
      <div className={`gk-sheet ${pad} flex flex-col items-center justify-center text-center space-y-5`}>
        <GLoader size={compacto ? 'md' : 'lg'} message={titulo || 'Cargando módulo…'} />
        {!compacto && (
          <div className="w-full max-w-lg grid grid-cols-3 gap-3 pt-2">
            <div className="skeleton h-16 rounded-2xl" />
            <div className="skeleton h-16 rounded-2xl" />
            <div className="skeleton h-16 rounded-2xl" />
          </div>
        )}
      </div>
    );
  }

  if (tipo === 'exito') {
    return (
      <div className={`gk-sheet ${pad} flex flex-col items-center justify-center text-center animate-[fadeUp_0.3s_cubic-bezier(0.16,1,0.3,1)_both]`}>
        <div className="w-16 h-16 rounded-full bg-[#14644E]/12 dark:bg-[#39D38C]/18 border border-[#14644E]/25 flex items-center justify-center text-[#14644E] dark:text-[#6EE2AC] gk-pop-ring">
          <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
            <path className="gk-check-path" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h3 className="gk-display text-[24px] text-text-1 mt-4">{titulo || 'Acción completada'}</h3>
        {descripcion && <p className="text-[15px] text-text-2 mt-1.5 max-w-md">{descripcion}</p>}
        {accionLabel && onAccion && (
          <button type="button" onClick={onAccion} className="gk-btn gk-btn-primary mt-5">
            {accionLabel}
          </button>
        )}
      </div>
    );
  }

  if (tipo === 'error') {
    return (
      <div className={`gk-sheet ${pad} flex flex-col items-center justify-center text-center gk-error-shake`}>
        <div className="w-16 h-16 rounded-full bg-[#9D3432]/12 dark:bg-[#D9705E]/18 border border-[#9D3432]/25 flex items-center justify-center text-[#9D3432] dark:text-[#F0A396] gk-pop-ring">
          <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round">
            <path d="M15 9l-6 6M9 9l6 6" />
          </svg>
        </div>
        <h3 className="gk-display text-[24px] text-text-1 mt-4">{titulo || 'Algo salió mal'}</h3>
        {descripcion && <p className="text-[15px] text-text-2 mt-1.5 max-w-md">{descripcion}</p>}
        <div className="flex items-center justify-center gap-3 flex-wrap mt-5">
          {accionLabel && onAccion && (
            <button type="button" onClick={onAccion} className="gk-btn gk-btn-primary">
              {accionLabel}
            </button>
          )}
          {mostrarSoporte && (
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('gestek:abrir-soporte', { detail: { asunto: titulo || 'Incidencia en panel' } }))}
              className="gk-btn"
            >
              Contactar soporte
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`gk-sheet ${pad} flex flex-col items-center justify-center text-center animate-[fadeUp_0.3s_cubic-bezier(0.16,1,0.3,1)_both]`}>
      <div className="w-14 h-14 rounded-2xl bg-[#FFDB65]/22 border border-[#E0B12B]/30 flex items-center justify-center text-[#715912] dark:text-[#FFE48A]">
        <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z" />
        </svg>
      </div>
      <h3 className="gk-display text-[22px] text-text-1 mt-4">{titulo || 'Aún no hay elementos aquí'}</h3>
      {descripcion && <p className="text-[15px] text-text-2 mt-1.5 max-w-md">{descripcion}</p>}
      {accionLabel && onAccion && (
        <button type="button" onClick={onAccion} className="gk-btn gk-btn-primary mt-5">
          {accionLabel}
        </button>
      )}
    </div>
  );
}
