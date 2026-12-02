import { Link } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import Criatura from '../../components/agente/Criatura.jsx';
import { PasoAPaso, IncrustarEnTuWeb, CasosDeUso, VideoDemo, InventarioModulos } from './landing/Secciones.jsx';
import CasosDestacados from './landing/CasosDestacados.jsx';
import CierrePublico from './landing/CierrePublico.jsx';
import ParDispositivos from './landing/MarcoDispositivo.jsx';
import FigurasFondo from './landing/FigurasFondo.jsx';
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

export default function LandingHomePage() {
  return (
    <>
      <Hero />
      <Marquee />
      <CasosDestacados />
      <PasoAPaso />
      <VideoDemo />
      <AIPro />
      <FreeIntro />
      <Stats />
      <Pillars />
      <CasosDeUso />
      <InventarioModulos />
      <FeatureSplit
        side="left"
        kicker="QR y gamificación"
        ancla="puerta"
        title="Asistencia con QR y misiones para tus asistentes"
        desc="Genera un QR único por inscrito. Escanea para check-in y check-out. Premia con puntos, badges y ranking para subir la participación de tus eventos."
        bullets={[
          'QR único de check-in y check-out',
          'Puntos por asistencia, participación y referidos',
          'Badges desbloqueables y ranking en tiempo real',
          'Misiones por evento personalizables',
        ]}
        visual={<ParDispositivos pc="puerta-pc" cel="puerta-cel" altPc="Diseño de escarapelas en el panel de GESTEK" altCel="Check-in en el celular" />}
      />
      <FeatureSplit
        side="right"
        kicker="Pagos con Bre-B"
        ancla="boleteria"
        title="Cobra tus boletas con BRE-B en menos de un minuto"
        desc="Pega tu llave BRE-B o sube tu código QR. El dinero llega directo a tu cuenta y GESTEK no toca ese flujo."
        bullets={[
          'Llave o QR del organizador (tu cobras, tu recibes)',
          'Pago en línea desde la página pública del evento',
          'Recibos automáticos por email al asistente',
          'Gestión manual de reembolsos desde el panel',
        ]}
        visual={<ParDispositivos pc="boleteria-pc" cel="boleteria-cel" altPc="Tipos de boleta del evento en el panel" altCel="Tipos de boleta en el celular" />}
      />
      <FeatureSplit
        side="left"
        kicker="Equipo y comunicación"
        ancla="equipo"
        title="Tu equipo, con roles, tareas y voz propia"
        desc="Define roles con permisos granulares por evento. Cada miembro entra a su vista 'Mi trabajo', ve sus tareas, chatea por canales y te envía sugerencias o solicitudes que tú gestionas."
        bullets={[
          'Roles con permisos por evento (tickets, check-in, clientes…)',
          'Vista de empleado "Mi trabajo": sus eventos y tareas',
          'Chat del equipo por canales (general / staff)',
          'Sugerencias, solicitudes y reportes del equipo al organizador',
          'Tareas tipo Kanban + recordatorios in-app (T-7d, T-1d, T-1h)',
        ]}
        visual={<ParDispositivos pc="equipo-pc" cel="equipo-cel" altPc="Tablero de tareas del equipo" altCel="Tareas del equipo en el celular" />}
      />
      <FeatureSplit
        side="right"
        kicker="Agenda y fidelidad"
        ancla="agenda"
        title="Programa el evento y premia a tu gente"
        desc="Arma la agenda con vistas Lista, Día (timeline por horas), Semana y Mes, con speakers y patrocinadores. Suma un programa de puntos y recompensas, ranking del equipo y analítica real."
        bullets={[
          'Agenda con vista Día (timeline), Semana y Mes',
          'Speakers, patrocinadores y bloques de sesión',
          'Fidelidad: puntos, recompensas y canjes (clientes y staff)',
          'Ranking del equipo por evento',
          'Analítica: visitas, conversión, ingresos por tipo',
        ]}
        visual={<ParDispositivos pc="agenda-pc" cel="agenda-cel" altPc="Calendario de actividades del evento" altCel="Actividades del evento en el celular" />}
      />
      <FeatureSplit
        side="left"
        kicker="White-label"
        ancla="marca"
        title="Tu marca, no la nuestra"
        desc="Personaliza el panel y las páginas públicas: logo, nombre, colores, fondo, tipografía, radio de bordes, tagline y redes. Y si quieres, quitas la marca GESTEK y pones tu footer."
        bullets={[
          'Logo, colores, fondo y tipografía propios',
          'Se aplica en el panel y en las páginas públicas del evento',
          'Tagline + enlaces (web, Instagram, WhatsApp)',
          'En Pro: sin "Powered by GESTEK" y footer propio',
        ]}
        visual={<ParDispositivos pc="marca-pc" cel="marca-cel" altPc="Marca propia del evento: logo, colores y vista previa" altCel="Marca del evento en el celular" />}
      />
      <FeatureSplit
        side="right"
        kicker="API + Webhooks"
        ancla="equipo"
        title="Conecta GESTEK con todo tu stack"
        desc="GESTEK incluye una API REST de lectura con token, webhooks firmados que disparan al publicar un evento, al pagarse una boleta y en cada check-in, y auditoría de todas las acciones del equipo."
        bullets={[
          'Token de API por organización, revocable',
          'Webhooks firmados con HMAC-SHA256 y reintento automático',
          'Auditoría de acciones del equipo (quién hizo qué y cuándo)',
          'Registro de cada entrega, con su estado y su respuesta',
        ]}
        
      />
      <IncrustarEnTuWeb />
      <FAQTeaser />
      <CierrePublico />
    </>
  );
}

/* ─────────── HERO ───────────
   Antes ocupaba una pantalla entera para decir el nombre y poco más: la
   marca gigante (repetida, porque ya está en la navbar dos centímetros
   arriba), órbitas girando y un párrafo largo. Ahora entra el nombre, la
   promesa y tres datos concretos en el mismo espacio, y la página empieza
   a contar algo antes del primer desplazamiento. */
function Hero() {
  const { t } = useI18n();
  const [ref, visible] = useReveal(0);

  const APOYOS = [
    ['Gratis', 'hasta 100 entradas por evento'],
    ['A la medida', 'cotización para eventos grandes'],
    ['Tu marca', 'en las páginas de tu evento'],
  ];

  return (
    <section className="relative px-5 sm:px-8 pt-10 sm:pt-14 pb-16 overflow-hidden">
      {/* Las piezas del logo, sueltas, detrás del titular. */}
      <FigurasFondo />

      {/* Un solo resplandor, arriba, que se funde con el resto de la página.
          Antes había tres más tres órbitas girando: eso era lo que hacía
          sentir el centro como una pieza aparte. */}
      <div className="absolute inset-x-0 top-0 h-[34rem] pointer-events-none" style={{
        backgroundImage: 'radial-gradient(52rem 26rem at 50% 0%, rgba(224,177,43,0.14), transparent 68%)',
      }} />

      <div className="relative max-w-4xl mx-auto text-center" ref={ref}>
        <h1 className={`text-6xl sm:text-7xl lg:text-8xl font-bold font-display tracking-tight leading-none transition-all duration-700 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <span className="bg-gradient-to-br from-text-1 via-primary-light to-accent-light bg-clip-text text-transparent">
            GESTEK
          </span>
        </h1>

        <p className={`mt-4 text-sm sm:text-base text-primary font-semibold tracking-[0.3em] uppercase transition-all duration-700 delay-100 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          {t('Personaliza, organiza y crece')}
        </p>

        <p className={`mt-7 text-lg sm:text-xl text-text-2 max-w-2xl mx-auto leading-relaxed transition-all duration-700 delay-200 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          {t('Crea y vende boletas, monta stands, controla el ingreso y arma el cronograma. Sirve para un evento único o para una convención con decenas de actividades adentro. Todo en un solo lugar.')}
        </p>

        <div className={`mt-9 flex flex-col sm:flex-row items-center justify-center gap-3 transition-all duration-700 delay-300 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          <Link
            to="/register"
            className="w-full sm:w-auto px-8 py-4 rounded-full text-base font-semibold text-[#15171C] bg-gradient-primary transition-all shadow-glow hover:shadow-[0_0_60px_rgba(224,177,43,0.45)] hover:scale-[1.02] active:scale-[0.98]"
          >
            {t('Empieza gratis')}
          </Link>
          <Link
            to="/cotizar"
            className="w-full sm:w-auto px-8 py-4 rounded-full text-base font-medium text-text-1 border border-border-2 hover:bg-surface-2 hover:border-text-3 transition-all"
          >
            {t('Cotiza tu evento')}
          </Link>
        </div>

        {/* Tres datos en vez de una frase de relleno: el espacio que sobraba
            ahora dice algo comprobable. */}
        <div className={`mt-14 grid grid-cols-3 gap-4 sm:gap-8 max-w-2xl mx-auto pt-8 border-t border-border transition-all duration-700 delay-500 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'}`}>
          {APOYOS.map(([dato, que]) => (
            <div key={que}>
              <p className="text-xl sm:text-3xl font-bold font-display text-primary leading-none">{dato}</p>
              <p className="mt-2 text-xs sm:text-sm text-text-3 leading-snug">{t(que)}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────── MARQUEE infinito ─────────── */
function Marquee() {
  const { t } = useI18n();
  const items = [
    'CREAR EVENTOS',
    'QR DE ASISTENCIA',
    'RECORDATORIOS EMAIL',
    'GAMIFICACIÓN',
    'PAGOS BRE-B',
    'API + WEBHOOKS',
    'PÁGINA PÚBLICA',
    'MULTI-TENANT',
    'NOTIFICACIONES',
    'ANALYTICS',
    'INSCRIPCIONES',
    'CHECK-IN',
  ];
  return (
    <div className="relative border-y border-border py-7 overflow-hidden bg-gradient-to-r from-bg via-surface/40 to-bg">
      <div className="absolute inset-y-0 left-0 w-32 bg-gradient-to-r from-bg to-transparent z-10 pointer-events-none" />
      <div className="absolute inset-y-0 right-0 w-32 bg-gradient-to-l from-bg to-transparent z-10 pointer-events-none" />
      <div className="flex items-center gap-14 animate-marquee" style={{ width: 'max-content', animationDirection: 'reverse' }}>
        {[...items, ...items].map((etiqueta, i) => (
          <div key={i} className="flex items-center gap-14 flex-shrink-0">
            <span className="text-sm font-semibold tracking-[0.25em] text-text-2 whitespace-nowrap hover:text-text-1 transition-colors">
              {t(etiqueta)}
            </span>
            <span className="w-1.5 h-1.5 rounded-full bg-primary/40 flex-shrink-0" />
          </div>
        ))}
      </div>
    </div>
  );
}

/* ─────────── VALUE PROPS ─────────── */
function Stats() {
  const { t } = useI18n();
  const props = [
    {
      kicker: 'Rapidez',
      title: 'Crea tu evento',
      highlight: 'paso a paso',
      desc: 'Un asistente de 4 pasos te guía. Sin curva de aprendizaje, sin onboarding obligatorio.',
    },
    {
      kicker: 'Tu dinero',
      title: 'Cobra boletas',
      highlight: 'directo a ti',
      desc: 'Pasarela BRE-B con tu llave o QR. El dinero entra a tu cuenta.',
    },
    {
      kicker: 'Sin trucos',
      title: 'Empieza',
      highlight: 'hoy mismo',
      desc: 'Crea y vende desde el primer día: boletas con QR, check-in y página pública propia.',
    },
    {
      kicker: 'Escala',
      title: 'API y agente IA',
      highlight: 'incluidos',
      desc: 'Gestbot opera tu evento con lenguaje natural, y la API + webhooks conectan tu stack.',
    },
  ];
  return (
    <section className="relative px-5 sm:px-8 py-20 overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-1/2 left-1/4 w-[300px] h-[300px] bg-primary/6 blur-[120px] rounded-full" />
        <div className="absolute top-1/2 right-1/4 w-[300px] h-[300px] bg-accent/6 blur-[120px] rounded-full" />
      </div>
      <div className="relative max-w-5xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {props.map((p, i) => (
          <div
            key={p.title}
            className="group relative p-6 rounded-3xl border border-border bg-surface/40 hover:bg-surface/70 hover:border-border-2 hover:-translate-y-1 transition-all overflow-hidden"
            style={{ animationDelay: `${i * 100}ms` }}
          >
            <div className="absolute -top-10 -right-10 w-32 h-32 bg-primary/8 rounded-full blur-2xl group-hover:bg-primary/15 transition-colors" />
            <p className="relative text-[10px] uppercase tracking-widest text-primary-light font-bold mb-4">{t(p.kicker)}</p>
            <h3 className="relative text-xl font-bold font-display text-text-1 leading-tight mb-1">{t(p.title)}</h3>
            <p className="relative text-2xl font-bold font-display bg-gradient-to-br from-primary-light to-accent-light bg-clip-text text-transparent mb-3">
              {t(p.highlight)}
            </p>
            <p className="relative text-sm text-text-2 leading-relaxed">{t(p.desc)}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* ─────────── PILLARS ─────────── */
function FreeIntro() {
  const { t } = useI18n();
  const [ref, visible] = useReveal();
  return (
    <section className="px-5 sm:px-8 pt-24 pb-6">
      <div ref={ref} className={`max-w-3xl mx-auto text-center transition-all duration-700 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}>
        <p className="text-xs uppercase tracking-widest text-primary-light font-bold mb-4">
          {t('Plan gratuito')}
        </p>
        <h2 className="text-4xl sm:text-5xl font-bold font-display text-text-1 tracking-tight leading-tight mb-5">
          {t('Gratis para eventos pequeños, a la medida para los grandes.')}
        </h2>
        <p className="text-base sm:text-lg text-text-2 leading-relaxed">
          {t('Para eventos de hasta 100 entradas: QR de check-in, agenda con vista por día, equipo con roles y chat, programa de fidelidad con puntos y ranking, pagos BRE-B y página pública con tu marca. Sin costo. Para eventos más grandes, cotizamos a la medida.')}
        </p>
      </div>
    </section>
  );
}

function Pillars() {
  const { t } = useI18n();
  const [ref, visible] = useReveal();
  const items = [
    { title: 'Todo incluido', desc: 'QR de check-in, agenda, equipo con roles, fidelidad, chat y página pública.' },
    { title: 'Pagos sin fricción', desc: 'Conecta tu llave o QR de BRE-B y vende boletas. El dinero llega directo a tu cuenta.' },
    { title: 'IA que trabaja contigo', desc: 'Gestbot crea y opera eventos, arma boletas y analiza documentos hablando en lenguaje natural.' },
  ];
  return (
    <section className="px-5 sm:px-8 py-24 sm:py-28">
      <div className="max-w-5xl mx-auto" ref={ref}>
        <div className={`text-center mb-16 transition-all duration-700 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}>
          <p className="text-sm uppercase tracking-widest text-primary-light font-semibold mb-4">{t('Por qué GESTEK')}</p>
          <h2 className="text-4xl sm:text-5xl font-bold font-display text-text-1 tracking-tight leading-tight">
            {t('Todo lo que tu evento necesita,')}<br />{t('en una sola plataforma.')}
          </h2>
        </div>
        <div className="grid md:grid-cols-3 gap-5">
          {items.map((it, i) => (
            <div
              key={it.title}
              style={{ transitionDelay: `${i * 120}ms` }}
              className={`group relative p-7 rounded-3xl border border-border bg-surface/40 hover:bg-surface/70 hover:border-border-2 hover:-translate-y-1 transition-all duration-700
                ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}
            >
              <div className="absolute inset-0 rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity bg-gradient-to-br from-primary/5 via-transparent to-accent/5 pointer-events-none" />
              <div className="relative">
                <div className="w-12 h-12 rounded-2xl bg-primary/15 border border-primary/25 mb-5 flex items-center justify-center group-hover:scale-110 transition-transform">
                  <span className="text-primary-light text-lg font-bold">{i + 1}</span>
                </div>
                <h3 className="text-xl font-semibold text-text-1 mb-3">{t(it.title)}</h3>
                <p className="text-base text-text-2 leading-relaxed">{t(it.desc)}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────── FEATURE SPLIT (reutilizable) ─────────── */
function FeatureSplit({ side, kicker, title, desc, bullets, visual, ancla }) {
  const { t } = useI18n();
  const [ref, visible] = useReveal();
  const isLeft = side === 'left';
  return (
    <section className="px-5 sm:px-8 py-20 sm:py-24">
      <div ref={ref} className={`mx-auto grid ${visual ? 'max-w-5xl lg:grid-cols-2' : 'max-w-2xl'} gap-10 lg:gap-16 items-center`}>
        <div className={`${isLeft ? 'lg:order-1' : 'lg:order-2'} transition-all duration-700 ${visible ? 'opacity-100 translate-x-0' : `opacity-0 ${isLeft ? '-translate-x-6' : 'translate-x-6'}`}`}>
          <p className="text-xs uppercase tracking-widest text-primary-light font-semibold mb-4">{t(kicker)}</p>
          <h2 className="text-3xl sm:text-4xl font-bold font-display text-text-1 tracking-tight leading-tight mb-5">{t(title)}</h2>
          <p className="text-base sm:text-lg text-text-2 leading-relaxed mb-7">{t(desc)}</p>
          <ul className="space-y-3">
            {bullets.map(b => (
              <li key={b} className="flex items-start gap-3 text-base text-text-1">
                <svg className="w-5 h-5 mt-0.5 text-primary-light flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
                {t(b)}
              </li>
            ))}
          </ul>

          {/* La portada es la vista previa; el detalle vive en Producto.
              Antes estas secciones no llevaban a ninguna parte. */}
          {ancla && (
            <Link
              to={`/producto#${ancla}`}
              className="mt-7 inline-flex items-center gap-2 text-sm font-medium text-primary
                         hover:gap-3 transition-all"
            >
              {t('Conocer más sobre esta función')}
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
                   strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </Link>
          )}
        </div>

        {visual && (
          <div className={`${isLeft ? 'lg:order-2' : 'lg:order-1'} transition-all duration-700 delay-150 ${visible ? 'opacity-100 scale-100' : 'opacity-0 scale-95'}`}>
            {visual}
          </div>
        )}
      </div>
    </section>
  );
}

/* ─────────── AI Pro callout ─────────── */
function AIPro() {
  const { t } = useI18n();
  const [ref, visible] = useReveal();
  const MOODS = ['idle', 'thinking', 'talking', 'happy'];
  const [mi, setMi] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setMi(i => (i + 1) % MOODS.length), 2600);
    return () => clearInterval(id);
  }, []);

  return (
    <section className="px-5 sm:px-8 py-28 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none" style={{
        transform: 'translateZ(0)',
        backgroundImage:
          'radial-gradient(42rem 30rem at 50% 50%, rgba(201,162,39,0.12), transparent 62%),'
          + 'radial-gradient(22rem 22rem at 75% 30%, rgba(224,177,43,0.10), transparent 60%)',
      }} />

      <div ref={ref} className={`relative max-w-6xl mx-auto transition-all duration-700 ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}>
        {/* Claim de protagonismo */}
        <div className="text-center mb-12">
          <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full border border-accent/40 bg-accent/10 text-accent-light text-xs font-semibold uppercase tracking-widest mb-6">
            {t('Asistente de IA integrado')}
          </span>
          <h2 className="text-4xl sm:text-6xl font-bold font-display tracking-tight text-text-1 leading-[1.05] mb-5">
            <span className="bg-gradient-to-br from-primary-light to-accent-light bg-clip-text text-transparent">Gestbot</span>{t(', el asistente que opera tu evento')}
          </h2>
          <p className="text-base sm:text-xl text-text-2 max-w-2xl mx-auto leading-relaxed">
            {t('Gestbot no se limita a sugerir:')} <strong className="text-text-1">{t('ejecuta')}</strong>{t('. Crea y publica eventos, arma boletas, registra check-ins, envía recordatorios y gestiona el equipo, con')} <strong className="text-text-1">{t('más de 50 acciones reales')}</strong>{t('. Solicita los datos faltantes mediante formularios y puede analizar un PDF o imágenes para crear el evento.')}
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-8 items-center">
          {/* El robot, protagonista */}
          <div className="relative flex items-center justify-center">
            <div className="absolute w-72 h-72 rounded-full bg-gradient-to-br from-primary/20 to-accent/20 blur-2xl" />
            <div className="relative">
              <Criatura mood={MOODS[mi]} size={300} />
            </div>
            <div className="absolute bottom-2 px-4 py-1.5 rounded-full bg-surface/80 backdrop-blur
                            border border-border-2 text-xs text-text-2">
              {MOODS[mi] === 'thinking' ? t('Procesando') : MOODS[mi] === 'happy' ? t('Listo') : t('Disponible')}
            </div>
          </div>

          {/* Conversación */}
          <div className="rounded-3xl border border-accent/25 bg-surface/60 backdrop-blur p-6 sm:p-7 text-left space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-text-1/90 flex-shrink-0" />
              <div className="flex-1 px-4 py-3 rounded-2xl rounded-tl-sm bg-bg/60 border border-border text-sm text-text-1">
                {t('Crea un summit de tecnología para 200 personas el 15 de agosto en Ibagué, híbrido, entrada gratis.')}
              </div>
            </div>
            <div className="flex items-start gap-3 flex-row-reverse">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-accent flex-shrink-0 flex items-center justify-center text-white text-[10px] font-bold">G</div>
              <div className="flex-1 px-4 py-3 rounded-2xl rounded-tr-sm bg-accent/10 border border-accent/20 text-sm text-text-1">
                {t('Listo. Creé')} <span className="font-semibold">Summit Tech Ibagué 2026</span> {t('(200 cupos, 15 ago, híbrido), agenda base, página pública y QR. ¿Lo publico?')}
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-text-1/90 flex-shrink-0" />
              <div className="flex-1 px-4 py-3 rounded-2xl rounded-tl-sm bg-bg/60 border border-border text-sm text-text-1">
                {t('Publícalo y crea una boleta VIP a 50.000.')}
              </div>
            </div>
            <div className="flex items-start gap-3 flex-row-reverse">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-primary to-accent flex-shrink-0 flex items-center justify-center text-white text-[10px] font-bold">G</div>
              <div className="flex-1 px-4 py-3 rounded-2xl rounded-tr-sm bg-accent/10 border border-accent/20 text-sm text-text-1">
                {t('Hecho. Evento publicado y boleta')} <span className="font-semibold">{t('VIP por $50.000')}</span> {t('creada.')}
              </div>
            </div>
          </div>
        </div>

        <div className="text-center mt-12">
          <Link to="/producto"
            className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-gradient-primary
                       text-[#15171C] text-sm font-semibold hover:opacity-90 transition-all shadow-glow">
            {t('Conocer a Gestbot')}
            <svg width="16" height="16" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>
          </Link>
        </div>
      </div>
    </section>
  );
}


/* ─────────── FAQ teaser ─────────── */
function FAQTeaser() {
  const { t } = useI18n();
  const items = [
    { q: '¿Qué incluye GESTEK?', a: 'QR de check-in, agenda, equipo con roles, fidelidad, IA y página pública con tu marca.' },
    { q: '¿Cobran comisión por las ventas con BRE-B?', a: 'No. El dinero va directo del asistente a tu cuenta vía BRE-B. GESTEK no toca ese flujo.' },
  ];
  const [open, setOpen] = useState(0);
  return (
    <section className="px-5 sm:px-8 py-24">
      <div className="max-w-3xl mx-auto">
        <div className="text-center mb-10">
          <p className="text-sm uppercase tracking-widest text-primary-light font-semibold mb-4">{t('Preguntas frecuentes')}</p>
          <h2 className="text-3xl sm:text-4xl font-bold font-display text-text-1 tracking-tight">
            {t('Lo que más nos preguntan')}
          </h2>
        </div>
        <div className="space-y-3">
          {items.map((f, i) => {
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
        <p className="text-center text-sm text-text-3 mt-6">
          <Link to="/faq" className="underline underline-offset-2 hover:text-text-1 transition-colors">{t('Ver todas las preguntas')}</Link>
        </p>
      </div>
    </section>
  );
}

