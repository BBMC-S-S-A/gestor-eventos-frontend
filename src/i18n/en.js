/* Diccionario español → inglés.
   La CLAVE es la frase en español tal cual aparece en el código. Así el
   idioma por defecto no necesita diccionario (se devuelve la clave) y una
   frase sin traducir simplemente se queda en español en vez de romperse
   mostrando "nav.home.title". Para agregar inglés a una pantalla nueva:
   envolver los textos en t('...') y agregar la línea aquí. */

export default {
  /* ── Navegación pública ─────────────────────────────────────── */
  'Cómo funciona': 'How it works',
  'Producto': 'Product',
  'Explorar': 'Explore',
  'Precios': 'Pricing',
  'Iniciar sesión': 'Sign in',
  'Registrarse': 'Sign up',
  'Crear cuenta': 'Create account',
  'Empezar gratis': 'Start free',
  'Contacto': 'Contact',
  'Plataforma': 'Platform',
  'Cuenta': 'Account',
  'Legal': 'Legal',
  'Política de Privacidad': 'Privacy Policy',
  /* Resúmenes de los módulos en la página de Producto. El auditor NO los
     detecta porque llegan a t() por variable y él solo lee literales; sin
     esta tanda se quedarían en español dentro de la versión inglesa. */
  'Un evento único o una convención con decenas de actividades dentro. El wizard de cuatro pasos no te deja saltarte lo que después echarías de menos.':
    'A single event or a convention with dozens of activities inside. The four-step wizard will not let you skip what you would later miss.',
  'Cada inscrito recibe su QR. Se escanea al entrar, se escanea al salir, y las cifras se mueven mientras la puerta sigue funcionando.':
    'Every registrant gets their QR. Scan on the way in, scan on the way out, and the numbers move while the door keeps running.',
  'El asistente recibe lo que necesita cuando lo necesita, sin que tengas que acordarte de mandarlo.':
    'Attendees get what they need when they need it, without you having to remember to send it.',
  'Puntos, misiones y ranking para que la gente recorra el evento en vez de quedarse sentada en una sala.':
    'Points, missions and a leaderboard so people move through the event instead of sitting in one room.',
  'El dinero va directo a tu cuenta. GESTEK no toca el flujo de pago ni se queda una comisión sobre tus boletas.':
    'The money goes straight to your account. GESTEK never touches the payment flow and takes no cut of your tickets.',
  'Quien monta el evento casi nunca es quien lo opera el día de la puerta. Cada quien entra a lo suyo y a nada más.':
    'Whoever builds the event is rarely the one running the door. Each person gets into their own part and nothing else.',
  'Si ya tienes sistemas funcionando, el evento se conecta a ellos en vez de vivir aparte y obligarte a copiar datos a mano.':
    'If you already have systems running, the event plugs into them instead of living apart and making you copy data by hand.',
  'Gestbot arranca el evento a partir de una frase tuya, y se queda para editarlo cuando le hables.':
    'Gestbot starts the event from a sentence of yours, and sticks around to edit it whenever you talk to it.',
  'La plataforma desaparece detrás de tu marca. No es un nivel que se compra: viene puesto desde el primer evento.':
    'The platform disappears behind your brand. It is not a tier you buy: it is there from your first event.',
  'Lo que pasó, puesto al lado de lo que pasó la vez anterior. Sin eso, cada edición empieza de cero.':
    'What happened, set beside what happened last time. Without that, every edition starts from scratch.',
  'Lo que hace falta cuando el evento deja de ser tuyo solo y pasa a ser de un equipo que responde ante alguien.':
    'What you need once the event stops being only yours and becomes a team’s, answering to someone.',
  'Para cuando el correo ya no alcanza y hay que llegar a un grupo concreto en el momento justo.':
    'For when email is no longer enough and you need to reach one specific group at the right moment.',

  /* Atajos cortos, para los dos botones de la rueda de configuración. El
     documento en sí sigue en español: lo que se traduce es la etiqueta que
     lleva a él, no el texto vinculante. */
  'Privacidad': 'Privacy',
  'Términos': 'Terms',
  'Términos del Servicio': 'Terms of Service',
  'Hecho en Ibagué, Colombia.': 'Made in Ibagué, Colombia.',
  'Organiza, automatiza y crece.': 'Organize, automate and grow.',
  'La plataforma todo-en-uno para organizar, automatizar y escalar eventos profesionales.':
    'The all-in-one platform to organize, automate and scale professional events.',

  /* ── Portada ────────────────────────────────────────────────── */
  'Personaliza, organiza y crece': 'Personalize, organize and grow',
  'Conocer más sobre esta función': 'Learn more about this feature',
  '¿Vas a organizar un evento o quieres trabajar en uno?':
    'Organizing an event, or looking to work at one?',
  'Con la misma cuenta creas tu evento y vendes boletas, o armas tu perfil y te postulas a las vacantes que publican los organizadores.':
    'The same account lets you create your event and sell tickets, or build your profile and apply to the jobs organizers post.',
  'Ya tengo cuenta': 'I already have an account',
  'O mira primero qué eventos y vacantes hay ahora':
    'Or first see what events and jobs are out there',
  'Boletas, ingreso y stands en un solo lugar': 'Tickets, check-in and booths in one place',
  'Ver cómo funciona': 'See how it works',
  'Todo esto en una sola herramienta': 'All of it in a single tool',
  'Sin tarjeta de crédito': 'No credit card',
  'Crear mi cuenta': 'Create my account',
  'Crear cuenta gratis': 'Create a free account',
  'Tu próximo evento empieza hoy': 'Your next event starts today',
  'Crea tu cuenta en menos de un minuto y organiza tu primer evento hoy':
    'Create your account in under a minute and organize your first event today',
  'Crea tu cuenta en menos de un minuto y organiza tu primer evento hoy.':
    'Create your account in under a minute and organize your first event today.',
  'La primera plataforma de eventos con inteligencia artificial integrada':
    'The first event platform with built-in artificial intelligence',
  'Crea y vende boletas, monta stands, controla el ingreso y arma el cronograma. Sirve para un evento único o para una convención con decenas de actividades adentro. Todo en un solo lugar.':
    'Create and sell tickets, set up booths, control check-in and build the schedule. Works for a single event or for a convention with dozens of activities inside. All in one place.',
  'Listo en minutos': 'Ready in minutes',
  'Soporte en español': 'Support in Spanish',

  'Del primer boleto al último informe': 'From the first ticket to the final report',
  'Cuatro pasos. El resto lo hace la plataforma.': 'Four steps. The platform handles the rest.',
  'Crea el evento': 'Create the event',
  'Nombre, fechas, sede y tipos de boleta. En cinco minutos tienes una página pública lista para vender.':
    'Name, dates, venue and ticket types. In five minutes you have a public page ready to sell.',
  'Vende y cobra': 'Sell and get paid',
  'Pasarela integrada, cupones, cortesías y control de aforo. Cada compra genera su código QR al instante.':
    'Built-in payment gateway, coupons, comps and capacity control. Every purchase issues its QR code instantly.',
  'Controla el ingreso': 'Control check-in',
  'Escanea desde cualquier celular, incluso sin internet. Escarapelas, zonas y reingreso bajo tus reglas.':
    'Scan from any phone, even offline. Badges, zones and re-entry under your own rules.',
  'Mide y repite': 'Measure and repeat',
  'Asistencia real, ventas por canal y ranking de expositores. Duplica el evento y arranca el siguiente.':
    'Real attendance, sales by channel and exhibitor ranking. Duplicate the event and start the next one.',

  'Incrústalo en tu propia web': 'Embed it in your own site',
  'Tu página, tu dominio, tu marca. GESTEK va por debajo.':
    'Your page, your domain, your brand. GESTEK runs underneath.',
  'Copiar código': 'Copy code',
  '¡Copiado!': 'Copied!',
  'Pega este bloque donde quieras que aparezca la venta de boletas. Funciona en WordPress, Wix, Squarespace, Shopify y en cualquier HTML.':
    'Paste this block wherever you want ticket sales to appear. Works on WordPress, Wix, Squarespace, Shopify and plain HTML.',
  'Se adapta al ancho disponible': 'Adapts to the available width',
  'Hereda los colores de tu marca': 'Inherits your brand colors',
  'El cobro nunca sale de tu página': 'Checkout never leaves your page',

  'Para quién es': 'Who it is for',
  'Ferias y expo-ferias': 'Trade shows and expos',
  'Stands, expositores, mapa navegable y rueda de negocios. El expositor gestiona su propio espacio.':
    'Booths, exhibitors, navigable map and business matchmaking. Exhibitors manage their own space.',
  'Congresos y académicos': 'Conferences and academic events',
  'Agenda por salas, ponentes, certificados de asistencia y control de cupo por charla.':
    'Room-by-room agenda, speakers, attendance certificates and per-session capacity control.',
  'Conciertos y festivales': 'Concerts and festivals',
  'Aforo por zona, manillas, reingreso y alertas en vivo cuando una zona se llena.':
    'Capacity by zone, wristbands, re-entry and live alerts when a zone fills up.',
  'Eventos corporativos': 'Corporate events',
  'Invitaciones nominadas, registro cerrado, escarapelas con cargo y reportes para dirección.':
    'Named invitations, closed registration, badges with job titles and reports for leadership.',
  'Eventos de eventos': 'Events of events',
  'Un evento paraguas con sub-eventos: cada uno con su boletería, su equipo y su propio informe.':
    'An umbrella event with sub-events: each with its own ticketing, team and report.',
  'Ver un evento de ejemplo': 'See a sample event',

  'Míralo en un minuto': 'See it in one minute',
  'Un minuto: crear el evento, publicarlo, vender la boleta y controlar el ingreso.':
    'One minute: create the event, publish it, sell the ticket and control check-in.',
  'Video en camino': 'Video coming soon',
  'Estamos grabando el recorrido completo. Mientras tanto puedes crear tu evento y probarlo tú mismo.':
    'We are recording the full walkthrough. In the meantime you can create your event and try it yourself.',

  '¿Listo para tu próximo evento?': 'Ready for your next event?',
  'Crea tu cuenta y ten la página pública de tu evento vendiendo hoy mismo.':
    'Create your account and have your event page selling today.',


  /* ── Portada · cinta ────────────────────────────────────────── */
  'CREAR EVENTOS': 'CREATE EVENTS',
  'QR DE ASISTENCIA': 'ATTENDANCE QR',
  'RECORDATORIOS EMAIL': 'EMAIL REMINDERS',
  'GAMIFICACIÓN': 'GAMIFICATION',
  'PAGOS BRE-B': 'BRE-B PAYMENTS',
  'API + WEBHOOKS': 'API + WEBHOOKS',
  'PÁGINA PÚBLICA': 'PUBLIC PAGE',
  'MULTI-TENANT': 'MULTI-TENANT',
  'NOTIFICACIONES': 'NOTIFICATIONS',
  'ANALYTICS': 'ANALYTICS',
  'INSCRIPCIONES': 'REGISTRATIONS',
  'CHECK-IN': 'CHECK-IN',

  /* ── Portada · secciones de producto ────────────────────────── */
  'Velocidad': 'Speed',
  'Eventos grandes': 'Big events',
  '< 15 min': 'under 15 min',
  'Wizard de 4 pasos. Sin curva de aprendizaje, sin onboarding obligatorio.':
    'A 4-step wizard. No learning curve, no mandatory onboarding.',
  'Cero comisiones': 'Zero commission',
  'Cobra boletas': 'Get paid for tickets',
  'directo a ti': 'straight to you',
  'Pasarela BRE-B con tu llave o QR. El dinero entra a tu cuenta, no a la nuestra.':
    'BRE-B gateway with your key or QR. The money lands in your account, not ours.',
  'Sin trucos': 'No catch',
  'Empieza': 'Start',
  'hoy mismo': 'today',
  'Crea y vende desde el primer día: boletas con QR, check-in y página pública propia.':
    'Create and sell from day one: QR tickets, check-in and your own public page.',
  'Escala': 'Scale',
  'API y agente IA': 'API and AI agent',
  'incluidos': 'included',
  'Gestbot opera tu evento con lenguaje natural, y la API + webhooks conectan tu stack.':
    'Gestbot runs your event in plain language, and the API plus webhooks connect your stack.',

  'Plan gratuito': 'Free plan',
  'El plan gratuito incluye lo esencial para operar tus eventos.':
    'The free plan covers what you need to run your events.',
  'Asistentes ilimitados, QR de check-in, agenda con vista por día, equipo con roles y chat, programa de fidelidad con puntos y ranking, pagos BRE-B sin comisión y página pública con tu marca. Sin costo.':
    'Unlimited attendees, check-in QR, day-view agenda, a team with roles and chat, a loyalty program with points and ranking, commission-free BRE-B payments and a public page with your brand. At no cost.',

  'Por qué GESTEK': 'Why GESTEK',
  'Todo lo que tu evento necesita,': 'Everything your event needs,',
  'en una sola plataforma.': 'on a single platform.',
  'Todo incluido': 'Everything included',
  'Asistentes ilimitados, QR de check-in, agenda, equipo con roles, fidelidad, chat y página pública.':
    'Unlimited attendees, check-in QR, agenda, a team with roles, loyalty, chat and a public page.',
  'Pagos sin fricción': 'Frictionless payments',
  'Conecta tu llave o QR de BRE-B y vende boletas. El dinero llega directo a tu cuenta y GESTEK no se queda con comisión.':
    'Connect your BRE-B key or QR and sell tickets. The money goes straight to your account and GESTEK takes no commission.',
  'IA que trabaja contigo': 'AI that works with you',
  'Gestbot crea y opera eventos, arma boletas y analiza documentos hablando en lenguaje natural.':
    'Gestbot creates and runs events, builds tickets and reads documents, all in plain language.',

  /* ── Portada · bloques de funciones ─────────────────────────── */
  'QR y gamificación': 'QR and gamification',
  'Asistencia con QR y misiones para tus asistentes':
    'QR attendance and missions for your attendees',
  'Genera un QR único por inscrito. Escanea para check-in y check-out. Premia con puntos, badges y ranking para subir la participación de tus eventos.':
    'Issue a unique QR per registrant. Scan for check-in and check-out. Reward with points, badges and a leaderboard to lift turnout at your events.',
  'QR único de check-in y check-out': 'Unique check-in and check-out QR',
  'Puntos por asistencia, participación y referidos': 'Points for attendance, participation and referrals',
  'Badges desbloqueables y ranking en tiempo real': 'Unlockable badges and a live leaderboard',
  'Misiones por evento personalizables': 'Customizable per-event missions',

  'Pagos con Bre-B': 'Payments with Bre-B',
  'Cobra tus boletas con BRE-B en menos de un minuto':
    'Charge for your tickets with BRE-B in under a minute',
  'Pega tu llave BRE-B o sube tu código QR. El dinero llega directo a tu cuenta y GESTEK no toca ese flujo.':
    'Paste your BRE-B key or upload your QR code. The money goes straight to your account and GESTEK never touches it.',
  'Llave o QR del organizador (tu cobras, tu recibes)': 'Organizer key or QR (you charge, you receive)',
  'Pago en línea desde la página pública del evento': 'Online payment from the public event page',
  'Recibos automáticos por email al asistente': 'Automatic email receipts to the attendee',
  'Gestión manual de reembolsos desde el panel': 'Manual refund handling from the panel',

  'Equipo y comunicación': 'Team and communication',
  'Tu equipo, con roles, tareas y voz propia': 'Your team, with roles, tasks and a voice of its own',
  "Define roles con permisos granulares por evento. Cada miembro entra a su vista 'Mi trabajo', ve sus tareas, chatea por canales y te envía sugerencias o solicitudes que tú gestionas.":
    "Define roles with granular per-event permissions. Each member lands on their own 'My work' view, sees their tasks, chats by channel and sends you suggestions or requests that you handle.",
  'Roles con permisos por evento (tickets, check-in, clientes…)':
    'Roles with per-event permissions (tickets, check-in, customers…)',
  'Vista de empleado "Mi trabajo": sus eventos y tareas':
    'Staff view "My work": their events and tasks',
  'Chat del equipo por canales (general / staff)': 'Team chat by channel (general / staff)',
  'Sugerencias, solicitudes y reportes del equipo al organizador':
    'Team suggestions, requests and reports → to the organizer',
  'Tareas tipo Kanban + recordatorios in-app (T-7d, T-1d, T-1h)':
    'Kanban-style tasks plus in-app reminders (T-7d, T-1d, T-1h)',

  'Agenda y fidelidad': 'Agenda and loyalty',
  'Programa el evento y premia a tu gente': 'Schedule the event and reward your people',
  'Arma la agenda con vistas Lista, Día (timeline por horas), Semana y Mes, con speakers y patrocinadores. Suma un programa de puntos y recompensas, ranking del equipo y analítica real.':
    'Build the agenda with List, Day (hour timeline), Week and Month views, with speakers and sponsors. Add a points and rewards program, a team leaderboard and real analytics.',
  'Agenda con vista Día (timeline), Semana y Mes': 'Agenda with Day (timeline), Week and Month views',
  'Speakers, patrocinadores y bloques de sesión': 'Speakers, sponsors and session blocks',
  'Fidelidad: puntos, recompensas y canjes (clientes y staff)':
    'Loyalty: points, rewards and redemptions (customers and staff)',
  'Ranking del equipo por evento': 'Team leaderboard per event',
  'Analítica: visitas, conversión, ingresos por tipo':
    'Analytics: visits, conversion, revenue by ticket type',

  'White-label': 'White-label',
  'Tu marca, no la nuestra': 'Your brand, not ours',
  'Personaliza el panel y las páginas públicas: logo, nombre, colores, fondo, tipografía, radio de bordes, tagline y redes. Y si quieres, quitas la marca GESTEK y pones tu footer.':
    'Customize the panel and the public pages: logo, name, colors, background, typography, corner radius, tagline and social links. And if you want, drop the GESTEK branding and use your own footer.',
  'Logo, colores, fondo y tipografía propios': 'Your own logo, colors, background and typography',
  'Se aplica en el panel y en las páginas públicas del evento':
    'Applies to the panel and to the public event pages',
  'Tagline + enlaces (web, Instagram, WhatsApp)': 'Tagline plus links (web, Instagram, WhatsApp)',
  'En Pro: sin "Powered by GESTEK" y footer propio':
    'On Pro: no "Powered by GESTEK" and your own footer',

  'API + Webhooks': 'API + Webhooks',
  'Conecta GESTEK con todo tu stack': 'Connect GESTEK to your whole stack',
  'GESTEK incluye una API REST de lectura con token, webhooks firmados que disparan al publicar un evento, al pagarse una boleta y en cada check-in, y auditoría de todas las acciones del equipo.':
    'GESTEK ships a read-only REST API with a token, signed webhooks that fire when an event is published, when a ticket is paid and on every check-in, and an audit trail of every team action.',
  'Token de API por organización, revocable': 'Per-organization API token, revocable',
  'Webhooks firmados con HMAC-SHA256 y reintento automático':
    'Webhooks signed with HMAC-SHA256, with an automatic retry',
  'Auditoría de acciones del equipo (quién hizo qué y cuándo)':
    'Audit trail of team actions (who did what and when)',
  'Registro de cada entrega, con su estado y su respuesta': 'A log of every delivery, with its status and response',

  /* ── Portada · Gestbot ──────────────────────────────────────── */
  'Asistente de IA integrado': 'Built-in AI assistant',
  ', el asistente que opera tu evento': ', the assistant that runs your event',
  'Gestbot no se limita a sugerir:': 'Gestbot does not just suggest, it',
  'ejecuta': 'acts',
  '. Crea y publica eventos, arma boletas, registra check-ins, envía recordatorios y gestiona el equipo, con':
    '. It creates and publishes events, builds tickets, records check-ins, sends reminders and manages the team, with',
  'más de 50 acciones reales': 'over 50 real actions',
  '. Solicita los datos faltantes mediante formularios y puede analizar un PDF o imágenes para crear el evento.':
    '. It asks for missing data through forms and can read a PDF or images to create the event.',
  'Procesando': 'Working',
  'Listo': 'Done',
  'Disponible': 'Available',
  'Crea un summit de tecnología para 200 personas el 15 de agosto en Ibagué, híbrido, entrada gratis.':
    'Create a tech summit for 200 people on August 15 in Ibagué, hybrid, free entry.',
  'Listo. Creé': 'Done. I created',
  '(200 cupos, 15 ago, híbrido), agenda base, página pública y QR. ¿Lo publico?':
    '(200 seats, Aug 15, hybrid), a base agenda, a public page and QR codes. Shall I publish it?',
  'Publícalo y crea una boleta VIP a 50.000.': 'Publish it and create a VIP ticket at 50,000.',
  'Hecho. Evento publicado y boleta': 'Done. Event published and ticket',
  'VIP por $50.000': 'VIP at $50,000',
  'creada.': 'created.',
  'Conocer a Gestbot': 'Meet Gestbot',

  /* ── Portada · maquetas de ejemplo ──────────────────────────── */
  'Check-in': 'Check-in',
  'En vivo': 'Live',
  'Boleta y pago': 'Ticket and payment',
  'UX Workshop Bogotá, 22 de septiembre': 'UX Workshop Bogotá, September 22',
  'Llave BRE-B del organizador': "Organizer's BRE-B key",
  'Pagar con BRE-B': 'Pay with BRE-B',
  'Equipo del evento': 'Event team',
  'Experiencias inolvidables': 'Unforgettable experiences',
  'Tu evento, con tu marca': 'Your event, with your brand',
  'Colores, tipografía y fondo propios, sin la marca GESTEK.':
    'Your own colors, typography and background, with no GESTEK branding.',

  /* ── Portada · preguntas y cierre ───────────────────────────── */
  'Preguntas frecuentes': 'Frequently asked',
  'Lo que más nos preguntan': 'What people ask us most',
  '¿Qué incluye GESTEK?': 'What does GESTEK include?',
  'Asistentes ilimitados, QR de check-in, agenda, equipo con roles, fidelidad, IA y página pública con tu marca.':
    'Unlimited attendees, check-in QR, agenda, a team with roles, loyalty, AI and a public page with your brand.',
  '¿Cobran comisión por las ventas con BRE-B?': 'Do you charge commission on BRE-B sales?',
  'No. El dinero va directo del asistente a tu cuenta vía BRE-B. GESTEK no toca ese flujo.':
    'No. The money goes straight from the attendee to your account via BRE-B. GESTEK never touches it.',
  'Ver todas las preguntas': 'See all questions',

  /* ══ Cómo funciona ═══════════════════════════════════════════ */
  'De idea a evento publicado,': 'From idea to published event,',
  'en': 'in',
  'menos de una tarde': 'less than an afternoon',
  'GESTEK guía cada paso del ciclo de vida del evento, desde la creación hasta el análisis post-evento, sin que tengas que ensamblar 5 herramientas distintas.':
    'GESTEK guides every stage of the event lifecycle — from creation to post-event analysis — without you having to bolt together 5 different tools.',
  'Probar GESTEK': 'Try GESTEK',
  'Ver todas las funciones': 'See every feature',
  'El flujo, paso a paso': 'The flow, step by step',
  'Siete eslabones. Si falta uno, la cadena se rompe.': 'Seven links. Drop one and the chain breaks.',
  'Incluido': 'Included',

  'Crea tu cuenta': 'Create your account',
  'Registro en 2 pasos. Datos básicos + perfil del organizador. Sin tarjeta de crédito, sin demos, sin esperas.':
    'A 2-step signup. Basic details plus your organizer profile. No credit card, no demos, no waiting.',
  'Confirmas el email con un enlace seguro y entras directo al panel de organizador. Todo lo principal queda activado desde el segundo uno.':
    'Confirm your email through a link and land straight in the organizer panel. Everything essential is on from second one.',
  'La cadena es GESTEK.': 'The chain is GESTEK.',
  'Eventos destacados': 'Featured events',
  'Evento destacado': 'Featured event',
  'Destacado': 'Featured',
  'Los mejores eventos se promocionan solos.': 'The best events promote themselves.',
  'Eventos reales que se organizaron de punta a punta en GESTEK. Cada uno es un eslabón de la cadena: pasa el cursor para ver cómo se vivió por dentro.': 'Real events organized end to end on GESTEK. Each one is a link in the chain: hover to see what it was like inside.',
  'Ver cómo se vivió': 'See how it went',
  'El próximo eslabón': 'The next link',
  'Tu evento puede ser el siguiente destacado': 'Your event could be the next featured one',
  'Organízalo en GESTEK y deja que hable por sí solo.': 'Run it on GESTEK and let it speak for itself.',
  'Configura tu entorno de trabajo': 'Set up your workspace',
  'Cuéntanos en lenguaje natural qué tipo de eventos organizas: Gestbot propone la estructura inicial, o usa el wizard paso a paso.':
    'Tell us in plain language what kind of events you run: Gestbot proposes the starting structure, or use the step-by-step wizard.',
  'Industria, frecuencia, tamaño promedio y modalidad. Con eso el agente prepara plantillas, agenda base y copy de invitación. Tú ajustas, no empiezas en blanco.':
    'Industry, cadence, average size, format — the agent prepares templates, a base agenda and invitation copy. You adjust; you never start from a blank page.',
  'Crea el evento (wizard 4 pasos)': 'Create the event (4-step wizard)',
  'Información general → Espacios y accesos → Identidad y marca → Revisión y publicar. Diseñado para no saltarse pasos críticos.':
    'General info → Spaces and access → Identity and brand → Review and publish. Built so critical steps never get skipped.',
  'Cada paso valida campos obligatorios y muestra preview de la card pública en tiempo real. Puedes guardar como borrador y volver cuando quieras.':
    'Each step validates required fields and previews the public card live. You can save a draft and come back whenever.',
  'Comparte y vende boletas': 'Share and sell tickets',
  'Tu evento tiene su propia página pública, con su dirección para compartir. Se paga por transferencia Bre-B a tu llave o QR, o en línea con Mercado Pago o Wompi.':
    'Your event gets its own public page with a link to share. Attendees pay by Bre-B transfer to your key or QR, or online with Mercado Pago or Wompi.',
  'El dinero llega directo a tu cuenta o a tu pasarela; GESTEK no lo toca ni lo retiene. El asistente recibe su boleta y su comprobante por correo.':
    'The money goes straight to your account or payment gateway; GESTEK never touches or holds it. Attendees get their ticket and receipt by email.',
  'Gestiona la asistencia con QR': 'Handle attendance with QR',
  'Cada inscrito recibe un QR único. Escanea en la entrada para check-in, escanea de nuevo para check-out. Métricas en tiempo real.':
    'Every registrant gets a unique QR. Scan at the door to check in, scan again to check out. Live metrics.',
  'Opción de check-in por estación si tienes varios accesos. Lista de espera automática cuando el cupo se llena.':
    'Per-station check-in if you have several entrances. Automatic waitlist once capacity fills.',
  'Activa gamificación y notificaciones': 'Turn on gamification and notifications',
  'Asigna puntos por asistencia, talleres, networking. Crea misiones. Manda recordatorios automáticos por email antes y durante el evento.':
    'Award points for attendance, workshops and networking. Create missions. Send automatic email reminders before and during the event.',
  'Ranking visible en tiempo real, badges desbloqueables, recordatorios programados a T-7d, T-1d, T-1h. Todo configurable por evento.':
    'A live leaderboard, unlockable badges and reminders scheduled at T-7d, T-1d, T-1h. All configurable per event.',
  'Mide, mejora, repite': 'Measure, improve, repeat',
  'Panel con asistencia, ocupación, conversión e ingresos. Exporta a Excel o PDF y conecta tu CRM con la API y los webhooks.':
    'Dashboard with attendance, occupancy, conversion and revenue. Export to Excel or PDF and connect your CRM with the API and webhooks.',
  'Analytics del evento: ventas, conversión, tráfico y embudo, con reportes avanzados en camino.':
    'Event analytics: sales, conversion, traffic and funnel, with advanced reports on the way.',

  'Casos de uso reales': 'Real use cases',
  'Cómo lo usan en producción': 'How people run it in production',
  'Cuatro escenarios típicos donde GESTEK reemplaza la combinación habitual de Eventbrite, Mailchimp, Google Forms, Excel y Stripe.':
    'Four typical scenarios where GESTEK replaces the usual mix of Eventbrite + Mailchimp + Google Forms + Excel + Stripe.',
  'Empresas y corporativos': 'Companies and corporate',
  'Kick-off anual de 500 empleados con transporte y catering':
    'An annual kick-off for 500 employees with transport and catering',
  'Multinacional · 6 sedes · evento híbrido': 'Multinational · 6 sites · hybrid event',
  'Lista de inscritos por sede con QR único': 'Registrant list per site with a unique QR',
  'Encuesta previa al evento por email': 'Pre-event survey by email',
  'Check-in por sede con tablet o móvil del coordinador':
    'Per-site check-in from the coordinator tablet or phone',
  'Gamificación entre equipos durante el evento': 'Team-vs-team gamification during the event',
  'Universidades': 'Universities',
  'Semana de innovación con 20 talleres simultáneos':
    'An innovation week with 20 parallel workshops',
  'Universidad pública · 3.000 estudiantes · 5 días': 'Public university · 3,000 students · 5 days',
  'Inscripción por taller con cupos limitados': 'Per-workshop registration with limited seats',
  'Check-in por sala con QR escaneado por el profesor': 'Per-room check-in with the QR scanned by the lecturer',
  'Asistencia consolidada por estudiante (puntaje académico)':
    'Consolidated attendance per student (academic credit)',
  'Certificado descargable post-evento': 'Downloadable certificate after the event',
  'Comunidad / Meetups': 'Community / Meetups',
  'Encuentro tech mensual con cobro simbólico de boleta':
    'A monthly tech meetup with a token ticket price',
  'Comunidad · 200 asistentes · mensual': 'Community · 200 attendees · monthly',
  'Página pública con agenda + speakers': 'Public page with agenda and speakers',
  'Cobro por BRE-B directo al organizador': 'BRE-B charge straight to the organizer',
  'Recordatorio automático 24h antes': 'Automatic reminder 24h before',
  'Ranking de asistentes recurrentes (gamificación)': 'Leaderboard of returning attendees (gamification)',
  'Festivales y conciertos': 'Festivals and concerts',
  'Festival de música con boletería propia y control de acceso':
    'A music festival with its own ticketing and access control',
  'Productora · 3.000 asistentes · 2 días': 'Production company · 3,000 attendees · 2 days',
  'Venta de boletas con QR único por persona': 'Ticket sales with a unique QR per person',
  'Control de acceso en varias puertas en simultáneo': 'Access control at several gates at once',
  'Webhook a tu CRM con cada venta': 'A webhook to your CRM on every sale',
  'White-label completo por evento (sin logo GESTEK)':
    'Full white-label per event (no GESTEK logo)',

  'Conecta con tu stack': 'Connect to your stack',
  'Funciona con lo que ya usas': 'Works with what you already use',
  'API REST con autenticación por key y webhooks para todos los eventos. Sin reinventar tu CRM, tu correo o tu ERP.':
    'A REST API with key authentication and webhooks for every event. No need to reinvent your CRM, your email or your ERP.',
  '+ cualquier herramienta que reciba webhooks HTTP.': '+ any tool that accepts HTTP webhooks.',
  'Ver docs de API': 'See API docs',
  'Preguntas sobre el flujo': 'Questions about the flow',
  '¿Cuánto tiempo tarda crear un evento desde cero?': 'How long does it take to create an event from scratch?',
  'Entre 5 y 10 minutos con el wizard. Con Gestbot, baja a 1-2 minutos porque te genera la estructura base.':
    'Between 5 and 10 minutes with the wizard. With Gestbot it drops to 1-2 minutes, because it generates the base structure for you.',
  '¿Necesito instalar algo?': 'Do I need to install anything?',
  'No. Todo corre en el navegador. El escáner de QR funciona desde la cámara del móvil de tu coordinador.':
    'No. Everything runs in the browser. The QR scanner works from your coordinator phone camera.',
  '¿Puedo importar asistentes de un Excel?': 'Can I import attendees from a spreadsheet?',
  'Sí. Desde el panel del evento subes un CSV con nombre y email, y la plataforma genera los QR e invitaciones.':
    'Yes — upload a CSV with name and email from the event panel and the platform generates the QR codes and invitations.',
  'Suficiente teoría': 'Enough theory',
  'Crea tu cuenta y prueba el flujo con un evento de demo en menos de 5 minutos.':
    'Create your account and try the flow with a demo event in under 5 minutes.',

  /* ══ Producto ════════════════════════════════════════════════ */
  'Todo lo que GESTEK ofrece': 'Everything GESTEK offers',
  'GESTEK incluye todo lo esencial, y suma API, agente IA, white-label y dominio propio para los equipos que necesitan escalar y mantener su marca.':
    'GESTEK covers all the essentials, and adds an API, an AI agent, white-label and your own domain for teams that need to scale while keeping their brand.',
  'Plan gratis': 'Free plan',
  'Marca blanca': 'White-label',
  '{n} funciones': '{n} features',
  '1 función': '1 feature',
  'Pruébalo gratis hoy': 'Try it free today',
  'Sin tarjeta de crédito. Empieza con todo lo esencial activado.':
    'No credit card. Start with all the essentials switched on.',
  'Explorar eventos': 'Explore events',

  'Asistencia y boletas': 'Attendance and tickets',
  'Gamificación': 'Gamification',
  'Comunicación': 'Communication',
  'Pagos BRE-B': 'BRE-B payments',
  'Cuentas y equipo': 'Accounts and team',
  'API y webhooks': 'API and webhooks',
  'Agente IA': 'AI agent',
  'White-label y branding': 'White-label and branding',
  'Analítica avanzada': 'Advanced analytics',
  'Operaciones': 'Operations',
  'Comunicación avanzada': 'Advanced communication',

  'Asistentes ilimitados': 'Unlimited attendees',
  'Wizard de creación de 4 pasos': '4-step creation wizard',
  'Presencial, virtual o híbrido': 'In person, virtual or hybrid',
  'Categorías, etiquetas, visibilidad pública o privada':
    'Categories, tags, public or private visibility',
  'Página pública individual por evento': 'An individual public page per event',
  'Subpath gestek.io/tu-marca para tu organización':
    'A gestek.io/your-brand subpath for your organization',
  'QR único de check-in / check-out': 'Unique check-in / check-out QR',
  'Inscripciones e invitaciones masivas': 'Bulk registrations and invitations',
  'Cupos limitados con lista de espera': 'Limited seats with a waitlist',
  'Importar y exportar asistentes en CSV': 'Import and export attendees as CSV',
  'Página de compra con BRE-B': 'Checkout page with BRE-B',
  'Recordatorios automáticos por email': 'Automatic email reminders',
  'Notificaciones de eventos in-app': 'In-app event notifications',
  'Confirmaciones de inscripción': 'Registration confirmations',
  'Recuperación de cuenta por correo': 'Account recovery by email',
  'Puntos por asistencia y participación': 'Points for attendance and participation',
  'Badges desbloqueables': 'Unlockable badges',
  'Ranking entre asistentes en tiempo real': 'Live leaderboard among attendees',
  'Misiones configurables por evento': 'Missions configurable per event',
  'El organizador pega su llave o QR': 'The organizer pastes their key or QR',
  'Cobro directo a la cuenta del organizador': 'Charges go straight to the organizer account',
  'Sin comisión de plataforma': 'No platform commission',
  'Recibos automáticos al asistente': 'Automatic receipts to the attendee',
  'Gestión manual de reembolsos': 'Manual refund handling',
  'Multi-usuario con roles granulares': 'Multi-user with granular roles',
  'Roles: admin, editor, lector': 'Roles: admin, editor, viewer',
  'Asignar permisos por evento': 'Assign permissions per event',
  'Auth con Supabase + recuperación por correo': 'Supabase auth plus email recovery',
  'API REST de solo lectura con token Bearer': 'Read-only REST API with a Bearer token',
  'Webhooks: evento publicado, boleta pagada y check-in':
    'Webhooks: event published, ticket paid and check-in',
  'Firma HMAC-SHA256 y reintento automático': 'HMAC-SHA256 signature and an automatic retry',
  'OpenAPI / Postman con ejemplos': 'OpenAPI / Postman with examples',
  'Límite de peticiones por token': 'Per-token request limit',
  'Próximamente': 'Coming soon',
  'Crea bloques iniciales de evento por contexto': 'Creates starting event blocks from context',
  'Sugiere agenda, copy y configuración': 'Suggests agenda, copy and configuration',
  'Asistencia conversacional para editar eventos': 'Conversational help to edit events',
  'Análisis automático de feedback post-evento': 'Automatic analysis of post-event feedback',
  'Removible: sin marca GESTEK en tus páginas': 'Removable: no GESTEK branding on your pages',
  'Tu propio logo en lugar del nuestro': 'Your own logo instead of ours',
  'Personalización de colores y tipografía': 'Custom colors and typography',
  'Plantillas de página pública premium': 'Premium public-page templates',
  'Dominio personalizado (tudominio.com)': 'Custom domain (yourdomain.com)',
  'Cohortes de asistentes': 'Attendee cohorts',
  'Atribución (fuente de inscripción)': 'Attribution (registration source)',
  'Retención entre ediciones': 'Retention across editions',
  'Export programado a Google Sheets': 'Scheduled export to Google Sheets',
  'Auditoría completa del equipo': 'Full team audit trail',
  'Soporte prioritario con SLA de 4h': 'Priority support with a 4h SLA',
  'Onboarding 1:1': '1:1 onboarding',
  'Acuerdo DPA bajo solicitud': 'DPA agreement on request',
  'Web push notifications': 'Web push notifications',
  'Personalizar plantillas de email': 'Customize email templates',
  'Notificaciones segmentadas por audiencia': 'Notifications segmented by audience',

  /* ══ FAQ ═════════════════════════════════════════════════════ */
  'Si no encuentras tu respuesta, escríbenos.': 'If you do not find your answer, write to us.',
  'Todo lo necesario para operar eventos: creación, página pública, asistentes ilimitados, QR de asistencia, recordatorios por email, gamificación, API + webhooks y pasarela BRE-B.':
    'Everything you need to run events: creation, a public page, unlimited attendees, attendance QR, email reminders, gamification, API plus webhooks and the BRE-B gateway.',
  '¿Y qué añade el plan Pro?': 'And what does the Pro plan add?',
  'Agente IA que arma tus eventos según contexto, personalización de colores y tipografía, white-label (tu logo en vez de GESTEK), analytics avanzada y soporte prioritario.':
    'An AI agent that builds your events from context, custom colors and typography, white-label (your logo instead of GESTEK), advanced analytics and priority support.',
  '¿Cómo funciona la pasarela BRE-B?': 'How does the BRE-B gateway work?',
  'Tú pegas tu llave o subes tu código QR de BRE-B en tu cuenta de organizador. Los pagos van directo a ti — GESTEK no toca ese dinero ni cobra comisión.':
    'You paste your key or upload your BRE-B QR code in your organizer account. Payments go straight to you — GESTEK never touches that money and charges no commission.',
  '¿Necesito tarjeta de crédito para registrarme?': 'Do I need a credit card to sign up?',
  'No. El plan gratis no requiere tarjeta. Solo registras correo y contraseña.':
    'No. The free plan needs no card. Just an email and a password.',
  '¿Cómo confirmo mi cuenta?': 'How do I confirm my account?',
  'Te enviamos un correo con un enlace de confirmación. Si no lo recibes en 2 minutos, revisa spam o solicita reenvío desde la pantalla de login.':
    'We send you an email with a confirmation link. If it does not arrive within 2 minutes, check spam or request a resend from the login screen.',
  '¿Olvidé mi contraseña, qué hago?': 'I forgot my password, what do I do?',
  'En la pantalla de login hay un enlace de "olvidé mi contraseña". Recibirás un correo con un enlace para restablecerla.':
    'There is a "forgot my password" link on the login screen. You will get an email with a link to reset it.',
  '¿Puedo migrar de gratis a Pro o cancelar?': 'Can I move from free to Pro, or cancel?',
  'Sí. Subes a Pro cuando lo necesites y cancelas cuando quieras. Si cancelas, tus eventos y datos no se pierden.':
    'Yes. Upgrade to Pro whenever you need it and cancel whenever you want. If you cancel, your events and data are not lost.',
  '¿GESTEK tiene API?': 'Does GESTEK have an API?',
  'Sí, hay API REST completa con autenticación por API key y webhooks para inscripción, pago y check-in. Documentación con ejemplos disponible.':
    'Yes, there is a full REST API with API-key authentication and webhooks for registration, payment and check-in. Documentation with examples is available.',

  /* ── Portada · inventario de módulos ────────────────────────── */
  'Lo que ya está construido': 'What is already built',
  '{n} funciones, no una promesa': '{n} features, not a promise',
  'Todo lo de esta lista existe hoy y se abre al entrar. Lo que todavía está en el plan lo marcamos como tal en la página de producto.':
    'Everything on this list exists today and opens when you log in. Whatever is still on the roadmap is marked as such on the product page.',
  'Próximamente': 'Coming soon',
  'En construcción': 'In progress',

  'Boletería y dinero': 'Ticketing and money',
  'Tipos de boleta, cupos y cortesías': 'Ticket types, capacity and comps',
  'Proceso de compra configurable': 'Configurable checkout',
  'Cupones y promociones': 'Coupons and promotions',
  'Pagos y conciliación': 'Payments and reconciliation',
  'Facturación': 'Invoicing',
  'Analítica de ventas por canal': 'Sales analytics by channel',
  'Lista de espera automática': 'Automatic waitlist',

  'Ingreso y acreditación': 'Check-in and accreditation',
  'Escaneo de QR desde el celular': 'QR scanning from a phone',
  'Escarapelas con campos e impresión propia': 'Badges with your own fields and printing',
  'Tarjeta del asistente en el teléfono': 'Attendee pass on their phone',
  'Accesos, zonas y reingreso': 'Access points, zones and re-entry',
  'Puntos de control en stands': 'Checkpoints at booths',
  'Invitaciones nominadas': 'Named invitations',

  'Experiencia del asistente': 'Attendee experience',
  'Editor de la página del evento': 'Event page editor',
  'Cualquier sección incrustable (iFrame)': 'Any section embeddable (iFrame)',
  'Mapa navegable del recinto': 'Navigable venue map',
  'Agenda por salas y horarios': 'Agenda by room and time',
  'Rueda de negocios': 'Business matchmaking',
  'Torneos con llaves en vivo': 'Tournaments with live brackets',
  'Ranking y puntos': 'Leaderboard and points',

  'Equipo y operación': 'Team and operations',
  'Roles con permisos por evento': 'Roles with per-event permissions',
  'Tareas y seguimiento': 'Tasks and follow-up',
  'Sugerencias y solicitudes del equipo': 'Team suggestions and requests',
  'Documentos compartidos': 'Shared documents',
  'Chat por canales y anuncios': 'Channel chat and announcements',
  'Vacantes y contratación de personal': 'Job posts and staff hiring',
  'Reporte post-evento': 'Post-event report',

  'Marca y automatización': 'Brand and automation',
  'Marca blanca: logo, colores y tipografía': 'White-label: logo, colors and typography',
  'Correos del evento editables': 'Editable event emails',
  'SEO de la página pública': 'SEO for the public page',
  'Automatizaciones por evento': 'Per-event automations',
  'API de lectura y webhooks firmados': 'Read API and signed webhooks',
  'Auditoría de acciones del equipo': 'Audit trail of team actions',

  /* ── Explorar · vitrina pública ─────────────────────────────── */
  'Eventos públicos': 'Public events',
  'Descubre qué se está organizando con GESTEK ahora mismo. Reserva tu cupo o compra tu boleta desde la página pública de cada evento.':
    'See what is being organized with GESTEK right now. Book your spot or buy your ticket from each event public page.',
  'Trabaja en eventos': 'Work at events',
  'Los organizadores publican aquí el personal que necesitan: logística, ingreso, sonido, cocina, guías. Arma tu perfil una vez y postúlate a lo que te sirva.':
    'Organizers post the staff they need here: logistics, door, sound, catering, guides. Build your profile once and apply to whatever fits.',
  'Vacantes para eventos': 'Event jobs',
  'Aún no hay eventos públicos. Vuelve pronto.': 'No public events yet. Check back soon.',
  'Todavía no hay vacantes abiertas. Vuelve pronto.': 'No open positions yet. Check back soon.',
  'Entra para ver las vacantes': 'Sign in to see the openings',
  'Necesitas una cuenta para ver las ofertas y postularte. Crearla toma menos de un minuto y también te sirve para comprar boletas.':
    'You need an account to browse openings and apply. It takes under a minute and also works for buying tickets.',
  'Evento': 'Event',
  'Ver': 'View',

  /* ── Configuración del sitio ────────────────────────────────── */
  'Configuración': 'Settings',
  'Apariencia': 'Appearance',
  'Qué guardamos en tu navegador': 'What we store in your browser',
  'Solo lo necesario para que la página funcione como la dejaste: el tema, el idioma y tu sesión si entras. Sin analítica, sin píxeles y sin rastreadores de terceros, así que no te pedimos aceptar cookies.':
    'Only what the page needs to work the way you left it: theme, language, and your session if you sign in. No analytics, no pixels and no third-party trackers — which is why we never ask you to accept cookies.',
  'Claro': 'Light',
  'Oscuro': 'Dark',
  /* El monitor de Gestbot (#40) lleva idioma y tema; "Apariencia" ya existe,
     pero el rótulo de esa pantalla es más corto. */
  'Tema': 'Theme',
  'El asistente de GESTEK en su escritorio': 'The GESTEK assistant at their desk',
  /* Lo que dice el acompañante mientras la aplicación hace su primera
     carga. Corto a propósito: cabe en el ancho de su escritorio. */
  'Poniéndote en línea…': 'Getting you online…',

  /* ── Perfil de talento y postulaciones ──────────────────────── */
  'Cargando tu perfil…': 'Loading your profile…',
  /* Vacantes: los requisitos y qué se envía al postularse. */
  'Requisitos': 'Requirements',
  'Lo que envías': 'What you send',
  'Todavía no tienes perfil de talento.': "You don't have a talent profile yet.",
  'Créalo antes de postularte': 'Create it before applying',
  'Tu perfil': 'Your profile',
  'Tu hoja de vida': 'Your résumé',
  'ver archivo': 'view file',
  'Sin hoja de vida.': 'No résumé.',
  'Subirla': 'Upload one',
  'Disponible para vacantes': 'Available for jobs',
  'Si lo activas, los organizadores pueden encontrarte al buscar talento.':
    'Turn this on and organizers can find you when they search for talent.',
  'Verificación de identidad': 'Identity verification',
  'Tu identidad está verificada.': 'Your identity is verified.',
  'Verificación en proceso…': 'Verification in progress…',
  'Verifica tu identidad y rostro para dar más confianza.':
    'Verify your identity and face so people trust you more.',
  'Verificar identidad': 'Verify identity',
  'Verificación iniciada.': 'Verification started.',
  'En proceso': 'In progress',
  'Foto': 'Photo',
  'URL o subir': 'URL or upload',
  'Hoja de vida': 'Résumé',
  'Subir hoja de vida': 'Upload résumé',
  'Subiendo…': 'Uploading…',
  'Quitar': 'Remove',
  'PDF o Word (.docx), hasta 8 MB. Preferimos PDF: se ve igual en cualquier equipo.':
    'PDF or Word (.docx), up to 8 MB. We prefer PDF: it looks the same on any machine.',
  'la hoja de vida': 'a résumé',
  'Hoja de vida cargada. Recuerda guardar el perfil.':
    'Résumé uploaded. Remember to save your profile.',
  'Inicia sesión para subir tu hoja de vida.': 'Sign in to upload your résumé.',
  'Titular': 'Headline',
  'Ej. Logística y montaje de eventos': 'e.g. Event logistics and setup',
  'Sobre ti': 'About you',
  'Tu experiencia en pocas líneas.': 'Your experience in a few lines.',
  'Habilidades (separadas por coma)': 'Skills (comma separated)',
  'servicio al cliente, montaje, sonido': 'customer service, setup, sound',
  'Teléfono': 'Phone',
  'Portafolio (URL)': 'Portfolio (URL)',
  'Guardar perfil': 'Save profile',
  'Perfil de talento guardado.': 'Talent profile saved.',
  'Ponle un titular a tu perfil (ej. "Logística y montaje").':
    'Give your profile a headline (e.g. "Logistics and setup").',
  'Tu perfil ahora aparece como disponible.': 'Your profile now shows as available.',
  'Tu perfil ya no es visible.': 'Your profile is no longer visible.',
  'A qué vacantes te presentaste y en qué va cada una.':
    'Which jobs you applied to and where each one stands.',

  /* ══ FAQ · grupos, preguntas y buzón ═════════════════════════ */
  'Empezar': 'Getting started',
  'Dinero': 'Money',
  'Mi página y mi marca': 'My page and my brand',
  'El día del evento': 'On event day',
  'Cuenta y técnico': 'Account and technical',

  'Todo lo necesario para operar un evento: creación con asistente paso a paso, página pública propia, asistentes ilimitados, boletas con QR, control de ingreso desde el celular, escarapelas, mapa del recinto, agenda, equipo con roles, chat, vacantes y reportes. Son más de treinta funciones y todas están construidas, no anunciadas.':
    'Everything you need to run an event: a step-by-step creation wizard, your own public page, unlimited attendees, QR tickets, check-in from a phone, badges, venue map, agenda, a team with roles, chat, job posts and reports. Over thirty features, all of them built rather than announced.',
  'No. Crear la cuenta y montar tu primer evento no pide tarjeta ni datos de facturación. Solo pedimos medio de pago cuando tú decidas cobrar boletas, y ahí el dinero va a tu cuenta, no a la nuestra.':
    'No. Creating your account and setting up your first event asks for no card and no billing details. We only ask for a payment method when you decide to sell tickets, and then the money goes to your account, not ours.',
  '¿Cuánto tarda montar un evento desde cero?': 'How long does it take to set up an event from scratch?',
  'Entre cinco y diez minutos con el asistente de cuatro pasos: información general, espacios y accesos, identidad y marca, revisar y publicar. Puedes guardar como borrador y volver cuando quieras. Con Gestbot baja a un par de minutos porque te genera la estructura base y tú solo ajustas.':
    'Five to ten minutes with the four-step wizard: general info, spaces and access, identity and brand, review and publish. You can save a draft and come back whenever. With Gestbot it drops to a couple of minutes, because it generates the base structure and you just adjust.',
  'No. Todo corre en el navegador, incluido el escáner de QR, que usa la cámara del celular de tu coordinador. No hay aplicación que descargar ni equipo que comprar.':
    'No. Everything runs in the browser, including the QR scanner, which uses your coordinator phone camera. Nothing to download and no hardware to buy.',

  '¿Cuánto cuesta GESTEK?': 'How much does GESTEK cost?',
  'El plan gratuito cubre lo esencial para operar tus eventos, sin límite de asistentes. Algunas funciones adicionales dentro del evento se pagan por uso, y hay un plan de marca blanca para quien quiera quitar nuestro logo. Lo que veas marcado como "Próximamente" en Producto todavía no existe: lo decimos en vez de anunciarlo.':
    'The free plan covers what you need to run your events, with no attendee limit. Some extra in-event features are pay-per-use, and there is a white-label plan for anyone who wants our logo gone. Whatever is marked "Coming soon" on the Product page does not exist yet: we say so instead of advertising it.',
  '¿Cobran comisión por las ventas?': 'Do you charge commission on sales?',
  'No sobre la boleta. El pago va directo del asistente a tu cuenta a través de tu propia llave o código QR: GESTEK no toca ese flujo ni retiene el dinero. La única plata que cobramos es la comisión cuando contratas personal por el módulo de vacantes, y está a la vista antes de que aceptes.':
    'Not on the ticket. Payment goes straight from the attendee to your account through your own key or QR code: GESTEK never touches that flow and never holds the money. The only money we charge is the commission when you hire staff through the jobs module, and it is visible before you accept.',
  '¿Cuándo recibo el dinero de mis ventas?': 'When do I get the money from my sales?',
  'Cuando lo defina tu pasarela, no nosotros. Como el cobro es contra tu cuenta, los tiempos de acreditación son los del banco o la pasarela que conectes. Nosotros no somos un intermediario que retiene y luego gira.':
    'Whenever your payment provider says, not us. Since the charge lands in your account, settlement times are the bank or gateway you connect. We are not a middleman that holds funds and pays out later.',
  '¿Puedo pasarme a otro plan o cancelar?': 'Can I switch plans or cancel?',
  'Sí, cuando quieras y sin llamadas de retención. Si cancelas, tus eventos y tus datos no se borran: siguen ahí y puedes exportarlos.':
    'Yes, whenever you want and with no retention calls. If you cancel, your events and data are not deleted: they stay and you can export them.',

  'Ya tengo página web. ¿Me sirve GESTEK?': 'I already have a website. Is GESTEK any use to me?',
  'Sí, y no tienes que rehacer nada. Cualquier sección del evento se puede incrustar en tu web como un bloque: las boletas, el mapa del recinto, las llaves del torneo, la agenda. Copias un código, lo pegas donde quieras y el cobro nunca saca al visitante de tu página. Lo llamamos iFrame y está en el plan gratuito.':
    'Yes, and you do not have to rebuild anything. Any section of the event can be embedded in your site as a block: tickets, the venue map, tournament brackets, the agenda. Copy a snippet, paste it where you want, and checkout never takes the visitor off your page. We call it iFrame and it is in the free plan.',
  '¿Puedo quitar la marca GESTEK de la página de mi evento?': 'Can I remove GESTEK branding from my event page?',
  'Sí, con el plan de marca blanca. Pones tu logo, tus colores, tu tipografía y tu pie de página, y el asistente nunca ve nuestro nombre. En el plan gratuito la página ya usa tu logo y tus colores, pero conserva una mención discreta a GESTEK.':
    'Yes, with the white-label plan. Your logo, your colors, your typography and your footer, and the attendee never sees our name. On the free plan the page already uses your logo and colors, but keeps a discreet GESTEK mention.',
  '¿Los datos de mis asistentes son míos?': 'Is my attendee data mine?',
  'Sí. Son tuyos y los puedes exportar en CSV cuando quieras. No los vendemos, no los usamos para publicidad y no los cruzamos con los de otros organizadores.':
    'Yes. It is yours and you can export it as CSV whenever you want. We do not sell it, we do not use it for advertising and we do not cross it with other organizers data.',

  '¿Qué pasa si se cae el internet en la puerta?': 'What if the internet drops at the door?',
  'El escáner sigue funcionando. Guarda los ingresos en el propio celular y los sincroniza cuando vuelve la señal, así que la fila no se detiene. Es la parte que más nos importa que aguante: un evento no se puede quedar quieto esperando a que vuelva el wifi.':
    'The scanner keeps working. It stores check-ins on the phone itself and syncs them when the signal returns, so the queue never stops. This is the part we most want to hold up: an event cannot stand still waiting for the wifi.',
  '¿Puedo controlar el ingreso en varias puertas a la vez?': 'Can I run check-in at several gates at once?',
  'Sí. Puedes tener varios puntos de control funcionando en simultáneo, cada uno con su coordinador y su celular, y ver el aforo consolidado en tiempo real. También puedes definir zonas con su propio cupo y reglas de reingreso.':
    'Yes. You can run several checkpoints at the same time, each with its own coordinator and phone, and see consolidated capacity live. You can also define zones with their own limits and re-entry rules.',
  '¿Puedo importar asistentes desde un Excel?': 'Can I import attendees from a spreadsheet?',
  'Sí. Subes un CSV con nombre y correo desde el panel del evento y la plataforma genera los códigos QR y las invitaciones. Sirve tanto para invitados como para listas que ya tenías de ediciones anteriores.':
    'Yes. Upload a CSV with name and email from the event panel and the platform generates the QR codes and invitations. It works for guest lists and for lists you already had from previous editions.',

  '¿Cómo confirmo mi cuenta o recupero mi contraseña?': 'How do I confirm my account or recover my password?',
  'Al registrarte te llega un correo con un enlace de confirmación; si no aparece en un par de minutos, revisa spam o pide el reenvío desde la pantalla de acceso. Para la contraseña, el enlace de "olvidé mi contraseña" en esa misma pantalla te manda un correo para cambiarla.':
    'When you sign up you get an email with a confirmation link; if it does not show up within a couple of minutes, check spam or request a resend from the sign-in screen. For the password, the "forgot my password" link on that same screen emails you a reset.',
  'Sí, de lectura. Un token por organización te deja consultar tus eventos, asistentes y resumen. Además hay webhooks firmados que avisan a tu sistema cuando publicas un evento, cuando se paga una boleta y en cada check-in. La documentación con ejemplos está en camino y lo decimos así, sin adornarlo.':
    'Yes, read-only. A per-organization token lets you query your events, attendees and summary. There are also signed webhooks that tell your system when you publish an event, when a ticket is paid and on every check-in. Documentation with examples is on the way, and we say it plainly.',
  '¿En qué idiomas está?': 'What languages is it in?',
  'Español e inglés, con un interruptor manual: no adivinamos por tu ubicación. Los textos legales se quedan solo en español a propósito, porque una traducción sin revisión de un abogado no puede tener el mismo valor que el original.':
    'Spanish and English, with a manual switch: we do not guess from your location. The legal texts stay in Spanish on purpose, because a translation without a lawyer review cannot carry the same weight as the original.',

  '¿Se quedó algo sin responder?': 'Still something unanswered?',
  'Escríbenos y lo respondemos. Si la pregunta se repite, termina en esta página.':
    'Write to us and we will answer. If a question keeps coming up, it ends up on this page.',
  'Tengo una pregunta': 'I have a question',
  'Tengo una sugerencia': 'I have a suggestion',
  'Ej. ¿Puedo vender boletas para un evento en dos ciudades a la vez?':
    'e.g. Can I sell tickets for an event running in two cities at once?',
  'Cuéntanos qué mejorarías o qué te faltó encontrar.':
    'Tell us what you would improve or what you could not find.',
  'Se abrirá tu programa de correo con el mensaje listo para enviar.':
    'Your mail app will open with the message ready to send.',
  'Enviar': 'Send',
  '¿Prefieres verlo funcionando?': 'Rather see it working?',
  'Mira los eventos publicados': 'Browse the published events',

  /* ── Producto · un solo plan ────────────────────────────────── */
  'Un solo plan, gratuito. La marca blanca no es un nivel que se compra: desde tu primer evento la plataforma desaparece detrás de tu marca, con tu logo, tus colores y tu dominio.':
    'One plan, free. White-label is not a tier you buy: from your very first event the platform disappears behind your brand, with your logo, your colors and your domain.',
  'Sin mensualidad': 'No monthly fee',
  'Sin límite de asistentes': 'No attendee limit',
  'Con tu marca desde el día uno': 'Your brand from day one',
  'Lo único que se paga': 'The only thing you pay for',
  'Cobros dentro del evento': 'Charges inside the event',
  'Se cobra por uso, nunca por mes. Un evento se opera de principio a fin sin tocar nada de esto: aquí solo está lo que a nosotros nos cuesta cada vez que se usa y lo que le da ventaja a un organizador sobre otro.':
    'Charged per use, never per month. An event runs start to finish without touching any of this: what lives here is what costs us every time it is used, and what gives one organizer an edge over another.',
  'Todavía no cobramos nada de esto': 'We do not charge for any of this yet',

  /* ── Producto · pagos internos ──────────────────────────────── */
  'Plan gratuito': 'Free plan',
  'Pagos internos': 'In-app payments',
  'Casi todo': 'Almost everything',
  'Por uso': 'Pay per use',
  'Sin nuestro logo': 'No logo of ours',
  'Todo esto viene incluido, sin límite de asistentes y sin fecha de caducidad.':
    'All of this is included, with no attendee limit and no expiry date.',
  'Se cobra por uso, no por mes. Un evento se opera de principio a fin sin tocar nada de esta pestaña: aquí solo está lo que a nosotros nos cuesta cada vez que se usa y lo que le da ventaja a un organizador sobre otro.':
    'Charged per use, not per month. An event runs start to finish without touching anything on this tab: what lives here is what costs us every time it is used, and what gives one organizer an edge over another.',
  'Para quien necesita que la plataforma desaparezca detrás de su propia marca.':
    'For whoever needs the platform to disappear behind their own brand.',
  'Todavía no cobramos nada de esta pestaña': 'We do not charge anything on this tab yet',
  'El modelo está construido y cada cobro se registra, pero la pasarela aún no está conectada. Preferimos decirlo a que te enteres cuando te llegue una factura que no esperabas.':
    'The model is built and every charge is recorded, but the payment gateway is not connected yet. We would rather say so than have you find out from an invoice you did not expect.',

  'Cómo funciona': 'How it works',
  'Sin suscripción ni mensualidad: pagas solo lo que uses':
    'No subscription, no monthly fee: you pay only for what you use',
  'El precio se ve antes de confirmar, nunca después':
    'The price is shown before you confirm, never after',
  'Cada cobro queda registrado y consultable en tu panel':
    'Every charge is recorded and visible in your panel',
  'Si no usas nada de aquí, no pagas nada': 'Use none of this and you pay nothing',

  'Contratación de personal': 'Hiring staff',
  'Publicar vacantes y recibir postulaciones: sin costo':
    'Posting jobs and receiving applications: free',
  'Comisión sobre el contrato al contratar a alguien':
    'A commission on the contract when you hire someone',
  'Destacar una vacante para que aparezca primero':
    'Feature a job so it shows up first',
  'Verificación de identidad del candidato': 'Candidate identity verification',

  'Asistente y envíos': 'Assistant and sending',
  'Gestbot responde y ejecuta acciones en tu evento':
    'Gestbot answers and performs actions in your event',
  'Paquetes de uso del asistente': 'Assistant usage packs',
  'Envíos masivos por encima del cupo incluido': 'Bulk sends beyond the included quota',

  /* ── Acciones en curso ──────────────────────────────────────── */
  'Publicando el evento…': 'Publishing the event…',
  'Queda visible en Explorar y su página empieza a recibir visitas.':
    'It becomes visible in Explore and its page starts receiving visitors.',
  'Guardando cambios…': 'Saving changes…',
  'Procesando el pago…': 'Processing the payment…',
  'No cierres esta ventana ni vuelvas atrás.': 'Do not close this window or go back.',
  'Generando escarapelas…': 'Generating badges…',
  'Puede tardar según cuántos asistentes tengas.': 'It may take a while depending on how many attendees you have.',
  'Duplicando el evento…': 'Duplicating the event…',
  'Importando asistentes…': 'Importing attendees…',
  'Cada fila genera su código QR.': 'Each row generates its QR code.',

  /* ── Panel interno · chrome ─────────────────────────────────── */
  'Inicio': 'Home',
  'Eventos': 'Events',
  'Mi Espacio': 'My Space',
  'Vacantes': 'Jobs',
  'Ajustes': 'Settings',
  'Cerrar sesión': 'Sign out',
  'Buscar': 'Search',
  'Notificaciones': 'Notifications',
  'Perfil': 'Profile',
  'Volver al evento': 'Back to the event',
  'Volver al panel': 'Back to the panel',
  'Volver': 'Back',
  'Buscar en GESTEK…': 'Search GESTEK…',
  'Marcar todas como leídas': 'Mark all as read',
  'Sin notificaciones': 'No notifications',
  'Usuario': 'User',
  'Organizar': 'Organize',
  'Mi perfil': 'My profile',
  'Mis boletas': 'My tickets',
  'Modo claro': 'Light mode',
  'Modo oscuro': 'Dark mode',
  'Modo Explorar': 'Explore mode',
  'Principal': 'Main',
  'Accesos directos': 'Shortcuts',
  'Agregar acceso directo': 'Add shortcut',
  'General': 'General',
  'De un evento': 'From an event',
  'Buscar función…': 'Search feature…',
  'Ya agregaste todas las funciones generales.': 'You already added every general feature.',
  'Sin resultados.': 'No results.',
  'Cargando eventos…': 'Loading events…',
  'Aún no tienes eventos.': 'You do not have any events yet.',
  'Nuevo evento': 'New event',
  'Detalle': 'Detail',

  /* ── Acciones comunes ───────────────────────────────────────── */
  'Guardar': 'Save',
  'Guardar cambios': 'Save changes',
  'Cancelar': 'Cancel',
  'Eliminar': 'Delete',
  'Editar': 'Edit',
  'Crear': 'Create',
  'Agregar': 'Add',
  'Cerrar': 'Close',
  'Continuar': 'Continue',
  'Confirmar': 'Confirm',
  'Descargar': 'Download',
  'Copiar': 'Copy',
  'Duplicar': 'Duplicate',
  'Buscar…': 'Search…',
  'Cargando…': 'Loading…',
  'Guardando…': 'Saving…',
  'Sin resultados': 'No results',
  'Reintentar': 'Retry',
  'No se pudieron cargar los eventos': 'Events could not be loaded',
  'Páginas de eventos': 'Event pages',
  'Página {actual} de {total}': 'Page {actual} of {total}',
  'Todos los eventos': 'All events',
  'Aceptar': 'Accept',
  'Ver todo': 'See all',
  'Siguiente': 'Next',
  'Anterior': 'Previous',

  /* ── Estados de error ───────────────────────────────────────── */
  'Algo se rompió': 'Something broke',
  'La app tuvo un error inesperado. Ya quedó registrado.':
    'The app hit an unexpected error. It has been logged.',
  'Esta sección tuvo un problema': 'This section ran into a problem',
  'Ya lo registramos. Puedes cambiar de sección y volver, o recargar.':
    'We logged it. You can switch sections and come back, or reload.',
  'Recargar': 'Reload',
  'Ir al inicio': 'Go home',

  /* ── Inicio · centro de operaciones ─────────────────────────── */
  'Buenos días': 'Good morning',
  'Buenas tardes': 'Good afternoon',
  'Buenas noches': 'Good evening',
  'Cargando tu actividad…': 'Loading your activity…',
  'Tienes {a}, {b} y {c} sin leer.': 'You have {a}, {b} and {c} unread.',
  '{n} evento activo': '{n} active event',
  '{n} eventos activos': '{n} active events',
  '{n} pendiente': '{n} pending item',
  '{n} pendientes': '{n} pending items',
  '{n} notificación': '{n} notification',
  '{n} notificaciones': '{n} notifications',
  'Organizador': 'Organizer',
  'Colaborador': 'Collaborator',
  'Personalizar': 'Customize',
  'Eventos activos': 'Active events',
  'Boletas vendidas': 'Tickets sold',
  'Pendientes de trabajo': 'Pending work',
  'Tu Inicio está vacío.': 'Your Home is empty.',
  'Agregar widgets': 'Add widgets',

  /* ── Widgets ────────────────────────────────────────────────── */
  'Mover widget': 'Move widget',
  'Opciones del widget': 'Widget options',
  'Ocultar widget': 'Hide widget',
  'Tamaño': 'Size',
  'Pequeño': 'Small',
  'Mediano': 'Medium',
  'Grande': 'Large',
  'Pantalla completa': 'Full width',
  'Activa, oculta y dimensiona tus widgets.': 'Turn widgets on or off and resize them.',
  'Restablecer layout': 'Reset layout',
  'Personalizar Inicio': 'Customize Home',
  'Personalizar Mi Espacio': 'Customize My Space',
  'Mi trabajo': 'My work',
  'Ventas': 'Sales',
  'Calendario': 'Calendar',
  'Actividad reciente': 'Recent activity',
  'Mensajes': 'Messages',
  'Recordatorios': 'Reminders',
  'Eventos en los que participas, con acceso rápido.': 'Events you take part in, with quick access.',
  'Sugerencias inteligentes según tu actividad.': 'Smart suggestions based on your activity.',
  'Tareas, solicitudes y aprobaciones pendientes.': 'Pending tasks, requests and approvals.',
  'Resumen de boletas vendidas y ocupación.': 'Summary of tickets sold and occupancy.',
  'Próximos compromisos relacionados contigo.': 'Upcoming commitments involving you.',
  'Timeline de lo último en tu organización.': 'Timeline of the latest in your organization.',
  'Actividad reciente de los chats.': 'Recent chat activity.',
  'Tus recordatorios y notas personales.': 'Your personal reminders and notes.',
  'Alertas importantes sin leer.': 'Important unread alerts.',

  /* ── Lista de eventos ───────────────────────────────────────── */
  'Crear evento': 'Create event',
  'Mis eventos': 'My events',
  'Explorar GESTEK': 'Explore GESTEK',
  'Páginas públicas de eventos en GESTEK. Inspírate para el tuyo.':
    'Public event pages on GESTEK — get ideas for yours.',
  'Buscar por nombre, ciudad, categoría, estado…': 'Search by name, city, category, status…',
  'Categoría': 'Category',
  'Vista {v}': '{v} view',
  'Aún no tienes eventos': 'You do not have any events yet',
  'Prueba ajustando la búsqueda o los filtros.': 'Try adjusting your search or filters.',
  'Crea tu primer evento y empieza a organizarlo todo desde aquí.':
    'Create your first event and start running everything from here.',
  '{n} evento': '{n} event',
  '{n} eventos': '{n} events',
  '{n} publicados': '{n} published',
  '{n} borradores': '{n} drafts',
  '{n} finalizados': '{n} finished',
  'Organizando y colaborando': 'Organizing and collaborating',
  'Organizando': 'Organizing',
  'Colaborando': 'Collaborating',
  'Todos': 'All',
  'Publicados': 'Published',
  'Borradores': 'Drafts',
  'Configuración': 'Setup',
  'En curso': 'In progress',
  'Finalizados': 'Finished',
  'Archivados': 'Archived',
  'Cualquier fecha': 'Any date',
  'Hoy': 'Today',
  'Esta semana': 'This week',
  'Este mes': 'This month',
  'Próximos': 'Upcoming',
  'Pasados': 'Past',
  'Modalidad': 'Format',
  'Presencial': 'In person',
  'Virtual': 'Virtual',
  'Híbrido': 'Hybrid',
  'Remoto': 'Remote',

  /* ── Mi Espacio ─────────────────────────────────────────────── */
  'Mi panel': 'My dashboard',
  'Perfil de talento': 'Talent profile',
  'Perfil de organizador': 'Organizer profile',
  'Mis stands': 'My booths',
  'Tu CV para trabajar en eventos. Con él te postulas a vacantes.':
    'Your CV for event work. You apply to jobs with it.',
  'Explorar vacantes →': 'Explore jobs →',
  'Tu identidad pública y tu reputación cuando organizas eventos y contratas personal.':
    'Your public identity and reputation when you run events and hire staff.',
  'Los stands donde eres expositor. Abre el panel para editar tu ficha, dar puntos y ver tu cronograma.':
    'The booths where you exhibit. Open the panel to edit your listing, award points and see your schedule.',
  'Ficha en borrador': 'Draft listing',
  'Abrir panel': 'Open panel',
  'Reuniendo tu trabajo…': 'Gathering your work…',
  '{nombre}, tienes {p} tareas abiertas y {v} vencidas.':
    '{nombre}, you have {p} open tasks and {v} overdue.',
  '{nombre}, tienes 1 tarea abierta. Organiza tu espacio como prefieras.':
    '{nombre}, you have 1 open task. Arrange your space however you like.',
  '{nombre}, tienes {p} tareas abiertas. Organiza tu espacio como prefieras.':
    '{nombre}, you have {p} open tasks. Arrange your space however you like.',
  'Tu espacio está vacío.': 'Your space is empty.',
  'Mi evento': 'My event',
  'Mis tareas': 'My tasks',
  'Mi calendario': 'My calendar',
  'Mis recursos': 'My resources',
  'Mis notas': 'My notes',
  'Mis solicitudes': 'My requests',
  'Mi actividad': 'My activity',
  'Mis logros': 'My achievements',
  'Fija un evento y ve sus tareas, prioridades y equipo.':
    'Pin an event and see its tasks, priorities and team.',
  'Tus tareas pendientes en todos los eventos, con vencimientos.':
    'Your pending tasks across every event, with due dates.',
  'Próximos eventos en los que participas.': 'Upcoming events you take part in.',
  'PDFs, diapositivas y archivos para tu trabajo.': 'PDFs, slides and files for your work.',
  'Notas rápidas personales.': 'Quick personal notes.',
  'Sugerencias y solicitudes que has enviado.': 'Suggestions and requests you have sent.',
  'Lo último que te ha pasado en GESTEK.': 'The latest that happened to you on GESTEK.',
  'Puntos, nivel y recompensas de gamificación.': 'Points, level and gamification rewards.',
  'Entradas a eventos donde eres asistente.': 'Tickets to events where you are an attendee.',

  /* ── Vacantes ───────────────────────────────────────────────── */
  'Vacantes de eventos': 'Event jobs',
  'Encuentra trabajo en eventos, arma tu perfil y postúlate. Los eventos publican qué personal necesitan.':
    'Find event work, build your profile and apply. Events post the staff they need.',
  'Mis postulaciones': 'My applications',
  'Ciudad': 'City',
  'Cualquier rol': 'Any role',
  'Cualquier modalidad': 'Any format',
  'Buscando vacantes…': 'Searching jobs…',
  'No hay vacantes que coincidan. Prueba con otros filtros.':
    'No jobs match. Try different filters.',
  'Destacada': 'Featured',
  'Ya te postulaste. Estado:': 'You already applied — status:',
  'Preguntas de la vacante': 'Job questions',
  'Mensaje (opcional)': 'Message (optional)',
  'Cuéntale al organizador por qué eres buen fit.': 'Tell the organizer why you are a good fit.',
  'Enviando…': 'Sending…',
  'Postularme': 'Apply',
  'Necesitas un perfil de talento. Si no lo tienes, créalo en «Mi perfil».':
    'You need a talent profile. If you do not have one, create it under "My profile".',
  'Al postularte compartes tu perfil con el organizador y aceptas los':
    'By applying you share your profile with the organizer and accept the',
  'términos': 'terms',
  'y la': 'and the',
  'política de privacidad': 'privacy policy',
  'Cargando tus postulaciones…': 'Loading your applications…',
  'Aún no te has postulado a ninguna vacante.': 'You have not applied to any job yet.',
  'Entrevista:': 'Interview:',
  'enlace': 'link',
  'Reseñar': 'Review',
  'Retirar': 'Withdraw',
  'Reseña al organizador': 'Review the organizer',
  '¿Cómo fue trabajar en este evento?': 'What was it like working at this event?',
  'Enviar reseña': 'Send review',
  'Postulación retirada.': 'Application withdrawn.',
  '¡Gracias por tu reseña!': 'Thanks for your review!',
  'Postulado': 'Applied',
  'Revisado': 'Reviewed',
  'Entrevista': 'Interview',
  'Oferta': 'Offer',
  'Aceptado': 'Accepted',
  'Rechazado': 'Rejected',

  /* ── Ajustes ────────────────────────────────────────────────── */
  'Mi Perfil': 'My Profile',
  'Organización': 'Organization',
  'Espacio de Trabajo': 'Workspace',
  'Seguridad': 'Security',
  'Integraciones': 'Integrations',
  'Preferencias': 'Preferences',
  'Apariencia, idioma, formatos y accesibilidad.': 'Appearance, language, formats and accessibility.',
  'Canales, avisos y push de la plataforma.': 'Channels, alerts and platform push.',
  'Accesibilidad': 'Accessibility',
  'Reducir animaciones': 'Reduce motion',
  'Animaciones reducidas.': 'Motion reduced.',
  'Animaciones normales.': 'Motion restored.',
  'Experimental': 'Experimental',

  /* ── Diálogos ───────────────────────────────────────────────── */
  '¿Confirmar?': 'Confirm?',
  'Aviso': 'Notice',
  'Entendido': 'Got it',

  /* ── El acompañante ─────────────────────────────────────────── */
  'Cambiar a modo claro': 'Switch to light mode',
  'Cambiar a modo oscuro': 'Switch to dark mode',
  'Cambiar idioma': 'Change language',
  'Idioma': 'Language',
  'Abrir el acompañante': 'Open the companion',
  'Abrir Gestbot': 'Open Gestbot',
  'Mostrar el acompañante': 'Show the companion',
  'Ocultar acompañante': 'Hide companion',
  'Abrir menú': 'Open menu',
  'Cerrar menú': 'Close menu',
  'Jala el cordón para cambiar la luz': 'Pull the cord to change the light',
  'Español': 'Spanish',
  'Inglés': 'English',

  /* ── Workspace del evento ─────────────────────────────────────
     Las secciones y pestañas del panel de un evento. Estaban
     hardcodeadas en español y sin pasar por `t()`: son las dos
     pantallas que más se miran de un evento y no hablaban inglés. */
  'Resumen': 'Overview',
  'Event Experience': 'Event Experience',
  'Espacio del evento': 'Event space',
  'Comercial': 'Commercial',
  'Asistentes': 'Attendees',
  'Landing': 'Landing',
  'Publicación': 'Publishing',
  'Proceso de compra': 'Checkout',
  'Emails': 'Emails',
  'SEO': 'SEO',
  'Torneos': 'Tournaments',
  'Mapa del evento': 'Event map',
  'Accesos e ingresos': 'Doors and entries',
  'Zonas de interés': 'Key zones',
  'Aforo por zonas': 'Zone capacity',
  'Stands': 'Booths',
  'Ranking': 'Leaderboard',
  'Equipo y roles': 'Team and roles',
  'Tareas': 'Tasks',
  'Sugerencias': 'Suggestions',
  'Documentos': 'Documents',
  'Reporte': 'Report',
  'Boletas': 'Tickets',
  'Pagos': 'Payments',
  'Analytics': 'Analytics',
  'Promociones': 'Promotions',
  'Clientes': 'Customers',
  'Escanear': 'Scan',
  'Lista de espera': 'Waitlist',
  'Invitaciones': 'Invitations',
  'Credenciales': 'Badges',
  'Tarjeta': 'Wallet card',
  'Chats': 'Chats',
  'Anuncios': 'Announcements',
  'Automatizaciones': 'Automations',
  'API': 'API',
  'Administrando': 'Managing',
  'Trabajando en': 'Working on',
  'Módulo en construcción dentro del rework.': 'Module under construction as part of the rework.',
  'Tokens, webhooks y SDK para integraciones externas.': 'Tokens, webhooks and SDK for external integrations.',
  'Dominios permitidos, CORS, accesos y auditoría técnica.': 'Allowed domains, CORS, access and technical audit.',

  /* ── Resumen del evento ───────────────────────────────────────
     Los KPIs, las tarjetas y las sugerencias de Gestbot. Las frases
     con número usan {n}/{pct}, que `t()` interpola: el plural se
     elige antes, en el componente, porque en inglés no coincide con
     el español ni en todos los casos. */
  'El evento aún no está publicado.': 'The event isn\'t published yet.',
  'Detecté 1 tarea vencida.': 'I found 1 overdue task.',
  'Detecté {n} tareas vencidas.': 'I found {n} overdue tasks.',
  'El aforo va en {pct}% — considera abrir lista de espera.': 'Capacity is at {pct}% — consider opening a waitlist.',
  'La landing no tiene imagen de portada.': 'The landing page has no cover image.',
  'Todo en orden por ahora. Pregúntame lo que necesites.': 'All good for now. Ask me anything.',
  'Sin fecha': 'No date',
  'Aforo': 'Capacity',
  'Sin tope': 'No limit',
  'En el evento ahora': 'In the event now',
  'Tareas abiertas': 'Open tasks',
  '{n} vencidas': '{n} overdue',
  'Días para el evento': 'Days to the event',
  'Estado': 'Status',
  'Ver tareas →': 'View tasks →',
  'No tienes tareas pendientes en este evento.': 'You have no pending tasks in this event.',
  'Gestionar equipo →': 'Manage team →',
  'Escribir al equipo en los chats →': 'Message the team in chats →',
  'Sugerencias de Gestbot': 'Gestbot suggestions',
  'Próximas actividades': 'Upcoming activities',
  'Información general': 'General information',
  'Acciones del evento': 'Event actions',
};
