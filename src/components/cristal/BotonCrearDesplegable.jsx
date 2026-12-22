/* src/components/cristal/BotonCrearDesplegable.jsx — Botón circular "+" que despliega "Crear evento" (CU02 / Boton-crear.gif).
 *
 * Mide 48×48px en reposo, rota el "+" 90° y revela la etiqueta en 380ms sin desplazar
 * el botón vecino ("Mi cadena"). En táctil muestra la etiqueta desde el inicio. */

import { Link } from 'react-router-dom';

export default function BotonCrearDesplegable({
  to = '/eventos/nuevo',
  label = 'Crear evento',
  onClick = null,
}) {
  const inner = (
    <>
      <span className="gk-unfold-label">{label}</span>
      <svg
        className="gk-unfold-icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        aria-hidden="true"
      >
        <path d="M12 4v16M4 12h16" />
      </svg>
    </>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-label={label}
        className="gk-unfold"
        data-testid="boton-crear-desplegable"
      >
        {inner}
      </button>
    );
  }

  return (
    <Link
      to={to}
      aria-label={label}
      className="gk-unfold"
      data-testid="boton-crear-desplegable"
    >
      {inner}
    </Link>
  );
}
