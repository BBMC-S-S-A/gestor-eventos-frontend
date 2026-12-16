# Plan de Desarrollo · Gestek v2 (Remodelación Cristal A)

> Repositorio principal del plan maestro de producto y arquitectura funcional (rama `update`, producción en cPanel + MySQL).
> Compatible con sincronización bidireccional de DevUP Web (`POST /workspaces/:id/plan/sync`, `/ci/sync`) y DevUp Desktop (`Plan y Tablero`).
> Metadatos activos: estado `[ ]`/`[-]`/`[x]`, fechas Gantt `@YYYY-MM-DD`, prioridades `!urgente`/`!alta`/`!media`, etiquetas `#fase-*`/`#zona-*` y subtareas checklist.

## Fase 0 · Base Cristal A, 3D y limpieza visual (Completado)
- [x] [Base] Implementar sistema visual Cristal A, Ranura B y Editorial C con modo claro y oscuro real !alta @2026-12-10 #fase-0 #frontend
  - [x] Definir tokens CSS para superficies Cristal A, Ranura B y tipografía Editorial C
  - [x] Validar contraste accesible en tema claro y oscuro en vistas principales
- [x] [Base] Integrar cadena 3D de 6 eslabones Vida del evento con vistas previas desplegables por eslabón !alta @2026-12-11 #fase-0 #frontend
  - [x] Renderizar cadena 3D interactiva con 6 eslabones conectados al ciclo del evento
  - [x] Agregar vistas previas desplegables por eslabón sin bloquear la navegación
- [x] [Base] Integrar Mi cadena 3D WebGL2 de 13 eslabones a QR y reconstruir GestBot con lámpara interactiva !alta @2026-12-12 #fase-0 #frontend
  - [x] Implementar escena WebGL2 de 13 eslabones con transición a código QR
  - [x] Reconstruir avatar de GestBot con lámpara interactiva y estados visuales
- [x] [Base] Unificar menú de Cuenta en TopBar, menús expandibles al pasar el cursor y acordeones en barras laterales !media @2026-12-13 #fase-0 #frontend
  - [x] Consolidar acciones de sesión y perfil dentro del menú de Cuenta en TopBar
  - [x] Configurar acordeones y expansión por hover en la navegación lateral
- [x] [Base] Construir GestBot contextual global con carga de PDF y auto-relleno de formularios !urgente @2026-12-14 #fase-0 #frontend
  - [x] Detectar contexto de zona activa para sugerencias y extracción dirigida
  - [x] Conectar subida de PDF con mapeo automático hacia formularios del evento
- [x] [Base] Crear editor visual de diseño de boletas manual y por MCP más buzón de soporte !alta @2026-12-15 #fase-0 #frontend
  - [x] Habilitar edición visual de diseño de boletas sincronizada con herramienta MCP
  - [x] Integrar vista de buzón de soporte conectada al endpoint de solicitudes
- [x] [Base] Eliminar flechas, rayas intermedias, comillas angulares, barras entre palabras y emojis fuera de tema en base visual !media @2026-12-15 #fase-0 #frontend
  - [x] Auditar textos de navegación, botones y encabezados base
  - [x] Reemplazar símbolos informales por redacción editorial limpia e iconos SVG finos

## Fase A · Navegación consolidada, Zona 1 y Onboarding
- [x] [Fase A] Refactorizar SECCIONES y REUBICADAS en EventWorkspace conservando compatibilidad de rutas antiguas y pruebas de menú !urgente @2026-12-18 #fase-a #zona-1 #frontend
  - [x] Reorganizar bloques acordeón en Diseño y ventas, Experiencia y Operación
  - [x] Mantener redirecciones en REUBICADAS para enlaces históricos y deep links
  - [x] Actualizar pruebas automatizadas de navegación y menú lateral
- [x] [Fase A] Fusionar Analytics, Reporte imprimible PDF e Ingresos por hora en una sola pestaña Analítica y reporte !alta @2026-12-19 #fase-a #zona-1 #frontend
  - [x] Integrar métricas generales, curva de ingresos por hora y botón de exportación PDF
  - [x] Retirar pestañas redundantes conservando accesos desde Resumen
- [x] [Fase A] Unificar Tu página en un estudio marca blanca único con Landing, Marca, Publicación, Embeds y SEO sin duplicados !alta @2026-12-20 #fase-a #zona-1 #frontend
  - [x] Agrupar sub-paneles Landing, Marca, Publicación, Embeds y SEO en un solo flujo
  - [x] Eliminar controles repetidos entre configuración de evento y apariencia pública
- [x] [Fase A] Corregir recorte del preview de Tu página y retirar la flecha Cómo llegar en la vista pública !media @2026-12-21 #fase-a #zona-1 #frontend
  - [x] Ajustar contenedor responsive del preview para evitar recortes laterales y verticales
  - [x] Retirar flecha en el enlace Cómo llegar de la página pública del evento
- [x] [Fase A] Mostrar franja de Gastronomía en Resumen solo cuando aplique y corregir enlace a Tareas !media @2026-12-21 #fase-a #zona-1 #frontend
  - [x] Condicionar visibilidad de la franja de Gastronomía al estado activo del módulo
  - [x] Apuntar el acceso rápido de Tareas a la ruta consolidada de Zona 6
- [x] [Fase A] Aclarar onboarding global separando visualmente Tu cuenta y marca de organizador frente a Crear tu primer evento !alta @2026-12-22 #fase-a #zona-1 #frontend
  - [x] Dividir el flujo inicial en dos tarjetas claras de identidad de organizador y primer evento
  - [x] Validar estado vacío para nuevos organizadores en modo claro y oscuro

## Fase B · Zona 2 Entradas y dinero (de 9 a 3 pestañas)
- [x] [Fase B] Fusionar Boletas, Lo que incluye y Promociones y cupones en la pestaña Boletas y beneficios !alta @2026-12-24 #fase-b #zona-2 #frontend
  - [x] Integrar editor de tipos de boleta con beneficios incluidos y gestión de cupones
  - [x] Conservar compatibilidad con el editor visual de boletas y MCP
- [x] [Fase B] Unificar Compra y formularios como hogar único de Formularios por tipo de boleta !alta @2026-12-26 #fase-b #zona-2 #frontend
  - [x] Consolidar configuración de checkout y campos personalizados por boleta
  - [x] Eliminar duplicidad de pestañas de formularios en el menú del evento
- [x] [Fase B] Reemplazar emoji de candado en FormularioTab por icono SVG fino estilo Cristal A !media @2026-12-27 #fase-b #zona-2 #frontend
  - [x] Sustituir el emoji de candado por icono SVG consistente con la línea Cristal A
  - [x] Verificar alineación y contraste en campos obligatorios y bloqueados
- [x] [Fase B] Agregar bloque opcional en formulario de registro para personalizar Tarjeta QR marca blanca sin iniciar sesión !alta @2026-12-28 #fase-b #zona-2 #frontend
  - [x] Permitir activar sección opt-in de foto, cargo y enlaces sociales en el registro
  - [x] Previsualizar la Tarjeta QR marca blanca antes de confirmar la inscripción
- [x] [Fase B] Fusionar Dinero, Facturación CSV y Pagos (Bre-B, Wompi, Mercado Pago) en Finanzas y cobros !urgente @2026-12-29 #fase-b #zona-2 #frontend
  - [x] Unificar saldo, conciliación de pagos online y llave Bre-B en una vista única
  - [x] Integrar exportación de facturación CSV y filtros por pasarela de pago

## Fase C · Zonas 3 y 4 Actividades, Recinto, Mapa con fuego y Stands QR
- [x] [Fase C] Fusionar Calendario y Speakers en Agenda y encargados renombrando Speakers a Encargados !alta @2027-01-04 #fase-c #zona-3 #frontend
  - [x] Renombrar etiquetas de Speakers a Encargados en interfaz y formularios
  - [x] Integrar ficha de encargados dentro de la programación de la agenda
- [x] [Fase C] Permitir vincular actividades, sub-eventos y torneos a cualquier Stand o Zona del recinto !alta @2027-01-05 #fase-c #zona-3 #frontend
  - [x] Añadir selector de Stand o Zona en los formularios de actividades y torneos
  - [x] Reflejar la ubicación vinculada en la agenda pública y en el mapa del recinto
- [x] [Fase C] Mover activación rápida de Rueda de negocios y Torneos directo a Actividades del evento !media @2027-01-06 #fase-c #zona-3 #frontend
  - [x] Colocar interruptores rápidos de Rueda de negocios y Torneos en Zona 3
  - [x] Sincronizar visibilidad de sus sub-vistas al activar o desactivar cada módulo
- [x] [Fase C] Actualizar Ranking en vivo con vistas Equipo y Staff, Torneos y Stands más visitados corrigiendo voseo !media @2027-01-07 #fase-c #zona-3 #frontend
  - [x] Incorporar las tres pestañas en vivo: Equipo y Staff, Torneos y Stands más visitados
  - [x] Corregir textos con voseo para mantener tono uniforme en español neutro
- [x] [Fase C] Unificar Zonas, Mapa 2D y 3D, Concurrencia en vivo, Puertas y Puestos numerados en Recinto, mapa y aforo !urgente @2027-01-09 #fase-c #zona-4 #frontend
  - [x] Consolidar gestión de zonas, puertas, mapa 2D/3D y puestos numerados en una pestaña
  - [x] Conectar panel de concurrencia en vivo sobre el plano del recinto
- [x] [Fase C] Limpiar textos con rayas y convertir enlaces btn-ghost en botones reales dentro de Puestos numerados !media @2027-01-09 #fase-c #zona-4 #frontend
  - [x] Reemplazar enlaces btn-ghost por elementos button accesibles con estilo Cristal A
  - [x] Depurar textos con rayas intermedias en estados y leyendas de asientos
- [x] [Fase C] Implementar QR descargable por Stand con ficha animada, registro automático de visita y personas en vivo !alta @2027-01-10 #fase-c #zona-4 #frontend
  - [x] Generar código QR imprimible y descargable por cada stand del evento
  - [x] Construir ficha pública animada del stand con contador de visitas y personas en vivo
- [x] [Fase C] Mostrar concurrencia exacta en el mapa público del visitante con animación de fuego en la zona más concurrida !alta @2027-01-11 #fase-c #zona-4 #frontend
  - [x] Pintar cifra exacta de afluencia por zona sobre el mapa público
  - [x] Activar indicador animado de fuego en la zona con mayor concurrencia actual
- [x] [Fase C] Adaptar Gastronomía y POS a dos escalas: Modo simple cafetería y Modo plazoleta completa ocultable !media @2027-01-12 #fase-c #zona-4 #frontend
  - [x] Implementar selector de escala entre cafetería simple y plazoleta multipunto
  - [x] Permitir ocultar el módulo completo cuando el evento no incluya gastronomía

## Fase D · Zona 5 Gestión de ingreso, Roles, Tarjeta QR sin login y NFC
- [x] [Fase D] Renombrar Asistentes a Gestión de ingreso y diferenciar vista de Administrador (tablero) frente a Staff (escáner) !urgente @2027-01-14 #fase-d #zona-5 #frontend
  - [x] Actualizar navegación a Gestión de ingreso y enrutar vista según rol autenticado
  - [x] Mostrar tablero de métricas al Administrador y escáner directo al Staff en /puerta
- [x] [Fase D] Enfocar Escáner de ingreso solo en Entrada, Salida, Reingreso y Actividad con sub-vista Flujo por hora !alta @2027-01-15 #fase-d #zona-5 #frontend
  - [x] Simplificar acciones del escáner de puerta eliminando ruido administrativo
  - [x] Incorporar sub-vista Flujo por hora con cola offline resiliente
- [x] [Fase D] Mover Escáner de puntos, canjes y premios de recorrido hacia Stands y expositores y vista /stand !alta @2027-01-16 #fase-d #zona-5 #frontend
  - [x] Trasladar lógica de puntos y canjes al módulo de Stands y expositores
  - [x] Dejar /stand dedicado para operadores de stand sin controles de puerta principal
- [x] [Fase D] Unificar Acreditación y Quién entra añadiendo diseño de Tarjeta QR marca blanca y soporte Web NFC para manillas !alta @2027-01-18 #fase-d #zona-5 #frontend
  - [x] Fusionar políticas de acceso y acreditación con diseñador de Tarjeta QR
  - [x] Integrar lectura y vinculación de manillas vía Web NFC con respaldo por cámara QR
- [x] [Fase D] Habilitar edición del perfil QR sin login vía enlace mágico /mi-ticket y overlay Tarjeta QR animada al escanear !alta @2027-01-19 #fase-d #zona-5 #frontend
  - [x] Construir pantalla pública /mi-ticket autenticada por token firmado de boleta
  - [x] Renderizar overlay de Tarjeta QR animada al validar el ingreso del asistente
- [x] [Fase D] Simplificar Lista de asistentes integrando Cortesías y lista de espera como sub-vista discreta !media @2027-01-20 #fase-d #zona-5 #frontend
  - [x] Unificar listado principal con filtros rápidos para cortesías y lista de espera
  - [x] Optimizar tabla y búsqueda para grandes padrones de asistentes
- [x] [Fase D] Registrar trazabilidad por operador y por stand en escaneos, reingresos, entregas y puntos !alta @2027-01-21 #fase-d #zona-5 #frontend
  - [x] Enviar identificador de operador y stand en cada mutación de escáner y canje
  - [x] Mostrar historial auditable y conteo por operador en Gestión de ingreso

## Fase E · Zona 6 Scrumban vivo, Almuerzos, Custodia de equipos y GestBot Docs
- [ ] [Fase E] Fusionar Equipo y roles con Vacantes en Equipo y vacantes mostrando métricas por operador !alta @2027-01-23 #fase-e #zona-6 #frontend
  - [ ] Integrar tabla de roles, invitaciones y vacantes en una sola pantalla operativa
  - [ ] Visualizar escaneos, entregas y productividad acumulada por operador
- [ ] [Fase E] Evolucionar Tareas y solicitudes a Scrumban vivo con comandos /modulo clickeables y menciones @persona y @rol !urgente @2027-01-25 #fase-e #zona-6 #frontend
  - [ ] Implementar autocompletado y navegación directa al pulsar comandos /modulo
  - [ ] Añadir selector interactivo de menciones @persona y @rol con notificación visual
- [ ] [Fase E] Añadir hilo de comentarios dentro de cada tarea y botón Reportar novedad conectado a Chats y anuncios !alta @2027-01-26 #fase-e #zona-6 #frontend
  - [ ] Incorporar conversación cronológica por tarjeta dentro del panel de tarea
  - [ ] Conectar botón Reportar novedad para publicar alertas en Mensajes del equipo
- [ ] [Fase E] Delegar control de lotes ingresados y entregas nominales de almuerzos y suministros al Staff logístico !alta @2027-01-27 #fase-e #zona-6 #frontend
  - [ ] Construir vista de recepción de lotes e inventario rápido para Staff logístico
  - [ ] Registrar entrega nominal de almuerzos y suministros por QR o búsqueda de persona
- [ ] [Fase E] Añadir custodia de computadores, celulares y equipos con enrolamiento Gestek, latido IP y GPS opt-in y bloqueo remoto !alta @2027-01-29 #fase-e #zona-6 #frontend
  - [ ] Crear flujo de enrolamiento y asignación de equipos prestados al staff
  - [ ] Mostrar estado de último latido IP/GPS opt-in y acción de bloqueo remoto
- [ ] [Fase E] Guardar automáticamente en Documentos (almacenamiento cPanel) cada PDF entregado a GestBot !alta @2027-01-30 #fase-e #zona-6 #frontend
  - [ ] Persistir cada PDF cargado en GestBot dentro de la biblioteca Documentos del evento
  - [ ] Listar documentos archivados con metadatos de origen y descarga directa desde cPanel
- [ ] [Fase E] Fusionar Chats y Anuncios en Mensajes y consolidar General, Automatizaciones e Integraciones en Configuración !media @2027-01-31 #fase-e #zona-6 #frontend
  - [ ] Unificar canales de chat interno y anuncios generales en la pestaña Mensajes
  - [ ] Agrupar ajustes generales, automatizaciones e integraciones en Configuración

## Fase F · Migraciones MySQL cPanel, verificación integral y cierre
- [ ] [Fase F] Escribir migraciones SQL MySQL cPanel para visitas QR, trazabilidad, perfil QR, NFC, suministros, custodia y Scrumban !urgente @2027-02-02 #fase-f #frontend
  - [ ] Verificar compatibilidad estricta de contratos de datos entre frontend y migraciones MySQL
  - [ ] Confirmar ausencia total de dependencias hacia Supabase, Render o Docker
- [ ] [Fase F] Sincronizar el 100 por ciento de nuevos endpoints en backend real y dev-demo-server local !urgente @2027-02-04 #fase-f #frontend
  - [ ] Probar todos los flujos de las 6 zonas contra dev-demo-server local en modo 1 clic
  - [ ] Validar contratos REST y manejo de errores contra el backend real cPanel
- [ ] [Fase F] Ejecutar suite completa de pruebas frontend, backend y build PWA verificando contrastes claro y oscuro !urgente @2027-02-07 #fase-f #frontend
  - [ ] Ejecutar pruebas unitarias, integración y compilación PWA sin advertencias críticas
  - [ ] Realizar revisión visual completa en modo claro y oscuro en escritorio y móvil
