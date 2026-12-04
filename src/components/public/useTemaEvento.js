import { useEffect, useState } from 'react';
import { eventoPublico } from '../../lib/eventoPublicoCache.js';
import { temaDe } from '../../lib/temaPagina.js';

/* El tema (siempre completo) de un evento por su slug, para las páginas que no
   cargan el evento entero: Espacio, mapa, torneo, marca de agua. Mientras llega
   —o si falla— devuelve el tema por defecto: el diseño nunca puede impedir que
   se vea el contenido. */
export function useTemaEvento(slug) {
  const [evento, setEvento] = useState(null);
  useEffect(() => {
    if (!slug) return undefined;
    let vivo = true;
    /* Sin evento queda el tema por defecto: el diseño no puede esconder el contenido. */
    eventoPublico(slug).then(e => { if (vivo) setEvento(e); }).catch(() => {});
    return () => { vivo = false; };
  }, [slug]);
  return { tema: temaDe(evento), evento };
}
