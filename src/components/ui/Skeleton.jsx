/* Esqueletos de carga: guardan el sitio de lo que va a llegar para que la
   pantalla no salte cuando llega.

   Son decorativos (`aria-hidden`). Quien los agrupa anuncia la carga una sola
   vez con <SkeletonGrupo>, que pone `aria-busy` y un «Cargando…» para lector
   de pantalla. */
export default function Skeleton({ className = 'h-4 w-full', redondo = false }) {
  return <div aria-hidden="true" className={`skeleton ${redondo ? '!rounded-full' : ''} ${className}`} />;
}

export function SkeletonTexto({ lineas = 3, className = '' }) {
  return (
    <div aria-hidden="true" className={`space-y-2 ${className}`}>
      {Array.from({ length: lineas }, (_, i) => (
        <div key={i} className="skeleton h-3.5" style={{ width: i === lineas - 1 && lineas > 1 ? '60%' : '100%' }} />
      ))}
    </div>
  );
}

export function SkeletonTarjeta({ className = '' }) {
  return (
    <div aria-hidden="true" className={`card p-5 space-y-4 ${className}`}>
      <div className="flex items-center gap-3">
        <div className="skeleton !rounded-full w-10 h-10 shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="skeleton h-3.5 w-1/2" />
          <div className="skeleton h-3 w-1/3" />
        </div>
      </div>
      <SkeletonTexto lineas={2} />
    </div>
  );
}

export function SkeletonGrupo({ etiqueta = 'Cargando…', children, className = '' }) {
  return (
    <div role="status" aria-busy="true" className={className}>
      <span className="sr-only">{etiqueta}</span>
      {children}
    </div>
  );
}
