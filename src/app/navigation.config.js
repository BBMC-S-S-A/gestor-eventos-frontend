/* src/app/navigation.config.js — Manifiesto único de navegación de Gestek.
 *
 * Una sola fuente de verdad para:
 *   - Navegación global (`Mi espacio`) en escritorio y barra inferior móvil (4 + Más)
 *   - Los 6 shells de perspectiva dentro de un evento (`admin`, `puerta`, `cocina`,
 *     `jurado`, `stand`, `visitante`) con sus rutas directas compartibles `/e/:slug/...`
 *   - Filtrado de módulos del panel según la modalidad y configuración activa del evento
 *   - Memoria de la última perspectiva válida por evento (CU04) */

export const GLOBAL_NAV_ITEMS = [
  { id: 'inicio',     label: 'Inicio',      shortLabel: 'Inicio',    to: '/inicio',       icon: 'home' },
  { id: 'eventos',    label: 'Mis eventos', shortLabel: 'Eventos',   to: '/eventos',      icon: 'calendar' },
  { id: 'explorar',   label: 'Explorar',    shortLabel: 'Explorar',  to: '/app/explorar', icon: 'compass' },
  { id: 'mi-espacio', label: 'Mi espacio',  shortLabel: 'Espacio',   to: '/mi-espacio',   icon: 'user' },
  { id: 'boletas',    label: 'Mis boletas', shortLabel: 'Boletas',   to: '/mis-boletas',  icon: 'ticket' },
  { id: 'gestbot',    label: 'GestBot',     shortLabel: 'GestBot',   to: '/gestbot',      icon: 'spark' },
  { id: 'chat',       label: 'Mensajes',    shortLabel: 'Chat',      to: '/chat',         icon: 'chat' },
  { id: 'ajustes',    label: 'Ajustes',     shortLabel: 'Ajustes',   to: '/ajustes',      icon: 'settings' },
];

/* Máximo 4 accesos principales + botón "Más" en móvil */
export const GLOBAL_MOBILE_BAR = ['inicio', 'eventos', 'explorar', 'boletas'];

export const PERSPECTIVAS_EVENTO = {
  admin: {
    id: 'admin',
    label: 'Producción y Organizador',
    shortLabel: 'Admin',
    descripcion: 'Panel completo filtrado por los módulos activos del evento',
    rutaDirecta: (slug) => `/e/${slug}/admin`,
    rutaWorkspace: (id) => `/eventos/${id}`,
    permisosRequeridos: null,
    mobileBar: [
      { id: 'resumen',    label: 'Resumen',  seccion: 'resumen',   tab: 'general',   icon: 'home' },
      { id: 'comercial',  label: 'Entradas', seccion: 'comercial', tab: 'tickets',   icon: 'ticket' },
      { id: 'asistentes', label: 'Puerta',   seccion: 'asistentes',tab: 'checkin',   icon: 'qr' },
      { id: 'equipo',     label: 'Equipo',   seccion: 'equipo',    tab: 'equipo',    icon: 'users' },
    ],
  },
  puerta: {
    id: 'puerta',
    label: 'Puerta y Aforo',
    shortLabel: 'Puerta',
    descripcion: 'Escáner QR ultra-rápido, aforo en vivo, acreditación y cola offline',
    rutaDirecta: (slug) => `/e/${slug}/puerta`,
    rutaWorkspace: (id) => `/eventos/${id}?s=asistentes&t=checkin&p=puerta`,
    permisosRequeridos: ['checkin', 'gestionar_accesos', 'gestionar_zonas'],
    mobileBar: [
      { id: 'escaner',      label: 'Escanear',    vista: 'escaner',      icon: 'qr' },
      { id: 'aforo',        label: 'Aforo',       vista: 'aforo',        icon: 'gauge' },
      { id: 'acreditacion', label: 'Manillas',    vista: 'acreditacion', icon: 'badge' },
      { id: 'offline',      label: 'Cola',        vista: 'offline',      icon: 'wifi' },
    ],
  },
  cocina: {
    id: 'cocina',
    label: 'Gastronomía y POS',
    shortLabel: 'Cocina',
    descripcion: 'Tablero de cocina en vivo, validar QR de entrega, menú, stock y caja',
    rutaDirecta: (slug) => `/e/${slug}/cocina`,
    rutaWorkspace: (id) => `/eventos/${id}?p=cocina`,
    permisosRequeridos: ['gestionar_gastronomia', 'operar_pos'],
    mobileBar: [
      { id: 'tablero',  label: 'Cocina',   vista: 'tablero',  icon: 'flame' },
      { id: 'entregar', label: 'Entregar', vista: 'entregar', icon: 'qr' },
      { id: 'menu',     label: 'Mi menú',  vista: 'menu',     icon: 'list' },
      { id: 'caja',     label: 'Caja',     vista: 'caja',     icon: 'cash' },
    ],
  },
  jurado: {
    id: 'jurado',
    label: 'Torneos y Jurado',
    shortLabel: 'Jurado',
    descripcion: 'Llaves, marcador en vivo, actas arbitrales y pantalla Arena',
    rutaDirecta: (slug) => `/e/${slug}/jurado`,
    rutaWorkspace: (id) => `/eventos/${id}?s=actividades&t=torneos&p=jurado`,
    permisosRequeridos: ['gestionar_torneo'],
    mobileBar: [
      { id: 'llaves',   label: 'Llaves',   vista: 'llaves',   icon: 'trophy' },
      { id: 'marcador', label: 'Marcador', vista: 'marcador', icon: 'zap' },
      { id: 'actas',    label: 'Actas',    vista: 'actas',    icon: 'file' },
      { id: 'arena',    label: 'Arena',    vista: 'arena',    icon: 'tv' },
    ],
  },
  stand: {
    id: 'stand',
    label: 'Expositor y Stand',
    shortLabel: 'Stand',
    descripcion: 'Ficha del stand, escarapela, agenda de citas B2B y contactos escaneados',
    rutaDirecta: (slug) => `/e/${slug}/stand`,
    rutaWorkspace: (id) => `/eventos/${id}?s=zonas&t=stands&p=stand`,
    permisosRequeridos: ['gestionar_expositores'],
    mobileBar: [
      { id: 'ficha',       label: 'Mi stand',   vista: 'ficha',       icon: 'store' },
      { id: 'citas',       label: 'Citas B2B',  vista: 'citas',       icon: 'calendar' },
      { id: 'escarapela',  label: 'Escarapela', vista: 'escarapela',  icon: 'badge' },
      { id: 'leads',       label: 'Contactos',  vista: 'leads',       icon: 'users' },
    ],
  },
  visitante: {
    id: 'visitante',
    label: 'Visitante y Experiencia',
    shortLabel: 'Visita',
    descripcion: 'Mi pase y Cadena QR, mapa 2D y 3D, agenda personal, plazoleta y Arena',
    rutaDirecta: (slug) => `/explorar/${slug}`,
    rutaWorkspace: (_id, slug) => (slug ? `/explorar/${slug}` : '/app/explorar'),
    permisosRequeridos: null,
    mobileBar: [
      { id: 'portada', label: 'Inicio',  vista: 'portada', icon: 'home' },
      { id: 'mapa',    label: 'Mapa',    vista: 'mapa',    icon: 'map' },
      { id: 'pase',    label: 'Mi pase', vista: 'pase',    icon: 'qr' },
      { id: 'agenda',  label: 'Agenda',  vista: 'agenda',  icon: 'calendar' },
    ],
  },
};

export const LISTA_PERSPECTIVAS = Object.values(PERSPECTIVAS_EVENTO);

/* Determina qué perspectivas puede abrir el usuario actual en este evento. */
export function perspectivasDisponibles({ soyOwner = false, permisos = [] } = {}) {
  const set = new Set(Array.isArray(permisos) ? permisos : []);
  const esCoDueno = soyOwner || set.has('*');
  return LISTA_PERSPECTIVAS.filter((p) => {
    if (p.id === 'visitante') return true;
    if (esCoDueno) return true;
    if (!p.permisosRequeridos) return set.size > 0;
    return p.permisosRequeridos.some((perm) => set.has(perm));
  });
}

/* Filtra secciones/pestañas opcionales del panel del organizador según los
 * módulos activos del evento (evita mostrar Torneos en un concierto o Rueda B2B
 * si está apagada, manteniendo siempre acceso desde "Todos los módulos"). */
export function filtrarTabsPorModalidad(tabs = [], evento = null, mostrarTodos = false) {
  if (!evento || mostrarTodos) return tabs;
  const modulos = evento.page_json?.modulos || evento.config?.modulos || null;
  if (!modulos) return tabs;
  return tabs.filter((t) => {
    if (t.id === 'torneo' && modulos.torneos === false) return false;
    if (t.id === 'networking' && modulos.rueda === false) return false;
    if (t.id === 'stands' && modulos.feria === false) return false;
    if (t.id === 'gastronomia' && modulos.gastronomia === false) return false;
    return true;
  });
}

const PREFIJO_PERSPECTIVA = 'gestek:perspectiva:';

export function guardarUltimaPerspectiva(eventoId, perspectivaId) {
  if (!eventoId || !PERSPECTIVAS_EVENTO[perspectivaId]) return;
  try {
    localStorage.setItem(`${PREFIJO_PERSPECTIVA}${eventoId}`, perspectivaId);
  } catch { /* modo privado */ }
}

export function leerUltimaPerspectiva(eventoId) {
  if (!eventoId) return 'admin';
  try {
    const v = localStorage.getItem(`${PREFIJO_PERSPECTIVA}${eventoId}`);
    return v && PERSPECTIVAS_EVENTO[v] ? v : 'admin';
  } catch {
    return 'admin';
  }
}
