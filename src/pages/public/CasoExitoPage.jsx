import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { eventosApi } from '../../api/eventos.js';
import { buscarCasoOficialPorSlug } from '../../data/casosDestacadosCatalogo.js';
import { fmtFecha } from '../../lib/casoExito.js';
import { cifrasCuradas, paletaDelCaso, RUTA_CADENA } from '../../lib/cadenaCasos.js';
import { useEscena } from './landing/caso/useEscena.js';
import './landing/caso/casoInmersivo.css';

/* Landing inmersiva de un caso de éxito (la ruta compartible `/casos/:slug`).

   Se llega desde la cadena 3D del inicio, pero la URL es propia: se puede
   compartir y abrir directo. Capas con paralaje suave, titular palabra a
   palabra, cifras que cuentan hacia arriba y secciones que entran al verse
   (ver landing/caso/useEscena.js: un observer, un scroll, un rAF).

   Datos: la identidad del EVENTO (portada, marca, lugar) y el relato curado
   por soporte. Las cifras son SÓLO las curadas del caso («Más de X»): las
   métricas de boletas de la plataforma NO se pintan aquí, porque pueden
   contradecir el relato. Tampoco se muestra nada del organizador. */

const RED_ETIQUETA = {
  instagram: 'Instagram', facebook: 'Facebook', x: 'X', twitter: 'X', tiktok: 'TikTok',
  youtube: 'YouTube', linkedin: 'LinkedIn', web: 'Sitio web', whatsapp: 'WhatsApp',
};

/* Eslabón de contorno: el motivo de marca de las capas de fondo. */
function EslabonContorno({ color, grosor = 10 }) {
  return (
    <svg viewBox="0 0 220 142" fill="none" aria-hidden="true">
      <rect x={grosor / 2} y={grosor / 2} width={220 - grosor} height={142 - grosor} rx="71" stroke={color} strokeWidth={grosor} />
    </svg>
  );
}

function Cifra({ c, i }) {
  /* «Más de 5.000»: el prefijo va chico arriba y el número grande, que es el
     que cuenta. Sin número que contar (texto libre), se muestra tal cual. */
  const k = c.cifra;
  return (
    <div className="ci-cifra" data-rev="zoom" style={{ '--i': i }}>
      {k?.prefijo && <span className="pref">{k.prefijo}</span>}
      {k ? (
        <span className="num">
          <span data-cuenta data-n={k.numero} data-d={k.decimales}>{c.valor}</span>
          {k.sufijo && <span style={{ fontSize: '.5em', marginLeft: '.2em' }}>{k.sufijo}</span>}
        </span>
      ) : <span className="num" style={{ fontSize: 'clamp(1.6rem,4vw,2.4rem)' }}>{c.valor}</span>}
      <span className="eti">{c.etiqueta}</span>
    </div>
  );
}

export default function CasoExitoPage() {
  const { slug } = useParams();
  const navigate = useNavigate();
  const [d, setD] = useState(null);
  const [estado, setEstado] = useState('cargando');
  const raiz = useRef(null);
  const titulo = useRef(null);

  useEffect(() => {
    let vivo = true;
    setEstado('cargando');
    eventosApi.casoPublico(slug)
      .then(r => {
        if (!vivo) return;
        if (r?.evento) { setD(r); setEstado('ok'); return; }
        const local = buscarCasoOficialPorSlug(slug);
        if (local) { setD(local); setEstado('ok'); }
        else setEstado('no');
      })
      .catch(e => {
        if (!vivo) return;
        const local = buscarCasoOficialPorSlug(slug);
        if (local) { setD(local); setEstado('ok'); }
        else setEstado(e.response?.status === 404 ? 'no' : 'error');
      });
    return () => { vivo = false; };
  }, [slug]);

  useEffect(() => {
    if (d?.evento?.titulo) document.title = `${d.caso?.titulo || d.evento.titulo} | Eventos destacados GESTEK`;
  }, [d]);

  /* Al entrar: arriba del todo y el foco en el titular, para que teclado y
     lector de pantalla empiecen en el caso y no en la barra. */
  useEffect(() => {
    if (estado !== 'ok') return;
    window.scrollTo(0, 0);
    titulo.current?.focus({ preventScroll: true });
  }, [estado, slug]);

  /* Esc vuelve a la cadena (sólo si no hay un campo escribiéndose). */
  useEffect(() => {
    const f = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) return;
      navigate(RUTA_CADENA);
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [navigate]);

  useEscena(raiz, estado === 'ok' ? slug : null);

  const paleta = useMemo(() => paletaDelCaso(d?.evento?.branding), [d]);

  if (estado === 'cargando') {
    return <div className="max-w-5xl mx-auto px-4 py-16"><div className="card h-96 animate-pulse" role="status" aria-label="Cargando el caso" /></div>;
  }
  if (estado !== 'ok') {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-text-1">{estado === 'no' ? 'Este caso no está disponible' : 'No pudimos cargar el caso'}</h1>
        <Link to={RUTA_CADENA} className="btn-primary mt-6 inline-flex">Ver los casos</Link>
      </div>
    );
  }

  const { evento: ev, caso = {} } = d;
  const br = ev.branding || {};
  const nombre = caso.titulo || ev.titulo;
  const lugar = [ev.lugar, ev.ciudad].filter(Boolean).join(', ');
  const fechas = ev.fecha_fin && fmtFecha(ev.fecha_fin) !== fmtFecha(ev.fecha_inicio)
    ? `${fmtFecha(ev.fecha_inicio)} al ${fmtFecha(ev.fecha_fin)}` : fmtFecha(ev.fecha_inicio);
  const cifras = cifrasCuradas(caso);
  const redes = (ev.redes || []).filter(r => /^https?:\/\//i.test(r?.url || ''));
  const galeria = (ev.gallery || []).filter(Boolean).slice(0, 9);
  const palabras = String(nombre).split(/\s+/).filter(Boolean);
  const hayRelato = Boolean(caso.necesidad) || (caso.ayuda || []).length > 0;
  const estilo = {
    '--ci-p': paleta.primario, '--ci-bg': paleta.fondo, '--ci-tx': paleta.texto,
    '--ci-su': paleta.suave, '--ci-ac': paleta.acento,
  };

  return (
    <div ref={raiz} className="ci" style={estilo}>
      <Link to={RUTA_CADENA} className="ci-volver" aria-label="Volver a la cadena de casos">
        <span aria-hidden="true">←</span> Volver a la cadena
      </Link>

      {/* Hero: portada con paralaje + eslabones de contorno flotando. */}
      <header className={`ci-hero ${ev.cover_url ? '' : 'ci-sin-portada'}`}>
        <div className="ci-fondo" data-par="0.25" aria-hidden="true">
          {ev.cover_url && <img src={ev.cover_url} alt="" decoding="async" />}
        </div>
        <div className="ci-malla" aria-hidden="true" />
        <div className="ci-anillos" aria-hidden="true">
          <span className="a1" data-par="0.3"><span className="giro" style={{ display: 'block' }}><EslabonContorno color={paleta.primario} grosor={9} /></span></span>
          <span className="a2" data-par="-0.12"><span className="giro" style={{ display: 'block', animationDelay: '-3s' }}><EslabonContorno color={paleta.acento} grosor={7} /></span></span>
          <span className="a3" data-par="0.18"><span className="giro" style={{ display: 'block', animationDelay: '-6s' }}><EslabonContorno color={paleta.primario} grosor={6} /></span></span>
        </div>

        <div className="ci-contenedor ci-hero-cuerpo">
          {br.logo_url && <img src={br.logo_url} alt="" className="ci-logo" />}
          <p className="ci-etiqueta" style={{ marginTop: 18 }}>{[ev.categoria, 'Caso de éxito'].filter(Boolean).join(' · ')}</p>
          <h1 className="ci-titulo" ref={titulo} tabIndex={-1}>
            {palabras.map((p, i) => <Fragment key={i}><span className="p" style={{ '--i': i }}>{p}</span>{' '}</Fragment>)}
          </h1>
          <p className="ci-meta">{[fechas, lugar].filter(Boolean).join(' · ')}</p>
          {caso.resumen && <p className="ci-resumen">{caso.resumen}</p>}
        </div>
        <span className="ci-baja" aria-hidden="true" />
      </header>

      {cifras.length > 0 && (
        <section className="ci-seccion" aria-labelledby="ci-cifras">
          <div className="ci-contenedor">
            <h2 id="ci-cifras" className="ci-h2" data-rev>El evento en números</h2>
            <div className="ci-cifras">
              {cifras.map((c, i) => <Cifra key={c.etiqueta} c={c} i={i} />)}
            </div>
            <p className="ci-nota" data-rev>Cifras aproximadas, redondeadas hacia abajo, tomadas de la información pública del evento.</p>
          </div>
        </section>
      )}

      {caso.necesidad && (
        <section className="ci-seccion" aria-labelledby="ci-necesidad" style={{ paddingTop: 0 }}>
          <div className="ci-contenedor ci-necesidad">
            <div data-rev="izq">
              <p className="ci-etiqueta">01</p>
              <h2 id="ci-necesidad" className="ci-h2" style={{ marginTop: 10 }}>La necesidad</h2>
            </div>
            <p data-rev style={{ '--i': 1 }}>{caso.necesidad}</p>
          </div>
        </section>
      )}

      {(caso.ayuda || []).length > 0 && (
        <section className="ci-seccion" aria-labelledby="ci-ayuda" style={{ paddingTop: 0 }}>
          <div className="ci-contenedor">
            <p className="ci-etiqueta" data-rev>02</p>
            <h2 id="ci-ayuda" className="ci-h2" data-rev style={{ marginTop: 10 }}>Cómo ayudó GESTEK</h2>
            <ol className="ci-linea" style={{ listStyle: 'none', margin: '44px 0 0' }}>
              {caso.ayuda.map((x, i) => (
                <li key={x} className="ci-paso" data-rev={i % 2 ? 'der' : 'izq'}>
                  <span className="n" aria-hidden="true">{i + 1}</span>{x}
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      {/* Banda: el título del caso cruza la pantalla con el scroll. */}
      <div className="ci-banda" aria-hidden="true">
        <div data-parx="0.35" style={{ paddingLeft: '8vw' }}>{nombre} · {nombre}</div>
      </div>

      {(caso.secciones || []).length > 0 && (
        <section className="ci-seccion" aria-label="Lo que pasó en el evento">
          <div className="ci-contenedor">
            {caso.secciones.map(sec => (
              <div key={sec.titulo} className="ci-bloque">
                <h2 className="ci-h2" data-rev style={{ fontSize: 'clamp(1.6rem,4vw,2.4rem)' }}>{sec.titulo}</h2>
                <ul className="ci-fichas" style={{ listStyle: 'none', padding: 0 }}>
                  {sec.items.map((x, i) => <li key={x} className="ci-ficha" data-rev="zoom" style={{ '--i': i % 6 }}>{x}</li>)}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {(caso.destacar || []).length > 0 && (
        <section className="ci-seccion" aria-labelledby="ci-destacar" style={{ paddingTop: 0 }}>
          <div className="ci-contenedor">
            <h2 id="ci-destacar" className="ci-h2" data-rev>Lo más destacado</h2>
            <ul className="ci-fichas" style={{ listStyle: 'none', padding: 0 }}>
              {caso.destacar.map((x, i) => <li key={x} className="ci-ficha" data-rev="zoom" style={{ '--i': i % 6 }}>{x}</li>)}
            </ul>
          </div>
        </section>
      )}

      {!hayRelato && ev.descripcion && (
        <section className="ci-seccion" aria-labelledby="ci-sobre" style={{ paddingTop: 0 }}>
          <div className="ci-contenedor ci-necesidad">
            <h2 id="ci-sobre" className="ci-h2" data-rev="izq">Sobre el evento</h2>
            <p data-rev style={{ whiteSpace: 'pre-line' }}>{ev.descripcion}</p>
          </div>
        </section>
      )}

      {galeria.length > 0 && (
        <section className="ci-seccion" aria-labelledby="ci-galeria" style={{ paddingTop: 0 }}>
          <div className="ci-contenedor">
            <h2 id="ci-galeria" className="ci-h2" data-rev>Galería</h2>
            <div className="ci-galeria">
              {galeria.map((u, i) => (
                <div key={u + i} className="ci-foto" data-rev="zoom" style={{ '--i': i % 3 }}>
                  <img src={u} alt="" loading="lazy" decoding="async" data-par={i % 2 ? '0.04' : '-0.04'} />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {caso.testimonio && (
        <section className="ci-seccion" style={{ paddingTop: 0 }}>
          <div className="ci-contenedor">
            <blockquote className="ci-cita" data-rev>
              <p>&ldquo;{caso.testimonio}&rdquo;</p>
              {caso.testimonio_autor && <footer style={{ marginTop: 14, color: 'var(--ci-su)', fontSize: 14 }}>{caso.testimonio_autor}</footer>}
            </blockquote>
          </div>
        </section>
      )}

      {redes.length > 0 && (
        <section className="ci-seccion" aria-labelledby="ci-redes" style={{ paddingTop: 0 }}>
          <div className="ci-contenedor">
            <h2 id="ci-redes" className="ci-h2" data-rev style={{ fontSize: 'clamp(1.4rem,3.4vw,2rem)' }}>Sigue al evento</h2>
            <div className="ci-fichas">
              {redes.map(r => (
                <a key={r.url} href={r.url} target="_blank" rel="noopener noreferrer" className="ci-ficha" data-rev style={{ textDecoration: 'none', color: 'inherit' }}>
                  {RED_ETIQUETA[String(r.tipo).toLowerCase()] || r.tipo}
                </a>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="ci-cierre" aria-labelledby="ci-cierre">
        <div className="ci-anillos" aria-hidden="true">
          <span className="a3" style={{ left: '6%', top: '14%' }} data-par="0.2"><span className="giro" style={{ display: 'block' }}><EslabonContorno color={paleta.primario} grosor={6} /></span></span>
          <span className="a2" style={{ right: '6%', top: '30%' }} data-par="-0.15"><span className="giro" style={{ display: 'block', animationDelay: '-4s' }}><EslabonContorno color={paleta.acento} grosor={6} /></span></span>
        </div>
        <div className="ci-contenedor">
          <h2 id="ci-cierre" className="ci-h2" data-rev>¿Quieres un evento así?</h2>
          <p data-rev style={{ '--i': 1, marginTop: 14, color: 'var(--ci-su)', fontSize: 18 }}>
            Habla con GESTEK y monta el tuyo con las mismas herramientas.
          </p>
          <div data-rev style={{ '--i': 2, marginTop: 28, display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <Link to="/cotizar" className="ci-boton p">Cotiza tu evento</Link>
            <Link to={RUTA_CADENA} className="ci-boton s">Ver más casos</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
