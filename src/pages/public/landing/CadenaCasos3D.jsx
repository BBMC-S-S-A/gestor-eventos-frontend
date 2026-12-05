/* La cadena 3D de casos de éxito: cada eslabón es un caso.

   Decisión técnica: CSS 3D y no three.js. Son pocos objetos (unos 9 anillos de
   5 láminas) y todo es un anillo; three.js sumaría ~150 kB al bundle para algo
   que el navegador ya sabe hacer, y habría que montar a mano la accesibilidad
   (los botones son DOM de verdad). Sin dependencias nuevas.

   Rendimiento: ni la lista ni este código se piden hasta que el apartado está
   a 800 px de la pantalla (ver CadenaCasos.jsx). Hay UN requestAnimationFrame,
   que sólo corre mientras la escena está en pantalla y la pestaña visible, y
   escribe el giro de cada anillo directo en el DOM (React no re-renderiza por
   fotograma). Con prefers-reduced-motion no hay bucle: la cadena queda quieta,
   en una pose inclinada que se lee en 3D, y elegir un eslabón navega sin zoom.

   Datos: SÓLO la lista curada (`eventosApi.casosPublicos`), la misma que pinta
   /casos. Aquí no hay ningún caso escrito a mano. */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { eventosApi } from '../../../api/eventos.js';
import { useI18n } from '../../../context/I18nContext.jsx';
import logoG from '../../../assets/logo-g.svg';
import {
  planearCadena, colocarCadena, escalaParaCaber, giroDelEslabon, inclinacion,
  sinMovimiento, fichaDelCaso, rutaDelCaso, MAX_CASOS_EN_CADENA, GIRO_CANTO,
} from '../../../lib/cadenaCasos.js';
import './cadenaCasos.css';

const LAMINAS = [0, 1, 2, 3, 4];
const ALTO_ROTULO = 96;       // espacio para el texto bajo el anillo (horizontal)
const ANCHO_ROTULO = 190;     // y a su derecha (vertical)
const POSE = { ry: -13, rx: 7 };

function useMedia(consulta, inicial = false) {
  const [v, setV] = useState(() => (typeof window === 'undefined' ? inicial : window.matchMedia(consulta).matches));
  useEffect(() => {
    const m = window.matchMedia(consulta);
    const f = () => setV(m.matches);
    f();
    m.addEventListener?.('change', f);
    return () => m.removeEventListener?.('change', f);
  }, [consulta]);
  return v;
}

function Anillo({ e, vertical, portada }) {
  const w = vertical ? e.ancho : e.largo;
  const h = vertical ? e.largo : e.ancho;
  const prof = e.grueso * 1.1;
  return (
    <div className="cc-anillo" style={{ '--t': `${e.grueso}px` }}>
      {portada !== undefined && (
        <div className="cc-medallon" style={{ '--z0': `${-prof / 2 - 3}px` }} aria-hidden="true">
          {portada ? <img src={portada} alt="" loading="lazy" draggable="false" /> : <img className="cc-marca" src={logoG} alt="" />}
        </div>
      )}
      {e.tipo === 'cierre' && (
        <svg className="cc-mas" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"
             style={{ transform: `translateZ(${-prof / 2 - 3}px)` }}><path d="M12 5v14M5 12h14" /></svg>
      )}
      {LAMINAS.map(k => (
        <i key={k} className="cc-lamina" data-k={k}
           style={{ '--z': `${(k - 2) * (prof / 4)}px`, width: w, height: h }} />
      ))}
    </div>
  );
}

export default function CadenaCasos3D() {
  const { t } = useI18n();
  const navigate = useNavigate();
  const [casos, setCasos] = useState(null);
  const [disponible, setDisponible] = useState(1000);
  const [lista, setLista] = useState(false);
  const [elige, setElige] = useState('');
  const vertical = useMedia('(max-width: 767px)');
  const quieto = useMedia('(prefers-reduced-motion: reduce)', sinMovimiento(typeof window !== 'undefined' ? window : null));

  const escenaRef = useRef(null);
  const giroRef = useRef(null);
  const anillos = useRef([]);
  const puntero = useRef({ x: 0, y: 0 });
  const timer = useRef(0);

  useEffect(() => {
    let vivo = true;
    eventosApi.casosPublicos()
      .then(d => { if (vivo) setCasos(Array.isArray(d?.casos) ? d.casos.slice(0, MAX_CASOS_EN_CADENA) : []); })
      .catch(() => { if (vivo) setCasos([]); });
    return () => { vivo = false; clearTimeout(timer.current); };
  }, []);

  const plan = useMemo(() => planearCadena(casos, { extremos: vertical ? 1 : 2 }), [casos, vertical]);
  const geo = useMemo(() => colocarCadena(plan), [plan]);

  /* Caja de la cadena (sin escalar) y su escala para caber. */
  const anchoMax = Math.max(...plan.map(e => e.ancho), 0);
  const caja = vertical
    ? { w: anchoMax + 18 + ANCHO_ROTULO, h: geo.total }
    : { w: geo.total, h: anchoMax + ALTO_ROTULO };
  const escala = escalaParaCaber(caja.w, disponible - (vertical ? 24 : 48));
  const alto = Math.round(caja.h * escala + 48);

  /* Ancho disponible: un solo ResizeObserver. */
  useEffect(() => {
    const el = escenaRef.current;
    if (!el) return undefined;
    const ro = new ResizeObserver(([r]) => setDisponible(Math.round(r.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [casos]);

  /* El bucle: sólo con la escena en pantalla, la pestaña visible y sin
     reduced-motion. Escribe el giro de cada anillo y la inclinación de la
     escena directo en el DOM. */
  useEffect(() => {
    const el = escenaRef.current;
    if (!el || !plan.length) return undefined;
    let raf = 0;
    let enPantalla = false;
    let rx = POSE.rx; let ry = POSE.ry;
    const eje = vertical ? 'rotateY' : 'rotateX';

    const pintar = (tms, amplitud) => {
      const inc = inclinacion(puntero.current.x, puntero.current.y);
      rx += (POSE.rx + inc.rx - rx) * 0.07;
      ry += (POSE.ry + inc.ry - ry) * 0.07;
      if (giroRef.current) giroRef.current.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg)`;
      anillos.current.forEach((a, i) => {
        if (a && plan[i]) a.style.transform = `${eje}(${giroDelEslabon(plan[i], tms, amplitud).toFixed(2)}deg)`;
      });
    };
    const bucle = (tms) => { pintar(tms, 11); raf = requestAnimationFrame(bucle); };
    const parar = () => { cancelAnimationFrame(raf); raf = 0; };
    const arrancar = () => { if (!raf && enPantalla && !document.hidden && !quieto) raf = requestAnimationFrame(bucle); };

    /* Pose inicial / quieta. */
    pintar(0, 0);
    if (quieto) return undefined;

    const io = new IntersectionObserver(([e]) => {
      enPantalla = e.isIntersecting;
      if (enPantalla) arrancar(); else parar();
    }, { threshold: 0.05 });
    io.observe(el);
    const vis = () => (document.hidden ? parar() : arrancar());
    document.addEventListener('visibilitychange', vis);
    return () => { parar(); io.disconnect(); document.removeEventListener('visibilitychange', vis); };
  }, [plan, vertical, quieto]);

  /* «Los eslabones caen en su sitio»: se dispara al acercarse la escena. */
  useEffect(() => {
    const el = escenaRef.current;
    if (!el) return undefined;
    if (quieto || typeof IntersectionObserver === 'undefined') { setLista(true); return undefined; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setLista(true); io.disconnect(); } }, { threshold: 0.25 });
    io.observe(el);
    return () => io.disconnect();
  }, [casos, quieto]);

  const alMover = useCallback((ev) => {
    if (ev.pointerType === 'touch') return;
    const r = escenaRef.current.getBoundingClientRect();
    puntero.current = { x: ((ev.clientX - r.left) / r.width) * 2 - 1, y: ((ev.clientY - r.top) / r.height) * 2 - 1 };
  }, []);
  const alSalir = useCallback(() => { puntero.current = { x: 0, y: 0 }; }, []);

  const centroDe = (i) => (vertical
    ? { x: anchoMax / 2, y: geo.centros[i] }
    : { x: geo.centros[i], y: anchoMax / 2 });

  const elegir = (c, i) => {
    if (elige) return;
    const ruta = rutaDelCaso(c.slug);
    if (quieto) { navigate(ruta); return; }
    const o = centroDe(i);
    if (giroRef.current) giroRef.current.style.transformOrigin = `${o.x}px ${o.y}px`;
    setElige(c.slug);
    timer.current = window.setTimeout(() => navigate(ruta), 580);
  };

  /* Flechas: pasar de un eslabón a otro sin ratón. */
  const alTeclear = (ev) => {
    const claves = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
    const todos = [...escenaRef.current.querySelectorAll('[data-cc-boton]')];
    const k = todos.indexOf(document.activeElement);
    if (k < 0) return;
    let n = null;
    if (ev.key in claves) n = k + claves[ev.key];
    else if (ev.key === 'Home') n = 0;
    else if (ev.key === 'End') n = todos.length - 1;
    if (n === null || n < 0 || n >= todos.length) return;
    ev.preventDefault();
    todos[n].focus();
  };

  if (casos && !casos.length) return null;       // sin casos curados no hay apartado
  if (!casos) return <div style={{ minHeight: 420 }} aria-hidden="true" />;

  const enCasos = plan.filter(e => e.tipo === 'caso');
  const dx = vertical ? '-90px' : '0px';
  const dy = vertical ? '0px' : '-90px';

  return (
    <section className="cc-sec px-4 sm:px-8 py-14 sm:py-20" aria-labelledby="cc-titulo">
      <div className="max-w-6xl mx-auto">
        <header className="text-center max-w-2xl mx-auto mb-8 sm:mb-10">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-primary mb-4">{t('Eventos destacados')}</p>
          <h2 id="cc-titulo" className="text-3xl sm:text-5xl font-bold font-display tracking-tight text-text-1 leading-tight">
            {t('Una cadena de eventos que ya confiaron en GESTEK')}
          </h2>
          <p className="mt-4 text-text-2 text-base sm:text-lg">{t('Cada eslabón es un caso. Elige uno y entra.')}</p>
        </header>

        <div className="cc-escenario">
          <div
            ref={escenaRef}
            className={`cc-escena ${vertical ? 'cc-v' : ''}`}
            data-lista={lista ? '1' : undefined}
            data-elige={elige || undefined}
            style={{ height: alto, '--dx': dx, '--dy': dy }}
            role="group"
            aria-label={t('Cadena de casos de éxito')}
            onPointerMove={alMover}
            onPointerLeave={alSalir}
            onKeyDown={alTeclear}
          >
            <div className="cc-lienzo" style={{
              width: caja.w, height: caja.h,
              transform: `translate(-50%, -50%) scale(${escala})`,
            }}>
              {/* 3D: los anillos. Decorativo; los botones están en la capa de abajo. */}
              <div className="cc-giroescena" ref={giroRef} aria-hidden="true"
                   style={{ position: 'absolute', inset: 0, transform: `rotateX(${POSE.rx}deg) rotateY(${POSE.ry}deg)` }}>
                {plan.map((e, i) => {
                  const o = centroDe(i);
                  const w = vertical ? e.ancho : e.largo;
                  const h = vertical ? e.largo : e.ancho;
                  const c = e.tipo === 'caso' ? e.caso : null;
                  return (
                    <div key={i} className={`cc-e ${e.tipo === 'cierre' ? 'cc-cierre' : ''}`}
                         style={{ left: o.x - w / 2, top: o.y - h / 2, width: w, height: h, '--i': i }}>
                      <div className="cc-ent">
                        <div className="cc-giro" ref={n => { anillos.current[i] = n; }}
                             style={{ transform: `${vertical ? 'rotateY' : 'rotateX'}(${e.canto ? GIRO_CANTO : 0}deg)` }}>
                          <Anillo e={e} vertical={vertical}
                                  portada={c ? (c.cover_url || null) : (e.tipo === 'cierre' ? null : undefined)} />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* 2D: botones y rótulos (no giran: objetivo de toque estable). */}
              <div className="cc-etiquetas" style={{ position: 'absolute', inset: 0 }}>
                {plan.map((e, i) => {
                  if (e.tipo !== 'caso' && e.tipo !== 'cierre') return null;
                  const o = centroDe(i);
                  const w = vertical ? e.ancho : e.largo;
                  const h = vertical ? e.largo : e.ancho;
                  const pos = {
                    left: o.x - w / 2, top: o.y - h / 2,
                    width: vertical ? w + 18 + ANCHO_ROTULO : w,
                    height: vertical ? h : h + ALTO_ROTULO - 30,
                  };
                  const rotuloPos = vertical
                    ? { left: w + 18, top: '50%', width: ANCHO_ROTULO - 8, transform: 'translateY(-50%)' }
                    : { left: -20, top: h + 14, width: w + 40, textAlign: 'center' };
                  if (e.tipo === 'cierre') {
                    return (
                      <Link key={i} to="/cotizar" className="cc-boton" data-cc-boton style={pos}
                            aria-label={t('Cotiza tu evento: el próximo eslabón puede ser el tuyo')}>
                        <span className="cc-halo" />
                        <span className="cc-rotulo" style={rotuloPos}>
                          <b>{t('El próximo eslabón puede ser tu evento')}</b>
                          <i>{t('Cotiza tu evento')} <span aria-hidden="true">→</span></i>
                        </span>
                      </Link>
                    );
                  }
                  const f = fichaDelCaso(e.caso);
                  return (
                    <button key={i} type="button" className="cc-boton" data-cc-boton style={pos}
                            onClick={() => elegir(e.caso, i)}
                            aria-label={`${t('Abrir el caso')}: ${f.titulo}`}>
                      <span className="cc-halo" />
                      <span className="cc-rotulo" style={rotuloPos}>
                        <b>{f.titulo}</b>
                        {f.linea && <small>{f.linea}</small>}
                        <i>{t('Entrar al caso')} <span aria-hidden="true">→</span></i>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Alternativa sin cadena: la misma lista, como enlaces normales. */}
          <nav className="px-4 pb-6 sm:pb-8" aria-label={t('Todos los casos de éxito')}>
            <ul className="cc-lista">
              {enCasos.map(e => (
                <li key={e.caso.slug}><Link to={rutaDelCaso(e.caso.slug)}>{e.caso.titulo}</Link></li>
              ))}
              <li><Link to="/casos">{t('Ver todos los casos')}</Link></li>
            </ul>
          </nav>
        </div>
      </div>
    </section>
  );
}
