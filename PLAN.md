# Plan de Desarrollo · Gestek v2 (Remodelación Cristal A)

> Repositorio principal del plan maestro de producto y arquitectura funcional (rama `update`, producción en cPanel + MySQL).
> Compatible con sincronización bidireccional de DevUP Web (`POST /workspaces/:id/plan/sync`) y DevUp Desktop (`Plan y Tablero`).

## Fase 0 · Base Cristal A, 3D y limpieza visual (Completado)
- [x] [Base] Implementar sistema visual Cristal A, Ranura B y Editorial C con modo claro y oscuro real
- [x] [Base] Integrar cadena 3D de 6 eslabones Vida del evento con vistas previas desplegables por eslabón
- [x] [Base] Integrar Mi cadena 3D WebGL2 de 13 eslabones a QR y reconstruir GestBot con lámpara interactiva
- [x] [Base] Unificar menú de Cuenta en TopBar, menús expandibles al pasar el cursor y acordeones en barras laterales
- [x] [Base] Construir GestBot contextual global con carga de PDF y auto-relleno de formularios
- [x] [Base] Crear editor visual de diseño de boletas manual y por MCP más buzón de soporte
- [x] [Base] Eliminar flechas, rayas intermedias, comillas angulares, barras entre palabras y emojis fuera de tema en base visual

## Fase A · Navegación consolidada, Zona 1 y Onboarding
- [ ] [Fase A] Refactorizar SECCIONES y REUBICADAS en EventWorkspace conservando compatibilidad de rutas antiguas y pruebas de menú
- [ ] [Fase A] Fusionar Analytics, Reporte imprimible PDF e Ingresos por hora en una sola pestaña Analítica y reporte
- [ ] [Fase A] Unificar Tu página en un estudio marca blanca único con Landing, Marca, Publicación, Embeds y SEO sin duplicados
- [ ] [Fase A] Corregir recorte del preview de Tu página y retirar la flecha Cómo llegar en la vista pública
- [ ] [Fase A] Mostrar franja de Gastronomía en Resumen solo cuando aplique y corregir enlace a Tareas
- [ ] [Fase A] Aclarar onboarding global separando visualmente Tu cuenta y marca de organizador frente a Crear tu primer evento

## Fase B · Zona 2 Entradas y dinero (de 9 a 3 pestañas)
- [ ] [Fase B] Fusionar Boletas, Lo que incluye y Promociones y cupones en la pestaña Boletas y beneficios
- [ ] [Fase B] Unificar Compra y formularios como hogar único de Formularios por tipo de boleta
- [ ] [Fase B] Reemplazar emoji de candado en FormularioTab por icono SVG fino estilo Cristal A
- [ ] [Fase B] Agregar bloque opcional en formulario de registro para personalizar Tarjeta QR marca blanca sin iniciar sesión
- [ ] [Fase B] Fusionar Dinero, Facturación CSV y Pagos (Bre-B, Wompi, Mercado Pago) en Finanzas y cobros

## Fase C · Zonas 3 y 4 Actividades, Recinto, Mapa con fuego y Stands QR
- [ ] [Fase C] Fusionar Calendario y Speakers en Agenda y encargados renombrando Speakers a Encargados
- [ ] [Fase C] Permitir vincular actividades, sub-eventos y torneos a cualquier Stand o Zona del recinto
- [ ] [Fase C] Mover activación rápida de Rueda de negocios y Torneos directo a Actividades del evento
- [ ] [Fase C] Actualizar Ranking en vivo con vistas Equipo y Staff, Torneos y Stands más visitados corrigiendo voseo
- [ ] [Fase C] Unificar Zonas, Mapa 2D y 3D, Concurrencia en vivo, Puertas y Puestos numerados en Recinto, mapa y aforo
- [ ] [Fase C] Limpiar textos con rayas y convertir enlaces btn-ghost en botones reales dentro de Puestos numerados
- [ ] [Fase C] Implementar QR descargable por Stand con ficha animada, registro automático de visita y personas en vivo
- [ ] [Fase C] Mostrar concurrencia exacta en el mapa público del visitante con animación de fuego en la zona más concurrida
- [ ] [Fase C] Adaptar Gastronomía y POS a dos escalas: Modo simple cafetería y Modo plazoleta completa ocultable

## Fase D · Zona 5 Gestión de ingreso, Roles, Tarjeta QR sin login y NFC
- [ ] [Fase D] Renombrar Asistentes a Gestión de ingreso y diferenciar vista de Administrador (tablero) frente a Staff (escáner)
- [ ] [Fase D] Enfocar Escáner de ingreso solo en Entrada, Salida, Reingreso y Actividad con sub-vista Flujo por hora
- [ ] [Fase D] Mover Escáner de puntos, canjes y premios de recorrido hacia Stands y expositores y vista /stand
- [ ] [Fase D] Unificar Acreditación y Quién entra añadiendo diseño de Tarjeta QR marca blanca y soporte Web NFC para manillas
- [ ] [Fase D] Habilitar edición del perfil QR sin login vía enlace mágico /mi-ticket y overlay Tarjeta QR animada al escanear
- [ ] [Fase D] Simplificar Lista de asistentes integrando Cortesías y lista de espera como sub-vista discreta
- [ ] [Fase D] Registrar trazabilidad por operador y por stand en escaneos, reingresos, entregas y puntos

## Fase E · Zona 6 Scrumban vivo, Almuerzos, Custodia de equipos y GestBot Docs
- [ ] [Fase E] Fusionar Equipo y roles con Vacantes en Equipo y vacantes mostrando métricas por operador
- [ ] [Fase E] Evolucionar Tareas y solicitudes a Scrumban vivo con comandos /modulo clickeables y menciones @persona y @rol
- [ ] [Fase E] Añadir hilo de comentarios dentro de cada tarea y botón Reportar novedad conectado a Chats y anuncios
- [ ] [Fase E] Delegar control de lotes ingresados y entregas nominales de almuerzos y suministros al Staff logístico
- [ ] [Fase E] Añadir custodia de computadores, celulares y equipos con enrolamiento Gestek, latido IP y GPS opt-in y bloqueo remoto
- [ ] [Fase E] Guardar automáticamente en Documentos (almacenamiento cPanel) cada PDF entregado a GestBot
- [ ] [Fase E] Fusionar Chats y Anuncios en Mensajes y consolidar General, Automatizaciones e Integraciones en Configuración

## Fase F · Migraciones MySQL cPanel, verificación integral y cierre
- [ ] [Fase F] Escribir migraciones SQL MySQL cPanel para visitas QR, trazabilidad, perfil QR, NFC, suministros, custodia y Scrumban
- [ ] [Fase F] Sincronizar el 100 por ciento de nuevos endpoints en backend real y dev-demo-server local
- [ ] [Fase F] Ejecutar suite completa de pruebas frontend, backend y build PWA verificando contrastes claro y oscuro
