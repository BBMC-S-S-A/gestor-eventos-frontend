/* El hueco de video de la portada: el bot de GESTEK hablando.
 *
 * Va justo después de «Ya tienes el lugar. Te falta el software.».
 *
 *   · Carga diferida. Nada se pide hasta que la sección está cerca de la
 *     pantalla: ni el archivo de configuración, ni la portada, ni el video. El
 *     `<video>` ni siquiera existe hasta que alguien lo pide con un toque.
 *   · Sin reproducción automática. Arranca sólo con el gesto de quien lo pulsa,
 *     que es lo que permite el sonido sin sorprender a nadie.
 *   · Subtítulos en una pista VTT (`<track>`), activados por defecto.
 *   · Respeta `prefers-reduced-motion`: sin desplazamientos ni transiciones.
 *   · La URL del video, la de su portada y la de los subtítulos salen de
 *     `public/video-bot.json` (src/lib/videoBot.js). Mientras no haya video, se
 *     enseña una portada limpia. */

import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../../context/I18nContext.jsx';
import Icono from '../../../components/ui/Iconos.jsx';
import { configVideoBot } from '../../../lib/videoBot.js';

const ENV = {
  url: import.meta.env.VITE_VIDEO_BOT_URL,
  poster: import.meta.env.VITE_VIDEO_BOT_POSTER,
  subtitulos: import.meta.env.VITE_VIDEO_BOT_SUBTITULOS,
};

export default function VideoBot() {
  const { t } = useI18n();
  const ref = useRef(null);
  const [cerca, setCerca] = useState(false);
  const [cfg, setCfg] = useState(() => configVideoBot(null, ENV));
  const [jugando, setJugando] = useState(false);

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

  const titulo = cfg.titulo || t('Conoce a GESTEK en menos de un minuto');
  const hayVideo = Boolean(cfg.url);

  return (
    <section data-video-bot aria-labelledby="video-bot-titulo" className="px-5 sm:px-8 pb-10 sm:pb-20">
      <div ref={ref} className="max-w-4xl mx-auto">
        <header className="text-center max-w-2xl mx-auto mb-5 sm:mb-8">
          <h2 id="video-bot-titulo" className="text-2xl sm:text-3xl font-bold font-display tracking-tight text-text-1 leading-tight">
            {titulo}
          </h2>
          {(cfg.texto || !hayVideo) && (
            <p className="mt-3 text-sm sm:text-base text-text-2">
              {cfg.texto || t('Muy pronto: el bot de GESTEK te cuenta en un video qué hace por tu evento.')}
            </p>
          )}
        </header>

        <div className="relative aspect-video rounded-3xl overflow-hidden border border-border-2 bg-sidebar shadow-card-hover">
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
          ) : (
            <>
              {cfg.poster && cerca ? (
                <img src={cfg.poster} alt="" loading="lazy" decoding="async" className="absolute inset-0 h-full w-full object-cover" />
              ) : (
                <div className="absolute inset-0" style={{ backgroundImage: 'radial-gradient(32rem 18rem at 50% 45%, rgba(224,177,43,0.22), transparent 68%)' }} />
              )}
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 gap-4">
                {hayVideo ? (
                  <button
                    type="button" onClick={() => setJugando(true)}
                    aria-label={t('Ver el video')}
                    className="h-16 w-16 sm:h-20 sm:w-20 rounded-full bg-gradient-primary text-[#15171C] shadow-glow flex items-center justify-center
                               hover:scale-105 transition-transform motion-reduce:transition-none motion-reduce:hover:scale-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4">
                    <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M8 5v14l11-7z" /></svg>
                  </button>
                ) : (
                  <span className="h-14 w-14 rounded-full border border-border-2 bg-surface/60 flex items-center justify-center text-primary">
                    <Icono nombre="robot" className="w-7 h-7" />
                  </span>
                )}
                {hayVideo && <span className="text-xs sm:text-sm text-text-2 bg-bg/70 rounded-full px-3 py-1">{t('Con subtítulos · el sonido empieza al darle play')}</span>}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
