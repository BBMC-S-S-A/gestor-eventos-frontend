/* src/data/casosDestacadosCatalogo.js
 * Catálogo oficial de eventos destacados culminados en GESTEK (Festech Ibagué y Festech Honda),
 * documentando de forma transparente la problemática real vivida en campo, la solución aplicada
 * y su cobertura permanente dentro de la plataforma. */

export const CASOS_DESTACADOS_OFICIALES = [
  {
    slug: 'festech-ibague',
    titulo: 'Festech Ibagué',
    ciudad: 'Ibagué, Tolima',
    location_nombre: 'Ibagué, Tolima',
    categoria: 'Feria de tecnología e innovación',
    fecha_inicio: '2026-10-16T08:00:00-05:00',
    fecha_fin: '2026-10-18T20:00:00-05:00',
    cover_url: '/destacados/festech/01-ibague-latidos-de-futuro.webp',
    gallery: [
      '/destacados/festech/01-ibague-latidos-de-futuro.webp',
      '/destacados/festech/03-ibague-robot-publico.webp',
      '/destacados/festech/04-ibague-torneo-gamer.webp',
      '/destacados/festech/07-ibague-esports.webp',
      '/destacados/festech/09-ibague-realidad-virtual.webp',
    ],
    cifras: [
      { valor: 'Más de 3.300', etiqueta: 'ingresos validados' },
      { valor: '4', etiqueta: 'puertas simultáneas' },
      { valor: '100%', etiqueta: 'picos controlados' },
    ],
    problematica: 'Picos masivos de peticiones simultáneas en boletería, registro y validación de puertas durante las horas de mayor afluencia.',
    solucion: 'Se controló la carga optimizando consultas, cacheando respuestas críticas y separando el tráfico por puerta y módulo para mantener el ingreso fluido sin caídas.',
    estadoCobertura: 'Cubierto en Gestek v2',
    caso: {
      titulo: 'Festech Ibagué',
      necesidad: 'Durante las horas pico de apertura llegaron miles de peticiones simultáneas entre registros públicos, descargas de QR y escaneo en cuatro puertas a la vez.',
      ayuda: [
        'Control de alta concurrencia y optimización de respuestas en puerta para mantener tiempos de validación constantes.',
        'Separación operativa por puertas y roles para evitar cuellos de botella en acreditación.',
        'Trazabilidad en vivo de ingresos por hora, stands y actividades competitivas.',
      ],
      cifras: [
        { valor: 'Más de 3.300', etiqueta: 'ingresos validados' },
        { valor: '4', etiqueta: 'puertas simultáneas' },
        { valor: '100%', etiqueta: 'picos controlados' },
      ],
    },
    branding: { primary: '#E0B12B', accent: '#14644E' },
  },
  {
    slug: 'festech-honda',
    titulo: 'Festech Honda',
    ciudad: 'Honda, Tolima',
    location_nombre: 'Honda, Tolima',
    categoria: 'Feria de tecnología y comunidad',
    fecha_inicio: '2026-12-12T08:00:00-05:00',
    fecha_fin: '2026-12-15T19:00:00-05:00',
    cover_url: '/destacados/honda/01-honda-portada.png',
    gallery: [
      '/destacados/honda/01-honda-portada.png',
      '/destacados/honda/02-honda-jornada.webp',
      '/destacados/honda/03-honda-comunidad.png',
      '/destacados/honda/04-honda-dia1.jpg',
      '/destacados/honda/05-honda-escenario.jpg',
      '/destacados/honda/06-honda-cierre.jpg',
    ],
    cifras: [
      { valor: '0', etiqueta: 'filas detenidas sin red' },
      { valor: '100%', etiqueta: 'operación offline activa' },
      { valor: '4 días', etiqueta: 'de jornada culminada' },
    ],
    problematica: 'Intermitencia y pérdida total de conexión a internet en varios puntos del recinto durante las jornadas del evento.',
    solucion: 'Se implementó un sistema de operación offline con cola local en el dispositivo y sincronización automática al recuperar señal, evitando cualquier freno en el ingreso.',
    estadoCobertura: 'Cubierto en Gestek v2',
    caso: {
      titulo: 'Festech Honda',
      necesidad: 'En distintos momentos del evento la conectividad del recinto cayó o se volvió inestable, poniendo en riesgo el control de acceso y el registro en puerta.',
      ayuda: [
        'Sistema de escaneo 100% funcional sin conexión a internet desde cualquier teléfono del staff.',
        'Cola local resiliente que guarda cada validación y sincroniza automáticamente al volver la señal sin duplicar entradas.',
        'Recopilación completa de las jornadas del evento y consolidación del modo offline como estándar de Gestek.',
      ],
      cifras: [
        { valor: '0', etiqueta: 'filas detenidas sin red' },
        { valor: '100%', etiqueta: 'operación offline activa' },
        { valor: '4 días', etiqueta: 'de jornada culminada' },
      ],
    },
    branding: { primary: '#E0B12B', accent: '#1E3A5F' },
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
  const s = String(slug || '').toLowerCase();
  const encontrado = CASOS_DESTACADOS_OFICIALES.find((c) => c.slug.toLowerCase() === s);
  if (!encontrado) return null;
  return {
    evento: {
      titulo: encontrado.titulo,
      lugar: encontrado.location_nombre,
      ciudad: encontrado.ciudad,
      fecha_inicio: encontrado.fecha_inicio,
      fecha_fin: encontrado.fecha_fin,
      cover_url: encontrado.cover_url,
      gallery: encontrado.gallery,
      branding: encontrado.branding,
      redes: [],
    },
    caso: encontrado.caso,
  };
}
