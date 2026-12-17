import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { eventosApi } from '../../api/eventos.js';
import { buscarCasoOficialPorSlug } from '../../data/casosDestacadosCatalogo.js';
import { fmtFecha } from '../../lib/casoExito.js';
import { cifrasCuradas, paletaDelCaso, RUTA_CADENA } from '../../lib/cadenaCasos.js';
import { useEscena } from './landing/caso/useEscena.js';
import './landing/caso/casoInmersivo.css';

/* Landing inmersiva con Hero Sticky Scrollytelling estilo IV FITTCA (`/casos/:slug`).
   El Hero de 300vh convierte el scroll continuo en crossfade fotográfico con zoom de
   cámara suave, capítulos dinámicos y barra de progreso dorada fija en la base. */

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
  const [progresoHero, setProgresoHero] = useState(0);
  const [jornadaActiva, setJornadaActiva] = useState(0);
  const raiz = useRef(null);
  const heroTrackRef = useRef(null);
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

  /* Progreso continuo 0..1 del Hero Sticky Scrollytelling */
  useEffect(() => {
    if (estado !== 'ok') return undefined;
    let raf = 0;
    const medir = () => {
      raf = 0;
      const el = heroTrackRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const recorrido = el.offsetHeight - window.innerHeight;
      if (recorrido <= 0) { setProgresoHero(0); return; }
      setProgresoHero(Math.min(1, Math.max(0, -rect.top / recorrido)));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(medir); };
    medir();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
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

  /* Escenas del Hero Sticky Scrollytelling */
  const fotosHero = galeria.length > 0 ? galeria.slice(0, 4) : (ev.cover_url ? [ev.cover_url] : []);
  const escenasHero = [
    {
      etiqueta: '01 · El escenario en vivo',
      subtitulo: caso.resumen || ev.categoria || 'Operación real en terreno',
      foto: fotosHero[0] || ev.cover_url,
    },
    {
      etiqueta: '02 · El reto en campo',
      subtitulo: ev.problematica || caso.necesidad || 'Alta exigencia operativa durante la jornada.',
      foto: fotosHero[1] || fotosHero[0] || ev.cover_url,
    },
    {
      etiqueta: '03 · Solución consolidada',
      subtitulo: ev.solucion || (caso.ayuda || [])[0] || 'Plataforma preparada para operar sin frenos.',
      foto: fotosHero[2] || fotosHero[0] || ev.cover_url,
    },
  ];

  const totalEscenas = escenasHero.length;
  const escenaIdx = Math.min(totalEscenas - 1, Math.floor(progresoHero * totalEscenas));
  const escenaActual = escenasHero[escenaIdx];
  const progresoPct = Math.round(progresoHero * 100);
  const zoomFoto = 1.02 + progresoHero * 0.14;

  const saltarEscenaHero = (idx) => {
    const el = heroTrackRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const recorrido = Math.max(1, el.offsetHeight - window.innerHeight);
    window.scrollTo({ top: top + (idx / totalEscenas) * recorrido + 10, behavior: 'smooth' });
  };

  const irACapitulo = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const idxSeguro = Math.min(jornadaActiva, Math.max(0, galeria.length - 1));
  const fotoActual = galeria[idxSeguro];
  const infoJornada = jornadas[idxSeguro];

  return (
    <div ref={raiz} className="ci" style={estilo}>
      {/* Botón flotante limpio para volver a la cadena (sin flechas) */}
      <div className="fixed top-20 left-4 z-40">
        <Link
          to={RUTA_CADENA}
          className="inline-flex items-center gap-2 rounded-2xl border border-white/20 bg-black/75 backdrop-blur-md px-4 py-2 text-[14px] font-semibold text-white hover:bg-black/90 transition-colors"
          aria-label="Volver a la cadena de casos"
        >
          Volver a la cadena
        </Link>
      </div>

      {/* Hero Sticky Scrollytelling de 280vh con crossfade fotográfico y barra inferior */}
      <header ref={heroTrackRef} className="relative w-full" style={{ height: '280vh' }}>
        <div className="sticky top-0 h-[100svh] w-full overflow-hidden flex flex-col justify-between bg-[#080B10]">
          {/* Capas fotográficas con crossfade y zoom ligado al scroll */}
          <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
            {escenasHero.map((esc, idx) => esc.foto && (
              <img
                key={esc.etiqueta}
                src={esc.foto}
                alt=""
                loading={idx === 0 ? 'eager' : 'lazy'}
                className="absolute inset-0 w-full h-full object-cover"
                style={{
                  opacity: idx === escenaIdx ? 0.52 : 0,
                  transform: `scale(${idx === escenaIdx ? zoomFoto.toFixed(3) : 1.1})`,
                  transition: 'opacity 700ms ease, transform 180ms linear',
                }}
              />
            ))}
            <div className="absolute inset-0 bg-gradient-to-r from-black/92 via-black/70 to-black/35" />
            <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-transparent to-black/45" />
          </div>

          <div className="relative z-10 flex-1 flex items-center px-4 sm:px-6 lg:px-10 pt-24 pb-12">
            <div className="w-full max-w-[1400px] mx-auto grid lg:grid-cols-[1.1fr_0.9fr] gap-8 lg:gap-12 items-center">
              <div className="space-y-4">
                {br.logo_url && <img src={br.logo_url} alt="" className="ci-logo" />}
                <p className="inline-flex items-center gap-2 rounded-full border border-[#FFDB65]/40 bg-black/55 backdrop-blur px-4 py-1.5 text-[12.5px] font-bold uppercase tracking-wider text-[#FFDB65]">
                  {[ev.categoria, ev.estadoCobertura || 'Caso de éxito'].filter(Boolean).join(' · ')}
                </p>
                <h1 className="ci-titulo" ref={titulo} tabIndex={-1} style={{ marginTop: 8 }}>
                  {palabras.map((p, i) => <Fragment key={i}><span className="p" style={{ '--i': i }}>{p}</span>{' '}</Fragment>)}
                </h1>
                <p className="ci-meta" style={{ fontSize: 'clamp(1rem, 1.5vw, 1.2rem)' }}>
                  {[fechas, lugar].filter(Boolean).join(' · ')}
                </p>
                <div className="pt-3 flex flex-wrap items-center gap-3">
                  <button type="button" onClick={() => irACapitulo('ci-cifras')} className="ci-boton p">
                    Ver cifras y recorrido
                  </button>
                  <Link to="/cotizar" className="ci-boton s">
                    Cotizar un evento similar
                  </Link>
                </div>
              </div>

              {/* Tarjeta narrativa que muta según el progreso del scroll */}
              <div className="rounded-3xl border border-white/20 bg-black/70 backdrop-blur-xl p-6 sm:p-8 shadow-2xl space-y-4">
                <p className="text-[12.5px] font-bold uppercase tracking-wider text-[#FFDB65]">
                  {escenaActual.etiqueta}
                </p>
                <p className="text-[18px] sm:text-[21px] font-semibold text-white leading-relaxed">
                  {escenaActual.subtitulo}
                </p>
                {cifras.length > 0 && (
                  <div className="grid grid-cols-3 gap-2.5 pt-3 border-t border-white/15 text-center">
                    {cifras.slice(0, 3).map((c) => (
                      <div key={c.etiqueta} className="rounded-2xl bg-white/8 p-3">
                        <p className="text-[18px] sm:text-[22px] font-bold text-[#FFDB65] leading-tight">{c.valor}</p>
                        <p className="text-[11.5px] text-white/80 mt-0.5 leading-tight">{c.etiqueta}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Barra inferior fija del Hero estilo IV FITTCA */}
          <div className="relative z-20 px-4 sm:px-6 lg:px-10 pb-5 pt-3 border-t border-white/15 bg-black/60 backdrop-blur-md">
            <div className="max-w-[1400px] mx-auto flex flex-col sm:flex-row sm:items-center gap-3">
              <span className="text-[13.5px] font-bold text-[#FFDB65] sm:min-w-[230px]">
                {escenaActual.etiqueta}
              </span>
              <div className="flex-1 flex items-center gap-3">
                <div className="flex-1 h-1.5 rounded-full bg-white/15 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#FFDB65] transition-[width] duration-150"
                    style={{ width: `${Math.max(5, progresoPct)}%` }}
                  />
                </div>
                <div className="hidden md:flex items-center gap-1.5">
                  {escenasHero.map((e, idx) => (
                    <button
                      key={e.etiqueta}
                      type="button"
                      onClick={() => saltarEscenaHero(idx)}
                      aria-label={`Ir a ${e.etiqueta}`}
                      className={`h-2.5 rounded-full transition-all ${
                        idx === escenaIdx ? 'w-7 bg-[#FFDB65]' : 'w-2.5 bg-white/30 hover:bg-white/60'
                      }`}
                    />
                  ))}
                </div>
              </div>
              <span className="hidden sm:inline text-[12.5px] font-semibold uppercase tracking-wider text-white/75 sm:min-w-[130px] text-right">
                {progresoPct < 95 ? 'Desplázate' : 'Sigue bajando'}
              </span>
            </div>
          </div>
        </div>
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

      {/* Recorrido interactivo paso a paso por jornadas reales */}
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
