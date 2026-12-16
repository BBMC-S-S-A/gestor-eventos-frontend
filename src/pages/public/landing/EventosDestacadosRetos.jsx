/* src/pages/public/landing/EventosDestacadosRetos.jsx
 * Vitrina Cristal A de Eventos destacados culminados (Festech Ibagué + Festech Honda)
 * mostrando galería real de jornadas, problemática real vivida en campo, solución aplicada
 * y confirmación de que hoy ya está cubierto de forma nativa en Gestek. */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CASOS_DESTACADOS_OFICIALES } from '../../../data/casosDestacadosCatalogo.js';

export default function EventosDestacadosRetos() {
  return (
    <section id="eventos-destacados" className="px-4 sm:px-8 py-12 sm:py-20">
      <div className="max-w-6xl mx-auto space-y-8">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#D6A526]/45 bg-[#FFDB65]/15 px-3.5 py-1 text-[12px] font-bold uppercase tracking-wider text-text-1">
              <span className="w-2 h-2 rounded-full bg-[#D6A526]" />
              Eventos destacados · Probado en campo
            </span>
            <h2 className="mt-3 text-[28px] sm:text-[40px] font-bold font-display tracking-tight text-text-1 leading-[1.12]">
              Retos reales que resolvimos en vivo
            </h2>
            <p className="mt-2 text-[15px] sm:text-[16px] text-text-2 leading-relaxed">
              Cada evento nos dejó aprendizaje real en operación. Aquí ves la problemática que enfrentamos, la solución que construimos y cómo hoy ya viene cubierta para tu evento.
            </p>
          </div>
          <Link
            to="/casos"
            className="self-start sm:self-auto rounded-full border border-border bg-surface hover:bg-surface-2 px-5 py-2.5 text-[14px] font-semibold text-text-1 transition-colors"
          >
            Ver galería de casos
          </Link>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {CASOS_DESTACADOS_OFICIALES.map((ev) => (
            <TarjetaCasoReal key={ev.slug} ev={ev} />
          ))}
        </div>
      </div>
    </section>
  );
}

function TarjetaCasoReal({ ev }) {
  const [fotoActiva, setFotoActiva] = useState(ev.cover_url);
  const fotos = (ev.gallery || []).slice(0, 6);

  return (
    <article className="rounded-[26px] border border-border bg-surface/90 overflow-hidden shadow-sm flex flex-col">
      {/* Portada principal + mini tira de jornadas del evento */}
      <div className="relative aspect-[16/9] bg-surface-2 overflow-hidden">
        <img
          src={fotoActiva}
          alt={ev.titulo}
          loading="lazy"
          className="w-full h-full object-cover transition-all duration-300"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent" />
        <div className="absolute top-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2 flex-wrap">
          <span className="rounded-full bg-black/65 backdrop-blur px-3 py-1 text-[11.5px] font-semibold text-white">
            {ev.ciudad}
          </span>
          <span className="rounded-full bg-[#14644E] px-3 py-1 text-[11.5px] font-bold text-white shadow-sm">
            {ev.estadoCobertura}
          </span>
        </div>
        <div className="absolute bottom-3.5 left-4 right-4">
          <p className="text-[11.5px] uppercase tracking-wider text-[#FFDB65] font-bold">{ev.categoria}</p>
          <h3 className="text-[22px] sm:text-[26px] font-bold font-display text-white leading-tight">{ev.titulo}</h3>
        </div>
      </div>

      {/* Mini galería clickeable de los días del evento */}
      {fotos.length > 1 && (
        <div className="flex items-center gap-1.5 px-4 pt-3 overflow-x-auto no-scrollbar">
          {fotos.map((src, idx) => (
            <button
              key={src}
              type="button"
              onClick={() => setFotoActiva(src)}
              aria-label={`Foto ${idx + 1} de ${ev.titulo}`}
              className={`shrink-0 w-14 h-10 rounded-xl overflow-hidden border-2 transition-all ${
                fotoActiva === src ? 'border-[#D6A526] scale-[1.03]' : 'border-transparent opacity-75 hover:opacity-100'
              }`}
            >
              <img src={src} alt="" loading="lazy" className="w-full h-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {/* Bloque transparente: Problemática -> Solución -> Cifras */}
      <div className="p-5 sm:p-6 flex-1 flex flex-col gap-4">
        <div className="grid grid-cols-3 gap-2.5 rounded-2xl border border-border bg-surface-2/55 p-3 text-center">
          {(ev.cifras || []).map((c) => (
            <div key={c.etiqueta}>
              <p className="text-[16px] sm:text-[18px] font-bold font-display text-text-1 leading-tight">{c.valor}</p>
              <p className="text-[11px] text-text-3 mt-0.5 leading-tight">{c.etiqueta}</p>
            </div>
          ))}
        </div>

        <div className="space-y-3 text-[14px]">
          <div className="rounded-2xl border border-warning/35 bg-warning/8 p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-warning mb-1">Problemática en campo</p>
            <p className="text-text-1 leading-relaxed">{ev.problematica}</p>
          </div>

          <div className="rounded-2xl border border-success/35 bg-success/8 p-3.5">
            <p className="text-[11px] font-bold uppercase tracking-wider text-success mb-1">Solución aplicada y cubierta</p>
            <p className="text-text-1 leading-relaxed">{ev.solucion}</p>
          </div>
        </div>

        <div className="pt-1 mt-auto flex items-center justify-between gap-3">
          <span className="text-[12.5px] font-semibold text-success">
            Disponible hoy en todos los eventos
          </span>
          <Link
            to={`/casos/${ev.slug}`}
            className="rounded-full bg-[#141417] text-white dark:bg-[#FFDB65] dark:text-[#141417] px-4 py-2 text-[13px] font-semibold hover:opacity-90 transition-opacity"
          >
            Ver historia completa
          </Link>
        </div>
      </div>
    </article>
  );
}
