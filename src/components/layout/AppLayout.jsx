import { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import TopBar from './TopBar.jsx';
import Acompanante from '../agente/Acompanante.jsx';
import MobileBottomNav from '../ui/MobileBottomNav.jsx';
import { GLOBAL_NAV_ITEMS, GLOBAL_MOBILE_BAR } from '../../app/navigation.config.js';
import { useAuth } from '../../context/AuthContext.jsx';

export default function AppLayout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useAuth(); /* mantiene el contexto activo */

  const bPrimary = '#C9A227';
  const bAccent  = '#E0B12B';

  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  return (
    <div className="flex h-screen bg-bg overflow-hidden">
      {/* Sidebar desktop — data-testid para que las pruebas automatizadas
          (Playwright) puedan diferenciarla de la versión del drawer mobile,
          que sigue en el DOM aunque esté oculta con opacity/transform. */}
      <div className="hidden lg:flex" data-testid="sidebar-desktop">
        <Sidebar />
      </div>

      {/* Drawer mobile */}
      <div
        inert={open ? undefined : ''}
        className={`lg:hidden fixed inset-0 z-50 transition-opacity ${open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'}`}
        data-testid="sidebar-mobile-overlay"
      >
        <div className="absolute inset-0 bg-bg/70 backdrop-blur-md" onClick={() => setOpen(false)} />
        <div className={`absolute top-0 left-0 h-full w-[280px] max-w-[85vw] transform transition-transform duration-300 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
          <Sidebar mobile onClose={() => setOpen(false)} />
        </div>
      </div>

      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <TopBar onMenu={() => setOpen(o => !o)} />
        <main className="relative flex-1 overflow-y-auto overflow-x-hidden">
          <div
            className="pointer-events-none fixed inset-0 z-0 overflow-hidden"
            style={{
              transform: 'translateZ(0)',
              backgroundImage: `radial-gradient(60rem 40rem at 85% -10%, ${bPrimary}1c, transparent 60%),`
                + `radial-gradient(50rem 38rem at -10% 35%, ${bPrimary}14, transparent 60%),`
                + `radial-gradient(46rem 34rem at 70% 110%, ${bAccent}16, transparent 60%)`,
            }}
          >
            <div className="absolute inset-0 bg-grid-pattern opacity-[0.35]" />
            <div className="absolute inset-x-0 top-0 h-px"
                 style={{ background: `linear-gradient(90deg, transparent, ${bPrimary}55, transparent)` }} />
          </div>
          <div className="relative z-10 p-4 sm:p-6 cristal-has-bottom-nav">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Barra inferior Cristal A en móvil (≤ 900px): 4 accesos globales + Más */}
      <MobileBottomNav
        items={GLOBAL_MOBILE_BAR.map((id) => GLOBAL_NAV_ITEMS.find((i) => i.id === id)).filter(Boolean)}
        activeId={GLOBAL_NAV_ITEMS.find((i) => pathname === i.to || pathname.startsWith(`${i.to}/`))?.id || null}
        onMore={() => setOpen((o) => !o)}
      />

      {/* El acompañante vive aquí, no en la landing: dentro de la plataforma
          es donde puede ayudar. Va a la derecha porque el sidebar ocupa la
          izquierda. Un solo bot — el hotspot estático del sidebar se quitó
          para no tener dos. */}
      <Acompanante lado="izquierda" />
    </div>
  );
}
