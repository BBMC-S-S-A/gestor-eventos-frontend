import { Link } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import CierrePublico from './landing/CierrePublico.jsx';
import CasosDestacados from './landing/CasosDestacados.jsx';
import CadenaEslabones from './landing/CadenaEslabones.jsx';
import { useI18n } from '../../context/I18nContext.jsx';

function useReveal(threshold = 0.15) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisible(true); obs.disconnect(); } }, { threshold });
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return [ref, visible];
}

const STEPS = [
  {
    n: '01',
    title: 'Crea tu cuenta',
    desc: 'Registro en 2 pasos. Datos básicos + perfil del organizador. Sin tarjeta de crédito, sin demos, sin esperas.',
    detail: 'Confirmas el email con un enlace seguro y entras directo al panel de organizador. Todo lo principal queda activado desde el segundo uno.',
  },
  {
    n: '02',
    title: 'Configura tu entorno de trabajo',
    desc: 'Cuéntanos en lenguaje natural qué tipo de eventos organizas: Gestbot propone la estructura inicial, o usa el wizard paso a paso.',
    detail: 'Industria, frecuencia, tamaño promedio y modalidad. Con eso el agente prepara plantillas, agenda base y copy de invitación. Tú ajustas, no empiezas en blanco.',
  },
  {
    n: '03',
    title: 'Crea el evento (wizard 4 pasos)',
    desc: 'Información general, espacios y accesos, identidad y marca, y revisión final antes de publicar. Diseñado para no saltarse pasos críticos.',
    detail: 'Cada paso valida campos obligatorios y muestra preview de la card pública en tiempo real. Puedes guardar como borrador y volver cuando quieras.',
  },
  {
    n: '04',
    title: 'Comparte y vende boletas',
    desc: 'Tu evento tiene su propia página pública, con su dirección para compartir. Se paga por transferencia Bre-B a tu llave o QR, o en línea con Mercado Pago o Wompi.',
    detail: 'El dinero llega directo a tu cuenta o a tu pasarela; GESTEK no lo toca ni lo retiene. El asistente recibe su boleta y su comprobante por correo.',
  },
  {
    n: '05',
    title: 'Gestiona la asistencia con QR',
    desc: 'Cada inscrito recibe un QR único. Escanea en la entrada para check-in, escanea de nuevo para check-out. Métricas en tiempo real.',
    detail: 'Opción de check-in por estación si tienes varios accesos. Lista de espera automática cuando el cupo se llena.',
  },
  {
    n: '06',
    title: 'Activa gamificación y notificaciones',
    desc: 'Asigna puntos por asistencia, talleres, networking. Crea misiones. Manda recordatorios automáticos por email antes y durante el evento.',
    detail: 'Ranking visible en tiempo real, badges desbloqueables, recordatorios programados a T-7d, T-1d, T-1h. Todo configurable por evento.',
  },
  {
    n: '07',
    title: 'Mide, mejora, repite',
    desc: 'Panel con asistencia, ocupación, conversión e ingresos. Exporta a Excel o PDF y conecta tu CRM con la API y los webhooks.',
    detail: 'Analytics del evento: ventas, conversión, tráfico y embudo, con reportes avanzados en camino.',
  },
];

const FAQ_FLOW = [
  { q: '¿Cuánto tiempo tarda crear un evento desde cero?', a: 'Entre 5 y 10 minutos con el wizard. Con Gestbot, baja a 1-2 minutos porque te genera la estructura base.' },
  { q: '¿Necesito instalar algo?', a: 'No. Todo corre en el navegador. El escáner de QR funciona desde la cámara del móvil de tu coordinador.' },
  { q: '¿Puedo importar asistentes de un Excel?', a: 'Sí. Desde el panel del evento subes un CSV con nombre y email, y la plataforma genera los QR e invitaciones.' },
];

export default function ComoFuncionaPage() {
  return (
    <>
      <Hero />
      <Flow />
      <CasosDestacados className="bg-surface/20 border-y border-border" />
      <Integrations />
      <MiniFAQ />
      <CierrePublico />
    </>
  );
}

function Hero() {
  const { t } = useI18n();
  return (
    <section className="relative px-5 sm:px-8 pt-8 pb-16 max-w-5xl mx-auto text-center overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[400px] bg-primary/10 blur-[140px] rounded-full animate-[glowPulse_6s_ease-in-out_infinite]" />
      </div>
      <p className="relative text-sm uppercase tracking-widest text-primary-light font-semibold mb-4">{t('Cómo funciona')}</p>
      <h1 className="relative text-5xl sm:text-6xl font-bold font-display tracking-tight text-text-1 leading-[1.05] mb-6">
        {t('De idea a evento publicado,')}<br />{t('en')} <span className="bg-gradient-to-br from-primary-light to-accent-light bg-clip-text text-transparent">{t('menos de una tarde')}</span>
      </h1>
      <p className="relative text-lg text-text-2 max-w-2xl mx-auto leading-relaxed">
        {t('GESTEK guía cada paso del ciclo de vida del evento, desde la creación hasta el análisis post-evento, sin que tengas que ensamblar 5 herramientas distintas.')}
      </p>
      <div className="relative mt-9 flex flex-col sm:flex-row items-center justify-center gap-3">
        <Link to="/register" className="px-7 py-3.5 rounded-full text-base font-semibold text-[#15171C] bg-gradient-primary transition-all shadow-glow">
          {t('Probar GESTEK')}
        </Link>
        <Link to="/producto" className="px-7 py-3.5 rounded-full text-base font-medium text-text-1 border border-border-2 hover:bg-surface-2 transition-colors">
          {t('Ver todas las funciones')}
        </Link>
      </div>
    </section>
  );
}

function Flow() {
  const { t } = useI18n();
  return (
    <section className="px-5 sm:px-8 py-20 max-w-5xl mx-auto">
      <div className="text-center mb-14">
        <p className="text-sm uppercase tracking-widest text-primary-light font-semibold mb-4">{t('El flujo, paso a paso')}</p>
        <h2 className="text-4xl sm:text-5xl font-bold font-display tracking-tight text-text-1 leading-tight">
          {t('Siete eslabones. Si falta uno, la cadena se rompe.')}
        </h2>
      </div>

      <CadenaEslabones pasos={STEPS}>
        {(paso, i) => <TarjetaPaso paso={paso} index={i} />}
      </CadenaEslabones>
    </section>
  );
}

/* La tarjeta de cada paso. El eslabón lo dibuja CadenaEslabones; aquí solo va
   lo que se lee, que no gira ni cambia de tamaño: girar el texto sería
   bonito un segundo e ilegible el resto. */
function TarjetaPaso({ paso, index }) {
  const { t } = useI18n();
  const [ref, visible] = useReveal(0.2);
  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${index * 50}ms` }}
      className={`rounded-3xl border border-border bg-surface/40 hover:bg-surface/70
                  hover:border-primary/30 transition-all duration-700 p-6 sm:p-7
                  ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <span className="lg:hidden inline-block text-xs font-mono text-primary tracking-widest mb-2">{paso.n}</span>
          <h3 className="text-xl sm:text-2xl font-bold font-display text-text-1 mb-3">{t(paso.title)}</h3>
          <p className="text-base text-text-2 leading-relaxed mb-3">{t(paso.desc)}</p>
          <p className="text-sm text-text-3 leading-relaxed">{t(paso.detail)}</p>
        </div>
        <span className="hidden lg:inline-flex items-center px-3 py-1 rounded-full bg-primary/10 border border-primary/20
                         text-xs font-semibold text-primary tracking-wider uppercase whitespace-nowrap flex-shrink-0">
          {t('Incluido')}
        </span>
      </div>
    </div>
  );
}

function Integrations() {
  const { t } = useI18n();
  return (
    <section className="px-5 sm:px-8 py-20 max-w-3xl mx-auto text-center">
      <p className="text-sm uppercase tracking-widest text-primary-light font-semibold mb-4">{t('Conéctalo con lo tuyo')}</p>
      <h2 className="text-3xl sm:text-4xl font-bold font-display tracking-tight text-text-1 leading-tight mb-5">
        {t('API REST y webhooks para conectarlo con tu CRM, tu correo o tus hojas de cálculo')}
      </h2>
      <p className="text-base sm:text-lg text-text-2 max-w-xl mx-auto">
        {t('Una API de lectura con token y webhooks firmados que avisan al publicar un evento, al pagarse una boleta y en cada check-in. Tu equipo técnico (o el nuestro) lo conecta con las herramientas que ya usas.')}{' '}
        <Link to="/producto" className="underline hover:text-text-1">{t('Ver más en Producto')}</Link>
      </p>
    </section>
  );
}

function MiniFAQ() {
  const { t } = useI18n();
  const [open, setOpen] = useState(0);
  return (
    <section className="px-5 sm:px-8 py-20 max-w-3xl mx-auto">
      <h2 className="text-3xl sm:text-4xl font-bold font-display text-text-1 text-center mb-10">
        {t('Preguntas sobre el flujo')}
      </h2>
      <div className="space-y-3">
        {FAQ_FLOW.map((f, i) => {
          const isOpen = open === i;
          return (
            <div key={f.q} className="rounded-2xl border border-border bg-surface/40 overflow-hidden">
              <button onClick={() => setOpen(isOpen ? -1 : i)} className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left hover:bg-surface/60 transition-colors">
                <span className="text-base font-medium text-text-1">{t(f.q)}</span>
                <svg className={`w-4 h-4 text-text-2 transition-transform flex-shrink-0 ${isOpen ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>
              <div className={`overflow-hidden transition-all duration-300 ${isOpen ? 'max-h-96' : 'max-h-0'}`}>
                <p className="px-5 pb-5 text-base text-text-2 leading-relaxed">{t(f.a)}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

