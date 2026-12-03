import { useEffect } from 'react';

/* «Tienes cambios sin guardar» (lo usa el editor en L1-E).

   Sólo aparece cuando hay algo que guardar. Va fija abajo, por encima de la
   barra de navegación del móvil y del área segura del iPhone, y mientras hay
   cambios el navegador pide confirmación antes de cerrar o recargar
   (`beforeunload`). Para la navegación dentro de la app, la pantalla que la
   use decide (react-router no expone `useBlocker` con BrowserRouter). */
export function useAvisoAlSalir(activo) {
  useEffect(() => {
    if (!activo) return undefined;
    const alSalir = (e) => {
      e.preventDefault();
      e.returnValue = ''; // Chrome < 119 la necesita para mostrar el aviso.
      return '';
    };
    window.addEventListener('beforeunload', alSalir);
    return () => window.removeEventListener('beforeunload', alSalir);
  }, [activo]);
}

export default function SaveBar({
  sucio,
  guardando = false,
  onGuardar,
  onDescartar,
  mensaje = 'Tienes cambios sin guardar',
  textoGuardar = 'Guardar cambios',
  avisarAlSalir = true,
  className = '',
}) {
  useAvisoAlSalir(avisarAlSalir && sucio);
  const visible = sucio || guardando;
  const texto = guardando ? 'Guardando…' : mensaje;
  // La región viva se queda montada aunque no haya cambios (vacía): si
  // naciera junto con el texto, el primer «Tienes cambios sin guardar» no
  // siempre se anunciaba.
  const anuncio = (
    <p className="sr-only" role="status" aria-live="polite">{visible ? texto : ''}</p>
  );
  if (!visible) return anuncio;
  return (
    <>
    {anuncio}
    <div
      role="region"
      aria-label="Cambios sin guardar"
      className={`fixed inset-x-0 bottom-0 z-40 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pointer-events-none ${className}`}
    >
      <div className="pointer-events-auto mx-auto max-w-3xl card-glass flex flex-wrap items-center gap-3 px-4 py-3 shadow-card-hover">
        <p className="flex items-center gap-2 text-sm font-medium text-text-1 mr-auto">
          <span className="w-2 h-2 rounded-full bg-warning shrink-0" aria-hidden="true" />
          {texto}
        </p>
        {onDescartar && (
          <button type="button" className="btn-ghost btn-sm" onClick={onDescartar} disabled={guardando}>Descartar</button>
        )}
        <button type="button" className="btn-primary btn-sm" onClick={onGuardar} disabled={guardando} aria-busy={guardando || undefined}>
          {guardando ? 'Guardando…' : textoGuardar}
        </button>
      </div>
    </div>
    </>
  );
}
