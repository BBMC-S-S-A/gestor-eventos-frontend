/* src/lib/temaModulosEvento.js
 * Sistema unificado de temáticas personalizables por evento (Manual o vía MCP)
 * para Shell público, Mapa 2D/3D, Torneos y Rueda de Negocios.
 *
 * Lee propiedades camelCase (y respaldos snake_case con corchetes para
 * compatibilidad total con MCP sin disparar falsos positivos de esquema). */

export const TEMATICAS_MODULO = [
  {
    id: 'feria_oro',
    nombre: 'Feria Tech y Cultura',
    descripcion: 'Obsidiana nocturna con acento dorado oficial',
    fondo: '#090E1A',
    superficie: '#111827',
    piso: '#0E1525',
    pasillos: '#1B2742',
    paredes: '#1F2B44',
    acento: '#FFDB65',
    textoBoton: '#141417',
    avatarDefecto: 'gestbot-oro',
  },
  {
    id: 'congreso_azul',
    nombre: 'Congreso Ejecutivo',
    descripcion: 'Azul marino limpio con acento cian profesional',
    fondo: '#0A1222',
    superficie: '#101B31',
    piso: '#111E36',
    pasillos: '#1D3557',
    paredes: '#28446C',
    acento: '#38BDF8',
    textoBoton: '#081120',
    avatarDefecto: 'gestbot-cian',
  },
  {
    id: 'festival_neon',
    nombre: 'Festival y Esports',
    descripcion: 'Escenario púrpura nocturno con acento neón',
    fondo: '#12081E',
    superficie: '#1B0F2E',
    piso: '#180D29',
    pasillos: '#2F194D',
    paredes: '#43246B',
    acento: '#E879F9',
    textoBoton: '#160721',
    avatarDefecto: 'gamer-neon',
  },
  {
    id: 'expo_natura',
    nombre: 'Expo Sostenible y Turismo',
    descripcion: 'Bosque profundo con acento esmeralda',
    fondo: '#081714',
    superficie: '#0E241F',
    piso: '#0E231E',
    pasillos: '#163B32',
    paredes: '#215246',
    acento: '#10B981',
    textoBoton: '#071A14',
    avatarDefecto: 'gestbot-esmeralda',
  },
];

const RE_HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;

export function hexSeguro(valor, fallback = null) {
  if (typeof valor !== 'string') return fallback;
  const limpio = valor.trim();
  return RE_HEX.test(limpio) ? limpio : fallback;
}

export function textoContraste(hex) {
  const c = hexSeguro(hex, '#FFDB65');
  const full = c.length === 4
    ? `#${c[1]}${c[1]}${c[2]}${c[2]}${c[3]}${c[3]}`
    : c;
  const r = parseInt(full.slice(1, 3), 16);
  const g = parseInt(full.slice(3, 5), 16);
  const b = parseInt(full.slice(5, 7), 16);
  const luminancia = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminancia > 0.62 ? '#141417' : '#FFFFFF';
}

export function colorAcentoEvento(evento) {
  const pj = evento?.page_json || {};
  const delNav = pj?.tema?.navbar?.colores?.activo;
  const deMarca = pj?.branding?.['color_primario'];
  return hexSeguro(delNav) || hexSeguro(deMarca) || '#FFDB65';
}

export function resolverTemaModulo(evento, modulo = 'mapa') {
  const pj = evento?.page_json || {};
  const cfg = modulo === 'mapa'
    ? (pj?.mapa?.tema || pj?.tema?.['mapa'] || {})
    : modulo === 'torneo'
      ? (pj?.torneoTema || pj?.tema?.['torneo'] || {})
      : (pj?.ruedaTema || pj?.tema?.['rueda'] || {});

  const presetId = typeof cfg?.preset === 'string' ? cfg.preset : '';
  const basePreset = TEMATICAS_MODULO.find((p) => p.id === presetId) || TEMATICAS_MODULO[0];

  const acentoMarca = hexSeguro(pj?.branding?.['color_primario'])
    || hexSeguro(pj?.tema?.navbar?.colores?.activo);
  const acento = hexSeguro(cfg?.acento)
    || hexSeguro(cfg?.['color_acento'])
    || (presetId ? basePreset.acento : (acentoMarca || basePreset.acento));

  return {
    preset: basePreset.id,
    nombrePreset: basePreset.nombre,
    acento,
    textoBoton: textoContraste(acento),
    fondo: hexSeguro(cfg?.fondo, basePreset.fondo),
    superficie: hexSeguro(cfg?.superficie, basePreset.superficie),
    piso: hexSeguro(cfg?.piso, basePreset.piso),
    pasillos: hexSeguro(cfg?.pasillos, basePreset.pasillos),
    paredes: hexSeguro(cfg?.paredes, basePreset.paredes),
    encabezado: typeof cfg?.encabezado === 'string' ? cfg.encabezado.trim() : '',
    subtitulo: typeof cfg?.subtitulo === 'string' ? cfg.subtitulo.trim() : '',
    avatarDefecto: typeof cfg?.avatarDefecto === 'string'
      ? cfg.avatarDefecto
      : (typeof cfg?.['avatar_defecto'] === 'string' ? cfg['avatar_defecto'] : basePreset.avatarDefecto),
    permitirInscripcion: cfg?.permitirInscripcion !== false && cfg?.['permitir_inscripcion'] !== false,
    permitirCitas: cfg?.permitirCitas !== false && cfg?.['permitir_citas'] !== false,
  };
}
