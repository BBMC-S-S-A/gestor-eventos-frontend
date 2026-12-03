import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { ANCLA_CADENA } from '../../../lib/cadenaCasos.js';

/* «Casos de éxito», el apartado de la cadena 3D.

   Esta pieza es sólo la puerta: no pide la lista ni baja el código de la
   escena hasta que el apartado está cerca de la pantalla (800 px antes). Así
   el inicio no paga nada por la cadena si quien llega no baja. La escena
   (CSS 3D, sin librerías) vive en CadenaCasos3D.jsx y se carga diferida. */
const Escena = lazy(() => import('./CadenaCasos3D.jsx'));

export default function CadenaCasos({ className = '' }) {
  const ref = useRef(null);
  const [cerca, setCerca] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (typeof IntersectionObserver === 'undefined') { setCerca(true); return undefined; }
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setCerca(true); obs.disconnect(); } },
      { rootMargin: '800px 0px' });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <div ref={ref} id={ANCLA_CADENA} className={className} style={{ scrollMarginTop: 80 }}>
      {cerca && (
        <Suspense fallback={<div style={{ minHeight: 420 }} aria-hidden="true" />}>
          <Escena />
        </Suspense>
      )}
    </div>
  );
}
