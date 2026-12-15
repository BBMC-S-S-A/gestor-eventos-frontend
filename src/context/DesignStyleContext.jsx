/* src/context/DesignStyleContext.jsx — Sistema visual de Gestek (Cristal A / Ranura B / Editorial C).
 *
 * Replica exactamente las variables y combinaciones de `Gestek-Recorrido.html` y `Cristal-A.json`:
 *   - Tipografía (`data-font`):     'system' (Sistema Apple/Segoe) | 'tech' (Bahnschrift) | 'edit' (Georgia)
 *   - Material (`data-material`):   'glass' (Cristal A) | 'slot' (Ranura B) | 'solid' (Sólido C)
 *   - Movimiento (`data-motion`):   'slide' (Deslizar 410ms) | 'depth' (Acercar) | 'fade' (Aparecer) | 'quiet' (Sin animación)
 * Persiste en localStorage y expone un modal global ("Estilo") accesible desde cualquier pantalla. */

import { createContext, useContext, useEffect, useState, useCallback } from 'react';

const STORAGE_KEY = 'gestek-design-style-v1';

export const DESIGN_DEFAULTS = Object.freeze({
  font: 'system',
  material: 'glass',
  motion: 'slide',
});

export const DESIGN_PRESETS = [
  {
    id: 'A',
    nombre: 'Cristal',
    tipografiaLabel: 'Sistema · seminegrita',
    descripcion: 'Titulares compactos y controles translúcidos sobre fotografía. Para descubrir eventos y mostrar el pase.',
    font: 'system',
    material: 'glass',
    motion: 'slide',
  },
  {
    id: 'B',
    nombre: 'Ranura',
    tipografiaLabel: 'Bahnschrift · media',
    descripcion: 'Cifras de trazo técnico y controles con relieve interior. Para comparar ventas, aforo y existencias.',
    font: 'tech',
    material: 'slot',
    motion: 'depth',
  },
  {
    id: 'C',
    nombre: 'Editorial',
    tipografiaLabel: 'Georgia · cursiva',
    descripcion: 'Títulos con serifas, cuerpo de sistema y botones sólidos. Para portadas y programas culturales.',
    font: 'edit',
    material: 'solid',
    motion: 'fade',
  },
];

export const DESIGN_OPTIONS = {
  font: [
    { value: 'system', label: 'Sistema' },
    { value: 'tech', label: 'Bahnschrift' },
    { value: 'edit', label: 'Georgia' },
  ],
  material: [
    { value: 'glass', label: 'Cristal' },
    { value: 'slot', label: 'Ranura' },
    { value: 'solid', label: 'Sólido' },
  ],
  motion: [
    { value: 'slide', label: 'Deslizar' },
    { value: 'depth', label: 'Acercar' },
    { value: 'fade', label: 'Aparecer' },
    { value: 'quiet', label: 'Sin animación' },
  ],
};

const DesignStyleContext = createContext(null);

function leerGuardado() {
  if (typeof window === 'undefined') return { ...DESIGN_DEFAULTS };
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return {
      font: DESIGN_OPTIONS.font.some((o) => o.value === raw.font) ? raw.font : DESIGN_DEFAULTS.font,
      material: DESIGN_OPTIONS.material.some((o) => o.value === raw.material) ? raw.material : DESIGN_DEFAULTS.material,
      motion: DESIGN_OPTIONS.motion.some((o) => o.value === raw.motion) ? raw.motion : DESIGN_DEFAULTS.motion,
    };
  } catch {
    return { ...DESIGN_DEFAULTS };
  }
}

export function DesignStyleProvider({ children }) {
  const [design, setDesign] = useState(leerGuardado);
  const [modalAbierto, setModalAbierto] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.font = design.font;
    root.dataset.material = design.material;
    root.dataset.motion = design.motion;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(design));
    } catch { /* modo privado */ }
  }, [design]);

  const setOption = useCallback((key, value) => {
    setDesign((prev) => ({ ...prev, [key]: value }));
  }, []);

  const applyPreset = useCallback((presetId) => {
    const p = DESIGN_PRESETS.find((x) => x.id === presetId);
    if (!p) return;
    setDesign({ font: p.font, material: p.material, motion: p.motion });
  }, []);

  const openStyleModal = useCallback(() => setModalAbierto(true), []);
  const closeStyleModal = useCallback(() => setModalAbierto(false), []);

  const resumenTexto = [
    DESIGN_OPTIONS.font.find((o) => o.value === design.font)?.label,
    DESIGN_OPTIONS.material.find((o) => o.value === design.material)?.label,
    DESIGN_OPTIONS.motion.find((o) => o.value === design.motion)?.label,
  ].filter(Boolean).join(' · ');

  return (
    <DesignStyleContext.Provider
      value={{
        design,
        setOption,
        applyPreset,
        modalAbierto,
        openStyleModal,
        closeStyleModal,
        resumenTexto,
      }}
    >
      {children}
    </DesignStyleContext.Provider>
  );
}

export function useDesignStyle() {
  const ctx = useContext(DesignStyleContext);
  if (!ctx) {
    return {
      design: DESIGN_DEFAULTS,
      setOption: () => {},
      applyPreset: () => {},
      modalAbierto: false,
      openStyleModal: () => {},
      closeStyleModal: () => {},
      resumenTexto: 'Sistema · Cristal · Deslizar',
    };
  }
  return ctx;
}
