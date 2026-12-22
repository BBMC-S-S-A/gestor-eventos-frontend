# 10 · Ancho completo ultrawide y video promocional Gestek (4 actos)

Fecha: 2026-12-22
Rama: `update` (sin merge a `main`)

## 1. Ancho completo en pantallas ultrawide

En monitores de 2560px+ con el menú lateral contraído (`lg:ml-[92px]`), el tope `max-w-[1920px] mx-auto` dejaba franjas vacías a izquierda y derecha.

- Se retiró `max-w-[1920px] mx-auto` en:
  - `src/components/layout/AppLayout.jsx`
  - `src/components/layout/TopBar.jsx`
  - `src/pages/events/workspace/EventWorkspace.jsx`
- Se conservaron los márgenes internos `px-4 sm:px-6 lg:px-8` para mantener alineación exacta entre `TopBar` y el contenido principal.
- En `src/pages/events/EventsListPage.jsx`, `VistaGrid` ahora escala a `2xl:grid-cols-4` con altura `sm:h-40` en las portadas de tarjeta.

## 2. Video promocional Gestek (`VideoBot.jsx`) en 4 actos

Inspirado en el ritmo visual del Reel #5 (16:9, transiciones suaves, tipografía cinética en tipo oración y tablero Bento de cristal esmerilado), con duración de 42 segundos:

1. **Acto 1 (0 a 9 s) · El caos:** Fondo mesh luminoso verde salvia y crema con entrada escalonada palabra por palabra.
2. **Acto 2 (9 a 19 s) · En campo:** Puente editorial con portátil mostrando Festech Ibagué y teléfono lateral con pase QR validado.
3. **Acto 3 (19 a 28 s) · Conectado:** Giro cromático hacia esmeralda profundo y oro Gestek `#FFDB65` con pilares clave en píldoras translúcidas.
4. **Acto 4 (28 a 42 s) · Gestek:** Tablero Bento flotante en cristal esmerilado (ingresos hoy con anillo SVG, puertas activas offline, conversión, cadena de 6 eslabones y resumen concéntrico) seguido del cierre *"Tu marca. Tu evento."* con CTAs a `/cotizar` y `/register`.

## 3. Invariantes conservadas

- Carga perezosa (`IntersectionObserver` + `fetch('/video-bot.json')`).
- Reproducción manual al pulsar Play (sin autoplay silencioso ni bucle).
- Compatibilidad total con `<video>` + `<track kind="subtitles">` cuando existe `url` en `public/video-bot.json`.
- Soporte completo para `prefers-reduced-motion`.
