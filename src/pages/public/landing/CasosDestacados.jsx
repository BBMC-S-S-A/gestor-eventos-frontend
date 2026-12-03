import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { eventosApi } from '../../../api/eventos.js';
import { fmtNum } from '../../../lib/casoExito.js';
import { useI18n } from '../../../context/I18nContext.jsx';

/* «Eventos que ya confiaron en GESTEK»: los primeros casos de éxito, en el
   orden de la lista única que también pinta /casos y las piezas del inicio. Si no hay ninguno o la petición falla,
   no se pinta nada: un hueco o un error aquí no le sirve a nadie. */
export default function CasosDestacados({ className = '' }) {
  const { t } = useI18n();
  const [casos, setCasos] = useState([]);

  useEffect(() => {
    let vivo = true;
    eventosApi.casosPublicos()
      .then(d => { if (vivo) setCasos(Array.isArray(d?.casos) ? d.casos.slice(0, 4) : []); })
      .catch(() => { if (vivo) setCasos([]); });
    return () => { vivo = false; };
  }, []);

  if (!casos.length) return null;

  return (
    <section className={`px-5 sm:px-8 py-20 sm:py-24 ${className}`}>
      <div className="max-w-6xl mx-auto">
        <header className="text-center max-w-2xl mx-auto mb-10 sm:mb-14">
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-primary mb-4">{t('Casos de éxito')}</p>
          <h2 className="text-3xl sm:text-5xl font-bold font-display tracking-tight text-text-1 leading-tight">
            {t('Eventos que ya confiaron en GESTEK')}
          </h2>
        </header>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {casos.map(c => (
            <Link
              key={c.slug}
              to={`/casos/${c.slug}`}
              className="card overflow-hidden group flex flex-col hover:border-primary/40 transition-colors"
            >
              <div className="aspect-[4/3] bg-surface-2 overflow-hidden">
                {c.cover_url && (
                  <img src={c.cover_url} alt="" loading="lazy" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                )}
              </div>
              <div className="p-4 sm:p-5 flex-1 flex flex-col gap-3">
                <div>
                  {(c.ciudad || c.location_nombre) && <p className="text-xs text-text-3">{c.ciudad || c.location_nombre}</p>}
                  <h3 className="text-lg font-semibold text-text-1 mt-0.5 leading-snug">{c.titulo}</h3>
                </div>
                <div className="grid grid-cols-2 gap-2 mt-auto">
                  {(c.cifras || []).slice(0, 2).map(x => (
                    <div key={x.etiqueta}>
                      <p className="text-xl font-bold text-primary leading-none">{x.formato === 'porcentaje' ? `${fmtNum(x.valor)}%` : fmtNum(x.valor)}</p>
                      <p className="text-[11px] text-text-3 mt-1 leading-tight">{x.etiqueta}</p>
                    </div>
                  ))}
                </div>
              </div>
            </Link>
          ))}
        </div>

        <div className="mt-8 text-center">
          <Link to="/casos" className="text-sm font-medium text-primary hover:underline">{t('Ver todos los casos')}</Link>
        </div>
      </div>
    </section>
  );
}
