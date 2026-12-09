# Cómo leer este documento

Este documento describe **cómo está orquestado GESTEK hoy** (4 de diciembre de 2026), como punto de partida para la reforma. Recorre todas las pantallas, el backend, el modelo de datos y los flujos principales.

**De dónde sale cada dato.**

- El código es el de producción: `origin/main` de los dos repositorios. La primera versión leyó el frontend en `483c90f` y el backend en `c9d15d9`. Esta revisión (4-dic, tarde) llega al frontend `73f75f7` (PR #171) y al backend `2feeb7c` (PR #161), con la landing a pantalla completa, los diseños por boleta y el formulario de reserva editable (sección 13). Las carpetas de trabajo locales iban muy por detrás (580 y 215 commits), así que **no** se leyeron.
- El estado vivo sale de `GET https://api.gestekeventost.dpdns.org/health` (4-dic, 06:58 UTC): commit `c9d15d9`, MySQL responde en 5 ms, banderas `DATOS_PROPIOS=true`, `AUTH_PROPIA=false` y `ARCHIVOS_PROPIOS=false`.
- Las capturas son de `gestekeventost.dpdns.org` a **1920 px de ancho y a página completa**. Las públicas se tomaron sin iniciar sesión; las del panel, en el Chrome del dueño con su cuenta, cosiendo los tramos del scroll de cada pantalla.
- Las secciones 11 a 14 son nuevas: cómo se comunican el frontend y el backend, el flujo de navegación, lo nuevo de diciembre y los hallazgos al recorrer las pantallas.
- El evento *Legends Never Die* se llenó a propósito como evento de ejemplo (zonas, puertas, stands, agenda, batalla, asistentes, check-ins, equipo, tareas, vacantes). Qué se cargó y para qué está en la **sección 10**, junto con los temas abiertos para la nueva arquitectura.

**Convenciones.**

- `E` = `/eventos/:id`.
- «Tablas» son las tablas que el handler toca directamente. Las que tocan los helpers de `lib/*` pueden faltar.
- Lo que no se pudo comprobar va marcado **(no verificado)**.
- Las secciones 1 a 8 salen de leer el código. Lo único que se escribió en la base son los datos de ejemplo de la sección 10.

**Términos que se repiten.** Si es tu primera vez con el sistema, estos son los nombres que vas a ver en casi todas las secciones:

| Término | Qué es |
|---|---|
| Supabase | El servicio externo donde nació GESTEK. Hoy sigue haciendo el login y guardando los archivos. |
| MySQL | La base de datos propia en el servidor de cPanel. Desde que `DATOS_PROPIOS` está encendida, guarda los datos de la aplicación. |
| Banderas | Variables de entorno (`AUTH_PROPIA`, `ARCHIVOS_PROPIOS`, `DATOS_PROPIOS`) que deciden si cada pieza usa Supabase o lo propio. |
| `page_json` | El campo JSON del evento donde se guarda casi toda su configuración: página pública, tema, checkout, mapa, caso de éxito. |
| MCP | El conector que deja a Claude trabajar sobre GESTEK con un juego de herramientas. |
| Gestbot | El asistente de IA dentro del panel. Usa las mismas herramientas que el MCP. |
| Pasarela | El servicio de cobro (Mercado Pago o Wompi) que cada organizador conecta con su propia cuenta. |
| Webhook | El aviso que la pasarela le manda al backend cuando un pago cambia de estado. |

# 1. Vista general

## 1.1 Piezas y dónde viven

```mermaid
flowchart LR
  subgraph Cliente["Navegador / PWA"]
    FE["Frontend React + Vite<br/>gestekeventost.dpdns.org"]
    SW["Service worker<br/>cola offline del escaner"]
  end
  subgraph cPanel["Servidor cPanel"]
    API["API Express 5<br/>api.gestekeventost.dpdns.org<br/>Passenger + app.js"]
    CRON["Trabajos de cron<br/>recordatorios, cola, aforo"]
    DB[("MySQL<br/>bases auth y datos")]
    SMTP["Buzones SMTP<br/>de plataforma"]
  end
  subgraph Externos["Servicios externos"]
    SB["Supabase<br/>Auth + Storage"]
    PAY["Mercado Pago / Wompi<br/>cuenta de cada organizador"]
    IA["Groq / Gemini / Anthropic"]
    G["Google OAuth + Calendar"]
    TS["Cloudflare Turnstile"]
    SEN["Sentry"]
  end
  CL["Claude<br/>cliente MCP"]
  FE -->|"HTTPS JSON + Bearer"| API
  FE -->|"login y subida de archivos"| SB
  API -->|"DATOS_PROPIOS=true"| DB
  API -->|"valida el token"| SB
  API --> PAY
  PAY -->|"webhooks"| API
  API --> IA
  API --> SMTP
  API --> SEN
  FE --> TS
  CRON --> DB
  CRON --> SMTP
  CL -->|"POST /mcp OAuth 2.1"| API
  FE --> G
```

| Capa | Tecnología | Cómo se despliega |
|---|---|---|
| Frontend | React 18 + Vite, React Router, Tailwind, `vite-plugin-pwa` | Build estático servido por cPanel (`.htaccess`). Variables `VITE_*` en `.env.production`: `VITE_AUTH_PROPIA=false`, `VITE_SUPABASE_URL`, `VITE_API_URL`. |
| API | Node 22, Express 5, `mysql2`, `jsonwebtoken`, `nodemailer`, `web-push`, `@anthropic-ai/sdk`, `@supabase/supabase-js` | cPanel → Setup Node.js App, archivo de arranque `app.js` (Passenger). `.cpanel.yml` escribe `COMMIT.txt`, hace `npm ci --omit=dev` y reinicia. El despliegue es manual: CI solo pasa las pruebas. |
| Datos | MySQL 8 / MariaDB con dos bases lógicas: `auth` (identidad) y `datos` (todo lo demás) | Esquema volcado de Postgres más parches `db/migraciones/001…011`. |
| Tareas programadas | Trabajos de cron de cPanel que llaman a `scripts/cron-*.js` | El `node-cron` interno solo corre con `index.js` directo, nunca bajo Passenger. |

## 1.2 Las tres banderas de la migración fuera de Supabase

| Bandera | Qué cambia exactamente | Producción (4-dic) |
|---|---|---|
| `DATOS_PROPIOS` | `lib/supabase.js` es una sola línea: con la bandera exporta `core/db/postgrest.js`, un adaptador que habla el «idioma PostgREST» (`from().select().eq()…`, embebidos y 14 `rpc()` reimplementadas) sobre MySQL. Así, las ~1.150 llamadas `supabase.from(...)` de ~95 archivos van a la base `datos` sin tocar las rutas. También cambia `lib/contadores.js` y `modules/perfiles`. | **Encendida** |
| `AUTH_PROPIA` | Monta `/auth` (`modules/auth`: usuarios, Google, sesiones con rotación, recuperación, freno por cuenta). `middleware/auth.js` prueba primero el JWT propio y, si no valida, cae a `supabase.auth.getUser()`. Exige `JWT_SECRET` en producción. El frontend tiene su gemela, `VITE_AUTH_PROPIA`, y las dos se mueven a la vez. | **Apagada**: el login sigue en Supabase |
| `ARCHIVOS_PROPIOS` | Monta `/archivos` (`modules/archivos`: disco fuera del código, tipos por magic bytes, cuota de 50 MB por cuenta, enlaces firmados). Solo acepta sesiones **propias**, así que depende de `AUTH_PROPIA`. Gemela en el frontend: `VITE_ARCHIVOS_PROPIOS`. | **Apagada**: el navegador sube directo a Supabase Storage |

Esto produce un estado híbrido. **La identidad y los archivos siguen en Supabase; los datos ya están en MySQL.** Cuando una cuenta de Supabase entra por primera vez, `modules/perfiles.asegurar()` copia su fila `profiles` a MySQL, porque el disparador de Postgres ya no corre.

## 1.3 Cómo está construido el frontend

| Carpeta (`src/`) | Archivos | Líneas | Qué contiene |
|---|---|---|---|
| `pages/` | 165 | ~57.500 | Pantallas. Las grandes concentran estado, llamadas y vista en un solo archivo: `EventoPublicoPage` 2.358, `CheckinTab` 1.446, `EventWorkspace` 985, `ChatTab` 810 |
| `components/` | 110 | ~13.200 | Layout, UI genérica, widgets de Inicio, agente, aforo, público |
| `lib/` | 76 | ~10.000 | Lógica de cliente: sesión, permisos (copia a mano del catálogo del backend), tema, embed, cola offline, PDF de la boleta |
| `api/` | 32 | ~1.200 | Un archivo por dominio sobre axios (`client.js`); cada función es una URL |
| `context/`, `hooks/` | 11 | ~1.150 | `AuthContext`, `Toast`, `I18n`, `Tema`; widgets, push, accesos directos |

No hay librería de estado global ni caché de datos (React Query o similar). Cada pantalla pide sus datos al montarse y algunas sondean cada pocos segundos. Los estilos son Tailwind con variables de marca (`--brand-*`) que el tema de cada evento sobrescribe.

# 2. Mapa de rutas del frontend

El router está en `src/App.jsx`. Usa dos guardas:

- **`PrivateRoute`**: sin token te manda a `/login`; con el perfil incompleto, a `/completar-perfil`.
- **`PublicOnlyRoute`**: si ya entraste, te manda a tu pantalla inicial (por defecto `/inicio`).

```mermaid
flowchart TB
  R["App.jsx"] --> PUB["PublicLayout<br/>marketing + evento en marca blanca"]
  R --> SUELTAS["Sin layout"]
  R --> PRIV["PrivateRoute"]
  PUB --> MK["/ /como-funciona /producto /precios /faq<br/>/privacidad /terminos /cotizar"]
  PUB --> CASOS["/casos /casos/:slug"]
  PUB --> EXP["/explorar"]
  PUB --> EV["/explorar/:slug<br/>+ agenda torneo torneos ranking mapa legal<br/>rueda rueda/inscribirse networking conectar invitacion"]
  PUB --> COD["Portales con codigo de boleta<br/>/mi-ticket/:codigo /acreditar/:codigo<br/>/expositor/:codigo /equipo/:codigo /p/:codigo /verificar"]
  PUB --> OA["/conectar/autorizar<br/>consentimiento OAuth de Claude"]
  SUELTAS --> EMB["/embed/:slug/:seccion<br/>/vista-previa/:token"]
  SUELTAS --> AUTH["/login /register /recuperar<br/>/restablecer /confirmar"]
  PRIV --> CP["/completar-perfil"]
  PRIV --> WS["/eventos/:id<br/>Workspace del evento, sidebar propio"]
  PRIV --> APP["AppLayout"]
  APP --> A1["/inicio /eventos /eventos/nuevo /eventos/:id/editar"]
  APP --> A2["/mi-espacio /ajustes /mis-boletas"]
  APP --> A3["/gestbot /chat /notificaciones /recompensas"]
  APP --> A4["/app/explorar /app/explorar/:slug"]
```

| Grupo | Rutas | Quién |
|---|---|---|
| Marketing | `/`, `/como-funciona`, `/producto`, `/precios`, `/faq`, `/privacidad`, `/terminos`, `/cotizar`, `/casos`, `/casos/:slug` | Cualquier visitante. `/` redirige al panel si ya tienes sesión. |
| Vitrina | `/explorar` (eventos y vacantes con `?ver=vacantes`) | Cualquiera |
| Evento público | `/explorar/:slug` y sus subrutas | Público, con o sin cuenta. `/networking` exige sesión y boleta. |
| Portales con código | `/mi-ticket/:codigo`, `/acreditar/:codigo`, `/expositor/:codigo`, `/equipo/:codigo`, `/p/:codigo`, `/verificar[/:codigo]` | Quien tiene el código de su boleta, sin cuenta |
| Embebidos | `/embed/:slug/:seccion`, `/vista-previa/:token` | Webs de terceros (iframe) y el dueño revisando un borrador |
| Acceso | `/login`, `/register`, `/recuperar`, `/restablecer`, `/confirmar`, `/completar-perfil`, `/conectar/autorizar` | Cuentas |
| Panel | `/inicio`, `/eventos…`, `/mi-espacio`, `/ajustes`, `/mis-boletas`, `/gestbot`, `/chat`, `/notificaciones`, `/recompensas`, `/app/explorar…` | Con sesión |
| Workspace | `/eventos/:id?s=<sección>&t=<pestaña>` | Dueño y equipo, según permisos |
| Redirecciones | `/acceder`→`/login`; `/dashboard`→`/inicio`; `/mi-trabajo`→`/mi-espacio`; `/configuracion`→`/ajustes`; `/vacantes`→`/app/explorar?ver=vacantes`; `/mis-postulaciones`→`/mi-espacio?tab=postulaciones`; `*`→`/` | — |

> **No existen** rutas `/soporte` ni `/admin`. «Soporte GESTEK» no es una pantalla: es una lista de UUID en la variable de entorno `GESTEK_SOPORTE_USUARIOS`. Esas cuentas pueden editar cualquier evento y son las únicas que publican casos de éxito (sección Configuración → General del workspace).

# 3. Pantallas públicas

## 3.1 Marketing

| Pantalla | Para qué sirve | Qué llama | Tablas |
|---|---|---|---|
| `/` `LandingHomePage` (+ `landing/*`) | Portada: hero con el video del bot, cadena 3D de casos, franja de confianza, FAQ corta y llamadas a registrarse o cotizar | `GET /eventos/publicos/casos`; `/video-bot.json` (archivo estático) | `eventos` |
| `/como-funciona`, `/producto`, `/precios`, `/faq` | Contenido estático traducible (ES/EN) | — | — |
| `/privacidad`, `/terminos` | Documentos legales de GESTEK (sin traducir) | — | — |
| `/casos` `CasosPage` | Vitrina de eventos realizados con cifras agregadas | `GET /eventos/publicos/casos` | `eventos`, `tickets` (métricas) |
| `/casos/:slug` `CasoExitoPage` | Caso inmersivo con escena 3D | `GET /eventos/publicos/casos/:slug` | `eventos`, `tickets`, conteos |
| `/cotizar` `CotizarPage` | Asistente de 3 pasos «Cotiza tu evento» | `POST /publico/cotizacion`: sin tabla, envía un correo a `COTIZACIONES_EMAIL`, límite de 5 por hora e IP | — |

![Portada](img-arquitectura/01-inicio.png)

![Casos de éxito](img-arquitectura/05-casos.png)

## 3.2 Acceso

| Pantalla | Para qué sirve | Qué hace |
|---|---|---|
| `/login`, `/register` `AuthPage` | Entrar o crear cuenta (organizador o asistente), con 3 pasos de registro y foto opcional | Hoy van **directo a Supabase Auth** desde el navegador (`signInWithPassword`, `signUp` con redirección a `/confirmar`, Google con redirección a `/inicio`). Antes llama a `POST /eventos/publicos/invitacion-pendiente` (`event_members`) para saber si el correo tenía una invitación. Después, `POST /eventos/vincular-invitaciones` activa esas invitaciones. |
| `/recuperar`, `/restablecer`, `/confirmar` | Recuperar la contraseña y confirmar el correo | Supabase hoy. Con `AUTH_PROPIA` irían a `POST /auth/recuperar`, `/restablecer` y `/confirmar` (`usuarios`, `tokens_un_uso`). |
| `/completar-perfil` | Datos que faltan tras entrar con Google | Escribe en dos sitios: `auth.updateUser` (metadata de Supabase) y `PATCH /me` (`profiles` en MySQL) |
| `/conectar/autorizar` `AutorizarPage` | Consentimiento OAuth cuando conectas Claude | Lee los parámetros que deja `GET /oauth/authorize`; te deja marcar alcances (`leer` fijo, `pagina` por defecto; `montar`, `publicar` y `dinero` opcionales) → `POST /oauth/aprobar` (`oauth_clients`, `oauth_codes`) → vuelve a Claude |

![Login](img-arquitectura/06-login.png)

**Cómo se resuelve la sesión en el frontend.**

1. `src/lib/sesion.js` elige el cliente: `auth = VITE_AUTH_PROPIA ? authPropia : supabase.auth`.
2. `AuthContext` expone `token`, `usuario` (mapeado de `user_metadata`), `hasPermiso` y `modoActivo`.
3. `api/client.js` (axios) añade `Authorization: Bearer` a cada petición. Ante un 401 con token cierra la sesión y manda a `/login`.

## 3.3 Explorar y la página del evento

| Pantalla | Para qué sirve | Qué llama → tablas |
|---|---|---|
| `/explorar` `ExplorarPage` | Catálogo de eventos publicados (búsqueda, categoría, ciudad) y bolsa de vacantes | `GET /eventos/publicos?limit=60` → `eventos`, `categorias`, `ticket_types`, `tickets`; `GET /vacantes` → `vacantes` |
| `/explorar/:slug` `EventoPublicoPage` (2.358 líneas) | Landing del evento y checkout: tema, bloques o lienzo libre, boletas, modal de compra, confirmación con QR y PDF | `GET /eventos/publicos/slug/:slug` (`eventos`, `ticket_types`, `profiles` del dueño para saber si cobra por MP o Wompi, `agenda_sessions`, `networking_expositores`, `torneos`; registra la visita en `event_views`). Además `…/pagina-datos` y `…/pagina-html/:pagina` (página HTML propia en un iframe sandbox), `…/legal`, `…/sesiones`, `…/mapa` + `retener`/`soltar` (plano de venta), `…/promocion/validar`, `…/reservar`, `…/comprar`, `…/comprar-wompi`, `…/waitlist` |
| `/explorar/:slug/agenda` `AgendaPublicaPage` | «Espacio del evento»: calendario de sesiones, favoritos e inscripción con el código de boleta | `GET …/slug/:slug/agenda` (`agenda_sessions`, `event_form_fields`); favoritos `/eventos/:id/agenda/favoritos` (`agenda_favoritos`); inscripción `…/sesiones/:id/inscribir` (`sesion_inscripciones`) |
| `/explorar/:slug/torneo`, `/torneos`, `/ranking` | Llaves, campeones y ranking de expositores (solo lectura) | `…/torneo`, `…/torneos/:id`, `…/torneos-resumen`, `…/ranking` → `torneos*`, `ticket_interacciones`, `networking_expositores` |
| `/explorar/:slug/rueda`, `/rueda/inscribirse` | Rueda de negocios pública e inscripción con el código de boleta | `…/rueda`, `…/rueda/inscribir`, `/eventos/publicos/expositor/:codigo/citas` → `networking_*` |
| `/explorar/:slug/networking` | La rueda «por dentro» (exige sesión y boleta) | `/eventos/:id/networking/*` → `networking_citas`, `networking_horarios` |
| `/explorar/:slug/conectar`, `/p/:codigo` | Escanear la escarapela de otro asistente para guardar su contacto | `POST …/conectar`, `GET/PUT /eventos/publicos/contacto/:codigo` → `tickets`, `ticket_puestos` |
| `/explorar/:slug/mapa`, `/legal`, `/invitacion` | Plano del evento, términos del evento y entradas privadas de un invitado | `page_json.mapa`; `…/legal` (`evento_legal`); `…/invitaciones?inv=` |
| `/embed/:slug/:seccion` | Una sección suelta (registro, agenda, torneo, ranking, boletas…) para incrustar en otra web, comunicada con `postMessage` | Las mismas lecturas; el servidor devuelve solo ese bloque |
| `/vista-previa/:token` | Borrador de la página hecha por IA (enlace firmado de 30 min, atado al hash) | `GET /eventos/publicos/pagina-html/borrador/:token[/datos]` → `paginas_html` |

![Página pública de un evento (Legends Never Die)](img-arquitectura/03-evento.png)

![Espacio del evento](img-arquitectura/04-espacio.png)

> **Lo que se ve hoy en la página de Legends Never Die** (capturas del dueño, 4-dic). Estos son los puntos de partida de la reforma («Lienzo total»):
>
> - La barra sigue siendo la de siempre (Explorar eventos · Mi panel · Espacio del evento · Torneo · Compartir), porque al evento no se le ha aplicado ningún tema.
> - La tarjeta «Boletas disponibles» sale duplicada y sin diseño.
> - El modal de compra dice «¿TIENÉS UN CÓDIGO?», en voseo.
> - El mismo modal avisa «No quedan sitios libres» aunque el plano de venta no tenga espacios configurados.
> - Al final del modal aparece «El organizador aún no configuró un método de pago online» porque el dueño no tiene Mercado Pago ni Wompi en `profiles`.

## 3.4 Portales con código de boleta (sin cuenta)

| Pantalla | Para qué sirve | Qué llama → tablas |
|---|---|---|
| `/mi-ticket/:codigo` | La boleta: estado, QR, wallet, PDF, puntos, formulario pendiente, «terminar pago» y enlaces al portal que corresponda | `GET /eventos/publicos/ticket/:codigo` (`tickets`, `sesion_inscripciones`, `points_log`, `canjes`…); `POST …/formulario`; `POST …/reanudar-pago` (`payment_transactions`) |
| `/verificar[/:codigo]` | ¿Esta boleta es real? Para quien la compra a un tercero: muestra el nombre enmascarado y no enseña el QR | `GET /eventos/publicos/verificar/:codigo` |
| `/acreditar/:codigo` | El anfitrión de una mesa o stand pone los nombres de quienes entran con su boleta y puede sustituirlos | `GET/PATCH /acreditar/:codigo…` → `ticket_puestos`, `puesto_transferencias`. La foto va a `/archivos`, que solo existe con `ARCHIVOS_PROPIOS`, así que **hoy no funciona en producción**. |
| `/expositor/:codigo` | Portal del stand: ficha, dar puntos, contactos, premios y canje, franjas | `/eventos/publicos/expositor/:codigo/*` → `networking_expositores`, `ticket_interacciones`, `recompensas`, `canjes` |
| `/equipo/:codigo` | Portal del capitán de un equipo de torneo | `GET …/equipo/:codigo/panel`, `PUT …/ficha` → `torneo_equipos` |

# 4. Panel del organizador

## 4.1 Pantallas globales

| Pantalla | Para qué sirve | Qué llama → tablas |
|---|---|---|
| `AppLayout` | Sidebar (Inicio, Eventos, Explorar, Mi Espacio, Ajustes), barra superior con campana de notificaciones, paleta de comandos y acompañante Gestbot | `GET /eventos`; `GET/PATCH/DELETE /me/notificaciones…` → `notificaciones` |
| `/inicio` | Centro de operaciones con widgets configurables. La disposición se guarda en `localStorage`. Vista de organizador o de colaborador. | `GET /eventos` (`event_members`, `eventos`), `/me/notificaciones`, `/me/solicitudes` (`event_requests`) |
| `/eventos` | Mis eventos (cuadrícula, lista, calendario), favoritos, duplicar, publicar, archivar, borrar | `GET /eventos`, `GET /categorias`, `POST E/duplicar`, `POST E/estado` (`publicar_evento`), `DELETE E` (solo el dueño) |
| `/eventos/nuevo` | Asistente de 4 pasos, con borrador generado por IA opcional y plantillas | `POST /me/agente/generar-evento` (no crea nada); `POST /eventos` (`owner_id` = tú); imágenes → Supabase Storage |
| `/eventos/:id/editar` | Formulario plano con todos los campos | `GET E`, `PATCH E` |
| `/mi-espacio` | Escritorio personal: panel de widgets, eventos donde colaboras, perfil de talento, postulaciones, perfil de organizador, mis stands | `/me/expositor`, `/me/equipo/eventos`, `/me/talento`, `/me/postulaciones`, `/me/organizador/reputacion`, `/me/loyalty/empleado`, `/me/boletas` |
| `/ajustes` | Mi perfil, Organización, Espacio de trabajo, Conexiones y Preferencias (ver 4.3) | — |
| `/mis-boletas` | Las entradas que tienes como asistente y su transferencia | `GET /me/boletas`, `POST /me/boletas/:id/transferir` |
| `/gestbot` | Asistente de IA con las mismas herramientas que el MCP. Las conversaciones se guardan solo en `localStorage`. | `GET /me/agente/estado`, `POST /me/agente/chat` |
| `/chat` | Abre el chat de cada uno de tus eventos | `GET /eventos` + la pestaña Chats |
| `/notificaciones`, `/recompensas` | Activar push y recordatorios; catálogo de premios canjeables | `/push/vapid-key`, `/me/push/*` (`push_subscriptions`); `/me/recompensas`, `/me/canjes` |

## 4.2 Workspace del evento: `/eventos/:id`

El archivo es `pages/events/workspace/EventWorkspace.jsx`. Al abrirlo carga `GET E`, que devuelve el evento, `soyOwner`, `permisos` y `mi_rol_id`.

- **Visibilidad de cada pestaña.** El dueño, o quien tiene el permiso `*`, lo ve todo. Con `perm: null` la ve todo el equipo. Con `__solo_owner__` solo el dueño y el co-dueño.
- **Sin conexión.** Si la API no responde, el workspace usa la copia local (`lib/eventoEnCache.js`) y muestra solo la pestaña **Escanear**.
- **Guardado.** Casi toda la configuración se guarda con `PATCH /eventos/:id`. El servidor solo acepta columnas de una lista blanca, mezcla `page_json` clave por clave y recorta lo que tu permiso no puede escribir (`lib/quePuedeEditar.js`).

```mermaid
flowchart LR
  W["Workspace /eventos/:id"] --> S1["Resumen<br/>Resumen, Analytics, Reporte"]
  W --> S2["Tu pagina<br/>Landing, Publicacion, Formularios, Marca, SEO"]
  W --> S3["Actividades<br/>Calendario, Torneos, Rueda, Speakers, Ranking"]
  W --> S4["Zonas<br/>Zonas, Mapa, Aforo, Stands, Accesos"]
  W --> S5["Entradas y dinero<br/>Boletas, Lo que incluye, Plano, Checkout,<br/>Promociones, Pagos, Dinero, Facturacion"]
  W --> S6["Asistentes<br/>Clientes, Escanear, Acreditacion,<br/>Quien entra, Invitaciones, Ingresos por hora"]
  W --> S7["Equipo y tareas<br/>Equipo, Tareas, Vacantes, Sugerencias, Documentos"]
  W --> S8["Mensajes<br/>Chats, Anuncios, Emails"]
  W --> S9["Configuracion solo dueño<br/>General, Integraciones, Automatizaciones"]
```

### Resumen

| Pestaña | Para qué sirve | Permiso | Endpoints → tablas |
|---|---|---|---|
| Resumen | KPIs, actividad, mis tareas, calendario, equipo y atajos | equipo | `E/tareas` (`tareas`), `E/auditoria` (`audit_log`), `E/sessions` (`agenda_sessions`), `E/equipo` (`event_members`, `profiles`) |
| Analytics | Visitas, conversión, ventas, inscripciones | `ver_analytics` | `GET E/analytics` → `event_views`, `tickets`, `sesion_inscripciones`, `torneos` |
| Reporte | Hoja post-evento imprimible | `ver_analytics` | analytics + `E/expositores/ranking` + `E/vacantes` + `E/clientes` |

### Tu página

| Pestaña | Para qué sirve | Permiso | Endpoints → tablas |
|---|---|---|---|
| Landing | Editor de la página pública, en tres modos: **vista previa**, **editor visual** (`ExperienceBuilder`: bloques, lienzo libre, animaciones) y **modo desarrollador**. El modo desarrollador reúne la página HTML hecha por IA, los datos JSON y el tema. Aquí aparece **«Tu agente pidió publicar»**, donde confirmas o rechazas lo que pide un agente. | `editar_pagina_publica` (publicar: `publicar_evento`) | `PATCH E` (`paginas`, `navbar`, `branding`); `E/pagina/{prompt,datos,validar}`; `E/paginas/:pid/html/{borrador,vista-previa,publicar,versiones,pendiente[/confirmar\|/rechazar]}` → `paginas_html`; `E/tema[/validar\|/borrador\|/publicar\|/pendiente/*]` → `eventos.page_json.tema*` |
| Publicación | A dónde lleva el enlace público: página GESTEK, web propia o web propia con secciones embebidas. Botones de registro con código de origen y snippets de iframe/widget. | `editar_pagina_publica` | `PATCH E` (`modo_publico`, `url_externa`, `page_json.botones`); `E/origenes` |
| Formularios | Campos del formulario de compra (módulos, condicionales) y padrón previo | `editar_evento` | `GET/PUT E/formulario` (`event_form_fields`); `E/padron*` (`padron_previo`) |
| Marca | Logo, colores, tipografía, radios | `editar_pagina_publica` | `PATCH E` (`branding`) |
| SEO | Título, descripción, imagen para compartir | `editar_pagina_publica` | `PATCH E` (`page_json.seo`) |

### Actividades

| Pestaña | Para qué sirve | Endpoints → tablas |
|---|---|---|
| Calendario / Speakers | Sub-eventos con tipos y colores; vistas lista, día, semana, mes y salas; inscritos y participación | `E/sessions`, `E/speakers`, `E/sesiones/:sid/{inscripciones,formulario}`, `E/sesiones/participacion` → `agenda_sessions`, `speakers`, `sesion_inscripciones` |
| Torneos | Eliminación, liga, grupos; equipos (también desde boletas), fixture, resultados, jurado con criterios y rondas | `E/torneo*`, `E/torneos*`, `E/torneo-categorias` → `torneos`, `torneo_equipos`, `torneo_partidos`, `torneo_categorias`, `torneo_jurados/criterios/rondas/calificaciones` |
| Rueda de negocios | Solo si `networking_activo`. Mesas, franjas, parrilla de citas, importación masiva, informe. | `E/networking/*` → `networking_expositores`, `networking_horarios`, `networking_citas` |
| Ranking | Puntos del equipo y ranking de expositores | `E/ranking-equipo` (`points_log`), `E/expositores/ranking` |

### Zonas

| Pestaña | Para qué sirve | Endpoints → tablas |
|---|---|---|
| Zonas | Zonas con cupo: sub-eventos, stands y quién está dentro | `PATCH E` (`page_json.zonas`, tabla `zonas`), `GET E/mapa/vivo` |
| Mapa | Plano con marcadores (expositor, sub-evento, zona viva, puerta) | `PATCH E` (`page_json.mapa`), `GET E/zonas/aforo` |
| Aforo | Sala de control: ocupación por zona, entradas y salidas manuales, «limpiar» (escribe un corte, no borra), reporte | `E/zonas/{aforo,movimiento,limpiar,reporte-manual,reporte}` → `ticket_movimientos`, `zona_cortes`, `evento_alertas` |
| Stands | Directorio, pasaporte, motivos de puntos, bolsa de puntos | `E/expositores*`, `E/motivos`, `E/interacciones` → `networking_expositores`, `evento_motivos`, `evento_bolsa_puntos`, `ticket_interacciones` |
| Accesos | Puertas, qué boletas admite cada una, quién las atiende, alertas, rechazos | `PATCH E` (`page_json.accesos`), `E/alertas`, `E/puerta/rechazos` → `evento_alertas`, `puerta_rechazos` |

### Entradas y dinero

| Pestaña | Para qué sirve | Endpoints → tablas |
|---|---|---|
| Boletas | Tipos de boleta: precio, cupo, vigencia, privadas, acceso por puerta, equipos de torneo | `E/tickets*` → `ticket_types`, `acceso_tipos_boleta` |
| Lo que incluye | Derechos (almuerzo, kit, parqueadero) con ventanas horarias y consumos | `E/derechos*`, `E/ventanas/:id`, `E/consumos/:id` → `derechos`, `derecho_ventanas`, `derecho_consumos` |
| Plano de venta | Espacios (mesa, palco, silla), localidades, plantilla de concierto, recintos guardados | `E/espacios*`, `/recintos` → `espacios`, `espacio_reservas`, `ticket_type_espacios`, `recintos` |
| Proceso de compra | Pasos del checkout, mensajes, redirección, términos del evento | `PATCH E` (`page_json.checkout`), `E/legal` (`evento_legal`) |
| Promociones | Cupones en % o monto, límites, vigencia | `E/promociones*` → `promociones` |
| Pagos | Pago manual (llave, QR, instrucciones) y conexión de Mercado Pago y Wompi **de la cuenta** | `PATCH E` (`pago_*`); `/me/mercadopago/*`, `/me/wompi*` → `profiles` (`mp_*`, `wompi_*`) |
| Dinero / Facturación | Cuánto entró, pendiente, reembolsos; historial y CSV | `GET E/dinero` (`tickets`, `payment_transactions`), `E/clientes` |

### Asistentes

| Pestaña | Para qué sirve | Endpoints → tablas |
|---|---|---|
| Clientes | Boletas y compradores: filtros, estado, reembolso, reenvío, importar y exportar, archivos privados | `E/clientes*` → `tickets`, `event_form_fields`, `ticket_types` |
| **Escanear** | El escáner de puerta (PWA), con seis modos: check-in, reingreso, sub-evento, puntos, canjear y entregar. Cola sin conexión. | `POST E/checkin`, `E/reingreso`, `E/sesiones/:sid/asistencia`, `E/consumo`, `E/interacciones`, `E/canje` (flujo 6.3) |
| Acreditación | Escarapela imprimible, carné digital y etiquetadora térmica | `PATCH E` (`page_json.wallet/puntos/tarjeta_contacto/piezas`), `E/clientes/escarapelas-impresas` |
| Quién entra | Personas por boleta (mesas, cuadrillas): autorizar, revocar, quién está dentro | `E/acreditados*` → `ticket_puestos`, `ticket_movimientos` |
| Invitaciones | Padrón, entradas privadas y lista de espera | `E/waitlist*` → `event_waitlist` |
| Ingresos por hora | Curva de llegadas, calculada en el navegador | `E/clientes` |

### Equipo, Mensajes y Configuración

| Pestaña | Para qué sirve | Endpoints → tablas |
|---|---|---|
| Equipo y roles | Roles con permisos (catálogo de 33), invitar por correo, cambiar rol, auditoría | `E/roles*`, `E/equipo*`, `E/auditoria` → `event_roles`, `event_members`, `audit_log` |
| Tareas | Lista o kanban, asignación a persona o rol, comentarios, puntos | `E/tareas*` → `tareas`, `tarea_log`, `points_log` |
| Vacantes | Publicar vacantes, pipeline, entrevista, contratar (comisión del 5 %), reseñas | `E/vacantes*`, `E/talento` → `vacantes`, `postulaciones`, `cobros_vacantes`, `perfil_talento` |
| Sugerencias / Documentos | Buzón del equipo; contratos y riders | `E/solicitudes` (`event_requests`); `page_json.documentos` + Storage |
| Chats | Canales y mensajes directos del evento, por sondeo (sin tiempo real) | `E/chat/*` → `chat_channels`, `chat_messages`, `chat_channel_prefs` |
| Anuncios | Push masivo a los asistentes | `POST E/push/broadcast`, `GET E/anuncios` → `push_subscriptions`, `evento_anuncios` |
| Emails | Plantillas por tipo, prueba, envío a segmentos, buzón SMTP propio, cola | `E/emails*`, `E/emails/smtp` → `evento_email_plantillas`, `evento_email_envios`, `evento_smtp`, `email_cola` |
| Config. General | Nombre, slug, estado, plantilla, rueda de negocios. **Solo soporte:** editor del caso de éxito. | `PATCH E`; `PUT E/caso-exito` |
| Integraciones / Automatizaciones | Google Calendar de la cuenta; reglas «cuando X, haz Y» (check-in y aforo lleno) | `/me/google*`; `page_json.automatizaciones` |

## 4.3 Ajustes de la cuenta: `/ajustes`

| Apartado | Para qué sirve | Endpoints → tablas |
|---|---|---|
| Mi perfil | Nombre, teléfono, foto, contraseña, cerrar todas las sesiones, logros, **tokens API** `gtk_live_` y **webhooks** salientes (`ticket.pagado`, `checkin.realizado`, `evento.publicado`) | **Escribe `profiles` directo en Supabase desde el navegador** (`SettingsPage.jsx`), saltándose el backend. `/me/integraciones/tokens` (`api_tokens`), `/me/integraciones/webhooks` (`webhooks`, `webhook_deliveries`) |
| Organización | Equipos agregados de tus eventos y marca de la cuenta | `GET /eventos` + `E/equipo` |
| Conexiones | Mercado Pago y Wompi; **tu llave de IA** (Anthropic, cifrada); **GESTEK dentro de Claude** (MCP: URL, conexiones activas, cortar) | `/me/conexiones/ia` (`organizador_conexiones`), `/me/conexiones/mcp` (`oauth_tokens`) |
| Preferencias | Tema, idioma, notificaciones push | Local + `/me/push/*` |

## 4.4 PWA y escáner

- **Service worker** (`src/sw.js` con `injectManifest`). Hace tres cosas:
  - Precache del build y `NavigationRoute`, para que la app abra sin red.
  - Actualización solo cuando la persona pulsa «Actualizar». Así no cambia el paquete a mitad de una cola de escaneos.
  - Eventos `push` y `notificationclick`.

  Ojo: queda un `public/sw.js` antiguo que solo hace push. **(no verificado: cuál de los dos sirve producción en `/sw.js`)**
- **Manifest.** Se llama «GESTEK Event OS», `start_url: /dashboard` y tiene atajos a crear evento y a mis eventos.
- **Escáner** (`QrScanner.jsx`, con `html5-qrcode`). Lo usan Escanear, `/conectar` y el portal del expositor. `lib/qrEscaneado.js` reconoce tres formatos de QR: el JWT firmado, la URL `/mi-ticket/…` y el código corto de la etiquetadora.
- **Cola sin conexión** (`lib/checkinOffline.js`, en `localStorage`).
  - Guarda ingresos, asistencias a sub-eventos y entregas, cada uno con la hora real.
  - Se sincroniza al volver la red y cada 30 s.
  - El reingreso **no** se encola: el orden de entradas y salidas decide el aforo.
- **La boleta del asistente (`/mi-ticket`) necesita red.** No tiene caché propia.

# 5. Backend

## 5.0 Cómo está construido por dentro

El backend es **un solo proceso Express**: un monolito sin capa de servicios formal. Mezcla tres generaciones de código:

1. **`routes/*.js`**, la generación original. Cada archivo es un router de Express, y los handlers llevan dentro casi toda la lógica: validación, permisos, consultas y efectos (correo, webhooks, puntos).
2. **`lib/*.js`**, 112 archivos de funciones sueltas. Son la «capa de servicio» de hecho, sin un patrón común. Algunos son servicios completos (`paginaHtmlServicio`, `temaServicio`, `confirmarTicket`, `agente`) y otros son utilidades de una función (`slug`, `mismoValor`).
3. **`core/` y `modules/`**, la generación nueva, de la migración. `core` aporta configuración, base de datos, permisos y censo de rutas. `modules` son módulos con carpeta propia (`rutas → servicio → repositorio`), pero solo los de identidad y archivos siguen ese patrón completo.

```mermaid
flowchart TB
  subgraph Entrada["Entrada HTTP"]
    APPJS["app.js Passenger"] --> IDX["index.js<br/>middleware global, montaje de 47 routers"]
  end
  subgraph Rutas["routes/ 46 archivos, 21.400 lineas"]
    R1["eventos.publicos.js 2.942"]
    R2["clientes.js 2.282"]
    R3["networking.js 1.684"]
    R4["eventos.js 1.316"]
    R5["... 42 mas"]
  end
  subgraph Lib["lib/ 112 archivos, 23.300 lineas"]
    L1["agente.js 4.444<br/>93 herramientas IA y MCP"]
    L2["paginaHtml, temaPagina, bloquesLanding"]
    L3["email, emailPlantillas, colaCorreo"]
    L4["confirmarTicket, precioTicket, qr, credenciales"]
    L5["acceso.js permisos viejos con cache 30 s"]
  end
  subgraph Core["core/ y modules/"]
    C1["core/permisos exige, puede, inventario"]
    C2["core/config banderas"]
    C3["core/db/postgrest.js<br/>adaptador PostgREST sobre MySQL"]
    C4["core/db/mysql.js pools auth y datos"]
    M1["modules/auth y modules/archivos<br/>rutas, servicio, repositorio"]
    M2["modules contadores, espacios, promociones,<br/>perfiles, recordatorios, aforo, oauth, eventos"]
  end
  FACH["lib/supabase.js<br/>fachada: Supabase o MySQL segun DATOS_PROPIOS"]
  IDX --> Rutas
  Rutas --> Lib
  Rutas --> C1
  Rutas --> FACH
  Lib --> FACH
  FACH --> C3
  C3 --> C4
  M1 --> C4
  M2 --> FACH
  C4 --> DB[("MySQL")]
  FACH -. "auth y storage" .-> SB["Supabase"]
```

| Carpeta | Archivos | Líneas | Qué contiene |
|---|---|---|---|
| `routes/` | 46 | ~21.400 | Routers HTTP con la lógica de negocio dentro |
| `lib/` | 112 | ~23.300 | Servicios y utilidades. `agente.js` solo ocupa 4.444 líneas. |
| `modules/` | 24 | ~4.000 | Módulos nuevos: auth, archivos, contadores, espacios, promociones, perfiles, recordatorios, aforo, oauth y eventos |
| `core/` | 7 | ~2.750 | Configuración, pools MySQL, adaptador PostgREST (1.689 líneas), permisos, censo de rutas |
| `middleware/`, `config/` | 3 | ~600 | `auth.js` (doble verificación), seguridad HTTP y entorno |
| `scripts/` | 27 | ~5.300 | Crons, migración de datos y storage, comprobaciones, generadores de documentos |
| `test/` | 179 | ~28.500 | `node --test`: permisos (censo de rutas), servicios y regresiones de seguridad |
| `db/` | — | — | Esquema MySQL volcado, migraciones `001…011`, migraciones viejas de Postgres, scripts de reparación |

**Cómo se accede a los datos.**

- Las rutas y `lib` llaman a `supabase.from('tabla').select(...).eq(...)` sobre la fachada `lib/supabase.js`. Con `DATOS_PROPIOS=true` esa fachada es `core/db/postgrest.js`, que traduce la sintaxis a SQL de MySQL. Hay unas 1.150 llamadas así en ~95 archivos.
- No hay modelos ni repositorios por entidad, salvo en `modules/auth` y `modules/archivos`, que usan SQL directo con `?`.
- La integridad que antes daban los disparadores y las funciones de Postgres (contadores de aforo y vendidos, `updated_at`, puente de `page_json`, expositor desde boleta) ahora la reimplementa código en `modules/contadores` y `modules/eventos/derivados.js`.

**Patrones que se repiten.**

- **Permisos.** Hay dos sistemas que conviven. El nuevo (`exige`/`publica`/`sesion`, declarado y censado en pruebas) y el viejo (`assertPermiso` de `lib/acceso.js`, llamado a mano dentro de muchos handlers).
- **Efectos secundarios disparados en línea**, sin esperar con `await` y sin cola: correo, `notificar()`, webhooks salientes, puntos, automatizaciones, auditoría. Si el proceso se reinicia en medio, se pierden.
- **Estado en memoria del proceso:** limitadores, cachés de permisos y de tokens, cupos MCP.
- **Herramientas de IA.** `lib/agente.js` es a la vez el catálogo de herramientas de Gestbot y el del MCP. Cada herramienta llama directo a la base con `assertOwn`, no pasa por las rutas HTTP. Por eso duplica reglas que ya tienen las rutas (precio, cupo, permisos).

**Qué conviene tener en cuenta al proponer la nueva arquitectura.**

1. Sacar la lógica de las rutas a servicios por dominio (eventos, venta, puerta, página, comunicación). Así `routes/`, Gestbot y el MCP llamarían al **mismo** servicio. Hoy tres caminos reimplementan la confirmación de un pago.
2. Poner una cola persistente para los efectos (correo, webhooks, notificaciones). La tabla `email_cola` ya existe como base.
3. Unificar permisos en `core/permisos` y retirar `lib/acceso.js`.
4. Un repositorio por tabla, o SQL directo, que sustituya al adaptador PostgREST cuando Supabase salga del todo.
5. Un estado compartido (MySQL o Redis) para limitadores y cachés, si algún día hay más de un proceso.

## 5.1 Arranque y orden de montaje

- **Dos entradas.** `index.js` construye la `app`. Solo abre puerto y enciende el cron interno si se ejecuta directo. `app.js` es la entrada de Passenger en cPanel: hace `require('./index.js')` + `listen` y no enciende el cron.
- **Middleware global**, en este orden: `express.json` (10 MB) → `applySecurity` (`trust proxy`, `Cache-Control: no-store`, Helmet con CSP `default-src 'none'`, CORS con lista blanca, `apiLimiter` de 1.500 peticiones por 15 min por IP, `sanitizeBody`) → log → `/` y `/health`.
- **El orden de montaje es crítico.** Los routers montados en `/` con `router.use(verifySupabaseJWT)` se tragan todo lo que va detrás. Por eso lo público se monta primero. Esto ya causó dos incidentes (vacantes y `reanudar-pago` devolviendo 401).

```mermaid
flowchart TB
  A["/api/v1 api.js<br/>token gtk_live, solo lectura"] --> B["/ oauth.js mcp.js conexiones.js"]
  B --> C["/categorias · /publico/cotizacion"]
  C --> D["/eventos/publicos/expositor · /acreditar · /eventos/publicos/equipo<br/>codigo de boleta"]
  D --> E["/eventos/publicos<br/>sesiones, legal, eventos.publicos"]
  E --> F["/me<br/>me, integraciones, sugerencias"]
  F --> G["/ pagos wompi google webhooks push promociones emails<br/>auth por ruta"]
  G --> H["/ recintos agente notificaciones solicitudes recompensas loyalty vacantes<br/>router.use JWT"]
  H --> I["/eventos<br/>equipo roles tickets espacios clientes derechos acreditados chat agenda<br/>sesiones legal tareas waitlist auditoria analytics networking torneos<br/>torneoJurado interacciones y eventos.js al final"]
  I --> J["Sentry error handler + 404 JSON"]
```

## 5.2 Rutas por archivo (47 archivos, 385 rutas censadas)

| Archivo | Prefijo | Credencial | Qué cubre |
|---|---|---|---|
| `eventos.publicos.js` (2.942 l.) | `/eventos/publicos` | pública, sesión opcional, código | Catálogo, casos de éxito, evento por slug (con `page_json` filtrado por lista blanca), agenda, rueda, torneos, ranking, página HTML, boleta por código, verificación, contacto, padrón, `reservar`, `retener`/`soltar`, `waitlist`, `conectar` |
| `pagos.js`, `wompi.js` | `/` | sesión por ruta; compra pública | Conectar MP/Wompi, `comprar`, `comprar-wompi`, `reanudar-pago`, `/webhooks/mercadopago`, `/webhooks/wompi` |
| `eventos.js` (1.316 l.) | `/eventos` (el último) | sesión + `exige` | CRUD del evento, estado, duplicar, formulario, padrón, caso de éxito, tarjeta de contacto, página HTML con IA, tema |
| `clientes.js` (2.282 l.) | `/eventos` | sesión + `exige` | Asistentes, dinero, **check-in**, reingreso, rechazos de puerta, aforo y zonas, alertas, orígenes |
| `networking.js` (1.684 l.) | `/eventos` | sesión + `exige` | Expositores, stands, cuotas, bolsa de puntos, horarios, citas |
| `tickets.js`, `espacios.js`, `derechos.js`, `acreditados.js` | `/eventos` (+`/acreditar`) | sesión / código | Tipos de boleta, plano de venta, derechos y consumos, puestos |
| `equipo.js`, `roles.js`, `tareas.js`, `chat.js`, `solicitudes.js`, `auditoria.js` | `/eventos`, `/` | sesión | Equipo y comunicación interna |
| `agenda.js`, `sesiones.js`, `torneos.js`, `torneoJurado.js`, `interacciones.js`, `waitlist.js`, `analytics.js`, `legal.js` | `/eventos` (+ público) | sesión / pública | Contenido del evento |
| `emails.js` | `/` | JWT global | Plantillas, envíos, cola, SMTP propio |
| `me.js`, `integraciones.js`, `notificaciones.js`, `recompensas.js`, `loyalty.js`, `sugerencias.js`, `recintos.js`, `push.js`, `google.js`, `conexiones.js`, `agente.js` | `/me`, `/` | sesión («es tuyo») | Cuenta del usuario, tokens, webhooks, push, Google Calendar, llave de IA, Gestbot |
| `vacantes.js` | `/` | 3 públicas, el resto JWT | Bolsa de empleo y talento (comisión 5 %) |
| `oauth.js`, `mcp.js` | `/` | pública / `gtkat_` / `gtk_live_` | Servidor OAuth 2.1 y MCP |
| `api.js` | `/api/v1` | `gtk_live_` | API pública de solo lectura (eventos, asistentes, resumen) |
| `expositor.js`, `equipoTorneo.js` | `/eventos/publicos/…` | código | Portales del expositor y del capitán |
| `webhooks.js` | `/` | **sin firma** | `POST /webhooks/truora` (KYC de talento) |
| `cotizacion.js`, `categorias.js` | `/` | pública | Formulario comercial; catálogo |

**Cuatro tipos de credencial:**

1. La sesión (Bearer de Supabase o propio).
2. El código de boleta, para quien no tiene cuenta.
3. Los tokens de API `gtk_live_` y OAuth `gtkat_`.
4. La firma del proveedor, en los webhooks.

**Permisos** (`core/permisos`).

- **Funciones.** `exige(acción)` carga el evento y el rol del usuario. `puede()` aplica las reglas: el dueño puede todo; un miembro activo tiene los permisos de su rol más los `custom_permissions`; `*` es el comodín; `GESTEK_SOPORTE_USUARIOS` da acceso total.
- **Inventario.** `inventario.json` cuenta 385 rutas: 79 `publica`, 162 `sesion` y 144 `exige`.
- **Prueba.** Una prueba falla si aparece una ruta sin declarar.
- **Código viejo.** `lib/acceso.js` es la versión antigua y guarda en caché durante 30 s, así que quitarle un permiso a alguien tarda hasta 30 s en aplicarse.

## 5.3 Autenticación

```mermaid
sequenceDiagram
  autonumber
  participant N as Navegador
  participant SB as Supabase Auth
  participant F as Frontend
  participant A as API middleware/auth.js
  participant M as MySQL profiles
  N->>SB: signInWithPassword o Google (hoy)
  SB-->>F: access_token de Supabase
  F->>A: peticion con Authorization Bearer
  alt AUTH_PROPIA encendida
    A->>A: verificar JWT propio HS256 local, sin red
  end
  A->>SB: auth.getUser(token) con cache de 1 min
  SB-->>A: usuario
  A->>M: perfiles.asegurar(userId) sin await
  A-->>F: req.user y respuesta
```

| Pieza | Hoy | Con `AUTH_PROPIA=true` |
|---|---|---|
| Login, registro, recuperación | Supabase Auth, desde el navegador | `POST /auth/login`, `/registro`, `/recuperar`, `/restablecer`, `/confirmar` (base `auth`: `usuarios`, `usuario_identidades`, `sesiones`, `tokens_un_uso`) |
| Google | OAuth de Supabase (la pantalla muestra «Ir a … supabase.co») | `GET /auth/google` → `/auth/google/callback`, con `state` firmado; empareja por `sub` o por correo verificado |
| Token | JWT de Supabase, verificado con una llamada HTTP | JWT propio de 30 min + refresh de 30 días que rota y detecta reuso |
| Contraseñas | Supabase | bcrypt coste 10 (se migraron los hashes) y freno de 8 intentos y 15 min por cuenta |

Para encenderla, el dueño tiene que hacer cinco cosas en este orden:

1. Añadir la URI de callback en Google Cloud.
2. Poner `JWT_SECRET` y `AUTH_PROPIA=true` en cPanel.
3. Comprobar `/health`.
4. Compilar el frontend con `VITE_AUTH_PROPIA=true`.
5. A los 30 días, borrar `porSupabase` de `middleware/auth.js`.

## 5.4 Servidor MCP y Gestbot

**Conexión.** `POST /mcp` es JSON-RPC 2.0 sobre Streamable HTTP, sin sesiones (protocolo `2025-06-18`). Hay dos credenciales:

- **OAuth 2.1 con PKCE**, que es lo que usa claude.ai. Pasa por registro dinámico, `/oauth/authorize`, la pantalla `/conectar/autorizar`, `/oauth/aprobar` y `/oauth/token`. El acceso dura 8 h y el refresh 90 días.
- **Token `gtk_live_`**, para Claude Code o Desktop.

Las herramientas son **las mismas que Gestbot** (`lib/agente.js`, 93 en `TOOLS`; 92 se exponen por MCP).

- **Alcances.** Se filtran por alcance (`lib/alcanceMcp.js`): `leer` (siempre), `pagina`, `montar`, `publicar` y `dinero`.
- **Dueño.** Cada herramienta comprueba `assertOwn`: el MCP solo actúa sobre los eventos del dueño del token, no con permisos de equipo.
- **Auditoría.** Cada llamada se anota en `audit_log` con `via=claude-oauth|claude-token|panel`.

| Grupo | Herramientas |
|---|---|
| Eventos | `listar_eventos`, `crear_evento`, `editar_evento`, `duplicar_evento`, `ver_detalle_evento`, `resumen_evento`, `comparar_eventos`, `analitica_evento`, `ver_auditoria`, `ver_mi_perfil`, `publicar_evento`, `cambiar_estado_evento` |
| Boletas y dinero | `crear_tipo_ticket`, `editar_tipo_ticket`, `listar_tipos_ticket`, `ver_asistentes`, `buscar_asistente`, `exportar_asistentes_csv`, `anular_boleta`, `marcar_boleta_pagada`, `emitir_cortesia`, `checkin_boleta`, `ingresos_evento`, `crear_codigo_descuento`, `listar_codigos_descuento`, `cambiar_estado_codigo_descuento`, `enviar_recordatorio` |
| Plano y lista de espera | `crear_zona_plano`, `generar_sitios`, `ver_plano`, `ver_lista_espera`, `notificar_lista_espera` |
| Equipo | `listar_equipo`, `invitar_miembro`, `quitar_miembro`, `crear_rol`, `crear_tarea`, `tareas_pendientes` |
| Agenda, speakers, patrocinadores, chat | `listar_speakers`, `agregar/editar/eliminar_speaker`, `listar_agenda`, `crear/editar/mover/eliminar_bloque_agenda`, `listar/agregar/editar/eliminar_patrocinador`, `ver_chat_evento`, `responder_chat`, `ver_mis_recordatorios`, `marcar_recordatorios_leidos` |
| Fidelidad | `estadisticas_fidelidad`, `listar_recompensas`, `crear/editar_recompensa`, `ver_canjes`, `marcar_canje` |
| Landing por bloques | `catalogo_bloques_landing`, `ver_landing`, `guardar_landing` |
| Página HTML hecha por IA | `ver_prompt_pagina`, `ver_contrato_pagina`, `ver_datos_pagina`, `ver_imagenes_evento`, `ver_pagina_html`, `validar_pagina_html`, `ver_vista_previa_pagina`, `listar_versiones_pagina`, `guardar_pagina_html`, `editar_pagina_html`, `restaurar_version_pagina`, `descartar_borrador_pagina`, `publicar_pagina_html` (deja la versión **pendiente**), `ver_pagina_publica` |
| Tema de la página | `ver_tema_pagina`, `editar_tema_pagina`, `publicar_tema_pagina` (deja el tema **pendiente**), `descartar_borrador_tema` |
| Rueda y torneos | `listar_expositores_networking`, `crear_expositor_networking`, `generar_horarios_networking`, `crear_torneo`, `listar_equipos_torneo`, `agregar_equipo_torneo`, `generar_fixture_torneo`, `ver_partidos_torneo`, `programar_partido_torneo`, `registrar_resultado_torneo` |

**Gestbot** (`/me/agente/*`). Prueba los proveedores en este orden: la llave Anthropic propia del organizador (cifrada en `organizador_conexiones`) → `AGENTE_PROVIDER` → Groq (`llama-3.3-70b`), Gemini (`2.5-flash-lite`, el único que acepta adjuntos) o Anthropic (`ANTHROPIC_MODEL`). Para no mandar las 93 herramientas en cada petición, elige un subconjunto por palabras clave. La decisión del 4-dic de pasar a `claude-haiku-5-5` con `effort: low`, caché de prompt y tope de gasto **todavía no está en el código**.

## 5.5 Correos

```mermaid
flowchart LR
  ORIG["Boleta, recordatorios 7d 1d 1h,<br/>invitaciones, tareas, citas,<br/>cupo liberado, campañas"] --> EE["enviarEmailEvento<br/>lib/emailPlantillas.js"]
  EE -->|"EMAIL_COLA_ACTIVA=1"| COLA[("email_cola")]
  EE -->|"si no"| SEND["sendMail lib/email.js"]
  COLA -->|"cron-cola cada minuto<br/>tope 150 por hora"| SEND
  SEND --> P0["0. SMTP propio del evento<br/>evento_smtp, relevo al 70 %"]
  SEND --> P1["1. Dos buzones SMTP de plataforma<br/>round-robin"]
  SEND --> P2["2. Gmail OAuth2"]
  SEND --> P3["3. Resend"]
  SEND --> LOG[("evento_email_envios<br/>email_log")]
```

- **Plantillas.** Hay un único renderizador con la marca del evento, editable por evento (`evento_email_plantillas`). Los tipos son `ticket`, `invitacion`, `recordatorio_7d/1d/1h`, `invitacion_equipo`, `tarea`, `cita*`, `cupo_liberado`, `stand` y `personalizado`.
- **QR.** Va como PNG embebido generado en el servidor, con el valor `qr_token`.
- **Contraseñas SMTP.** Las de cada evento se guardan cifradas con AES-256-GCM (`SMTP_CRYPTO_KEY`).
- **Sin proveedor.** Si no hay ninguno configurado, el correo se descarta en silencio (`skipped: no_provider`); el panel lo avisa en Emails → diagnóstico.
- **La cola viene apagada por defecto.** Si sigue así en producción, los correos salen directos y sin tope por hora. (no verificado)

## 5.6 Pagos

- **No hay una pasarela central.** Cada organizador conecta **su** Mercado Pago (`mp_access_token`) o **su** Wompi (llave pública, privada, de eventos y de integridad) en Ajustes. Las credenciales se guardan en `profiles` **sin cifrar**.
- **No hay comisión de GESTEK sobre las entradas.** La única comisión del código es el 5 % de las contrataciones por vacantes. Las fases F1 (suscripción o comisión) y F2 (cuentas vinculadas) del plan de diciembre están por hacer.
- **El precio lo calcula siempre el servidor** (`lib/precioTicket.js`: early-bird → precio → promoción). El cliente solo manda el código de la promoción.
- **Webhook de Mercado Pago.** Verifica la firma HMAC con `MP_WEBHOOK_SECRET`; sin ese secreto lo acepta todo. Responde 200 y después consulta el pago a MP con el token del organizador.
- **Webhook de Wompi.** Verifica el checksum con `wompi_events_secret` y llama a `confirmarTicketPagado`.
- **Pago simple.** Además de las pasarelas existe el pago manual (llave, QR e instrucciones). La boleta queda `emitido` hasta que el organizador la confirma.

## 5.7 Tareas programadas

| Frecuencia | Script | Qué hace |
|---|---|---|
| cada 15 min | `scripts/cron-recordatorios.js` | Push de 24 h y 2 h, correos de 7 d, 1 d y 1 h, avisos en la app, caducar ofertas de la lista de espera, recordatorios de citas, barrido de OAuth y resumen de acreditación |
| cada minuto | `scripts/cron-cola.js` | Drenar `email_cola` (no hace nada si la cola está apagada) |
| cada 15 min | `scripts/cron-aforo-reporte.js` | Reporte automático de aforo (como mucho uno cada 60 min por evento) |

Hay tareas que **no tienen cron**: `limpiarCaducados()` de las sesiones de la identidad propia y la purga del padrón (Habeas Data). El estado real de los crons en el panel **(no verificado)**.

# 6. Modelo de datos

## 6.1 Cómo está armado

- **Motor.** MySQL 8 con `utf8mb4` e identificadores `CHAR(36)` generados por la aplicación.
- **Origen.** Es un volcado de Postgres (`db/esquema/01_tablas.sql`, 72 tablas) más parches MySQL (`db/migraciones/001…011`):
  - `001`–`002`: identidad y archivos.
  - `005`: `zonas`.
  - `006`: jurado de torneos.
  - `007`: derechos y credenciales.
  - `008`: puerta y tarjeta.
  - `009`: espacios y puestos.
  - `010`: correos por entrada.
  - `011`: `paginas_html`.
- **Dos bases.** `auth` (identidad) y `datos` (todo lo demás). Si no se configura la segunda, se usa la primera.
- **Índices parciales.** Postgres los tenía; MySQL no. Se sustituyen con columnas generadas + `UNIQUE` o con lógica en el servicio.
- **Lo que no son tablas.** «Acreditados» son filas de `ticket_puestos`. Tema, borradores y casos de éxito son claves de `eventos.page_json`.

| Dominio | Tablas |
|---|---|
| Identidad y cuentas | `profiles`, `usuarios`, `usuario_identidades`, `sesiones`, `tokens_un_uso`, `api_tokens`, `oauth_clients/codes/tokens`, `organizador_conexiones`, `archivos` |
| Evento y sitio | `eventos`, `categorias`, `paginas_html`, `evento_legal`, `evento_anuncios`, `evento_motivos`, `evento_alertas`, `event_views`, `padron_previo`, `event_form_fields` |
| Equipo | `event_members`, `event_roles`, `tareas`, `tarea_log`, `event_requests`, `chat_channels`, `chat_messages`, `chat_channel_prefs`, `audit_log` |
| Venta y pagos | `ticket_types`, `tickets`, `payment_transactions`, `promociones`, `discount_codes`, `event_waitlist`, `acceso_tipos_boleta` |
| Plano de venta | `recintos`, `espacios`, `espacio_reservas`, `ticket_type_espacios` |
| Puerta, aforo y credenciales | `ticket_puestos`, `puesto_transferencias`, `ticket_movimientos`, `puerta_rechazos`, `zonas`, `zona_cortes`, `derechos`, `derecho_ventanas`, `derecho_consumos` |
| Agenda y actividades | `agenda_sessions`, `speakers`, `sponsors`, `agenda_favoritos`, `sesion_inscripciones`, `networking_expositores`, `networking_horarios`, `networking_citas`, `ticket_interacciones`, `torneos`, `torneo_equipos`, `torneo_partidos`, `torneo_categorias`, `torneo_jurados`, `torneo_criterios`, `torneo_rondas`, `torneo_ronda_participantes`, `torneo_calificaciones` |
| Fidelidad | `recompensas`, `canjes`, `points_log`, `puntos_balance`, `user_badges`, `evento_bolsa_puntos` |
| Talento | `vacantes`, `postulaciones`, `cobros_vacantes`, `perfil_talento`, `talento_resenas`, `catalogo_roles` |
| Comunicación e integraciones | `email_cola`, `email_log`, `evento_email_plantillas`, `evento_email_envios`, `evento_smtp`, `notificaciones`, `push_subscriptions`, `webhooks`, `webhook_deliveries`, `sugerencias_*` |

## 6.2 Diagrama de relaciones principales

```mermaid
erDiagram
  profiles ||--o{ eventos : "owner_id"
  profiles ||--o{ event_members : "user_id"
  eventos ||--o{ event_members : "evento_id"
  event_roles ||--o{ event_members : "rol_id"
  eventos ||--o{ event_roles : "evento_id"
  eventos ||--o{ ticket_types : "evento_id"
  eventos ||--o{ tickets : "evento_id"
  ticket_types ||--o{ tickets : "ticket_type_id"
  promociones ||--o{ tickets : "promocion_id"
  eventos ||--o{ promociones : "evento_id"
  tickets ||--o{ payment_transactions : "ticket_id"
  tickets ||--o{ ticket_puestos : "ticket_id"
  tickets ||--o{ ticket_movimientos : "ticket_id"
  ticket_puestos ||--o{ ticket_movimientos : "puesto_id"
  tickets ||--o{ puerta_rechazos : "ticket_id"
  eventos ||--o{ zonas : "evento_id"
  eventos ||--o{ derechos : "evento_id"
  derechos ||--o{ derecho_ventanas : "derecho_id"
  derechos ||--o{ derecho_consumos : "derecho_id"
  ticket_puestos ||--o{ derecho_consumos : "puesto_id"
  eventos ||--o{ paginas_html : "evento_id"
  eventos ||--o{ event_form_fields : "evento_id"
  eventos ||--o{ agenda_sessions : "evento_id"
  speakers ||--o{ agenda_sessions : "speaker_id"
  zonas ||--o{ agenda_sessions : "zona_id"
  agenda_sessions ||--o{ sesion_inscripciones : "session_id"
  tickets ||--o{ sesion_inscripciones : "ticket_id"
  eventos ||--o{ networking_expositores : "evento_id"
  tickets ||--o| networking_expositores : "ticket_id"
  eventos ||--o{ torneos : "evento_id"
  torneos ||--o{ torneo_equipos : "torneo_id"
  eventos ||--o{ espacios : "evento_id"
  espacios ||--o{ espacio_reservas : "espacio_id"
  tickets ||--o{ espacio_reservas : "ticket_id"
  eventos ||--o{ email_cola : "evento_id"
  eventos ||--o{ audit_log : "evento_id"
  eventos {
    char36 id PK
    char36 owner_id FK
    varchar slug
    varchar estado
    json page_json
    json branding
    json paginas
    json navbar
  }
  tickets {
    char36 id PK
    varchar codigo
    text qr_token
    varchar estado
    decimal precio_pagado
    datetime checked_in_at
  }
  paginas_html {
    char36 id PK
    varchar pagina_id
    varchar estado
    int version
    char64 hash
  }
  payment_transactions {
    char36 id PK
    varchar gateway
    varchar status
    varchar referencia
  }
```

## 6.3 Qué vive en `eventos.page_json`

`page_json` es un JSON único por evento con **toda su configuración**. Tres claves salieron a columnas propias (`branding`, `paginas` y `navbar`), y `lib/eventoSitio.js` las recompone al leer. Al escribir, `partirSitio` separa esas tres y **mezcla el resto por clave de primer nivel**: una pantalla que manda `{seo}` no borra `{checkout}`.

| Clave | Contenido | ¿Pública? |
|---|---|---|
| `tema` | Tema publicado: `navbar`, `aviso_entrada`, `logo`, `fondo`, `animaciones`, `boletas`, `pie`, `escarapelas` (24 KB máx., claves cerradas, esquema en `lib/temaPagina.js` y `docs/TEMA-PAGINA.md`) | Sí |
| `tema_borrador`, `tema_pendiente` | Borrador con hash y la petición de publicación de un agente, con `via` y nota | No: `sinBorradoresDeTema` las quita |
| `seo`, `checkout`, `mapa`, `zonas` (respaldo), `wallet`, `credenciales`, `piezas`, `pasaporte`, `puntos`, `tarjeta_contacto`, `tipos_extra`, `botones` | Presentación pública, checkout y credenciales | Sí, por la lista blanca de `lib/pageJsonPublico.js` |
| `accesos` | Puertas con staff y reglas | Recortado a `{id, nombre}` |
| `documentos`, `padron`, `automatizaciones`, `emails`, `plantilla`, `plano_fondo`, `aforo` | Configuración interna | No |
| `caso_exito` | `publicado`, título, resumen, testimonio, ciudad, `cifras[≤6]` curadas como texto («Más de 5.000»), `secciones`, `orden`, `mostrar_ingresos`. **Las métricas no se guardan**: se calculan al vuelo desde `tickets`. | Solo por `/eventos/publicos/casos`; solo lo escribe soporte |

**Columnas hermanas.**

- **`paginas`** es la lista de páginas de la landing. Cada página tiene `modo` `bloques`, `lienzo` o `html`. Una página `html` solo guarda `{id, nombre, modo, version}`; el HTML va en `paginas_html`.
- **Bloques.** Se validan en el servidor contra el catálogo de `lib/bloquesLanding.js`: 60 bloques por página como máximo, 20 páginas y 300 elementos de lienzo. Se rechazan las URL inseguras y el código libre.

# 7. Flujos de punta a punta

## 7.1 Compra de boleta con pasarela

```mermaid
sequenceDiagram
  autonumber
  participant N as Navegador
  participant F as EventoPublicoPage
  participant A as API
  participant DB as MySQL
  participant P as MP o Wompi
  participant C as SMTP
  N->>F: elige boleta y llena el formulario
  F->>A: POST /eventos/publicos/slug/:slug/comprar o comprar-wompi
  A->>A: Turnstile, formulario, cupo, tope 5 por correo, precio del servidor
  A->>DB: SELECT eventos, profiles con credenciales, ticket_types, event_form_fields
  A->>DB: INSERT tickets estado emitido y qr_token firmado
  A->>P: crear preferencia MP o URL de Web Checkout firmada, referencia tx_ticketId
  A->>DB: INSERT payment_transactions pending
  A-->>F: 201 ticket y checkout url
  F->>N: redirige a la pasarela
  N->>P: paga
  P->>A: POST /webhooks/mercadopago o /webhooks/wompi
  A->>A: verificar firma o checksum
  A-->>P: 200
  A->>DB: UPDATE payment_transactions y tickets estado pagado
  A->>DB: contadores aforo_vendido y vendidos
  A->>C: correo ticket con QR
  P-->>N: vuelve a /mi-ticket/CODIGO
  N->>A: GET /eventos/publicos/ticket/:codigo
```

- **Pasarela caída.** Si la pasarela falla al crear el cobro, se borra la boleta y se libera la silla.
- **Pago abandonado.** `POST …/ticket/:codigo/reanudar-pago` reutiliza la misma boleta y la misma referencia, así que el webhook la sigue reconociendo.
- **Hallazgo.** El webhook de **Mercado Pago no pasa por `confirmarTicketPagado`**: tiene su propia copia en `routes/pagos.js:643`. Por eso, en MP:
  - no se crean `ticket_puestos` (mesas de varias personas);
  - no se consume la promoción;
  - la cerradura contra reintentos es «leer y luego escribir», no atómica.

  Wompi sí pasa por esa función.

## 7.2 Registro gratis

```mermaid
sequenceDiagram
  autonumber
  participant N as Navegador
  participant F as EventoPublicoPage
  participant A as API
  participant DB as MySQL
  participant C as SMTP
  N->>F: formulario de registro
  F->>A: POST /eventos/publicos/slug/:slug/reservar
  A->>A: Turnstile, requisitos del checkout, invitacion, lista de espera, cupo, precio
  A->>DB: boletaQueYaTenia, si ya estaba la reenvia por correo
  A->>DB: INSERT tickets estado pagado, precio 0
  A->>DB: UPDATE qr_token, contadores, ticket_puestos si es mesa
  A->>C: correo ticket con QR
  A->>DB: INSERT notificaciones al dueño
  A-->>F: 201 ticket
  F->>N: confirmacion con QR, PDF, wallet y sesiones para apuntarse
```

El mismo endpoint sirve para el **pago simple**: si el evento tiene llave o QR manual, la boleta nace `emitido` y queda `requierePago`. Un evento de pago sin pago simple devuelve 400. La protección contra duplicados no revela el código de la boleta: la reenvía por correo.

## 7.3 Check-in con QR

```mermaid
sequenceDiagram
  autonumber
  participant S as Staff en Escanear
  participant Q as QrScanner y cola offline
  participant A as API
  participant DB as MySQL
  S->>Q: escanea el QR
  alt sin conexion
    Q->>Q: guarda en localStorage con la hora real
  else con conexion
    Q->>A: POST /eventos/:id/checkin con qr_token, acceso_id y at
  end
  A->>DB: permiso checkin y puerta asignada al staff
  A->>A: verifyTicketQR firma, evento, puesto y gen
  A->>DB: SELECT tickets y ticket_types vigencia y autorizacion
  A->>DB: SELECT ticket_puestos
  alt boleta de varias personas
    A->>DB: UPDATE ticket_puestos usado
  else una persona
    A->>DB: UPDATE tickets usado WHERE estado distinto de usado
  end
  A->>DB: INSERT puerta_rechazos si se rechaza
  A->>A: webhook checkin.realizado, puntos y automatizaciones
  A-->>Q: ok, ficha y advertencias
  S->>A: POST /eventos/:id/reingreso entrada o salida de zona
  A->>DB: INSERT ticket_movimientos y alerta de aforo
  S->>A: POST /eventos/:id/consumo derecho y ventana
  A->>DB: INSERT derecho_consumos unico por derecho, ventana, titular y uso
```

- **El check-in no toca el aforo.** El aforo por zona sale de `ticket_movimientos`, que se alimenta con el reingreso y con los movimientos manuales.
- **Zona llena.** Avisa, pero no bloquea la entrada.
- **Puesto transferido.** El QR viejo falla porque cambió `credencial_gen`.

## 7.4 Publicación de la página por MCP, con aprobación

```mermaid
sequenceDiagram
  autonumber
  participant L as Claude MCP
  participant A as API POST /mcp
  participant G as lib/agente y paginaHtmlServicio
  participant DB as MySQL
  participant D as Dueño en el panel
  L->>A: tools/call guardar_pagina_html con evento y html
  A->>A: token gtkat o gtk_live, alcance pagina, cupo 30 por minuto
  A->>G: ejecutarTool con assertOwn
  G->>DB: paginas_html estado borrador con hash sha256
  G->>DB: eventos.paginas entrada modo html
  G-->>L: hash y url de vista previa firmada
  L->>A: tools/call publicar_pagina_html con hash
  G->>DB: INSERT paginas_html estado pendiente
  G->>DB: audit_log agente.publicar_pagina_html
  G-->>L: pendiente true, publicado false
  D->>A: GET /eventos/:id/paginas/:pid/html/pendiente al abrir el editor
  D->>A: abre la vista previa firmada
  D->>A: POST .../html/pendiente/confirmar con hash
  A->>DB: promover a publicado version+1, la anterior a historial
  A->>DB: UPDATE eventos.paginas e invalidar cache del slug
  A-->>D: ok y url publica
```

- **El tema sigue el mismo patrón**, pero sin tabla propia: `editar_tema_pagina` → `page_json.tema_borrador` → `publicar_tema_pagina` → `tema_pendiente` → `POST /eventos/:id/tema/pendiente/confirmar` → `tema`.
- **Permisos para cerrar la petición.** Confirmar exige `publicar_evento`; rechazar, solo editar la página.
- **Hallazgo.** No existe una notificación al dueño. La pendiente solo deja un asiento en `audit_log`, y el aviso «Tu agente pidió publicar» aparece únicamente si el dueño abre esa pestaña. Habría que añadir `notificar()`, correo o push en `paginaHtmlServicio.solicitarPublicacion` y en `temaServicio`.

## 7.5 Caso de éxito

```mermaid
sequenceDiagram
  autonumber
  participant S as Soporte GESTEK
  participant F as Workspace Configuracion General
  participant A as API
  participant DB as MySQL
  participant V as Visitante
  S->>F: llena titulo, resumen, cifras, secciones, orden y marca publicado
  F->>A: PUT /eventos/:id/caso-exito
  A->>A: esSoporteDeEventos y sanearCaso
  A->>DB: UPDATE eventos.page_json clave caso_exito
  A->>DB: INSERT audit_log
  V->>A: GET /eventos/publicos/casos desde la home o /casos
  A->>DB: eventos con caso publicado y evento terminado
  A->>DB: metricas al vuelo desde tickets y conteos
  A-->>V: tarjetas con cifras, cache 300 s
  V->>A: GET /eventos/publicos/casos/:slug
  A-->>V: caso, metricas y funciones usadas
```

- **Quién lo publica.** Solo soporte, y sin borrador: `publicado` es un interruptor directo. El dueño no puede tocarlo, y al duplicar el evento el caso no se copia.
- **Cuándo se ve.** Solo si el evento ya terminó.
- **Coste.** Cada petición recalcula las métricas leyendo **todas** las boletas del evento, y no hay caché en el servidor.
- **Hueco del editor.** No expone `destacar` ni `ciudad`, aunque el servidor los acepta.

# 8. Dependencias externas y deuda técnica

## 8.1 Lo que todavía depende de fuera

| Servicio | Para qué | Cómo se quita |
|---|---|---|
| **Supabase Auth** | Todo el login, incluido Google (pantalla «Ir a … supabase.co»); la API llama a `auth.getUser` para validar | Encender `AUTH_PROPIA` (pasos en 5.3) |
| **Supabase Storage** | Avatares, portadas (la de FESTECH), galería, archivos de formularios y documentos. El navegador sube directo. | `ARCHIVOS_PROPIOS` + copiar los ~107 objetos y reescribir las 13 columnas con URL |
| **Supabase desde el navegador** | `SettingsPage.jsx` escribe `profiles` sin pasar por el backend; el bundle lleva la anon key | Mover esas escrituras a `PATCH /me`; quitar Supabase del bundle |
| **Supabase en el arranque** | `config/env.js` exige `SUPABASE_URL` y `SUPABASE_SERVICE_KEY` en producción aunque los datos ya estén en MySQL | Lote L3-D |
| **Google** | OAuth (vía Supabase hoy) y Calendar del organizador | El cliente propio ya está escrito |
| **Gemini / Groq / Anthropic** | Gestbot | Plan: Anthropic `claude-haiku-5-5` con tope de gasto. La clave de Gemini viaja en la URL y ya se rotó. |
| **Mercado Pago / Wompi** | Cobros de cada organizador | Fase F: suscripción o comisión y cuentas vinculadas |
| **Cloudflare Turnstile** | Captcha en compra y prellenado (si falla, deja pasar) | — |
| **Truora** | KYC facial de talento (sin llave, inerte) | — |
| **Sentry, web-push, SMTP / Gmail / Resend** | Errores, push y correo | — |

## 8.2 Deuda técnica visible

**Errores vistos en producción al recorrer el panel (4-dic)**

- **La página hecha por IA está rota en producción.** Al abrir el Modo desarrollador aparece «Table 'gestek_datos.paginas_html' doesn't exist». La migración `011_paginas_html.sql` no se aplicó en la base de cPanel, así que el borrador, la publicación por MCP y la aprobación del flujo 7.4 fallan hoy contra la base real.
- **La pestaña Dinero (Entradas y dinero) no carga.** Muestra «[postgrest] un select con renombrado (alias:columna) no está soportado por el adaptador de MySQL». Es una consulta de `GET E/dinero` que el adaptador de `DATOS_PROPIOS` no traduce. Probablemente hay más casos así en las ~1.150 consultas.
- **El enlace a la rueda de negocios cae en el Calendario.** La pestaña «Rueda de negocios» no existe porque el evento no tiene `networking_activo`, y el enlace directo abre el Calendario sin avisar.


**Seguridad y datos**

1. Los tokens de Mercado Pago y Wompi están **sin cifrar** en `profiles`. El webhook de Truora no verifica firma. Sin `MP_WEBHOOK_SECRET`, el webhook de MP acepta cualquier cosa.
2. Fugas pendientes: el panel del capitán devuelve `documento` sin tapar, y `/acreditar/:codigo` devuelve el correo y el teléfono de la cuadrilla.
3. No hay manejador central de errores: unas 263 respuestas devuelven `e.message` de la base de datos.
4. Habeas Data: no existen `DELETE /me` ni `GET /me/datos`, ni un cron que purgue el padrón.

**Pagos**

5. La rama de Mercado Pago duplica `confirmarTicketPagado` y no es atómica (ver 7.1). `procesarPagoPlan`, del plan Pro retirado, sigue en el webhook.

**Operación**

6. Todos los limitadores, cachés (permisos 30 s, auth 60 s), cupos MCP y límites de reenvío viven **en la memoria del proceso**. Se reinician con Passenger y no se comparten.
7. La aprobación de publicaciones por MCP no avisa al dueño (ver 7.4).
8. Los casos de éxito recalculan sus métricas en cada petición, leyendo todas las boletas.
9. No hay cron para `limpiarCaducados()` de las sesiones propias.

**Coherencia del panel**

10. Varias pestañas se abren con un permiso y su API exige otro, así que un rol con solo el permiso del menú vería datos parciales o un 403:
    - Facturación (`ver_pagos`) lee `E/clientes`, que exige `ver_clientes`.
    - El reporte de Aforo exige `gestionar_clientes`.
    - Accesos usa `rolesApi.list`, que exige `gestionar_roles`.
    - Ranking usa `expositores/ranking`.
    - La Etiquetadora guarda `piezas`, una clave que `gestionar_acreditacion` no abre.
11. Hay dos service workers (`src/sw.js` y `public/sw.js`). El manifest arranca en `/dashboard`, que es una redirección.
12. La foto de `/acreditar` llama a `/archivos`, que en producción no está montado.

**Documentos y restos**

13. Hay documentos desfasados: `POR-HACER.md` y `DESPLIEGUE.md` del backend son de agosto y hablan de Render; `db/esquema/README.md` también está atrasado. Varias cabeceras de código mienten («70 herramientas», «tramos 1 a 4 de 8», «v0.10.0-mp»).
14. Quedan restos: `be/frontend/` (copia vieja del frontend), `Dockerfile`, `deploy/`, el endpoint temporal `/debug-red`, `/.well-known/openid-configuration` y la `baseUrl` de OAuth sacada de la cabecera `Host` si falta `BACKEND_URL`.
15. Hay una discrepancia en el despliegue: `DESPLIEGUE-CPANEL.md` usa el app root `api` y `.cpanel.yml` usa `$HOME/gestek-api`. **(no verificado cuál es el real)**

Estos salieron al llenar *Legends Never Die* con datos (4-dic). Cada uno se ve en su captura de la sección 9:

16. **Analytics da porcentajes imposibles.** «Conversión 280 %» (28 boletas / 10 visitantes) y «Tasa de asistencia 154,55 %» (17 de 11 pagados). La asistencia divide por las boletas en estado `pagado`, pero una boleta que ya entró pasa a `usado` y sale de ese denominador. La conversión cuenta boletas que no vinieron de una visita a la página (importadas).
17. **Aforo por zonas se contradice.** Arriba dice «Dentro ahora 0», y debajo las tarjetas de cada zona suman 26 personas dentro (9 + 6 + 8 + 3).
18. **Los nombres de los canales de staff salen recortados.** En Mensajes → Chats, los canales «Logística», «Atención» y «Acceso» se ven como «L», «A», «A». El canal creado a mano («Producción») sí se ve entero.
19. **Las puertas se mezclan con las zonas.** Al guardar las puertas en Accesos aparecen también en Zonas de interés, como zonas «De ingreso» sin aforo. Puertas y zonas son el mismo objeto con un tipo distinto, y la pantalla no lo explica.
20. **La importación de asistentes ignora la silletería.** Se importaron 9 boletas de «Platea numerada» y ninguna quedó con silla asignada. Nada lo avisa.
21. **La Rueda de negocios depende de la categoría del evento.** La ruta `/networking/expositores` está detrás de `soloCategoriaNetworking`, pero el interruptor de Configuración la deja activar en cualquier evento. En este concierto, que no tiene categoría, la comprobación dejó pasar el expositor. **(no verificado por qué)**

## 8.3 Qué no se pudo comprobar

- Las variables reales de cPanel, más allá de las tres banderas que devuelve `/health`: `EMAIL_COLA_ACTIVA`, `MP_WEBHOOK_SECRET`, `TURNSTILE_SECRET_KEY` y `VITE_TURNSTILE_SITE_KEY`.
- Qué crons están dados de alta en el panel.
- Cuál de los dos `sw.js` se sirve.
- Las tablas que tocan los ~110 helpers de `lib/*` que no se recorrieron uno a uno.
- Cómo comprueba permisos cada acción de Gestbot cuando la pide alguien que no es el dueño.
- Si existe `cerrar_fase_grupos_torneo` como herramienta: se menciona en el prompt del agente, pero no aparece en `TOOLS`.

<!-- ANEXO:INICIO -->
# 9. Anexo visual: todas las pantallas

Cada ficha trae la captura de producción (4-dic-2026) y el **inventario de controles** leído del DOM: títulos, pestañas, botones, campos (con las opciones de los desplegables) y enlaces. Sirve para que una persona o una IA vea todo lo que hay en cada pantalla sin entrar al sistema. Las del panel son de la cuenta del dueño sobre el evento *Legends Never Die*; el inventario JSON completo está en `docs/img-arquitectura/*/inventario.json[l]`.

## 9.1 Público (sin sesión)

### /

![/](img-arquitectura/publico/u01-inicio.png)

- **Títulos** (21): `La infraestructura de software para tu evento` · `Ya tienes el lugar. Te falta el software.` · `Boletería y pagos` · `Filas en la puerta` · `Acreditación y escarapelas` · `Agenda y sub-eventos` · `Comunicación con asistentes` · `Equipo y voluntarios` · `Conoce a GESTEK en menos de un minuto` · `Cómo funciona` · `Así se ve por dentro` · `Boletería y dinero` · `Puerta y acreditación` · `Agenda y actividades` · `Gratis hasta 100 entradas por evento. Para eventos grandes, cotiza.` · `Preguntas frecuentes` · `¿Qué incluye GESTEK?` · `¿Cuánto cuesta?` · `¿Cobran comisión por las ventas?` · `¿Funciona la puerta sin internet?` · `¿Puedo conectarlo con mi CRM?`
- **Botones** (6): `¿Qué incluye GESTEK?` · `¿Cuánto cuesta?` · `¿Cobran comisión por las ventas?` · `¿Funciona la puerta sin internet?` · `¿Puedo conectarlo con mi CRM?` · `Configuración`
- **Enlaces** (27): `Inicio → /` · `Cómo funciona → /como-funciona` · `Producto → /producto` · `Casos de éxito → /casos` · `Precios → /precios` · `Explorar → /explorar` · `Iniciar sesión → /login` · `Cotiza tu evento → /cotizar` · `FESTECH: un festival del Tolima, organizado de punta a punta → /casos/festech` · `Empieza gratis → /register` · `Boletería y pagos Vende en línea, invita por enlace y sabe cuánto entró sin cruz → /producto#boleteria` · `Filas en la puerta Escanea el QR desde cualquier celular, también sin internet. → /producto#puerta` · `Acreditación y escarapelas Imprime la escarapela al llegar, con los colores de c → /producto#puerta` · `Agenda y sub-eventos Una agenda con actividades, cupos y horarios dentro del mis → /producto#agenda` · `Comunicación con asistentes Correos, página propia y botón de registro para tu w → /producto#marca` · `Equipo y voluntarios Roles, tareas y chat para que cada persona sepa qué le toca → /producto#equipo` · `Ver el recorrido completo → /como-funciona` · `Boletería y dinero Tipos de boleta, boletas privadas por enlace o correo y venta → /producto#boleteria` · `Puerta y acreditación Check-in con QR y escarapelas con los colores de tu bolete → /producto#puerta` · `Agenda y actividades Calendario del evento con sus actividades, sedes y cupos. → /producto#agenda` · `Ver todo el producto → /producto` · `Ver precios → /precios` · `Ver todas las preguntas → /faq` · `Registrarse → /register` · `FAQ → /faq` · `Política de Privacidad → /privacidad` · `Términos del Servicio → /terminos`

### /como-funciona

![/como-funciona](img-arquitectura/publico/u02-como-funciona.png)

- **Títulos** (14): `De idea a evento publicado, en menos de una tarde` · `Siete eslabones. Si falta uno, la cadena se rompe.` · `Crea tu cuenta` · `Configura tu entorno de trabajo` · `Crea el evento (wizard 4 pasos)` · `Comparte y vende boletas` · `Gestiona la asistencia con QR` · `Activa gamificación y notificaciones` · `Mide, mejora, repite` · `Eventos que ya confiaron en GESTEK` · `FESTECH: un festival del Tolima, organizado de punta a punta` · `API REST y webhooks para conectarlo con tu CRM, tu correo o tus hojas de cálculo` · `Preguntas sobre el flujo` · `¿Vas a organizar un evento o quieres trabajar en uno?`
- **Botones** (4): `¿Cuánto tiempo tarda crear un evento desde cero?` · `¿Necesito instalar algo?` · `¿Puedo importar asistentes de un Excel?` · `Configuración`
- **Enlaces** (20): `Inicio → /` · `Cómo funciona → /como-funciona` · `Producto → /producto` · `Casos de éxito → /casos` · `Precios → /precios` · `Explorar → /explorar` · `Iniciar sesión → /login` · `Cotiza tu evento → /cotizar` · `Probar GESTEK → /register` · `Ver todas las funciones → /producto` · `Ibagué y El Espinal FESTECH: un festival del Tolima, organizado de punta a punta → /casos/festech` · `Ver todos los casos → /casos` · `Ver más en Producto → /producto` · `Crear mi cuenta → /register` · `Ya tengo cuenta → /login` · `O mira primero qué eventos y vacantes hay ahora → /explorar` · `Registrarse → /register` · `FAQ → /faq` · `Política de Privacidad → /privacidad` · `Términos del Servicio → /terminos`

### /producto

![/producto](img-arquitectura/publico/u03-producto.png)

- **Títulos** (1): `Index of /producto`
- **Enlaces** (19): `Name → ?C=N;O=D` · `Last modified → ?C=M;O=A` · `Size → ?C=S;O=A` · `Description → ?C=D;O=A` · `Parent Directory → /` · `agenda-cel.webp → agenda-cel.webp` · `agenda-pc.webp → agenda-pc.webp` · `boleteria-cel.webp → boleteria-cel.webp` · `boleteria-pc.webp → boleteria-pc.webp` · `dinero-pc.webp → dinero-pc.webp` · `editor-pc.webp → editor-pc.webp` · `equipo-cel.webp → equipo-cel.webp` · `equipo-pc.webp → equipo-pc.webp` · `marca-cel.webp → marca-cel.webp` · `marca-pc.webp → marca-pc.webp` · `pagina-cel.webp → pagina-cel.webp` · `pagina-pc.webp → pagina-pc.webp` · `puerta-cel.webp → puerta-cel.webp` · `puerta-pc.webp → puerta-pc.webp`

### /precios

![/precios](img-arquitectura/publico/u04-precios.png)

- **Títulos** (5): `Gratis para empezar. Para eventos grandes, cotiza.` · `Hasta 100 entradas por evento` · `Cotización a la medida` · `Preguntas sobre precios` · `¿Vas a organizar un evento o quieres trabajar en uno?`
- **Botones** (5): `¿Cómo se cobran las boletas?` · `¿Qué pasarelas de pago puedo usar?` · `¿Qué pasa si paso de 100 entradas?` · `¿Necesito tarjeta para empezar?` · `Configuración`
- **Enlaces** (17): `Inicio → /` · `Cómo funciona → /como-funciona` · `Producto → /producto` · `Casos de éxito → /casos` · `Precios → /precios` · `Explorar → /explorar` · `Iniciar sesión → /login` · `Cotiza tu evento → /cotizar` · `Empieza gratis → /register` · `gestek02@gmail.com → mailto:gestek02@gmail.com` · `Crear mi cuenta → /register` · `Ya tengo cuenta → /login` · `O mira primero qué eventos y vacantes hay ahora → /explorar` · `Registrarse → /register` · `FAQ → /faq` · `Política de Privacidad → /privacidad` · `Términos del Servicio → /terminos`

### /faq

![/faq](img-arquitectura/publico/u05-faq.png)

- **Títulos** (7): `Preguntas frecuentes` · `EMPEZAR` · `DINERO` · `MI PÁGINA Y MI MARCA` · `EL DÍA DEL EVENTO` · `CUENTA Y TÉCNICO` · `¿Se quedó algo sin responder?`
- **Botones** (20): `¿Qué incluye GESTEK?` · `¿Necesito tarjeta de crédito para registrarme?` · `¿Cuánto tarda montar un evento desde cero?` · `¿Necesito instalar algo?` · `¿Cuánto cuesta GESTEK?` · `¿Cobran comisión por las ventas?` · `¿Cuándo recibo el dinero de mis ventas?` · `¿Puedo pasarme a otro plan o cancelar?` · `Ya tengo página web. ¿Me sirve GESTEK?` · `¿Puedo quitar la marca GESTEK de la página de mi evento?` · `¿Los datos de mis asistentes son míos?` · `¿Qué pasa si se cae el internet en la puerta?` · `¿Puedo controlar el ingreso en varias puertas a la vez?` · `¿Puedo importar asistentes desde un Excel?` · `¿Cómo confirmo mi cuenta o recupero mi contraseña?` · `¿GESTEK tiene API?` · `¿En qué idiomas está?` · `Tengo una pregunta` · `Tengo una sugerencia` · `Configuración`
- **Campos** (1): `Ej. ¿Puedo vender boletas para un evento en dos ciudades a l (textarea)`
- **Enlaces** (13): `Inicio → /` · `Cómo funciona → /como-funciona` · `Producto → /producto` · `Casos de éxito → /casos` · `Precios → /precios` · `Explorar → /explorar` · `Iniciar sesión → /login` · `Cotiza tu evento → /cotizar` · `Mira los eventos publicados → /explorar` · `Registrarse → /register` · `FAQ → /faq` · `Política de Privacidad → /privacidad` · `Términos del Servicio → /terminos`

### /cotizar

![/cotizar](img-arquitectura/publico/u06-cotizar.png)

- **Títulos** (1): `Cotiza tu evento`
- **Botones** (19): `Feria o expo` · `Congreso o académico` · `Concierto o festival` · `Corporativo` · `Deportivo o torneo` · `Otro` · `Menos de 100` · `100 a 1.000` · `1.000 a 5.000` · `Más de 5.000` · `1 día` · `2 a 3 días` · `Más de 3 días` · `Sí` · `No` · `Mixto` · `Todavía no` · `Siguiente` · `Configuración`
- **Enlaces** (12): `Inicio → /` · `Cómo funciona → /como-funciona` · `Producto → /producto` · `Casos de éxito → /casos` · `Precios → /precios` · `Explorar → /explorar` · `Iniciar sesión → /login` · `Cotiza tu evento → /cotizar` · `Registrarse → /register` · `FAQ → /faq` · `Política de Privacidad → /privacidad` · `Términos del Servicio → /terminos`

### /casos

![/casos](img-arquitectura/publico/u07-casos.png)

- **Títulos** (2): `Eventos reales, resultados reales` · `FESTECH: un festival del Tolima, organizado de punta a punta`
- **Botones** (1): `Configuración`
- **Enlaces** (13): `Inicio → /` · `Cómo funciona → /como-funciona` · `Producto → /producto` · `Casos de éxito → /casos` · `Precios → /precios` · `Explorar → /explorar` · `Iniciar sesión → /login` · `Cotiza tu evento → /cotizar` · `Tecnología · Ibagué y El Espinal FESTECH: un festival del Tolima, organizado de  → /casos/festech` · `Registrarse → /register` · `FAQ → /faq` · `Política de Privacidad → /privacidad` · `Términos del Servicio → /terminos`

### /explorar

![/explorar](img-arquitectura/publico/u08-explorar.png)

- **Títulos** (4): `Eventos públicos` · `IV Feria Internacional de Turismo del Tolima – FITTCA 2026` · `Legends Never Die — Tributo a Juice WRLD` · `Feria de Emprendimiento Tolima 2027`
- **Botones** (3): `Eventos` · `Vacantes para eventos` · `Configuración`
- **Enlaces** (15): `Inicio → /` · `Cómo funciona → /como-funciona` · `Producto → /producto` · `Casos de éxito → /casos` · `Precios → /precios` · `Explorar → /explorar` · `Iniciar sesión → /login` · `Cotiza tu evento → /cotizar` · `IV Feria Internacional de Turismo del Tolima – FITTCA 2026 04 de dic de 2026 · H → /explorar/nb` · `EVENTO Legends Never Die — Tributo a Juice WRLD 08 de dic de 2026 · Coliseo MedP → /explorar/legends-never-die-tributo-a-juice-wrld` · `Feria de Emprendimiento Tolima 2027 20 de feb de 2027 Eventos Prueba SAS Ver → → /explorar/feria-de-emprendimiento-tolima-2027` · `Registrarse → /register` · `FAQ → /faq` · `Política de Privacidad → /privacidad` · `Términos del Servicio → /terminos`

### /explorar?ver=vacantes

![/explorar?ver=vacantes](img-arquitectura/publico/u09-explorar-vacantes.png)

- **Títulos** (5): `Trabaja en eventos` · `Bartender para Barra Lucid Dreams` · `Personal de puerta (6 cupos)` · `Staff de Logística - Día del torneo` · `Encargado de conexiones entre pc's`
- **Botones** (7): `Eventos` · `Vacantes para eventos` · `Bartender para Barra Lucid Dreams Legends Never Die — Tributo a Juice WRLD Bogot` · `Personal de puerta (6 cupos) Legends Never Die — Tributo a Juice WRLD Bogotá Pre` · `Staff de Logística - Día del torneo GESTEK Arena Cup — Nova Strike Championship ` · `Encargado de conexiones entre pc's TechNova Summit 2026 Logística ibague Presenc` · `Configuración`
- **Enlaces** (12): `Inicio → /` · `Cómo funciona → /como-funciona` · `Producto → /producto` · `Casos de éxito → /casos` · `Precios → /precios` · `Explorar → /explorar` · `Iniciar sesión → /login` · `Cotiza tu evento → /cotizar` · `Registrarse → /register` · `FAQ → /faq` · `Política de Privacidad → /privacidad` · `Términos del Servicio → /terminos`

### /explorar/legends-never-die-tributo-a-juice-wrld

![/explorar/legends-never-die-tributo-a-juice-wrld](img-arquitectura/publico/u10-evento.png)

- **Botones** (3): `Compartir` · `¿Ya te registraste? Ver mi entrada` · `Comprar`
- **Enlaces** (7): `Explorar eventos → /explorar` · `Espacio del evento → /explorar/legends-never-die-tributo-a-juice-wrld/agenda` · `Rueda de negocios → /explorar/legends-never-die-tributo-a-juice-wrld/rueda` · `Torneo → /explorar/legends-never-die-tributo-a-juice-wrld/torneo` · `Ranking → /explorar/legends-never-die-tributo-a-juice-wrld/ranking` · `Volver a explorar → /explorar` · `GESTEK → /`

### /explorar/legends-never-die-tributo-a-juice-wrld/agenda

![/explorar/legends-never-die-tributo-a-juice-wrld/agenda](img-arquitectura/publico/u11-evento-agenda.png)

- **Títulos** (6): `Todo lo que pasa dentro` · `Apertura de puertas` · `Firma de pósters con la banda` · `DJ Lucid — set de apertura` · `Batalla de freestyle 999` · `999 Live Band — Legends Never Die`
- **Botones** (6): `Todo` · `Charla` · `Competencia` · `mar, 08 de dic` · `mié, 09 de dic` · `Apuntarme`
- **Enlaces** (8): `Legends Never Die — Tributo a Juice WRLD → /explorar/legends-never-die-tributo-a-juice-wrld` · `Inicio → /explorar/legends-never-die-tributo-a-juice-wrld` · `Espacio del evento → /explorar/legends-never-die-tributo-a-juice-wrld/agenda` · `Rueda de negocios → /explorar/legends-never-die-tributo-a-juice-wrld/rueda` · `Torneo → /explorar/legends-never-die-tributo-a-juice-wrld/torneo` · `Ranking → /explorar/legends-never-die-tributo-a-juice-wrld/ranking` · `Iniciar sesión → /login` · `Ver llaves → /explorar/legends-never-die-tributo-a-juice-wrld/torneo`

### /explorar/legends-never-die-tributo-a-juice-wrld/torneo

![/explorar/legends-never-die-tributo-a-juice-wrld/torneo](img-arquitectura/publico/u12-evento-torneo.png)

- **Títulos** (1): `Batalla de freestyle 999`
- **Enlaces** (6): `Legends Never Die — Tributo a Juice WRLD → /explorar/legends-never-die-tributo-a-juice-wrld` · `Inicio → /explorar/legends-never-die-tributo-a-juice-wrld` · `Espacio del evento → /explorar/legends-never-die-tributo-a-juice-wrld/agenda` · `Rueda de negocios → /explorar/legends-never-die-tributo-a-juice-wrld/rueda` · `Torneo → /explorar/legends-never-die-tributo-a-juice-wrld/torneo` · `Ranking → /explorar/legends-never-die-tributo-a-juice-wrld/ranking`

### /explorar/legends-never-die-tributo-a-juice-wrld/torneos

![/explorar/legends-never-die-tributo-a-juice-wrld/torneos](img-arquitectura/publico/u13-evento-torneos.png)

- **Títulos** (1): `Batalla de freestyle 999`
- **Enlaces** (7): `Legends Never Die — Tributo a Juice WRLD → /explorar/legends-never-die-tributo-a-juice-wrld` · `Inicio → /explorar/legends-never-die-tributo-a-juice-wrld` · `Espacio del evento → /explorar/legends-never-die-tributo-a-juice-wrld/agenda` · `Rueda de negocios → /explorar/legends-never-die-tributo-a-juice-wrld/rueda` · `Torneo → /explorar/legends-never-die-tributo-a-juice-wrld/torneo` · `Ranking → /explorar/legends-never-die-tributo-a-juice-wrld/ranking` · `Ver el cuadro → → /explorar/legends-never-die-tributo-a-juice-wrld/torneo`

### /explorar/legends-never-die-tributo-a-juice-wrld/ranking

![/explorar/legends-never-die-tributo-a-juice-wrld/ranking](img-arquitectura/publico/u14-evento-ranking.png)

- **Enlaces** (6): `Legends Never Die — Tributo a Juice WRLD → /explorar/legends-never-die-tributo-a-juice-wrld` · `Inicio → /explorar/legends-never-die-tributo-a-juice-wrld` · `Espacio del evento → /explorar/legends-never-die-tributo-a-juice-wrld/agenda` · `Rueda de negocios → /explorar/legends-never-die-tributo-a-juice-wrld/rueda` · `Torneo → /explorar/legends-never-die-tributo-a-juice-wrld/torneo` · `Ranking → /explorar/legends-never-die-tributo-a-juice-wrld/ranking`

### /explorar/legends-never-die-tributo-a-juice-wrld/mapa

![/explorar/legends-never-die-tributo-a-juice-wrld/mapa](img-arquitectura/publico/u15-evento-mapa.png)

- **Enlaces** (6): `Legends Never Die — Tributo a Juice WRLD → /explorar/legends-never-die-tributo-a-juice-wrld` · `Inicio → /explorar/legends-never-die-tributo-a-juice-wrld` · `Espacio del evento → /explorar/legends-never-die-tributo-a-juice-wrld/agenda` · `Rueda de negocios → /explorar/legends-never-die-tributo-a-juice-wrld/rueda` · `Torneo → /explorar/legends-never-die-tributo-a-juice-wrld/torneo` · `Ranking → /explorar/legends-never-die-tributo-a-juice-wrld/ranking`

### /explorar/legends-never-die-tributo-a-juice-wrld/legal

![/explorar/legends-never-die-tributo-a-juice-wrld/legal](img-arquitectura/publico/u16-evento-legal.png)

- **Títulos** (3): `Legends Never Die — Tributo a Juice WRLD` · `Términos y condiciones` · `Tratamiento de datos personales`
- **Enlaces** (3): `términos de GESTEK → /terminos` · `política de privacidad → /privacidad` · `Volver al evento → /explorar/legends-never-die-tributo-a-juice-wrld`

### /explorar/legends-never-die-tributo-a-juice-wrld/rueda

![/explorar/legends-never-die-tributo-a-juice-wrld/rueda](img-arquitectura/publico/u17-evento-rueda.png)

- **Títulos** (6): `Rueda de negocios` · `Food truck Wishing Well` · `Sello 999 Records` · `Stand patrocinador · Radio Urbana 94.5` · `999 Merch Oficial` · `Barra Lucid Dreams`
- **Enlaces** (1): `Volver al evento → /explorar/legends-never-die-tributo-a-juice-wrld`

### /explorar/legends-never-die-tributo-a-juice-wrld/conectar

![/explorar/legends-never-die-tributo-a-juice-wrld/conectar](img-arquitectura/publico/u18-evento-conectar.png)

- **Títulos** (3): `Conecta con otros asistentes` · `Escanear un QR` · `Personas que conociste · 0`
- **Botones** (1): `Escanear un QR`
- **Enlaces** (1): `Volver al evento → /explorar/legends-never-die-tributo-a-juice-wrld`

### /verificar

![/verificar](img-arquitectura/publico/u19-verificar.png)

- **Títulos** (1): `¿Esta boleta es real?`
- **Botones** (2): `Comprobar` · `Configuración`
- **Campos** (1): `Código de la boleta (text)`
- **Enlaces** (13): `Inicio → /` · `Cómo funciona → /como-funciona` · `Producto → /producto` · `Casos de éxito → /casos` · `Precios → /precios` · `Explorar → /explorar` · `Iniciar sesión → /login` · `Cotiza tu evento → /cotizar` · `Busca tu evento → /explorar` · `Registrarse → /register` · `FAQ → /faq` · `Política de Privacidad → /privacidad` · `Términos del Servicio → /terminos`

### /embed/legends-never-die-tributo-a-juice-wrld/boletas

![/embed/legends-never-die-tributo-a-juice-wrld/boletas](img-arquitectura/publico/u20-embed-boletas.png)

- **Botones** (1): `Comprar`

### /login

![/login](img-arquitectura/publico/u21-login.png)

- **Títulos** (2): `Iniciar sesión` · `Bienvenido de vuelta.`
- **Botones** (3): `Continuar con Google` · `Mostrar` · `Iniciar sesión`
- **Campos** (2): `tu@empresa.com (email)` · `•••••••• (password)`
- **Enlaces** (7): `Volver → /` · `Crear una gratis → /register` · `¿Olvidaste tu contraseña? → /recuperar` · `términos de uso → /terminos` · `política de privacidad → /privacidad` · `GESTEK → /` · `Mira las preguntas frecuentes → /faq`

### /register

![/register](img-arquitectura/publico/u22-register.png)

- **Títulos** (2): `¿Qué te trae a GESTEK?` · `Crea tu cuenta y monta tu primer evento hoy.`
- **Botones** (3): `Quiero organizar eventos Crea, gestiona y vende boletas para tus propios eventos` · `Solo quiero ir a eventos Explora eventos y compra o reserva tus boletas.` · `Registrarme con Google`
- **Enlaces** (3): `Volver → /` · `Iniciar sesión → /login` · `GESTEK → /`

### /recuperar

![/recuperar](img-arquitectura/publico/u23-recuperar.png)

- **Títulos** (1): `Recuperar contraseña`
- **Botones** (1): `Enviar enlace de recuperación`
- **Campos** (1): `tu@empresa.com (email)`
- **Enlaces** (2): `Volver al login → /login` · `Iniciar sesión → /login`

### /privacidad

![/privacidad](img-arquitectura/publico/u24-privacidad.png)

- **Títulos** (10): `Política de Privacidad` · `1. Quiénes somos y alcance` · `2. Datos que recolectamos` · `3. Finalidades del tratamiento` · `4. Datos obtenidos de Google (Uso Limitado)` · `5. Con quién compartimos datos (subprocesadores)` · `6. Tus derechos (habeas data)` · `7. Seguridad y conservación` · `8. Menores de edad` · `9. Cambios a esta política`
- **Botones** (2): `Ir al inicio` · `Configuración`
- **Enlaces** (15): `Inicio → /` · `Cómo funciona → /como-funciona` · `Producto → /producto` · `Casos de éxito → /casos` · `Precios → /precios` · `Explorar → /explorar` · `Iniciar sesión → /login` · `Cotiza tu evento → /cotizar` · `Política de Datos de Usuario de los Servicios de API de Google → https://developers.google.com/terms/api-services-user-data-policy` · `gestek02@gmail.com → mailto:gestek02@gmail.com` · `Términos y Condiciones del Servicio → /terminos` · `Registrarse → /register` · `FAQ → /faq` · `Política de Privacidad → /privacidad` · `Términos del Servicio → /terminos`

### /terminos

![/terminos](img-arquitectura/publico/u25-terminos.png)

- **Títulos** (14): `Términos y Condiciones del Servicio` · `1. Aceptación y definiciones` · `2. El servicio` · `3. Cuentas y seguridad` · `4. Responsabilidades del Organizador` · `5. Pagos` · `6. Contenido de los usuarios` · `7. Asistente de IA (Gestbot)` · `8. Propiedad intelectual y marca blanca` · `9. Uso de cifras agregadas de los eventos` · `10. Disponibilidad y garantías` · `11. Limitación de responsabilidad` · `12. Terminación` · `13. Ley aplicable y contacto`
- **Botones** (2): `Ir al inicio` · `Configuración`
- **Enlaces** (13): `Inicio → /` · `Cómo funciona → /como-funciona` · `Producto → /producto` · `Casos de éxito → /casos` · `Precios → /precios` · `Explorar → /explorar` · `Iniciar sesión → /login` · `Cotiza tu evento → /cotizar` · `Política de Privacidad → /privacidad` · `gestek02@gmail.com → mailto:gestek02@gmail.com` · `Registrarse → /register` · `FAQ → /faq` · `Términos del Servicio → /terminos`

### /explorar/legends-never-die-tributo-a-juice-wrld (modal de compra)

![/explorar/legends-never-die-tributo-a-juice-wrld (modal de compra)](img-arquitectura/publico/u26-modal-compra.png)

- **Títulos** (1): `Platea numerada`
- **Botones** (119): `Compartir` · `¿Ya te registraste? Ver mi entrada` · `Comprar` · `Cerrar` · `Aplicar` · `Ver el plano` · `Fila A1` · `Fila A2` · `Fila A3` · `Fila A4` · `Fila A5` · `Fila A6` · `Fila A7` · `Fila A8` · `Fila A9` · `Fila A10` · `Fila A11` · `Fila A12` · `Fila A13` · `Fila A14` · `Fila B1` · `Fila B2` · `Fila B3` · `Fila B4` · `Fila B5` · `Fila B6` · `Fila B7` · `Fila B8` · `Fila B9` · `Fila B10` · `Fila B11` · `Fila B12` · `Fila B13` · `Fila B14` · `Fila C1` · `Fila C2` · `Fila C3` · `Fila C4` · `Fila C5` · `Fila C6` · `Fila C7` · `Fila C8` · `Fila C9` · `Fila C10` · `Fila C11` · `Fila C12` · `Fila C13` · `Fila C14` · `Fila D1` · `Fila D2` · `Fila D3` · `Fila D4` · `Fila D5` · `Fila D6` · `Fila D7` · `Fila D8` · `Fila D9` · `Fila D10` · `Fila D11` · `Fila D12` · `Fila D13` · `Fila D14` · `Fila E1` · `Fila E2` · `Fila E3` · `Fila E4` · `Fila E5` · `Fila E6` · `Fila E7` · `Fila E8` · `Fila E9` · `Fila E10` · `Fila E11` · `Fila E12` · `Fila E13` · `Fila E14` · `Fila F1` · `Fila F2` · `Fila F3` · `Fila F4` …
- **Campos** (4): `¿Tienés un código? (text)` · `NOMBRE COMPLETO * (text)` · `EMAIL * (email)` · `TELÉFONO (opcional) (tel)`
- **Enlaces** (9): `Explorar eventos → /explorar` · `Espacio del evento → /explorar/legends-never-die-tributo-a-juice-wrld/agenda` · `Rueda de negocios → /explorar/legends-never-die-tributo-a-juice-wrld/rueda` · `Torneo → /explorar/legends-never-die-tributo-a-juice-wrld/torneo` · `Ranking → /explorar/legends-never-die-tributo-a-juice-wrld/ranking` · `Volver a explorar → /explorar` · `GESTEK → /` · `términos y condiciones → /terminos` · `política de privacidad → /privacidad`

### / (móvil)

![/ (móvil)](img-arquitectura/publico/u01-inicio-movil.png)

- **Títulos** (21): `La infraestructura de software para tu evento` · `Ya tienes el lugar. Te falta el software.` · `Boletería y pagos` · `Filas en la puerta` · `Acreditación y escarapelas` · `Agenda y sub-eventos` · `Comunicación con asistentes` · `Equipo y voluntarios` · `Conoce a GESTEK en menos de un minuto` · `Cómo funciona` · `Así se ve por dentro` · `Boletería y dinero` · `Puerta y acreditación` · `Agenda y actividades` · `Gratis hasta 100 entradas por evento. Para eventos grandes, cotiza.` · `Preguntas frecuentes` · `¿Qué incluye GESTEK?` · `¿Cuánto cuesta?` · `¿Cobran comisión por las ventas?` · `¿Funciona la puerta sin internet?` · `¿Puedo conectarlo con mi CRM?`
- **Botones** (7): `Abrir menú` · `¿Qué incluye GESTEK?` · `¿Cuánto cuesta?` · `¿Cobran comisión por las ventas?` · `¿Funciona la puerta sin internet?` · `¿Puedo conectarlo con mi CRM?` · `Configuración`
- **Enlaces** (27): `Inicio → /` · `Cómo funciona → /como-funciona` · `Producto → /producto` · `Casos de éxito → /casos` · `Precios → /precios` · `Explorar → /explorar` · `Iniciar sesión → /login` · `Cotiza tu evento → /cotizar` · `Empieza gratis → /register` · `FESTECH: un festival del Tolima, organizado de punta a punta → /casos/festech` · `Boletería y pagos Vende en línea, invita por enlace y sabe cuánto entró sin cruz → /producto#boleteria` · `Filas en la puerta Escanea el QR desde cualquier celular, también sin internet. → /producto#puerta` · `Acreditación y escarapelas Imprime la escarapela al llegar, con los colores de c → /producto#puerta` · `Agenda y sub-eventos Una agenda con actividades, cupos y horarios dentro del mis → /producto#agenda` · `Comunicación con asistentes Correos, página propia y botón de registro para tu w → /producto#marca` · `Equipo y voluntarios Roles, tareas y chat para que cada persona sepa qué le toca → /producto#equipo` · `Ver el recorrido completo → /como-funciona` · `Boletería y dinero Tipos de boleta, boletas privadas por enlace o correo y venta → /producto#boleteria` · `Puerta y acreditación Check-in con QR y escarapelas con los colores de tu bolete → /producto#puerta` · `Agenda y actividades Calendario del evento con sus actividades, sedes y cupos. → /producto#agenda` · `Ver todo el producto → /producto` · `Ver precios → /precios` · `Ver todas las preguntas → /faq` · `Registrarse → /register` · `FAQ → /faq` · `Política de Privacidad → /privacidad` · `Términos del Servicio → /terminos`

### /explorar (móvil)

![/explorar (móvil)](img-arquitectura/publico/u08-explorar-movil.png)

- **Títulos** (4): `Eventos públicos` · `IV Feria Internacional de Turismo del Tolima – FITTCA 2026` · `Legends Never Die — Tributo a Juice WRLD` · `Feria de Emprendimiento Tolima 2027`
- **Botones** (4): `Abrir menú` · `Eventos` · `Vacantes para eventos` · `Configuración`
- **Enlaces** (16): `Inicio → /` · `Cómo funciona → /como-funciona` · `Producto → /producto` · `Casos de éxito → /casos` · `Precios → /precios` · `Explorar → /explorar` · `Iniciar sesión → /login` · `Cotiza tu evento → /cotizar` · `Empieza gratis → /register` · `IV Feria Internacional de Turismo del Tolima – FITTCA 2026 04 de dic de 2026 · H → /explorar/nb` · `EVENTO Legends Never Die — Tributo a Juice WRLD 08 de dic de 2026 · Coliseo MedP → /explorar/legends-never-die-tributo-a-juice-wrld` · `Feria de Emprendimiento Tolima 2027 20 de feb de 2027 Eventos Prueba SAS Ver → → /explorar/feria-de-emprendimiento-tolima-2027` · `Registrarse → /register` · `FAQ → /faq` · `Política de Privacidad → /privacidad` · `Términos del Servicio → /terminos`

### /explorar/legends-never-die-tributo-a-juice-wrld (móvil)

![/explorar/legends-never-die-tributo-a-juice-wrld (móvil)](img-arquitectura/publico/u10-evento-movil.png)

- **Botones** (3): `Compartir` · `¿Ya te registraste? Ver mi entrada` · `Comprar`
- **Enlaces** (7): `Explorar eventos → /explorar` · `Espacio del evento → /explorar/legends-never-die-tributo-a-juice-wrld/agenda` · `Rueda de negocios → /explorar/legends-never-die-tributo-a-juice-wrld/rueda` · `Torneo → /explorar/legends-never-die-tributo-a-juice-wrld/torneo` · `Ranking → /explorar/legends-never-die-tributo-a-juice-wrld/ranking` · `Volver a explorar → /explorar` · `GESTEK → /`

### /explorar/legends-never-die-tributo-a-juice-wrld/agenda (móvil)

![/explorar/legends-never-die-tributo-a-juice-wrld/agenda (móvil)](img-arquitectura/publico/u11-evento-agenda-movil.png)

- **Títulos** (6): `Todo lo que pasa dentro` · `Apertura de puertas` · `Firma de pósters con la banda` · `DJ Lucid — set de apertura` · `Batalla de freestyle 999` · `999 Live Band — Legends Never Die`
- **Botones** (6): `Todo` · `Charla` · `Competencia` · `mar, 08 de dic` · `mié, 09 de dic` · `Apuntarme`
- **Enlaces** (8): `Legends Never Die — Tributo a Juice WRLD → /explorar/legends-never-die-tributo-a-juice-wrld` · `Inicio → /explorar/legends-never-die-tributo-a-juice-wrld` · `Espacio del evento → /explorar/legends-never-die-tributo-a-juice-wrld/agenda` · `Rueda de negocios → /explorar/legends-never-die-tributo-a-juice-wrld/rueda` · `Torneo → /explorar/legends-never-die-tributo-a-juice-wrld/torneo` · `Ranking → /explorar/legends-never-die-tributo-a-juice-wrld/ranking` · `Iniciar sesión → /login` · `Ver llaves → /explorar/legends-never-die-tributo-a-juice-wrld/torneo`

### /login (móvil)

![/login (móvil)](img-arquitectura/publico/u21-login-movil.png)

- **Títulos** (1): `Iniciar sesión`
- **Botones** (3): `Continuar con Google` · `Mostrar` · `Iniciar sesión`
- **Campos** (2): `tu@empresa.com (email)` · `•••••••• (password)`
- **Enlaces** (6): `Volver → /` · `GESTEK → /` · `Crear una gratis → /register` · `¿Olvidaste tu contraseña? → /recuperar` · `términos de uso → /terminos` · `política de privacidad → /privacidad`

### /register (móvil)

![/register (móvil)](img-arquitectura/publico/u22-register-movil.png)

- **Títulos** (1): `¿Qué te trae a GESTEK?`
- **Botones** (3): `Quiero organizar eventos Crea, gestiona y vende boletas para tus propios eventos` · `Solo quiero ir a eventos Explora eventos y compra o reserva tus boletas.` · `Registrarme con Google`
- **Enlaces** (3): `Volver → /` · `GESTEK → /` · `Iniciar sesión → /login`

### /explorar/legends-never-die-tributo-a-juice-wrld (modal de compra) (móvil)

![/explorar/legends-never-die-tributo-a-juice-wrld (modal de compra) (móvil)](img-arquitectura/publico/u26-modal-compra-movil.png)

- **Títulos** (1): `Platea numerada`
- **Botones** (119): `Compartir` · `¿Ya te registraste? Ver mi entrada` · `Comprar` · `Cerrar` · `Aplicar` · `Ver el plano` · `Fila A1` · `Fila A2` · `Fila A3` · `Fila A4` · `Fila A5` · `Fila A6` · `Fila A7` · `Fila A8` · `Fila A9` · `Fila A10` · `Fila A11` · `Fila A12` · `Fila A13` · `Fila A14` · `Fila B1` · `Fila B2` · `Fila B3` · `Fila B4` · `Fila B5` · `Fila B6` · `Fila B7` · `Fila B8` · `Fila B9` · `Fila B10` · `Fila B11` · `Fila B12` · `Fila B13` · `Fila B14` · `Fila C1` · `Fila C2` · `Fila C3` · `Fila C4` · `Fila C5` · `Fila C6` · `Fila C7` · `Fila C8` · `Fila C9` · `Fila C10` · `Fila C11` · `Fila C12` · `Fila C13` · `Fila C14` · `Fila D1` · `Fila D2` · `Fila D3` · `Fila D4` · `Fila D5` · `Fila D6` · `Fila D7` · `Fila D8` · `Fila D9` · `Fila D10` · `Fila D11` · `Fila D12` · `Fila D13` · `Fila D14` · `Fila E1` · `Fila E2` · `Fila E3` · `Fila E4` · `Fila E5` · `Fila E6` · `Fila E7` · `Fila E8` · `Fila E9` · `Fila E10` · `Fila E11` · `Fila E12` · `Fila E13` · `Fila E14` · `Fila F1` · `Fila F2` · `Fila F3` · `Fila F4` …
- **Campos** (4): `¿Tienés un código? (text)` · `NOMBRE COMPLETO * (text)` · `EMAIL * (email)` · `TELÉFONO (opcional) (tel)`
- **Enlaces** (9): `Explorar eventos → /explorar` · `Espacio del evento → /explorar/legends-never-die-tributo-a-juice-wrld/agenda` · `Rueda de negocios → /explorar/legends-never-die-tributo-a-juice-wrld/rueda` · `Torneo → /explorar/legends-never-die-tributo-a-juice-wrld/torneo` · `Ranking → /explorar/legends-never-die-tributo-a-juice-wrld/ranking` · `Volver a explorar → /explorar` · `GESTEK → /` · `términos y condiciones → /terminos` · `política de privacidad → /privacidad`

## 9.2 Panel

### Inicio

Ruta: `/inicio`

![Inicio](img-arquitectura/panel/p01.jpg)

- **Títulos** (6): `Buenos días, juan` · `Eventos activos` · `Mi trabajo` · `Ventas` · `Calendario` · `Actividad reciente`
- **Botones** (6): `Organizador` · `Colaborador` · `Personalizar` · `Acciones rápidas` · `Mover widget` · `Opciones del widget`
- **Enlaces** (6): `I IV Feria Internacional de Turismo del Tolima – FITTCA 2026 4 de dic  → /eventos/5692d238-6a5a-4cae-be41-6b0f8f35bafe` · `L Legends Never Die — Tributo a Juice WRLD 8 de dic · 0 asistentes Pub → /eventos/a7ada108-3a07-4fd3-8582-23102c68a084` · `T TechNova Summit 2026 18 de sept · 2 asistentes · 0% Publicado → /eventos/f0259473-af92-42ed-bc77-52e7200112f2` · `Ir a Mi Espacio → → /mi-espacio` · `DIC 4 IV Feria Internacional de Turismo del Tolima – FITTCA 2026 06:00 → /eventos/5692d238-6a5a-4cae-be41-6b0f8f35bafe` · `DIC 8 Legends Never Die — Tributo a Juice WRLD 08:00 p. m. → /eventos/a7ada108-3a07-4fd3-8582-23102c68a084`

### Eventos

Ruta: `/eventos`

![Eventos](img-arquitectura/panel/p02.jpg)

- **Títulos** (4): `Eventos` · `Legends Never Die — Tributo a Juice WRLD` · `IV Feria Internacional de Turismo del Tolima – FITTCA 2026` · `TechNova Summit 2026`
- **Botones** (8): `Vista grid` · `Vista lista` · `Vista calendario` · `L Publicado DIC 8 Legends Never Die — Tributo a Juice WRLD Coliseo Med` · `Favorito` · `Acciones` · `Publicado DIC 4 IV Feria Internacional de Turismo del Tolima – FITTCA ` · `T Publicado SEPT 18 TechNova Summit 2026 Sin ubicación · 2 asistentes `
- **Campos** (6): `Buscar por nombre, ciudad, categoría, estado… (text)` · `select-one (select-one) [Organizando y colaborando / Organizando / Colaborando]` · `select-one (select-one) [Todos / Publicados / Borradores / Configuración / En curso / Finalizados / Archivados]` · `select-one (select-one) [Cualquier fecha / Hoy / Esta semana / Este mes / Próximos / Pasados]` · `select-one (select-one) [Modalidad / Presencial / Virtual / Híbrido]` · `select-one (select-one) [Categoría / Cultura / Deportes / Diseño / Educación / Marketing / Música / Negocios / Otros / Tecnología]`
- **Enlaces** (1): `Crear evento → /eventos/nuevo`

### Nuevo evento

Ruta: `/eventos/nuevo`

![Nuevo evento](img-arquitectura/panel/p03.jpg)

- **Títulos** (3): `Importar desde un PDF` · `✦ Crear con IA` · `Información básica`
- **Botones** (9): `¿Qué PDF se lee bien?` · `Describir mi evento` · `1` · `2` · `3` · `4` · `¿No está el tuyo? Dinos cuál falta` · `Cancelar` · `Continuar →`
- **Campos** (4): `Ej: Tech Summit 2026 (text)` · `Describe brevemente tu evento... (textarea)` · `select-one (select-one) [Sin categoría / Cultura / Deportes / Diseño / Educación / Marketing / Música / Negocios / Otros / Tecnología]` · `select-one (select-one) [Físico / Virtual / Híbrido]`
- **Enlaces** (1): `Eventos → /eventos`

### Mi Espacio

Ruta: `/mi-espacio`

![Mi Espacio](img-arquitectura/panel/p04.jpg)

- **Títulos** (7): `Mi Espacio` · `Mi evento` · `Mis tareas` · `Mi calendario` · `Mis recursos` · `Mis notas` · `Mis solicitudes`
- **Botones** (8): `Mi panel` · `Colaborador` · `Perfil de organizador` · `Personalizar` · `Mover widget` · `Opciones del widget` · `Mis tareas` · `Equipo`
- **Campos** (2): `select-one (select-one) [IV Feria Internacional de Turismo del Tolima – FITTCA 2026 / Legends Never Die — Tributo a Juice WRLD / TechNova Summit 2026]` · `Escribir nota rápida… (text)`
- **Enlaces** (3): `Abrir el evento → → /eventos/5692d238-6a5a-4cae-be41-6b0f8f35bafe` · `DIC 4 IV Feria Internacional de Turismo del Tolima – FITTCA 2026 06:00 → /eventos/5692d238-6a5a-4cae-be41-6b0f8f35bafe` · `DIC 8 Legends Never Die — Tributo a Juice WRLD 08:00 p. m. → /eventos/a7ada108-3a07-4fd3-8582-23102c68a084`

### Mis boletas

Ruta: `/mis-boletas`

![Mis boletas](img-arquitectura/panel/p05.jpg)

- **Títulos** (3): `Mis boletas` · `FESTECH IBAGUÉ` · `TechNova Summit 2026`
- **Botones** (2): `Ver QR` · `Transferir a otra persona`
- **Enlaces** (4): `Ver boleta completa → → /mi-ticket/8CJMBL6M` · `Ver boleta completa → → /mi-ticket/GJ2LS2X9` · `Ver boleta completa → → /mi-ticket/YEGZXCFY` · `Ver boleta completa → → /mi-ticket/FMARSSP8`

### Gestbot

Ruta: `/gestbot`

![Gestbot](img-arquitectura/panel/p06.jpg)

- **Botones** (12): `Nueva` · `Borrar` · `ES` · `EN` · `Claro` · `Oscuro` · `¿Qué eventos tengo?` · `Crea un evento llamado "Demo" para el próximo viernes 7pm` · `Analiza este PDF y crea el evento` · `Muéstrame mis recordatorios` · `Adjuntar PDF o foto` · `Enviar`
- **Campos** (1): `Escríbele a Gestbot… (o adjunta un PDF/foto) (textarea)`

### Chat

Ruta: `/chat`

![Chat](img-arquitectura/panel/p07.jpg)

- **Títulos** (2): `Mensajes` · `IV Feria Internacional de Turismo del Tolima – FITTCA 2026`
- **Botones** (5): `IV Feria Internacional de Turismo del Tolima – FITTCA 2026 Publicado` · `Legends Never Die — Tributo a Juice WRLD Publicado` · `TechNova Summit 2026 Publicado` · `Nuevo canal` · `Nuevo mensaje directo`
- **Campos** (1): `Buscar evento… (text)`

### Notificaciones

Ruta: `/notificaciones`

![Notificaciones](img-arquitectura/panel/p08.jpg)

- **Títulos** (3): `Notificaciones` · `Notificaciones push` · `Cómo funciona`

### Recompensas

Ruta: `/recompensas`

![Recompensas](img-arquitectura/panel/p09.jpg)

- **Títulos** (3): `Recompensas` · `Nueva recompensa para clientes` · `Recompensas de clientes`
- **Botones** (5): `Para clientes` · `Para el equipo` · `Crear recompensa` · `Pausar` · `Borrar`
- **Campos** (3): `Ej. Entrada gratis al próximo evento (text)` · `text (text)` · `number (number)`

### Explorar

Ruta: `/app/explorar`

![Explorar](img-arquitectura/panel/p10.jpg)

- **Títulos** (4): `Eventos públicos` · `IV Feria Internacional de Turismo del Tolima – FITTCA 2026` · `Legends Never Die — Tributo a Juice WRLD` · `Feria de Emprendimiento Tolima 2027`
- **Botones** (2): `Eventos` · `Vacantes para eventos`
- **Enlaces** (3): `IV Feria Internacional de Turismo del Tolima – FITTCA 2026 04 de dic d → /explorar/nb` · `EVENTO Legends Never Die — Tributo a Juice WRLD 08 de dic de 2026 · Co → /explorar/legends-never-die-tributo-a-juice-wrld` · `Feria de Emprendimiento Tolima 2027 20 de feb de 2027 Eventos Prueba S → /explorar/feria-de-emprendimiento-tolima-2027`

### Editar evento

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084/editar`

![Editar evento](img-arquitectura/panel/p11.jpg)

- **Títulos** (1): `Editar evento`
- **Botones** (7): `Sube la portada Click o arrastra · JPG/PNG/WEBP · Máx 5 MB · 16:9 reco` · `Agregar` · `8 Dic 2026 · 20:00` · `9 Dic 2026 · 01:00` · `Agregar primer link` · `Cancelar` · `Guardar cambios`
- **Campos** (10): `text (text)` · `textarea (textarea)` · `select-one (select-one) [Sin categoría / Cultura / Deportes / Diseño / Educación / Marketing / Música / Negocios / Otros / Tecnología]` · `select-one (select-one) [Físico / Virtual / Híbrido]` · `Centro de Convenciones, Bogotá (text)` · `Calle 26 # 59-51 (text)` · `Capacidad estimada (number)` · `ej. tu_alias_mp · tu-llave@correo.com (text)` · `https://... (url)` · `ej. Después de pagar, envianos el comprobante a +5 (textarea)`
- **Enlaces** (2): `Eventos → /eventos` · `Legends Never Die — Tributo a Juice WRLD → /eventos/a7ada108-3a07-4fd3-8582-23102c68a084`

### Menú de cuenta (desplegable)

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=comercial&t=boletas`

![Menú de cuenta (desplegable)](img-arquitectura/panel/p14-menu-cuenta.jpg)

- **Títulos** (5): `Entradas y dinero` · `Tipos de ticket` · `Platea numerada` · `Mesa VIP en pista (4 personas)` · `Gradería general`
- **Botones** (13): `Boletas` · `Lo que incluye` · `Plano de venta` · `Proceso de compra` · `Promociones` · `Pagos` · `Dinero` · `Facturación` · `Nuevo ticket` · `Pausar` · `Editar` · `Borrar` · `Copiar enlace`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Campana de notificaciones (abierta)

Ruta: `/inicio`

![Campana de notificaciones (abierta)](img-arquitectura/panel/p15-campana.jpg)

- **Títulos** (6): `Buenos días, juan` · `Eventos activos` · `Mi trabajo` · `Ventas` · `Calendario` · `Actividad reciente`
- **Botones** (6): `Organizador` · `Colaborador` · `Personalizar` · `Acciones rápidas` · `Mover widget` · `Opciones del widget`
- **Enlaces** (6): `I IV Feria Internacional de Turismo del Tolima – FITTCA 2026 4 de dic  → /eventos/5692d238-6a5a-4cae-be41-6b0f8f35bafe` · `L Legends Never Die — Tributo a Juice WRLD 8 de dic · 0 asistentes Pub → /eventos/a7ada108-3a07-4fd3-8582-23102c68a084` · `T TechNova Summit 2026 18 de sept · 2 asistentes · 0% Publicado → /eventos/f0259473-af92-42ed-bc77-52e7200112f2` · `Ir a Mi Espacio → → /mi-espacio` · `DIC 4 IV Feria Internacional de Turismo del Tolima – FITTCA 2026 06:00 → /eventos/5692d238-6a5a-4cae-be41-6b0f8f35bafe` · `DIC 8 Legends Never Die — Tributo a Juice WRLD 08:00 p. m. → /eventos/a7ada108-3a07-4fd3-8582-23102c68a084`

### Explorar · Vacantes para eventos

Ruta: `/app/explorar → Vacantes para eventos`

![Explorar · Vacantes para eventos](img-arquitectura/panel/x-explorar-vacantes.jpg)


## 9.3 Mi Espacio

### Mi Espacio › panel

Ruta: `/mi-espacio?tab=panel`

![Mi Espacio › panel](img-arquitectura/panel/p12-panel.jpg)

- **Títulos** (7): `Mi Espacio` · `Mi evento` · `Mis tareas` · `Mi calendario` · `Mis recursos` · `Mis notas` · `Mis solicitudes`
- **Botones** (8): `Mi panel` · `Colaborador` · `Perfil de organizador` · `Personalizar` · `Mover widget` · `Opciones del widget` · `Mis tareas` · `Equipo`
- **Campos** (2): `select-one (select-one) [IV Feria Internacional de Turismo del Tolima – FITTCA 2026 / Legends Never Die — Tributo a Juice WRLD / TechNova Summit 2026]` · `Escribir nota rápida… (text)`
- **Enlaces** (3): `Abrir el evento → → /eventos/5692d238-6a5a-4cae-be41-6b0f8f35bafe` · `DIC 4 IV Feria Internacional de Turismo del Tolima – FITTCA 2026 06:00 → /eventos/5692d238-6a5a-4cae-be41-6b0f8f35bafe` · `DIC 8 Legends Never Die — Tributo a Juice WRLD 08:00 p. m. → /eventos/a7ada108-3a07-4fd3-8582-23102c68a084`

### Mi Espacio › talento

Ruta: `/mi-espacio?tab=talento`

![Mi Espacio › talento](img-arquitectura/panel/p12-talento.jpg)

- **Títulos** (1): `Perfil de talento`
- **Botones** (8): `Mi panel` · `Colaborador` · `Perfil de talento` · `Perfil de organizador` · `Disponible para vacantes` · `Verificar identidad` · `Subir hoja de vida` · `Guardar perfil`
- **Campos** (4): `Ej. Logística y montaje de eventos (text)` · `Tu experiencia en pocas líneas. (textarea)` · `servicio al cliente, montaje, sonido (text)` · `https:// (text)`
- **Enlaces** (3): `Explorar vacantes → → /vacantes` · `Cambiar → /ajustes?a=perfil` · `Vienen de tu perfil · cambiar → /ajustes?a=perfil`

### Mi Espacio › postulaciones

Ruta: `/mi-espacio?tab=postulaciones`

![Mi Espacio › postulaciones](img-arquitectura/panel/p12-postulaciones.jpg)

- **Títulos** (1): `Mis postulaciones`
- **Botones** (4): `Mi panel` · `Colaborador` · `Mis postulaciones` · `Perfil de organizador`

### Mi Espacio › expositor

Ruta: `/mi-espacio?tab=expositor`

![Mi Espacio › expositor](img-arquitectura/panel/p12-expositor.jpg)

- **Títulos** (1): `Mis stands`
- **Botones** (5): `Mi panel` · `Colaborador` · `Perfil de organizador` · `Mis stands` · `Reintentar`

### Mi Espacio · Colaborador

Ruta: `/mi-espacio → Colaborador`

![Mi Espacio · Colaborador](img-arquitectura/panel/x-miespacio-colaborador.jpg)


### Mi Espacio · Perfil de organizador

Ruta: `/mi-espacio?tab=organizador`

![Mi Espacio · Perfil de organizador](img-arquitectura/panel/x-miespacio-organizador.jpg)


## 9.4 Ajustes

### Ajustes › perfil

Ruta: `/ajustes?a=perfil`

![Ajustes › perfil](img-arquitectura/panel/p13-perfil.jpg)

- **Títulos** (6): `Configuración` · `Información personal` · `Seguridad` · `Cambiar contraseña` · `Sesiones` · `Autenticación en dos pasos (2FA)`
- **Botones** (13): `Organización` · `Espacio de Trabajo` · `Conexiones` · `Preferencias` · `Perfil` · `Logros` · `Integraciones` · `Cambiar foto de perfil` · `Cambiar foto` · `Quitar foto` · `Guardar cambios` · `Actualizar contraseña` · `Cerrar todas las sesiones`
- **Campos** (7): `email (email)` · `text (text)` · `tel (tel)` · `select-one (select-one) [Seleccionar... / 🇨🇴 Colombia / 🇲🇽 México / 🇦🇷 Argentina / 🇨🇱 Chile / 🇵🇪 Perú / 🇪🇨 Ecuador / 🇻🇪 Venezuela / 🇧🇴 Bolivia / 🇵🇾 Paraguay]` · `Dejar vacío para no cambiar (password)` · `Nueva contraseña (password)` · `Confirmar contraseña (password)`

### Ajustes › organizacion

Ruta: `/ajustes?a=organizacion`

![Ajustes › organizacion](img-arquitectura/panel/p13-organizacion.jpg)

- **Títulos** (4): `Organización` · `Quién trabaja contigo` · `Identidad de la organización` · `Marca de tu empresa`
- **Botones** (8): `Organización` · `Espacio de Trabajo` · `Conexiones` · `Preferencias` · `Cambiar foto de perfil` · `Cambiar foto` · `Quitar foto` · `Guardar branding`
- **Campos** (10): `Eventos de mi empresa (text)` · `Experiencias inolvidables (text)` · `color (color)` · `text (text)` · `select-one (select-one) [Inter (moderna) / Space Grotesk (display) / Serif (elegante) / Mono (técnica)]` · `select-one (select-one) [Cuadrado / Sutil / Medio / Redondeado / Muy redondeado]` · `https://tuempresa.com (text)` · `https://instagram.com/tu (text)` · `+57 300 000 0000 (text)` · `© 2026 Tu Empresa · Todos los derechos reservados (text)`
- **Enlaces** (3): `Gestionar por evento → → /eventos` · `VIP host · TechNova Summit 2026 → /eventos/f0259473-af92-42ed-bc77-52e7200112f2` · `Editor · TechNova Summit 2026 → /eventos/f0259473-af92-42ed-bc77-52e7200112f2`

### Ajustes › espacio

Ruta: `/ajustes?a=espacio`

![Ajustes › espacio](img-arquitectura/panel/p13-espacio.jpg)

- **Títulos** (3): `Espacio de Trabajo` · `Pantalla inicial` · `Widgets y layouts`
- **Botones** (9): `Organización` · `Espacio de Trabajo` · `Conexiones` · `Preferencias` · `Inicio (dashboard)` · `Mi Espacio` · `Eventos` · `Restablecer Inicio` · `Restablecer Mi Espacio`

### Ajustes › conexiones

Ruta: `/ajustes?a=conexiones`

![Ajustes › conexiones](img-arquitectura/panel/p13-conexiones.jpg)

- **Títulos** (5): `Conexiones` · `Mercado Pago` · `Cómo funciona` · `Tu cuenta de Claude` · `GESTEK dentro de Claude`
- **Pestañas** (3): `claude.ai (activa)` · `Claude Code` · `Otro cliente MCP`
- **Botones** (12): `Organización` · `Espacio de Trabajo` · `Conexiones` · `Preferencias` · `Conectar cuenta` · `Conectar` · `Copiar` · `claude.ai` · `Claude Code` · `Otro cliente MCP` · `Cortar` · `Conectar desde Claude Code o Claude Desktop`
- **Campos** (3): `APP_USR-... (password)` · `APP_USR-xxxxxxxx-... (text)` · `sk-ant-... (password)`
- **Enlaces** (2): `developers.mercadopago.com → https://www.mercadopago.com.co/developers/panel/app` · `console.anthropic.com → API Keys → https://console.anthropic.com/settings/keys`

### Ajustes › preferencias

Ruta: `/ajustes?a=preferencias`

![Ajustes › preferencias](img-arquitectura/panel/p13-preferencias.jpg)

- **Títulos** (6): `Preferencias` · `Apariencia` · `Notificaciones push` · `Cómo funciona` · `Idioma` · `Accesibilidad`
- **Botones** (8): `Organización` · `Espacio de Trabajo` · `Conexiones` · `Preferencias` · `Oscuro` · `Claro` · `Español` · `English`

### Ajustes › conexiones › Claude Code

Ruta: `/ajustes?a=conexiones`

![Ajustes › conexiones › Claude Code](img-arquitectura/panel/p13-conexiones__1.jpg)

- **Títulos** (5): `Conexiones` · `Mercado Pago` · `Cómo funciona` · `Tu cuenta de Claude` · `GESTEK dentro de Claude`
- **Pestañas** (3): `claude.ai` · `Claude Code (activa)` · `Otro cliente MCP`
- **Botones** (12): `Organización` · `Espacio de Trabajo` · `Conexiones` · `Preferencias` · `Conectar cuenta` · `Conectar` · `Copiar` · `claude.ai` · `Claude Code` · `Otro cliente MCP` · `Cortar` · `Conectar desde Claude Code o Claude Desktop`
- **Campos** (3): `APP_USR-... (password)` · `APP_USR-xxxxxxxx-... (text)` · `sk-ant-... (password)`
- **Enlaces** (3): `developers.mercadopago.com → https://www.mercadopago.com.co/developers/panel/app` · `console.anthropic.com → API Keys → https://console.anthropic.com/settings/keys` · `Ajustes → Conexiones → /ajustes?a=conexiones`

### Ajustes › conexiones › Otro cliente MCP

Ruta: `/ajustes?a=conexiones`

![Ajustes › conexiones › Otro cliente MCP](img-arquitectura/panel/p13-conexiones__2.jpg)

- **Títulos** (5): `Conexiones` · `Mercado Pago` · `Cómo funciona` · `Tu cuenta de Claude` · `GESTEK dentro de Claude`
- **Pestañas** (3): `claude.ai` · `Claude Code` · `Otro cliente MCP (activa)`
- **Botones** (12): `Organización` · `Espacio de Trabajo` · `Conexiones` · `Preferencias` · `Conectar cuenta` · `Conectar` · `Copiar` · `claude.ai` · `Claude Code` · `Otro cliente MCP` · `Cortar` · `Conectar desde Claude Code o Claude Desktop`
- **Campos** (3): `APP_USR-... (password)` · `APP_USR-xxxxxxxx-... (text)` · `sk-ant-... (password)`
- **Enlaces** (2): `developers.mercadopago.com → https://www.mercadopago.com.co/developers/panel/app` · `console.anthropic.com → API Keys → https://console.anthropic.com/settings/keys`

## 9.5 Workspace

### Resumen › general

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=resumen&t=general`

![Resumen › general](img-arquitectura/panel/w-resumen-general.jpg)

- **Títulos** (7): `Resumen` · `Legends Never Die — Tributo a Juice WRLD` · `Mi trabajo` · `Equipo del evento` · `Sugerencias de Gestbot` · `Información general` · `Acciones del evento`
- **Botones** (7): `Resumen` · `Analytics` · `Reporte` · `Ver tareas →` · `Editar información del evento` · `Enviar anuncio al equipo` · `Eliminar evento`
- **Enlaces** (5): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld` · `Gestionar equipo → → /eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=equipo&t=equipo` · `Escribir al equipo en los chats → → /eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=mensajes&t=chat` · `Revisar ahora → /gestbot?evento=a7ada108-3a07-4fd3-8582-23102c68a084`

### Resumen › analytics

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=resumen&t=analytics`

![Resumen › analytics](img-arquitectura/panel/w-resumen-analytics.jpg)

- **Títulos** (6): `Resumen` · `Analytics` · `Visitas y tickets por día` · `Origen del tráfico` · `Ventas por tipo de boleta` · `Top referrers`
- **Botones** (6): `Resumen` · `Analytics` · `Reporte` · `7 días` · `30 días` · `90 días`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Resumen › reporte

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=resumen&t=reporte`

![Resumen › reporte](img-arquitectura/panel/w-resumen-reporte.jpg)

- **Títulos** (3): `Resumen` · `Reporte del evento` · `Legends Never Die — Tributo a Juice WRLD`
- **Botones** (4): `Resumen` · `Analytics` · `Reporte` · `Imprimir / Guardar PDF`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Tu página › landing

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=pagina&t=landing`

![Tu página › landing](img-arquitectura/panel/w-pagina-landing.jpg)

- **Títulos** (1): `Tu página`
- **Botones** (11): `Landing` · `Publicación` · `Formularios` · `Marca` · `SEO` · `Desktop` · `Tablet` · `Mobile` · `Recargar` · `{ } Modo desarrollador` · `Editar página pública`
- **Enlaces** (3): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld` · `Abrir → /explorar/legends-never-die-tributo-a-juice-wrld`

### Tu página › publicacion

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=pagina&t=publicacion`

![Tu página › publicacion](img-arquitectura/panel/w-pagina-publicacion.jpg)

- **Títulos** (2): `Tu página` · `Publicación`
- **Botones** (9): `Landing` · `Publicación` · `Formularios` · `Marca` · `SEO` · `La página de GESTEK El evento vive aquí.` · `Mi propia web El enlace lleva a tu sitio.` · `Mi web, con GESTEK dentro Tu sitio, nuestras secciones.` · `Guardar`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Tu página › formularios

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=pagina&t=formularios`

![Tu página › formularios](img-arquitectura/panel/w-pagina-formularios.jpg)

- **Títulos** (2): `Tu página` · `Formulario de compra`
- **Botones** (15): `Landing` · `Publicación` · `Formularios` · `Marca` · `SEO` · `Todas las boletas · 0` · `Platea numerada · 0` · `Mesa VIP en pista (4 personas) · 0` · `Gradería general · 0` · `+ Ficha de caracterización · 22` · `+ Contacto básico · 3` · `+ Expositor / stand · 9` · `↑ Desde Excel o CSV` · `+ Agregar pregunta` · `Guardar cambios`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Tu página › whitelabel

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=pagina&t=whitelabel`

![Tu página › whitelabel](img-arquitectura/panel/w-pagina-whitelabel.jpg)

- **Títulos** (6): `Tu página` · `Identidad` · `Colores` · `Tipografía y estilo` · `Dominio de los enlaces` · `Footer y redes`
- **Botones** (12): `Landing` · `Publicación` · `Formularios` · `Marca` · `SEO` · `Subir` · `GESTEK` · `Noche` · `Esmeralda` · `Fuego` · `Claro` · `Guardar White Label`
- **Campos** (13): `Ej. TechLive Events (text)` · `El futuro de la tecnología, hoy. (text)` · `URL del logo o subir (text)` · `URL del favicon o subir (text)` · `color (color)` · `text (text)` · `select-one (select-one) [Por defecto (Inter + Space Grotesk) / Sans — Inter / Display — Space Grotesk / Serif — Georgia / Mono — JetBrains]` · `select-one (select-one) [Por defecto / Rectos / Suaves / Medios / Amplios / Máximos]` · `eventos.miempresa.com (text)` · `© 2026 TechLive Events. Todos los derechos reserva (text)` · `https://… (text)` · `https://instagram.com/… (text)` · `+57 300 000 0000 (text)`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Tu página › seo

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=pagina&t=seo`

![Tu página › seo](img-arquitectura/panel/w-pagina-seo.jpg)

- **Títulos** (3): `Tu página` · `Buscadores y redes` · `Seguimiento y píxeles`
- **Botones** (7): `Landing` · `Publicación` · `Formularios` · `Marca` · `SEO` · `Subir` · `Guardar SEO`
- **Campos** (7): `Legends Never Die — Tributo a Juice WRLD (text)` · `https://gestekeventost.dpdns.org/explorar/legends- (text)` · `Cómo aparece el evento en Google y al compartir el (textarea)` · `conferencia, tecnología, bogotá (text)` · `1200×630 px · por defecto usa la portada (text)` · `G-XXXXXXX (text)` · `1234567890 (text)`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Actividades › calendario

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=actividades&t=calendario`

![Actividades › calendario](img-arquitectura/panel/w-actividades-calendario.jpg)

- **Títulos** (7): `Actividades del evento` · `Apertura de puertas` · `Firma de pósters con la banda` · `DJ Lucid — set de apertura` · `Batalla de freestyle 999` · `999 Live Band — Legends Never Die` · `Cierre — DJ Lucid b2b Sara Wrld`
- **Botones** (21): `Calendario` · `Torneos` · `Rueda de negocios` · `Speakers` · `Ranking` · `Sesiones` · `Nuevo sub-evento` · `3 choques de horario Sub-eventos que se solapan en la misma sala. Toca` · `Lista` · `Día` · `Semana` · `Mes` · `Salas` · `Todos` · `Charla` · `Competencia` · `¿Falta tu tipo de sub-evento? Pídenoslo` · `o créalo tú` · `Editar` · `Borrar` · `INSCRIPCIÓN · 0/50`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Actividades › torneos

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=actividades&t=torneos`

![Actividades › torneos](img-arquitectura/panel/w-actividades-torneos.jpg)

- **Títulos** (2): `Actividades del evento` · `Batalla de freestyle 999`
- **Botones** (16): `Calendario` · `Torneos` · `Rueda de negocios` · `Speakers` · `Ranking` · `+ Organizar por categorías` · `Batalla de freestyle 999 FREESTYLE RAP` · `+ Nuevo torneo` · `Borrar torneo` · `Equipos` · `Calificación` · `+ Agregar equipo` · `Importar desde boletas` · `Datos que pide` · `Iniciar torneo (6 equipos)` · `Quitar`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Actividades › speakers

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=actividades&t=speakers`

![Actividades › speakers](img-arquitectura/panel/w-actividades-speakers.jpg)

- **Títulos** (2): `Actividades del evento` · `Speakers`
- **Botones** (8): `Calendario` · `Torneos` · `Rueda de negocios` · `Speakers` · `Ranking` · `Nuevo speaker` · `Editar` · `Borrar`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Actividades › ranking

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=actividades&t=ranking`

![Actividades › ranking](img-arquitectura/panel/w-actividades-ranking.jpg)

- **Títulos** (2): `Actividades del evento` · `Ranking`
- **Botones** (6): `Calendario` · `Torneos` · `Speakers` · `Ranking` · `Equipo` · `Expositores`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Zonas › zonas

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=zonas&t=zonas`

![Zonas › zonas](img-arquitectura/panel/w-zonas-zonas.jpg)

- **Títulos** (2): `Zonas del evento` · `Zonas de interés`
- **Botones** (13): `Zonas de interés` · `Mapa del evento` · `Aforo por zonas` · `Stands` · `Accesos e ingresos` · `✕` · `9 / 120 dentro · 4 actividades · Sin stands · No está en el plano Ver ` · `6 / 400 dentro · 1 actividad · Sin stands · No está en el plano Ver zo` · `8 / 900 dentro · Sin actividades · Sin stands · No está en el plano Ve` · `0 / 900 dentro · Sin actividades · Sin stands · No está en el plano Ve` · `3 / 250 dentro · 1 actividad · 4 stands · No está en el plano Ver zona` · `0 dentro · Sin actividades · Sin stands · No está en el plano Ver zona` · `+ Añadir zona`
- **Campos** (3): `Nombre de la zona (text)` · `select-one (select-one) [Del evento / De ingreso / Evacuación / Otra]` · `Aforo máximo de la zona (number)`
- **Enlaces** (3): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld` · `Colocarlas → → /eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=zonas&t=mapa`

### Zonas › mapa

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=zonas&t=mapa`

![Zonas › mapa](img-arquitectura/panel/w-zonas-mapa.jpg)

- **Títulos** (2): `Zonas del evento` · `Mapa del evento`
- **Botones** (17): `Zonas de interés` · `Mapa del evento` · `Aforo por zonas` · `Stands` · `Accesos e ingresos` · `Guardar mapa` · `Subir` · `Expos` · `Sub-ev.` · `Puntos` · `Zonas` · `Puertas` · `9 999 Merch Oficial ＋` · `B Barra Lucid Dreams ＋` · `F Food truck Wishing Well ＋` · `S Sello 999 Records ＋` · `S Stand patrocinador · Radio Urbana 94.5 ＋`
- **Campos** (2): `Sube una imagen del plano/mapa (text)` · `Enseñar el aforo de las zonas en el mapa público E (checkbox)`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Zonas › aforo

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=zonas&t=aforo`

![Zonas › aforo](img-arquitectura/panel/w-zonas-aforo.jpg)

- **Títulos** (2): `Zonas del evento` · `Aforo por zonas`
- **Botones** (21): `Zonas de interés` · `Mapa del evento` · `Aforo por zonas` · `Stands` · `Accesos e ingresos` · `En vivo` · `Limpiar todo` · `Reporte` · `Pista VIP 9/120` · `Platea 6/400` · `Zona de merch y comidas 3/250` · `Gradería Norte 8/900` · `Pista VIP 9 / 120 Holgada 9 entradas · 0 salidas` · `− Salida` · `+ Entrada` · `Tomar reporte` · `Limpiar` · `Platea 6 / 400 Holgada 6 entradas · 0 salidas` · `Gradería Norte 8 / 900 Holgada 8 entradas · 0 salidas` · `Gradería Sur 0 / 900 Sin gente 0 entradas · 0 salidas` · `Zona de merch y comidas 3 / 250 Holgada 5 entradas · 2 salidas`
- **Campos** (1): `number (number)`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Zonas › stands

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=zonas&t=stands`

![Zonas › stands](img-arquitectura/panel/w-zonas-stands.jpg)

- **Títulos** (2): `Zonas del evento` · `Stands`
- **Botones** (12): `Zonas de interés` · `Mapa del evento` · `Aforo por zonas` · `Stands` · `Accesos e ingresos` · `Bolsa de puntos` · `Pasaporte` · `Motivos` · `Historial` · `+ Agregar stand` · `Editar` · `Eliminar`
- **Enlaces** (3): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld` · `Ver sus citas y horarios → /eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=actividades&t=networking`

### Zonas › accesos

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=zonas&t=accesos`

![Zonas › accesos](img-arquitectura/panel/w-zonas-accesos.jpg)

- **Títulos** (2): `Zonas del evento` · `Accesos e ingresos`
- **Botones** (13): `Zonas de interés` · `Mapa del evento` · `Aforo por zonas` · `Stands` · `Accesos e ingresos` · `Reportar` · `✕` · `Platea numerada` · `Mesa VIP en pista (4 personas)` · `Gradería general` · `juan medina × Quitar` · `✓ juan medina` · `+ Añadir puerta`
- **Campos** (3): `Reportar algo: cola en la puerta, incidente… (text)` · `Ej. Entrada principal, Entrada VIP, Puerta Norte (text)` · `select-one (select-one) [Al recinto en general / Pista VIP (aforo 120) / Platea (aforo 400) / Gradería Norte (aforo 900) / Gradería Sur (aforo 900) / Zona de merch y comidas (aforo 250) / Puerta 1 · Calle 80 / Puerta VIP · Parqueadero / Acceso de producción]`
- **Enlaces** (3): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld` · `Zonas de interés → Las zonas del recinto —tarima, zona VIP, patio de c → /eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=zonas&t=zonas`

### Entradas y dinero › boletas

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=comercial&t=boletas`

![Entradas y dinero › boletas](img-arquitectura/panel/w-comercial-boletas.jpg)

- **Títulos** (5): `Entradas y dinero` · `Tipos de ticket` · `Platea numerada` · `Mesa VIP en pista (4 personas)` · `Gradería general`
- **Botones** (13): `Boletas` · `Lo que incluye` · `Plano de venta` · `Proceso de compra` · `Promociones` · `Pagos` · `Dinero` · `Facturación` · `Nuevo ticket` · `Pausar` · `Editar` · `Borrar` · `Copiar enlace`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Entradas y dinero › derechos

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=comercial&t=derechos`

![Entradas y dinero › derechos](img-arquitectura/panel/w-comercial-derechos.jpg)

- **Títulos** (5): `Entradas y dinero` · `Lo que incluye` · `Bebida de bienvenida` · `Servicio de mesa (botella)` · `Poster conmemorativo`
- **Botones** (13): `Boletas` · `Lo que incluye` · `Plano de venta` · `Proceso de compra` · `Promociones` · `Pagos` · `Dinero` · `Facturación` · `Añadir` · `Bebida de bienvenida Por persona · una vez en todo el evento · 2 tipos` · `Eliminar` · `Servicio de mesa (botella) Del grupo · una vez en todo el evento · 1 t` · `Poster conmemorativo Por persona · una vez en todo el evento · 3 tipos`
- **Campos** (1): `Activo (checkbox)`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Entradas y dinero › plano

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=comercial&t=plano`

![Entradas y dinero › plano](img-arquitectura/panel/w-comercial-plano.jpg)

- **Títulos** (6): `Entradas y dinero` · `Plano de venta` · `Platea` · `Pista VIP` · `Gradería Norte` · `Gradería Sur`
- **Botones** (80): `Boletas` · `Lo que incluye` · `Plano de venta` · `Proceso de compra` · `Promociones` · `Pagos` · `Dinero` · `Facturación` · `Ver como lo verá quien compra` · `Colocar el recinto` · `Guardar este recinto para otros eventos` · `+ Sitios` · `Renombrar` · `Borrar` · `Fila A1` · `Fila A2` · `Fila A3` · `Fila A4` · `Fila A5` · `Fila A6` · `Fila A7` · `Fila A8` · `Fila A9` · `Fila A10` · `Fila A11` · `Fila A12` · `Fila A13` · `Fila A14` · `Fila B1` · `Fila B2` · `Fila B3` · `Fila B4` · `Fila B5` · `Fila B6` · `Fila B7` · `Fila B8` · `Fila B9` · `Fila B10` · `Fila B11` · `Fila B12` · `Fila B13` · `Fila B14` · `Fila C1` · `Fila C2` · `Fila C3` · `Fila C4` · `Fila C5` · `Fila C6` · `Fila C7` · `Fila C8` · `Fila C9` · `Fila C10` · `Fila C11` · `Fila C12` · `Fila C13` · `Fila C14` · `Fila D1` · `Fila D2` · `Fila D3` · `Fila D4` · `Fila D5` · `Fila D6` · `Fila D7` · `Fila D8` · `Fila D9` · `Fila D10` · `Fila D11` · `Fila D12` · `Fila D13` · `Fila D14` · `Fila E1` · `Fila E2` · `Fila E3` · `Fila E4` · `Fila E5` · `Fila E6` · `Fila E7` · `Fila E8` · `Fila E9` · `Fila E10`
- **Campos** (1): `select-one (select-one) [— sin precio, no se venden — / Platea numerada / Mesa VIP en pista (4 personas) / Gradería general]`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Entradas y dinero › checkout

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=comercial&t=checkout`

![Entradas y dinero › checkout](img-arquitectura/panel/w-comercial-checkout.jpg)

- **Títulos** (6): `Entradas y dinero` · `Reglas de la compra` · `Tamaño del recuadro` · `Términos y datos personales` · `Términos del evento` · `Confirmación post-compra`
- **Botones** (16): `Boletas` · `Lo que incluye` · `Plano de venta` · `Proceso de compra` · `Promociones` · `Pagos` · `Dinero` · `Facturación` · `Editar formulario` · `Escribirlo aquí` · `Enlazar el mío` · `Empezar desde un borrador` · `Guardar términos` · `Guardar proceso de compra` · `Compra` · `Confirmación`
- **Campos** (11): `Sin límite (number)` · `select-one (select-one) [Automático / Estrecho / Medio / Ancho / Muy ancho]` · `select-one (select-one) [Normal (90%) / Alto (95%) / Casi pantalla completa]` · `COPIAR DE OTRO EVENTO (select-one) [Elegir… / IV Feria Internacional de Turismo del Tolima – FITTCA 2026 / TechNova Summit 2026]` · `QUIÉN RESPONDE POR LOS DATOS (text)` · `CONTACTO PARA RECLAMOS (email)` · `Escribe aquí, o empieza desde el borrador de abajo (textarea)` · `¡Reserva confirmada! (text)` · `https://tu-sitio.com/gracias (text)` · `Muestra este QR en la entrada del evento. También  (textarea)` · `https://tu-sitio.com/mi-entrada/{codigo} (text)`
- **Enlaces** (4): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld` · `Configurar pagos → /eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=comercial&t=pagos` · `Ver cómo queda en público → /explorar/legends-never-die-tributo-a-juice-wrld/legal`

### Entradas y dinero › promociones

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=comercial&t=promociones`

![Entradas y dinero › promociones](img-arquitectura/panel/w-comercial-promociones.jpg)

- **Títulos** (2): `Entradas y dinero` · `Nueva promoción`
- **Botones** (11): `Boletas` · `Lo que incluye` · `Plano de venta` · `Proceso de compra` · `Promociones` · `Pagos` · `Dinero` · `Facturación` · `Crear promoción` · `Pausar` · `Eliminar`
- **Campos** (7): `PREVENTA25 (text)` · `Preventa hasta agotar cupos (text)` · `select-one (select-one) [% de descuento / Monto fijo (COP)]` · `number (number)` · `select-one (select-one) [Todas las boletas / Platea numerada / Mesa VIP en pista (4 personas) / Gradería general]` · `datetime-local (datetime-local)` · `Ilimitado (number)`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Entradas y dinero › pagos

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=comercial&t=pagos`

![Entradas y dinero › pagos](img-arquitectura/panel/w-comercial-pagos.jpg)

- **Títulos** (5): `Entradas y dinero` · `Bre-B (transferencia directa)` · `Wompi · Nequi, Bre-B, tarjetas` · `Mercado Pago` · `¿Cómo se cobra?`
- **Botones** (12): `Boletas` · `Lo que incluye` · `Plano de venta` · `Proceso de compra` · `Promociones` · `Pagos` · `Dinero` · `Facturación` · `Subir` · `Guardar configuración` · `Conectar Wompi` · `Conectar cuenta`
- **Campos** (9): `@tullave, celular o correo (text)` · `URL del QR o subir (text)` · `Ej. Transfiere el valor exacto y guarda el comprob (textarea)` · `pub_test_… o pub_prod_… (text)` · `test_integrity_… (password)` · `test_events_… (password)` · `prv_test_… (password)` · `APP_USR-... (password)` · `APP_USR-xxxxxxxx-... (text)`
- **Enlaces** (4): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld` · `comercios.wompi.co → https://comercios.wompi.co/` · `developers.mercadopago.com → https://www.mercadopago.com.co/developers/panel/app`

### Entradas y dinero › dinero (error de adaptador MySQL)

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=comercial&t=dinero`

![Entradas y dinero › dinero (error de adaptador MySQL)](img-arquitectura/panel/w-comercial-dinero.jpg)

- **Títulos** (1): `Entradas y dinero`
- **Botones** (8): `Boletas` · `Lo que incluye` · `Plano de venta` · `Proceso de compra` · `Promociones` · `Pagos` · `Dinero` · `Facturación`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Entradas y dinero › facturacion

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=comercial&t=facturacion`

![Entradas y dinero › facturacion](img-arquitectura/panel/w-comercial-facturacion.jpg)

- **Títulos** (1): `Entradas y dinero`
- **Botones** (9): `Boletas` · `Lo que incluye` · `Plano de venta` · `Proceso de compra` · `Promociones` · `Pagos` · `Dinero` · `Facturación` · `Exportar CSV (contabilidad)`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Asistentes › clientes

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=asistentes&t=clientes`

![Asistentes › clientes](img-arquitectura/panel/w-asistentes-clientes.jpg)

- **Títulos** (2): `Asistentes` · `Clientes`
- **Botones** (13): `Clientes` · `Escanear` · `Acreditación` · `Quién entra` · `Invitaciones` · `Ingresos por hora` · `Exportar PDF` · `Exportar Excel` · `Importar Excel` · `Reparto sin correo` · `Ver detalle` · `Acciones` · `(una fila por asistente: 28 nombres de ejemplo)`
- **Campos** (3): `Nombre, cédula, correo o código… (text)` · `select-one (select-one) [Todas las boletas / Platea numerada / Mesa VIP en pista (4 personas) / Gradería general]` · `select-one (select-one) [Todos los estados / Sin pagar / Emitido / Pagado / Asistió / Reembolsado / Inválido]`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Asistentes › checkin

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=asistentes&t=checkin`

![Asistentes › checkin](img-arquitectura/panel/w-asistentes-checkin.jpg)

- **Títulos** (3): `Asistentes` · `Check-in` · `Esta sesión · 0`
- **Botones** (19): `Clientes` · `Escanear` · `Acreditación` · `Quién entra` · `Invitaciones` · `Ingresos por hora` · `Puerta 1 · Calle 80` · `Puerta VIP · Parqueadero` · `Acceso de producción` · `Ahora no` · `Check-in` · `Reingreso` · `Sub-evento` · `Puntos` · `Canjear` · `Entregar` · `Código` · `Cámara` · `Validar`
- **Campos** (1): `ABCD1234 (text)`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Asistentes › acreditacion

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=asistentes&t=acreditacion`

![Asistentes › acreditacion](img-arquitectura/panel/w-asistentes-acreditacion.jpg)

- **Títulos** (2): `Asistentes` · `Diseño de la escarapela`
- **Botones** (21): `Clientes` · `Escanear` · `Acreditación` · `Quién entra` · `Invitaciones` · `Ingresos por hora` · `Diseñar escarapela` · `Diseñar carné digital` · `Imprimir en etiquetadora` · `Tarjeta (85×54 mm)` · `Escarapela (90×55 mm)` · `Mini (70×40 mm)` · `Badge US (102×76 mm)` · `A7 (74×105 mm)` · `A6 (105×148 mm)` · `Colgante (100×150 mm)` · `A5 grande (148×210 mm)` · `Cuadrada (100×100 mm)` · `Subir` · `+ Añadir dato` · `Guardar diseño`
- **Campos** (16): `Logo de la empresa o del evento (text)` · `Logo (checkbox)` · `Nombre (checkbox)` · `Tipo / rol (checkbox)` · `Código QR (checkbox)` · `Código en texto (checkbox)` · `color (color)` · `Borde fino alrededor — ayuda a recortar (checkbox)` · `Imagen de fondo de la escarapela (text)` · `Color de la banda para Platea numerada (color)` · `Color del papel para Platea numerada (color)` · `Color de la banda para Mesa VIP en pista (4 person (color)` · `Color del papel para Mesa VIP en pista (4 personas (color)` · `Color de la banda para Gradería general (color)` · `Color del papel para Gradería general (color)` · `Usar estos colores en la página del evento La tarj (checkbox)`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Asistentes › acreditados

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=asistentes&t=acreditados`

![Asistentes › acreditados](img-arquitectura/panel/w-asistentes-acreditados.jpg)

- **Títulos** (2): `Asistentes` · `Quién entra`
- **Botones** (6): `Clientes` · `Escanear` · `Acreditación` · `Quién entra` · `Invitaciones` · `Ingresos por hora`
- **Campos** (3): `Nombre, documento o boleta (text)` · `select-one (select-one) [Todas las boletas]` · `Sólo los que faltan (checkbox)`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Asistentes › previos

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=asistentes&t=previos`

![Asistentes › previos](img-arquitectura/panel/w-asistentes-previos.jpg)

- **Títulos** (2): `Asistentes` · `Nueva invitación`
- **Botones** (8): `Clientes` · `Escanear` · `Acreditación` · `Quién entra` · `Invitaciones` · `Ingresos por hora` · `Lista de espera` · `Crear invitación`
- **Campos** (3): `Nombre y apellido (text)` · `invitado@correo.com (email)` · `select-one (select-one) [VIP / Prensa / Speaker / Patrocinador / Cortesía]`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Asistentes › porhora

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=asistentes&t=porhora`

![Asistentes › porhora](img-arquitectura/panel/w-asistentes-porhora.jpg)

- **Títulos** (3): `Asistentes` · `Ingresos por hora` · `Viernes, 04 De Dic`
- **Botones** (7): `Clientes` · `Escanear` · `Acreditación` · `Quién entra` · `Invitaciones` · `Ingresos por hora` · `Descargar`
- **Campos** (1): `select-one (select-one) [5 min / 10 min / 15 min / 30 min / 60 min]`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Equipo › equipo

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=equipo&t=equipo`

![Equipo › equipo](img-arquitectura/panel/w-equipo-equipo.jpg)

- **Títulos** (5): `Equipo y tareas` · `Roles del evento` · `Miembros` · `Ranking del equipo` · `Auditoría`
- **Botones** (9): `Equipo y roles` · `Tareas` · `Vacantes` · `Sugerencias` · `Documentos` · `Nuevo rol` · `Editar` · `Borrar` · `Invitar a alguien`
- **Campos** (1): `select-one (select-one) [Todo lo que pasó / agente.agregar_patrocinador / agente.guardar_pagina_html / agente.publicar_evento / derecho_creado / Editó el evento / Creó un rol / Borró un sub-evento / Agregó un sub-evento / Editó un sub-evento]`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Equipo › tareas

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=equipo&t=tareas`

![Equipo › tareas](img-arquitectura/panel/w-equipo-tareas.jpg)

- **Títulos** (2): `Equipo y tareas` · `Tareas`
- **Botones** (14): `Equipo y roles` · `Tareas` · `Vacantes` · `Sugerencias` · `Documentos` · `Kanban` · `Lista` · `Nueva tarea` · `Publicar el cartel definitivo en redes Con horarios de DJ Lucid y 999 ` · `Cargar stock de bebida de bienvenida 120 cócteles para Pista VIP y Pla` · `Probar lectores QR en Puerta 1 y Puerta VIP ALTA Hacer check-in de pru` · `Imprimir 300 manillas para Platea ALTA Color morado, con numeración. L` · `Confirmar rider técnico con 999 Live Band URGENTE Backline, monitores ` · `Cerrar contrato del food truck BAJA Firmado y con copia en Documentos.`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Equipo › vacantes

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=equipo&t=vacantes`

![Equipo › vacantes](img-arquitectura/panel/w-equipo-vacantes.jpg)

- **Títulos** (1): `Equipo y tareas`
- **Botones** (11): `Equipo y roles` · `Tareas` · `Vacantes` · `Sugerencias` · `Documentos` · `Mis vacantes` · `Buscar talento` · `+ Nueva vacante` · `0 postulantes` · `Editar` · `Eliminar`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Equipo › solicitudes

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=equipo&t=solicitudes`

![Equipo › solicitudes](img-arquitectura/panel/w-equipo-solicitudes.jpg)

- **Títulos** (2): `Equipo y tareas` · `Sugerencias del equipo`
- **Botones** (10): `Equipo y roles` · `Tareas` · `Vacantes` · `Sugerencias` · `Documentos` · `Todas` · `Abierta` · `En revisión` · `Resuelta` · `Descartada`
- **Campos** (2): `select-one (select-one) [Abierta / En revisión / Resuelta / Descartada]` · `Tu respuesta para el autor… (textarea)`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Equipo › documentos

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=equipo&t=documentos`

![Equipo › documentos](img-arquitectura/panel/w-equipo-documentos.jpg)

- **Títulos** (1): `Equipo y tareas`
- **Botones** (6): `Equipo y roles` · `Tareas` · `Vacantes` · `Sugerencias` · `Documentos` · `Sube o arrastra un documento PDF · imágenes · Word (.docx) · Excel (.x`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Mensajes › chat

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=mensajes&t=chat`

![Mensajes › chat](img-arquitectura/panel/w-mensajes-chat.jpg)

- **Títulos** (2): `Mensajes` · `General`
- **Botones** (29): `Chats` · `Anuncios` · `Emails` · `Nuevo canal` · `General` · `Crear subgrupo` · `Anclar General` · `Archivar General` · `Logística STAFF` · `Anclar Logística` · `Archivar Logística` · `Renombrar Logística` · `Borrar Logística` · `Atención STAFF` · `Anclar Atención` · `Archivar Atención` · `Renombrar Atención` · `Borrar Atención` · `Acceso STAFF` · `Anclar Acceso` · `Archivar Acceso` · `Renombrar Acceso` · `Borrar Acceso` · `Producción` · `Anclar Producción` · `Archivar Producción` · `Adjuntar imagen` · `Mantén presionado para grabar audio` · `Enviar`
- **Campos** (1): `Escribe en #General... (textarea)`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Mensajes › anuncios

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=mensajes&t=anuncios`

![Mensajes › anuncios](img-arquitectura/panel/w-mensajes-anuncios.jpg)

- **Títulos** (2): `Mensajes` · `Anuncios`
- **Botones** (4): `Chats` · `Anuncios` · `Emails` · `Redactar anuncio`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Mensajes › emails

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=mensajes&t=emails`

![Mensajes › emails](img-arquitectura/panel/w-mensajes-emails.jpg)

- **Títulos** (3): `Mensajes` · `Enviar desde tu propio correo` · `Confirmación de compra`
- **Botones** (19): `Chats` · `Anuncios` · `Emails` · `Probar conexión` · `Guardar y probar` · `Confirmación de compra Al comprar/reservar. Incluye QR y código.` · `Bienvenida Primer correo al inscribirse. Por ahora solo puedes guardar` · `Recordatorio (1 día antes) Antes del evento. El backend también manda ` · `Cancelación Si se cancela una boleta o el evento. Por ahora solo puede` · `Campaña personalizada Envío manual a un segmento que elijas.` · `{{nombre}}` · `{{evento}}` · `{{fecha}}` · `{{lugar}}` · `{{tipo_boleta}}` · `{{codigo}}` · `Subir` · `Enviarme una prueba` · `Guardar plantillas`
- **Campos** (18): `mail.tudominio.com (text)` · `select-one (select-one) [465 · SSL / 587 · STARTTLS]` · `eventos@tudominio.com (text)` · `password (password)` · `Legends Never Die — Tributo a Juice WRLD (text)` · `mismo dominio (text)` · `text (text)` · `Asunto del correo (text)` · `Título grande dentro del correo (text)` · `Contenido del correo… (textarea)` · `Ver mi boleta (text)` · `https://… (text)` · `Cabecera del correo (text)` · `Pie del correo (text)` · `color (color)` · `#12100B (text)` · `Incluir QR de la boleta (checkbox)` · `Pie de página (opcional) (text)`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Configuración › general

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=configuracion&t=general`

![Configuración › general](img-arquitectura/panel/w-configuracion-general.jpg)

- **Títulos** (3): `Configuración` · `Información del evento` · `Rueda de negocios`
- **Botones** (5): `General` · `Integraciones` · `Automatizaciones` · `Usar como plantilla` · `Guardar`
- **Campos** (2): `Este evento tiene rueda de negocios (checkbox)` · `Máximo de citas por participante: Sin tope (number)`
- **Enlaces** (3): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld` · `Editar información completa → /eventos/a7ada108-3a07-4fd3-8582-23102c68a084/editar`

### Configuración › integraciones

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=configuracion&t=integraciones`

![Configuración › integraciones](img-arquitectura/panel/w-configuracion-integraciones.jpg)

- **Títulos** (3): `Configuración` · `Integraciones` · `Google Calendar`
- **Botones** (3): `General` · `Integraciones` · `Automatizaciones`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Configuración › automatizaciones

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=configuracion&t=automatizaciones`

![Configuración › automatizaciones](img-arquitectura/panel/w-configuracion-automatizaciones.jpg)

- **Títulos** (2): `Configuración` · `Automatizaciones`
- **Botones** (4): `General` · `Integraciones` · `Automatizaciones` · `+ Nueva automatización`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Tu página › landing › Editar página pública

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=pagina&t=landing`

![Tu página › landing › Editar página pública](img-arquitectura/panel/w-pagina-landing-editor.jpg)

- **Títulos** (1): `Tu página`
- **Botones** (19): `Landing` · `Publicación` · `Formularios` · `Marca` · `SEO` · `Publicada` · `Volver al preview` · `Ajustes del sitio` · `Guardar cambios` · `+ Página` · `Visual` · `{ }Desarrollador` · `Lienzo libre` · `Exportar` · `Secciones` · `Plantillas` · `+ Boletas 3 tipos de boleta activos` · `+ Premios 1 premio` · `+ Agregar sección`
- **Campos** (1): `Nombre de la página (text)`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Entradas y dinero › boletas › Nuevo ticket (formulario en línea)

Ruta: `/eventos/a7ada108-3a07-4fd3-8582-23102c68a084?s=comercial&t=boletas`

![Entradas y dinero › boletas › Nuevo ticket (formulario en línea)](img-arquitectura/panel/w-comercial-boletas-modal.jpg)

- **Títulos** (5): `Entradas y dinero` · `Tipos de ticket` · `Platea numerada` · `Mesa VIP en pista (4 personas)` · `Gradería general`
- **Botones** (22): `Boletas` · `Lo que incluye` · `Plano de venta` · `Proceso de compra` · `Promociones` · `Pagos` · `Dinero` · `Facturación` · `Nuevo ticket` · `Entrada Da acceso al evento. Es lo que casi todo el mundo va a comprar` · `Actividad Un taller, una charla, una convocatoria. Quien se inscriba n` · `Complemento Parqueadero, cena, camiseta. Se suma a la entrada.` · `Nada más Una boleta normal: da acceso y ya.` · `Un stand La empresa recibe su ficha —logo, contacto, cronograma— y la ` · `Un equipo Entra al torneo que elijas; el capitán completa los datos po` · `› Opciones avanzadas (Early Bird, fecha límite de venta)` · `Cancelar` · `Crear ticket` · `Pausar` · `Editar` · `Borrar` · `Copiar enlace`
- **Campos** (6): `Ej: General, VIP, Early Bird (text)` · `0 (number)` · `select-one (select-one) [COP / USD / EUR / MXN]` · `Acceso general · 1 bebida incluida · etc. (text)` · `Vacío = ilimitado (number)` · `QUÉ TIENE QUE HACER QUIEN LA COMPRE (opcional) (textarea)`
- **Enlaces** (2): `Mis eventos → /eventos` · `Ver sitio público → /explorar/legends-never-die-tributo-a-juice-wrld`

### Actividades · Rueda de negocios

Ruta: `/eventos/:id?s=actividades&t=networking`

![Actividades · Rueda de negocios](img-arquitectura/panel/x-rueda.jpg)


### Tu página · Editor en modo desarrollador (página HTML, imágenes, datos, tema)

Ruta: `/eventos/:id?s=pagina&t=landing → Modo desarrollador`

![Tu página · Editor en modo desarrollador (página HTML, imágenes, datos, tema)](img-arquitectura/panel/x-dev2.jpg)


### Tu página · Tema: formulario de reserva y diseños por tipo de boleta (nuevo)

Ruta: `/eventos/:id?s=pagina&t=landing → Modo desarrollador → Tema`

![Tu página · Tema: formulario de reserva y diseños por tipo de boleta (nuevo)](img-arquitectura/panel/x-tema.jpg)


<!-- ANEXO:FIN -->


# 10. El evento de ejemplo y lo que la nueva arquitectura tiene que resolver

## 10.1 Qué se cargó en *Legends Never Die*

El 4 de diciembre se llenó el evento para que cada pantalla del anexo muestre datos y no un estado vacío. Todo se cargó con la API de producción y la sesión del dueño. Los asistentes van **sin correo**, así que no salió ningún email. Antes de esto había tres torneos y cuatro actividades de prueba («a», «ad»): se borraron, y uno se convirtió en la batalla de freestyle.

| Área | Qué tiene ahora | Dónde se ve |
|---|---|---|
| Zonas | Pista VIP (120), Platea (400), Gradería Norte (900), Gradería Sur (900), Zona de merch y comidas (250) | Zonas → Zonas de interés, Aforo |
| Puertas | Puerta 1 · Calle 80 (Gradería), Puerta VIP · Parqueadero (VIP y Platea), Acceso de producción | Zonas → Accesos, Asistentes → Escanear |
| Stands | 999 Merch Oficial, Barra Lucid Dreams, Food truck Wishing Well, Radio Urbana 94.5 y Sello 999 Records (este también en la Rueda) | Zonas → Stands, Mapa |
| Agenda | 6 actividades del 8 de diciembre, de 8 p. m. a 1 a. m.: apertura, firma de pósters con inscripción (cupo 50), DJ Lucid, batalla de freestyle, 999 Live Band y cierre | Actividades → Calendario |
| Speakers | 999 Live Band, DJ Lucid, Sara Wrld (host) y Lírica Norte (jurado) | Actividades → Speakers |
| Torneo | «Batalla de freestyle 999», puntaje por jurado, 6 MCs inscritos, sin iniciar | Actividades → Torneos |
| Rueda de negocios | Activada; Sello 999 Records con 6 citas de 15 minutos libres | Actividades → Rueda de negocios |
| Lo que incluye | Bebida de bienvenida (VIP y Platea), botella por mesa VIP (por grupo), póster conmemorativo (todas) | Entradas → Lo que incluye |
| Promociones | PREVENTA999 (−20 %, ya existía) y PARCHE4 (−$20.000 comprando 4 graderías) | Entradas → Promociones |
| Asistentes | 28 boletas importadas como pagadas: 16 de Gradería, 9 de Platea y 3 mesas VIP. Ingresos: $5.740.000 | Asistentes → Clientes, Facturación, Analytics |
| Check-in | 17 ingresos por las dos puertas, más entradas y salidas a mano en cuatro zonas | Escanear, Ingresos por hora, Aforo |
| Equipo | 3 roles nuevos: Puerta y taquilla, Logística, Barra y beneficios. Sin miembros invitados, porque invitar manda correo | Equipo → Equipo y roles |
| Tareas | 6 tareas: 4 por hacer, 1 en curso con comentario, 1 hecha. Cada una con prioridad, rol y fecha | Equipo → Tareas |
| Vacantes | Personal de puerta (6 cupos, $120.000) y Bartender (3 cupos, $180.000), abiertas y visibles en /explorar | Equipo → Vacantes |
| Sugerencias | 2 sugerencias abiertas | Equipo → Sugerencias |
| Chat | 2 mensajes en #General y el canal «Producción» | Mensajes → Chats |

**Qué quedó sin datos y por qué.**

- Miembros del equipo e Invitaciones, porque enviarlas manda correos de verdad.
- Documentos y plano del recinto, porque necesitan subir archivos y el almacenamiento sigue en Supabase.
- Anuncios y Emails, porque ambos envían.
- Acreditación (escarapelas), que necesita fotos.
- Plano de venta y los asientos numerados, que ya existían. Las boletas de Platea importadas quedaron sin silla (punto 20 de la sección 8.2).
- Dinero, porque la pestaña sigue rota.

**Para dejarlo como estaba** basta con borrar desde el panel: las 28 boletas (Clientes), los stands, las actividades nuevas, el torneo, los roles, las tareas, las vacantes y las promociones. Las zonas y las puertas se borran guardando listas vacías en Accesos.

## 10.2 Temas abiertos para la nueva arquitectura

Estas son necesidades que salieron de operar eventos reales, sobre todo FESTECH. El sistema de hoy no las resuelve o las resuelve con parches. No son decisiones tomadas: son lo que la propuesta tiene que contestar.

### A. De quién es un evento

**Hoy.**

- El evento tiene **un solo dueño**: `eventos.owner_id`, que es quien lo creó (`routes/eventos.js:228`).
- El resto entra como miembro de equipo con un rol (`event_members`).
- Borrar o transferir el evento compara `owner_id` a mano, así que ningún rol puede hacerlo.
- En FESTECH lo llevaban varias organizaciones con el mismo peso. Como el rol «Administrador» no llegaba a cinco pantallas, la salida fue **compartir la cuenta del dueño**. El parche fue el permiso comodín `*` (`lib/acceso.js`), que da todo menos borrar y transferir.
- Ajustes → Organización existe, pero solo guarda la marca y la lista de con quién trabajas. No es dueña de nada.

**Lo que se busca.**

- La cuenta de GESTEK es de una **persona**.
- El evento pertenece a un **titular**, que puede ser esa persona, una empresa o una sociedad de varias organizaciones.
- Quien crea el evento no es por fuerza el dueño. Al crearlo se elige el titular y, si hace falta, se **delega un líder**.
- Debe poder haber varios dueños con el mismo poder, y debe quedar escrito quién puede borrar, transferir, cobrar y recibir el dinero.

**Preguntas para la propuesta.**

- ¿A nombre de quién quedan las credenciales de pago? Hoy están en `profiles` del dueño. ¿Y la facturación?
- ¿Qué pasa con el evento si un socio sale de la sociedad?
- ¿Las organizaciones son entidades reutilizables entre eventos, con sus propios miembros y roles por defecto?

### B. Los subeventos pueden ser cualquier cosa

**Hoy.** Cada tipo de actividad es un módulo aparte, con sus tablas, rutas y pantalla:

- «charla» y «competencia» en la agenda;
- torneos con formatos fijos (eliminación, liga, grupos, puntaje por jurado);
- Rueda de negocios, restringida por categoría del evento;
- stands con puntos y pasaporte.

La propia pantalla lo admite con el enlace «¿Falta tu tipo de sub-evento? Pídenoslo».

**Lo que se busca.** Que quepa sin escribir un módulo nuevo cada vez:

- una rueda de negocios;
- un torneo de FIFA con llaves;
- una batalla de rap con jurado y voto del público;
- un quiz en vivo al estilo Kahoot;
- un minijuego;
- una sala o evento virtual dentro de GESTEK;
- y lo que venga después.

**Pista para la propuesta.**

- Una **actividad genérica** con lo que todas comparten: horario, zona, cupo, inscripción, quién entra, QR, resultado o ranking.
- Encima, **motores por tipo** que se enchufan: llaves, jurado, citas, preguntas en vivo.
- El torneo, la rueda y los stands de hoy serían los primeros motores. Su código ya resuelve buena parte de cada caso.

### C. El QR como puerta a una experiencia

**Hoy.**

- El QR es **de la boleta**. El escáner lo usa para entrar, reingresar, marcar asistencia a un sub-evento, sumar o canjear puntos y entregar lo que incluye la boleta.
- Las actividades no tienen QR propio que el asistente escanee con su teléfono.

**Lo que se busca.**

- Cada actividad (un quiz, un juego, una sala virtual) tiene su QR.
- El asistente lo escanea y cae directo en esa experiencia dentro de GESTEK, ya identificado por su boleta.

**Para la propuesta.**

- Hace falta **tiempo real**: preguntas que avanzan para todos a la vez, marcador en vivo.
- Hay que comprobar si el hosting actual lo aguanta (Express sobre Passenger en cPanel) o si esa pieza va aparte. **(no verificado)**

### D. La escarapela muestra a la persona

**Hoy.** La escarapela se diseña en Asistentes → Acreditación y su QR es el de la boleta: sirve para el control de acceso.

**Lo que se busca.**

- Que el QR de la escarapela, escaneado por otro asistente o por un expositor, abra el **perfil de esa persona**, para intercambiar contacto en networking, ferias y la rueda de negocios.
- El staff, en cambio, sigue viendo el control de acceso.

**Para la propuesta.**

- Un mismo QR, dos lecturas según quién escanee.
- La persona elige qué comparte de su perfil: es un tema de datos personales y de consentimiento.

### E. Mejorar los flujos de cliente, trabajador y administrador

El anexo de la sección 9 está pensado para esto. Recorre cada pantalla con todos sus botones, pestañas, campos y opciones, así que se puede seguir qué hace cada perfil:

- **Cliente:** página pública → compra → Mis boletas → escarapela.
- **Trabajador:** vacante → postulación → Mi trabajo → escáner y tareas.
- **Administrador:** Resumen → las nueve secciones del evento.

Una IA que lea este documento debería poder:

- proponer la arquitectura nueva a partir de las secciones 1 a 8 y de esta;
- hacer los mockups del rework a partir de las capturas y los inventarios de la sección 9, que también están en JSON;
- marcar dónde cada perfil hace pasos de más.

# 11. Cómo se comunican el frontend y el backend

## 11.1 Una petición del panel, de punta a punta

Todas las pantallas del panel hablan con la API de la misma manera: la pantalla llama a una función de `src/api/*.js`, que es una URL sobre el cliente axios compartido (`src/api/client.js`). El cliente pone el token de la sesión y la API responde JSON.

```mermaid
sequenceDiagram
  autonumber
  participant P as Pantalla (React)
  participant A as src/api/*.js + client.js
  participant S as Supabase Auth
  participant X as API Express (cPanel)
  participant M as middleware/auth.js
  participant D as core/db/postgrest.js
  participant B as MySQL (datos)
  P->>A: eventosApi.update(id, cambios)
  A->>S: getSession() → access_token
  A->>X: PATCH /eventos/:id  (Authorization: Bearer …)
  X->>M: valida el token
  M->>S: auth.getUser(token) (AUTH_PROPIA=false)
  M-->>X: req.user
  X->>X: permisos del evento (rol del miembro)
  X->>D: supabase.from('eventos').update(...).eq('id', id)
  D->>B: UPDATE … (SQL traducido del «idioma PostgREST»)
  B-->>D: filas
  D-->>X: { data, error }
  X-->>A: 200 JSON
  A-->>P: datos → setState
```

| Pieza | Dónde vive | Qué hace |
|---|---|---|
| `src/api/client.js` | frontend | axios con `VITE_API_URL` y el token de la sesión en cada petición. Un 401 en una petición con sesión cierra la sesión y lleva a `/login`. |
| `src/api/<dominio>.js` | frontend | Una función por ruta (`eventosApi`, `ticketsApi`, `planoApi`, `pagosApi`…). |
| `middleware/auth.js` | backend | Prueba el JWT propio y, si no vale, Supabase (`AUTH_PROPIA=false` en producción). |
| `routes/*.js` | backend | 47 archivos y unas 385 rutas (ver §5.2). Validan permisos y forma, y llaman a `lib/*`. |
| `core/db/postgrest.js` | backend | El adaptador: el mismo código `supabase.from()` escribe en MySQL. Si recibe algo que no sabe traducir, falla a propósito (ver §14, Dinero). |

**Archivos.** Las imágenes (portada, galería e «Imágenes de la página») no pasan por la API: el navegador las sube directo a Supabase Storage (`event-media/<uid>/…`) y la API solo guarda la URL. Así seguirá mientras `ARCHIVOS_PROPIOS` esté apagada.

**Sin caché global.** Cada pantalla pide sus datos al montarse. Las que muestran algo vivo (aforo, check-in, notificaciones) sondean cada pocos segundos.

## 11.2 La página pública y la página propia en HTML

La página del evento la pinta el frontend con los datos públicos (`GET /eventos/publicos/slug/:slug`). Si el organizador subió su propia landing en HTML, esta corre **aislada** en un iframe con `sandbox="allow-scripts"`, sin `allow-same-origin`, y se comunica con GESTEK solo por mensajes (el «puente»).

```mermaid
sequenceDiagram
  autonumber
  participant V as Visitante
  participant H as EventoPublicoPage (host)
  participant API as API
  participant F as iframe sandbox (HTML del organizador)
  V->>H: abre /explorar/:slug
  H->>API: GET /eventos/publicos/slug/:slug
  API-->>H: evento + page_json (pages[].modo = html, pantalla_completa)
  H->>F: src = /eventos/publicos/slug/:slug/pagina-html/:pid
  API-->>F: HTML + puente inyectado (window.GESTEK) + CSP
  F->>H: postMessage {gestek:'listo'}
  H->>F: contexto {tema, alto_vista, pantalla_completa, desde_explorador}
  F->>H: GESTEK.datos() → pide los datos
  H->>API: GET …/pagina-datos
  API-->>H: evento, boletas (con su diseño), agenda, imágenes con nombre, plano de sillas
  H->>F: datos
  V->>F: «Registrarme» (data-gestek="registrar")
  F->>H: postMessage {accion:'registrar', boleta, espacio?}
  H->>API: POST …/retener (si trae silla)
  H->>V: abre el formulario de GESTEK (ReservaModal)
  V->>H: confirma
  H->>API: POST …/reservar
  API-->>H: boleta con QR
  H->>F: {gestek:'registrado'}
```

Las reglas que protege este diseño:

- El HTML no lee cookies ni el `localStorage` de GESTEK, no navega el marco y no hace `fetch`. Todo pasa por el puente, que valida cada mensaje.
- Los datos (precios, cupos y campos del formulario) los valida siempre el servidor. La página solo **pide** abrir el formulario.
- La marca de agua de GESTEK queda fuera del iframe y no se puede quitar.

## 11.3 El MCP y Gestbot

Claude (u otro cliente MCP) habla con `POST /mcp` con OAuth 2.1. Gestbot, dentro del panel, usa las mismas herramientas (`lib/agente.js`). Cada herramienta tiene un alcance (`leer`, `pagina`, `escribir`…) que el dueño aprueba al conectar. Publicar algo hecho por la IA queda **pendiente** hasta que el dueño lo confirma en el panel.

# 12. Flujo de navegación de la web

```mermaid
flowchart TD
  INI["/ · Portada GESTEK"] --> CF["/como-funciona · /producto · /precios · /faq"]
  INI --> CASOS["/casos · /casos/:slug"]
  INI --> EXP["/explorar · Eventos públicos"]
  INI --> LOG["/login · /register · /recuperar"]
  EXP --> EV["/explorar/:slug · Página del evento<br/>(bloques o HTML a pantalla completa)"]
  EV --> AG["/explorar/:slug/agenda"]
  EV --> TOR["/explorar/:slug/torneo · /torneos · /ranking"]
  EV --> RUE["/explorar/:slug/rueda · /conectar"]
  EV --> MAPA["Mapa del evento"]
  EV --> MOD["Formulario de reserva / compra (modal)"]
  MOD --> PAS["Pasarela (Mercado Pago / Wompi)"]
  MOD --> BOL["/mi-ticket/:codigo · Boleta con QR"]
  PAS --> BOL
  LOG --> PANEL
  subgraph PANEL["Panel (con sesión)"]
    HOME["/inicio · Dashboard"] --> EVS["/eventos"]
    HOME --> ESP["/mi-espacio · Mi panel · Colaborador · Perfil de organizador"]
    HOME --> APPX["/app/explorar · Eventos · Vacantes"]
    HOME --> AJ["/ajustes · Perfil · Organización · Espacio · Conexiones (MCP, Claude, MP) · Preferencias"]
    HOME --> GB["/gestbot · /chat · /notificaciones · /mis-boletas · /recompensas"]
    EVS --> NUEVO["/eventos/nuevo · Crear (PDF, IA o pasos)"]
    EVS --> WS["/eventos/:id · Workspace"]
    WS --> W1["Resumen · General · Analytics · Reporte"]
    WS --> W2["Tu página · Landing (editor, modo desarrollador, tema) · Publicación · Formularios · Marca · SEO"]
    WS --> W3["Actividades · Calendario · Torneos · Rueda · Speakers · Ranking"]
    WS --> W4["Zonas · Zonas de interés · Mapa · Aforo · Stands · Accesos"]
    WS --> W5["Entradas y dinero · Boletas · Lo que incluye · Plano · Proceso de compra · Promociones · Pagos · Dinero · Facturación"]
    WS --> W6["Asistentes · Clientes · Escanear · Acreditación · Quién entra · Invitaciones · Ingresos por hora"]
    WS --> W7["Equipo y tareas · Roles · Tareas · Vacantes · Sugerencias · Documentos"]
    WS --> W8["Mensajes · Chats · Anuncios · Emails"]
    WS --> W9["Configuración · General · Integraciones · Automatizaciones"]
  end
  W2 -->|"Ver sitio público"| EV
  ESP --> WS
```

**Cómo leerlo:**

- Todo el panel cuelga del menú lateral (Inicio, Eventos, Explorar, Mi Espacio, Ajustes).
- Dentro de un evento, el menú lateral cambia a las nueve secciones del workspace. Cada sección tiene sus pestañas, que se guardan en la URL (`?s=…&t=…`).
- Mi Espacio y Explorar cambian de pestaña con clics. Sus parámetros (`?tab=`, `?ver=vacantes`) todavía no abren la pestaña directamente (ver §14).

# 13. Lo nuevo de diciembre (4-dic): la página y el formulario, diseñables por MCP

| Función | Qué hace | Dónde se edita | Por MCP |
|---|---|---|---|
| **Landing a pantalla completa** | La página HTML del organizador ocupa toda la pantalla: GESTEK no pinta su barra, su portada ni su pie, solo la marca de agua. La página tiene su propio scroll y su barra fija. | Tu página → Editor → Modo desarrollador → «Landing a pantalla completa» | `guardar_pagina_html` con `pantalla_completa` |
| **Imágenes con nombre** | Una carpeta de imágenes de la landing (`fondo`, `juice`, `honda`…). La página las pide por nombre (`GESTEK.evento.imagenes.fondo`) y se pueden cambiar sin tocar el HTML. | Modo desarrollador → «Imágenes de la página» | `guardar_imagen_pagina` y `quitar_imagen_pagina` |
| **Diseño por tipo de boleta** | Hasta 6 diseños. Cada uno pinta las boletas que nombra (varias pueden compartirlo): cinta, estilo, radio, disposición, imagen de fondo y colores. | Tema → «Diseños por tipo de boleta» | `editar_tema_pagina`, `boletas.disenos` |
| **Formulario de reserva editable** (nuevo, en producción el 4-dic) | Cabecera (sólida, degradado, imagen o ninguna) con rótulo y nota; estilo y columnas de los campos; colores del modal, la cabecera, los campos y el botón; textos de confirmar y cancelar; mostrar u ocultar «¿Ya te registraste antes?». Por evento (`compra`) y por diseño de boleta (`boletas.disenos[].formulario`). Los campos que se piden siguen siendo del evento. | Tema → «Formulario de reserva / compra» y cada diseño de boleta | `editar_tema_pagina` (lo describe `ver_catalogo_diseno`) |
| **Plano de sillas en la página** | La página recibe las secciones y sillas libres (`GESTEK.evento.plano`) y puede pedir una silla concreta: `GESTEK.registrar(boleta, { espacio })`. GESTEK la retiene y abre el formulario con ella. | Entradas y dinero → Plano de venta | `generar_sitios`, `ver_plano` |
| **Recinto 3D** | La landing de *Legends Never Die* trae el Coliseo en 3D (three.js): elegir silla, verla desde el asiento y un modo «Mapa del evento». | En el HTML de la página | `guardar_pagina_html` |
| **Destinos nuevos del puente** | `explorar` (solo si se llegó desde el explorador) y `panel`. | — | contrato de la página |

**Regla de diseño del producto.** El MCP sirve para *desarrollar el evento* (la página, las actividades, las zonas y el mapa) con las herramientas. **Nunca modifica el código de GESTEK.** Todo lo nuevo se puede hacer también por MCP, no solo desde el panel.

**Landings hechas con esto:**

- *Legends Never Die*: publicada.
- *FITTCA 2026*: en local, pronto a subir.

Las dos están en `docs/landings/`.

# 14. Hallazgos al recorrer las pantallas (4-dic, capturas a 1920 px)

| # | Dónde | Qué pasa | Gravedad |
|---|---|---|---|
| 1 | Entradas y dinero → **Dinero** | La pestaña muestra un error del adaptador: «un `select` con renombrado (`alias:columna`) no está soportado por el adaptador de MySQL». La pantalla no sirve en producción. | Alta |
| 2 | Tu página → **Marca** | Hay un interruptor «Ocultar "Eventos gestionados con GESTEK" en el footer». Choca con el invariante de la marca de agua (que no se puede quitar). Hay que quitarlo o explicar que ya no aplica. | Media |
| 3 | Equipo y tareas → **Auditoría** | Las entradas de las herramientas del agente muestran `input: [object Object] · resultado: [object Object]`. | Baja |
| 4 | Varias pantallas | Quedan textos en voseo: «Si pegás… tenés que confirmarla» (pago manual del editor), «Podés activar…», «Si cerrás…» (notificaciones). Hay que pasarlos a tuteo. El formulario de compra ya se corrigió («Paga», «Escanea»). | Baja |
| 5 | `/app/explorar?ver=vacantes`, `/mi-espacio?tab=…`, `…?s=actividades&t=rueda` | El parámetro de la URL no abre la pestaña; solo el clic. La pestaña de la rueda se llama `networking` en la URL. | Baja |
| 6 | Resumen → **Analytics** | «Conversión 233 %» y «Tasa de asistencia 154 %»: se dividen cosas que no se pueden comparar (boletas entre visitantes únicos; asistentes entre pagados). Ya estaba en §8.2. | Media |
| 7 | Ajustes → Perfil | Muestra «Cerrar todas las sesiones» y el 2FA «en construcción». Depende de `AUTH_PROPIA`. | Información |

Las capturas de la sección 9 son de producción, tomadas en el Chrome del dueño a 1920 px de ancho, a página completa: se cosen los tramos del scroll de cada pantalla.
