import { useEffect, useState } from 'react';
import { eventosApi } from '../../../api/eventos.js';
import { fmtNum } from '../../../lib/casoExito.js';
import { useI18n } from '../../../context/I18nContext.jsx';

/* Cifras agregadas y anónimas sacadas SOLO de los casos de éxito publicados.
   Sin casos, sin cifras o con la petición caída no se pinta nada: nunca hay
   números de relleno. */
const ETIQUETA_ASISTENTES = /asistentes|asistencia/i;
const ETIQUETA_BOLETAS = /boletas|entradas/i;

export function sumarCifras(casos) {
  let asistentes = 0;
  let boletas = 0;
  for (const c of casos) {
    for (const x of c.cifras || []) {
      const v = Number(x.valor);
      if (!Number.isFinite(v) || v <= 0 || x.formato === 'porcentaje') continue;
      if (ETIQUETA_ASISTENTES.test(x.etiqueta || '')) asistentes += v;
      else if (ETIQUETA_BOLETAS.test(x.etiqueta || '')) boletas += v;
    }
  }
  return { eventos: casos.length, asistentes, boletas };
}

export default function FranjaConfianza() {
  const { t } = useI18n();
  const [datos, setDatos] = useState(null);

  useEffect(() => {
    let vivo = true;
    eventosApi.casosPublicos()
      .then(d => { if (vivo) setDatos(sumarCifras(Array.isArray(d?.casos) ? d.casos : [])); })
      .catch(() => { if (vivo) setDatos(null); });
    return () => { vivo = false; };
  }, []);

  if (!datos) return null;
  const items = [
    datos.eventos > 0 && [datos.eventos, datos.eventos === 1 ? 'evento publicado' : 'eventos publicados'],
    datos.asistentes > 0 && [datos.asistentes, 'asistentes'],
    datos.boletas > 0 && [datos.boletas, 'boletas'],
  ].filter(Boolean);
  if (!datos.asistentes && !datos.boletas) return null;

  return (
    <section aria-label={t('Cifras de eventos en GESTEK')} className="px-5 sm:px-8 py-8 border-y border-border bg-surface/30">
      <dl className="max-w-3xl mx-auto grid grid-cols-3 gap-4 text-center">
        {items.map(([n, etiqueta]) => (
          <div key={etiqueta}>
            <dd className="order-first text-2xl sm:text-4xl font-bold font-display text-primary leading-none">{fmtNum(n)}</dd>
            <dt className="mt-2 text-xs sm:text-sm text-text-3">{t(etiqueta)}</dt>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-center text-[11px] text-text-3">{t('Cifras anónimas y agregadas de los casos publicados.')}</p>
    </section>
  );
}
