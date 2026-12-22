# 10 · Landing a ancho completo y video promocional Gestek (oscuro + oro, 6 actos con sonido)

Fecha: 2026-12-22
Rama: `update` (sin merge a `main`)

## 1. Landing a ancho completo y limpieza de UI

- Se retiraron los topes laterales (`max-w-[1440px] mx-auto`, `max-w-6xl mx-auto`, `max-w-5xl mx-auto`, `max-w-[1100px] mx-auto`, `max-w-3xl mx-auto`) en `PublicNavbar.jsx`, `LandingHomePage.jsx`, `HeroScrollytelling.jsx`, `AftermovieHero.jsx`, `EventosDestacadosRetos.jsx`, `FranjaConfianza.jsx`, `CadenaCasos3D.jsx` y `VideoBot.jsx`.
- Se quitaron los botones duplicados del Hero (`Cotiza tu evento`, `Empieza gratis`, `Probar panel`, `Ver video`) porque ya están en la navbar superior; `Empieza gratis` pasó a la sección de precios junto a `Cotiza tu evento` y `Ver precios`.
- Se retiró la extensión `.glb` de todas las etiquetas visibles de UI para dejar simplemente `Recinto 3D` (conservando las rutas técnicas internas).

## 2. Video promocional Gestek (`VideoBot.jsx`) — 34 s, 6 actos, oscuro + oro + sonido

Paleta exclusiva oscuro carbón (`#090A0E` / `#11131A`) y oro Gestek (`#FFDB65` / `#D6A526`), sin fondos verdes y sin nombres de eventos reales dentro del video. Incluye motor de sonido sintetizado `src/lib/audioPromoGestek.js` (Web Audio API, sin MP3 externos):

1. **Acto 1 (0 a 6.5 s) · Problema:** *"¿No sabes cómo organizar tu evento?"*, 4 tarjetas en cascada (*Distribución de boletas*, *Entradas y pagos*, *Tu propia página web*, *Dinamizar actividades*) y cierre *"Todo disperso, sin saber cómo juntar la información."*
2. **Acto 2 (6.5 a 10.5 s) · Solución:** Destello dorado *"Gestek tiene la solución. Todo conectado."*
3. **Acto 3 (10.5 a 18.0 s) · Boleta y QR:** Edición de boleta en vivo generando QR dinámico, escaneo láser dorado (`Entrada validada`) y vista móvil del asistente dentro del evento.
4. **Acto 4 (18.0 a 23.0 s) · Marca blanca:** Tu diseño visual (desde cero, editor o MCP con tu IA favorita) conectado a nuestra lógica de negocio (backend completo).
5. **Acto 5 (23.0 a 28.5 s) · Eslabones:** 6 eslabones metálicos dorados (*Página web*, *Taquilla*, *Mapa 3D*, *Programa*, *Accesos*, *Vida del evento*) culminando en *"Todo conectado. Eso somos nosotros."*
6. **Acto 6 (28.5 a 34.0 s) · Somos Gestek:** La cadena cae, dos eslabones se unen en diagonal formando `GestekMark` y cierra con *"Somos Gestek · El gestor de eventos marca blanca perfecto para tu evento."*

## 3. Invariantes conservadas

- `IntersectionObserver` + `fetch('/video-bot.json')`.
- Arranque manual al pulsar Play (sin autoplay silencioso ni bucle).
- Soporte completo para `<video>` + `<track kind="subtitles">` cuando se configure `url` en `public/video-bot.json`.
- Soporte de `prefers-reduced-motion` y botón explícito `Sonido: Sí` / `Sonido: No`.
