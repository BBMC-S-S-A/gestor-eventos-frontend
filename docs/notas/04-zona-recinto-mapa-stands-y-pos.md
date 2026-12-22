# Zona 4 · Recinto, Mapa, Stands QR y Gastronomía POS

Parte del [[00-plan-maestro-gestek]]. Consolida 7 piezas sueltas en 3 pestañas maestras sin callejones sin salida:

## Estructura final
1. **Recinto, mapa y aforo** *(4 sub-vistas en un solo lugar)*:
   - `Mapa y zonas`: plano 2D, modelo 3D `.glb` y creación/edición de zonas en vivo en la misma pantalla.
   - `Concurrencia en vivo`: **número exacto visible también para los visitantes en el mapa público** + **animación de fuego atractiva** en la zona, stand o plazoleta más concurrida del momento.
   - `Puertas y accesos`: configuración de puertas, boletas admitidas, delegación de staff por puerta y alertas de rechazos (arquitectura del recinto, separada del escaneo en [[05-zona-gestion-ingreso-roles-y-nfc]]).
   - `Puestos numerados`: sillas, mesas y palcos vendibles (ex *Plano de venta* de [[02-zona-entradas-y-dinero]]), sin rayas ni `btn-ghost`.
2. **Stands y expositores:**
   - **QR descargable por stand:** al escanearlo el visitante ve ficha animada (qué expone, torneos/actividades de [[03-zona-actividades-y-tarjeta-qr]]) y marca visita automática + personas en vivo en el stand.
   - **Escáner de Stand (`/stand`):** aquí vive el otorgamiento de **puntos, canjes y premios/kits** por recorridos de feria.
3. **Gastronomía y POS (2 escalas):**
   - *Modo simple:* cafetería o punto único rápido (menú, caja mostrador y QR en 1 paso).
   - *Modo plazoleta completa:* múltiples locales, puestos, cocina (`/cocina`), pasarela propia y arqueo. Ocultable del sitio público si no aplica.
