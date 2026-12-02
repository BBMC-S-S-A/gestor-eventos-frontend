/* La cadena de GESTEK: siete eslabones y, al final, el logo.

   Una sola cadena vertical en SVG. Los eslabones se alternan —uno de frente,
   uno de canto— y cada uno enlaza con el anterior: la punta del de abajo
   entra por el hueco del de arriba. Mismo latón y trazo del logo.

   Todo lo manda la posición del scroll, no un temporizador: una línea de
   lectura (62% de la altura de la ventana) recorre la sección, y cada
   eslabón se dibuja (stroke-dashoffset) mientras esa línea lo cruza. Al
   terminar de dibujarse "cae" y rebota un poco: es el clic del enganche.

   Rendimiento: un solo listener de scroll, pasivo, que agenda un
   requestAnimationFrame. Los valores continuos se escriben directo en el
   DOM; React solo re-renderiza cuando cambia el eslabón activo.

   Con prefers-reduced-motion se pinta la cadena completa y quieta. */

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useI18n } from '../../../context/I18nContext.jsx';
import logoG from '../../../assets/logo-g.svg';

/* Medidas por tamaño de pantalla. `solape` es cuánto entra cada eslabón en
   el vecino, a cada lado del punto de unión. */
const MEDIDAS = {
  movil:  { riel: 56,  cara: 26, canto: 4, grosor: 5, ancla: 34, solape: 14 },
  escrit: { riel: 150, cara: 64, canto: 6, grosor: 8, ancla: 52, solape: 30 },
};

const PASO_ESCRIT = 190;   // distancia mínima entre eslabones en escritorio

const consulta = (q) => typeof window !== 'undefined' && window.matchMedia(q).matches;
const limitar = (v) => Math.min(1, Math.max(0, v));
/* Salida con rebote: se pasa de 1 y vuelve. Es el "clic" del enganche. */
const rebote = (p) => {
  const c1 = 2.4;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(p - 1, 3) + c1 * Math.pow(p - 1, 2);
};
const suave = (p) => 1 - Math.pow(1 - p, 3);

/* Silueta de un eslabón (estadio): arranca arriba al centro y da la vuelta. */
function trazo(cx, arriba, abajo, ancho) {
  const r = ancho / 2;
  return `M ${cx} ${arriba} A ${r} ${r} 0 0 1 ${cx + r} ${arriba + r} L ${cx + r} ${abajo - r} `
    + `A ${r} ${r} 0 0 1 ${cx} ${abajo} A ${r} ${r} 0 0 1 ${cx - r} ${abajo - r} `
    + `L ${cx - r} ${arriba + r} A ${r} ${r} 0 0 1 ${cx} ${arriba}`;
}

export default function CadenaEslabones({ pasos, children }) {
  const { t } = useI18n();
  const raiz = useRef(null);
  const filas = useRef([]);
  const filaLogo = useRef(null);
  const eslabones = useRef([]);
  const textos = useRef([]);
  const logo = useRef(null);
  const geoRef = useRef(null);
  const activoRef = useRef(-1);
  const [geo, setGeo] = useState(null);
  const [activo, setActivo] = useState(-1);
  /* Se leen desde el primer render: si no, el primer cuadro pinta el estado
     animado y deja estilos en línea que luego estorban en modo quieto. */
  const [quieta, setQuieta] = useState(() => consulta('(prefers-reduced-motion: reduce)'));
  const [escritorio, setEscritorio] = useState(() => consulta('(min-width: 1024px)'));

  /* Preferencias del sistema y tamaño de pantalla. */
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const md = window.matchMedia('(min-width: 1024px)');
    const aplicar = () => { setQuieta(mq.matches); setEscritorio(md.matches); };
    aplicar();
    mq.addEventListener('change', aplicar);
    md.addEventListener('change', aplicar);
    return () => { mq.removeEventListener('change', aplicar); md.removeEventListener('change', aplicar); };
  }, []);

  const m = escritorio ? MEDIDAS.escrit : MEDIDAS.movil;

  /* Dónde queda cada eslabón: lo decide el alto de cada tarjeta, así que se
     mide. El nodo final es el logo, donde termina el último eslabón. */
  useLayoutEffect(() => {
    const el = raiz.current;
    if (!el) return undefined;
    const medir = () => {
      /* En escritorio las tarjetas se alternan de lado, así que se montan una
         sobre otra en vertical: el paso entre eslabones queda corto (de
         cadena) y no de clip de papel. Cada fila arranca lo antes posible sin
         pisar a la tarjeta anterior de su mismo lado. */
      const fs = filas.current;
      const tops = [];
      fs.forEach((f, i) => {
        if (!f) return;
        if (!escritorio || i === 0) { f.style.marginTop = ''; tops.push(0); return; }
        const alto = (k) => fs[k].offsetHeight;
        const libre = i >= 2 ? tops[i - 2] + alto(i - 2) + 24 : 0;
        const top = Math.max(tops[i - 1] + PASO_ESCRIT, libre);
        f.style.marginTop = `${top - (tops[i - 1] + alto(i - 1))}px`;
        tops.push(top);
      });
      const ys = fs.map((f) => (f ? f.offsetTop + m.ancla : 0));
      const lg = filaLogo.current;
      ys.push(lg ? lg.offsetTop + (escritorio ? 56 : 64) : (ys[ys.length - 1] || 0) + 120);
      const g = { ys, alto: el.offsetHeight };
      geoRef.current = g;
      setGeo(g);
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, [m.ancla, escritorio, pasos.length]);

  /* Escribe el avance de cada pieza según dónde está la línea de lectura. */
  const pintar = useCallback(() => {
    const el = raiz.current;
    const g = geoRef.current;
    if (!el || !g) return;
    const y = window.innerHeight * 0.62 - el.getBoundingClientRect().top;
    let act = -1;
    pasos.forEach((_, i) => {
      const p = limitar((y - (g.ys[i] - 120)) / 170);
      if (p > 0) act = i;
      const dib = suave(limitar(p / 0.75));
      const eslabon = eslabones.current[i];
      if (eslabon) {
        eslabon.style.opacity = p > 0 ? '1' : '0';
        eslabon.style.transform = `translateY(${((1 - rebote(p)) * -16).toFixed(2)}px)`;
        eslabon.querySelectorAll('[data-dib]').forEach((n) => { n.style.strokeDashoffset = String(1 - dib); });
      }
      const texto = textos.current[i];
      if (texto) {
        const a = limitar((y - (g.ys[i] - 150)) / 120);
        texto.style.opacity = a.toFixed(3);
        texto.style.transform = `translateY(${((1 - a) * 22).toFixed(1)}px)`;
      }
    });
    const pl = limitar((y - (g.ys[pasos.length] - 90)) / 170);
    if (pl > 0) act = pasos.length;
    if (logo.current) {
      logo.current.style.opacity = pl.toFixed(3);
      logo.current.style.clipPath = `inset(0 0 ${((1 - suave(pl)) * 100).toFixed(1)}% 0)`;
    }
    if (act !== activoRef.current) { activoRef.current = act; setActivo(act); }
  }, [pasos]);

  useEffect(() => {
    if (quieta || !geo) return undefined;
    let pendiente = false;
    const agendar = () => {
      if (pendiente) return;
      pendiente = true;
      requestAnimationFrame(() => { pendiente = false; pintar(); });
    };
    pintar();
    window.addEventListener('scroll', agendar, { passive: true });
    window.addEventListener('resize', agendar);
    return () => {
      window.removeEventListener('scroll', agendar);
      window.removeEventListener('resize', agendar);
    };
  }, [quieta, geo, pintar]);

  const total = pasos.length;
  const estado = (i) => (quieta ? 'hecho' : i < activo ? 'hecho' : i === activo ? 'activo' : 'futuro');
  const cx = m.riel / 2;

  /* Los de canto se pintan primero y los de frente encima: así la barra del
     eslabón de frente cruza POR DELANTE del de canto y se lee el enganche. */
  const idx = [...pasos.keys()];
  const ordenPintura = idx.filter((i) => i % 2 === 1).concat(idx.filter((i) => i % 2 === 0));

  return (
    <div ref={raiz} className="relative">
      {/* ── La cadena: una sola capa SVG detrás de las tarjetas ── */}
      {geo && (
        <svg
          aria-hidden="true"
          className="absolute top-0 left-0 lg:left-1/2 lg:-translate-x-1/2 pointer-events-none overflow-visible"
          width={m.riel} height={geo.alto} viewBox={`0 0 ${m.riel} ${geo.alto}`}
        >
          <defs>
            <linearGradient id="eslabon-laton" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="rgb(var(--color-primary-dark))" />
              <stop offset="50%" stopColor="rgb(var(--color-primary-light))" />
              <stop offset="100%" stopColor="rgb(var(--color-primary))" />
            </linearGradient>
          </defs>
          {ordenPintura.map((i) => {
            const cara = i % 2 === 0;
            const d = trazo(cx, geo.ys[i] - m.solape, geo.ys[i + 1] + m.solape, cara ? m.cara : m.canto);
            const est = estado(i);
            const grosor = est === 'activo' ? m.grosor + 1 : m.grosor;
            return (
              <g
                key={i}
                ref={(n) => { eslabones.current[i] = n; }}
                style={{
                  transition: 'filter .5s ease',
                  filter: est === 'activo' ? 'drop-shadow(0 0 7px rgb(var(--color-primary) / .65))' : 'none',
                }}
              >
                {/* Contorno tenue: el eslabón que aún no llega, solo insinuado */}
                <path d={d} fill="none" stroke="rgb(var(--color-primary))" strokeOpacity={quieta ? 0 : 0.22}
                      strokeWidth={1.5} />
                {/* Fondo: separa la barra de frente del eslabón que pasa por detrás */}
                {cara && (
                  <path data-dib d={d} pathLength="1" strokeDasharray="1 1" fill="none"
                        stroke="rgb(var(--color-bg))" strokeWidth={grosor + 5} strokeLinecap="round" />
                )}
                <path data-dib d={d} pathLength="1" strokeDasharray="1 1" fill="none"
                      stroke={est === 'activo' ? 'url(#eslabon-laton)' : 'rgb(var(--color-primary))'}
                      strokeOpacity={est === 'hecho' ? 0.62 : 1}
                      strokeWidth={grosor} strokeLinecap="round"
                      style={{ transition: 'stroke-opacity .5s ease, stroke-width .4s ease' }} />
              </g>
            );
          })}
        </svg>
      )}

      {/* ── Los pasos ── */}
      <div className="space-y-5 lg:space-y-6">
        {pasos.map((paso, i) => {
          const izquierda = i % 2 === 0;
          return (
            <div
              key={paso.n}
              ref={(n) => { filas.current[i] = n; }}
              className="grid grid-cols-[56px_1fr] lg:grid-cols-[1fr_150px_1fr]"
            >
              <div
                ref={(n) => { textos.current[i] = n; }}
                className={`col-start-2 min-w-0 ${izquierda ? 'lg:col-start-1 lg:row-start-1 lg:pr-4' : 'lg:col-start-3 lg:pl-4'}`}
                style={quieta ? undefined : { opacity: 0, willChange: 'opacity, transform' }}
              >
                <span className={`hidden lg:block text-xs font-mono text-primary tracking-widest mb-1.5 ${izquierda ? 'text-right' : ''}`}>
                  {paso.n}
                </span>
                {children(paso, i)}
              </div>
            </div>
          );
        })}

        {/* ── El final: la cadena es GESTEK ── */}
        <div
          ref={filaLogo}
          className="grid grid-cols-[56px_1fr] lg:grid-cols-[1fr_150px_1fr] pt-6 lg:pt-10"
        >
          <div className="col-start-2 flex flex-row lg:flex-col items-center gap-4 lg:gap-3 lg:pt-10">
            {/* El resplandor va en el envoltorio: dentro del recorte del
                logo se vería como una caja. */}
            <span className="flex-shrink-0" style={{ filter: 'drop-shadow(0 0 14px rgb(var(--color-primary) / .4))' }}>
              <img
                ref={logo}
                src={logoG}
                alt="GESTEK"
                width="120" height="120"
                className="block w-24 h-24 lg:w-32 lg:h-32"
                style={quieta ? undefined : { opacity: 0, clipPath: 'inset(0 0 100% 0)' }}
              />
            </span>
            <p className="text-lg lg:text-xl font-bold font-display text-text-1 lg:text-center"
               style={{ opacity: quieta || activo >= total ? 1 : 0, transition: 'opacity .6s ease .3s' }}>
              {t('La cadena es GESTEK.')}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
