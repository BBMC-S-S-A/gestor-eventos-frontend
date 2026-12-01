import { useEffect, useRef, useState } from 'react';
import { API } from '../../lib/apiUrl.js';

/* La página propia en HTML de un evento, hecha con una IA o a mano.
 *
 * NUNCA se pinta en la página de GESTEK: la sirve la API, aislada
 * (`sandbox`, ver `lib/paginaHtml.js` en el backend), y aquí va dentro de un
 * iframe con el mismo `sandbox`. Así un `<script>` del HTML no puede tocar la
 * sesión de quien la mira.
 *
 * La página pide cosas por mensajes —registrarse en una boleta, abrir la
 * agenda, decir su altura— y es AQUÍ donde se decide qué hacer. Sólo se
 * escuchan los mensajes de su propio iframe.
 *
 * `src`: la página guardada. `vista`: { html, datos } sin guardar (editor),
 * que se manda a la vista previa de la API por postMessage. */
const SANDBOX = 'allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation';

export default function PaginaHtmlPropia({ slug, paginaId, vista, onRegistrar, onAbrir, altoMinimo = 600 }) {
  const ref = useRef(null);
  const [alto, setAlto] = useState(altoMinimo);
  const src = vista
    ? `${API}/eventos/publicos/pagina-html/vista`
    : `${API}/eventos/publicos/slug/${encodeURIComponent(slug)}/pagina-html/${encodeURIComponent(paginaId)}`;

  useEffect(() => {
    const oir = (e) => {
      if (!ref.current || e.source !== ref.current.contentWindow) return;
      const d = e.data || {};
      if (d.gestek !== true) return;
      if (d.accion === 'altura' && Number(d.alto) > 0) setAlto(Math.min(Math.max(Number(d.alto), 200), 40000));
      else if (d.accion === 'registrar') onRegistrar?.(d.boleta || null);
      else if (d.accion === 'abrir') onAbrir?.(String(d.destino || ''));
      else if (d.accion === 'lista' && vista) {
        ref.current.contentWindow.postMessage({ gestek: 'pintar', html: vista.html, datos: vista.datos || {} }, '*');
      }
    };
    window.addEventListener('message', oir);
    return () => window.removeEventListener('message', oir);
  }, [vista, onRegistrar, onAbrir]);

  return (
    <iframe
      ref={ref}
      key={vista ? vista.html : src}
      src={src}
      title="Página del evento"
      sandbox={SANDBOX}
      className="w-full block border-0 bg-white"
      style={{ height: `${alto}px` }}
    />
  );
}
