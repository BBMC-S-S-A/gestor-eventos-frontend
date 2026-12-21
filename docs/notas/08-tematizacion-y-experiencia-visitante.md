# Tematización por Evento y Experiencia del Visitante

Nota de arquitectura y estado actual en la rama `update` de `gestor-eventos-frontend` (sin subir todavía a `main` ni a producción).

## 1. Shell público persistente
- Componente: `src/components/public/EventoPublicoShell.jsx`.
- Las rutas públicas hijas (`/explorar/:slug`, `/agenda`, `/rueda`, `/torneo`, `/mapa`, `/gastronomia`) se montan dentro de `<Outlet />` para que la barra superior nunca se recargue ni cambie de diseño entre secciones.
- En móvil (`< lg`) la navegación usa un menú hamburguesa con drawer superpuesto (`fixed inset-x-0 top-14 bottom-0`), bloqueo de scroll de fondo y cierre con tecla `Escape`.

## 2. Desbloqueo sincronizado por QR en puerta
- Módulo: `src/lib/estadoIngresoRecinto.js`.
- Cuando el visitante abre `/mi-ticket`, se guarda su código de boleta en el navegador (`guardarBoleta`).
- `useSincronizarIngresoServidor(slug)` consulta `eventosApi.ticketByCode(cod)` cada 8 segundos (pausado si la pestaña está oculta). En cuanto el staff valida el QR desde otro dispositivo, se desbloquean automáticamente el Recorrido 3D con Avatar y los pedidos en la Plazoleta POS.
- Tanto `MapaDualRecinto.jsx` como `PlazoletaPublicaPage.jsx` permiten además validar manualmente un código ya escaneado en puerta.

## 3. Tematización dinámica por evento (manual y MCP)
- Utilidad central: `src/lib/temaModulosEvento.js` (`feria_oro`, `congreso_azul`, `festival_neon`, `expo_natura`).
- Configurador visual: `src/components/evento/SelectorTematicaModulo.jsx`, montado en `MapaSection.jsx`, `TorneoTab.jsx` y `NetworkingTab.jsx`.
- Rutas en `page_json`:
  - `page_json.mapa.tema`
  - `page_json.torneoTema`
  - `page_json.ruedaTema`
- Campos compatibles con MCP: `preset`, `acento`, `fondo`, `superficie`, `piso`, `pasillos`, `paredes`, `encabezado`, `subtitulo`, `avatarDefecto`, `permitirInscripcion` y `permitirCitas`.

## 4. Blindaje marca blanca y enlaces profundos al mapa
- Guard central: `src/lib/esEventoDemo.js` (`SLUG_EVENTO_DEMO = 'sofa-demo-2026'`).
- Ningún evento real hereda textos, avatares, boletas, sesiones ni puertas ficticias de SOFA o Corferias.
- Todas las vistas públicas (`AgendaPublicaPage`, `TorneoPublicoPage`, `RuedaPublicaPage` y `PlazoletaPublicaPage`) enlazan al mapa usando `/explorar/:slug/mapa?destino=...`, que selecciona el lugar y desplaza automáticamente al plano interactivo.
- `PlazoletaPublicaPage.jsx` persiste el comprobante QR activo en `localStorage` para no perderlo si el visitante recarga la página antes de reclamar su pedido.

## 5. Pendientes antes de promover a `main`
- Backend: extender `lib/temaPagina.js` y herramientas MCP con `mapa.tema`, `torneoTema` y `ruedaTema`, y regenerar `temaEsquema.js`.
- Backend: habilitar endpoints MySQL reales para inscripciones públicas de Torneos, solicitudes de citas B2B y registro de Paradas y conexiones QR.
