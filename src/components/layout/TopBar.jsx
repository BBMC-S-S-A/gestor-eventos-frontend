/* src/components/layout/TopBar.jsx — Encabezado limpio Cristal A (CU04 / OR01 / VI03).
 *
 * Replica exactamente la cabecera de la propuesta:
 *   - Izquierda: hamburguesa móvil + miga de pan limpia (`Mi espacio / Dashboard`) + acceso rápido ⌘K
 *   - Derecha:
 *       1. Botón de cristal "Estilo" (abre el selector Cristal / Ranura / Sólido + tipografía + movimiento)
 *       2. Selector de perspectiva en cristal ("Visitante / Personal de acceso / Expositor / Organizador / Local de comida")
 *       3. Notificaciones + Cuenta */

import { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { useDesignStyle } from '../../context/DesignStyleContext.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import SelectorIdioma from '../ui/SelectorIdioma.jsx';
import GestekMark from './GestekMark.jsx';
import { notificacionesApi } from '../../api/notificaciones.js';
import { eventosApi } from '../../api/eventos.js';

const CRUMBS = {
  '/inicio'        : [{ label: 'Mi espacio' }, { label: 'Dashboard' }],
  '/eventos'       : [{ label: 'Mi espacio' }, { label: 'Mis eventos' }],
  '/eventos/nuevo' : [{ to: '/eventos', label: 'Mis eventos' }, { label: 'Crear evento' }],
  '/app/explorar'  : [{ label: 'Mi espacio' }, { label: 'Explorar' }],
  '/mis-boletas'   : [{ label: 'Mi espacio' }, { label: 'Mis boletas' }],
  '/mi-cadena'     : [{ label: 'Mi espacio' }, { label: 'Mi cadena' }],
  '/mi-espacio'    : [{ label: 'Mi espacio' }, { label: 'Mi trabajo' }],
  '/modulos'       : [{ label: 'Mi espacio' }, { label: 'Todos los módulos' }],
  '/estilos'       : [{ label: 'Diseño' },     { label: 'Estilos' }],
  '/gestbot'       : [{ label: 'Mi espacio' }, { label: 'GestBot' }],
  '/ajustes'       : [{ label: 'Mi espacio' }, { label: 'Ajustes e IA' }],
  '/notificaciones': [{ label: 'Mi espacio' }, { label: 'Notificaciones' }],
  '/recompensas'   : [{ label: 'Mi espacio' }, { label: 'Recompensas' }],
};

const PERSPECTIVAS_MENU = [
  { id: 'visitante', label: 'Visitante',           desc: 'Agenda, mapa y pases',          icon: CompassIcon, ruta: (ev) => (ev?.slug ? `/e/${ev.slug}` : '/app/explorar') },
  { id: 'puerta',    label: 'Personal de acceso',  desc: 'Lecturas y control de ingreso', icon: ScanIcon,    ruta: (ev) => (ev?.slug ? `/e/${ev.slug}/puerta` : '/eventos') },
  { id: 'stand',     label: 'Expositor',           desc: 'Stand y acreditación',          icon: BadgeIcon,   ruta: (ev) => (ev?.slug ? `/e/${ev.slug}/stand` : '/eventos') },
  { id: 'admin',     label: 'Organizador',         desc: 'Producción y equipo',           icon: GridIcon,    ruta: (ev) => (ev?.id ? `/eventos/${ev.id}` : '/eventos') },
  { id: 'cocina',    label: 'Local de comida',     desc: 'Menú, pedidos y caja POS',      icon: FoodIcon,    ruta: (ev) => (ev?.slug ? `/e/${ev.slug}/cocina` : '/eventos') },
  { id: 'jurado',    label: 'Jurado y arena',      desc: 'Llaves, actas y premios',       icon: TrophyIcon,  ruta: (ev) => (ev?.slug ? `/e/${ev.slug}/jurado` : '/eventos') },
];

function tiempoRelativo(iso) {
  const diff = (Date.now() - new Date(iso).getTime()) / 1000;
  if (diff < 60) return 'ahora';
  if (diff < 3600) return `hace ${Math.floor(diff / 60)}m`;
  if (diff < 86400) return `hace ${Math.floor(diff / 3600)}h`;
  if (diff < 604800) return `hace ${Math.floor(diff / 86400)}d`;
  return new Date(iso).toLocaleDateString('es-CO', { day: '2-digit', month: 'short' });
}

export default function TopBar({ onMenu, eventoContexto = null, perspectivaActual = null }) {
  const { pathname } = useLocation();
  const { usuario, logout } = useAuth();
  const { theme, toggle: toggleTheme } = useTheme();
  const { openStyleModal } = useDesignStyle();
  const { t } = useI18n();
  const navigate = useNavigate();

  const [roleOpen, setRoleOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [notifs, setNotifs] = useState([]);
  const [unread, setUnread] = useState(0);
  const [eventoRef, setEventoRef] = useState(eventoContexto);
  const loadedRef = useRef(false);
  const roleRef = useRef(null);

  useEffect(() => {
    if (eventoContexto) { setEventoRef(eventoContexto); return; }
    let vivo = true;
    eventosApi.list({ limit: 4 })
      .then((d) => {
        if (!vivo) return;
        const l = d?.eventos || [];
        setEventoRef(l.find((e) => ['publicado', 'en_curso'].includes(e.estado)) || l[0] || null);
      })
      // Si falla la lectura del evento activo, el selector de perspectiva usa las rutas globales de respaldo
      .catch(() => {});
    return () => { vivo = false; };
  }, [eventoContexto]);

  useEffect(() => {
    if (!roleOpen) return undefined;
    const onDoc = (e) => { if (roleRef.current && !roleRef.current.contains(e.target)) setRoleOpen(false); };
    const onEsc = (e) => { if (e.key === 'Escape') setRoleOpen(false); };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onEsc);
    };
  }, [roleOpen]);

  const cargar = useCallback(async () => {
    try {
      const d = await notificacionesApi.list(30);
      setNotifs(d.notificaciones || []);
      setUnread(d.no_leidas || 0);
    } catch { /* silencioso */ }
  }, []);

  useEffect(() => {
    if (!usuario?.id || loadedRef.current) return;
    loadedRef.current = true;
    cargar();
  }, [usuario?.id, cargar]);

  const markAllRead = async () => {
    setNotifs((n) => n.map((x) => ({ ...x, leida: true })));
    setUnread(0);
    try { await notificacionesApi.leerTodas(); } catch { cargar(); }
  };

  const onClickNotif = async (n) => {
    if (!n.leida) {
      setNotifs((prev) => prev.map((x) => (x.id === n.id ? { ...x, leida: true } : x)));
      setUnread((u) => Math.max(0, u - 1));
      try { await notificacionesApi.leer(n.id); } catch { /* noop */ }
    }
    setNotifOpen(false);
    if (n.link) navigate(n.link);
  };

  const borrarNotif = async (id) => {
    const antes = notifs;
    setNotifs((l) => l.filter((x) => x.id !== id));
    try { await notificacionesApi.borrar(id); } catch { setNotifs(antes); cargar(); }
  };

  const abrirBuscador = () => {
    window.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
  };

  const rolDetectado = perspectivaActual
    || (pathname.startsWith('/eventos/') ? 'admin'
      : pathname.includes('/puerta') ? 'puerta'
      : pathname.includes('/cocina') ? 'cocina'
      : pathname.includes('/stand') ? 'stand'
      : pathname.includes('/jurado') ? 'jurado'
      : 'visitante');

  const rolInfo = PERSPECTIVAS_MENU.find((p) => p.id === rolDetectado) || PERSPECTIVAS_MENU[3];
  const RolIcon = rolInfo.icon;

  const crumbs = eventoContexto
    ? [{ to: '/eventos', label: eventoContexto.titulo?.split('—')[0]?.trim() || 'Evento' }, { label: 'Panel' }]
    : CRUMBS[pathname]
      || (pathname.startsWith('/eventos/') ? [{ to: '/eventos', label: 'Mis eventos' }, { label: 'Evento' }] : [{ label: 'Mi espacio' }, { label: 'Gestek' }]);

  const initials = usuario?.nombre?.split(' ').slice(0, 2).map((w) => w[0]).join('').toUpperCase() || 'JM';

  return (
    <header
      className="flex-shrink-0 flex items-center gap-3 px-4 sm:px-7 lg:px-9 relative z-30 bg-transparent"
      style={{
        paddingTop: 'env(safe-area-inset-top, 0px)',
        minHeight: 'calc(4.6rem + env(safe-area-inset-top, 0px))',
      }}
    >
      {/* Mobile hamburger + logo */}
      <button
        type="button"
        onClick={onMenu}
        aria-label={t('Abrir menú')}
        className="lg:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-surface border border-border text-text-1 shrink-0"
      >
        <MenuIcon className="w-5 h-5" />
      </button>

      <Link to="/inicio" className="lg:hidden flex items-center gap-2 shrink-0">
        <GestekMark size={26} />
        <span className="gk-display font-bold text-[19px] text-text-1">Gestek</span>
      </Link>

      {/* Miga de pan limpia */}
      <nav className="hidden sm:flex items-center gap-2 text-[14px] min-w-0">
        {crumbs.map((c, i) => (
          <span key={i} className="flex items-center gap-2 min-w-0">
            {i > 0 && <span className="text-text-3" aria-hidden="true">/</span>}
            {c.to ? (
              <Link to={c.to} className="text-text-2 hover:text-text-1 transition-colors truncate font-medium">
                {t(c.label)}
              </Link>
            ) : (
              <span className={`${i === crumbs.length - 1 ? 'text-text-1 font-semibold' : 'text-text-2 font-medium'} truncate`}>
                {t(c.label)}
              </span>
            )}
          </span>
        ))}
      </nav>

      <div className="flex-1" />

      {/* Controles derechos estilo Cristal A */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Buscador rápido Ctrl+K */}
        <button
          type="button"
          onClick={abrirBuscador}
          title="Buscar módulos o eventos (Ctrl K)"
          className="hidden md:inline-flex items-center gap-2 h-10 px-3.5 rounded-full bg-surface/85 backdrop-blur-md border border-border text-[13px] font-medium text-text-2 hover:text-text-1 hover:shadow-sm transition-all"
        >
          <SearchIcon className="w-4 h-4" />
          <span>Buscar</span>
          <kbd className="px-1.5 py-0.5 rounded-md bg-surface-2 text-[11px] font-semibold text-text-2">Ctrl K</kbd>
        </button>

        {/* Botón Estilo (Cristal / Ranura / Editorial) */}
        <button
          type="button"
          onClick={openStyleModal}
          data-testid="topbar-estilo-btn"
          className="inline-flex items-center gap-2 h-10 px-3.5 rounded-full bg-surface/90 backdrop-blur-md border border-border text-[14px] font-medium text-text-1 hover:shadow-sm transition-all cristal-press"
        >
          <SlidersIcon className="w-4 h-4 text-text-2" />
          <span className="hidden sm:inline">Estilo</span>
        </button>

        {/* Selector de perspectiva en cristal (CU04) */}
        <div ref={roleRef} className="relative" data-testid="topbar-perspectiva">
          <button
            type="button"
            onClick={() => setRoleOpen((v) => !v)}
            aria-expanded={roleOpen}
            aria-haspopup="listbox"
            className="inline-flex items-center gap-2 h-10 px-3.5 rounded-full bg-surface/90 backdrop-blur-md border border-border text-[14px] font-semibold text-text-1 hover:shadow-sm transition-all cristal-press max-w-[195px]"
          >
            <RolIcon className="w-4 h-4 text-text-2 shrink-0" />
            <span className="truncate">{rolInfo.label}</span>
            <ChevronDownIcon className={`w-4 h-4 text-text-2 shrink-0 transition-transform ${roleOpen ? 'rotate-180' : ''}`} />
          </button>

          {roleOpen && (
            <div
              role="listbox"
              aria-label="Cambiar perspectiva"
              className="cristal-glass gk-drop-panel absolute right-0 mt-2 w-[312px] max-w-[92vw] rounded-[22px] p-2 z-50"
            >
              <p className="px-3 py-2 text-[11px] font-bold uppercase tracking-[0.11em] text-text-2">
                Cambiar perspectiva
              </p>
              <div className="space-y-0.5">
                {PERSPECTIVAS_MENU.map((p) => {
                  const Icon = p.icon;
                  const activo = p.id === rolInfo.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      role="option"
                      aria-selected={activo}
                      onClick={() => {
                        setRoleOpen(false);
                        navigate(p.ruta(eventoRef));
                      }}
                      className={`w-full flex items-center gap-3 px-2.5 py-2.5 rounded-[15px] text-left transition-colors ${
                        activo
                          ? 'bg-surface shadow-[0_2px_8px_rgba(0,0,0,0.07)] dark:bg-white/15'
                          : 'hover:bg-black/5 dark:hover:bg-white/10'
                      }`}
                    >
                      <span
                        className={`w-9 h-9 rounded-[12px] flex items-center justify-center shrink-0 ${
                          activo ? 'bg-[#FFE49B] text-[#141417]' : 'bg-surface-2 text-text-2'
                        }`}
                      >
                        <Icon className="w-[18px] h-[18px]" />
                      </span>
                      <span className="flex-1 min-w-0">
                        <strong className="block text-[14px] font-semibold text-text-1 leading-tight">
                          {p.label}
                        </strong>
                        <small className="block text-[12px] text-text-2 mt-0.5 leading-snug">
                          {p.desc}
                        </small>
                      </span>
                      {activo && <CheckIcon className="w-4 h-4 text-text-1 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Notificaciones */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            aria-label={t('Notificaciones')}
            className="relative w-10 h-10 rounded-full bg-surface/90 border border-border flex items-center justify-center text-text-1 hover:shadow-sm transition-all"
          >
            <BellIcon className="w-[18px] h-[18px]" />
            {unread > 0 && (
              <span className="absolute top-2 right-2 w-2 h-2 bg-[#E0B12B] rounded-full" />
            )}
          </button>

          {notifOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
              <div className="fixed left-3 right-3 top-14 sm:absolute sm:left-auto sm:right-0 sm:top-12 z-50 sm:w-80 cristal-glass rounded-[22px] overflow-hidden gk-drop-panel">
                <div className="px-4 py-3 border-b border-border flex items-center justify-between">
                  <h3 className="text-[14px] font-semibold text-text-1">{t('Notificaciones')}</h3>
                  {unread > 0 && (
                    <button type="button" onClick={markAllRead} className="text-[12px] font-semibold text-primary hover:underline">
                      {t('Marcar todas como leídas')}
                    </button>
                  )}
                </div>
                <div className="divide-y divide-border max-h-80 overflow-y-auto no-scrollbar">
                  {notifs.map((n) => (
                    <div key={n.id} className={`group flex items-start hover:bg-surface-2/50 ${n.leida ? 'opacity-60' : ''}`}>
                      <button type="button" onClick={() => onClickNotif(n)} className="flex-1 min-w-0 text-left px-4 py-3">
                        <p className="text-[14px] text-text-1 font-medium leading-snug">{n.titulo}</p>
                        {n.cuerpo && <p className="text-[13px] text-text-2 leading-relaxed mt-0.5">{n.cuerpo}</p>}
                        <p className="text-[12px] text-text-3 mt-1">{tiempoRelativo(n.created_at)}</p>
                      </button>
                      <button
                        type="button"
                        onClick={() => borrarNotif(n.id)}
                        aria-label={`Quitar ${n.titulo}`}
                        className="shrink-0 mt-3 mr-2 w-7 h-7 rounded-lg text-text-3 hover:text-danger flex items-center justify-center"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
                {notifs.length === 0 && (
                  <p className="text-[14px] text-text-2 text-center py-8">{t('Sin notificaciones')}</p>
                )}
              </div>
            </>
          )}
        </div>

        {/* Cuenta */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setAccountOpen((v) => !v)}
            aria-label={t('Cuenta')}
            className="w-10 h-10 rounded-full bg-surface border border-border text-text-1 text-[13px] font-bold flex items-center justify-center hover:shadow-sm transition-all"
          >
            {initials}
          </button>

          {accountOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setAccountOpen(false)} />
              <div className="absolute right-0 top-12 z-50 w-64 cristal-glass rounded-[22px] overflow-hidden gk-drop-panel">
                <div className="px-4 py-3 border-b border-border">
                  <p className="text-[14px] font-semibold text-text-1 truncate">{usuario?.nombre || t('Usuario')}</p>
                  <p className="text-[13px] text-text-2 truncate">{usuario?.email || ''}</p>
                </div>
                <div className="py-1.5">
                  <MenuItem onClick={() => { setAccountOpen(false); navigate('/ajustes?a=perfil'); }}>
                    Mi perfil y cuenta
                  </MenuItem>
                  <MenuItem onClick={() => { setAccountOpen(false); navigate('/mi-cadena'); }}>
                    Mi cadena 3D
                  </MenuItem>
                  <MenuItem onClick={() => { setAccountOpen(false); navigate('/app/estilos'); }}>
                    Estilos (Cristal / Ranura)
                  </MenuItem>
                  <MenuItem onClick={toggleTheme}>
                    {theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                  </MenuItem>
                </div>
                <div className="px-4 py-3 border-t border-border">
                  <SelectorIdioma variante="lista" />
                </div>
                <div className="py-1.5 border-t border-border">
                  <MenuItem onClick={() => { setAccountOpen(false); logout(); navigate('/login'); }} danger>
                    {t('Cerrar sesión')}
                  </MenuItem>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

function MenuItem({ children, onClick, danger = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center gap-2.5 px-4 py-2.5 text-[14px] font-medium transition-colors text-left ${
        danger ? 'text-danger hover:bg-danger/10' : 'text-text-1 hover:bg-black/5 dark:hover:bg-white/10'
      }`}
    >
      {children}
    </button>
  );
}

/* ── Iconos SVG ── */
function MenuIcon({ className }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" /></svg>;
}
function SearchIcon({ className }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><circle cx="11" cy="11" r="7" /><path strokeLinecap="round" d="M20 20l-3.5-3.5" /></svg>;
}
function SlidersIcon({ className }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round"><path d="M3 7h7m4 0h7M3 17h11m4 0h3" /><circle cx="12" cy="7" r="2.2" /><circle cx="16" cy="17" r="2.2" /></svg>;
}
function ChevronDownIcon({ className }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6" /></svg>;
}
function BellIcon({ className }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}><path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.4-1.4A2 2 0 0118 14.2V11a6 6 0 10-12 0v3.2c0 .5-.2 1-.6 1.4L4 17h5m6 0a3 3 0 11-6 0" /></svg>;
}
function CheckIcon({ className }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>;
}
function CompassIcon({ className }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}><circle cx="12" cy="12" r="9" /><path strokeLinecap="round" strokeLinejoin="round" d="M15.5 8.5l-2 5-5 2 2-5 5-2z" /></svg>;
}
function ScanIcon({ className }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round"><path d="M3 8V4h4M17 4h4v4M21 16v4h-4M7 20H3v-4M4 12h16" /></svg>;
}
function BadgeIcon({ className }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M7 4h10l3 4v12H4V8l3-4zM9 12h6M9 16h4" /></svg>;
}
function GridIcon({ className }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" /></svg>;
}
function FoodIcon({ className }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round"><path d="M4 3v6a3 3 0 006 0V3M7 3v18M19 3c-3 0-5 4-5 10h5V3zm0 10v8" /></svg>;
}
function TrophyIcon({ className }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M8 21h8M12 17v4M7 4h10v6a5 5 0 01-10 0V4zM7 6H4v2a3 3 0 003 3M17 6h3v2a3 3 0 01-3 3" /></svg>;
}
