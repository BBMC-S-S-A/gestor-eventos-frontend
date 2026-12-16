import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { eventosApi } from '../../api/eventos.js';
import { buscarCasoOficialPorSlug } from '../../data/casosDestacadosCatalogo.js';
import { fmtFecha } from '../../lib/casoExito.js';
import { cifrasCuradas, paletaDelCaso, RUTA_CADENA } from '../../lib/cadenaCasos.js';
import { useEscena } from './landing/caso/useEscena.js';
import './landing/caso/casoInmersivo.css';

/* Landing inmersiva e interactiva con scroll de un caso de éxito (`/casos/:slug`).
   Barra de progreso en vivo, capítulos navegables, recorrido interactivo por jornadas
   y paralaje suave impulsado por useEscena. */

const RED_ETIQUETA = {
  instagram: 'Instagram', facebook: 'Facebook', x: 'X', twitter: 'X', tiktok: 'TikTok',
  youtube: 'YouTube', linkedin: 'LinkedIn', web: 'Sitio web', whatsapp: 'WhatsApp',
};

function EslabonContorno({ color, grosor = 10 }) {
  return (
    <svg viewBox="0 0 220 142" fill="none" aria-hidden="true">
      <rect x={grosor / 2} y={grosor / 2} width={220 - grosor} height={142 - grosor} rx="71" stroke={color} strokeWidth={grosor} />
    </svg>
  );
}

function Cifra({ c, i }) {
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
  const [progresoScroll, setProgresoScroll] = useState(0);
  const [jornadaActiva, setJornadaActiva] = useState(0);
  const raiz = useRef(null);
  const titulo = useRef(null);

  useEffect(() => {
    let vivo = true;
    setEstado('cargando');
    setJornadaActiva(0);
    eventosApi.casoPublico(slug)
      .then((r) => {
        if (!vivo) return;
        const local = buscarCasoOficialPorSlug(slug);
        if (r?.evento) {
          /* Enriquece con jornadas/reto local si el backend no trae esos campos todavía */
          if (local) {
            setD({
              evento: {
                ...local.evento,
                ...r.evento,
                gallery: r.evento.gallery?.length ? r.evento.gallery : local.evento.gallery,
              },
              caso: { ...local.caso, ...(r.caso || {}) },
            });
          } else {
            setD(r);
          }
          setEstado('ok');
          return;
        }
        if (local) { setD(local); setEstado('ok'); }
        else setEstado('no');
      })
      .catch((e) => {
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

  useEffect(() => {
    if (estado !== 'ok') return;
    window.scrollTo(0, 0);
    titulo.current?.focus({ preventScroll: true });
  }, [estado, slug]);

  /* Barra de progreso interactiva vinculada al scroll */
  useEffect(() => {
    if (estado !== 'ok') return undefined;
    const actualizar = () => {
      const alto = document.documentElement.scrollHeight - window.innerHeight;
      if (alto <= 0) { setProgresoScroll(0); return; }
      setProgresoScroll(Math.min(100, Math.max(0, Math.round((window.scrollY / alto) * 100))));
    };
    actualizar();
    window.addEventListener('scroll', actualizar, { passive: true });
    return () => window.removeEventListener('scroll', actualizar);
  }, [estado]);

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
    return <div className="max-w-[1440px] mx-auto px-4 py-16"><div className="card h-96 animate-pulse" role="status" aria-label="Cargando el caso" /></div>;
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
  const redes = (ev.redes || []).filter((r) => /^https?:\/\//i.test(r?.url || ''));
  const galeria = (ev.gallery || []).filter(Boolean).slice(0, 9);
  const jornadas = Array.isArray(ev.jornadas) ? ev.jornadas : [];
  const palabras = String(nombre).split(/\s+/).filter(Boolean);
  const hayRelato = Boolean(caso.necesidad) || (caso.ayuda || []).length > 0;
  const estilo = {
    '--ci-p': paleta.primario, '--ci-bg': paleta.fondo, '--ci-tx': paleta.texto,
    '--ci-su': paleta.suave, '--ci-ac': paleta.acento,
  };

  const capitulos = [
    cifras.length > 0 && { id: 'ci-cifras', label: 'Números' },
    caso.necesidad && { id: 'ci-necesidad', label: 'El reto' },
    (caso.ayuda || []).length > 0 && { id: 'ci-ayuda', label: 'Solución' },
    galeria.length > 0 && { id: 'ci-recorrido', label: 'Recorrido' },
    galeria.length > 0 && { id: 'ci-galeria', label: 'Galería' },
  ].filter(Boolean);

  const irACapitulo = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const idxSeguro = Math.min(jornadaActiva, Math.max(0, galeria.length - 1));
  const fotoActual = galeria[idxSeguro];
  const infoJornada = jornadas[idxSeguro];

  return (
    <div ref={raiz} className="ci" style={estilo}>
      {/* Barra superior de progreso interactiva con el scroll */}
      <div className="fixed top-0 left-0 right-0 z-50 h-1 bg-black/25 pointer-events-none" aria-hidden="true">
        <div
          className="h-full transition-[width] duration-150"
          style={{ width: `${progresoScroll}%`, backgroundColor: paleta.primario }}
        />
      </div>

      {/* Navegación flotante: volver a la cadena + salto rápido por capítulos (sin flechas) */}
      <div className="ci-volver-barra fixed top-20 left-4 right-4 z-40 max-w-[1440px] mx-auto flex items-center justify-between gap-3 pointer-events-none">
        <Link
          to={RUTA_CADENA}
          className="pointer-events-auto inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-black/75 backdrop-blur-md px-4 py-2 text-[14px] font-semibold text-white hover:bg-black/90 transition-colors"
          aria-label="Volver a la cadena de casos"
        >
          Volver a la cadena
        </Link>

        {capitulos.length > 1 && (
          <nav
            aria-label="Capítulos del caso"
            className="pointer-events-auto hidden md:flex items-center gap-1 rounded-2xl border border-white/15 bg-black/75 backdrop-blur-md p-1"
          >
            {capitulos.map((cap) => (
              <button
                key={cap.id}
                type="button"
                onClick={() => irACapitulo(cap.id)}
                className="rounded-xl px-3.5 py-1.5 text-[13px] font-semibold text-white/85 hover:text-white hover:bg-white/10 transition-colors"
              >
                {cap.label}
              </button>
            ))}
            <span className="px-2.5 text-[12px] font-bold text-[#FFDB65]">{progresoScroll}%</span>
          </nav>
        )}
      </div>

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

        <div className="ci-contenedor ci-hero-cuerpo" style={{ maxWidth: 1360 }}>
          {br.logo_url && <img src={br.logo_url} alt="" className="ci-logo" />}
          <p className="ci-etiqueta" style={{ marginTop: 18 }}>
            {[ev.categoria, ev.estadoCobertura || 'Caso de éxito'].filter(Boolean).join(' · ')}
          </p>
          <h1 className="ci-titulo" ref={titulo} tabIndex={-1}>
            {palabras.map((p, i) => <Fragment key={i}><span className="p" style={{ '--i': i }}>{p}</span>{' '}</Fragment>)}
          </h1>
          <p className="ci-meta">{[fechas, lugar].filter(Boolean).join(' · ')}</p>
          {caso.resumen && <p className="ci-resumen" style={{ fontSize: 'clamp(1.05rem, 1.8vw, 1.35rem)' }}>{caso.resumen}</p>}

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => irACapitulo(capitulos[0]?.id || 'ci-cifras')}
              className="ci-boton p"
            >
              Explorar recorrido interactivo
            </button>
            <Link to="/cotizar" className="ci-boton s">
              Cotizar un evento similar
            </Link>
          </div>
        </div>
        <span className="ci-baja" aria-hidden="true" />
      </header>

      {cifras.length > 0 && (
        <section className="ci-seccion" aria-labelledby="ci-cifras">
          <div className="ci-contenedor" style={{ maxWidth: 1360 }}>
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
          <div className="ci-contenedor ci-necesidad" style={{ maxWidth: 1360 }}>
            <div data-rev="izq">
              <p className="ci-etiqueta">01 · Reto en campo</p>
              <h2 id="ci-necesidad" className="ci-h2" style={{ marginTop: 10 }}>La necesidad</h2>
            </div>
            <div className="space-y-4">
              <p data-rev style={{ '--i': 1, fontSize: 'clamp(1.1rem, 1.8vw, 1.35rem)', lineHeight: 1.65 }}>
                {caso.necesidad}
              </p>
              {ev.solucion && (
                <div
                  data-rev
                  style={{ '--i': 2 }}
                  className="rounded-2xl border border-emerald-400/35 bg-emerald-500/10 p-5"
                >
                  <p className="text-[12px] font-bold uppercase tracking-wider text-emerald-300">
                    Solución consolidada en GESTEK
                  </p>
                  <p className="mt-1.5 text-[16px] leading-relaxed text-white/90">{ev.solucion}</p>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {(caso.ayuda || []).length > 0 && (
        <section className="ci-seccion" aria-labelledby="ci-ayuda" style={{ paddingTop: 0 }}>
          <div className="ci-contenedor" style={{ maxWidth: 1360 }}>
            <p className="ci-etiqueta" data-rev>02 · Ejecución real</p>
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

      {/* Recorrido interactivo paso a paso por jornadas */}
      {galeria.length > 1 && (
        <section className="ci-seccion" aria-labelledby="ci-recorrido">
          <div className="ci-contenedor" style={{ maxWidth: 1360 }}>
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <p className="ci-etiqueta" data-rev>03 · Recorrido interactivo</p>
                <h2 id="ci-recorrido" className="ci-h2" data-rev style={{ marginTop: 8 }}>
                  Vive cada momento del evento
                </h2>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setJornadaActiva((i) => (i - 1 + galeria.length) % galeria.length)}
                  className="rounded-xl border border-white/25 bg-white/10 px-4 py-2 text-[14px] font-semibold text-white hover:bg-white/20 transition-colors"
                >
                  Anterior
                </button>
                <span className="px-3 text-[14px] font-bold text-[#FFDB65]">
                  {idxSeguro + 1} de {galeria.length}
                </span>
                <button
                  type="button"
                  onClick={() => setJornadaActiva((i) => (i + 1) % galeria.length)}
                  className="rounded-xl bg-[#FFDB65] px-4 py-2 text-[14px] font-bold text-[#141417] hover:opacity-90 transition-opacity"
                >
                  Siguiente
                </button>
              </div>
            </div>

            <div className="grid lg:grid-cols-[1.35fr_0.65fr] gap-6 items-stretch">
              <div className="relative rounded-3xl overflow-hidden border border-white/15 bg-black/50 aspect-[16/10]">
                <img
                  src={fotoActual}
                  alt={infoJornada?.titulo || `${nombre} momento ${idxSeguro + 1}`}
                  className="w-full h-full object-cover transition-all duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
                <div className="absolute bottom-5 left-5 right-5 space-y-1.5">
                  <span className="inline-block rounded-full bg-[#FFDB65] px-3 py-1 text-[12px] font-bold text-[#141417]">
                    Escena {idxSeguro + 1}
                  </span>
                  <h3 className="text-[22px] sm:text-[28px] font-bold text-white leading-tight">
                    {infoJornada?.titulo || `${nombre} · Registro ${idxSeguro + 1}`}
                  </h3>
                  {infoJornada?.detalle && (
                    <p className="text-[15.5px] sm:text-[17px] text-white/85 max-w-2xl leading-relaxed">
                      {infoJornada.detalle}
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-col gap-2.5">
                {galeria.map((u, i) => {
                  const activa = i === idxSeguro;
                  const j = jornadas[i];
                  return (
                    <button
                      key={u + i}
                      type="button"
                      onClick={() => setJornadaActiva(i)}
                      className={`flex items-center gap-3.5 rounded-2xl border p-3 text-left transition-all ${
                        activa
                          ? 'border-[#FFDB65] bg-white/15'
                          : 'border-white/10 bg-white/5 hover:bg-white/10'
                      }`}
                    >
                      <img src={u} alt="" className="w-16 h-12 rounded-xl object-cover shrink-0" loading="lazy" />
                      <div className="min-w-0">
                        <p className="text-[12px] font-bold uppercase tracking-wider text-[#FFDB65]">
                          Momento {i + 1}
                        </p>
                        <p className="text-[14.5px] font-semibold text-white truncate">
                          {j?.titulo || `Registro en terreno ${i + 1}`}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>
      )}

      {(caso.secciones || []).length > 0 && (
        <section className="ci-seccion" aria-label="Lo que pasó en el evento" style={{ paddingTop: 0 }}>
          <div className="ci-contenedor" style={{ maxWidth: 1360 }}>
            {caso.secciones.map((sec) => (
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
          <div className="ci-contenedor" style={{ maxWidth: 1360 }}>
            <h2 id="ci-destacar" className="ci-h2" data-rev>Lo más destacado</h2>
            <ul className="ci-fichas" style={{ listStyle: 'none', padding: 0 }}>
              {caso.destacar.map((x, i) => <li key={x} className="ci-ficha" data-rev="zoom" style={{ '--i': i % 6 }}>{x}</li>)}
            </ul>
          </div>
        </section>
      )}

      {!hayRelato && ev.descripcion && (
        <section className="ci-seccion" aria-labelledby="ci-sobre" style={{ paddingTop: 0 }}>
          <div className="ci-contenedor ci-necesidad" style={{ maxWidth: 1360 }}>
            <h2 id="ci-sobre" className="ci-h2" data-rev="izq">Sobre el evento</h2>
            <p data-rev style={{ whiteSpace: 'pre-line' }}>{ev.descripcion}</p>
          </div>
        </section>
      )}

      {galeria.length > 0 && (
        <section className="ci-seccion" aria-labelledby="ci-galeria" style={{ paddingTop: 0 }}>
          <div className="ci-contenedor" style={{ maxWidth: 1360 }}>
            <h2 id="ci-galeria" className="ci-h2" data-rev>Galería</h2>
            <div className="ci-galeria">
              {galeria.map((u, i) => (
                <button
                  key={u + i}
                  type="button"
                  onClick={() => { setJornadaActiva(i); irACapitulo('ci-recorrido'); }}
                  className="ci-foto text-left cursor-pointer"
                  data-rev="zoom"
                  style={{ '--i': i % 3 }}
                  aria-label={`Ver escena ${i + 1} en el recorrido interactivo`}
                >
                  <img src={u} alt="" loading="lazy" decoding="async" data-par={i % 2 ? '0.04' : '-0.04'} />
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {caso.testimonio && (
        <section className="ci-seccion" style={{ paddingTop: 0 }}>
          <div className="ci-contenedor" style={{ maxWidth: 1360 }}>
            <blockquote className="ci-cita" data-rev>
              <p>&ldquo;{caso.testimonio}&rdquo;</p>
              {caso.testimonio_autor && <footer style={{ marginTop: 14, color: 'var(--ci-su)', fontSize: 15 }}>{caso.testimonio_autor}</footer>}
            </blockquote>
          </div>
        </section>
      )}

      {redes.length > 0 && (
        <section className="ci-seccion" aria-labelledby="ci-redes" style={{ paddingTop: 0 }}>
          <div className="ci-contenedor" style={{ maxWidth: 1360 }}>
            <h2 id="ci-redes" className="ci-h2" data-rev style={{ fontSize: 'clamp(1.4rem,3.4vw,2rem)' }}>Sigue al evento</h2>
            <div className="ci-fichas">
              {redes.map((r) => (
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
        <div className="ci-contenedor" style={{ maxWidth: 1360 }}>
          <h2 id="ci-cierre" className="ci-h2" data-rev>¿Quieres un evento así?</h2>
          <p data-rev style={{ '--i': 1, marginTop: 14, color: 'var(--ci-su)', fontSize: 19 }}>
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
