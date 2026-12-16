/* src/pages/public/landing/AftermovieHero.jsx
 * Aftermovie en la pantalla inicial de la landing:
 *   - Si existe un MP4 configurado en public/aftermovie.json, reproduce el video real.
 *   - Mientras tanto, presenta un reel cinematográfico interactivo con las fotos reales
 *     de Festech Ibagué y Festech Honda (Ken Burns suave, capítulos y controles). */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

const ESCENAS_AFTERMOVIE = [
  {
    src: '/destacados/festech/03-ibague-robot-publico.webp',
    etiqueta: 'Festech Ibagué',
    titulo: 'Más de 7.000 ingresos validados en 3 días',
    sub: 'Más de 3.000 boletas emitidas y 2 puertas simultáneas operando sin caídas.',
  },
  {
    src: '/destacados/honda/05-honda-escenario.jpg',
    etiqueta: 'IV Fittca · Honda',
    titulo: 'Operación real en campo abierto, incluso sin señal',
    sub: 'Escaneo QR offline con sincronización automática al volver internet.',
  },
  {
    src: '/destacados/festech/04-ibague-torneo-gamer.webp',
    etiqueta: 'Torneos y arena',
    titulo: 'Competencias, stands y gastronomía en vivo',
    sub: 'Llaves, ranking en tiempo real y POS integrado.',
  },
  {
    src: '/destacados/honda/04-honda-dia1.jpg',
    etiqueta: 'Gala IV Fittca',
    titulo: 'Delegaciones y comunidad conectadas de principio a fin',
    sub: 'Cada jornada registrada y trazable desde el panel.',
  },
  {
    src: '/destacados/honda/06-honda-cierre.jpg',
    etiqueta: 'Rutas y experiencias',
    titulo: 'De la apertura al cierre sin hojas de cálculo',
    sub: 'Tu marca adelante, Gestek operando detrás.',
  },
];

export default function AftermovieHero() {
  const [videoUrl, setVideoUrl] = useState('');
  const [reproduciendoVideo, setReproduciendoVideo] = useState(false);
  const [indice, setIndice] = useState(0);
  const [pausado, setPausado] = useState(false);

  useEffect(() => {
    let vivo = true;
    fetch('/aftermovie.json', { cache: 'no-cache' })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        if (vivo && j?.url && /^(https:\/\/|\/)/.test(String(j.url))) {
          setVideoUrl(String(j.url));
        }
      })
      /* si no hay json externo se usa el reel visual integrado */
      .catch(() => {});
    return () => { vivo = false; };
  }, []);

  useEffect(() => {
    if (pausado || reproduciendoVideo) return undefined;
    const t = setInterval(() => {
      setIndice((i) => (i + 1) % ESCENAS_AFTERMOVIE.length);
    }, 4800);
    return () => clearInterval(t);
  }, [pausado, reproduciendoVideo]);

  const actual = ESCENAS_AFTERMOVIE[indice];

  return (
    <section id="aftermovie" className="px-4 sm:px-6 lg:px-10 pb-10 sm:pb-16">
      <div className="max-w-[1440px] mx-auto">
        <div className="relative rounded-[28px] overflow-hidden border border-border-2 bg-[#0D1018] shadow-[0_24px_70px_rgba(0,0,0,0.28)]">
          <div className="relative aspect-[16/10] sm:aspect-[21/9] w-full overflow-hidden">
            {videoUrl && reproduciendoVideo ? (
              <video
                className="absolute inset-0 w-full h-full object-cover bg-black"
                controls
                autoPlay
                playsInline
                preload="metadata"
                src={videoUrl}
              />
            ) : (
              <>
                {ESCENAS_AFTERMOVIE.map((esc, idx) => (
                  <img
                    key={esc.src}
                    src={esc.src}
                    alt={esc.titulo}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    className={`absolute inset-0 w-full h-full object-cover transition-all duration-1000 ease-out ${
                      idx === indice ? 'opacity-100 scale-105' : 'opacity-0 scale-100 pointer-events-none'
                    }`}
                  />
                ))}
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/30 to-black/25" />

                {/* Barra superior del aftermovie */}
                <div className="absolute top-3.5 left-4 right-4 flex items-center justify-between gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-2 rounded-full bg-black/60 backdrop-blur-md border border-white/15 px-3.5 py-1 text-[11.5px] sm:text-[12.5px] font-bold uppercase tracking-wider text-[#FFDB65]">
                    <span className="w-2 h-2 rounded-full bg-[#FFDB65] animate-pulse" />
                    Aftermovie · {actual.etiqueta}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {videoUrl && (
                      <button
                        type="button"
                        onClick={() => setReproduciendoVideo(true)}
                        className="rounded-full bg-[#FFDB65] text-[#141417] px-3.5 py-1 text-[12px] font-bold hover:opacity-90"
                      >
                        Reproducir video completo
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setPausado((p) => !p)}
                      className="rounded-full bg-black/60 backdrop-blur-md border border-white/20 px-3 py-1 text-[12px] font-semibold text-white hover:bg-black/80"
                    >
                      {pausado ? 'Reanudar' : 'Pausar'}
                    </button>
                  </div>
                </div>

                {/* Contenido inferior + selector de escenas */}
                <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-7 sm:right-7 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                  <div className="max-w-xl">
                    <h2 className="text-[22px] sm:text-[32px] font-bold font-display text-white leading-[1.12]">
                      {actual.titulo}
                    </h2>
                    <p className="mt-1.5 text-[13.5px] sm:text-[15px] text-white/85 leading-relaxed">
                      {actual.sub}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 flex-wrap">
                    <div className="flex items-center gap-1.5">
                      {ESCENAS_AFTERMOVIE.map((esc, idx) => (
                        <button
                          key={esc.src}
                          type="button"
                          onClick={() => setIndice(idx)}
                          aria-label={`Escena ${idx + 1}: ${esc.etiqueta}`}
                          className={`h-2 rounded-full transition-all ${
                            idx === indice ? 'w-7 bg-[#FFDB65]' : 'w-2 bg-white/40 hover:bg-white/70'
                          }`}
                        />
                      ))}
                    </div>
                    <Link
                      to="/casos/festech-honda"
                      className="rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/25 px-4 py-1.5 text-[12.5px] font-semibold text-white transition-colors"
                    >
                      Ver Festech Honda
                    </Link>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
