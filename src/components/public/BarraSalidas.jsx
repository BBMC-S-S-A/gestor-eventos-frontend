/* La barra de salidas de la página pública, pintada desde el TEMA.
 *
 * Antes eran ~100 líneas dentro de EventoPublicoPage con los textos, los
 * grupos y su orden escritos a mano. Ahora la página sólo le pasa lo que sabe
 * (la sesión, las páginas, el logo) y TODO lo demás —qué botones, con qué
 * texto, con qué icono, en qué orden, fija o no, con qué fondo, de qué forma—
 * sale de `tema.navbar` (src/lib/temaPagina.js). Con el tema vacío el resultado
 * es el de siempre.
 *
 * Los destinos son rutas de la propia página o enlaces ya pasados por
 * `enlaceSeguro`; ningún texto del tema llega aquí como HTML. */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { arrastrarOrigen } from '../../lib/origenExplorador.js';
import Icono from '../ui/Iconos.jsx';
import { seccionesDe } from './EventChrome.jsx';
import { claseEnlaceSeccion, estiloEnlaceSeccion } from '../../lib/enlaceSeccion.js';
import { enlaceSeguro, enlaceExterno } from '../../lib/enlaceSeguro.js';
import { TEMA_DEFECTO, FORMA_BOTON, FORMA_LOGO, DISTRIBUCION, estiloBarra, estiloBoton } from '../../lib/temaPagina.js';
import { useEnEventoShell } from './EventoPublicoShell.jsx';
import { esEventoDemo } from '../../lib/esEventoDemo.js';

const GRUPOS_INTERNOS = new Set(['enlaces', 'secciones', 'compartir']);
const ORDEN_BASE = TEMA_DEFECTO.navbar.orden;

/* Un icono del tema: `por_defecto` = el que traía el botón, `ninguno` = nada. */
function IconoTema({ nombre, porDefecto, className = 'w-4 h-4' }) {
  const n = nombre === 'por_defecto' ? porDefecto : nombre;
  if (!n || n === 'ninguno') return null;
  if (n === 'flecha') {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M15 19l-7-7 7-7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (n === 'compartir') {
    return (
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M4 12v8a2 2 0 002 2h12a2 2 0 002-2v-8M16 6l-4-4-4 4M12 2v13" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  return <Icono nombre={n} className={className} />;
}

function BotonCompartir({ cfg, forma, estilo }) {
  const [copiado, setCopiado] = useState(false);
  const copiar = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete('vista_tema');
    url.searchParams.set('standalone', '1');
    navigator.clipboard?.writeText(url.toString());
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };
  return (
    <button onClick={copiar} aria-label={cfg.texto} style={estilo}
      className={`inline-flex items-center gap-2 px-3 sm:px-4 py-2 ${forma} border border-border text-sm text-text-2 hover:text-text-1 hover:bg-surface-2 transition-colors flex-shrink-0`}>
      <IconoTema nombre={cfg.icono} porDefecto="compartir" />
      {/* Sólo icono en móvil; el texto vuelve desde sm (salvo que no haya icono). */}
      <span className={copiado || cfg.icono === 'ninguno' ? '' : 'hidden sm:inline'}>{copiado ? '¡Copiado!' : cfg.texto}</span>
    </button>
  );
}

function EnlaceTema({ l, forma, estilo }) {
  const href = enlaceSeguro(l.url);
  if (!href) return null;
  const externo = enlaceExterno(href);
  const clase = `inline-flex items-center gap-2 px-4 py-2 ${forma} border border-border text-sm text-text-2 hover:text-text-1 hover:bg-surface-2 transition-colors flex-shrink-0 whitespace-nowrap`;
  const contenido = <><IconoTema nombre={l.icono} />{l.texto}</>;
  if (!externo && href.startsWith('/')) return <Link to={href} className={clase} style={estilo}>{contenido}</Link>;
  return (
    <a href={href} className={clase} style={estilo}
      target={externo && l.nueva_pestana ? '_blank' : undefined} rel="noreferrer noopener">
      {contenido}
    </a>
  );
}

export default function BarraEvento({
  tema, evento, slug, conSesion, standalone, desdeExplorador = false, pages, pageIdx, onPagina, logoUrl,
}) {
  const enShell = useEnEventoShell();
  const nav = tema.navbar;
  if (enShell || !nav.visible) return null;

  const forma = FORMA_BOTON[nav.forma_botones] || FORMA_BOTON.pildora;
  const { clase: claseFondo, estilo: estiloFondo } = estiloBarra(nav);
  const estiloBtn = estiloBoton(nav);
  const logo = tema.logo;
  const logoSrc = logo.imagen_url || logoUrl;
  const mostrarLogo = logo.visible_en_barra && logoSrc;

  /* Los grupos que el tema nombra, en su orden, y al final los que faltan. */
  const orden = [...nav.orden, ...ORDEN_BASE.filter(g => !nav.orden.includes(g))];

  const navLegado = { secciones: Object.fromEntries(Object.keys(TEMA_DEFECTO.navbar.secciones).filter(k => nav.secciones[k]?.modo).map(k => [k, nav.secciones[k].modo])) };
  const secciones = nav.secciones.visible
    ? seccionesDe(evento, navLegado)
    : [];

  const exploraHref = enlaceSeguro(nav.explorar.url || '') || (conSesion ? '/app/explorar' : '/explorar');

  const grupos = {
    /* «Explorar eventos» sólo si se llegó desde el explorador de GESTEK: con un
       enlace directo no hay a dónde volver (invariante, no lo decide el tema). */
    explorar: () => ((standalone || !desdeExplorador || !nav.explorar.visible)
      ? (nav.distribucion === 'entre' ? <span key="explorar" /> : null)
      : (
        <Link key="explorar" to={exploraHref} style={estiloBtn}
          className={`inline-flex items-center gap-2 px-4 py-2 ${forma} border border-border text-sm text-text-2 hover:text-text-1 hover:bg-surface-2 transition-colors flex-shrink-0`}>
          <IconoTema nombre={nav.explorar.icono} porDefecto="flecha" />
          {nav.explorar.texto}
        </Link>
      )),

    paginas: () => {
      const tabs = nav.paginas.visible && pages.length > 1;
      if (!tabs && !mostrarLogo) return null;
      const marca = (activo) => {
        const e = nav.paginas.estilo;
        if (e === 'texto') return activo ? 'text-text-1 font-bold' : 'text-text-2 hover:text-text-1';
        if (e === 'subrayado') return `border-b-2 rounded-none ${activo ? 'text-text-1 font-semibold' : 'border-transparent text-text-2 hover:text-text-1'}`;
        return activo ? 'btn-marca' : 'text-text-2 hover:text-text-1 hover:bg-surface-2';
      };
      return (
        <div key="paginas" className="flex items-center gap-1 min-w-0">
          {mostrarLogo && (
            <div className="flex-shrink-0 pr-1.5">
              <img src={logoSrc} alt="" width={logo.tamano_barra} height={logo.tamano_barra}
                className={FORMA_LOGO[logo.forma_barra] || FORMA_LOGO.circulo}
                style={{ width: logo.tamano_barra, height: logo.tamano_barra }} />
            </div>
          )}
          {tabs && (
            <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
              {pages.map((p, i) => {
                const activo = pageIdx === i + 1;
                const e = nav.paginas.estilo;
                return (
                  <button key={p.id} onClick={() => onPagina(i + 1)}
                    style={e === 'subrayado' && activo ? { borderColor: nav.colores.activo || 'var(--brand-primary, #C9A227)' } : estiloBoton(nav, activo && e === 'pildoras')}
                    className={`flex-shrink-0 h-8 px-3.5 ${e === 'pildoras' ? forma : ''} text-sm font-medium whitespace-nowrap transition-all ${marca(activo)}`}
                    aria-current={activo ? 'page' : undefined}>
                    {p.nombre}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      );
    },

    panel: () => (conSesion && !standalone && nav.panel.visible ? (
      <Link key="panel" to="/inicio" title="Volver a tu panel de GESTEK"
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 ${forma} border border-accent/30 bg-accent/10 text-xs text-accent hover:bg-accent/20 transition-colors flex-shrink-0`}>
        <IconoTema nombre={nav.panel.icono} porDefecto="panel" className="w-3.5 h-3.5" />
        {nav.panel.texto}
      </Link>
    ) : null),

    enlaces: () => nav.enlaces.map((l, i) => <EnlaceTema key={`e${i}`} l={l} forma={forma} estilo={estiloBtn} />),

    secciones: () => {
      const mods = Array.isArray(evento?.page_json?.modulos) ? evento.page_json.modulos : [];
      const items = secciones.map(x => {
        const esta = x.id === 'inicio';
        const cfg = nav.secciones[x.id] || {};
        const base = TEMA_DEFECTO.navbar.secciones[x.id]?.texto;
        const texto = cfg.texto && cfg.texto !== base ? cfg.texto : x.label;
        return (
          <Link key={x.id} to={`/explorar/${slug}${x.ruta ? `/${x.ruta}` : ''}`} {...arrastrarOrigen(desdeExplorador)}
            aria-current={esta ? 'page' : undefined}
            className={claseEnlaceSeccion(esta).replace('rounded-full', forma)}
            style={{ ...estiloEnlaceSeccion(esta), ...estiloBoton(nav, esta) }}>
            <IconoTema nombre={cfg.icono || 'por_defecto'} porDefecto={x.icono} />{texto}
          </Link>
        );
      });
      if (mods.includes('gastronomia') || evento?.page_json?.escalaGastro || esEventoDemo(slug)) {
        items.push(
          <Link key="gastronomia" to={`/explorar/${slug}/gastronomia`} {...arrastrarOrigen(desdeExplorador)}
            className={claseEnlaceSeccion(false).replace('rounded-full', forma)} style={{ ...estiloEnlaceSeccion(false), ...estiloBtn }}>
            Plazoleta POS
          </Link>,
        );
      }
      return items;
    },

    compartir: () => (nav.compartir.visible ? <BotonCompartir key="compartir" cfg={nav.compartir} forma={forma} estilo={estiloBtn} /> : null),
  };

  /* Los grupos «internos» consecutivos van juntos en una fila que se desliza
     en móvil (siete botones envueltos se comían un tercio de la pantalla). */
  const piezas = [];
  let corrida = [];
  const cerrar = () => {
    if (!corrida.length) return;
    const contenido = corrida.flat().filter(Boolean);
    if (contenido.length) {
      piezas.push(
        <div key={`fila${piezas.length}`} className="flex items-center gap-2 flex-nowrap overflow-x-auto no-scrollbar
                        -mx-5 px-5 sm:mx-0 sm:px-0 sm:flex-wrap sm:overflow-visible">
          {contenido}
        </div>,
      );
    }
    corrida = [];
  };
  for (const g of orden) {
    if (GRUPOS_INTERNOS.has(g)) corrida.push(grupos[g]());
    else { cerrar(); const el = grupos[g](); if (el) piezas.push(el); }
  }
  cerrar();

  return (
    <div data-tema-barra
      className={`${nav.fija ? 'sticky top-0 z-30' : 'relative z-30'} mb-6 rounded-2xl border border-border bg-surface/85 backdrop-blur-md px-4 py-3 ${claseFondo}
                  flex items-center ${DISTRIBUCION[nav.distribucion] || DISTRIBUCION.entre} gap-2 sm:gap-3 flex-nowrap sm:flex-wrap`}
      style={estiloFondo}>
      <Link to={`/explorar/${slug}`} className="text-sm sm:text-base font-bold font-display text-text-1 tracking-tight truncate flex-shrink-0 mr-1">
        {evento?.titulo}
      </Link>
      {piezas}
    </div>
  );
}
