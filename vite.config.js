import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

/* La página hecha por IA la sirve la API y se pinta en un iframe: la CSP de
   `index.html` tiene que dejar enmarcar ESA API (y hablar con ella). La de
   producción va escrita en `index.html`; aquí se añade el origen de
   `VITE_API_URL` del build (otro dominio, un staging) a `frame-src` y
   `connect-src` y, en desarrollo, `http://localhost:3000`. */
function cspDeLaApi(mode, command) {
  const env = loadEnv(mode, process.cwd(), 'VITE_');
  const origenes = [];
  try { if (env.VITE_API_URL) origenes.push(new URL(env.VITE_API_URL).origin); } catch { /* URL mal escrita: no se añade */ }
  if (command === 'serve') origenes.push('http://localhost:3000');
  const anadir = (html, directiva) => {
    const actual = (html.match(new RegExp(`${directiva}[^;]*`)) || [''])[0].split(/\s+/);
    const nuevos = [...new Set(origenes)].filter(o => !actual.includes(o));
    return nuevos.length ? html.replace(`${directiva} 'self'`, `${directiva} 'self' ${nuevos.join(' ')}`) : html;
  };
  return {
    name: 'gestek-csp-api',
    transformIndexHtml: (html) => anadir(anadir(html, 'frame-src'), 'connect-src'),
  };
}

export default defineConfig(({ mode, command }) => ({
  plugins: [
    react(),
    cspDeLaApi(mode, command),
    VitePWA({
      /* injectManifest: usamos nuestro propio archivo de service worker
         (src/sw.js) para poder manejar eventos "push" y "notificationclick"
         manualmente — generateSW (lo que usábamos antes) no soporta push
         nativo sin este cambio. El plugin igual se encarga de inyectar el
         precache de los archivos del build dentro de nuestro sw.js. */
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      /* `prompt` y no `autoUpdate`, y el porqué es medido:
       *
       * Con `autoUpdate` el plugin recarga la página cuando el service worker
       * NUEVO se activa. Pero un service worker sólo se activa cuando no queda
       * ningún cliente del viejo — y `src/sw.js` no llama a `skipWaiting()`.
       * Con la pestaña abierta, eso no pasa nunca. La recarga automática era
       * una promesa que no se cumplía: se desplegaba un arreglo, la persona
       * recargaba con F5 —que tampoco basta, el service worker sirve lo suyo—,
       * seguía viendo el fallo, y lo reportaba. Cuatro veces en un solo día.
       *
       * La salida NO es meter `skipWaiting()`: esta aplicación se usa en la
       * puerta con una cola de escaneos sin conexión, y cambiarle el paquete
       * por debajo a alguien a mitad de una fila es peor que la versión vieja.
       *
       * Con `prompt` se avisa y decide quien está usando la aplicación. El
       * aviso lo pinta `onNeedRefresh` en `src/main.jsx`. */
      registerType: 'prompt',
      manifest: false,
      includeAssets: ['icon-192.svg', 'icon-512.svg', 'icon-maskable.svg'],
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,svg,png,ico}'],
      },
    }),
  ],
  server: {
    port: 5173,
    /* Sin proxy. Las llamadas al backend usan axios contra VITE_API_URL
       (o http://localhost:3000 por defecto). El proxy viejo interceptaba
       rutas del SPA como /eventos/:id y rompía el refresh del navegador. */
  },
  build: {
    reportCompressedSize: false,
    /* Separa los vendors pesados en chunks propios para mejor cache
       (cambian poco) y para que el chunk principal no los arrastre. */
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          /* Los pesados de PDF NO se agrupan: los coloca Rollup.
             Caían en el `vendor` de abajo junto a axios —que lo usa todo—, así
             que el paquete entero se descargaba al abrir CUALQUIER página,
             también la pública y también el formulario metido en la web de un
             cliente. Y `jspdf` sólo hace falta después de comprar y sólo si
             alguien pulsa «descargar».
             Se devuelve `undefined` en vez de darles un nombre propio: con un
             nombre propio, Rollup les metía dentro su ayudante de precarga y el
             trozo volvía a cargarse desde el principio — separado en el papel y
             descargado igual. Sin nombre, cada uno cae en el trozo perezoso de
             quien lo pide. */
          if (id.includes('jspdf') || id.includes('pdfjs-dist') || id.includes('html2canvas') || id.includes('three'))
            return undefined;
          if (id.includes('@supabase'))                 return 'vendor-supabase';
          if (id.includes('@dnd-kit'))                  return 'vendor-dnd';
          if (id.includes('qrcode') || id.includes('html5-qrcode')) return 'vendor-qr';
          if (id.includes('react-router'))              return 'vendor-router';
          if (id.includes('react') || id.includes('scheduler')) return 'vendor-react';
          return 'vendor';
        },
      },
    },
    chunkSizeWarningLimit: 700,
  },
}));
