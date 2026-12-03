/* El tema de la página pública, al alcance de quien lo necesite.
 *
 * La página lo resuelve una vez (`temaDe` en src/lib/temaPagina.js) y lo
 * ofrece aquí; las piezas que viven dentro de los bloques —la tarjeta de
 * boletas, el botón de comprar— lo leen sin que haya que pasarlo por cada
 * `Preview`. Fuera de la página pública (el editor, las pruebas) no hay
 * proveedor y `useTema()` devuelve `null`: esas piezas se pintan con su aspecto
 * de siempre. */

import { createContext, useContext, useEffect, useRef, useState } from 'react';

export const TemaContext = createContext(null);
export const useTema = () => useContext(TemaContext);

/* Una sección con su animación de entrada. Con `revelar` (tema
   `animaciones.al_scroll`) la animación espera a que la sección entre en
   pantalla; sin IntersectionObserver se muestra de golpe, que es mejor que no
   mostrarla. */
export function CajaAnimada({ revelar, className = '', style, children, ...resto }) {
  const ref = useRef(null);
  const [visto, setVisto] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!revelar || !el) return undefined;
    if (typeof IntersectionObserver === 'undefined') { setVisto(true); return undefined; }
    const io = new IntersectionObserver((es) => {
      if (es.some(e => e.isIntersecting)) { setVisto(true); io.disconnect(); }
    }, { threshold: 0.08 });
    io.observe(el);
    return () => io.disconnect();
  }, [revelar]);
  return <div ref={ref} className={`${className}${revelar && visto ? ' gk-visible' : ''}`} style={style} {...resto}>{children}</div>;
}
