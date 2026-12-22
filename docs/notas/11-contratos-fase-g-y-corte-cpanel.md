# 11 · Contratos Fase G para Backend y Corte Definitivo cPanel

Fecha: 2026-12-22
Rama: `update` (sin merge a `main`)

## 1. Estado del corte propio en Frontend (Fase H)

- `src/lib/sesion.js`: `AUTH_PROPIA = true` (100 % autenticación propia de Gestek).
- `src/lib/subirArchivo.js`: `ARCHIVOS_PROPIOS = import.meta.env.VITE_ARCHIVOS_PROPIOS !== 'false'` (los 6 subidores suben directo a `PUT /archivos/<carpeta>` en cPanel por defecto, sin depender de recordar la variable al compilar).

## 2. Endpoints públicos Fase G ya invocados por Frontend

| Módulo | Método y ruta | Payload | Comportamiento actual en Frontend |
| --- | --- | --- | --- |
| Paradas QR (Mapa 3D) | `POST /eventos/publicos/slug/:slug/stands/:standId/visita` | `{ origen: 'mapa_3d_parada', puntos }` | Ya existía en backend. Optimista + respaldo local en `MapaDualRecinto.jsx`. |
| Conexiones QR (Mapa 3D) | `POST /eventos/publicos/slug/:slug/conectar` | `{ qr }` | Ya existía en backend. Optimista + respaldo local en `MapaDualRecinto.jsx`. |
| Inscripción pública torneo | `POST /eventos/publicos/slug/:slug/torneos/:torneoId/inscribir` | `{ nombre, capitan, boleta }` | Pendiente en backend. Mientras responde error o no hay red, guarda con insignia `Guardado local`. |
| Solicitud de cita B2B pública | `POST /eventos/publicos/slug/:slug/rueda/citas` | `{ mesa_id, horario, nombre, empresa, boleta, nota }` | Pendiente en backend. Mientras responde error o no hay red, guarda con insignia `Guardada local`. |

## 3. Esquema MCP pendiente en Backend

Añadir estas 3 propiedades opcionales en `gestor-eventos-backend/lib/temaPagina.js` para poder regenerar `src/lib/temaEsquema.js`:

- `mapa.tema`
- `torneoTema`
- `ruedaTema`

## 4. Checklist operativo cPanel + MySQL (Fase H)

1. Exportar volcado JSON de `auth.users` y `auth.identities` desde Supabase.
2. Ejecutar simulación y luego `--aplicar` con `scripts/migrar-usuarios-a-mysql.js` (conservando UUIDs, hashes `bcrypt` e identidades Google OAuth).
3. Migrar datos restantes con `scripts/migrar-datos.js` y **borrar de inmediato** el volcado temporal.
4. Configurar en cPanel: `AUTH_PROPIA=true`, `ARCHIVOS_PROPIOS=true`, `DATOS_PROPIOS=true`, `QR_JWT_SECRET`, `JWT_SECRET`, `ARCHIVOS_RAIZ` escribible y `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` / `GOOGLE_AUTH_REDIRECT` apuntando fuera de `supabase.co`.
5. Confirmar todo en `[OK]` con `node scripts/verificar-sin-supabase.js` antes de promover `update` hacia `main`.
