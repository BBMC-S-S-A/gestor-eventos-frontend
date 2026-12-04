/* El marco de TEMA de las sub-páginas de un evento (Espacio, mapa, torneo,
 * ranking, rueda, networking…).
 *
 * La página principal del evento se envuelve a sí misma con la marca, el fondo
 * y la tipografía del tema. Las demás no lo hacían: «Mapa del evento» se veía
 * sobre el negro de GESTEK aunque la portada fuera un degradado morado con otra
 * letra. Con el «lienzo total» eso no puede ser: el diseño es del EVENTO, no de
 * una pantalla. Así que lo ponen todas desde aquí, una vez, en `PublicLayout`:
 * ninguna sub-página nueva tiene que acordarse.
 *
 * Y es el sitio de la marca de agua de GESTEK en esas páginas: queda dentro del
 * marco (con su fondo y su tipografía) y nadie puede olvidarla. La estructura es
 * SIEMPRE la misma —con o sin evento cargado— para que los hijos no se
 * desmonten cuando llega el tema. */

import { BrandingProvider } from './Branding.jsx';
import { resolveBranding } from './EventChrome.jsx';
import MarcaAgua from './MarcaAgua.jsx';
import { useTemaEvento } from './useTemaEvento.js';
import { atributosLienzo, estiloLienzo, estiloFondo } from '../../lib/temaPagina.js';

export const slugDeLaDireccion = (pathname) => {
  const s = /^\/(?:app\/)?explorar\/([^/]+)/.exec(pathname)?.[1] || '';
  try { return s ? decodeURIComponent(s) : ''; } catch { return ''; }
};

export default function MarcoTemaEvento({ pathname, children }) {
  const { tema, evento } = useTemaEvento(slugDeLaDireccion(pathname));
  const { organizador } = resolveBranding(evento);
  return (
    <BrandingProvider organizador={organizador} fondo={estiloFondo(tema.fondo)}>
      <div {...atributosLienzo(tema)} style={estiloLienzo(tema)} className="min-h-screen flex flex-col">
        <div className="flex-1">{children}</div>
        <div className="px-5 sm:px-8 pb-8 max-w-4xl mx-auto w-full"><MarcaAgua tema={tema} /></div>
      </div>
    </BrandingProvider>
  );
}
