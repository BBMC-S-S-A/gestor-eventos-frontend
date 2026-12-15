/* src/context/EventContext.jsx — Contexto compartido del evento activo.
 * Evita el prop drilling manual de `evento`, `soyOwner`, `permisos`, `miRolId`,
 * `perspectiva` y `reload` a través de las ~40 pantallas y los 6 shells del evento. */

import { createContext, useContext, useMemo } from 'react';
import { perspectivasDisponibles } from '../app/navigation.config.js';

const EventContext = createContext(null);

export function EventProvider({
  evento,
  soyOwner = false,
  permisos = [],
  miRolId = null,
  perspectiva = 'admin',
  setPerspectiva = () => {},
  reload = () => {},
  children,
}) {
  const value = useMemo(() => ({
    evento,
    soyOwner,
    permisos,
    miRolId,
    perspectiva,
    setPerspectiva,
    reload,
    perspectivas: perspectivasDisponibles({ soyOwner, permisos }),
  }), [evento, soyOwner, permisos, miRolId, perspectiva, setPerspectiva, reload]);

  return <EventContext.Provider value={value}>{children}</EventContext.Provider>;
}

export function useEventWorkspace() {
  const ctx = useContext(EventContext);
  if (!ctx) {
    throw new Error('useEventWorkspace debe usarse dentro de <EventProvider>.');
  }
  return ctx;
}
