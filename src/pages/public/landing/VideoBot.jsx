/* El hueco de video de la portada: «Conoce a GESTEK en menos de un minuto» (< 60 s).
 *
 * Va justo después de «Ya tienes el lugar. Te falta el software.».
 *
 *   · Carga diferida via IntersectionObserver + fetch('/video-bot.json').
 *   · Sin reproducción automática: arranca sólo con el toque de quien lo pulsa.
 *   · Si `public/video-bot.json` trae una URL MP4 real, reproduce `<video>` con `<track kind="subtitles">`.
 *   · Si aún no se ha subido un MP4 externo, al pulsar play reproduce el reel promocional
 *     interactivo de 45 segundos con subtítulos en vivo y fotografías reales de Festech Ibagué y Honda. */

import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useI18n } from '../../../context/I18nContext.jsx';
import { configVideoBot } from '../../../lib/videoBot.js';
import GestekMark from '../../../components/layout/GestekMark.jsx';

const ENV = {
  url: import.meta.env.VITE_VIDEO_BOT_URL,
  poster: import.meta.env.VITE_VIDEO_BOT_POSTER,
  subtitulos: import.meta.env.VITE_VIDEO_BOT_SUBTITULOS,
};

const DURACION_PROMO_SEG = 45;
const CAPITULOS_PROMO = [
  {
    inicio: 0,
    imagen: '/destacados/festech/01-ibague-latidos-de-futuro.webp',
    titulo: 'Todo tu evento en una sola plataforma',
    subtitulo: 'Conoce Gestek: del registro al cierre en menos de un minuto.',
  },
  {
    inicio: 7.5,
    imagen: '/destacados/festech/06-espinal-feria-stands.webp',
    titulo: 'Tu página marca blanca y boletería sin comisión',
    subtitulo: 'Personaliza colores, dominio y boletas con diseño propio.',
  },
  {
    inicio: 15,
    imagen: '/destacados/honda/01-honda-portada.png',
    titulo: 'Puerta ultrarrápida, incluso sin internet',
    subtitulo: 'Probado en Festech Honda: valida QR y manillas NFC sin frenar filas.',
  },
  {
    inicio: 22.5,
    imagen: '/destacados/festech/04-ibague-torneo-gamer.webp',
    titulo: 'Mapa 2D y 3D, stands con QR y plazoleta POS',
    subtitulo: 'Mide en vivo qué zonas tienen más público y opera cocina y torneos.',
  },
  {
    inicio: 30,
    imagen: '/destacados/honda/04-honda-dia1.jpg',
    titulo: 'GestBot IA y equipo coordinado en vivo',
    subtitulo: 'Arrastra un PDF para llenar formularios y controla tareas, almuerzos y equipos.',
  },
  {
    inicio: 37.5,
    imagen: '/destacados/honda/06-honda-cierre.jpg',
    titulo: 'Probado en Festech Ibagué y Festech Honda',
    subtitulo: 'Empieza gratis hasta 100 entradas o cotiza tu próximo gran evento.',
  },
];

export default function VideoBot() {
  const { t } = useI18n();
  const ref = useRef(null);
  const [cerca, setCerca] = useState(false);
  const [cfg, setCfg] = useState(() => configVideoBot(null, ENV));
  const [jugando, setJugando] = useState(false);
  const [pausado, setPausado] = useState(false);
  const [tiempo, setTiempo] = useState(0);

  /* Cerca de la pantalla: a partir de aquí se pide lo demás. */
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (typeof IntersectionObserver === 'undefined') { setCerca(true); return undefined; }
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setCerca(true); obs.disconnect(); } }, { rootMargin: '200px' });
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  useEffect(() => {
    if (!cerca) return undefined;
    let vivo = true;
    fetch('/video-bot.json', { cache: 'no-cache' })
      .then(r => (r.ok ? r.json() : null))
      .then(j => { if (vivo) setCfg(configVideoBot(j, ENV)); })
      /* Sin archivo o con un JSON roto: queda lo del build, o la portada limpia. */
      .catch(() => {});
    return () => { vivo = false; };
  }, [cerca]);

  const hayVideo = Boolean(cfg.url);

  /* Reloj del reel promocional de 45 s cuando aún no hay MP4 externo */
  useEffect(() => {
    if (!jugando || hayVideo || pausado) return undefined;
    const id = setInterval(() => {
      setTiempo((prev) => {
        if (prev + 0.25 >= DURACION_PROMO_SEG) {
          setPausado(true);
          return DURACION_PROMO_SEG;
        }
        return prev + 0.25;
      });
    }, 250);
    return () => clearInterval(id);
  }, [jugando, hayVideo, pausado]);

  const titulo = cfg.titulo || t('Conoce a GESTEK en menos de un minuto');
  const capIdx = Math.min(
    CAPITULOS_PROMO.length - 1,
    Math.floor(tiempo / (DURACION_PROMO_SEG / CAPITULOS_PROMO.length)),
  );
  const capitulo = CAPITULOS_PROMO[capIdx];
  const pct = Math.min(100, (tiempo / DURACION_PROMO_SEG) * 100);
  const fmtSeg = (s) => `0:${String(Math.floor(s)).padStart(2, '0')}`;

  const iniciarPromo = () => {
    setTiempo(0);
    setPausado(false);
    setJugando(true);
  };

  return (
    <section data-video-bot aria-labelledby="video-bot-titulo" className="px-4 sm:px-8 pb-10 sm:pb-20">
      <div ref={ref} className="max-w-4xl mx-auto">
        <header className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
          <p className="text-[12px] font-bold uppercase tracking-widest text-primary mb-2">
            Video promocional · 45 segundos
          </p>
          <h2 id="video-bot-titulo" className="text-2xl sm:text-3xl font-bold font-display tracking-tight text-text-1 leading-tight">
            {titulo}
          </h2>
          <p className="mt-2.5 text-sm sm:text-base text-text-2">
            {cfg.texto || t('Un recorrido de 45 segundos por boletería, puerta offline, mapa 3D, POS y casos reales de Festech.')}
          </p>
        </header>

        <div className="relative aspect-video rounded-3xl overflow-hidden border border-border-2 bg-[#0D1018] shadow-card-hover">
          {hayVideo && jugando ? (
            <video
              className="absolute inset-0 h-full w-full bg-black"
              controls autoPlay playsInline preload="metadata"
              poster={cfg.poster || undefined}
              aria-label={titulo}
            >
              <source src={cfg.url} />
              {cfg.subtitulos && <track kind="subtitles" srcLang="es" label="Español" src={cfg.subtitulos} default />}
              {t('Tu navegador no puede reproducir este video.')}
            </video>
          ) : !hayVideo && jugando ? (
            <div className="absolute inset-0 bg-[#0D1018]">
              <img
                key={capitulo.imagen}
                src={capitulo.imagen}
                alt={capitulo.titulo}
                loading="lazy"
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 motion-reduce:transition-none scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-black/35" />

              {/* Cabecera del reproductor promo */}
              <div className="absolute top-3 left-4 right-4 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 rounded-full bg-black/65 backdrop-blur px-3 py-1 text-[12px] font-bold text-[#FFDB65]">
                  <GestekMark size={16} />
                  Conoce Gestek · {fmtSeg(tiempo)} / 0:45
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (tiempo >= DURACION_PROMO_SEG) { setTiempo(0); setPausado(false); }
                      else setPausado((p) => !p);
                    }}
                    className="rounded-full bg-black/65 border border-white/20 px-3 py-1 text-[12px] font-semibold text-white"
                  >
                    {tiempo >= DURACION_PROMO_SEG ? 'Repetir' : (pausado ? 'Continuar' : 'Pausar')}
                  </button>
                  <button
                    type="button"
                    onClick={() => { setJugando(false); setTiempo(0); }}
                    className="rounded-full bg-black/65 border border-white/20 px-3 py-1 text-[12px] font-semibold text-white"
                  >
                    Cerrar
                  </button>
                </div>
              </div>

              {/* Titular y subtítulo sincronizado */}
              <div className="absolute inset-x-4 bottom-8 sm:bottom-10 text-center space-y-2">
                <h3 className="text-[18px] sm:text-[26px] font-bold font-display text-white drop-shadow">
                  {capitulo.titulo}
                </h3>
                <p className="inline-block rounded-xl bg-black/75 px-3.5 py-1.5 text-[12.5px] sm:text-[14.5px] text-white/95 max-w-xl">
                  {capitulo.subtitulo}
                </p>
                {tiempo >= DURACION_PROMO_SEG && (
                  <div className="pt-2 flex items-center justify-center gap-2.5 flex-wrap">
                    <Link to="/cotizar" className="rounded-full bg-[#FFDB65] text-[#141417] px-4 py-1.5 text-[13px] font-bold">
                      Cotiza tu evento
                    </Link>
                    <Link to="/register" className="rounded-full bg-white text-[#141417] px-4 py-1.5 text-[13px] font-bold">
                      Empieza gratis
                    </Link>
                  </div>
                )}
              </div>

              {/* Barra de progreso */}
              <div className="absolute bottom-0 inset-x-0 h-1.5 bg-white/20">
                <div className="h-full bg-[#FFDB65] transition-all duration-200 motion-reduce:transition-none" style={{ width: `${pct}%` }} />
              </div>
            </div>
          ) : (
            <>
              {cerca && (
                <img
                  src={cfg.poster || '/destacados/festech/01-ibague-latidos-de-futuro.webp'}
                  alt=""
                  loading="lazy"
                  decoding="async"
                  className="absolute inset-0 h-full w-full object-cover opacity-55"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/30" />
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 gap-4">
                <button
                  type="button"
                  onClick={iniciarPromo}
                  aria-label={t('Ver el video')}
                  className="h-16 w-16 sm:h-20 sm:w-20 rounded-full bg-gradient-primary text-[#15171C] shadow-glow flex items-center justify-center
                             hover:scale-105 transition-transform motion-reduce:transition-none motion-reduce:hover:scale-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
                </button>
                <span className="text-xs sm:text-sm text-white/90 bg-black/65 backdrop-blur rounded-full px-3.5 py-1 font-medium">
                  {hayVideo ? t('Con subtítulos · el sonido empieza al darle play') : t('Reproducir promo interactiva · 0:45 con subtítulos')}
                </span>
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
