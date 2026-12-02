import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { eventosApi } from '../../api/eventos.js';
import { useToast } from '../../context/ToastContext.jsx';
import PaginaHtmlPropia from '../../components/public/PaginaHtmlPropia.jsx';
import { resolverBoleta, rutaDeDestino, horaDeCaducidad } from '../../lib/puentePagina.js';
import GLoader from '../../components/ui/GLoader.jsx';
import { avisarVistaCargada } from '../../lib/publicacionPendiente.js';

/* Vista previa de un BORRADOR de la página hecha por IA: `/vista-previa/:token`.
 *
 * Es la URL que recibe el agente al guardar (`url_vista_previa`) y la que se
 * abre desde el editor. El token lo firma el servidor: dura 30 minutos y está
 * atado al hash del borrador — si el borrador cambia, el enlace deja de valer
 * (410) y hay que pedir otro.
 *
 * El HTML del usuario NUNCA se abre como pestaña en el dominio de la API: va
 * aquí, dentro del iframe aislado de siempre, y la insignia de «sin publicar»
 * va FUERA del iframe, donde el autor de la página no la puede tapar.
 *
 * En vista previa nada es de verdad: registrar, inscribir o abrir enseñan un
 * aviso con lo que pasaría en la página publicada, sin abrir formularios. */
export default function VistaPreviaPaginaPage() {
  const { token } = useParams();
  const toast = useToast();
  const [info, setInfo] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let vivo = true;
    setInfo(null); setError('');
    eventosApi.borradorDatos(token)
      .then(d => {
        if (!vivo) return;
        setInfo(d);
        /* El servidor aceptó el token: el editor que abrió esta pestaña ya
           puede habilitar «Publicar» la petición del agente (ver
           `lib/publicacionPendiente.js`). Si el token no vale, no se avisa. */
        avisarVistaCargada(token);
      })
      .catch(e => {
        if (!vivo) return;
        const s = e.response?.status;
        setError(s === 410
          ? 'El borrador cambió; pide una vista previa nueva.'
          : 'Este enlace de vista previa caducó o no es válido.');
      });
    return () => { vivo = false; };
  }, [token]);

  /* Nadie debe encontrar esto en un buscador. El servidor ya manda
     `X-Robots-Tag` en el HTML; esto cubre la página que lo envuelve. */
  useEffect(() => {
    const m = document.createElement('meta');
    m.name = 'robots'; m.content = 'noindex';
    document.head.appendChild(m);
    return () => m.remove();
  }, []);

  const onAccion = useCallback((accion, payload) => {
    const slug = info?.slug || '';
    if (accion === 'registrar') {
      const r = resolverBoleta(info?.evento?.boletas, payload.boleta);
      const texto = !r ? `boleta «${payload.boleta}» no disponible (se bajaría a elegir)`
        : r.bajarA ? 'elegir boleta (se bajaría a la lista de boletas)'
          : r.listaEspera ? `lista de espera → ${r.listaEspera.nombre}`
            : r.boleta.nombre;
      toast.info(`Vista previa: registrar → ${texto}`);
    } else if (accion === 'inscribir') {
      toast.info(`Vista previa: inscribir → /explorar/${slug}/agenda#sesion-${payload.sesion}`);
    } else if (accion === 'abrir') {
      toast.info(`Vista previa: abrir → ${rutaDeDestino(slug, payload.destino, '')}`);
    }
  }, [info, toast]);

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg px-5">
        <div className="max-w-md rounded-3xl border border-border bg-surface p-6 text-center space-y-2">
          <h1 className="text-lg font-semibold text-text-1">Vista previa no disponible</h1>
          <p className="text-sm text-text-2">{error}</p>
        </div>
      </div>
    );
  }
  if (!info) return <div className="min-h-screen flex items-center justify-center bg-bg"><GLoader /></div>;

  const hora = horaDeCaducidad(info.expira_en);
  return (
    <div className="min-h-screen bg-bg">
      {/* Fuera del iframe: la página no la puede tapar ni imitar quitándola. */}
      <div role="status" data-insignia-vista-previa
        className="fixed top-3 left-1/2 -translate-x-1/2 z-50 rounded-full border border-warning/50 bg-bg/95 backdrop-blur px-4 py-1.5 text-xs font-semibold text-warning-light shadow-lg whitespace-nowrap max-w-[calc(100vw-32px)] overflow-hidden text-ellipsis">
        Vista previa — sin publicar{hora ? ` · caduca a las ${hora}` : ''}
      </div>
      <p className="sr-only">
        {info.titulo} · {info.pagina?.nombre}
      </p>
      <PaginaHtmlPropia vistaPrevia={{ token }} slug={info.slug} onAccion={onAccion}
        contexto={{ vista_previa: true }} altoMinimo={800} />
    </div>
  );
}
