/* Secciones sueltas de la portada. Hoy solo queda el video: aparece cuando
   exista VIDEO_URL y, mientras sea null, no se pinta nada. */

import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../../../context/I18nContext.jsx';

function useReveal(threshold = 0.15) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const obs = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setVisible(true); obs.disconnect(); } },
      { threshold },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return [ref, visible];
}

/* ══════════════════════════════════════════════════════════════════
   VIDEO DE DEMOSTRACIÓN
   Cuando exista el video, basta con poner su URL de incrustación aquí
   (YouTube /embed/…, Vimeo /video/…) y la sección aparece y lo reproduce.
   Mientras sea null, la sección no se pinta: sin hueco ni marcador de posición.
   ══════════════════════════════════════════════════════════════════ */
export const VIDEO_URL = null;
const VIDEO_DEMO_URL = VIDEO_URL;

export function VideoDemo() {
  const { t } = useI18n();
  const [ref, visible] = useReveal(0.12);
  const [reproduciendo, setReproduciendo] = useState(false);

  if (!VIDEO_URL) return null;

  return (
    <section className="px-5 sm:px-8 py-24 sm:py-28 border-y border-border bg-surface/25">
      <div className="max-w-4xl mx-auto" ref={ref}>
        <header className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-4xl sm:text-5xl font-bold font-display tracking-tight text-text-1 leading-tight">
            {t('Míralo en un minuto')}
          </h2>
          <p className="mt-5 text-base sm:text-lg text-text-2">
            {t('Un minuto: crear el evento, publicarlo, vender la boleta y controlar el ingreso.')}
          </p>
        </header>

        <div
          className={`relative aspect-video rounded-3xl overflow-hidden border border-border-2
                      bg-sidebar shadow-card-hover transition-all duration-700
                      ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-8'}`}
        >
          {VIDEO_DEMO_URL && reproduciendo ? (
            <iframe
              src={`${VIDEO_DEMO_URL}${VIDEO_DEMO_URL.includes('?') ? '&' : '?'}autoplay=1`}
              title={t('Míralo en un minuto')}
              className="absolute inset-0 h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <>
              {/* Resplandor de latón detrás del botón */}
              <div
                className="absolute inset-0 pointer-events-none"
                style={{
                  backgroundImage:
                    'radial-gradient(30rem 18rem at 50% 45%, rgba(224,177,43,0.20), transparent 65%)',
                }}
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-6">
                <button
                  type="button"
                  onClick={() => VIDEO_DEMO_URL && setReproduciendo(true)}
                  disabled={!VIDEO_DEMO_URL}
                  aria-label={t('Míralo en un minuto')}
                  className="h-20 w-20 rounded-full bg-gradient-primary text-[#15171C] flex items-center
                             justify-center shadow-glow transition-transform enabled:hover:scale-105
                             disabled:opacity-70 disabled:cursor-default"
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" className="h-8 w-8 ml-1" aria-hidden="true">
                    <path d="M8 5.5v13l11-6.5z" />
                  </svg>
                </button>

              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
