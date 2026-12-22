# Dashboard Bento y Navegación Unificada del Organizador

Nota de arquitectura del rediseño inspirado en los 4 dashboards de referencia analizados en la rama `update` de `gestor-eventos-frontend`.

## 1. Estado único de proyecto activo
- Helper: `src/lib/eventoActivo.js`.
- Clave en `localStorage`: `gestek-evento-activo-id`.
- Evento global: `gestek:evento-activo`.
- Sincroniza automáticamente qué evento está abierto entre:
  - `src/components/layout/TopBar.jsx` (píldora desplegable interactiva para cambiar de proyecto en 1 clic).
  - `src/components/layout/Sidebar.jsx` (tarjeta superior de proyecto activo en el riel flotante).
  - `src/pages/inicio/InicioPage.jsx` (selector rápido horizontal de proyectos y KPIs enfocados en el evento seleccionado).
  - `src/pages/events/workspace/EventWorkspace.jsx` (persiste el último evento visitado).

## 2. Primitivas reutilizables del Dashboard Bento
- `src/components/dashboard/NumeroOdometro.jsx`: contadores rodantes con `requestAnimationFrame`, easing cúbico, `tabular-nums` y respeto a `prefers-reduced-motion`.
- `src/components/dashboard/BarraPildoraElastica.jsx`: pestañas con píldora deslizante asimétrica (`transform` 360ms y `width` 460ms) y soporte de color de acento por evento.
- `src/components/dashboard/GraficasEventoBento.jsx`:
  - `TarjetaOcupacionBoletas`: anillo radial SVG animado y barras cápsula verticales por tipo de boleta.
  - `TarjetaCalendarioSemanal`: tira compacta de 7 días con puntos de sesiones programadas.
  - `TarjetaNotificacionesPestanas`: centro de actividad con filtros (`Todo`, `Pendientes`, `Avisos`).

## 3. Personalización por evento
- El color de acento del evento (`colorAcentoEvento` de `src/lib/temaModulosEvento.js`) se refleja en el indicador del selector de proyecto en `TopBar`, las píldoras elásticas de `InicioPage` y `EventWorkspace`, el anillo de ocupación y las barras de progreso en `ResumenSection`.

## 4. Siguiente paso sugerido (Parte B)
- Reconstruir `src/pages/landing/VideoBot.jsx` siguiendo la estructura de 4 actos en formato 16:9 del Reel #5, ya mostrando este nuevo Dashboard Bento real.
