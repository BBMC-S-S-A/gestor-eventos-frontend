import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { API } from '../../lib/apiUrl.js';
import { eventosApi } from '../../api/eventos.js';
import { confirmDialog } from '../ui/Confirm.jsx';
import {
  validarMensaje, limitador, agrupador, contextoParaPagina, vigiaAltura, ACCIONES_DE_UI, ALTO_MIN, ALTO_MAX, SANDBOX,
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
 *   - Las acciones que abren algo (registrar, inscribir, abrir, externo) sólo
 *     valen con un gesto real del visitante, y como mucho 5 cada 10 s. `ir`
 *     (mover el scroll del host) también tiene tope.
 *   - `datos` se agrupa y espacia (ver `agrupador`): una petición en vuelo y
 *     una cada 5 s como mucho; lo demás se contesta con la última copia.
 *   - Si el iframe navega por su cuenta (un `load` que no pidió el host), se
 *     vuelve a cargar `src`: lo que se ve en el marco es siempre la página
 *     del evento. Tras 3 intentos se deja de mostrar.
 *   - Los enlaces a otras webs los abre el HOST (`externo`): pestaña nueva con
 *     `noopener,noreferrer`, tras un gesto y una confirmación ligera. El
 *     sandbox no lleva `allow-popups`: la página no puede abrir ventanas.
 *   - Si el alto crece desbocado (`100vh` dentro del iframe), se tolera un
 *     tramo y una reactivación; al segundo tramo el alto queda topado
 *     (`vigiaAltura`): un clic ya no la hace crecer otro tramo.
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
const ES_WEBKIT = typeof navigator !== 'undefined'
  && /AppleWebKit/.test(navigator.userAgent) && !/Chrome|Chromium|Edg|OPR/.test(navigator.userAgent);

/* En WebKit, cuánto vale el foco como gesto: desde que la ventana pierde el
   foco porque el visitante hizo clic dentro del iframe. Antes valía mientras
   el foco SIGUIERA en el iframe, y tras un solo clic la página podía lanzar
   acciones por script cuando quisiera. */
const VENTANA_FOCO_MS = 1500;
const MAX_RECARGAS = 3;

export default function PaginaHtmlPropia({
  src: srcDado, slug, paginaId, contexto = null,
  onAccion, onRegistrar, onAbrir, onDatos, onFinal,
  vista = null, vistaPrevia = null,
  avisoRegistrado = null, altoMinimo = 600,
  /* Landing a pantalla completa: el marco mide lo que la ventana y la página
     hace su propio scroll (barra fija, animaciones al bajar). La altura que
     manda la página se ignora. */
  altoVentana = false,
}) {
  const ref = useRef(null);
  const [alto, setAlto] = useState(altoMinimo);
  const [bloqueada, setBloqueada] = useState(false);
  const permitir = useMemo(() => limitador(5, 10000), []);
  const permitirIr = useMemo(() => limitador(5, 10000), []);
  const focoEn = useRef(-Infinity);

  const src = srcDado || (vista
    ? `${API}/eventos/publicos/pagina-html/vista`
    : vistaPrevia?.token
      ? `${API}/eventos/publicos/pagina-html/borrador/${encodeURIComponent(vistaPrevia.token)}`
      : `${API}/eventos/publicos/slug/${encodeURIComponent(slug || '')}/pagina-html/${encodeURIComponent(paginaId || '')}`);
  const clave = vista ? vista.html : src;
  /* Un vigía del alto por cada página que se carga. */
  const vigia = useMemo(() => vigiaAltura(), [clave]); // eslint-disable-line

  const enviar = useCallback((msg) => {
    try { ref.current?.contentWindow?.postMessage(msg, '*'); } catch { /* iframe ya no está */ }
  }, []);

  const contextoActual = useCallback(() => {
    /* Sólo los campos del contrato, sin `vista_previa` (el host sabe si es
       vista previa, la página no) y con el `#` filtrado como en el servidor. */
    return contextoParaPagina(contexto, typeof window !== 'undefined' ? window.innerHeight : 800);
  }, [contexto]);

  /* Datos frescos para la página: agrupados y espaciados (ver `agrupador`). */
  const onDatosRef = useRef(onDatos);
  onDatosRef.current = onDatos;
  const onFinalRef = useRef(onFinal);
  onFinalRef.current = onFinal;
  const solicitarDatos = useMemo(() => agrupador(
    async () => {
      if (vista) return vista.datos || {};
      if (vistaPrevia?.token) return (await eventosApi.borradorDatos(vistaPrevia.token)).evento || null;
      return (await eventosApi.paginaDatosPublica(slug)).evento || null;
    },
    (evento, fresca) => {
      if (fresca) onDatosRef.current?.(evento);
      enviar({ gestek: 'datos', evento });
    },
    { intervaloMs: 5000 },
  ), [vista, vistaPrevia?.token, slug, enviar]);

  /* WebKit: el clic dentro del iframe le quita el foco a la ventana. Ese
     momento abre una ventana corta en la que una acción cuenta como gesto. */
  useEffect(() => {
    if (!ES_WEBKIT) return undefined;
    const alPerderFoco = () => setTimeout(() => {
      if (document.activeElement === ref.current) focoEn.current = Date.now();
    }, 0);
    window.addEventListener('blur', alPerderFoco);
    return () => window.removeEventListener('blur', alPerderFoco);
  }, []);

  /* ¿Hay un gesto real del visitante detrás de esta acción? La activación del
     iframe se propaga al padre en Chromium y Firefox. En WebKit, si no llega,
     vale el foco recién entrado al iframe (como mucho 1,5 s, y una vez). */
  const hayGesto = useCallback(() => {
    if (typeof navigator !== 'undefined' && navigator.userActivation?.isActive === true) return true;
    if (!ES_WEBKIT || typeof document === 'undefined') return false;
    if (document.activeElement !== ref.current) return false;
    if (Date.now() - focoEn.current > VENTANA_FOCO_MS) return false;
    focoEn.current = -Infinity;
    return true;
  }, []);

  /* Un enlace a otra web: lo abre el host, en pestaña nueva y sin `opener` ni
     `Referer`, después de que el visitante lo confirme. El clic en «Continuar»
     es un gesto en la página de GESTEK, así que el navegador no lo bloquea. */
  const abrirExterno = useCallback(async (url) => {
    let sitio = url;
    try { sitio = new URL(url).host; } catch { /* ya validada */ }
    const ok = await confirmDialog({
      title: 'Vas a salir de la página del evento',
      message: `Se abrirá ${sitio} en una pestaña nueva. Ese sitio no es de GESTEK.`,
      confirmLabel: 'Continuar',
      cancelLabel: 'Quedarme',
    });
    if (ok) window.open(url, '_blank', 'noopener,noreferrer');
  }, []);

  const despachar = useCallback((accion, payload) => {
    if (accion === 'externo') return abrirExterno(payload.url);
    if (onAccion) return onAccion(accion, payload);
    if (accion === 'registrar') onRegistrar?.(payload.boleta || null, payload);
    else if (accion === 'abrir') onAbrir?.(payload.destino);
    return undefined;
  }, [onAccion, onRegistrar, onAbrir, abrirExterno]);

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
      if (accion === 'altura') {
        const a = vigia(Math.min(Math.max(payload.alto, ALTO_MIN), ALTO_MAX));
        if (a != null) setAlto(a);
        return;
      }
      if (accion === 'datos') { solicitarDatos(); return; }
      /* No es una acción del visitante: no pide gesto ni cuenta para el freno. */
      if (accion === 'final') { onFinalRef.current?.(payload.al_final); return; }
      if (accion === 'ir') {
        if (!permitirIr()) return;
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
  }, [vista, vigia, enviar, contextoActual, solicitarDatos, hayGesto, permitir, permitirIr, despachar]);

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
    solicitarDatos(true);
  }, [avisoRegistrado]); // eslint-disable-line

  /* Cargas del iframe. La primera de cada `src` es la del host; otra más
     significa que la página navegó por su cuenta (`location = …`, un enlace
     con `target`, un `meta refresh`): se vuelve a cargar `src`. En el editor
     (`vista`) no se vigila: ahí la página se pinta por mensaje y es el HTML
     sin guardar del propio organizador. */
  const cargas = useRef({ clave: null, esperada: false, recargas: 0 });
  useEffect(() => { setBloqueada(false); }, [clave]);
  const alCargar = useCallback(() => {
    const c = cargas.current;
    const iframe = ref.current;
    if (c.clave !== clave) { cargas.current = { clave, esperada: false, recargas: 0 }; return; }
    if (c.esperada) { c.esperada = false; return; }
    if (vista || !iframe) return;
    if (c.recargas >= MAX_RECARGAS) { setBloqueada(true); return; }
    c.recargas += 1;
    c.esperada = true;
    iframe.src = src;
  }, [clave, vista, src]);

  if (bloqueada) {
    return (
      <div role="status" className="w-full px-4 py-10 text-center text-sm text-text-3">
        Esta página intentó salir de su marco y se detuvo.
      </div>
    );
  }

  return (
    <iframe
      ref={ref}
      key={clave}
      src={src}
      title="Página del evento"
      sandbox={SANDBOX}
      onLoad={alCargar}
      className="w-full block border-0 bg-white"
      style={altoVentana ? { height: '100dvh' } : { height: `${alto}px` }}
    />
  );
}
