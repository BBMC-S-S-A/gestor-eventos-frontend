import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import CierrePublico from './landing/CierrePublico.jsx';
import ParDispositivos, { Laptop } from './landing/MarcoDispositivo.jsx';
import { useI18n } from '../../context/I18nContext.jsx';

function useReveal(threshold = 0.12) {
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

/* Seis bloques, cada uno con capturas REALES de la app (public/producto/*.webp,
   generadas con scripts/capturas-producto.mjs sobre un evento de demostración).
   Solo se listan cosas que existen hoy en el panel. */
const BLOQUES = [
  {
    ancla: 'boleteria',
    titulo: 'Boletería y dinero',
    resumen: 'Vende, invita y sabe en todo momento cuánto entró.',
    puntos: [
      'Tipos de boleta con cupo, precio, descripción y barra de vendidas',
      'Boletas privadas: invitas por enlace o por correos y ves quién entró',
      'Pestañas para promociones, plano de venta, proceso de compra y pagos',
      'Dinero por tipo de boleta: cobrado, por cobrar y devuelto',
      'Facturación del evento en el mismo lugar',
    ],
    pc: 'boleteria-pc', cel: 'boleteria-cel',
    altPc: 'Panel de GESTEK con los tipos de boleta de un evento: cupo, precio y barra de vendidas',
    altCel: 'Tipos de boleta en el celular',
    extra: { pc: 'dinero-pc', alt: 'Pestaña Dinero: cobrado, por cobrar y devuelto por tipo de boleta', pie: 'Pestaña Dinero: lo cobrado, lo pendiente y lo devuelto, por tipo de boleta.' },
  },
  {
    ancla: 'pagina',
    titulo: 'Registro y página del evento',
    resumen: 'Una página pública con boletas, agenda y registro, lista para compartir.',
    puntos: [
      'Página pública del evento con portada, datos, cuenta regresiva y boletas',
      'Editor con vista previa en computador, tableta y celular',
      'Formularios de registro con campos propios, también por tipo de boleta',
      'Agenda, speakers, patrocinadores y preguntas frecuentes como bloques',
      'La entrada llega al asistente con su QR',
    ],
    pc: 'pagina-pc', cel: 'pagina-cel',
    altPc: 'Página pública de un evento de demostración con datos, cuenta regresiva y boletas disponibles',
    altCel: 'Página pública del evento vista en el celular',
    extra: { pc: 'editor-pc', alt: 'Editor de la página del evento con vista previa', pie: 'El editor: ves la página como la verá el asistente.' },
  },
  {
    ancla: 'puerta',
    titulo: 'Puerta y acreditación',
    resumen: 'Escanea en la entrada y entrega la escarapela del asistente.',
    puntos: [
      'Check-in con el QR de la boleta o digitando el código',
      'Lector con cámara desde el celular del equipo',
      'Ingreso, reingreso y entrada a sub-eventos',
      'Escarapelas diseñadas aquí: varios tamaños, logo y color por tipo de boleta',
      'Carné digital e impresión en etiquetadora',
    ],
    pc: 'puerta-pc', cel: 'puerta-cel',
    altPc: 'Diseñador de escarapelas con vista previa por tipo de boleta y código QR',
    altCel: 'Pantalla de check-in para escanear boletas desde el celular',
  },
  {
    ancla: 'agenda',
    titulo: 'Agenda y actividades',
    resumen: 'El programa completo, con cupos y aprobación de lo que proponen los expositores.',
    puntos: [
      'Calendario en vistas Lista, Día, Semana, Mes y Salas',
      'Charlas, talleres, paneles, competencias, shows y stands',
      'Inscripción con cupo por actividad y aviso de las que van flojas',
      'Speakers con su cargo y su empresa',
      'Franjas propuestas por expositores que apruebas o rechazas',
    ],
    pc: 'agenda-pc', cel: 'agenda-cel',
    altPc: 'Calendario de actividades del evento en vista de lista, con tipo, salón y speaker',
    altCel: 'Actividades del evento en el celular',
  },
  {
    ancla: 'equipo',
    titulo: 'Equipo y operación',
    resumen: 'Quién hace qué, con tareas que se pueden seguir.',
    puntos: [
      'Roles con permisos por evento: taquilla, logística, finanzas…',
      'Tareas en tablero Kanban o lista, asignadas a una persona o a un rol',
      'Vacantes, sugerencias y documentos del equipo',
      'Chat del equipo dentro del evento',
    ],
    pc: 'equipo-pc', cel: 'equipo-cel',
    altPc: 'Tablero Kanban de tareas del equipo del evento',
    altCel: 'Tareas del equipo en el celular',
  },
  {
    ancla: 'marca',
    titulo: 'Comunicación y marca',
    resumen: 'La página y los correos salen con tu identidad, no con la nuestra.',
    puntos: [
      'Nombre, frase, logo y favicon propios',
      'Colores prediseñados o tomados de una imagen',
      'Vista previa de cómo verán tu página los asistentes',
      'Correos que salen desde tu propio buzón',
      'Anuncios y chats con los asistentes',
    ],
    pc: 'marca-pc', cel: 'marca-cel',
    altPc: 'Pantalla de marca: identidad, colores y vista previa de la página',
    altCel: 'Pantalla de marca en el celular',
  },
];

export default function ProductoPage() {
  return (
    <>
      <Hero />
      <div className="pb-4">
        {BLOQUES.map((b, i) => <Bloque key={b.ancla} bloque={b} indice={i} />)}
      </div>
      <Precio />
      <CierrePublico />
    </>
  );
}

function Hero() {
  const { t } = useI18n();
  return (
    <section className="relative px-5 sm:px-8 pt-6 pb-10 max-w-4xl mx-auto text-center overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-primary/8 blur-[160px] rounded-full" />
      </div>
      <p className="relative text-sm uppercase tracking-widest text-primary font-semibold mb-4">{t('Producto')}</p>
      <h1 className="relative text-4xl sm:text-6xl font-bold font-display tracking-tight text-text-1 leading-[1.05] mb-5">
        {t('Así se ve GESTEK por dentro')}
      </h1>
      <p className="relative text-lg text-text-2 max-w-2xl mx-auto leading-relaxed">
        {t('Pantallas reales de la plataforma, con un evento de demostración. Nada de maquetas.')}
      </p>
    </section>
  );
}

function Bloque({ bloque, indice }) {
  const { t } = useI18n();
  const [ref, visible] = useReveal();
  const derecha = indice % 2 === 1;
  return (
    <section
      id={bloque.ancla}
      ref={ref}
      className={`px-5 sm:px-8 py-14 sm:py-20 scroll-mt-24 transition-all duration-700
                  ${indice % 2 === 1 ? 'bg-surface/25' : ''}
                  ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'}`}
    >
      <div className="max-w-6xl mx-auto">
        <div className={`grid lg:grid-cols-2 gap-12 lg:gap-16 items-center ${derecha ? 'lg:[&>*:first-child]:order-2' : ''}`}>
          <div className="min-w-0">
            <span className="text-[11px] font-semibold uppercase tracking-[0.28em] text-text-3 tabular-nums">
              {String(indice + 1).padStart(2, '0')} / {String(BLOQUES.length).padStart(2, '0')}
            </span>
            <h2 className="mt-3 text-3xl sm:text-4xl font-bold font-display tracking-tight text-text-1 leading-tight">
              {t(bloque.titulo)}
            </h2>
            <p className="mt-4 text-base sm:text-lg text-text-2 leading-relaxed max-w-xl">{t(bloque.resumen)}</p>
            <ul className="mt-7 space-y-2.5">
              {bloque.puntos.map((p) => (
                <li key={p} className="flex items-start gap-3">
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"
                       strokeLinecap="round" strokeLinejoin="round" className="mt-1 flex-shrink-0 text-primary" aria-hidden="true">
                    <path d="M20 6L9 17l-5-5" />
                  </svg>
                  <span className="text-[15px] leading-snug text-text-1">{t(p)}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="min-w-0 lg:pb-8">
            <ParDispositivos pc={bloque.pc} cel={bloque.cel} altPc={bloque.altPc} altCel={bloque.altCel} />
          </div>
        </div>

        {bloque.extra && (
          <div className="mt-14 max-w-3xl mx-auto">
            <Laptop nombre={bloque.extra.pc} alt={bloque.extra.alt} />
            <p className="mt-4 text-center text-sm text-text-3">{t(bloque.extra.pie)}</p>
          </div>
        )}
      </div>
    </section>
  );
}

/* Precio: coherente con /precios */
function Precio() {
  const { t } = useI18n();
  return (
    <section className="px-5 sm:px-8 py-16 border-t border-border">
      <div className="max-w-3xl mx-auto text-center">
        <h2 className="text-2xl sm:text-3xl font-bold font-display tracking-tight text-text-1">
          {t('Gratis hasta 100 entradas')}
        </h2>
        <p className="mt-3 text-base text-text-2 leading-relaxed">
          {t('Todo lo de esta página está incluido. Si tu evento es más grande, lo cotizamos contigo.')}
        </p>
        <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link to="/precios" className="w-full sm:w-auto px-7 py-3 rounded-full text-sm font-semibold text-text-1 border border-border-2 hover:bg-surface-2 transition-colors">
            {t('Ver precios')}
          </Link>
          <Link to="/cotizar" className="w-full sm:w-auto px-7 py-3 rounded-full text-sm font-semibold text-[#15171C] bg-gradient-primary shadow-glow hover:scale-[1.02] transition-all">
            {t('Cotizar un evento grande')}
          </Link>
        </div>
      </div>
    </section>
  );
}
