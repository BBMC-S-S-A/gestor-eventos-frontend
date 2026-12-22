/* src/hooks/useBentoInicio.js
 * Estado y presets del Dashboard Bento unificado "todo en uno" del organizador.
 * Todos los bloques usan estrictamente ancho mitad (6 cols) o completo (12 cols)
 * sobre una grilla grid-flow-dense para evitar huecos vacíos en cualquier tamaño. */

import { useCallback, useEffect, useMemo, useState } from 'react';

export const BENTO_BLOQUES_DEF = [
  { id: 'hero',       label: 'Portada y métricas clave',         span: 12, visible: true },
  { id: 'flujo',      label: 'Registros e ingresos por día',     span: 12, visible: true },
  { id: 'ocupacion',  label: 'Ocupación de boletería',           span: 6,  visible: true },
  { id: 'actividad',  label: 'Centro de actividad y avisos',     span: 6,  visible: true },
  { id: 'calendario', label: 'Agenda semanal',                   span: 6,  visible: true },
  { id: 'eventos',    label: 'Mis eventos y comparativa',        span: 6,  visible: true },
  { id: 'motores3d',  label: 'Cadena 3D, Mi cadena y Recinto',   span: 12, visible: true },
];

export const BENTO_PRESETS = [
  {
    id: 'todo',
    label: 'Todo en uno',
    descripcion: 'Vista completa equilibrada sin espacios vacíos.',
    bloques: [
      { id: 'hero',       span: 12, visible: true },
      { id: 'flujo',      span: 12, visible: true },
      { id: 'ocupacion',  span: 6,  visible: true },
      { id: 'actividad',  span: 6,  visible: true },
      { id: 'calendario', span: 6,  visible: true },
      { id: 'eventos',    span: 6,  visible: true },
      { id: 'motores3d',  span: 12, visible: true },
    ],
  },
  {
    id: 'operacion',
    label: 'Operación en vivo',
    descripcion: 'Enfocado en la jornada, avisos y agenda del día.',
    bloques: [
      { id: 'hero',       span: 12, visible: true },
      { id: 'flujo',      span: 12, visible: true },
      { id: 'actividad',  span: 6,  visible: true },
      { id: 'calendario', span: 6,  visible: true },
      { id: 'motores3d',  span: 12, visible: true },
      { id: 'ocupacion',  span: 6,  visible: false },
      { id: 'eventos',    span: 6,  visible: false },
    ],
  },
  {
    id: 'ventas',
    label: 'Enfoque ventas',
    descripcion: 'Prioriza boletería, recaudo y comparativa de eventos.',
    bloques: [
      { id: 'hero',       span: 12, visible: true },
      { id: 'flujo',      span: 12, visible: true },
      { id: 'ocupacion',  span: 6,  visible: true },
      { id: 'eventos',    span: 6,  visible: true },
      { id: 'actividad',  span: 12, visible: true },
      { id: 'calendario', span: 6,  visible: false },
      { id: 'motores3d',  span: 12, visible: false },
    ],
  },
];

function claveStorage(userId) {
  return `gestek-bento-inicio-v2:${userId || 'anon'}`;
}

function normalizar(guardado) {
  const mapaDef = new Map(BENTO_BLOQUES_DEF.map((b) => [b.id, b]));
  const usados = new Set();
  const resultado = [];

  if (Array.isArray(guardado)) {
    for (const item of guardado) {
      const def = mapaDef.get(item?.id);
      if (!def || usados.has(def.id)) continue;
      usados.add(def.id);
      resultado.push({
        id: def.id,
        label: def.label,
        span: item.span === 12 ? 12 : 6,
        visible: item.visible !== false,
      });
    }
  }

  for (const def of BENTO_BLOQUES_DEF) {
    if (!usados.has(def.id)) {
      resultado.push({ ...def });
    }
  }

  return resultado;
}

function leerInicial(userId) {
  try {
    const raw = localStorage.getItem(claveStorage(userId));
    if (!raw) return normalizar(BENTO_BLOQUES_DEF);
    const parsed = JSON.parse(raw);
    return normalizar(parsed?.bloques || parsed);
  } catch {
    return normalizar(BENTO_BLOQUES_DEF);
  }
}

export function useBentoInicio(userId) {
  const [bloques, setBloques] = useState(() => leerInicial(userId));
  const [presetActivo, setPresetActivo] = useState('todo');

  useEffect(() => {
    setBloques(leerInicial(userId));
  }, [userId]);

  const persistir = useCallback((next, nextPreset = 'custom') => {
    setBloques(next);
    setPresetActivo(nextPreset);
    try {
      localStorage.setItem(
        claveStorage(userId),
        JSON.stringify({ preset: nextPreset, bloques: next.map(({ id, span, visible }) => ({ id, span, visible })) }),
      );
    } catch { /* almacenamiento no disponible */ }
  }, [userId]);

  const aplicarPreset = useCallback((presetId) => {
    const p = BENTO_PRESETS.find((x) => x.id === presetId) || BENTO_PRESETS[0];
    persistir(normalizar(p.bloques), p.id);
  }, [persistir]);

  const toggleBloque = useCallback((id) => {
    setBloques((prev) => {
      const next = prev.map((b) => (b.id === id ? { ...b, visible: !b.visible } : b));
      if (!next.some((b) => b.visible)) return prev; // Nunca dejar el tablero completamente vacío
      try {
        localStorage.setItem(
          claveStorage(userId),
          JSON.stringify({ preset: 'custom', bloques: next.map(({ id: bid, span, visible }) => ({ id: bid, span, visible })) }),
        );
      } catch { /* almacenamiento no disponible */ }
      setPresetActivo('custom');
      return next;
    });
  }, [userId]);

  const cambiarAncho = useCallback((id, span) => {
    const nuevoSpan = span === 12 ? 12 : 6;
    setBloques((prev) => {
      const next = prev.map((b) => (b.id === id ? { ...b, span: nuevoSpan } : b));
      try {
        localStorage.setItem(
          claveStorage(userId),
          JSON.stringify({ preset: 'custom', bloques: next.map(({ id: bid, span: sp, visible }) => ({ id: bid, span: sp, visible })) }),
        );
      } catch { /* almacenamiento no disponible */ }
      setPresetActivo('custom');
      return next;
    });
  }, [userId]);

  const moverBloque = useCallback((id, delta) => {
    setBloques((prev) => {
      const idx = prev.findIndex((b) => b.id === id);
      const dest = idx + delta;
      if (idx < 0 || dest < 0 || dest >= prev.length) return prev;
      const next = [...prev];
      const [movido] = next.splice(idx, 1);
      next.splice(dest, 0, movido);
      try {
        localStorage.setItem(
          claveStorage(userId),
          JSON.stringify({ preset: 'custom', bloques: next.map(({ id: bid, span, visible }) => ({ id: bid, span, visible })) }),
        );
      } catch { /* almacenamiento no disponible */ }
      setPresetActivo('custom');
      return next;
    });
  }, [userId]);

  const restablecer = useCallback(() => {
    aplicarPreset('todo');
  }, [aplicarPreset]);

  const visibles = useMemo(() => bloques.filter((b) => b.visible), [bloques]);

  return {
    bloques,
    visibles,
    presetActivo,
    aplicarPreset,
    toggleBloque,
    cambiarAncho,
    moverBloque,
    restablecer,
  };
}
