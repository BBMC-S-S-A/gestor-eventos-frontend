/* src/components/public/EventoPublicoShell.jsx
 * Shell persistente único para todas las vistas públicas de un evento (/explorar/:slug/*).
 *
 * La barra superior se monta UNA sola vez y NO se recarga ni cambia de diseño
 * al navegar entre Inicio, Programa, Rueda de negocios, Torneo, Mapa del evento
 * y Plazoleta POS: solo cambia el contenido dentro de <Outlet />. */

import { createContext, useContext, useEffect, useState, Suspense } from 'react';
import { Link, NavLink, Outlet, useParams, useSearchParams } from 'react-router-dom';
import { eventoPublico } from '../../lib/eventoPublicoCache.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { resolveBranding, seccionesDe } from './EventChrome.jsx';
import { temaDe, TEMA_DEFECTO } from '../../lib/temaPagina.js';
import { useIngresoRecinto } from '../../lib/estadoIngresoRecinto.js';
import Icono from '../ui/Iconos.jsx';
import GLoader from '../ui/GLoader.jsx';

const EventoShellContext = createContext(false);

export function useEnEventoShell() {
  return useContext(EventoShellContext);
}

export default function EventoPublicoShell() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const { token } = useAuth();
  const ingreso = useIngresoRecinto(slug);
  const [evento, setEvento] = useState(null);
  const [copiado, setCopiado] = useState(false);

  const isStandalone = params.get('standalone') === '1';
  const esKiosco = params.get('kiosco') === '1';

  useEffect(() => {
    if (!slug) return undefined;
    let vivo = true;
    eventoPublico(slug)
      .then((ev) => { if (vivo) setEvento(ev || null); })
      /* Si falla el prefetch del marco, la página hija maneja su propio estado o 404. */
      .catch(() => {});
    return () => { vivo = false; };
  }, [slug]);

  const tema = evento ? temaDe(evento) : TEMA_DEFECTO;
  const nav = tema.navbar;
  const { logoUrl } = evento ? resolveBranding(evento) : { logoUrl: '' };
  const logoSrc = tema.logo?.imagen_url || logoUrl;
  const mods = Array.isArray(evento?.page_json?.modulos) ? evento.page_json.modulos : [];
  const esSofa = String(slug || '').includes('sofa');

  const navLegado = {
    secciones: Object.fromEntries(
      Object.keys(TEMA_DEFECTO.navbar.secciones)
        .filter((k) => nav.secciones?.[k]?.modo)
        .map((k) => [k, nav.secciones[k].modo]),
    ),
  };

  const seccionesBase = evento && nav.secciones.visible ? seccionesDe(evento, navLegado) : [];
  const mostrarGastro = Boolean(
    mods.includes('gastronomia') || evento?.page_json?.escalaGastro || esSofa,
  );

  const tabs = [
    ...seccionesBase.map((s) => ({
      id: s.id,
      label: s.label,
      icono: s.icono,
      to: s.ruta ? `/explorar/${slug}/${s.ruta}` : `/explorar/${slug}`,
      end: !s.ruta,
    })),
    ...(mostrarGastro
      ? [{
        id: 'gastronomia',
        label: 'Plazoleta POS',
        icono: null,
        to: `/explorar/${slug}/gastronomia`,
        end: false,
      }]
      : []),
  ];

  const copiarEnlace = () => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.delete('vista_tema');
      navigator.clipboard?.writeText(url.toString());
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch { /* portapapeles no disponible */ }
  };

  const ocultarBarra = esKiosco || nav.visible === false;

  return (
    <EventoShellContext.Provider value={!ocultarBarra}>
      <div className="min-h-screen flex flex-col bg-bg text-text-1">
        {!ocultarBarra && (
          <header className="sticky top-0 z-40 border-b border-border bg-bg/92 backdrop-blur-md">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-2.5 flex items-center justify-between gap-3 flex-wrap">
              {/* Identidad del evento */}
              <div className="flex items-center gap-2.5 min-w-0 flex-shrink-0">
                <Link to={`/explorar/${slug}`} className="flex items-center gap-2.5 min-w-0 group">
                  {logoSrc && (
                    <img
                      src={logoSrc}
                      alt=""
                      className="w-8 h-8 rounded-full object-cover border border-border flex-shrink-0"
                    />
                  )}
                  <span className="text-[15px] sm:text-[16px] font-bold font-display text-text-1 tracking-tight truncate max-w-[190px] sm:max-w-[260px] group-hover:text-[#FFDB65] transition-colors">
                    {evento?.titulo || 'Evento'}
                  </span>
                </Link>
                {ingreso.validado && (
                  <span className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300 flex-shrink-0">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                    En el recinto
                  </span>
                )}
              </div>

              {/* Pestañas persistentes (NO recargan la barra al cambiar de sección) */}
              {tabs.length > 0 && (
                <nav
                  aria-label="Secciones del evento"
                  className="order-3 lg:order-2 w-full lg:w-auto flex items-center gap-1 overflow-x-auto no-scrollbar pb-0.5 lg:pb-0"
                >
                  {tabs.map((tab) => (
                    <NavLink
                      key={tab.id}
                      to={tab.to}
                      end={tab.end}
                      className={({ isActive }) => `inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[13.5px] whitespace-nowrap flex-shrink-0 transition-all border ${
                        isActive
                          ? 'bg-[#FFDB65] text-[#141417] border-[#FFDB65] font-bold shadow-sm'
                          : 'border-transparent text-text-2 hover:text-text-1 hover:bg-surface-2 font-medium'
                      }`}
                    >
                      {tab.icono && <Icono nombre={tab.icono} className="w-3.5 h-3.5" />}
                      {tab.label}
                    </NavLink>
                  ))}
                </nav>
              )}

              {/* Acciones derechas: Compartir + Mi panel */}
              <div className="order-2 lg:order-3 flex items-center gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={copiarEnlace}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border text-[13px] font-medium text-text-2 hover:text-text-1 hover:bg-surface-2 transition-colors"
                >
                  {copiado ? 'Copiado' : 'Compartir'}
                </button>
                {token && !isStandalone && (
                  <Link
                    to="/inicio"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#FFDB65]/40 bg-[#FFDB65]/12 text-[12.5px] font-bold text-[#FFDB65] hover:bg-[#FFDB65]/20 transition-colors"
                  >
                    Mi panel
                  </Link>
                )}
              </div>
            </div>
          </header>
        )}

        <div className="flex-1">
          <Suspense fallback={<div className="px-5 py-20 max-w-2xl mx-auto"><GLoader message="Cargando sección…" /></div>}>
            <Outlet />
          </Suspense>
        </div>
      </div>
    </EventoShellContext.Provider>
  );
}
