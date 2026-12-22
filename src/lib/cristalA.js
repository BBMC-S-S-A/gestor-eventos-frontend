/* src/lib/cristalA.js — Tokens oficiales de Cristal A (dic 2026) y utilidades de audio/movimiento. */

export const CRISTAL_A = Object.freeze({
  version: 'Cristal A · diciembre 2026',
  color: {
    background: '#F6F6F7',
    surface: '#FFFFFF',
    ink: '#141417',
    secondary: '#626269',
    brand: '#FFDB65',
    success: '#14644E',
    error: '#9D3432',
  },
  spacingPx: [4, 8, 12, 16, 24, 32, 48],
  radiusPx: {
    field: [14, 16],
    surface: [22, 30],
  },
  control: {
    minTouchTargetPx: 44,
    newEventSizePx: 48,
    sidebarWidthPx: [70, 223],
    mobileNavigationMaxWidthPx: 900,
  },
  motion: {
    routeMs: 410,
    routeBezier: 'cubic-bezier(0.16, 0.86, 0.22, 1)',
    rolePickerMs: 240,
    pressMs: 235,
    pressScale: 0.965,
    expandCtaMs: 380,
    expandLabelMs: 150,
    rowMs: 200,
    forgeMs: 3280,
    hammerMs: 1509,
    tensionMs: [2240, 2808],
    qrCameraMs: 2880,
    reducedMotionMs: 0,
    sfxOptional: true,
  },
  qr: {
    quietZoneModules: 4,
    directViewOnReducedMotion: true,
  },
});

const CLAVE_SONIDO = 'gestek:cristal:silencio';

export function prefiereMovimientoReducido() {
  if (typeof window === 'undefined' || !window.matchMedia) return false;
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function estaSilenciado() {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(CLAVE_SONIDO) === '1';
  } catch {
    return false;
  }
}

export function fijarSilencio(silenciar) {
  try {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(CLAVE_SONIDO, silenciar ? '1' : '0');
    }
  } catch { /* modo privado */ }
}

/* Reproduce la secuencia sonora oficial de la Forja (Manual pág. 21-23):
 *   - 1.509 ms: Golpe-de-forja.wav (contacto inicial)
 *   - 2.240 ms: Doble-clin.wav (dos tensiones integradas en el WAV)
 * Devuelve función de limpieza para cancelar timers si el componente se desmonta. */
export function reproducirSecuenciaForja({ silenciado = estaSilenciado() } = {}) {
  if (silenciado || typeof window === 'undefined' || typeof Audio === 'undefined') {
    return () => {};
  }
  const timers = [];
  const audios = [];

  const programar = (src, delayMs, volumen = 0.75) => {
    const id = window.setTimeout(() => {
      try {
        const a = new Audio(src);
        a.volume = volumen;
        audios.push(a);
        a.play().catch(() => { /* autoplay bloqueado por el navegador */ });
      } catch { /* sin soporte de audio */ }
    }, delayMs);
    timers.push(id);
  };

  programar('/sonido/Golpe-de-forja.wav', CRISTAL_A.motion.hammerMs, 0.8);
  programar('/sonido/Doble-clin.wav', CRISTAL_A.motion.tensionMs[0], 0.7);

  return () => {
    timers.forEach((t) => window.clearTimeout(t));
    audios.forEach((a) => { try { a.pause(); } catch {} });
  };
}
