/* El motor de animación de la landing inmersiva de un caso.

   Un solo IntersectionObserver (aparición y cifras que cuentan), un solo
   listener de scroll pasivo y un solo requestAnimationFrame (paralaje y
   cuentas). Todo se escribe directo en el DOM por atributos:

     [data-rev]        entra al verse (data-vista="1"); el escalonado va en --i
     [data-cuenta]     cuenta de 0 al número (data-n, data-d) al verse
     [data-par="k"]    se desplaza en Y a k veces su distancia al centro
     [data-parx="k"]   ídem en X (la banda del título)

   Con prefers-reduced-motion nada se anima: todo aparece ya y las cifras
   muestran su valor final. Si el navegador no tiene IntersectionObserver
   pasa lo mismo: contenido visible antes que bonito. */

import { useEffect } from 'react';
import { formatoNumero, numeroAnimado, sinMovimiento } from '../../../../lib/cadenaCasos.js';

const DURACION_CUENTA = 1500;

export function useEscena(raizRef, clave) {
  useEffect(() => {
    const raiz = raizRef.current;
    if (!raiz) return undefined;
    const quieto = sinMovimiento(window);
    const reveladores = [...raiz.querySelectorAll('[data-rev]')];
    const cuentas = [...raiz.querySelectorAll('[data-cuenta]')];
    const final = (el) => formatoNumero(Number(el.dataset.n), Number(el.dataset.d || 0));

    if (quieto || typeof IntersectionObserver === 'undefined') {
      reveladores.forEach(el => el.setAttribute('data-vista', '1'));
      cuentas.forEach(el => { el.textContent = final(el); });
      return undefined;
    }

    let raf = 0;
    const activas = [];
    const pars = [...raiz.querySelectorAll('[data-par], [data-parx]')];

    const paralaje = () => {
      const vh = window.innerHeight;
      for (const el of pars) {
        const r = el.parentElement.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) continue;
        const dy = r.top + r.height / 2 - vh / 2;
        const ky = Number(el.dataset.par || 0);
        const kx = Number(el.dataset.parx || 0);
        el.style.transform = `translate3d(${(-dy * kx).toFixed(1)}px, ${(-dy * ky).toFixed(1)}px, 0)`;
      }
    };
    const tic = (ahora) => {
      raf = 0;
      paralaje();
      for (let i = activas.length - 1; i >= 0; i--) {
        const a = activas[i];
        const p = Math.min(1, (ahora - a.t0) / DURACION_CUENTA);
        a.el.textContent = numeroAnimado({ numero: a.n, decimales: a.d }, p);
        if (p >= 1) activas.splice(i, 1);
      }
      if (activas.length) raf = requestAnimationFrame(tic);
    };
    const agenda = () => { if (!raf) raf = requestAnimationFrame(tic); };

    cuentas.forEach(el => { el.textContent = formatoNumero(0, Number(el.dataset.d || 0)); });

    const io = new IntersectionObserver((entradas) => {
      for (const e of entradas) {
        if (!e.isIntersecting) continue;
        const el = e.target;
        el.setAttribute('data-vista', '1');
        io.unobserve(el);
        el.querySelectorAll('[data-cuenta]').forEach(c => {
          activas.push({ el: c, n: Number(c.dataset.n), d: Number(c.dataset.d || 0), t0: performance.now() + 150 });
        });
        if (activas.length) agenda();
      }
    }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });
    reveladores.forEach(el => io.observe(el));

    window.addEventListener('scroll', agenda, { passive: true });
    window.addEventListener('resize', agenda, { passive: true });
    agenda();

    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', agenda);
      window.removeEventListener('resize', agenda);
    };
  }, [raizRef, clave]);
}
