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

const VisorRecinto3D = lazy(() => import('../../features/mapa/VisorRecinto3D.jsx'));
const CAMARAS_LANDING = [
  { id: 'cam-arena',  nombre: 'Palco Arena Central',        pos: [0, 4.4, 5.2],     target: [0, 2.3, -6.2] },
  { id: 'cam-stand',  nombre: 'Stand B12 · Expositores',    pos: [-5.8, 3.6, 3.8],  target: [-10.5, 1.4, -1.6] },
  { id: 'cam-pos',    nombre: 'Plazoleta Gastronómica POS', pos: [3.2, 4.2, 5.5],   target: [10.4, 1.5, -0.5] },
  { id: 'cam-puerta', nombre: 'Puerta Norte (Ingreso)',     pos: [-6.0, 3.4, 14.5], target: [-6.0, 2.0, 4.0] },
];

const MODO_STORAGE_KEY = 'gestek-landing-modo';

/* Inicio 2 en 1: experiencia interactiva 3D con scroll o vista clásica estática.
   Identidad fijada en Bahnschrift, Ranura y entrada deslizando. */

function useReveal(threshold = 0.12, desactivado = false) {
  const ref = useRef(null);
  const [visible, setVisible] = useState(desactivado);
  useEffect(() => {
    if (desactivado) { setVisible(true); return undefined; }
    const el = ref.current;
    if (!el) return undefined;
    const obs = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setVisible(true); obs.disconnect(); }
    }, { threshold });
    obs.observe(el);
    return () => obs.disconnect();
  }, [threshold, desactivado]);
  return [ref, desactivado ? true : visible];
}

const aparece = (v, estatico = false) => (
  estatico
    ? 'opacity-100 translate-y-0'
    : `transition-all duration-700 motion-reduce:transition-none ${v ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5 motion-reduce:opacity-100 motion-reduce:translate-y-0'}`
);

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

function leerModoInicial() {
  try {
    const saved = localStorage.getItem(MODO_STORAGE_KEY);
    return saved === 'clasica' ? 'clasica' : 'interactiva';
  } catch {
    return 'interactiva';
  }
}

export default function LandingHomePage() {
  useIrAlAncla();
  const [modo, setModo] = useState(leerModoInicial);
  const esInteractiva = modo === 'interactiva';

  const cambiarModo = (nuevoModo) => {
    setModo(nuevoModo);
    try {
      localStorage.setItem(MODO_STORAGE_KEY, nuevoModo);
    } catch {
      /* almacenamiento restringido en modo privado */
    }
  };

  return (
    <div className="w-full overflow-x-clip">
      <Hero modo={modo} onCambiarModo={cambiarModo} />
      {esInteractiva && <AftermovieHero />}
      <FranjaConfianza />
      {esInteractiva && <Vitrina3DLanding />}
      <EventosDestacadosRetos />
      <VitrinaGestBotDemo estatico={!esInteractiva} />
      <EcosistemaCristal estatico={!esInteractiva} />
      <Problema />
      <VideoBot />
      <CadenaCasos />
      <ComoFunciona estatico={!esInteractiva} />
      <Producto estatico={!esInteractiva} />
      <VideoDemo />
      <Precio estatico={!esInteractiva} />
      <Preguntas />
    </div>
  );
}

/* ─────────── ILUSTRACIÓN GESTBOT EN PORTADA (SOLO VISUAL, CERO TOKENS) ─────────── */
function GestBotHeroCompanion({ animado = true }) {
  return (
    <div
      className={`flex flex-col items-center rounded-3xl border border-border-2 bg-surface/95 backdrop-blur-md px-3.5 py-3 shadow-xl ${
        animado ? 'animate-[float_5s_ease-in-out_infinite] motion-reduce:animate-none' : ''
      }`}
      aria-label="Ilustración de GestBot, asistente inteligente de GESTEK"
    >
      <svg viewBox="0 0 110 118" className="w-20 h-22 sm:w-24 sm:h-26" fill="none" aria-hidden="true">
        {/* Antena dorada */}
        <line x1="55" y1="14" x2="55" y2="25" stroke="#FFDB65" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="55" cy="11" r="5" fill="#FFDB65" />
        {/* Cabeza robot estilo Gestek */}
        <rect x="24" y="25" width="62" height="38" rx="14" fill="#18191E" stroke="#FFDB65" strokeWidth="3" />
        <rect x="31" y="33" width="48" height="22" rx="8" fill="#0B0C10" />
        {/* Ojos cálidos expresivos */}
        <circle cx="44" cy="43" r="4.5" fill="#FFDB65" />
        <circle cx="66" cy="43" r="4.5" fill="#FFDB65" />
        <path d="M46 50 Q55 55 64 50" stroke="#FFDB65" strokeWidth="2.4" strokeLinecap="round" />
        {/* Orejeras laterales */}
        <rect x="17" y="37" width="7" height="14" rx="3.5" fill="#FFDB65" />
        <rect x="86" y="37" width="7" height="14" rx="3.5" fill="#FFDB65" />
        {/* Cuerpo con emblema de cadena en el pecho */}
        <rect x="28" y="66" width="54" height="36" rx="12" fill="#18191E" stroke="#3F424E" strokeWidth="2.5" />
        <rect x="44" y="75" width="22" height="18" rx="6" fill="#0E0F13" stroke="#FFDB65" strokeWidth="1.8" />
        <path d="M51 80 L59 88 M59 80 L51 88" stroke="#FFDB65" strokeWidth="2.4" strokeLinecap="round" />
        {/* Brazos saludando junto al computador y celular */}
        <path d="M28 76 C16 74 12 66 14 58" stroke="#FFDB65" strokeWidth="4.5" strokeLinecap="round" />
        <circle cx="14" cy="56" r="4.2" fill="#FFDB65" />
        <path d="M82 76 C92 78 96 86 94 94" stroke="#FFDB65" strokeWidth="4.5" strokeLinecap="round" />
        <circle cx="94" cy="95" r="4.2" fill="#FFDB65" />
        {/* Base tractor / orugas compactas */}
        <rect x="31" y="103" width="18" height="9" rx="4.5" fill="#2A2D36" stroke="#FFDB65" strokeWidth="1.6" />
        <rect x="61" y="103" width="18" height="9" rx="4.5" fill="#2A2D36" stroke="#FFDB65" strokeWidth="1.6" />
      </svg>
      <span className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-[#FFDB65]/20 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-text-1">
        <span className="h-1.5 w-1.5 rounded-full bg-[#FFDB65]" />
        GestBot IA
      </span>
    </div>
  );
}

/* ─────────── 1 · PORTADA (ANCHO COMPLETO + 2 LANDINGS EN 1 + GESTBOT) ─────────── */
function Hero({ modo, onCambiarModo }) {
  const { t } = useI18n();
  const esInteractiva = modo === 'interactiva';
  const [ref, visible] = useReveal(0, !esInteractiva);

  return (
    <section className="relative px-4 sm:px-6 lg:px-10 pt-6 sm:pt-12 pb-10 sm:pb-16 overflow-x-clip">
      {esInteractiva && <FigurasFondo />}
      <div
        ref={ref}
        className="relative max-w-[1440px] mx-auto grid lg:grid-cols-[1.02fr_1.08fr] gap-8 lg:gap-12 items-center"
      >
        <div className={`text-center lg:text-left min-w-0 ${aparece(visible, !esInteractiva)}`}>
          <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5">
            <p className="inline-flex items-center gap-2 rounded-full cristal-glass px-4 py-1.5 text-[13px] font-semibold tracking-wider uppercase text-text-1">
              <span className="h-2 w-2 rounded-full bg-[#FFDB65]" />
              GESTEK · Sistema Operativo de Eventos
            </p>
          </div>

          <h1 className="mt-5 text-[36px] sm:text-[52px] lg:text-[62px] font-bold font-display tracking-tight text-text-1 leading-[1.06]">
            {t('La infraestructura de software para tu evento')}
          </h1>

          <p className="mt-5 text-[17px] sm:text-[20px] text-text-2 leading-relaxed max-w-2xl mx-auto lg:mx-0">
            {t('Boletería, puerta offline, ciclo de vida 3D, cadena QR metálica, recinto .glb, plazoleta POS, torneos y GestBot en una sola cuenta.')}
          </p>

          <div className="mt-7 grid grid-cols-1 sm:flex sm:flex-row items-center justify-center lg:justify-start gap-3">
            <Link to="/cotizar" className="gk-btn gk-btn-gold w-full sm:w-auto justify-center !px-7 !py-3.5 !text-[16px]">
              {t('Cotiza tu evento')}
            </Link>
            <Link to="/register" className="gk-btn gk-btn-primary w-full sm:w-auto justify-center !px-7 !py-3.5 !text-[16px]">
              {t('Empieza gratis')}
            </Link>
            <Link to="/login" className="gk-btn w-full sm:w-auto justify-center !px-6 !py-3.5 !text-[16px]">
              {t('Probar panel')}
            </Link>
          </div>

          {/* Selector 2 en 1: Experiencia Interactiva 3D con Scroll vs Landing Clásica */}
          <div className="mt-6 inline-flex flex-wrap items-center justify-center lg:justify-start gap-1.5 rounded-2xl border border-border-2 bg-surface/85 p-1.5">
            <span className="px-3 text-[13px] font-semibold text-text-2">Modo de visita</span>
            <button
              type="button"
              onClick={() => onCambiarModo('interactiva')}
              aria-pressed={esInteractiva}
              className={`rounded-xl px-4 py-2 text-[14px] font-semibold transition-all ${
                esInteractiva
                  ? 'bg-[#FFDB65] text-[#141417] shadow-sm'
                  : 'text-text-2 hover:text-text-1 hover:bg-surface-2'
              }`}
            >
              Interactiva 3D con scroll
            </button>
            <button
              type="button"
              onClick={() => onCambiarModo('clasica')}
              aria-pressed={!esInteractiva}
              className={`rounded-xl px-4 py-2 text-[14px] font-semibold transition-all ${
                !esInteractiva
                  ? 'bg-[#FFDB65] text-[#141417] shadow-sm'
                  : 'text-text-2 hover:text-text-1 hover:bg-surface-2'
              }`}
            >
              Clásica estática
            </button>
          </div>

          <p className="mt-5 text-[15.5px] text-text-2">
            {t('¿Ya compraste tu boleta?')}{' '}
            <Link to="/recuperar-compra" className="font-semibold text-text-1 underline underline-offset-4 hover:opacity-80">
              {t('Recuperar mis boletas')}
            </Link>
          </p>
        </div>

        {/* Composición visual: PC + Celular + GestBot juntos */}
        <div
          className={`relative min-w-0 ${aparece(visible, !esInteractiva)}`}
          style={esInteractiva ? { transitionDelay: '120ms' } : undefined}
        >
          <div className="relative pb-10 sm:pb-12 pr-2 sm:pr-[8%] pl-2 sm:pl-[6%]">
            <Laptop nombre="boleteria-pc" alt={t('Panel de boletería de GESTEK con los tipos de boleta de un evento')} />
            <div className="absolute bottom-0 right-0 w-[28%] sm:w-[24%] z-20">
              <Telefono nombre="puerta-cel" alt={t('Control de ingreso en el celular')} />
            </div>
            <div className="absolute -bottom-2 left-0 sm:-left-2 z-20">
              <GestBotHeroCompanion animado={esInteractiva} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────── 2A · VITRINA 3D REAL (VIDA DEL EVENTO + MI CADENA 3D + RECINTO .GLB) ─────────── */
function Vitrina3DLanding() {
  const [vista, setVista] = useState('vida');
  return (
    <section className="px-4 sm:px-6 lg:px-10 py-10 sm:py-16 overflow-x-clip" data-testid="vitrina-3d-landing">
      <div className="max-w-[1440px] mx-auto space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="max-w-3xl">
            <p className="gk-kicker">Propuesta 3D en vivo</p>
            <h2 className="gk-display mt-1 text-[28px] sm:text-[42px] text-text-1 leading-[1.1]">
              Forja el ciclo de vida, transforma la cadena en QR y recorre el recinto 3D
            </h2>
            <p className="mt-2.5 text-[16px] sm:text-[18px] text-text-2 leading-relaxed">
              Toca un eslabón pendiente para soldarlo con sonido real, eleva la cámara de la cadena 3D hasta revelar el QR escaneable o explora el recinto .glb desde cada tribuna.
            </p>
          </div>
          <div className="grid grid-cols-3 sm:inline-flex rounded-2xl bg-surface border border-border-2 p-1.5 gap-1.5 w-full sm:w-auto">
            {[
              { id: 'vida', corto: 'Ciclo 3D', largo: 'Vida del evento (6)' },
              { id: 'cadena', corto: 'Cadena QR', largo: 'Mi cadena 3D y QR' },
              { id: 'recinto', corto: 'Recinto 3D', largo: 'Recinto 3D (.glb)' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setVista(tab.id)}
                className={`rounded-xl px-3 sm:px-5 py-2.5 text-[13.5px] sm:text-[15px] font-semibold transition-all text-center truncate ${
                  vista === tab.id
                    ? 'bg-[#FFDB65] text-[#141417]'
                    : 'text-text-2 hover:text-text-1'
                }`}
              >
                <span className="sm:hidden">{tab.corto}</span>
                <span className="hidden sm:inline">{tab.largo}</span>
              </button>
            ))}
          </div>
        </div>

        {vista === 'vida' && <VidaDelEventoCadena interactivoDemo />}

        {vista === 'cadena' && <MiCadena3D mostrarComparador altura={430} />}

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

/* ─────────── 2B · DEMO VISUAL DE GESTBOT (SIN CONSUMIR TOKENS EN LANDING) ─────────── */
const ESCENAS_GESTBOT = [
  {
    id: 'stand-pdf',
    etiqueta: 'Rellenar stands desde PDF',
    pantalla: 'Zonas del evento · Nuevo stand',
    ordenUsuario: 'Arrastra la ficha comercial en PDF del expositor y créalo en el pabellón B.',
    respuestaBot: 'Detecté nombre del stand, descripción, sitio web, logo y 2 acreditaciones. Todo quedó precargado para tu revisión y el PDF se archivó en Documentos.',
    impacto: 'Ahorra 15 minutos por cada expositor',
  },
  {
    id: 'boleta-diseno',
    etiqueta: 'Diseñar boletas y cupos',
    pantalla: 'Entradas y dinero · Boletería',
    ordenUsuario: 'Crea 3 boletas: General gratis, VIP Patrocinador con almuerzo y Prensa acreditada.',
    respuestaBot: 'Listo: configuré los 3 tipos de boleta con sus beneficios, formulario de registro asociado y el diseño de escarapela QR diferenciada por color.',
    impacto: 'Boletería y escarapelas listas en 1 paso',
  },
  {
    id: 'arqueo-pos',
    etiqueta: 'Consultar operación y POS',
    pantalla: 'Gastronomía POS · Cierre del día',
    ordenUsuario: 'Dame el resumen de ventas de la plazoleta y qué puerta tiene más ingresos esta hora.',
    respuestaBot: 'Plazoleta POS lleva 418 pedidos entregados sin cuellos de botella. Puerta Norte registra el pico actual con 312 ingresos en la última hora.',
    impacto: 'Visibilidad inmediata sin cruzar hojas',
  },
];

function VitrinaGestBotDemo({ estatico = false }) {
  const [escenaId, setEscenaId] = useState(ESCENAS_GESTBOT[0].id);
  const [ref, visible] = useReveal(0.1, estatico);
  const actual = ESCENAS_GESTBOT.find((e) => e.id === escenaId) || ESCENAS_GESTBOT[0];

  return (
    <section className="px-4 sm:px-6 lg:px-10 py-10 sm:py-16">
      <div
        ref={ref}
        className={`max-w-[1440px] mx-auto rounded-3xl border border-border-2 bg-surface/65 p-6 sm:p-10 ${aparece(visible, estatico)}`}
      >
        <div className="grid lg:grid-cols-[0.95fr_1.05fr] gap-8 lg:gap-12 items-center">
          <div className="space-y-5">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#FFDB65]/25 px-3.5 py-1.5 text-[13px] font-bold uppercase tracking-wider text-text-1">
              <span className="h-2 w-2 rounded-full bg-[#FFDB65]" />
              Así funciona GestBot dentro de tu panel
            </span>
            <h2 className="text-[28px] sm:text-[40px] font-bold font-display tracking-tight text-text-1 leading-[1.1]">
              Un copiloto que sabe en qué pantalla estás y configura tu evento contigo
            </h2>
            <p className="text-[16px] sm:text-[18px] text-text-2 leading-relaxed">
              Para proteger los recursos de tu cuenta, GestBot se activa únicamente cuando inicias sesión en tu panel de organizador. Aquí puedes ver ejemplos reales de cómo opera en cada módulo.
            </p>

            <div className="flex flex-wrap gap-2.5 pt-1">
              {ESCENAS_GESTBOT.map((e) => {
                const activa = e.id === actual.id;
                return (
                  <button
                    key={e.id}
                    type="button"
                    onClick={() => setEscenaId(e.id)}
                    className={`rounded-xl px-4 py-2.5 text-[14.5px] font-semibold transition-all border ${
                      activa
                        ? 'bg-[#FFDB65] text-[#141417] border-[#FFDB65]'
                        : 'bg-surface border-border-2 text-text-2 hover:text-text-1'
                    }`}
                  >
                    {e.etiqueta}
                  </button>
                );
              })}
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <Link to="/register" className="gk-btn gk-btn-gold !px-6 !py-3 !text-[15.5px]">
                Crear cuenta y activar GestBot
              </Link>
              <span className="text-[14px] text-text-3">
                Vista demostrativa interactiva sin consumo de tokens
              </span>
            </div>
          </div>

          <div className="rounded-3xl border border-border-2 bg-bg/90 p-5 sm:p-7 space-y-5 shadow-lg">
            <div className="flex items-center justify-between gap-3 border-b border-border pb-4">
              <div className="flex items-center gap-3">
                <span className="h-10 w-10 rounded-2xl bg-[#FFDB65]/20 border border-[#FFDB65]/50 flex items-center justify-center font-bold text-[#FFDB65]">
                  GB
                </span>
                <div>
                  <p className="text-[16px] font-bold text-text-1">GestBot contextual</p>
                  <p className="text-[13.5px] text-text-2">Detectado: {actual.pantalla}</p>
                </div>
              </div>
              <span className="rounded-full border border-border-2 bg-surface px-3 py-1 text-[12px] font-semibold text-text-2">
                Solo demostrativo
              </span>
            </div>

            <div className="space-y-4">
              <div className="rounded-2xl bg-surface border border-border p-4">
                <p className="text-[12px] font-bold uppercase tracking-wider text-text-3">Organizador</p>
                <p className="mt-1 text-[15.5px] sm:text-[16.5px] text-text-1 leading-relaxed">
                  {actual.ordenUsuario}
                </p>
              </div>
              <div className="rounded-2xl bg-[#FFDB65]/12 border border-[#FFDB65]/40 p-4">
                <p className="text-[12px] font-bold uppercase tracking-wider text-[#FFDB65]">Respuesta de GestBot</p>
                <p className="mt-1 text-[15.5px] sm:text-[16.5px] text-text-1 leading-relaxed">
                  {actual.respuestaBot}
                </p>
                <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-surface px-3 py-1 text-[13px] font-semibold text-text-1">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" />
                  {actual.impacto}
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ─────────── 2C · 6 PERSPECTIVAS ─────────── */
const PERSPECTIVAS_LANDING = [
  { t: 'Producción y administración', d: 'Panel modular filtrado por modalidad del evento, boletería unificada con Wompi y Mercado Pago y cierre.' },
  { t: 'Puerta y aforo offline', d: 'Escáner QR optimizado para móvil con cola local y reconciliación de conflictos sin perder ingresos.' },
  { t: 'Gastronomía y POS', d: 'Plazoleta por local con pasarela propia, tablero de cocina en vivo, QR de canje único y arqueo.' },
  { t: 'Torneos y jurado', d: 'Llaves, actas arbitrales versionadas, premios con comprobante y pantalla Arena en vivo.' },
  { t: 'Expositor y stand', d: 'Ficha autogestionada, citas B2B sin cruces, escarapela por campo y exportación de contactos.' },
  { t: 'Visitante 2D y 3D', d: 'Pase con cadena metálica QR, mapa interactivo 2D y 3D con rutas en dispositivo y pasaporte.' },
];

function EcosistemaCristal({ estatico = false }) {
  const { t } = useI18n();
  const [ref, visible] = useReveal(0.08, estatico);
  return (
    <section className="px-4 sm:px-6 lg:px-10 py-10 sm:py-16">
      <div ref={ref} className={`max-w-[1440px] mx-auto space-y-6 ${aparece(visible, estatico)}`}>
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div className="max-w-3xl">
            <span className="inline-block rounded-full bg-[#FFDB65]/35 px-3.5 py-1 text-[13px] font-bold text-[#141417]">
              {t('Una cuenta · 6 perspectivas')}
            </span>
            <h2 className="mt-2.5 text-[28px] sm:text-[42px] font-bold font-display tracking-tight text-text-1 leading-[1.1]">
              {t('Cada rol ve exactamente lo que necesita operar')}
            </h2>
          </div>
          <Link to="/explorar" className="gk-btn !px-6 !py-3 !text-[15.5px]">
            {t('Explorar eventos')}
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {PERSPECTIVAS_LANDING.map((item) => (
            <div key={item.t} className="cristal-surface p-6 space-y-2">
              <h3 className="text-[19px] font-bold text-text-1">{t(item.t)}</h3>
              <p className="text-[15.5px] text-text-2 leading-relaxed">{t(item.d)}</p>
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
    <section className="px-4 sm:px-6 lg:px-10 py-10 sm:py-20">
      <div className="max-w-[1440px] mx-auto" ref={ref}>
        <header className={`text-center max-w-3xl mx-auto mb-8 sm:mb-12 ${aparece(visible)}`}>
          <h2 className="text-[30px] sm:text-[44px] font-bold font-display tracking-tight text-text-1 leading-tight">
            {t('Ya tienes el lugar. Te falta el software.')}
          </h2>
        </header>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PROBLEMAS.map((p, i) => (
            <li key={p.t} className={aparece(visible)} style={{ transitionDelay: `${i * 60}ms` }}>
              <Link
                to={`/producto#${p.ancla}`}
                className="group block h-full p-6 rounded-2xl border border-border-2 bg-surface/55 hover:bg-surface/85 hover:border-primary/50 transition-all"
              >
                <div className="flex items-center justify-between gap-3">
                  <h3 className="text-[19px] font-bold text-text-1">{t(p.t)}</h3>
                  <span className="rounded-full bg-surface-2 px-3 py-1 text-[12px] font-semibold text-primary">
                    Explorar
                  </span>
                </div>
                <p className="mt-2.5 text-[15.5px] text-text-2 leading-relaxed">{t(p.d)}</p>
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

function ComoFunciona({ estatico = false }) {
  const { t } = useI18n();
  const [ref, visible] = useReveal(0.12, estatico);
  return (
    <section id="como-funciona" className="px-4 sm:px-6 lg:px-10 py-12 sm:py-20 border-y border-border bg-surface/25">
      <div className="max-w-[1440px] mx-auto" ref={ref}>
        <header className={`text-center max-w-2xl mx-auto mb-10 ${aparece(visible, estatico)}`}>
          <h2 className="text-[30px] sm:text-[44px] font-bold font-display tracking-tight text-text-1 leading-tight">
            {t('Cómo funciona')}
          </h2>
        </header>
        <ol className="grid gap-4 sm:grid-cols-5">
          {PASOS.map((p, i) => (
            <li
              key={p}
              className={`flex sm:flex-col items-center sm:text-center gap-3.5 rounded-2xl border border-border bg-surface/50 p-5 ${aparece(visible, estatico)}`}
              style={estatico ? undefined : { transitionDelay: `${i * 70}ms` }}
            >
              <span className="flex-shrink-0 h-11 w-11 rounded-2xl bg-gradient-primary text-[#15171C] text-[16px] font-bold flex items-center justify-center">
                {i + 1}
              </span>
              <span className="text-[16px] font-medium text-text-1 leading-snug">{t(p)}</span>
            </li>
          ))}
        </ol>
        <p className="mt-9 text-center">
          <Link to="/como-funciona" className="gk-btn !px-6 !py-3 !text-[15.5px]">
            {t('Ver el recorrido completo')}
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

function Producto({ estatico = false }) {
  const { t } = useI18n();
  const [ref, visible] = useReveal(0.05, estatico);
  return (
    <section className="px-4 sm:px-6 lg:px-10 py-12 sm:py-20">
      <div className="max-w-[1440px] mx-auto" ref={ref}>
        <header className={`text-center max-w-3xl mx-auto mb-8 sm:mb-12 ${aparece(visible, estatico)}`}>
          <h2 className="text-[30px] sm:text-[44px] font-bold font-display tracking-tight text-text-1 leading-tight">
            {t('Así se ve por dentro')}
          </h2>
          <p className="mt-3 text-[17px] sm:text-[18.5px] text-text-2">
            {t('Capturas reales de la aplicación. Además, Gestbot, el asistente de IA, crea y opera eventos con lenguaje natural.')}
          </p>
        </header>
        <div className="grid gap-8 md:grid-cols-3">
          {BLOQUES.map((b, i) => (
            <article key={b.ancla} className={aparece(visible, estatico)} style={estatico ? undefined : { transitionDelay: `${i * 90}ms` }}>
              <Link to={`/producto#${b.ancla}`} className="block group">
                <Laptop nombre={b.pc} alt={t(b.alt)} className="transition-transform group-hover:-translate-y-1 motion-reduce:transition-none" />
                <h3 className="mt-5 text-[20px] font-bold text-text-1">{t(b.t)}</h3>
                <p className="mt-2 text-[15.5px] text-text-2 leading-relaxed">{t(b.d)}</p>
              </Link>
            </article>
          ))}
        </div>
        <p className="mt-10 text-center">
          <Link to="/producto" className="gk-btn gk-btn-gold !px-7 !py-3.5 !text-[15.5px]">
            {t('Ver todo el producto')}
          </Link>
        </p>
      </div>
    </section>
  );
}

/* ─────────── 8 · PRECIO EN UNA LÍNEA ─────────── */
function Precio({ estatico = false }) {
  const { t } = useI18n();
  const [ref, visible] = useReveal(0.12, estatico);
  return (
    <section className="px-4 sm:px-6 lg:px-10 py-12 sm:py-16">
      <div ref={ref} className={`max-w-[1440px] mx-auto text-center rounded-3xl border border-border-2 bg-surface/60 px-6 py-10 sm:py-14 ${aparece(visible, estatico)}`}>
        <h2 className="text-[26px] sm:text-[38px] font-bold font-display tracking-tight text-text-1 leading-snug max-w-3xl mx-auto">
          {t('Gratis hasta 100 entradas por evento. Para eventos grandes, cotiza.')}
        </h2>
        <div className="mt-7 flex flex-col sm:flex-row items-center justify-center gap-3.5">
          <Link to="/cotizar" className="gk-btn gk-btn-gold w-full sm:w-auto justify-center !px-8 !py-3.5 !text-[16px]">
            {t('Cotiza tu evento')}
          </Link>
          <Link to="/precios" className="gk-btn w-full sm:w-auto justify-center !px-8 !py-3.5 !text-[16px]">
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
    <section className="px-4 sm:px-6 lg:px-10 py-12 sm:py-20">
      <div className="max-w-[1100px] mx-auto">
        <h2 className="text-center mb-9 text-[30px] sm:text-[42px] font-bold font-display text-text-1 tracking-tight">
          {t('Preguntas frecuentes')}
        </h2>
        <div className="space-y-3">
          {FAQ.map((f, i) => {
            const abierta = open === i;
            return (
              <div key={f.q} className="rounded-2xl border border-border-2 bg-surface/50 overflow-hidden">
                <h3>
                  <button
                    type="button"
                    aria-expanded={abierta}
                    aria-controls={`faq-${i}`}
                    onClick={() => setOpen(abierta ? -1 : i)}
                    className="w-full flex items-center justify-between gap-4 px-6 py-4.5 text-left hover:bg-surface/80 transition-colors"
                  >
                    <span className="text-[17px] sm:text-[18px] font-semibold text-text-1">{t(f.q)}</span>
                    <svg className={`w-5 h-5 text-text-2 transition-transform flex-shrink-0 ${abierta ? 'rotate-180' : ''}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                    </svg>
                  </button>
                </h3>
                <div id={`faq-${i}`} role="region" hidden={!abierta}>
                  <p className="px-6 pb-5 text-[16px] text-text-2 leading-relaxed">{t(f.a)}</p>
                </div>
              </div>
            );
          })}
        </div>
        <p className="text-center text-[15px] text-text-3 mt-7">
          <Link to="/faq" className="underline underline-offset-4 hover:text-text-1 transition-colors">
            {t('Ver todas las preguntas')}
          </Link>
        </p>
      </div>
    </section>
  );
}
