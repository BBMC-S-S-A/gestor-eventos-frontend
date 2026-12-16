import { Link, useLocation } from 'react-router-dom';
import { useEffect, useRef, useState, lazy, Suspense } from 'react';
import { VideoDemo } from './landing/Secciones.jsx';
import CadenaCasos from './landing/CadenaCasos.jsx';
import AftermovieHero from './landing/AftermovieHero.jsx';
import EventosDestacadosRetos from './landing/EventosDestacadosRetos.jsx';
import FranjaConfianza from './landing/FranjaConfianza.jsx';
import VideoBot from './landing/VideoBot.jsx';
import { Laptop, Telefono } from './landing/MarcoDispositivo.jsx';
import FigurasFondo from './landing/FigurasFondo.jsx';
import VidaDelEventoCadena from '../../components/cristal/VidaDelEventoCadena.jsx';
import MiCadena3D from '../../components/cristal/MiCadena3D.jsx';
import GLoader from '../../components/ui/GLoader.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import { useDesignStyle, DESIGN_PRESETS } from '../../context/DesignStyleContext.jsx';

const VisorRecinto3D = lazy(() => import('../../features/mapa/VisorRecinto3D.jsx'));
const CAMARAS_LANDING = [
  { id: 'cam-arena',  nombre: 'Palco Arena Central',        pos: [0, 4.4, 5.2],     target: [0, 2.3, -6.2] },
  { id: 'cam-stand',  nombre: 'Stand B12 · Expositores',    pos: [-5.8, 3.6, 3.8],  target: [-10.5, 1.4, -1.6] },
  { id: 'cam-pos',    nombre: 'Plazoleta Gastronómica POS', pos: [3.2, 4.2, 5.5],   target: [10.4, 1.5, -0.5] },
  { id: 'cam-puerta', nombre: 'Puerta Norte (Ingreso)',     pos: [-6.0, 3.4, 14.5], target: [-6.0, 2.0, 4.0] },
];

/* Inicio corto: portada, confianza, problema, casos, cómo funciona,
   producto, video, precio y preguntas. El detalle vive en Producto,
   Cómo funciona y Precios. */

function useReveal(threshold = 0.12) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const obs = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisible(true); obs.disconnect(); } }, { threshold });
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold]);
  return [ref, visible];
}

const aparece = (v) => `transition-all duration-700 motion-reduce:transition-none ${v ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5 motion-reduce:opacity-100 motion-reduce:translate-y-0'}`;

const Flecha = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
       strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);

/* «Volver a la cadena» desde un caso llega como /#casos: baja a ese apartado.
   Se reintenta una vez más después de un rato porque el apartado carga
   diferido y las secciones de arriba pueden cambiar de alto al cargarse. */
function useIrAlAncla() {
  const { hash } = useLocation();
  useEffect(() => {
    if (!hash) return undefined;
    const ir = () => document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'start' });
    const a = requestAnimationFrame(ir);
    const b = setTimeout(ir, 700);
    return () => { cancelAnimationFrame(a); clearTimeout(b); };
  }, [hash]);
}

export default function LandingHomePage() {
  useIrAlAncla();
  return (
    <>
      <Hero />
      <AftermovieHero />
      <FranjaConfianza />
      <Vitrina3DLanding />
      <EventosDestacadosRetos />
      <EcosistemaCristal />
      <Problema />
      <VideoBot />
      <CadenaCasos />
      <ComoFunciona />
      <Producto />
      <VideoDemo />
      <Precio />
      <Preguntas />
    </>
  );
}

/* ─────────── 1 · PORTADA ─────────── */
function Hero() {
  const { t } = useI18n();
  const { design, applyPreset, openStyleModal } = useDesignStyle();
  const [ref, visible] = useReveal(0);
  return (
    <section className="relative px-4 sm:px-8 pt-6 sm:pt-14 pb-8 sm:pb-16 overflow-x-clip">
      <FigurasFondo />
      <div ref={ref} className="relative max-w-6xl mx-auto grid lg:grid-cols-[1.05fr_1fr] gap-8 lg:gap-14 items-center">
        <div className={`text-center lg:text-left min-w-0 ${aparece(visible)}`}>
          <p className="inline-flex items-center gap-2 rounded-full cristal-glass px-3.5 py-1.5 text-[12px] sm:text-[13px] font-semibold tracking-wider uppercase text-text-1">
            <span className="h-2 w-2 rounded-full bg-[#FFDB65]" />
            GESTEK · Sistema Cristal A
          </p>
          <h1 className="mt-4 text-[32px] sm:text-[48px] lg:text-[54px] font-bold font-display tracking-tight text-text-1 leading-[1.08]">
            {t('La infraestructura de software para tu evento')}
          </h1>
          <p className="mt-4 text-[16px] sm:text-[19px] text-text-2 leading-relaxed max-w-xl mx-auto lg:mx-0">
            {t('Boletería, puerta offline, ciclo de vida 3D, cadena QR metálica, recinto .glb, plazoleta POS, torneos y GestBot en una sola cuenta.')}
          </p>
          <div className="mt-6 grid grid-cols-1 sm:flex sm:flex-row items-center justify-center lg:justify-start gap-2.5 sm:gap-3">
            <Link to="/cotizar" className="gk-btn gk-btn-gold w-full sm:w-auto justify-center !px-6 !py-3.5 !text-[15px] sm:!text-[16px]">
              {t('Cotiza tu evento')}
            </Link>
            <Link to="/register" className="gk-btn gk-btn-primary w-full sm:w-auto justify-center !px-6 !py-3.5 !text-[15px] sm:!text-[16px]">
              {t('Empieza gratis')}
            </Link>
            <Link to="/login" className="gk-btn w-full sm:w-auto justify-center !px-5 !py-3.5 !text-[15px] sm:!text-[16px]">
              {t('Probar panel')}
            </Link>
          </div>

          {/* Selector compacto de estilo visual (scroll horizontal limpio en móvil) */}
          <div className="mt-5 flex items-center gap-1 rounded-full bg-surface border border-border p-1 max-w-full overflow-x-auto no-scrollbar sm:inline-flex">
            <span className="px-2.5 text-[12px] font-semibold text-text-3 shrink-0">Estilo</span>
            {DESIGN_PRESETS.map((p) => {
              const active = design.material === p.material && design.font === p.font;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => applyPreset(p.id)}
                  className={`shrink-0 rounded-full px-3 py-1.5 text-[12.5px] font-semibold transition-all ${
                    active
                      ? 'bg-[#151518] text-white dark:bg-[#FFDB65] dark:text-[#141417]'
                      : 'text-text-2 hover:text-text-1 hover:bg-surface-2'
                  }`}
                >
                  {p.nombre}
                </button>
              );
            })}
            <button
              type="button"
              onClick={openStyleModal}
              className="shrink-0 rounded-full px-3 py-1.5 text-[12.5px] font-semibold text-text-2 hover:text-text-1 underline underline-offset-4"
            >
              Personalizar
            </button>
          </div>

          <p className="mt-4 text-[14.5px] text-text-2">
            {t('¿Ya compraste tu boleta?')}{' '}
            <Link to="/recuperar-compra" className="font-semibold text-text-1 underline underline-offset-4 hover:opacity-80">
              {t('Recuperar mis boletas')}
            </Link>
          </p>
        </div>

        <div className={`relative min-w-0 ${aparece(visible)}`} style={{ transitionDelay: '150ms' }}>
          <div className="relative pb-6 pr-3 sm:pr-[6%]">
            <Laptop nombre="boleteria-pc" alt={t('Panel de boletería de GESTEK con los tipos de boleta de un evento')} />
            <div className="absolute bottom-0 right-0 w-[28%] sm:w-[24%] z-10">
              <Telefono nombre="puerta-cel" alt={t('Control de ingreso en el celular')} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────── 2A · VITRINA 3D REAL (VIDA DEL EVENTO + MI CADENA 3D → QR + RECINTO .GLB) ─────────── */
function Vitrina3DLanding() {
  const [vista, setVista] = useState('vida');
  return (
    <section className="px-4 sm:px-8 py-10 sm:py-16 overflow-x-clip" data-testid="vitrina-3d-landing">
      <div className="max-w-6xl mx-auto space-y-5 sm:space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="max-w-2xl">
            <p className="gk-kicker">Propuesta 3D en vivo · Cristal A</p>
            <h2 className="gk-display mt-1 text-[26px] sm:text-[40px] text-text-1 leading-[1.12]">
              Forja el ciclo de vida, transforma la cadena en QR y recorre el recinto 3D
            </h2>
            <p className="mt-2 text-[15px] sm:text-[16px] text-text-2 leading-relaxed">
              Toca un eslabón pendiente para soldarlo con sonido real, eleva la cámara de la cadena 3D hasta revelar el QR escaneable o explora el recinto .glb desde cada tribuna.
            </p>
          </div>
          <div className="grid grid-cols-3 sm:inline-flex rounded-full bg-surface border border-border p-1 gap-1 w-full sm:w-auto">
            {[
              { id: 'vida', corto: 'Ciclo 3D', largo: 'Vida del evento (6)' },
              { id: 'cadena', corto: 'Cadena QR', largo: 'Mi cadena 3D y QR' },
              { id: 'recinto', corto: 'Recinto 3D', largo: 'Recinto 3D (.glb)' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setVista(tab.id)}
                className={`rounded-full px-2.5 sm:px-4 py-2 text-[12.5px] sm:text-[14px] font-semibold transition-all text-center truncate ${
                  vista === tab.id
                    ? 'bg-[#151518] text-white dark:bg-[#FFDB65] dark:text-[#141417]'
                    : 'text-text-2 hover:text-text-1'
                }`}
              >
                <span className="sm:hidden">{tab.corto}</span>
                <span className="hidden sm:inline">{tab.largo}</span>
              </button>
            ))}
          </div>
        </div>

        {vista === 'vida' && (
          <VidaDelEventoCadena interactivoDemo />
        )}

        {vista === 'cadena' && (
          <MiCadena3D mostrarComparador altura={410} />
        )}

        {vista === 'recinto' && (
          <div className="gk-sheet p-5">
            <Suspense fallback={<div className="py-12"><GLoader message="Cargando recinto 3D…" /></div>}>
              <VisorRecinto3D modeloUrl="/modelos/recinto-sofa-2026.glb" camaras={CAMARAS_LANDING} />
            </Suspense>
          </div>
        )}
      </div>
    </section>
  );
}

/* ─────────── 2B · 6 PERSPECTIVAS CRISTAL A ─────────── */
const PERSPECTIVAS_LANDING = [
  { t: 'Producción y administración', d: 'Panel modular filtrado por modalidad del evento, boletería unificada con Wompi y Mercado Pago y cierre.' },
  { t: 'Puerta y aforo offline', d: 'Escáner QR optimizado para móvil con cola local y reconciliación de conflictos sin perder ingresos.' },
  { t: 'Gastronomía y POS', d: 'Plazoleta por local con pasarela propia, tablero de cocina en vivo, QR de canje único y arqueo.' },
  { t: 'Torneos y jurado', d: 'Llaves, actas arbitrales versionadas, premios con comprobante y pantalla Arena en vivo.' },
  { t: 'Expositor y stand', d: 'Ficha autogestionada, citas B2B sin cruces, escarapela por campo y exportación de contactos.' },
  { t: 'Visitante 2D y 3D', d: 'Pase con cadena metálica QR, mapa interactivo 2D y 3D con rutas en dispositivo y pasaporte.' },
];

function EcosistemaCristal() {
  const { t } = useI18n();
  return (
    <section className="px-5 sm:px-8 py-10 sm:py-16">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div className="max-w-2xl">
            <span className="inline-block rounded-full bg-[#FFDB65]/40 px-3 py-1 text-xs font-semibold text-[#141417]">
              {t('Una cuenta · 6 perspectivas')}
            </span>
            <h2 className="mt-2 text-2xl sm:text-4xl font-bold font-display tracking-tight text-text-1">
              {t('Cada rol ve exactamente lo que necesita operar')}
            </h2>
          </div>
          <Link to="/explorar" className="cristal-press rounded-2xl border border-border-2 bg-surface px-5 py-2.5 text-sm font-semibold text-text-1">
            {t('Explorar eventos')}
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {PERSPECTIVAS_LANDING.map((item) => (
            <div key={item.t} className="cristal-surface p-5 space-y-1.5">
              <h3 className="text-base font-bold text-text-1">{t(item.t)}</h3>
              <p className="text-sm text-text-2 leading-relaxed">{t(item.d)}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────── 3 · EL PROBLEMA ─────────── */
const PROBLEMAS = [
  { ancla: 'boleteria', t: 'Boletería y pagos', d: 'Vende en línea, invita por enlace y sabe cuánto entró sin cruzar hojas.' },
  { ancla: 'puerta', t: 'Filas en la puerta', d: 'Escanea el QR desde cualquier celular, también sin internet.' },
  { ancla: 'puerta', t: 'Acreditación y escarapelas', d: 'Imprime la escarapela al llegar, con los colores de cada boleta.' },
  { ancla: 'agenda', t: 'Agenda y sub-eventos', d: 'Una agenda con actividades, cupos y horarios dentro del mismo evento.' },
  { ancla: 'marca', t: 'Comunicación con asistentes', d: 'Correos, página propia y botón de registro para tu web.' },
  { ancla: 'equipo', t: 'Equipo y voluntarios', d: 'Roles, tareas y chat para que cada persona sepa qué le toca.' },
];

function Problema() {
  const { t } = useI18n();
  const [ref, visible] = useReveal();
  return (
    <section className="px-5 sm:px-8 py-10 sm:py-20">
      <div className="max-w-6xl mx-auto" ref={ref}>
        <header className={`text-center max-w-2xl mx-auto mb-6 sm:mb-12 ${aparece(visible)}`}>
          <h2 className="text-3xl sm:text-4xl font-bold font-display tracking-tight text-text-1 leading-tight">
            {t('Ya tienes el lugar. Te falta el software.')}
          </h2>
        </header>
        <ul className="grid gap-3 sm:gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PROBLEMAS.map((p, i) => (
            <li key={p.t} className={aparece(visible)} style={{ transitionDelay: `${i * 60}ms` }}>
              <Link to={`/producto#${p.ancla}`}
                className="group block h-full p-4 sm:p-5 rounded-2xl border border-border bg-surface/40 hover:bg-surface/70 hover:border-primary/40 transition-colors">
                <h3 className="flex items-center justify-between gap-3 text-base font-semibold text-text-1">
                  {t(p.t)}
                  <span className="text-primary group-hover:translate-x-1 transition-transform motion-reduce:transition-none"><Flecha /></span>
                </h3>
                <p className="mt-1.5 text-sm text-text-2 leading-relaxed">{t(p.d)}</p>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* ─────────── 5 · CÓMO FUNCIONA, EN CORTO ─────────── */
const PASOS = [
  'Crea tu cuenta y el evento',
  'Publica la página y vende boletas',
  'Invita al equipo y arma la agenda',
  'Acredita y controla la puerta',
  'Mide y repite',
];

function ComoFunciona() {
  const { t } = useI18n();
  const [ref, visible] = useReveal();
  return (
    <section id="como-funciona" className="px-5 sm:px-8 py-10 sm:py-20 border-y border-border bg-surface/25">
      <div className="max-w-5xl mx-auto" ref={ref}>
        <header className={`text-center max-w-2xl mx-auto mb-8 sm:mb-10 ${aparece(visible)}`}>
          <h2 className="text-3xl sm:text-4xl font-bold font-display tracking-tight text-text-1 leading-tight">{t('Cómo funciona')}</h2>
        </header>
        <ol className="grid gap-2.5 sm:grid-cols-5 sm:gap-4">
          {PASOS.map((p, i) => (
            <li key={p} className={`flex sm:flex-col items-center sm:text-center gap-3 sm:gap-3 ${aparece(visible)}`} style={{ transitionDelay: `${i * 70}ms` }}>
              <span className="flex-shrink-0 h-9 w-9 rounded-full bg-gradient-primary text-[#15171C] text-sm font-bold flex items-center justify-center">{i + 1}</span>
              <span className="text-sm sm:text-[15px] text-text-1 leading-snug">{t(p)}</span>
            </li>
          ))}
        </ol>
        <p className="mt-8 text-center">
          <Link to="/como-funciona" className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:gap-3 transition-all">
            {t('Ver el recorrido completo')} <Flecha />
          </Link>
        </p>
      </div>
    </section>
  );
}

/* ─────────── 6 · PRODUCTO ─────────── */
const BLOQUES = [
  { ancla: 'boleteria', pc: 'boleteria-pc', t: 'Boletería y dinero', d: 'Tipos de boleta, boletas privadas por enlace o correo y ventas al día.', alt: 'Tipos de boleta del evento en el panel de GESTEK' },
  { ancla: 'puerta', pc: 'puerta-pc', t: 'Puerta y acreditación', d: 'Check-in con QR y escarapelas con los colores de tu boletería.', alt: 'Diseño de escarapelas y control de ingreso en el panel' },
  { ancla: 'agenda', pc: 'agenda-pc', t: 'Agenda y actividades', d: 'Calendario del evento con sus actividades, sedes y cupos.', alt: 'Calendario de actividades del evento en el panel' },
];

function Producto() {
  const { t } = useI18n();
  const [ref, visible] = useReveal(0.05);
  return (
    <section className="px-5 sm:px-8 py-10 sm:py-20">
      <div className="max-w-6xl mx-auto" ref={ref}>
        <header className={`text-center max-w-2xl mx-auto mb-6 sm:mb-12 ${aparece(visible)}`}>
          <h2 className="text-3xl sm:text-4xl font-bold font-display tracking-tight text-text-1 leading-tight">{t('Así se ve por dentro')}</h2>
          <p className="mt-3 text-base text-text-2">{t('Capturas reales de la aplicación. Además, Gestbot, el asistente de IA, crea y opera eventos con lenguaje natural.')}</p>
        </header>
        <div className="grid gap-7 md:grid-cols-3 md:gap-6">
          {BLOQUES.map((b, i) => (
            <article key={b.ancla} className={aparece(visible)} style={{ transitionDelay: `${i * 90}ms` }}>
              <Link to={`/producto#${b.ancla}`} className="block group">
                <Laptop nombre={b.pc} alt={t(b.alt)} className="transition-transform group-hover:-translate-y-1 motion-reduce:transition-none" />
                <h3 className="mt-5 text-lg font-semibold text-text-1">{t(b.t)}</h3>
                <p className="mt-1.5 text-sm text-text-2 leading-relaxed">{t(b.d)}</p>
              </Link>
            </article>
          ))}
        </div>
        <p className="mt-10 text-center">
          <Link to="/producto" className="inline-flex items-center gap-2 text-sm font-medium text-primary hover:gap-3 transition-all">
            {t('Ver todo el producto')} <Flecha />
          </Link>
        </p>
      </div>
    </section>
  );
}

/* ─────────── 8 · PRECIO EN UNA LÍNEA ─────────── */
function Precio() {
  const { t } = useI18n();
  const [ref, visible] = useReveal();
  return (
    <section className="px-5 sm:px-8 py-12 sm:py-16">
      <div ref={ref} className={`max-w-3xl mx-auto text-center rounded-3xl border border-border-2 bg-surface/50 px-6 py-9 sm:py-12 ${aparece(visible)}`}>
        <h2 className="text-2xl sm:text-3xl font-bold font-display tracking-tight text-text-1 leading-snug">
          {t('Gratis hasta 100 entradas por evento. Para eventos grandes, cotiza.')}
        </h2>
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link to="/cotizar" className="w-full sm:w-auto px-7 py-3.5 rounded-full text-sm font-semibold text-[#15171C] bg-gradient-primary shadow-glow">
            {t('Cotiza tu evento')}
          </Link>
          <Link to="/precios" className="w-full sm:w-auto px-7 py-3.5 rounded-full text-sm font-medium text-text-1 border border-border-2 hover:bg-surface-2 transition-colors">
            {t('Ver precios')}
          </Link>
        </div>
      </div>
    </section>
  );
}

/* ─────────── 9 · PREGUNTAS ─────────── */
const FAQ = [
  { q: '¿Qué incluye GESTEK?', a: 'Boletería, registro, control de ingreso con QR, escarapelas, agenda, equipo con roles y página pública con tu marca.' },
  { q: '¿Cuánto cuesta?', a: 'Es gratis hasta 100 entradas por evento. Para eventos más grandes cotizamos a la medida.' },
  { q: '¿Cobran comisión por las ventas?', a: 'GESTEK no cobra comisión sobre tus boletas. Con Bre-B el dinero va directo a tu cuenta; con Mercado Pago o Wompi sólo aplica la tarifa de la pasarela.' },
  { q: '¿Funciona la puerta sin internet?', a: 'Sí, el escaneo de QR sigue funcionando desde el celular si se cae la conexión.' },
  { q: '¿Puedo conectarlo con mi CRM?', a: 'Sí, con la API REST y los webhooks firmados.' },
];

function Preguntas() {
  const { t } = useI18n();
  const [open, setOpen] = useState(-1);
  return (
    <section className="px-5 sm:px-8 py-10 sm:py-20">
      <div className="max-w-3xl mx-auto">
        <h2 className="text-center mb-8 text-3xl sm:text-4xl font-bold font-display text-text-1 tracking-tight">{t('Preguntas frecuentes')}</h2>
        <div className="space-y-2.5">
          {FAQ.map((f, i) => {
            const abierta = open === i;
            return (
              <div key={f.q} className="rounded-2xl border border-border bg-surface/40 overflow-hidden">
                <h3>
                  <button type="button" aria-expanded={abierta} aria-controls={`faq-${i}`} onClick={() => setOpen(abierta ? -1 : i)}
                    className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left hover:bg-surface/60 transition-colors">
                    <span className="text-base font-medium text-text-1">{t(f.q)}</span>
                    <svg className={`w-4 h-4 text-text-2 transition-transform flex-shrink-0 ${abierta ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                </h3>
                <div id={`faq-${i}`} role="region" hidden={!abierta}>
                  <p className="px-5 pb-5 text-base text-text-2 leading-relaxed">{t(f.a)}</p>
                </div>
              </div>
            );
          })}
        </div>
        <p className="text-center text-sm text-text-3 mt-6">
          <Link to="/faq" className="underline underline-offset-2 hover:text-text-1 transition-colors">{t('Ver todas las preguntas')}</Link>
        </p>
      </div>
    </section>
  );
}
