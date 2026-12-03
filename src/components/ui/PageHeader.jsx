/* Cabecera de página: un único <h1>, descripción opcional y acciones.

   UI-11 encontró pantallas sin <h1> y otras con dos. Las acciones bajan a su
   propia fila en el móvil en vez de apretar el título a dos palabras por
   línea. `migas` es opcional y, si la barra superior ya muestra la ruta,
   no se pone (L1-D1 quita el breadcrumb doble).

   <PageHeader titulo="Mis eventos" descripcion="…" acciones={<button …/>} /> */
export default function PageHeader({ titulo, descripcion, antetitulo, migas, acciones, className = '', children }) {
  return (
    <header className={`flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-6 ${className}`}>
      <div className="min-w-0">
        {migas && <nav aria-label="Ruta" className="text-xs text-text-3 mb-1.5 truncate">{migas}</nav>}
        {antetitulo && <p className="etiqueta mb-1">{antetitulo}</p>}
        <h1 className="text-2xl sm:text-[28px] font-display font-bold tracking-tight text-text-1 leading-tight text-balance">
          {titulo}
        </h1>
        {descripcion && <p className="mt-1.5 text-sm sm:text-base text-text-2 max-w-2xl text-pretty">{descripcion}</p>}
        {children}
      </div>
      {acciones && <div className="flex flex-wrap items-center gap-2 shrink-0">{acciones}</div>}
    </header>
  );
}
