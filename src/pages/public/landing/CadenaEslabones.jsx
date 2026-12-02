/* La cadena de GESTEK, versión 2: eslabones chicos y de tamaño fijo.

   Una columna propia de SVG, aparte de las tarjetas. Los eslabones NO se
   estiran al alto del texto: miden siempre lo mismo y se repiten tantos como
   quepan, así se lee como cadena y como el logo (bandas gruesas de latón,
   enlazadas). Se alternan uno de frente (óvalo) y uno de canto (angosto), y
   cada uno pasa por dentro del vecino: el de canto se parte en dos mitades,
   la izquierda queda DETRÁS del de frente y la derecha DELANTE.

   Cada paso se marca con un eslabón "ancla" más grande, con su número,
   alineado con el título de la tarjeta. Entre anclas va siempre un número
   par de eslabones para que la alternancia cuadre.

   Todo lo manda el scroll: una línea de lectura (62% de la ventana) recorre
   la sección; los eslabones se dibujan (stroke-dashoffset) al cruzarla.
   Los pasados quedan de latón sólido, los futuros solo insinuados. Al final
   los últimos eslabones se encogen hacia el logo, que se revela: la cadena
   se cierra en el nudo.

   Rendimiento: un solo listener de scroll, pasivo, que agenda un
   requestAnimationFrame. Los valores continuos se escriben directo en el
   DOM; React solo re-renderiza cuando cambia el paso activo.

   Con prefers-reduced-motion se pinta la cadena completa y quieta. */

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useI18n } from '../../../context/I18nContext.jsx';
import logoG from '../../../assets/logo-g.svg';

/* Tamaños FIJOS por pantalla. riel = ancho de la columna; paso = distancia
   entre centros de eslabones vecinos (menor que el alto: así se enlazan). */
const MEDIDAS = {
  movil: {
    riel: 48, paso: 29, logo: 76,
    frente: { ancho: 26, alto: 40, grosor: 5 },
    canto:  { ancho: 13, alto: 40, grosor: 4 },
    ancla:  { ancho: 36, alto: 68, grosor: 6 },
  },
  escrit: {
    riel: 72, paso: 38, logo: 132,
    frente: { ancho: 36, alto: 54, grosor: 7 },
    canto:  { ancho: 14, alto: 54, grosor: 6 },
    ancla:  { ancho: 50, alto: 92, grosor: 8 },
  },
};

const PASO_ESCRIT = 190;   // distancia mínima entre tarjetas vecinas en escritorio
const LINEA = 0.62;        // posición de la línea de lectura en la ventana

const consulta = (q) => typeof window !== 'undefined' && window.matchMedia(q).matches;
const limitar = (v) => Math.min(1, Math.max(0, v));
const suave = (p) => 1 - Math.pow(1 - p, 3);

/* Mitad de un eslabón (estadio): sale arriba al centro y baja por un lado.
   lado = -1 izquierda, 1 derecha. */
function mitad(cx, y, ancho, alto, lado) {
  const r = ancho / 2;
  const s = lado < 0 ? 0 : 1;
  const x = cx + lado * r;
  return `M ${cx} ${y - alto / 2} A ${r} ${r} 0 0 ${s} ${x} ${y - alto / 2 + r} `
    + `L ${x} ${y + alto / 2 - r} A ${r} ${r} 0 0 ${s} ${cx} ${y + alto / 2}`;
}

/* Suma de offsetTop hasta la raíz: ignora transformaciones (las tarjetas
   entran desplazadas y eso falsearía getBoundingClientRect). */
function desde(el, raiz) {
  let y = 0;
  let n = el;
  while (n && n !== raiz) { y += n.offsetTop; n = n.offsetParent; }
  return y;
}

/* Reparte los eslabones: anclas fijas (a la altura de cada título) y, entre
   ellas, un número PAR de eslabones sueltos. Antes de la primera ancla van
   dos que "salen" de arriba; después de la última, los que llegan al logo. */
function repartir(ys, yFin, paso) {
  const lista = [];
  const tipo = (k) => (k % 2 ? 'canto' : 'frente');
  for (let k = 2; k >= 1; k--) lista.push({ tipo: tipo(k), y: ys[0] - k * paso });
  ys.forEach((y, i) => {
    lista.push({ tipo: 'ancla', y, paso: i });
    if (i < ys.length - 1) {
      const n = Math.max(2, 2 * Math.round((ys[i + 1] - y) / (2 * paso)));
      const p = (ys[i + 1] - y) / n;
      for (let k = 1; k < n; k++) lista.push({ tipo: tipo(k), y: y + k * p });
    }
  });
  const ult = ys[ys.length - 1];
  const n = Math.max(4, 2 * Math.round((yFin - ult) / (2 * paso)));
  const p = (yFin - ult) / n;
  for (let k = 1; k <= n; k++) lista.push({ tipo: tipo(k), y: ult + k * p, cola: n - k });
  return lista;
}

export default function CadenaEslabones({ pasos, children }) {
  const { t } = useI18n();
  const raiz = useRef(null);
  const filas = useRef([]);
  const marcoLogo = useRef(null);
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

  /* Mide dónde cae cada título y reparte los eslabones según el alto real. */
  useLayoutEffect(() => {
    const el = raiz.current;
    if (!el) return undefined;
    const medir = () => {
      /* En escritorio las tarjetas se alternan de lado y se montan en
         vertical: cada fila arranca lo antes posible sin pisar a la
         tarjeta anterior de su mismo lado. */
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
      const ys = fs.map((f) => {
        const h = f && f.querySelector('h3');
        return h ? desde(h, el) + h.offsetHeight / 2 : (f ? f.offsetTop + 30 : 0);
      });
      const mf = marcoLogo.current;
      const topeLogo = mf ? desde(mf, el) : (ys[ys.length - 1] || 0) + 160;
      /* El último eslabón queda justo sobre el logo, enlazado con su borde. */
      const g = { eslabones: repartir(ys, topeLogo - m.paso * 0.2, m.paso), topeLogo, alto: el.offsetHeight };
      geoRef.current = g;
      setGeo(g);
    };
    medir();
    const ro = new ResizeObserver(medir);
    ro.observe(el);
    return () => ro.disconnect();
  }, [m.paso, escritorio, pasos.length]);

  /* Escribe el avance de cada pieza según dónde está la línea de lectura. */
  const pintar = useCallback(() => {
    const el = raiz.current;
    const g = geoRef.current;
    if (!el || !g) return;
    const y = window.innerHeight * LINEA - el.getBoundingClientRect().top;
    const pl = limitar((y - (g.topeLogo - 120)) / 200);
    let act = -1;
    el.querySelectorAll('[data-eslabon]').forEach((n) => {
      const yk = Number(n.dataset.y);
      const p = limitar((y - (yk - 70)) / 90);
      const dib = suave(p);
      n.querySelectorAll('[data-dib]').forEach((d) => { d.style.strokeDashoffset = (1 - dib).toFixed(3); });
      n.style.opacity = p > 0 ? '1' : '0';
      if (n.dataset.paso !== undefined && p > 0) act = Math.max(act, Number(n.dataset.paso));
      /* Los últimos eslabones se encogen hacia el logo: la cadena se cierra */
      if (n.dataset.cola !== undefined) {
        const e = suave(pl) * (0.55 - Number(n.dataset.cola) * 0.12);
        const cx = Number(n.dataset.cx);
        n.style.transformOrigin = `${cx}px ${yk}px`;
        n.style.transform = `translateY(${((g.topeLogo - yk) * e * 0.6).toFixed(1)}px) scale(${(1 - e).toFixed(3)})`;
        n.style.opacity = p > 0 ? (1 - pl * 0.15).toFixed(3) : '0';
      }
    });
    pasos.forEach((_, i) => {
      const texto = textos.current[i];
      const ancla = g.eslabones.find((e) => e.paso === i);
      if (texto && ancla) {
        const a = limitar((y - (ancla.y - 120)) / 120);
        texto.style.opacity = a.toFixed(3);
        texto.style.transform = `translateY(${((1 - a) * 22).toFixed(1)}px)`;
      }
    });
    if (pl > 0) act = pasos.length;
    if (logo.current) {
      logo.current.style.opacity = pl.toFixed(3);
      logo.current.style.clipPath = `inset(0 0 ${((1 - suave(pl)) * 100).toFixed(1)}% 0)`;
      logo.current.style.transform = `scale(${(0.82 + 0.18 * suave(pl)).toFixed(3)})`;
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
  const cx = m.riel / 2;
  const lista = geo ? geo.eslabones : [];
  const laton = 'url(#eslabon-laton)';
  const fondo = 'rgb(var(--color-bg))';
  const dib = { pathLength: 1, strokeDasharray: '1 1', fill: 'none' };

  /* Capas, de atrás hacia delante:
     'atras'   mitad izquierda de los eslabones de canto (queda detrás)
     'frente'  eslabones de frente y anclas, con un borde del color del fondo
               que recorta lo que pasa por detrás
     'delante' mitad derecha de los de canto (queda delante)
     Cada pieza lleva data-y para que pintar() la trate igual. */
  const pieza = (e, capa, k) => {
    const ancla = e.tipo === 'ancla';
    const d = ancla ? m.ancla : m[e.tipo];
    const activa = ancla && !quieta && e.paso === activo;
    const contorno = quieta ? 0 : 0.28;
    const attr = {
      'data-eslabon': '',
      'data-y': e.y,
      'data-cx': cx,
      ...(ancla ? { 'data-paso': e.paso } : {}),
      ...(e.cola !== undefined ? { 'data-cola': e.cola } : {}),
    };
    if (capa === 'texto') {
      /* El número va en la capa más alta, con borde del color del fondo:
         así ningún eslabón vecino lo tapa. */
      return (
        <g key={`${capa}${k}`} {...attr} style={quieta ? undefined : { opacity: 0 }}>
          <text x={cx} y={e.y} textAnchor="middle" dominantBaseline="central"
                fontSize={escritorio ? 15 : 12} fontWeight="700" fontFamily="ui-monospace, monospace"
                stroke={fondo} strokeWidth={3} paintOrder="stroke"
                fill={activa || quieta ? 'rgb(var(--color-primary-light))' : 'rgb(var(--color-text-2))'}>
            {pasos[e.paso].n}
          </text>
        </g>
      );
    }
    if (e.tipo === 'canto') {
      const lado = capa === 'atras' ? -1 : 1;
      const tr = mitad(cx, e.y, d.ancho, d.alto, lado);
      return (
        <g key={`${capa}${k}`} {...attr} style={quieta ? undefined : { opacity: 0 }}>
          <path d={tr} fill="none" stroke="rgb(var(--color-primary))" strokeOpacity={contorno} strokeWidth={1.2} />
          {lado > 0 && <path data-dib d={tr} {...dib} stroke={fondo} strokeWidth={d.grosor + 3.5} />}
          <path data-dib d={tr} {...dib} stroke={laton} strokeWidth={d.grosor} />
        </g>
      );
    }
    const mitades = [-1, 1].map((l) => mitad(cx, e.y, d.ancho, d.alto, l));
    return (
      <g
        key={`${capa}${k}`}
        {...attr}
        style={{
          ...(quieta ? null : { opacity: 0 }),
          transition: 'filter .5s ease',
          filter: activa ? 'drop-shadow(0 0 8px rgb(var(--color-primary) / .8))' : 'none',
        }}
      >
        {mitades.map((tr, i) => (
          <path key={`c${i}`} d={tr} fill="none" stroke="rgb(var(--color-primary))" strokeOpacity={contorno} strokeWidth={1.2} />
        ))}
        {mitades.map((tr, i) => (
          <path key={`f${i}`} data-dib d={tr} {...dib} stroke={fondo} strokeWidth={d.grosor + 3.5} />
        ))}
        {mitades.map((tr, i) => (
          <path key={`b${i}`} data-dib d={tr} {...dib} stroke={laton} strokeWidth={d.grosor} />
        ))}
        {/* brillo fino en el lomo de la banda */}
        {mitades.map((tr, i) => (
          <path key={`l${i}`} data-dib d={tr} {...dib} stroke="rgb(var(--color-primary-light))"
                strokeOpacity={0.5} strokeWidth={Math.max(1, d.grosor / 4)} />
        ))}
      </g>
    );
  };

  return (
    <div ref={raiz} className="relative">
      {/* ── La cadena: una sola capa SVG junto a las tarjetas ── */}
      {geo && (
        <svg
          aria-hidden="true"
          className="absolute top-0 left-0 lg:left-1/2 lg:-translate-x-1/2 pointer-events-none overflow-visible"
          width={m.riel} height={geo.alto} viewBox={`0 0 ${m.riel} ${geo.alto}`}
        >
          <defs>
            <linearGradient id="eslabon-laton" gradientUnits="userSpaceOnUse" spreadMethod="reflect"
                            x1="0" y1="0" x2={m.riel} y2={m.paso * 3}>
              <stop offset="0%" stopColor="rgb(var(--color-primary-dark))" />
              <stop offset="50%" stopColor="rgb(var(--color-primary-light))" />
              <stop offset="100%" stopColor="rgb(var(--color-primary))" />
            </linearGradient>
          </defs>
          <g>{lista.map((e, k) => (e.tipo === 'canto' ? pieza(e, 'atras', k) : null))}</g>
          <g>{lista.map((e, k) => (e.tipo !== 'canto' ? pieza(e, 'frente', k) : null))}</g>
          <g>{lista.map((e, k) => (e.tipo === 'canto' ? pieza(e, 'delante', k) : null))}</g>
          <g>{lista.map((e, k) => (e.tipo === 'ancla' ? pieza(e, 'texto', k) : null))}</g>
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
              className="grid grid-cols-[48px_1fr] lg:grid-cols-[1fr_72px_1fr]"
            >
              <div
                ref={(n) => { textos.current[i] = n; }}
                className={`col-start-2 min-w-0 pl-2 lg:pl-0 ${izquierda ? 'lg:col-start-1 lg:row-start-1 lg:pr-6' : 'lg:col-start-3 lg:pl-6'}`}
                style={quieta ? undefined : { opacity: 0, willChange: 'opacity, transform' }}
              >
                {children(paso, i)}
              </div>
            </div>
          );
        })}

        {/* ── El final: la cadena es GESTEK. El logo queda centrado en la
            columna de la cadena, justo donde termina el último eslabón. ── */}
        <div
          ref={marcoLogo}
          className="relative pt-2 !mt-14 lg:!mt-20"
          style={{ height: m.logo + (escritorio ? 64 : 8) }}
        >
          {/* El resplandor va en el envoltorio: dentro del recorte del logo
              se vería como una caja. */}
          <span
            className="absolute top-2 block"
            style={{
              width: m.logo, height: m.logo,
              left: escritorio ? '50%' : cx,
              marginLeft: -m.logo / 2,
              filter: 'drop-shadow(0 0 14px rgb(var(--color-primary) / .4))',
            }}
          >
            <img
              ref={logo}
              src={logoG}
              alt="GESTEK"
              width="132" height="132"
              className="block w-full h-full"
              style={quieta ? undefined : { opacity: 0, clipPath: 'inset(0 0 100% 0)' }}
            />
          </span>
          <p
            className="absolute text-lg lg:text-xl font-bold font-display text-text-1 lg:text-center lg:left-0 lg:right-0"
            style={{
              ...(escritorio ? { top: m.logo + 16 } : { left: cx + m.logo / 2 + 12, top: m.logo / 2 - 6 }),
              opacity: quieta || activo >= total ? 1 : 0,
              transition: 'opacity .6s ease .3s',
            }}
          >
            {t('La cadena es GESTEK.')}
          </p>
        </div>
      </div>
    </div>
  );
}
