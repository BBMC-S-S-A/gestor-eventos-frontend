import { forwardRef } from 'react';

/* Botón de sólo icono (UI-10).

   `label` es obligatorio: un icono sin nombre es un botón mudo para el lector
   de pantalla, y era lo más repetido en la auditoría («Acciones», «Ver
   detalle» y el ⋯ de cada fila no tenían texto). Se usa como `aria-label` y
   como `title`, así que con ratón también sale el nombre.

   Mide 40 px con ratón y 44 px con el dedo (`pointer: coarse`, en index.css).
   Si sólo cabe uno más pequeño, `tamano="sm"` da 32 px con ratón; con el dedo
   sigue en 44 px, que es lo que importa. */
const VARIANTES = {
  ghost    : 'text-text-2 hover:text-text-1 hover:bg-surface-2',
  secondary: 'bg-surface-2 text-text-1 border border-border hover:bg-surface-3',
  primary  : 'bg-primary text-on-primary hover:bg-primary-dark',
  danger   : 'text-danger hover:bg-danger/10',
};
const TAMANOS = { sm: 'w-8 h-8', md: 'w-10 h-10', lg: 'w-11 h-11' };

const IconButton = forwardRef(function IconButton(
  { label, children, variante = 'ghost', tamano = 'md', className = '', type = 'button', ...resto },
  ref,
) {
  if (import.meta.env?.DEV && !label) {
    console.warn('[IconButton] falta `label`: el botón no tiene nombre accesible.');
  }
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={resto.title ?? label}
      className={`boton-icono ${TAMANOS[tamano] || TAMANOS.md} ${VARIANTES[variante] || VARIANTES.ghost} ${className}`}
      {...resto}
    >
      {children}
    </button>
  );
});

export default IconButton;
