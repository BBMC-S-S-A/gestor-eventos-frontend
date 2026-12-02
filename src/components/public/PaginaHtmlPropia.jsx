import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { API } from '../../lib/apiUrl.js';
import { eventosApi } from '../../api/eventos.js';
import {
  validarMensaje, limitador, ACCIONES_DE_UI, ALTO_MIN, ALTO_MAX,
} from '../../lib/puentePagina.js';

/* La página del evento hecha por una IA (o a mano), en HTML. Host del puente v2.
 *
 * NUNCA se pinta en la página de GESTEK: la sirve la API, aislada (CSP
 * `sandbox`, ver `lib/paginaHtml.js` en el backend), y aquí va dentro de un
 * iframe con el mismo `sandbox`, SIN `allow-same-origin` (origen opaco: ni
 * cookies, ni almacenamiento, ni CORS hacia la API) y SIN ningún
 * `allow-top-navigation*` (la página no puede llevarse al visitante).
 *
 * LA PÁGINA PIDE Y EL HOST DECIDE. Lo que llega por postMessage es NO
 * CONFIABLE, siempre:
 *   - Sólo se escucha lo que viene de NUESTRO iframe
 *     (`e.source === iframe.contentWindow`). No se mira `e.origin`: con un
 *     origen opaco llega como 'null' y no distingue nada.
 *   - Aun así, el iframe puede navegarse a sí mismo a otra web, y esa web
 *     hablaría desde la misma ventana. Por eso cada mensaje pasa por
 *     `validarMensaje` (lista cerrada de acciones y destinos, tipos, longitudes
 *     y rangos), y los ids se resuelven contra los datos PÚBLICOS del evento.
 *   - Las acciones que abren algo (registrar, inscribir, abrir) sólo valen con
 *     un gesto real del visitante, y como mucho 5 cada 10 s.
 *
 * Al iframe sólo se le manda `contexto`, `datos` (el objeto público del
 * servidor tal cual) y `registrado` (un id de boleta). Nunca un token, un
 * correo ni el código de una boleta: lo que sale con '*' se considera público.
 *
 * Los datos iniciales los inyecta el servidor en `GESTEK.evento`; el host
 * sólo los refresca cuando la página los pide o tras una reserva (`onDatos`
 * avisa al padre de los nuevos, que son los que usa para resolver boletas).
 *
 * Modos:
 *   - página publicada: `slug` + `paginaId` (o `src`).
 *   - vista previa firmada: `vistaPrevia = { token }`.
 *   - editor (`vista = { html, datos }`): HTML sin guardar, que se manda a la
 *     vista de la API por postMessage (`pintar`). */
const SANDBOX = 'allow-scripts allow-forms allow-popups allow-popups-to-escape-sandbox';

const ES_WEBKIT = typeof navigator !== 'undefined'
  && /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium|Edg|OPR/.test(navigator.userAgent);

export default function PaginaHtmlPropia({
  src: srcDado, slug, paginaId, contexto = null,
  onAccion, onRegistrar, onAbrir, onDatos,
  vista = null, modoVista = false, vistaPrevia = null,
  avisoRegistrado = null, altoMinimo = 600,
}) {
  const ref = useRef(null);
  const [alto, setAlto] = useState(altoMinimo);
  const permitir = useMemo(() => limitador(5, 10000), []);
  const enVista = Boolean(vista) || modoVista;

  const src = srcDado || (vista
    ? `${API}/eventos/publicos/pagina-html/vista`
    : vistaPrevia?.token
      ? `${API}/eventos/publicos/pagina-html/borrador/${encodeURIComponent(vistaPrevia.token)}`
      : `${API}/eventos/publicos/slug/${encodeURIComponent(slug || '')}/pagina-html/${encodeURIComponent(paginaId || '')}`);

  const enviar = useCallback((msg) => {
    try { ref.current?.contentWindow?.postMessage(msg, '*'); } catch { /* iframe ya no está */ }
  }, []);

  const contextoActual = useCallback(() => ({
    vista_previa: Boolean(vistaPrevia) || enVista,
    tema: 'oscuro', idioma: 'es', invitado: false, hash: '',
    ...(contexto || {}),
    alto_vista: typeof window !== 'undefined' ? window.innerHeight : 800,
  }), [contexto, vistaPrevia, enVista]);

  /* Pide los datos públicos frescos y se los pasa al iframe. */
  const refrescarDatos = useCallback(async () => {
    try {
      let evento;
      if (vista) evento = vista.datos || {};
      else if (vistaPrevia?.token) evento = (await eventosApi.borradorDatos(vistaPrevia.token)).evento;
      else evento = (await eventosApi.paginaDatosPublica(slug)).evento;
      if (!evento) return;
      onDatos?.(evento);
      enviar({ gestek: 'datos', evento });
    } catch { /* sin datos nuevos se queda con los inyectados */ }
  }, [vista, vistaPrevia, slug, enviar, onDatos]);

  /* ¿Hay un gesto real del visitante detrás de esta acción? La activación del
     iframe se propaga al padre en Chromium y Firefox. En WebKit, si no llega,
     vale que el foco esté en el iframe (se lo da el clic dentro). */
  const hayGesto = useCallback(() => {
    if (typeof navigator !== 'undefined' && navigator.userActivation?.isActive === true) return true;
    return ES_WEBKIT && typeof document !== 'undefined' && document.activeElement === ref.current;
  }, []);

  const despachar = useCallback((accion, payload) => {
    if (onAccion) return onAccion(accion, payload);
    if (accion === 'registrar') onRegistrar?.(payload.boleta || null, payload);
    else if (accion === 'abrir') onAbrir?.(payload.destino);
    return undefined;
  }, [onAccion, onRegistrar, onAbrir]);

  useEffect(() => {
    const oir = (e) => {
      const iframe = ref.current;
      if (!iframe || e.source !== iframe.contentWindow) return;
      const m = validarMensaje(e.data);
      if (!m) return;
      const { accion, payload } = m;

      if (accion === 'lista') {
        if (vista) enviar({ gestek: 'pintar', html: vista.html, datos: vista.datos || {} });
        enviar({ gestek: 'contexto', contexto: contextoActual() });
        return;
      }
      if (accion === 'altura') { setAlto(Math.min(Math.max(payload.alto, ALTO_MIN), ALTO_MAX)); return; }
      if (accion === 'datos') {
        /* Responde con lo que ya tiene y pide lo fresco. */
        refrescarDatos();
        return;
      }
      if (accion === 'ir') {
        const top = iframe.getBoundingClientRect().top + window.scrollY + payload.y;
        window.scrollTo({ top, behavior: 'smooth' });
        return;
      }
      if (ACCIONES_DE_UI.includes(accion)) {
        if (!hayGesto()) return;
        if (!permitir()) return;
        despachar(accion, payload);
      }
    };
    window.addEventListener('message', oir);
    return () => window.removeEventListener('message', oir);
  }, [vista, enviar, contextoActual, refrescarDatos, hayGesto, permitir, despachar]);

  /* El alto de la ventana va en el contexto (`--gestek-vh`): se reenvía al
     cambiar de tamaño, para que la página no tenga que usar `100vh`, que
     dentro de un iframe mide el iframe y no la pantalla. */
  useEffect(() => {
    const alCambiar = () => enviar({ gestek: 'contexto', contexto: contextoActual() });
    window.addEventListener('resize', alCambiar);
    return () => window.removeEventListener('resize', alCambiar);
  }, [enviar, contextoActual]);

  /* Después de una reserva: se avisa a la página (sólo el id) y se refrescan
     sus datos una vez, por si la boleta se agotó. Sin refresco periódico. */
  useEffect(() => {
    if (!avisoRegistrado) return;
    enviar({ gestek: 'registrado', boleta: avisoRegistrado.boleta ?? null });
    refrescarDatos();
  }, [avisoRegistrado]); // eslint-disable-line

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
