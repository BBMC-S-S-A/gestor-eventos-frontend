/* src/data/casosDestacadosCatalogo.js
 * Catálogo oficial de eventos destacados culminados en GESTEK
 * (Festech Ibagué y Espinal e IV Fittca · Feria Internacional de Turismo en Honda),
 * usando únicamente fotografías reales en ejecución y cifras verificadas en campo. */

export const CASOS_DESTACADOS_OFICIALES = [
  {
    slug: 'festech-ibague',
    titulo: 'Festech · Ibagué y Espinal',
    ciudad: 'Ibagué y Espinal, Tolima',
    location_nombre: 'Ibagué y Espinal, Tolima',
    categoria: 'Feria de tecnología e innovación',
    fecha_inicio: '2026-10-16T08:00:00-05:00',
    fecha_fin: '2026-10-18T20:00:00-05:00',
    cover_url: '/destacados/festech/03-ibague-robot-publico.webp',
    gallery: [
      '/destacados/festech/03-ibague-robot-publico.webp',
      '/destacados/festech/04-ibague-torneo-gamer.webp',
      '/destacados/festech/07-ibague-esports.webp',
      '/destacados/festech/09-ibague-realidad-virtual.webp',
    ],
    jornadas: [
      { titulo: 'Robótica y público en vivo', detalle: 'Más de 7.000 ingresos y reingresos validados durante 3 días en 2 puertas simultáneas.' },
      { titulo: 'Arena de torneos gamer', detalle: 'Llaves competitivas, seguimiento de puntajes y coordinación de jugadores en vivo.' },
      { titulo: 'Finales de esports', detalle: 'Alta concurrencia en estación de competencias con aforo y turnos ordenados.' },
      { titulo: 'Experiencias de realidad virtual', detalle: 'Stands universitarios y tecnológicos operando en simultáneo sin frenos en registro.' },
    ],
    cifras: [
      { valor: 'Más de 7.000', etiqueta: 'ingresos en 3 días' },
      { valor: 'Más de 3.000', etiqueta: 'boletas emitidas' },
      { valor: '2', etiqueta: 'puertas simultáneas' },
    ],
    problematica: 'Picos masivos de peticiones simultáneas en boletería, registro y validación en las 2 puertas de ingreso durante las horas de mayor afluencia de los 3 días.',
    solucion: 'Se controló la carga optimizando consultas, cacheando respuestas críticas y separando el tráfico por puerta y módulo para mantener más de 7.000 ingresos fluidos sin caídas.',
    estadoCobertura: 'Cubierto en Gestek v2',
    caso: {
      titulo: 'Festech · Ibagué y Espinal',
      resumen: 'Tres días de feria de tecnología, robótica, esports e innovación con más de 3.000 boletas emitidas y más de 7.000 ingresos validados en 2 puertas simultáneas.',
      necesidad: 'Durante las horas pico llegaron miles de peticiones simultáneas entre registros públicos, descargas de QR y validaciones repetidas de ingreso y reingreso en 2 puertas a la vez.',
      ayuda: [
        'Control de alta concurrencia y optimización de respuestas en puerta para validar más de 7.000 ingresos en 3 días sin caídas.',
        'Operación coordinada en 2 puertas simultáneas con soporte de reingreso por jornada.',
        'Trazabilidad en vivo de ingresos por hora, stands y torneos competitivos.',
      ],
      secciones: [
        {
          titulo: 'Módulos desplegados en Ibagué y Espinal',
          items: [
            'Boletería digital con más de 3.000 pases emitidos',
            'Control de acceso y reingreso en 2 puertas simultáneas',
            'Torneos y arena gamer con llaves activas',
            'Stands interactivos con lectura de visitas',
            'Agenda de charlas y experiencias de realidad virtual',
            'Tablero analítico de concurrencia por hora',
          ],
        },
      ],
      destacar: [
        'Más de 7.000 ingresos y reingresos controlados en 3 días sin caídas',
        'Operación fluida en 2 puertas simultáneas durante los picos de apertura',
        'Arquitectura de alta concurrencia incorporada de base en GESTEK',
      ],
      cifras: [
        { valor: 'Más de 7.000', etiqueta: 'ingresos en 3 días' },
        { valor: 'Más de 3.000', etiqueta: 'boletas emitidas' },
        { valor: '2', etiqueta: 'puertas simultáneas' },
      ],
    },
    branding: { primary: '#E0B12B', accent: '#14644E' },
  },
  {
    slug: 'fittca-honda',
    titulo: 'IV Fittca · Feria Internacional de Turismo (Honda)',
    ciudad: 'Honda, Tolima',
    location_nombre: 'Honda, Tolima · Tolima Corazón de los Andes',
    categoria: 'Feria internacional de turismo',
    fecha_inicio: '2026-12-12T08:00:00-05:00',
    fecha_fin: '2026-12-15T19:00:00-05:00',
    cover_url: '/destacados/honda/05-honda-escenario.jpg',
    gallery: [
      '/destacados/honda/05-honda-escenario.jpg',
      '/destacados/honda/04-honda-dia1.jpg',
      '/destacados/honda/06-honda-cierre.jpg',
    ],
    jornadas: [
      { titulo: 'Muestra comercial IV Fittca 2026', detalle: 'Stands de subregiones, artesanías y operadores turísticos operando en campo abierto con puerta offline.' },
      { titulo: 'Gala y reconocimientos en Honda', detalle: 'Encuentro nocturno con delegaciones, autoridades e invitados acreditados sin interrupciones.' },
      { titulo: 'Recorrido turístico por el río Magdalena', detalle: 'Experiencias en territorio con registro continuo incluso en zonas sin cobertura de internet.' },
    ],
    cifras: [
      { valor: '0', etiqueta: 'filas detenidas sin red' },
      { valor: '100%', etiqueta: 'operación offline activa' },
      { valor: '4 días', etiqueta: 'de feria culminada' },
    ],
    problematica: 'Intermitencia y pérdida total de conexión a internet en varios puntos abiertos del recinto durante las jornadas de la feria.',
    solucion: 'Se implementó un sistema de operación offline con cola local en el dispositivo y sincronización automática al recuperar señal, evitando cualquier freno en el ingreso.',
    estadoCobertura: 'Cubierto en Gestek v2',
    caso: {
      titulo: 'IV Fittca · Feria Internacional de Turismo (Honda)',
      resumen: 'Tolima Corazón de los Andes: cuatro días de feria internacional en Honda operados con validación offline continua ante cortes de red.',
      necesidad: 'En distintos momentos del evento la conectividad del recinto cayó o se volvió inestable, poniendo en riesgo el control de acceso y el registro en puerta.',
      ayuda: [
        'Sistema de escaneo 100% funcional sin conexión a internet desde cualquier dispositivo del equipo.',
        'Cola local resiliente que guarda cada validación y sincroniza automáticamente al volver la señal sin duplicar entradas.',
        'Consolidación del modo offline como estándar permanente de GESTEK para ferias en campo abierto.',
      ],
      secciones: [
        {
          titulo: 'Capacidades probadas en IV Fittca Honda',
          items: [
            'Puerta QR 100% operativa sin internet',
            'Cola local con reconciliación automática',
            'Cero filas detenidas ante caídas de red',
            'Acreditación ágil para delegaciones y visitantes',
            'Recorrido de stands turísticos y culturales',
            'Consolidación completa de cuatro días de feria',
          ],
        },
      ],
      destacar: [
        'Operación ininterrumpida en campo abierto incluso sin cobertura de datos',
        'Sincronización segura sin duplicar validaciones al volver la red',
        'Modo offline disponible hoy para cualquier evento en GESTEK',
      ],
      cifras: [
        { valor: '0', etiqueta: 'filas detenidas sin red' },
        { valor: '100%', etiqueta: 'operación offline activa' },
        { valor: '4 días', etiqueta: 'de feria culminada' },
      ],
    },
    branding: { primary: '#E0B12B', accent: '#14644E' },
  },
];

/* Combina casos recibidos del backend con el catálogo oficial sin duplicar por slug */
export function combinarCasosDestacados(remotos = []) {
  const lista = Array.isArray(remotos) ? [...remotos] : [];
  const existentes = new Set(lista.map((c) => String(c.slug || '').toLowerCase()));
  for (const oficial of CASOS_DESTACADOS_OFICIALES) {
    if (!existentes.has(oficial.slug.toLowerCase())) {
      lista.push(oficial);
    }
  }
  return lista;
}

export function buscarCasoOficialPorSlug(slug) {
  const raw = String(slug || '').toLowerCase();
  const s = raw === 'festech-honda' ? 'fittca-honda' : raw;
  const encontrado = CASOS_DESTACADOS_OFICIALES.find((c) => c.slug.toLowerCase() === s);
  if (!encontrado) return null;
  return {
    evento: {
      titulo: encontrado.titulo,
      lugar: encontrado.location_nombre,
      ciudad: encontrado.ciudad,
      categoria: encontrado.categoria,
      fecha_inicio: encontrado.fecha_inicio,
      fecha_fin: encontrado.fecha_fin,
      cover_url: encontrado.cover_url,
      gallery: encontrado.gallery,
      jornadas: encontrado.jornadas || [],
      problematica: encontrado.problematica,
      solucion: encontrado.solucion,
      estadoCobertura: encontrado.estadoCobertura,
      branding: encontrado.branding,
      redes: [],
    },
    caso: encontrado.caso,
  };
}
