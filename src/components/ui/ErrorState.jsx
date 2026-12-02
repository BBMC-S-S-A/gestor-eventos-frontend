import { IconoEstado } from './StatusBadge.jsx';

/* Lo que se ve cuando una carga falla.

   Antes, una petición caída dejaba la pantalla en blanco, con ceros o con
   el spinner girando para siempre (Analítica, UI-13). Aquí siempre hay un
   texto humano y, si se pasa `onReintentar`, un botón para volver a pedir.
   `detalle` es para el código de error o el id de soporte, en pequeño.

   `role` es `status` por defecto: se anuncia sin interrumpir, y si una vista
   pinta varios a la vez (uno por tarjeta) no se pisan. Usa `role="alert"`
   sólo para el error principal de la vista, uno por pantalla. */
export default function ErrorState({
  titulo = 'No pudimos cargar esta información',
  descripcion = 'Revisa tu conexión e inténtalo de nuevo. Si sigue fallando, escríbenos.',
  detalle,
  onReintentar,
  reintentando = false,
  compacto = false,
  className = '',
  role = 'status',
}) {
  return (
    <div
      role={role}
      className={`flex flex-col items-center text-center rounded-2xl border estado-error ${compacto ? 'px-4 py-5 gap-2' : 'px-6 py-10 gap-3'} ${className}`}
    >
      <IconoEstado tono="error" className={compacto ? 'w-6 h-6' : 'w-8 h-8'} />
      <div>
        <p className="font-semibold text-text-1">{titulo}</p>
        {descripcion && <p className="mt-1 text-sm text-text-2 max-w-md">{descripcion}</p>}
        {detalle && <p className="mt-1 text-xs text-text-3 font-mono">{detalle}</p>}
      </div>
      {onReintentar && (
        <button type="button" className="btn-secondary btn-sm mt-1" onClick={onReintentar} disabled={reintentando} aria-busy={reintentando || undefined}>
          {reintentando ? 'Reintentando…' : 'Reintentar'}
        </button>
      )}
    </div>
  );
}
