# Arquitectura Técnica · Gestek v2 (cPanel + MySQL)

Parte del [[00-plan-maestro-gestek]]. Compatible con el diagrama `.devup/arquitectura.json` importable en DevUP `/infraestructura`.

```mermaid
flowchart LR
  FE["Panel Organizador Cristal A\nReact + Vite PWA"] --> API["API Express\ncPanel Node.js"]
  PUB["Sitio Público Marca Blanca\n/explorar + /mi-ticket sin login"] --> API
  STAFF["Vistas Operativas por Rol\n/puerta /stand /cocina /jurado /logistica"] --> API
  FE --> BOT["GestBot IA + MCP\nPDF -> Auto-relleno + Documentos"]
  BOT --> API
  API --> DB[("MySQL cPanel\nMigraciones SQL")]
  API --> FS[("Disco Propio cPanel\nPortadas, 3D .glb, Documentos")]
  API --> PAY["Wompi · Mercado Pago · Bre-B"]
  API --> MAIL["SMTP Marca Blanca y Soporte"]
```

## Restricciones de infraestructura
- Entorno real de producción: **cPanel + MySQL** (cero Render, cero Docker, cero Supabase).
- Desarrollo local en 1 clic con paridad completa vía `scripts/dev-demo-server.js` en backend (`:3000`) y Vite (`:5173`).
- Integración continua con **DevUP** vía `PLAN.md`, `.devup/arquitectura.json` y `docs/notas/`.
