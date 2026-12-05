import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { eventosApi } from '../../api/eventos.js';
import { valorDeCifra, fmtFecha } from '../../lib/casoExito.js';
import CadenaSerpiente from './landing/CadenaSerpiente.jsx';

/* Casos de éxito — vitrina de eventos ya realizados en GESTEK.
   Sólo cifras agregadas y anónimas; nada personal ni del organizador. */

export default function CasosPage() {
  const [casos, setCasos] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Casos de éxito | GESTEK';
    let vivo = true;
    eventosApi.casosPublicos()
      .then(d => { if (vivo) setCasos(d?.casos || []); })
      .catch(e => { if (vivo) setError(e.message || 'No se pudieron cargar los casos.'); });
    return () => { vivo = false; };
  }, []);

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-16">
      <header className="max-w-2xl mb-8 sm:mb-12">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary mb-2">Casos de éxito</p>
        <h1 className="text-3xl sm:text-5xl font-bold text-text-1 leading-tight">Eventos reales, resultados reales</h1>
        <p className="mt-3 text-text-2 text-base sm:text-lg">
          Aquí presentamos los eventos que se llevaron de manera masiva y fueron recibidos con muy buen feedback.
        </p>
      </header>

      {error && <p className="text-danger text-sm">{error}</p>}
      {!casos && !error && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2].map(i => <div key={i} className="card h-72 animate-pulse" />)}
        </div>
      )}
      {casos && casos.length === 0 && (
        <p className="text-text-2">Pronto publicaremos los primeros casos.</p>
      )}
      {/* Escritorio: los casos como un camino, la cadena de GESTEK en serpiente.
          Móvil: la lista de tarjetas de siempre. */}
      {casos && casos.length > 0 && (
        <div className="hidden md:block">
          <CadenaSerpiente casos={casos} />
        </div>
      )}
      {casos && casos.length > 0 && (
        <div className="grid gap-4 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3 md:hidden">
          {casos.map(c => (
            <Link key={c.slug} to={`/casos/${c.slug}`} className="card overflow-hidden group flex flex-col hover:border-primary/40 transition-colors">
              <div className="aspect-[16/9] bg-surface-2 overflow-hidden">
                {c.cover_url && <img src={c.cover_url} alt="" loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />}
              </div>
              <div className="p-4 sm:p-5 flex-1 flex flex-col gap-3">
                <div>
                  <p className="text-xs text-text-3">{[c.categoria, c.ciudad || c.location_nombre].filter(Boolean).join(' · ')}</p>
                  <h2 className="text-lg font-semibold text-text-1 mt-0.5">{c.titulo}</h2>
                  <p className="text-xs text-text-3 mt-0.5">{fmtFecha(c.fecha_inicio)}</p>
                </div>
                <div className="grid grid-cols-3 gap-2 mt-auto">
                  {(c.cifras || []).slice(0, 3).map(x => (
                    <div key={x.etiqueta}>
                      <p className="text-lg sm:text-xl font-bold text-primary leading-none">{valorDeCifra(x)}</p>
                      <p className="text-[11px] text-text-3 mt-1 leading-tight">{x.etiqueta}</p>
                    </div>
                  ))}
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
