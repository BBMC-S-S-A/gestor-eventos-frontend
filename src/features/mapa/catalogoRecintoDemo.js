/* src/features/mapa/catalogoRecintoDemo.js
 * Catálogo unificado y detallado del recinto (sincronizado 1 a 1 entre el plano 2D
 * de navegación instantánea y el recinto 3D caminable con avatar y Paradas).
 *
 * Sistema de coordenadas:
 *   - 2D: x en [0..100] (oeste a este), y en [0..100] (norte a sur)
 *   - 3D: wx = (x - 50) * 0.44  (rango -22 a +22)
 *         wz = (y - 50) * 0.28  (rango -14 a +14)
 */

import { esEventoDemo } from '../../lib/esEventoDemo.js';

export const ESCALA_X_3D = 0.44;
export const ESCALA_Z_3D = 0.28;

export function aMundo3D(x = 50, y = 50) {
  return {
    wx: (Number(x) - 50) * ESCALA_X_3D,
    wz: (Number(y) - 50) * ESCALA_Z_3D,
  };
}

export function aPlano2D(wx = 0, wz = 0) {
  return {
    x: Math.max(4, Math.min(96, 50 + Number(wx) / ESCALA_X_3D)),
    y: Math.max(4, Math.min(96, 50 + Number(wz) / ESCALA_Z_3D)),
  };
}

export const CATEGORIAS_MAPA = [
  { id: 'todos', label: 'Todos' },
  { id: 'expositor', label: 'Stands' },
  { id: 'comida', label: 'Comida' },
  { id: 'torneo', label: 'Torneos y Escenario' },
  { id: 'networking', label: 'Networking' },
  { id: 'acceso', label: 'Puertas y Servicios' },
];

export const COLOR_CATEGORIA = {
  expositor: '#38BDF8',
  comida: '#10B981',
  torneo: '#FFDB65',
  networking: '#A78BFA',
  acceso: '#F97316',
  servicio: '#94A3B8',
  zona: '#10B981',
  sesion: '#A78BFA',
  punto: '#F59E0B',
};

export const ETIQUETA_CATEGORIA = {
  expositor: 'Stand',
  comida: 'Gastronomía',
  torneo: 'Torneo',
  networking: 'Networking',
  acceso: 'Puerta',
  servicio: 'Servicio',
  zona: 'Zona',
  sesion: 'Actividad',
  punto: 'Punto',
};

/* Recinto SOFA 2026 (Corferias Bogotá) con 14 lugares reales alineados 1 a 1 en 2D y 3D */
export const LUGARES_RECINTO_DEMO = [
  {
    id: 'puerta-norte',
    codigo: 'P-01',
    nombre: 'Puerta Norte Corferias · Ingreso QR',
    tipo: 'acceso',
    zona: 'Corredor Central',
    x: 24,
    y: 86,
    esParada: false,
    puntosParada: 0,
    concurrencia: 92,
    estado: 'Abierto',
    horario: '09:00 a 20:00',
    destacado: 'Ingreso general QR, Pase Cosplayer y acreditación prensa',
    descripcion: 'Acceso principal del Gran Salón Óscar Pérez Gutiérrez con 8 carriles QR y entrega de escarapelas SOFA 2026.',
  },
  {
    id: 'puerta-sur',
    codigo: 'P-02',
    nombre: 'Puerta Este · Reingreso y Salida',
    tipo: 'acceso',
    zona: 'Corredor Central',
    x: 78,
    y: 86,
    esParada: false,
    puntosParada: 0,
    concurrencia: 44,
    estado: 'Abierto',
    horario: '09:30 a 20:30',
    destacado: 'Reingreso ágil con tu mismo código QR o manilla del día',
    descripcion: 'Salida hacia zonas exteriores de Corferias y reingreso directo junto a la Plazoleta Gastronómica SOFA.',
  },
  {
    id: 'punto-info',
    codigo: 'INF',
    nombre: 'Punto de Información y Primeros Auxilios',
    tipo: 'acceso',
    zona: 'Corredor Central',
    x: 50,
    y: 86,
    esParada: false,
    puntosParada: 0,
    concurrencia: 22,
    estado: 'Atención continua',
    horario: 'Todo el evento',
    destacado: 'Mapa, objetos perdidos, hidratación y soporte de boletas',
    descripcion: 'Mesa central de orientación SOFA 2026, estación de carga móvil y asistencia médica inmediata.',
  },
  {
    id: 'arena-principal',
    codigo: 'ESC-1',
    nombre: 'Escenario Principal SOFA · Gran Salón',
    tipo: 'torneo',
    zona: 'Arena Principal',
    x: 50,
    y: 23,
    esParada: true,
    puntosParada: 80,
    concurrencia: 540,
    estado: 'En vivo ahora',
    horario: '10:00 a 19:30',
    destacado: 'Pasarela Nacional Cosplay y Final Copa SOFA Esports',
    descripcion: 'Escenario principal con pantalla gigante LED, gradas para 1.500 asistentes, invitados internacionales y premiación.',
  },
  {
    id: 'zona-brackets',
    codigo: 'TR-2',
    nombre: 'Arena Torneos · Fighting y Smash',
    tipo: 'torneo',
    zona: 'Arena Principal',
    x: 50,
    y: 42,
    esParada: true,
    puntosParada: 60,
    concurrencia: 145,
    estado: 'Llaves en curso',
    horario: '10:30 a 18:30',
    destacado: 'Torneos abiertos de Smash Bros, Street Fighter y Tekken',
    descripcion: '16 estaciones competitivas con marcador en vivo y actas gestionadas desde el panel de jurados Gestek.',
  },
  {
    id: 'stand-studio-pixel',
    codigo: 'A-12',
    nombre: 'Artist Alley · Ilustradores Indie',
    tipo: 'expositor',
    zona: 'Pabellón Cultura Geek',
    x: 14,
    y: 24,
    esParada: true,
    puntosParada: 50,
    concurrencia: 78,
    estado: 'Firmas y prints',
    horario: '09:30 a 19:00',
    destacado: 'Prints exclusivos SOFA 2026 y dibujo en vivo con artistas',
    descripcion: 'Corredor de ilustradores colombianos, fanzines, stickers originales y comisiones al instante.',
  },
  {
    id: 'stand-robotica-tolima',
    codigo: 'B-04',
    nombre: 'Pabellón Manga y Cómics',
    tipo: 'expositor',
    zona: 'Pabellón Cultura Geek',
    x: 26,
    y: 24,
    esParada: true,
    puntosParada: 50,
    concurrencia: 84,
    estado: 'Lanzamientos hoy',
    horario: '09:30 a 19:30',
    destacado: 'Ediciones coleccionistas, editoriales locales y trivia manga',
    descripcion: 'Librerías especializadas, lanzamientos de novela gráfica y zona de lectura abierta.',
  },
  {
    id: 'stand-vr-arena',
    codigo: 'B-08',
    nombre: 'Zona Juegos de Mesa y Rol',
    tipo: 'expositor',
    zona: 'Pabellón Cultura Geek',
    x: 14,
    y: 38,
    esParada: true,
    puntosParada: 60,
    concurrencia: 68,
    estado: 'Mesas abiertas',
    horario: '10:00 a 19:00',
    destacado: 'Partidas guiadas de D&D, Catan y torneos de TCG',
    descripcion: 'Ludoteca con más de 40 mesas activas y narradores listos para recibir jugadores nuevos.',
  },
  {
    id: 'stand-cosplay-forge',
    codigo: 'C-03',
    nombre: 'Cosplay Forge · Taller y Fotos',
    tipo: 'expositor',
    zona: 'Pabellón Cultura Geek',
    x: 26,
    y: 38,
    esParada: true,
    puntosParada: 50,
    concurrencia: 61,
    estado: 'Set de fotos abierto',
    horario: '10:00 a 19:00',
    destacado: 'Hospital de cosplay, armaduras 3D y estudio fotográfico',
    descripcion: 'Comunidad de cosmakers con taller de reparación exprés de props y sesiones fotográficas gratuitas.',
  },
  {
    id: 'stand-hardware-lab',
    codigo: 'D-01',
    nombre: 'Museo del Videojuego Retro',
    tipo: 'expositor',
    zona: 'Pabellón Cultura Geek',
    x: 20,
    y: 52,
    esParada: true,
    puntosParada: 50,
    concurrencia: 55,
    estado: 'Juego libre',
    horario: '09:30 a 19:00',
    destacado: 'Consolas clásicas jugables desde Atari y SNES hasta PS2',
    descripcion: 'Exhibición interactiva de historia gamer con retos de puntaje alto y sello coleccionable QR.',
  },
  {
    id: 'comida-ramen',
    codigo: 'G-01',
    nombre: 'Ramen Distrito · Plazoleta SOFA',
    tipo: 'comida',
    zona: 'Plazoleta Gastronómica POS',
    x: 80,
    y: 24,
    esParada: true,
    puntosParada: 40,
    concurrencia: 76,
    estado: 'Abierto · Sin fila QR',
    horario: '11:00 a 19:30',
    destacado: 'Ramen Tonkotsu, Gyozas de cerdo y Té Matcha frío',
    descripcion: 'Pide desde tu celular en la Plazoleta POS y recibe aviso cuando cocina tenga tu orden lista para retirar.',
  },
  {
    id: 'comida-cafe',
    codigo: 'G-02',
    nombre: 'Café Geek y Repostería Temática',
    tipo: 'comida',
    zona: 'Plazoleta Gastronómica POS',
    x: 80,
    y: 38,
    esParada: true,
    puntosParada: 40,
    concurrencia: 52,
    estado: 'Abierto · Pedido rápido',
    horario: '09:00 a 19:30',
    destacado: 'Cold Brew de origen, Bubble Tea y waffles inspirados en anime',
    descripcion: 'Barra rápida con retiro prioritario mostrando tu código QR de pedido.',
  },
  {
    id: 'comida-burgers',
    codigo: 'G-03',
    nombre: 'Smash Guild · Burgers y Bebidas',
    tipo: 'comida',
    zona: 'Plazoleta Gastronómica POS',
    x: 80,
    y: 52,
    esParada: false,
    puntosParada: 0,
    concurrencia: 63,
    estado: 'Abierto · 8 min espera',
    horario: '11:30 a 19:30',
    destacado: 'Combos Smash Doble, opciones veggie y limonada de cereza',
    descripcion: 'Cocina rápida integrada al sistema POS con mesas compartidas frente a la plazoleta.',
  },
  {
    id: 'lounge-networking',
    codigo: 'B2B',
    nombre: 'Rueda de Negocios · Industrias Creativas',
    tipo: 'networking',
    zona: 'Lounge Central',
    x: 50,
    y: 66,
    esParada: true,
    puntosParada: 70,
    concurrencia: 54,
    estado: 'Citas activas',
    horario: '10:00 a 18:00',
    destacado: 'Escanea tarjetas QR y conecta con estudios, marcas y creadores',
    descripcion: 'Espacio para reuniones de 15 minutos, intercambio de perfil QR marca blanca y alianzas de entretenimiento.',
  },
];

/* Presets de avatar 3D (GestBot por defecto + estilos personalizables) */
export const AVATAR_ESTILOS = [
  {
    id: 'gestbot-oro',
    nombre: 'GestBot Dorado',
    subtitulo: 'Oficial Gestek',
    tipo: 'robot',
    cuerpo: '#FFDB65',
    acento: '#18181B',
    visor: '#38BDF8',
    aura: '#FFDB65',
  },
  {
    id: 'gestbot-cian',
    nombre: 'GestBot Cian',
    subtitulo: 'Edición Tech',
    tipo: 'robot',
    cuerpo: '#38BDF8',
    acento: '#0F172A',
    visor: '#FFDB65',
    aura: '#38BDF8',
  },
  {
    id: 'gestbot-esmeralda',
    nombre: 'GestBot Esmeralda',
    subtitulo: 'Edición Arena',
    tipo: 'robot',
    cuerpo: '#10B981',
    acento: '#064E3B',
    visor: '#FDE047',
    aura: '#10B981',
  },
  {
    id: 'explorador',
    nombre: 'Explorador Urbano',
    subtitulo: 'Visitante Pro',
    tipo: 'personaje',
    cuerpo: '#F97316',
    acento: '#1E293B',
    visor: '#FDE68A',
    aura: '#F97316',
  },
  {
    id: 'gamer-neon',
    nombre: 'Gamer Neon',
    subtitulo: 'Competidor',
    tipo: 'personaje',
    cuerpo: '#A78BFA',
    acento: '#1E1B4B',
    visor: '#22D3EE',
    aura: '#A78BFA',
  },
];

export const AVATAR_ACCESORIOS = [
  { id: 'ninguno', label: 'Clásico' },
  { id: 'corona', label: 'Corona Torneo' },
  { id: 'visor', label: 'Visor Pro' },
  { id: 'chef', label: 'Gorro Chef' },
];

const STORAGE_AVATAR = 'gestek-avatar-perfil-v1';

export function cargarPerfilAvatar() {
  try {
    const raw = localStorage.getItem(STORAGE_AVATAR);
    if (!raw) return { estiloId: 'gestbot-oro', accesorioId: 'ninguno', apodo: 'Mi GestBot' };
    const parsed = JSON.parse(raw);
    return {
      estiloId: AVATAR_ESTILOS.some((e) => e.id === parsed.estiloId) ? parsed.estiloId : 'gestbot-oro',
      accesorioId: AVATAR_ACCESORIOS.some((a) => a.id === parsed.accesorioId) ? parsed.accesorioId : 'ninguno',
      apodo: String(parsed.apodo || 'Mi GestBot').slice(0, 20),
    };
  } catch {
    return { estiloId: 'gestbot-oro', accesorioId: 'ninguno', apodo: 'Mi GestBot' };
  }
}

export function guardarPerfilAvatar(perfil) {
  try {
    localStorage.setItem(STORAGE_AVATAR, JSON.stringify(perfil));
  } catch { /* modo privado sin almacenamiento */ }
}

export function cargarParadasVisitadas(claveEvento = 'demo') {
  try {
    const raw = localStorage.getItem(`gestek-paradas-visitadas-v1:${claveEvento}`);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function guardarParadasVisitadas(claveEvento = 'demo', lista = []) {
  try {
    localStorage.setItem(`gestek-paradas-visitadas-v1:${claveEvento}`, JSON.stringify(lista));
  } catch { /* modo privado sin almacenamiento */ }
}

/* Visitantes amigables presentes en zonas clave de SOFA 2026 para probar conexiones QR */
export const AVATARES_AMBIENTE_SOFA = [
  {
    id: 'conn-valentina',
    codigoQr: 'SOFA-VAL01',
    nombre: 'Valentina Ríos',
    rol: 'Cosmaker · Cosplay Forge',
    zona: 'Pabellón Cultura Geek',
    estiloId: 'explorador',
    accesorioId: 'corona',
    x: 31,
    y: 44,
    bio: 'Armaduras impresas en 3D y props para pasarela nacional SOFA.',
  },
  {
    id: 'conn-mateo',
    codigoQr: 'SOFA-MAT02',
    nombre: 'Mateo Herrera',
    rol: 'Desarrollador Indie · Artist Alley',
    zona: 'Pabellón Cultura Geek',
    estiloId: 'gestbot-cian',
    accesorioId: 'visor',
    x: 19,
    y: 31,
    bio: 'Creador de videojuegos pixel art y demos jugables en Corferias.',
  },
  {
    id: 'conn-camila',
    codigoQr: 'SOFA-CAM03',
    nombre: 'Camila Duarte',
    rol: 'Caster Oficial · Arena Esports',
    zona: 'Arena Principal',
    estiloId: 'gamer-neon',
    accesorioId: 'ninguno',
    x: 42,
    y: 34,
    bio: 'Narradora de finales Fighting Games y Copa SOFA Esports.',
  },
];

export function cargarConexionesEvento(claveEvento = 'demo') {
  try {
    const raw = localStorage.getItem(`gestek-conexiones-qr-v1:${claveEvento}`);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function guardarConexionesEvento(claveEvento = 'demo', lista = []) {
  try {
    localStorage.setItem(`gestek-conexiones-qr-v1:${claveEvento}`, JSON.stringify(lista));
  } catch { /* modo privado sin almacenamiento */ }
}

/* Fusiona marcadores personalizados del evento con el catálogo detallado del recinto */
export function combinarLugaresRecinto(marcadores = [], slug = '') {
  const esDemo = esEventoDemo(slug);
  if (!Array.isArray(marcadores) || marcadores.length === 0) {
    return esDemo
      ? LUGARES_RECINTO_DEMO.map((l) => ({ ...l, key: l.id, color: COLOR_CATEGORIA[l.tipo] || '#FFDB65' }))
      : [];
  }

  /* Si es el evento demo con los pocos marcadores básicos (<= 6), lo enriquecemos con el recinto completo */
  const esDemoBasico = esDemo && marcadores.length <= 6 && marcadores.some((m) => (
    String(m.nombre || '').toLowerCase().includes('studio pixel')
    || String(m.nombre || '').toLowerCase().includes('puerta norte')
    || String(m.nombre || '').toLowerCase().includes('ramen distrito')
  ));

  if (esDemoBasico) {
    return LUGARES_RECINTO_DEMO.map((l) => ({ ...l, key: l.id, color: COLOR_CATEGORIA[l.tipo] || '#FFDB65' }));
  }

  return marcadores.map((m, idx) => {
    const tipoRaw = m.tipo || 'punto';
    const nombreLower = String(m.nombre || m.label || '').toLowerCase();
    const tipo = nombreLower.includes('ramen') || nombreLower.includes('café') || nombreLower.includes('comida') || nombreLower.includes('plazoleta')
      ? 'comida'
      : nombreLower.includes('torneo') || nombreLower.includes('arena') || nombreLower.includes('escenario')
        ? 'torneo'
        : nombreLower.includes('rueda') || nombreLower.includes('networking')
          ? 'networking'
          : tipoRaw;

    return {
      key: m._k || m.id || `m-${idx}`,
      id: m.id || m._k || `m-${idx}`,
      codigo: m.codigo || String(idx + 1),
      nombre: m.nombre || m.label || m.codigo || `Punto ${idx + 1}`,
      tipo,
      zona: m.zona || 'Recinto principal',
      x: Number(m.x ?? 50),
      y: Number(m.y ?? 50),
      color: m.color || COLOR_CATEGORIA[tipo] || '#FFDB65',
      esParada: tipo === 'expositor' || tipo === 'torneo' || tipo === 'comida' || tipo === 'networking',
      puntosParada: tipo === 'torneo' ? 80 : tipo === 'expositor' ? 50 : 40,
      concurrencia: Number(m.concurrencia || 24 + ((idx * 17) % 65)),
      estado: m.estado || 'Disponible ahora',
      horario: m.horario || 'Durante el evento',
      destacado: m.destacado || 'Toca para caminar hasta aquí o ver detalles del punto',
      descripcion: m.descripcion || 'Punto interactivo configurado dentro del plano oficial del evento.',
    };
  });
}
