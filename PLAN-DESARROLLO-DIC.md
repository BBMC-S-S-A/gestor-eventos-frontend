# GESTEK · Plan de desarrollo consolidado (4-dic-2026)

Une lo que dejaron todas las sesiones de GESTEK. Sustituye como punto de partida a
`PLAN-TRABAJO.md` (frontend, 29-ago) y a `docs/PLAN-DESARROLLO.md` (backend, 3-dic).
Los detalles de cada lote (archivos, criterios de aceptación) siguen en `docs/PLAN-DESARROLLO.md` del backend.

## 0. Estado al cierre del 4-dic (noche) — leer primero

| Frente | Estado | Siguiente paso |
|---|---|---|
| **Landing completa en HTML** (pantalla completa, imágenes con nombre, diseño por tipo de boleta, plano y silla en el puente) | **En producción** (back `edb87d1`, front `1f63b1c`). Tabla `paginas_html` creada en `gestek_datos` | — |
| **Legends Never Die** (Juice WRLD, 2-sep-2027) | **Publicada** a pantalla completa con coliseo 3D, elección de silla y boleta de prueba gratis (Fila A de Platea) | Barra superior más legible (hecha en local, `docs/landings/legends-never-die.html`); volver a publicar. Al terminar las pruebas: devolver la Fila A y quitar la boleta de prueba |
| **FITTCA** (4–6-dic-2026, Honda) | **En local, pronto a subir.** Recorrido con el mapa (mundo → Colombia → Honda), foto real del Puente Navarro, entradas, agenda por día con el cartel oficial, galería, cómo llegar, pie con las instituciones y la pareja fija en la esquina. Pasa el validador | Subir las imágenes `paisaje` y `honda` en «Imágenes de la página», guardar el HTML, marcar pantalla completa y publicar (con el visto bueno del dueño) |
| **Formulario de reserva editable** | Pedido el 4-dic: hoy el diseño de boleta solo pinta la cabecera del modal («MUESTRA COMERCIAL · Gratis») | Colores, textos y orden del formulario por diseño de boleta, también por MCP (ver §5quater) |
| **Estudio de arquitectura (PDF)** | Hay una versión (`docs/GESTEK-arquitectura-2026-12.pdf`). Inventario de las 59 pantallas del panel hecho | Capturas a 1920 px de página completa de todas las pantallas y opciones; arquitectura, comunicación back↔front, base de datos y relaciones, flujo de navegación; regenerar el PDF |
| **Video** | Por definir con el dueño (alcance y guion). Hay un guion del video del bot en `docs/VIDEO-BOT.md` | Decidir qué video y con qué voz |

## 0bis. Hecho el 4-dic por la tarde y la noche (todo en producción)

| Qué | Dónde |
|---|---|
| **FITTCA publicada.** Landing a pantalla completa como página principal del evento, con las imágenes `paisaje` y `honda`. Tema propio: fondo verde, Espacio del evento en tarjetas verdes legibles, barra sólida, formulario de reserva crema con cabecera naranja-amarillo e icono de pestaña con el logo | evento `nb` |
| **Formulario de reserva editable** por evento (`compra`) y por diseño de boleta (`boletas.disenos[].formulario`): cabecera, campos, columnas, colores y textos, en el panel y por MCP | back #160/#161, front #170/#171 |
| **Contraste del formulario.** Con fondo propio, el texto, los campos, los rótulos y la confirmación se derivan del color que se lee sobre ese fondo | front #172/#173 |
| **Marca de agua a pantalla completa.** Ya no se queda fija: el puente avisa `final` y la marca flota abajo solo al final de la página | back #164/#165, front #172/#173 |
| **Pestaña «Dinero» arreglada.** Fallaba por un `alias:columna` en un select; una prueba impide volver a usarlos | back #162/#163 |
| **Eventos destacados** (antes «Casos de éxito»): cadena en serpiente con los eslabones de «Cómo funciona», vista previa al pasar el cursor y último eslabón para cotizar | front #174–#183 |
| **FESTECH:** más de 7.000 asistentes, y 9 fotos de Ibagué y El Espinal en su galería (servidas en `/destacados/festech/`) | back #166/#167, front #180/#181 y SQL en `gestek_datos` |
| **PDF de arquitectura regenerado:** 174 páginas, capturas a 1920 px, comunicación back↔front, flujo de navegación, lo nuevo de diciembre y hallazgos | `docs/GESTEK-arquitectura-2026-12.pdf` (local) |

**Siguiente, en orden:**
1. La agenda pública no aplica a los títulos de las actividades el color de texto de `tema.espacio` (en fondo claro se vuelven invisibles).
2. Hallazgos del PDF: el interruptor «Ocultar Eventos gestionados con GESTEK» en Marca contradice el invariante; la auditoría muestra `[object Object]`; quedan textos en voseo; `?tab=` y `?ver=vacantes` no abren su pestaña; Analytics muestra porcentajes de más del 100 %.
3. La sesión de Supabase se cierra sola en el Chrome del dueño cada cierto tiempo (se vio varias veces el 4-dic): revisar la renovación del token.
4. Legends Never Die: volver a publicar su página con la barra más grande (ya está en `docs/landings/`). Al terminar las pruebas, devolver la Fila A y quitar la boleta de prueba.
5. Video: alcance y guion por definir con el dueño.

## 1. Estado en producción (medido hoy)

| Qué | Resultado |
|---|---|
| API `/health` | ok · commit `c9d15d9` · MySQL responde (5 ms) · `DATOS_PROPIOS=true`, `AUTH_PROPIA=false`, `ARCHIVOS_PROPIOS=false` |
| Login con Google | sigue por Supabase (`/auth/google` → 401, a propósito tras el hotfix #152) |
| Inicio `gestekeventost.dpdns.org` | Portada nueva, menú con Casos de éxito, enlace a FESTECH |
| `/eventos/publicos/casos` | FESTECH publicado con cifras curadas (Más de 5.000 / 70 / 30) |
| Portada de FESTECH | la imagen todavía está en Supabase Storage |
| Legends Never Die | ~~la página sigue con la barra por defecto~~ → **landing propia publicada a pantalla completa** (ver §0) |
| PRs abiertos | 0 en los dos repos. Todo lo de diciembre está en `main` |

## 2. Qué se hizo (2 al 4 de diciembre)

- **Fase 0 de seguridad, cerrada:** fugas D-01…D-12, IDOR de torneos y de la rueda de negocios, perfiles al registrarse, PATCH /me, diagnóstico de `/health`.
- **Página con IA por MCP** (#135/#145): el agente escribe la página y el dueño aprueba antes de publicar.
- **Tema total de la página pública** (#143/#149 back, #150 front): barra, aviso, logo, fondo, animaciones, boletas, pie y escarapelas son un JSON validado. Herramientas MCP `ver_/editar_/publicar_tema_pagina`. Esquema en `docs/TEMA-PAGINA.md`.
- **Casos de éxito:** una sola lista curada, editor del relato, FESTECH cargado, cadena 3D en el inicio y landing inmersiva en `/casos/:slug`.
- **Portada:** espacio para el video del bot, con el guion en `docs/VIDEO-BOT.md`.
- **Arreglos sueltos del 4-dic:** la zona de ingreso ya no se borra sola, el selector «A qué zona da» y las variables vacías en los correos.

## 3. Bloqueos que dependen del dueño (hacer primero)

1. **Rotar `GEMINI_API_KEY`**: se expuso en una sesión.
2. **Encender la identidad propia** (quita «Ir a … supabase.co» en Google): URI de callback en Google Cloud, `JWT_SECRET` + `AUTH_PROPIA=true` en cPanel, `/health`, después `VITE_AUTH_PROPIA=true`.
3. **Video del bot:** elegir una de las 3 voces de `docs/VIDEO-BOT.md`, generarlo en Higgsfield y pasar el enlace.
4. **FESTECH:** decidir las fotos (qué tipo y cuáles) para su landing.
5. **Dominios propios por evento:** decidir el formato (ver §5, fase D).

## 4. Pendientes técnicos encontrados

- [ALTA · demo] Aplicar un tema real a **Legends Never Die** por MCP (barra propia, fondo, icono, animaciones). Es la prueba que pidió el dueño y todavía no está en producción.
- [MEDIA] El panel del capitán devuelve `documento` sin tapar (`routes/equipoTorneo.js`).
- [BAJA] `/acreditar/:codigo` devuelve email y teléfono de la cuadrilla.
- [BAJA] El límite de reenvíos de boleta vive en la memoria de cada proceso.
- [MEDIA] Tema v2: la agenda, el calendario y la barra fija de compra del móvil aún no leen el tema.
- [MEDIA] Faltan el lint y una prueba E2E del tema con base y sesión reales.
- [BAJA] La portada de FESTECH y otros archivos siguen en Supabase Storage (depende de `ARCHIVOS_PROPIOS`).

## 5. Plan por fases

### Fase A · Cerrar lo de esta semana (1–2 días)
- A1. Tema de Legends Never Die aplicado solo por MCP, con capturas antes y después. **Sin código**: es uso del producto. Si algo no se puede cambiar, se anota para A2.
- A2. Tema v2: añadir al esquema la agenda, el calendario, la barra fija del móvil y las tarjetas de sesión, más un E2E con sesión real.
- A3. Las dos fugas pendientes (capitán y acreditar), con sus pruebas.

### Fase B · UI del panel y de la app (orden del plan del 3-dic)
L1-B Configuración/Organización → en paralelo L1-C (lista de eventos), L1-D1/D2 (espacio del evento y pestañas), L1-E (editor), L1-F1 (PWA: quitar la meta CSP, iconos, barra inferior, forzar la actualización), L1-F2 (boleta sin conexión, check-in), L1-G (landing GESTEK) → L1-H (acceso y registro).

### Fase C · Salir de Supabase
`ARCHIVOS_PROPIOS` (subidas a cPanel, migrar las portadas), `AUTH_PROPIA` encendido, quitar Supabase del bundle, limpiar `.htaccess`/CSP.

### Fase D · Páginas públicas con dominio propio («hosting de landings GESTEK»)
- D1. **Subdominio gratis** `evento.gestek.co` con DNS comodín `*.gestek.co` → mismo frontend. El router lee el host y resuelve el slug. Es más corto que `gestekeventost.dpdns.org/explorar/slug`. Un TLD propio `.gestek` no es viable (cuesta unos 185 000 USD ante ICANN), por eso se usa subdominio.
- D2. **Dominio del cliente** (`miconcierto.com`): un CNAME a `paginas.gestek.co`, verificación por TXT y certificado automático. cPanel no emite certificados para dominios ajenos a escala, así que esto pide un proxy delante (Cloudflare for SaaS o Caddy con TLS bajo demanda).
- D3. Solo se publican eventos creados en GESTEK; un dominio apunta a un evento; el panel muestra el estado del DNS y del SSL.
- Antes, decidir: comprar o confirmar `gestek.co` y si se acepta Cloudflare delante.

### Fase E · Fase 2 del plan del 3-dic
Fugas medias y bajas, Habeas Data, invitaciones y errores crudos de la base.

## 5bis. Decisiones del dueño (4-dic) — mandan sobre lo anterior

- `GEMINI_API_KEY` ya rotada.
- **Fase A pasa a ser «Lienzo total»** (sustituye A1/A2):
  - La página pública del evento es un lienzo vacío. El cliente o su IA, vía MCP, define todo: fondo, tipografías, icono (mostrar o no), barra (con o sin «Mi panel», enlaces), animaciones y orden de las secciones.
  - Invariantes que GESTEK protege y el cliente no puede quitar:
    1. integridad de los datos (precios, cupos, boletas, formularios validados en el servidor);
    2. la marca de agua «Eventos gestionados con GESTEK» al pie de todas las páginas públicas, con un diseño propio de GESTEK;
    3. el enlace «Explorar eventos» para volver, que solo aparece si se llegó desde el explorador de GESTEK. Con enlace directo no sale.
  - También se diseñan: el Espacio del evento (agenda/calendario), cada tarjeta de boleta, el formulario de compra (modal) y la tarjeta «Boletas disponibles», hoy duplicada y sin diseño.
  - El MCP debe describir todas las capacidades de diseño (catálogo autodocumentado) para que la IA sepa todo lo que puede hacer.
  - Revisar «Ver mi entrada» / «Mis boletas» para quien no ha iniciado sesión: buscar la boleta por correo y código, sin cuenta.
- **Gestbot con la API de Anthropic** (nuevo):
  - Modelo `claude-haiku-5-5` con `effort: low` (`medium` solo si hace falta).
  - Prompt de sistema fijo con caché, `max_tokens` bajo, historial corto, y un límite de gasto diario por evento y por usuario.
  - La clave va solo en el backend (`ANTHROPIC_API_KEY` en cPanel).
- **Login propio con Google:** se enciende (pasos del dueño en §3.2).
- **Fotos de FESTECH:** sí, a elegir.
- **Dominios:** subdominios `evento.gestek.co`, con la marca de agua GESTEK.
- **Pagos (nueva fase F):**
  - F1: suscripción o comisión que el organizador paga a GESTEK.
  - F2: cada organizador conecta su propia cuenta (Wompi o Mercado Pago, como cuentas vinculadas) para cobrar a sus asistentes. Hoy sale «El organizador aún no configuró un método de pago» y el texto en voseo «¿TIENÉS UN CÓDIGO?» hay que pasarlo a tuteo.
- **Documento de arquitectura (PDF):** todas las pantallas de GESTEK, qué guarda cada una, qué llama al backend y cómo se orquesta todo, como base para la reforma.

## 5ter. Pedidos del dueño (4-dic, tarde) — orden de trabajo

El orden lo puso el dueño. Cada paso espera su visto bueno antes del siguiente.

### Paso 1 · Landing del evento 100 % editable («otra página dentro de GESTEK»)

**Lo que se pide.**

- Todo editable en la landing de un evento:
  - la barra (Explorar, logo, Mi panel y las categorías o enlaces);
  - el fondo;
  - las ranuras de información y de imágenes.
- GESTEK entrega un **archivo HTML base y un prompt**. El organizador lo pega en la IA que use (o conecta el MCP) y la IA detecta qué datos y secciones tiene el evento y arma la página.
- El organizador pega el HTML, o la IA lo publica por MCP.
- Se ve como si fuera **otra web**, pero solo para la landing de ese evento.

**Qué existe hoy.**

- `main` ya tiene la página propia en HTML: la sirve la API aislada en un iframe con sandbox, con el puente `GESTEK.*` / `data-gestek`, el prompt `GET /eventos/:id/pagina/prompt` y las herramientas MCP `ver_prompt_pagina`, `validar_`, `guardar_` y `publicar_pagina_html`.
- PR #164 (frontend) y #157 (backend), *lienzo total*, siguen abiertos: el tema JSON diseña la barra, el fondo, las boletas, la compra y el Espacio.

**Qué falta.**

1. **Modo «landing completa»:** la página HTML ocupa toda la pantalla, sin la barra de salidas, la portada ni el marco de GESTEK. La barra la dibuja el HTML. Las acciones nuevas del puente son `GESTEK.abrir('explorar' | 'panel' | 'mis-boletas' | 'agenda' | 'mapa')`.
2. Invariantes que no cambian:
   - la marca de agua de GESTEK al pie;
   - el formulario de compra lo pinta GESTEK, con su modal y su validación;
   - «Explorar» solo aparece si se llegó desde el explorador.
3. **Bloqueo de producción:** falta la tabla `paginas_html` en MySQL. Hay que correr `db/migraciones/011_paginas_html.sql` del backend en phpMyAdmin (lo hace el dueño) y después `npm run migrar:paginas-html`.
   **Estado 4-dic:** los puntos 1 y 2 están hechos en `feature/landing-html-completa` de los dos repos (front `a72efd7`, back `0fd79cd`). Las ramas salen de `feature/lienzo-total`, así que van detrás de los PR #164 y #157. No se han subido. La landing de Legends Never Die está en `docs/landings/legends-never-die.html`, pasa el validador y se revisó en local a 1280 y 390 px.
4. Un «kit» descargable desde el panel: el HTML base, el prompt y la guía MCP en un solo lugar (hoy está repartido entre el editor y Ajustes → Conexión MCP).
5. **Cómo se promociona GESTEK sin ser invasivo** (es marca blanca):
   - la marca de agua discreta al pie;
   - «Crea tu evento con GESTEK» solo dentro de la página de confirmación de compra y en el correo de la boleta;
   - nunca en la cabecera.

### Paso 2 · Legends Never Die personalizado a fondo (para el visto bueno)

- Hacer su landing completa en HTML con el kit del paso 1 (tributo a Juice WRLD: oscuro, morado y ámbar, «999»). Usará los datos reales que se cargaron el 4-dic: agenda, speakers, zonas, boletas y batalla.
- Publicarla y mostrar capturas a 390 y 1280 px. **El dueño da el visto bueno antes de seguir con FITTCA.**

### Paso 3 · FITTCA, Feria Internacional de Turismo del Tolima «Corazón de los Andes» (después del visto bueno)

- **Tono:** natural, de medio ambiente.
- **Paleta oficial, se respeta:**

  | Color | Código | Uso |
  |---|---|---|
  | Naranja | `#F47C22` | llamados y actividades |
  | Amarillo | `#FFB700` | detalles |
  | Turquesa | `#02AB9F` | títulos, iconos y ondas |
  | Crema | `#FBF3DB` | fondo |
  | Rojo | `#EF2A24` | solo el acento del logo y el colibrí |

- **Estructura en scroll (narrativa):**
  - **Fijo arriba, no cambia:** el logo FITTCA, «Feria Internacional de Turismo · Tolima, Corazón de los Andes» y la fecha («4 y 5 de diciembre de 2026», por confirmar con ellos).
  - **El espacio del medio cambia con el scroll:**
    1. el mapa del mundo con la pareja que señala;
    2. el mapa sube y entra «El Tolima te espera del … al …», «Inscríbete y sé parte de la gran experiencia» y la boleta disponible;
    3. botones de opciones: Espacio del evento, Galería (si la hay) y las demás.
  - La pareja que señala queda siempre visible, más pequeña, en la esquina derecha.
- **Pie:** Gobernación del Tolima, Secretaría de Cultura y Turismo, «Tolima soy yo», Tolima Corazón de los Andes y Alcaldía de Honda. Nada más abajo, salvo la marca de agua mínima de GESTEK.
- **Material:** la pieza vertical «Tolima is ready to connect with the world» (2026), el banner de la III FITTCA y la lámina de la paleta. Los tres los pasó el dueño el 4-dic.

### Paso 4 · Mapa del evento digitalizado (lo único del mapa que se empieza ya)

- Sube un plano cualquiera (imagen o PDF) y digitalízalo: se dibujan sobre él las zonas de interés, entradas, salidas, comidas, baños y stands, que se enlazan con `page_json.zonas`, `accesos` y la tabla de stands.
- **Mapa interactivo público:**
  - el **aforo en vivo** de cada zona (verde, ámbar o rojo);
  - los **stands** con título, fotos, qué promocionan y nombres de los integrantes, que piden campos nuevos en el stand.
- Al tocar el mapa visto desde lejos: «¿Quieres ver cómo será todo dentro del evento?».

### Paso 4bis · Recinto 3D con elección de silla (pedido el 4-dic)

- **Qué es.** El recinto del evento en 3D (el primero, el Coliseo MedPlus):
  - visto desde arriba, con las sillas libres y ocupadas reales (`GESTEK.evento.plano`);
  - al tocar una silla, la cámara entra y se pone en esa silla, y se puede girar para ver qué se verá;
  - «Conseguir esta silla» abre el formulario de GESTEK con la silla ya retenida (`GESTEK.registrar(boleta, { espacio })`).
- **El mismo modelo es el mapa del evento:** zonas, comidas y tarima, solo para ver. Desde ahí, «Ir por mi boleta con esta silla» lleva directo al formulario.
- **Hecho el 4-dic:**
  - el puente ya da el plano y acepta la silla;
  - el host la retiene y abre el formulario con ella;
  - MCP: `guardar_imagen_pagina` y `quitar_imagen_pagina`.
- **Falta:**
  - que el organizador ubique las secciones en el 3D (hoy la geometría de las secciones es nula, así que el coliseo es un modelo genérico de óvalo con platea, pista VIP y graderías);
  - un catálogo de recintos 3D reutilizables.

### Paso 4ter · Eventos a medida por MCP (pedido el 4-dic)

- Además de las categorías y los subeventos básicos, la IA del organizador puede describir por MCP la lógica de un evento o subevento que GESTEK no tiene. Por ejemplo: un formato de torneo raro, una dinámica de puntos o un juego en vivo.
- Esa lógica no se ejecuta sola, porque no usa las mismas entidades. **Llega como ticket a GESTEK** y el equipo la implementa como motor nuevo (ver §10.2 B de la arquitectura: actividad genérica más motores).
- **Por definir:**
  - la herramienta MCP (`solicitar_motor_evento`): descripción, reglas, datos que pide y pantallas;
  - dónde vive el ticket: tabla `solicitudes_motor` y aviso al equipo;
  - cómo se le responde al organizador: estado, tiempo estimado y precio si aplica.

### Fallo encontrado: YouTube no reproduce dentro de una página propia (4-dic)

- **Causa:** la página HTML corre aislada (sandbox sin `allow-same-origin`, sin referer). YouTube exige saber desde qué página lo incrustan y devuelve **Error 153**, que se ve como un recuadro negro. `MARCOS_PERMITIDOS` deja poner el iframe, pero no puede reproducir.
- **Arreglo propuesto:** una acción de puente `GESTEK.video(idYoutube)` para que GESTEK abra el reproductor en su propia página. Eso pide también agregar `https://www.youtube.com` al `frame-src` del `index.html`, porque el `.htaccess` ya lo tiene. Hasta entonces, los videos se abren en YouTube con `GESTEK.externo`.
- **Aparte:** el video del tributo («All Girls Are the Same», Concert Crave) lo tiene bloqueado para incrustar el dueño de los derechos (LatinAutor – UMPG). Solo se puede ver en YouTube, así que en la landing se abre allí.

### Regla para todo lo nuevo (4-dic)

- **El MCP es para desarrollar el evento**, no el código de GESTEK: la página, las actividades, las zonas y el mapa del evento, usando las herramientas. Nunca modifica el código fuente.

**Todo lo que se agrega a la página o al evento tiene que poder hacerse por MCP, no solo desde el panel.** Cada función nueva lleva su herramienta MCP y su entrada en el contrato o en el catálogo de diseño, con su prueba.

Estado al 4-dic:

| Función | Cómo se hace por MCP |
|---|---|
| Landing completa | `guardar_pagina_html` con `pantalla_completa` |
| Diseño por tipo de boleta | `editar_tema_pagina`, `boletas.disenos` |
| Imágenes con nombre | `guardar_imagen_pagina` |
| Plano y silla en la página | `GESTEK.evento.plano` y `registrar` con `espacio` |
| Sillas | `generar_sitios` y `ver_plano` |
| Fecha y boletas | `editar_evento` y `crear_tipo_ticket` |

### Para después (plan de desarrollo, sin fecha)

**Mapa 3D con ruta, «Waze dentro del evento».**

- Con el plano digitalizado se arma un modelo 3D sencillo (extrusión de zonas y paredes).
- Al pasar la boleta en la entrada aparece el mapa. En el recinto hay QR impresos con el texto «¿No sabes dónde ir? Escanea».
- El asistente elige un destino («Plaza de comidas») y el mapa traza la ruta desde donde está: el punto del QR escaneado o el último punto de control.
- Modo «entrar caminando» al estilo Street View, al soltar el muñequito sobre el mapa.
- **Por definir:**
  - ubicación en interiores: el GPS no sirve en recintos cerrados. Para empezar, el QR del punto y los puntos de control del escáner; más adelante, balizas;
  - motor: three.js o MapLibre con capas 3D;
  - generar la malla de caminos a partir del plano.
- Material de referencia: las capturas de FESTECH y FESTECH Espinal, y [festech.co](https://www.festech.co/).

**Entradas y dinero: menos fricción en el registro y la escarapela.**

- **Problema:** para imprimir la escarapela hay que escanear o registrar, y lo que se registra no aparece al momento.
- **Objetivo:**
  1. el registro aparece al instante en la lista de quien atiende, con actualización en vivo y un aviso de «nuevo registro»;
  2. un solo flujo en puerta: escanear o buscar, confirmar e imprimir la escarapela en un toque;
  3. el autorregistro del asistente (QR en la entrada, formulario corto) deja la escarapela lista para imprimir.
- Va con la fase F de pagos y con los fallos 16 a 21 de §8.2 de la arquitectura: el aforo en 0, la conversión del 280 % y las sillas que no se asignan.

**Recogidos en `docs/GESTEK-arquitectura-2026-12.md` §10.2.** El dueño del evento como titular o sociedad, los subeventos de cualquier tipo con motores, el QR de cada actividad que lleva a la experiencia y el QR de la escarapela que muestra el perfil.

## 5quater. Orden de trabajo desde el 4-dic (noche)

1. **Landings en local** (hecho): barra superior legible en FITTCA y Legends; en FITTCA, Honda con la foto real en lugar del dibujo y revisión de contraste (textos naranja oscuro `#B84C06` sobre crema, turquesa oscuro `#017A72` bajo texto blanco, mínimo 4.5:1).
2. **Este plan, en el repositorio** (rama `docs/*` → `develop`).
3. **Formulario de reserva editable por diseño de boleta.** Hoy `boletas.disenos[]` solo cambia la tarjeta de la boleta y la cabecera del modal. Se añade un bloque `formulario` al diseño:
   - colores: fondo, texto, campos, borde, acento y botón;
   - textos: título de la cabecera, texto del botón «Confirmar reserva» y nota bajo el precio;
   - forma: radio de las esquinas, estilo de la cabecera (sólida, imagen o degradado) y si se muestra «¿Ya te registraste antes?»;
   - el orden de los campos sigue siendo el del formulario del evento (los datos se validan en el servidor; es un invariante).
   - Se edita desde el panel (Tema → Diseños de boleta) y por MCP (`editar_tema_pagina`), con su entrada en el contrato y su prueba.
4. **Capturas y PDF de arquitectura** (ver §0).
5. **Publicar FITTCA** cuando el dueño dé el visto bueno.

**Banco local de pruebas** (no se sube): Express en `:3912` con el puente real y los datos del evento copiados de producción; Vite en `:5199` con `VITE_API_URL=http://localhost:5199` y proxy de `/eventos/publicos`. La reserva en el banco es de mentira: no toca producción.

## 6. Cómo se trabaja
- Esta sesión coordina; cada lote va a una sesión de desarrollo (Sonnet) en su propio worktree.
- Ramas `feature/*`/`bugfix/*` desde `develop`, `--no-ff`, PR hacia `develop` y después `develop → main`. Sin firmas de IA.
- Sesiones antiguas de GESTEK (agosto: iFrame, aforos, sondeo, migración, artifact, teleport) quedan obsoletas: su trabajo ya está en `main` o lo recoge este plan. Se pueden archivar.
