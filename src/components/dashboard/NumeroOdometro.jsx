/* src/components/dashboard/NumeroOdometro.jsx
 * Contador numérico fluido tipo odómetro (cubic ease-out) con números tabulares
 * y respeto a prefers-reduced-motion. */

import { useEffect, useRef, useState } from 'react';

export default function NumeroOdometro({
  valor = 0,
  prefijo = '',
  sufijo = '',
  locale = 'es-CO',
  duracion = 650,
  className = '',
}) {
  const esNumero = typeof valor === 'number' && Number.isFinite(valor);
  const target = esNumero ? valor : 0;
  const [mostrar, setMostrar] = useState(target);
  const previoRef = useRef(0);

  useEffect(() => {
    if (!esNumero) return undefined;
    const reducido = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducido || duracion <= 0) {
      previoRef.current = target;
      setMostrar(target);
      return undefined;
    }

    const desde = previoRef.current;
    if (desde === target) {
      setMostrar(target);
      return undefined;
    }

    let raf = 0;
    const inicio = performance.now();

    const tick = (ahora) => {
      const progreso = Math.min(1, (ahora - inicio) / duracion);
      const ease = 1 - Math.pow(1 - progreso, 3);
      const actual = Math.round(desde + (target - desde) * ease);
      setMostrar(actual);
      if (progreso < 1) {
        raf = window.requestAnimationFrame(tick);
      } else {
        previoRef.current = target;
      }
    };

    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [esNumero, target, duracion]);

  if (!esNumero) {
    return <span className={`tabular-nums ${className}`}>{String(valor ?? '')}</span>;
  }

  return (
    <span className={`tabular-nums inline-flex items-baseline gap-0.5 ${className}`}>
      {prefijo && <span className="opacity-70 text-[0.78em] font-semibold">{prefijo}</span>}
      <span>{mostrar.toLocaleString(locale)}</span>
      {sufijo && <span className="opacity-70 text-[0.78em] font-semibold">{sufijo}</span>}
    </span>
  );
}
