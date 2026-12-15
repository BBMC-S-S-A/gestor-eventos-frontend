# Zona 6 · Scrumban vivo, Custodia de equipos, Mensajes y Configuración

Parte del [[00-plan-maestro-gestek]]. Une la creación, administración y ejecución del día del evento en un flujo continuo.

## Equipo y tareas (4 pestañas)
1. **Equipo y vacantes:** roles/permisos, reclutamiento de vacantes y métricas por operador ([[05-zona-gestion-ingreso-roles-y-nfc]]).
2. **Tareas y solicitudes (Scrumban vivo):**
   - Comandos `/modulo` (`/boleteria`, `/mapa`, `/stands`, `/landing`, `/puertas`) convertidos en etiquetas clickeables directas a la sección.
   - Menciones `@persona` y `@rol` con notificación directa.
   - Hilo de conversación integrado dentro de cada tarjeta + botón **Reportar novedad en vivo** conectado a *Chats y anuncios*.
3. **Operación y custodia (delegable a Staff logístico):**
   - **Almuerzos y suministros:** registro de lotes que ingresan al evento y entregas nominales por QR o lista con saldo en vivo.
   - **Custodia y rastreo asistido de electrónicos:** computadores, celulares, tablets, radios y datáfonos con serial, custodio y puesto; enrolamiento explícito del equipo que usa Gestek con latido opt-in (actividad, usuario, IP, GPS autorizado) y botón **Reportar extraviado y bloquear sesión**.
4. **Documentos:** almacenamiento propio en cPanel ([[07-arquitectura-cpanel-mysql]], sin Supabase) + **auto-archivo de cada PDF entregado a GestBot**.

## Mensajes (2 pestañas) y Configuración (1 vista)
- **Mensajes:** *Chats y anuncios* (comunicación interna en vivo) + *Correos y campañas*.
- **Configuración:** vista única con 3 bloques (*General*, *Automatizaciones* e *Integraciones*).
