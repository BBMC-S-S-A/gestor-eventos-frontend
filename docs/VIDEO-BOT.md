# Guion del video del bot de GESTEK (Higgsfield)

Video animado de **40 segundos** con el bot de GESTEK hablando a cámara, para el hueco de
video de la portada (justo después de «Ya tienes el lugar. Te falta el software.»).

- Formato: 16:9, 1920×1080, 24 fps. Una versión 9:16 se puede sacar del mismo guion.
- Fondo y marca: negro cálido (`#15171C`) con latón/dorado (`#E0B12B`), como el sitio.
- **Solo funciones que existen en el código.** Cada plano dice dónde está (ver «Dónde vive cada
  función»). Si una función cambia, se cambia el plano.
- Sin cifras, sin precios y sin promesas que el producto no cumpla.

## Cómo se publica el video

El hueco lee `public/video-bot.json` (se edita en el servidor, sin recompilar):

```json
{
  "url": "https://…/gestek-bot.mp4",
  "poster": "https://…/gestek-bot-portada.jpg",
  "subtitulos": "https://…/gestek-bot.vtt",
  "titulo": "Conoce a GESTEK en 40 segundos",
  "texto": "El bot de GESTEK te cuenta qué hace por tu evento."
}
```

La `url` tiene que ser un `.mp4`/`.webm`, la portada una imagen, y los subtítulos un archivo
`.vtt` en español (se pueden armar con los textos de narración de abajo y sus tiempos).
Sólo `https` o rutas propias del sitio. Mientras `url` esté vacío, se ve una portada limpia.

## Personaje y estilo (para pegar al inicio de cada plano en Higgsfield)

> Friendly small robot mascot for the GESTEK event platform: rounded matte-black body, warm
> brass-gold accents, a single expressive glowing eye-screen, subtle antenna. Soft 3D cartoon
> style, clean studio look, warm dark background, gentle brass rim light, smooth camera moves.
> Same character, same proportions, same colors in every shot. No logos other than a simple
> gold interlocked-knot mark. No readable text inside the image (text is added in post).

Usa la **misma imagen de referencia del bot** en los diez planos para que no cambie de forma.

## Planos

Duración total: 40 s. Narración a ritmo tranquilo (≈ 2,5 palabras por segundo).

| # | Tiempo | Texto en pantalla | Narración |
|---|---|---|---|
| 1 | 0–4 s | ¿Buscas dónde alojar tu evento? | «¿Estás buscando dónde alojar tu evento?» |
| 2 | 4–8 s | Somos GESTEK | «Somos GESTEK, una plataforma que te da todo en un solo lugar.» |
| 3 | 8–12 s | Boletería | «Vende tus boletas con tipos, cupos y precios por etapas.» |
| 4 | 12–16 s | Filas en la puerta | «Lee el QR desde cualquier celular, incluso sin internet.» |
| 5 | 16–20 s | Entrada y salida | «Controla quién entra y quién sale, sin invalidar la boleta.» |
| 6 | 20–24 s | Registro | «Un formulario propio, y cada persona recibe su boleta con QR.» |
| 7 | 24–28 s | Agenda | «Arma la agenda y los sub-eventos, con cupos y horarios.» |
| 8 | 28–32 s | Mapa y aforo | «Mira el plano del recinto y el aforo de cada zona.» |
| 9 | 32–36 s | Casos de éxito | «Eventos reales que ya se operaron con GESTEK.» |
| 10 | 36–40 s | gestek · Cotiza tu evento | «GESTEK: la infraestructura de software para tu evento.» |

### Plano 1 · 0–4 s · gancho
- **Texto en pantalla:** «¿Buscas dónde alojar tu evento?» (arriba, grande, latón).
- **Narración:** «¿Estás buscando dónde alojar tu evento?»
- **Prompt Higgsfield:** *The mascot robot appears center frame against a warm dark background,
  tilts its head and raises one hand in a curious question gesture, eye-screen showing a small
  question mark made of light. Slow push-in camera. 4 seconds.*

### Plano 2 · 4–8 s · presentación
- **Texto:** «Somos GESTEK» + el nudo dorado.
- **Narración:** «Somos GESTEK, una plataforma que te da todo en un solo lugar.»
- **Prompt:** *The robot smiles (eye-screen curves into a smile), waves once, and a gold
  interlocked-knot emblem animates in beside it. Small floating icons of a ticket, a QR code,
  a calendar and a map orbit gently around it. Gentle camera dolly. 4 seconds.*

### Plano 3 · 8–12 s · boletería
- **Texto:** «Boletería» · «Tipos, cupos y precios por etapas».
- **Narración:** «Vende tus boletas con tipos, cupos y precios por etapas.»
- **Prompt:** *The robot stands beside a large floating tablet showing three stylized ticket
  cards of different tiers sliding in; it taps one card and a progress bar fills slightly.
  Abstract shapes only, no readable text. Smooth side tracking shot. 4 seconds.*

### Plano 4 · 12–16 s · filas en la puerta
- **Texto:** «Filas en la puerta» · «Funciona también sin internet».
- **Narración:** «Lee el QR desde cualquier celular, incluso sin internet.»
- **Prompt:** *The robot holds up a smartphone and scans a QR code on another phone; a green
  check pulse of light appears. A small crossed-out wifi symbol floats nearby while the scan
  still succeeds. Close medium shot, quick but smooth. 4 seconds.*

### Plano 5 · 16–20 s · entrada y salida
- **Texto:** «Entrada y salida» · «La boleta sigue válida».
- **Narración:** «Controla quién entra y quién sale, sin invalidar la boleta.»
- **Prompt:** *The robot stands at a minimal doorway; a light arrow glides in through the door,
  then another glides out, and the same ticket glyph stays glowing gold in both directions.
  Symmetrical composition, slow lateral camera move. 4 seconds.*

### Plano 6 · 20–24 s · registro
- **Texto:** «Registro» · «Formulario propio + boleta con QR».
- **Narración:** «Un formulario propio, y cada persona recibe su boleta con QR.»
- **Prompt:** *A floating form panel with abstract input lines fills in one by one; the robot
  presses a button and a ticket with a QR code materializes and flies toward a phone silhouette.
  Clean UI-motion feel. 4 seconds.*

### Plano 7 · 24–28 s · agenda
- **Texto:** «Agenda» · «Sub-eventos, cupos y horarios».
- **Narración:** «Arma la agenda y los sub-eventos, con cupos y horarios.»
- **Prompt:** *The robot arranges abstract schedule blocks of different lengths on a glowing
  timeline grid; small seat-count dots appear on each block. Blocks snap into place with soft
  easing. Top-down to three-quarter camera glide. 4 seconds.*

### Plano 8 · 28–32 s · mapa y aforo
- **Texto:** «Mapa y aforo» · «Cada zona, a la vista».
- **Narración:** «Mira el plano del recinto y el aforo de cada zona.»
- **Prompt:** *A stylized floor plan of a venue rises from a surface; several zones fill with
  warm gradient levels (low to high) like a heat map while the robot points at one zone.
  Isometric camera orbit. 4 seconds.*

### Plano 9 · 32–36 s · casos de éxito
- **Texto:** «Casos de éxito» · «Eventos reales».
- **Narración:** «Eventos reales que ya se operaron con GESTEK.»
- **Prompt:** *The robot walks past a row of abstract hexagon frames (event photos replaced by
  gold gradients) that light up one after another; it gives a small thumbs-up to the camera.
  Gentle tracking shot. 4 seconds.*

### Plano 10 · 36–40 s · cierre
- **Texto:** «GESTEK» + «Cotiza tu evento» (botón latón).
- **Narración:** «GESTEK: la infraestructura de software para tu evento.»
- **Prompt:** *The robot steps back as the gold knot emblem scales up behind it, then settles
  into a clean end card with space for a button at the bottom. Soft vignette, slow pull-back.
  4 seconds.*

## Dónde vive cada función (para comprobar que no se inventó nada)

| Plano | Función | Dónde está |
|---|---|---|
| 3 | Tipos de boleta, cupos, precio por etapa (early bird) | `src/pages/events/tabs/TicketsTab.jsx`, `ticket_types` (`early_bird_precio`, `cupo`, `venta_hasta`) |
| 4 | QR desde el celular, también sin internet | `src/pages/events/tabs/CheckinTab.jsx`, `src/lib/checkinOffline.js`; la portada ya lo dice («también sin internet») |
| 5 | Entrada y salida (modo reingreso) | `CheckinTab.jsx`: «al escanear se alterna entre salida y entrada sin invalidar la boleta» |
| 6 | Formulario propio y boleta con QR | `src/pages/events/tabs/FormularioTab.jsx`, página pública del evento |
| 7 | Agenda y sub-eventos con cupos y horarios | `src/pages/events/tabs/AgendaTab.jsx`, `/explorar/:slug/agenda` |
| 8 | Mapa y aforo por zona | `src/pages/events/tabs/PlanoTab.jsx`, `/explorar/:slug/mapa`, `backend/lib/aforoZonas.js` |
| 9 | Casos de éxito | `/casos` y `/casos/:slug` |

Fuera a propósito: precios, cantidades, «en minutos», integraciones de pago concretas y
cualquier cifra de un cliente. Si se quiere mostrar una cifra, que salga de un caso de éxito
publicado (siempre en forma «Más de X»).

## Tres opciones de voz (el dueño elige una)

Acento **colombiano neutro** (sin regionalismos marcados, dicción clara), ritmo tranquilo,
sin voz «de locutor de radio».

1. **Voz A · cálida y cercana.** Femenina, 28–35 años, tono amable y seguro, sonrisa audible.
   Para sonar a persona que te acompaña. *Dirección para Higgsfield/ElevenLabs:* «warm
   Colombian Spanish female voice, neutral accent, friendly and confident, calm pace».
2. **Voz B · clara y profesional.** Masculina, 30–40 años, tono sereno, precisa, sin exagerar.
   Para sonar a plataforma seria que sabe lo que hace. *Dirección:* «clear Colombian Spanish
   male voice, neutral accent, professional and reassuring, medium pace».
3. **Voz C · joven y con energía.** Femenina o neutra, 22–28 años, tono dinámico y optimista,
   un poco más rápida (sin perder subtítulos legibles). Para público de eventos, festivales y
   comunidades. *Dirección:* «upbeat young Colombian Spanish voice, neutral accent, energetic
   but clear, slightly faster pace».

Cualquiera de las tres lee exactamente la columna «Narración». Si cambia la voz, hay que
volver a medir la duración de cada plano (±0,5 s) antes de exportar los subtítulos.

## Subtítulos (`.vtt`)

Sale directo de la tabla: un bloque por plano, con los tiempos de la primera columna y la
frase de «Narración». Ejemplo del primero:

```
WEBVTT

00:00:00.000 --> 00:00:04.000
¿Estás buscando dónde alojar tu evento?
```

## Accesibilidad

- Subtítulos siempre disponibles (pista VTT en español).
- Nada parpadea más de tres veces por segundo; los movimientos de cámara son lentos.
- El video no arranca solo: lo inicia quien pulsa el botón (lo pide así el hueco de la portada).
