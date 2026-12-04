/* La marca de agua de GESTEK: «Eventos gestionados con GESTEK».
 *
 * Va al pie de TODAS las páginas públicas de un evento y NO se puede quitar:
 * ni el organizador, ni su tema, ni su IA por MCP, ni la marca blanca del
 * evento. Lo único que el tema decide es su DISEÑO (`tema.marca_agua`: sello,
 * barra o mínimo; dónde va; si se lee sobre fondo claro u oscuro). El texto, el
 * enlace y el que esté ahí son de GESTEK.
 *
 * Por eso no recibe una prop `visible` ni `ocultar`: no existe el caso. El
 * contraste tampoco se deja a la deriva: con `tono: auto` usa el color de texto
 * de la página, y con `claro`/`oscuro` colores fijos y legibles; nunca se pone
 * por debajo de 0.85 de opacidad. */

import { ALINEA_FLEX } from '../../lib/temaPagina.js';
import { useTemaEvento } from './useTemaEvento.js';

const TONOS = {
  claro: { color: '#F5F1EA', borde: 'rgba(245,241,234,0.35)', fondo: 'rgba(0,0,0,0.35)' },
  oscuro: { color: '#15171C', borde: 'rgba(21,23,28,0.35)', fondo: 'rgba(255,255,255,0.55)' },
};

/* El nudo de GESTEK: dos lazos entrelazados. */
function Nudo({ className = 'w-4 h-4' }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <rect x="2.5" y="6" width="12" height="12" rx="4" />
      <rect x="9.5" y="6" width="12" height="12" rx="4" />
    </svg>
  );
}

export default function MarcaAgua({ tema, textoPropio = '' }) {
  const m = tema?.marca_agua || { estilo: 'sello', alineacion: 'centro', tono: 'auto' };
  const tono = TONOS[m.tono];
  const color = tono ? { color: tono.color } : undefined;
  const alinea = ALINEA_FLEX[m.alineacion] || 'justify-center';

  const enlace = (
    <>
      {/* En una pantalla del recinto (kiosco) el enlace no sale, pero la marca
          sí: queda el nombre sin vínculo. */}
      <a href="/" data-fuera className="font-semibold underline underline-offset-2 hover:opacity-100" style={color}>GESTEK</a>
      <span className="kiosco-solo font-semibold">GESTEK</span>
    </>
  );

  const contenido = m.estilo === 'minimo' ? (
    <p className="text-[11px] text-text-2" style={color}>Eventos gestionados con {enlace}</p>
  ) : (
    <p className="inline-flex items-center gap-2 text-xs sm:text-[13px] text-text-1" style={color}>
      <Nudo className="w-4 h-4 shrink-0 text-primary" />
      <span>Eventos gestionados con {enlace}</span>
    </p>
  );

  return (
    <footer data-marca-agua={m.estilo} aria-label="Plataforma"
      className={`mt-10 ${m.estilo === 'barra' ? '-mx-5 sm:-mx-8 border-t border-border' : ''}`}
      style={m.estilo === 'barra' && tono ? { borderColor: tono.borde, background: tono.fondo } : undefined}>
      {textoPropio ? <p className="text-xs text-text-3 mb-3 text-center">{textoPropio}</p> : null}
      <div className={`flex ${alinea} ${m.estilo === 'barra' ? 'px-5 sm:px-8 py-4 bg-surface/50' : ''}`}
        style={m.estilo === 'barra' && tono ? { background: 'transparent' } : undefined}>
        {m.estilo === 'sello' ? (
          <div className="rounded-full border border-border-2 bg-surface/70 px-4 py-2 backdrop-blur-sm"
            style={tono ? { borderColor: tono.borde, background: tono.fondo } : undefined}>
            {contenido}
          </div>
        ) : contenido}
      </div>
    </footer>
  );
}

/* La misma marca de agua para las páginas que NO pinta EventoPublicoPage: el
   Espacio, el mapa, el torneo, la rueda, la boleta… La coloca `PublicLayout` al
   pie de todas ellas, así que ninguna página nueva puede olvidarla. El tema sale
   del slug de la dirección; en la boleta (sin slug) va el diseño por defecto. */
export function MarcaAguaEvento({ pathname }) {
  const slug = /^\/(?:app\/)?explorar\/([^/]+)/.exec(pathname)?.[1] || '';
  const { tema } = useTemaEvento(slug ? decodeURIComponent(slug) : '');
  return <div className="px-5 sm:px-8 pb-8 max-w-4xl mx-auto w-full"><MarcaAgua tema={tema} /></div>;
}
