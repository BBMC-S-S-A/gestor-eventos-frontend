/* Eventos destacados como un camino: la cadena de GESTEK en serpiente.

   Un SVG con un camino en S (izquierda → derecha → izquierda…). A lo largo de
   él se reparten eslabones de latón que se alternan de frente (óvalo) y de
   canto (angosto), como en el logo. Cada caso es un eslabón grande, con su
   número; al final va un eslabón con el nudo de GESTEK: «tu evento, el
   próximo».

   Al pasar el cursor (o con el foco del teclado) la tarjeta del caso se abre
   en una vista previa grande de su página: portada, título, cifras y el botón
   para entrar. Con el scroll los eslabones se van encendiendo.

   Sólo de escritorio (md+). En el móvil la página usa la lista de tarjetas. */

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { valorDeCifra, fmtFecha } from '../../../lib/casoExito.js';
import logoG from '../../../assets/logo-g.svg';

const W = 1000;          // ancho del lienzo (unidades del viewBox)
const FILA = 360;        // distancia vertical entre eslabones grandes
const ARRIBA = 150;      // dónde va el primero
const PASO = 38;         // distancia entre eslabones chicos a lo largo del camino
const HUECO = 58;        // espacio libre alrededor de cada eslabón grande

/* Las mismas medidas y el mismo dibujo que la cadena de «Cómo funciona»
   (CadenaEslabones): estadios de latón de frente y de canto, y anclas. */
const FORMA = {
  frente: { ancho: 36, alto: 54, grosor: 7 },
  canto: { ancho: 14, alto: 54, grosor: 6 },
  ancla: { ancho: 50, alto: 92, grosor: 8 },
};
const FONDO = 'rgb(var(--color-bg))';

/* Mitad de un estadio centrado en el origen. lado = -1 izquierda, 1 derecha. */
function mitad(ancho, alto, lado) {
  const r = ancho / 2;
  const s = lado < 0 ? 0 : 1;
  const x = lado * r;
  return `M 0 ${-alto / 2} A ${r} ${r} 0 0 ${s} ${x} ${-alto / 2 + r} L ${x} ${alto / 2 - r} A ${r} ${r} 0 0 ${s} 0 ${alto / 2}`;
}

/* Un eslabón (o la mitad de uno de canto) en su sitio y girado según el camino. */
function Eslabon({ e, capa, activo = false }) {
  const d = FORMA[e.tipo];
  const lados = e.tipo === 'canto' ? [capa === 'atras' ? -1 : 1] : [-1, 1];
  const tr = lados.map(l => mitad(d.ancho, d.alto, l));
  const recorte = e.tipo !== 'canto' || capa === 'delante';
  return (
    <g transform={`translate(${e.x} ${e.y}) rotate(${e.ang})`}
      style={{ opacity: e.on ? 1 : 0.16, transition: 'opacity .5s ease, filter .4s ease', filter: activo ? 'drop-shadow(0 0 10px rgb(var(--color-primary) / .85))' : 'none' }}>
      {recorte && tr.map((p, i) => <path key={`f${i}`} d={p} fill="none" stroke={FONDO} strokeWidth={d.grosor + 3.5} />)}
      {tr.map((p, i) => <path key={`b${i}`} d={p} fill="none" stroke="url(#cs-laton)" strokeWidth={d.grosor} strokeLinecap="round" />)}
      {e.tipo !== 'canto' && tr.map((p, i) => (
        <path key={`l${i}`} d={p} fill="none" stroke="rgb(var(--color-primary-light))" strokeOpacity={0.5} strokeWidth={Math.max(1, d.grosor / 4)} />
      ))}
    </g>
  );
}

/* Los puntos de los eslabones grandes: alternan izquierda y derecha. */
function puntos(n) {
  return Array.from({ length: n }, (_, i) => ({ x: i % 2 === 0 ? 230 : 770, y: ARRIBA + i * FILA }));
}

/* El camino en S que une los puntos (curvas de Bézier verticales). */
function camino(pts, alto) {
  if (!pts.length) return '';
  const p0 = pts[0];
  let d = `M 500 10 C 500 70 ${p0.x} ${p0.y - 110} ${p0.x} ${p0.y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    d += ` C ${a.x} ${a.y + FILA * 0.62} ${b.x} ${b.y - FILA * 0.62} ${b.x} ${b.y}`;
  }
  const u = pts[pts.length - 1];
  d += ` C ${u.x} ${u.y + 90} 500 ${alto - 110} 500 ${alto - 30}`;
  return d;
}

export default function CadenaSerpiente({ casos }) {
  const items = useMemo(() => [...casos.map(c => ({ tipo: 'caso', c })), { tipo: 'cierre' }], [casos]);
  const pts = useMemo(() => puntos(items.length), [items.length]);
  const alto = ARRIBA + (items.length - 1) * FILA + 200;
  const d = useMemo(() => camino(pts, alto), [pts, alto]);

  const ruta = useRef(null);
  const caja = useRef(null);
  const [eslabones, setEslabones] = useState([]);
  const [prog, setProg] = useState(0);
  const [activo, setActivo] = useState(null);
  const [giros, setGiros] = useState([]);

  /* Los eslabones chicos: se miden sobre el camino real una vez montado. */
  useLayoutEffect(() => {
    const p = ruta.current;
    if (!p) return;
    const largo = p.getTotalLength();
    const anclas = pts.map(pt => {
      let mejor = 0, dist = Infinity;
      for (let s = 0; s <= largo; s += 6) {
        const q = p.getPointAtLength(s);
        const dd = (q.x - pt.x) ** 2 + (q.y - pt.y) ** 2;
        if (dd < dist) { dist = dd; mejor = s; }
      }
      return mejor;
    });
    const lista = [];
    let k = 0;
    for (let s = 18; s < largo - 10; s += PASO) {
      if (anclas.some(a => Math.abs(a - s) < HUECO)) continue;
      const q = p.getPointAtLength(s);
      const q2 = p.getPointAtLength(Math.min(largo, s + 1));
      const ang = Math.atan2(q2.y - q.y, q2.x - q.x) * 180 / Math.PI + 90;
      lista.push({ x: q.x, y: q.y, ang: ang - 180, tipo: k++ % 2 === 1 ? 'canto' : 'frente', f: s / largo });
    }
    setEslabones(lista);
    setGiros(anclas.map(a => {
      const q = p.getPointAtLength(a), q2 = p.getPointAtLength(Math.min(largo, a + 1));
      return Math.atan2(q2.y - q.y, q2.x - q.x) * 180 / Math.PI;
    }));
  }, [d, pts]);

  /* Se encienden con el scroll: la línea de lectura al 70 % de la ventana. */
  useEffect(() => {
    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducido) { setProg(1); return undefined; }
    let pend = false;
    const medir = () => {
      pend = false;
      const r = caja.current?.getBoundingClientRect();
      if (!r) return;
      setProg(Math.min(1, Math.max(0, (window.innerHeight * 0.7 - r.top) / r.height)));
    };
    const alMover = () => { if (!pend) { pend = true; requestAnimationFrame(medir); } };
    medir();
    window.addEventListener('scroll', alMover, { passive: true });
    window.addEventListener('resize', alMover);
    return () => { window.removeEventListener('scroll', alMover); window.removeEventListener('resize', alMover); };
  }, []);

  return (
    <div ref={caja} className="relative mx-auto w-full max-w-[1100px]" style={{ aspectRatio: `${W} / ${alto}` }} data-cadena-serpiente>
      <svg viewBox={`0 0 ${W} ${alto}`} className="absolute inset-0 w-full h-full" aria-hidden="true">
        <defs>
          <linearGradient id="cs-laton" gradientUnits="userSpaceOnUse" spreadMethod="reflect" x1="0" y1="0" x2="72" y2="114">
            <stop offset="0%" stopColor="rgb(var(--color-primary-dark))" />
            <stop offset="50%" stopColor="rgb(var(--color-primary-light))" />
            <stop offset="100%" stopColor="rgb(var(--color-primary))" />
          </linearGradient>
          <filter id="cs-brillo" x="-50%" y="-50%" width="200%" height="200%">
            <feGaussianBlur stdDeviation="6" result="b" />
            <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
          </filter>
        </defs>
        {/* El camino, apenas insinuado: guía la vista entre eslabones. */}
        <path ref={ruta} d={d} fill="none" stroke="rgba(230,196,85,0.12)" strokeWidth="2" strokeDasharray="2 10" />
        {(() => {
          const piezas = eslabones.map(e => ({ ...e, on: e.f <= prog + 0.02 }));
          const anclas = pts.slice(0, -1).map((p, i) => ({ x: p.x, y: p.y, ang: (giros[i] ?? 90) - 90, tipo: 'ancla', on: (p.y / alto) <= prog + 0.05, i }));
          return (<>
            <g>{piezas.filter(e => e.tipo === 'canto').map((e, k) => <Eslabon key={`a${k}`} e={e} capa="atras" />)}</g>
            <g>{piezas.filter(e => e.tipo === 'frente').map((e, k) => <Eslabon key={`f${k}`} e={e} capa="frente" />)}</g>
            <g>{anclas.map(e => <Eslabon key={`n${e.i}`} e={e} capa="frente" activo={activo === e.i} />)}</g>
            <g>{piezas.filter(e => e.tipo === 'canto').map((e, k) => <Eslabon key={`d${k}`} e={e} capa="delante" />)}</g>
          </>);
        })()}
      </svg>

      {items.map((it, i) => {
        const p = pts[i];
        const izquierda = p.x < W / 2;
        const vivo = activo === i;
        const posAncla = { left: `${(p.x / W) * 100}%`, top: `${(p.y / alto) * 100}%` };
        /* La tarjeta va hacia el centro, al otro lado del eslabón. */
        const posTarjeta = izquierda
          ? { left: `calc(${(p.x / W) * 100}% + 64px)`, top: `${(p.y / alto) * 100}%` }
          : { right: `calc(${100 - (p.x / W) * 100}% + 64px)`, top: `${(p.y / alto) * 100}%` };

        if (it.tipo === 'cierre') {
          return (
            <div key="cierre">
              <div className="absolute -translate-x-1/2 -translate-y-1/2 w-12 h-12" style={posAncla}>
                <img src={logoG} alt="" className="w-full h-full object-contain" />
              </div>
              <Link to="/cotizar" style={posTarjeta}
                className="absolute -translate-y-1/2 w-[300px] rounded-2xl border border-primary/30 bg-surface/80 backdrop-blur px-5 py-4 hover:border-primary transition-colors">
                <p className="text-[11px] uppercase tracking-widest text-primary font-semibold">El próximo eslabón</p>
                <p className="text-lg font-bold text-text-1 mt-1 leading-snug">Tu evento puede ser el siguiente destacado</p>
                <p className="text-sm text-primary mt-2 font-semibold">Cotiza tu evento →</p>
              </Link>
            </div>
          );
        }

        const c = it.c;
        return (
          <div key={c.slug}>
            <button type="button" aria-label={`Ver ${c.titulo}`} style={posAncla}
              onMouseEnter={() => setActivo(i)} onFocus={() => setActivo(i)}
              onClick={() => setActivo(vivo ? null : i)}
              className={`absolute -translate-x-1/2 -translate-y-1/2 w-14 h-24 rounded-full font-mono font-bold text-[15px] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${vivo ? 'text-primary-light' : 'text-text-2'}`}>
              {String(i + 1).padStart(2, '0')}
            </button>
            <article style={posTarjeta}
              onMouseEnter={() => setActivo(i)} onMouseLeave={() => setActivo(a => (a === i ? null : a))}
              className={`absolute -translate-y-1/2 z-10 transition-all duration-300 ease-out ${vivo ? 'w-[min(560px,46vw)]' : 'w-[300px]'}`}>
              {vivo ? (
                /* La vista previa: un navegador con la página del caso. */
                <div className="rounded-2xl border border-primary/40 bg-[#0c0e14] shadow-[0_30px_80px_rgba(0,0,0,.6)] overflow-hidden animate-[authCardIn_0.3s_cubic-bezier(0.16,1,0.3,1)_both]">
                  <div className="flex items-center gap-1.5 px-3 py-2 border-b border-white/10 bg-white/5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]" /><span className="w-2.5 h-2.5 rounded-full bg-[#febc2e]" /><span className="w-2.5 h-2.5 rounded-full bg-[#28c840]" />
                    <span className="ml-2 text-[11px] text-white/50 truncate">gestek · /casos/{c.slug}</span>
                  </div>
                  <div className="relative aspect-[16/8] bg-surface-2">
                    {c.cover_url && <img src={c.cover_url} alt="" className="absolute inset-0 w-full h-full object-cover" />}
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0c0e14] via-[#0c0e14]/60 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 p-5">
                      <p className="text-[11px] uppercase tracking-widest text-primary font-semibold">{[c.categoria, 'Caso de éxito'].filter(Boolean).join(' · ')}</p>
                      <h3 className="text-2xl font-bold text-white leading-tight mt-1">{c.titulo}</h3>
                      <p className="text-xs text-white/70 mt-1">{[fmtFecha(c.fecha_inicio), c.ciudad || c.location_nombre].filter(Boolean).join(' · ')}</p>
                    </div>
                  </div>
                  <div className="p-5 space-y-4">
                    {c.resumen && <p className="text-sm text-white/80 leading-relaxed line-clamp-3">{c.resumen}</p>}
                    <div className="grid grid-cols-3 gap-3">
                      {(c.cifras || []).slice(0, 3).map(x => (
                        <div key={x.etiqueta}>
                          <p className="text-xl font-bold text-primary leading-none">{valorDeCifra(x)}</p>
                          <p className="text-[11px] text-white/60 mt-1 leading-tight">{x.etiqueta}</p>
                        </div>
                      ))}
                    </div>
                    <Link to={`/casos/${c.slug}`} className="inline-flex items-center gap-1 rounded-full bg-primary text-black text-sm font-semibold px-4 py-2 hover:brightness-110">
                      Ver el caso completo →
                    </Link>
                  </div>
                </div>
              ) : (
                <Link to={`/casos/${c.slug}`} className="block rounded-2xl border border-border bg-surface/80 backdrop-blur px-5 py-4 hover:border-primary/50 transition-colors">
                  <p className="text-[11px] text-text-3">{[c.categoria, c.ciudad || c.location_nombre].filter(Boolean).join(' · ')}</p>
                  <p className="text-lg font-bold text-text-1 mt-0.5 leading-snug">{c.titulo}</p>
                  <p className="text-xs text-text-3 mt-1">{fmtFecha(c.fecha_inicio)}</p>
                  {c.cifras?.[0] && <p className="text-sm text-primary font-semibold mt-2">{valorDeCifra(c.cifras[0])} {c.cifras[0].etiqueta}</p>}
                </Link>
              )}
            </article>
          </div>
        );
      })}
    </div>
  );
}
