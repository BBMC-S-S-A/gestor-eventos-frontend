import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import CierrePublico from './landing/CierrePublico.jsx';
import { CORREO_COTIZACION } from '../../lib/enlacesPublicos.js';
import { useI18n } from '../../context/I18nContext.jsx';

/* Precios: gratis para eventos pequeños (hasta 100 entradas por evento);
   los grandes se cotizan a la medida. No se muestran tarifas. */

const GRATIS = [
  'Página pública del evento con tu marca',
  'Registro de asistentes',
  'Boletería con código QR',
  'Check-in con QR desde el celular',
  'Correos de confirmación y recordatorio',
  'Agenda y equipo con roles',
];

const GRANDES = [
  'Todo lo del plan gratuito, sin el tope de 100 entradas',
  'Acompañamiento de nuestro equipo antes del evento',
  'Acreditación y escarapelas',
  'Rueda de negocios',
  'Torneos',
  'Soporte el día del evento',
  'Marca propia en las páginas públicas',
];

const FAQ = [
  {
    q: '¿Cómo se cobran las boletas?',
    a: 'El pago va directo del asistente a tu cuenta, con tu llave o código QR. GESTEK no toca ese dinero ni lo retiene.',
  },
  {
    q: '¿Qué pasarelas de pago puedo usar?',
    a: 'Transferencia Bre-B a tu llave o QR, y Mercado Pago o Wompi para el cobro en línea con tarjeta, PSE y otros medios. Los tiempos de acreditación son los de tu banco o pasarela.',
  },
  {
    q: '¿Qué pasa si paso de 100 entradas?',
    a: 'Tu evento no se rompe ni se borra nada. Para seguir vendiendo por encima de 100 entradas hacemos una cotización a la medida: escríbenos desde «Cotiza tu evento» y la definimos juntos.',
  },
  {
    q: '¿Necesito tarjeta para empezar?',
    a: 'No. Creas la cuenta y montas tu evento sin tarjeta ni datos de facturación.',
  },
];

function Check() {
  return (
    <svg className="w-4 h-4 mt-0.5 text-primary-light flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
    </svg>
  );
}

function Plan({ kicker, titulo, sub, items, cta, to, destacado }) {
  const { t } = useI18n();
  return (
    <article className={`rounded-3xl border p-6 sm:p-8 flex flex-col ${destacado ? 'border-primary/40 bg-surface/70 shadow-glow-sm' : 'border-border bg-surface/40'}`}>
      <p className="text-xs uppercase tracking-widest text-primary-light font-semibold mb-3">{t(kicker)}</p>
      <h2 className="text-3xl font-bold font-display text-text-1 leading-tight">{t(titulo)}</h2>
      <p className="mt-2 text-base text-text-2">{t(sub)}</p>
      <ul className="mt-6 space-y-3 flex-1">
        {items.map(i => (
          <li key={i} className="flex items-start gap-2.5 text-sm sm:text-base text-text-2">
            <Check /><span>{t(i)}</span>
          </li>
        ))}
      </ul>
      <Link
        to={to}
        className={`mt-8 block w-full text-center px-6 py-3.5 rounded-full text-base font-semibold transition-all
          ${destacado ? 'text-[#15171C] bg-gradient-primary shadow-glow-sm hover:shadow-glow' : 'text-text-1 border border-border-2 hover:bg-surface-2'}`}
      >
        {t(cta)}
      </Link>
    </article>
  );
}

export default function PreciosPage() {
  const { t } = useI18n();
  const [abierta, setAbierta] = useState(0);

  useEffect(() => { document.title = 'Precios | GESTEK'; }, []);

  return (
    <>
      <section className="px-5 sm:px-8 pt-8 pb-10 max-w-3xl mx-auto text-center">
        <p className="text-sm uppercase tracking-widest text-primary-light font-semibold mb-4">{t('Precios')}</p>
        <h1 className="text-4xl sm:text-6xl font-bold font-display tracking-tight text-text-1 leading-[1.05] mb-5">
          {t('Gratis para empezar. Para eventos grandes, cotiza.')}
        </h1>
        <p className="text-base sm:text-lg text-text-2">
          {t('Si tu evento es pequeño, lo montas tú mismo sin pagar. Si es grande, lo armamos contigo y te damos una cotización a la medida.')}
        </p>
      </section>

      <section className="px-5 sm:px-8 pb-16 max-w-5xl mx-auto grid gap-5 md:grid-cols-2">
        <Plan
          kicker="Gratis · Eventos pequeños"
          titulo="Hasta 100 entradas por evento"
          sub="Sin costo y sin tarjeta."
          items={GRATIS}
          cta="Empieza gratis"
          to="/register"
        />
        <Plan
          destacado
          kicker="Eventos grandes"
          titulo="Cotización a la medida"
          sub="Para eventos de más de 100 entradas."
          items={GRANDES}
          cta="Cotiza tu evento"
          to="/cotizar"
        />
      </section>

      <p className="px-5 -mt-8 mb-16 text-center text-sm text-text-2">
        {t('¿Prefieres escribirnos? ')}
        <a className="text-primary-light underline" href={`mailto:${CORREO_COTIZACION}`}>{CORREO_COTIZACION}</a>
      </p>

      <section className="px-5 sm:px-8 pb-20 max-w-3xl mx-auto">
        <h2 className="text-3xl font-bold font-display text-text-1 text-center mb-8">{t('Preguntas sobre precios')}</h2>
        <div className="space-y-3">
          {FAQ.map((f, i) => {
            const open = abierta === i;
            return (
              <div key={f.q} className="rounded-2xl border border-border bg-surface/40 overflow-hidden">
                <button
                  onClick={() => setAbierta(open ? -1 : i)}
                  aria-expanded={open}
                  className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left hover:bg-surface/60 transition-colors"
                >
                  <span className="text-base font-medium text-text-1">{t(f.q)}</span>
                  <svg className={`w-4 h-4 text-text-2 transition-transform flex-shrink-0 ${open ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                  </svg>
                </button>
                {open && <p className="px-5 pb-5 text-base text-text-2 leading-relaxed">{t(f.a)}</p>}
              </div>
            );
          })}
        </div>
      </section>

      <CierrePublico />
    </>
  );
}
