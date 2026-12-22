# Zona 5 · Gestión de ingreso, Roles y NFC

Parte del [[00-plan-maestro-gestek]]. Renombrada desde *Asistentes* a **Gestión de ingreso**.

## Separación real por rol
- **Administrador (`Organizador`):** abre en **Tablero en vivo de ingresos** (concurrencia, ingresos por hora, métricas por puerta y por operador de staff + botón opcional *Abrir escáner*).
- **Staff de puerta (`/puerta`):** escáner puro enfocado solo en **Entrada, Salida / Reingreso e Ingreso a actividad** + sub-vista **Flujo por hora** + cola sin conexión.
- **Puntos, canjes y premios** se mudan a Stands ([[04-zona-recinto-mapa-stands-y-pos]]); **almuerzos y entregas** al Staff logístico ([[06-zona-scrumban-custodia-y-mensajes]]).

## Acreditación, NFC y Tarjeta QR sin login
- Unifica *Acreditación* + *Quién entra* (autorización de cuadrillas y acompañantes).
- Diseñador marca blanca de **escarapelas, carné digital, manillas QR y soporte Web NFC (toque con celular)** y de la plantilla visual de la **Tarjeta QR de perfil**.
- El asistente edita su perfil QR desde el formulario de compra ([[02-zona-entradas-y-dinero]]) o mediante el enlace mágico `/mi-ticket/:codigo`, **sin crear cuenta ni iniciar sesión en Gestek**.

## Lista de asistentes y trazabilidad
- Buscador unificado de registrados (soporte, reenvío de boleta, reembolso, exportar Excel) + sub-vista discreta de *Cortesías y lista de espera*.
- **Ingresos por hora** disponible tanto en *Escáner* como en [[01-zona-resumen-y-tu-pagina]].
- Registro de `operador_id` y `stand_id` en cada acción para alimentar [[03-zona-actividades-y-tarjeta-qr]] y [[06-zona-scrumban-custodia-y-mensajes]].
