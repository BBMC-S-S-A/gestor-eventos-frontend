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
import { useSincronizarIngresoServidor } from '../../lib/estadoIngresoRecinto.js';
import { esEventoDemo } from '../../lib/esEventoDemo.js';
import { colorAcentoEvento, textoContraste } from '../../lib/temaModulosEvento.js';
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
  const ingreso = useSincronizarIngresoServidor(slug);
  const [evento, setEvento] = useState(null);
  const [copiado, setCopiado] = useState(false);
  const [menuAbierto, setMenuAbierto] = useState(false);

  /* Cerrar menú móvil con tecla Escape y bloquear scroll de fondo mientras está abierto */
  useEffect(() => {
    if (!menuAbierto) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setMenuAbierto(false); };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [menuAbierto]);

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
  const esSofa = esEventoDemo(slug);
  const acento = colorAcentoEvento(evento);
  const textoAcento = textoContraste(acento);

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
        icono: 'gastronomia',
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
          <header className="sticky top-0 z-40 border-b border-border bg-bg/95 backdrop-blur-md">
            <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-14 lg:h-16 flex items-center justify-between gap-3">
              {/* Identidad del evento */}
              <div className="flex items-center gap-2.5 min-w-0 flex-1 lg:flex-initial">
                <Link
                  to={`/explorar/${slug}`}
                  onClick={() => setMenuAbierto(false)}
                  className="flex items-center gap-2.5 min-w-0 group"
                >
                  {logoSrc && (
                    <img
                      src={logoSrc}
                      alt=""
                      className="w-8 h-8 rounded-full object-cover border border-border flex-shrink-0"
                    />
                  )}
                  <span className="text-[15px] sm:text-[16px] font-bold font-display text-text-1 tracking-tight truncate group-hover:text-[#FFDB65] transition-colors">
                    {evento?.titulo || 'Evento'}
                  </span>
                </Link>
                {ingreso.validado && (
                  <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-300 flex-shrink-0">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                    En el recinto
                  </span>
                )}
              </div>

              {/* Pestañas persistentes en escritorio (lg+) */}
              {tabs.length > 0 && (
                <nav
                  aria-label="Secciones del evento"
                  className="hidden lg:flex items-center gap-1"
                >
                  {tabs.map((tab) => (
                    <NavLink
                      key={tab.id}
                      to={tab.to}
                      end={tab.end}
                      style={({ isActive }) => (isActive ? { backgroundColor: acento, borderColor: acento, color: textoAcento } : undefined)}
                      className={({ isActive }) => `inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-[13.5px] whitespace-nowrap flex-shrink-0 transition-all border ${
                        isActive
                          ? 'font-bold shadow-sm'
                          : 'border-transparent text-text-2 hover:text-text-1 hover:bg-surface-2 font-medium'
                      }`}
                    >
                      {tab.icono && <IconoTab nombre={tab.icono} className="w-3.5 h-3.5" />}
                      {tab.label}
                    </NavLink>
                  ))}
                </nav>
              )}

              {/* Acciones derechas escritorio + botón hamburguesa en móvil */}
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={copiarEnlace}
                  className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-border text-[13px] font-medium text-text-2 hover:text-text-1 hover:bg-surface-2 transition-colors"
                >
                  {copiado ? 'Copiado' : 'Compartir'}
                </button>
                {token && !isStandalone && (
                  <Link
                    to="/inicio"
                    style={{ borderColor: `${acento}66`, backgroundColor: `${acento}1F`, color: acento }}
                    className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-[12.5px] font-bold hover:opacity-90 transition-opacity"
                  >
                    Mi panel
                  </Link>
                )}

                {/* Botón hamburguesa limpio en celular y tablet (< lg) */}
                <button
                  type="button"
                  onClick={() => setMenuAbierto((v) => !v)}
                  aria-label={menuAbierto ? 'Cerrar menú del evento' : 'Abrir menú del evento'}
                  aria-expanded={menuAbierto}
                  className="lg:hidden inline-flex items-center justify-center h-10 w-10 rounded-xl border border-border-2 bg-surface text-text-1 hover:border-[#FFDB65] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFDB65] transition-colors"
                >
                  {menuAbierto ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                  ) : (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M4 7h16M4 12h16M4 17h16" />
                    </svg>
                  )}
                </button>
              </div>
            </div>
          </header>
        )}

        {/* Drawer superpuesto real en celular (no empuja la página hacia abajo; toca fuera para cerrar) */}
        {!ocultarBarra && menuAbierto && (
          <div
            className="lg:hidden fixed inset-x-0 top-14 bottom-0 z-50 bg-black/65 backdrop-blur-sm flex flex-col"
            onClick={() => setMenuAbierto(false)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="border-b border-border bg-bg/98 backdrop-blur-xl px-4 py-4 space-y-3 shadow-2xl max-h-[85vh] overflow-y-auto"
            >
              {ingreso.validado && (
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-3 py-1 text-[12px] font-bold text-emerald-300">
                  <span className="h-2 w-2 rounded-full bg-emerald-400" aria-hidden="true" />
                  En el recinto · Experiencia activa
                </div>
              )}

              <nav aria-label="Menú móvil del evento" className="grid grid-cols-1 gap-1.5">
                {tabs.map((tab) => (
                  <NavLink
                    key={tab.id}
                    to={tab.to}
                    end={tab.end}
                    onClick={() => setMenuAbierto(false)}
                    style={({ isActive }) => (isActive ? { backgroundColor: acento, borderColor: acento, color: textoAcento } : undefined)}
                    className={({ isActive }) => `flex items-center gap-3 px-4 py-3 rounded-2xl text-[15px] transition-all border ${
                      isActive
                        ? 'font-bold shadow-sm'
                        : 'border-border-2 bg-surface/70 text-text-1 hover:border-border font-medium'
                    }`}
                  >
                    <IconoTab nombre={tab.icono} className="w-4 h-4 shrink-0" />
                    <span>{tab.label}</span>
                  </NavLink>
                ))}
              </nav>

              <div className="flex items-center gap-2 pt-2.5 border-t border-border">
                <button
                  type="button"
                  onClick={() => { copiarEnlace(); setMenuAbierto(false); }}
                  className="flex-1 rounded-xl border border-border-2 bg-surface py-2.5 text-[13.5px] font-semibold text-text-1"
                >
                  {copiado ? 'Enlace copiado' : 'Compartir evento'}
                </button>
                {token && !isStandalone && (
                  <Link
                    to="/inicio"
                    onClick={() => setMenuAbierto(false)}
                    className="flex-1 text-center rounded-xl border border-[#FFDB65]/45 bg-[#FFDB65]/15 py-2.5 text-[13.5px] font-bold text-[#FFDB65]"
                  >
                    Mi panel
                  </Link>
                )}
              </div>
            </div>
          </div>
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

function IconoTab({ nombre, className = 'w-4 h-4' }) {
  if (nombre === 'gastronomia') {
    return (
      <svg className={className} fill="none" stroke="currentColor" strokeWidth="1.9" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" d="M4 3v7a3 3 0 003 3v8M7 3v4M10 3v7a3 3 0 01-3 3M16 3v18M16 3c2.5 0 4 2 4 5s-1.5 5-4 5" />
      </svg>
    );
  }
  return <Icono nombre={nombre} className={className} />;
}
