/* src/components/layout/AppLayout.jsx — Contenedor principal Cristal A con barra lateral flotante. */

import { useState, useEffect } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar.jsx';
import TopBar from './TopBar.jsx';
import Acompanante from '../agente/Acompanante.jsx';
import MobileBottomNav from '../ui/MobileBottomNav.jsx';
import { GLOBAL_NAV_ITEMS, GLOBAL_MOBILE_BAR } from '../../app/navigation.config.js';
import { useAuth } from '../../context/AuthContext.jsx';

const PIN_KEY = 'gestek-rail-pinned';

export default function AppLayout() {
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(() => {
    try { return localStorage.getItem(PIN_KEY) === '1'; } catch { return false; }
  });
  const { pathname } = useLocation();
  useAuth();

  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  const togglePin = () => {
    setPinned((v) => {
      const next = !v;
      try { localStorage.setItem(PIN_KEY, next ? '1' : '0'); } catch { /* noop */ }
      return next;
    });
  };

  return (
    <div className="min-h-screen bg-bg text-text-1">
      {/* Barra lateral flotante de vidrio en escritorio (≥ 901px, 70px ↔ 236px) */}
      <div
        className="hidden lg:block fixed left-[10px] top-[11px] bottom-[11px] z-40"
        data-testid="sidebar-desktop"
      >
        <Sidebar pinned={pinned} onTogglePin={togglePin} />
      </div>

      {/* Drawer móvil en vidrio */}
      <div
        inert={open ? undefined : ''}
        className={`lg:hidden fixed inset-0 z-50 transition-opacity ${
          open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
        data-testid="sidebar-mobile-overlay"
      >
        <div className="absolute inset-0 bg-[#141421]/45 backdrop-blur-sm" onClick={() => setOpen(false)} />
        <div
          className={`absolute top-0 left-0 h-full w-[272px] max-w-[85vw] transform transition-transform duration-300 ${
            open ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <Sidebar mobile onClose={() => setOpen(false)} />
        </div>
      </div>

      {/* Área principal con margen reactivo al riel flotante */}
      <div
        className={`min-h-screen flex flex-col transition-[margin-left] duration-300 ease-out ${
          pinned ? 'lg:ml-[258px]' : 'lg:ml-[92px]'
        }`}
      >
        <TopBar onMenu={() => setOpen(o => !o)} />
        <main className="relative flex-1 px-4 sm:px-7 lg:px-9 pb-10 cristal-has-bottom-nav">
          <div key={pathname} className="cristal-route-enter max-w-[1340px] mx-auto">
            <Outlet />
          </div>
        </main>
      </div>

      {/* Barra flotante inferior en móvil (≤ 900px) */}
      <MobileBottomNav
        items={GLOBAL_MOBILE_BAR.map((id) => GLOBAL_NAV_ITEMS.find((i) => i.id === id)).filter(Boolean)}
        activeId={GLOBAL_NAV_ITEMS.find((i) => pathname === i.to || pathname.startsWith(`${i.to}/`))?.id || null}
        onMore={() => setOpen((o) => !o)}
      />

      {/* GestBot en su escritorio con lámpara interactiva en la esquina inferior derecha (sin pisar el riel izquierdo) */}
      <Acompanante lado="derecha" />
    </div>
  );
}
