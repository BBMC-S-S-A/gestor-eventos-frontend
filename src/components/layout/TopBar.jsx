/* src/components/layout/TopBar.jsx — Encabezado interactivo Cristal A (hover-expandible + cuenta unificada).
 *
 * Todas las acciones con opciones (Estilo, Perspectiva/Organizador, Notificaciones y Cuenta)
 * se expanden suavemente al pasar el cursor — con la misma sensación orgánica de la barra lateral —
 * y también funcionan por clic y teclado. */

import { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import GestekMark from './GestekMark.jsx';
import { notificacionesApi } from '../../api/notificaciones.js';
import { eventosApi } from '../../api/eventos.js';
import { leerPerspectiva, guardarPerspectiva } from '../../lib/perspectivaActiva.js';
import {
  elegirEventoActivo,
  guardarEventoActivoId,
  EVENTO_ACTIVO_CAMBIO,
} from '../../lib/eventoActivo.js';
import { colorAcentoEvento } from '../../lib/temaModulosEvento.js';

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
  '/app/estilos'   : [{ label: 'Diseño' },     { label: 'Estilos' }],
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

/* Hook para menús fluidos que se despliegan al pasar el cursor (sin cerrarse al cruzar el espacio) y con clic. */
function useHoverDropdown() {
  const [open, setOpen] = useState(false);
  const timerRef = useRef(null);
  const boxRef = useRef(null);

  const cancelar = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const abrir = () => { cancelar(); setOpen(true); };
  const programarCierre = () => {
    cancelar();
    timerRef.current = setTimeout(() => setOpen(false), 170);
  };
  const cerrarAhora = () => { cancelar(); setOpen(false); };
  const alternar = () => { cancelar(); setOpen((v) => !v); };

  useEffect(() => {
    if (!open) return undefined;
    const onDoc = (e) => { if (boxRef.current && !boxRef.current.contains(e.target)) cerrarAhora(); };
    const onEsc = (e) => { if (e.key === 'Escape') cerrarAhora(); };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onEsc);
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onEsc);
    };
  }, [open]);

  useEffect(() => () => cancelar(), []);

  return {
    open,
    boxRef,
    abrir,
    cerrarAhora,
    alternar,
    hoverProps: {
      onMouseEnter: abrir,
      onMouseLeave: programarCierre,
    },
  };
}

export default function TopBar({
  onMenu,
  eventoContexto = null,
  perspectivaActual = null,
  onRecargar = null,
  onCopiarEnlace = null,
}) {
  const { pathname } = useLocation();
  const { usuario, logout } = useAuth();
  const { theme, toggle: toggleTheme } = useTheme();
  const { t, lang, setLang } = useI18n();
  const navigate = useNavigate();

  const roleMenu = useHoverDropdown();
  const proyectoMenu = useHoverDropdown();
  const notifMenu = useHoverDropdown();
  const accountMenu = useHoverDropdown();

  const [notifs, setNotifs] = useState([]);
  const [unread, setUnread] = useState(0);
  const [eventosLista, setEventosLista] = useState([]);
  const [eventoRef, setEventoRef] = useState(eventoContexto);
  const loadedRef = useRef(false);

  useEffect(() => {
    if (eventoContexto) {
      setEventoRef(eventoContexto);
    }
    let vivo = true;
    eventosApi.list({ limit: 12 })
      .then((d) => {
        if (!vivo) return;
        const l = d?.eventos || [];
        setEventosLista(l);
        if (!eventoContexto) {
          setEventoRef(elegirEventoActivo(l));
        }
      })
      // Si falla la lectura del evento activo, el selector de perspectiva usa las rutas globales de respaldo
      .catch(() => {});
    return () => { vivo = false; };
  }, [eventoContexto]);

  useEffect(() => {
    const onCambio = (e) => {
      if (eventoContexto) return;
      const id = e?.detail || '';
      setEventosLista((prev) => {
        const encontrado = elegirEventoActivo(prev, id);
        if (encontrado) setEventoRef(encontrado);
        return prev;
      });
    };
    window.addEventListener(EVENTO_ACTIVO_CAMBIO, onCambio);
    return () => window.removeEventListener(EVENTO_ACTIVO_CAMBIO, onCambio);
  }, [eventoContexto]);

  const cargar = useCallback(async () => {
    try {
      const d = await notificacionesApi.list(30);
      setNotifs(d.notificaciones || []);
      setUnread(d.no_leidas ?? d.sin_leer ?? 0);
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
    notifMenu.cerrarAhora();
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

  const abrirSoporte = () => {
    accountMenu.cerrarAhora();
    window.dispatchEvent(new CustomEvent('gestek:abrir-soporte'));
  };

  const rolDetectado = perspectivaActual || leerPerspectiva(pathname);

  const rolInfo = PERSPECTIVAS_MENU.find((p) => p.id === rolDetectado) || PERSPECTIVAS_MENU[3];
  const RolIcon = rolInfo.icon;

  const crumbs = eventoContexto
    ? [
      { to: '/eventos', label: eventoContexto.titulo?.split('—')[0]?.trim() || 'Evento' },
      { label: 'Panel' },
    ]
    : (CRUMBS[pathname] || [{ to: '/inicio', label: 'Mi espacio' }, { label: 'Panel' }]);

  const initials = usuario?.nombre
    ?.split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase() || 'DL';

  const acentoProyecto = colorAcentoEvento(eventoRef);
  const seccionActual = crumbs[crumbs.length - 1]?.label || 'Panel';

  return (
    <header className="sticky top-0 z-40 h-[66px] px-4 sm:px-6 lg:px-8 flex items-center bg-bg/90 backdrop-blur-xl border-b border-transparent">
      <div className="w-full max-w-[1920px] mx-auto flex items-center justify-between gap-3">
      {/* Izquierda: menú móvil + selector unificado de proyecto activo */}
      <div className="flex items-center gap-3 min-w-0">
        {onMenu && (
          <button
            type="button"
            onClick={onMenu}
            aria-label={t('Abrir menú')}
            className="lg:hidden w-10 h-10 rounded-full bg-surface border border-border flex items-center justify-center text-text-1 hover:bg-surface-2 transition-colors"
          >
            <MenuIcon className="w-5 h-5" />
          </button>
        )}

        <Link to="/inicio" className="lg:hidden flex items-center gap-2">
          <GestekMark size={26} />
          <span className="gk-display font-bold text-[19px] text-text-1">Gestek</span>
        </Link>

        {/* Selector interactivo de evento activo (1 clic desde cualquier vista de escritorio) */}
        <div ref={proyectoMenu.boxRef} className="hidden lg:block relative min-w-0" {...proyectoMenu.hoverProps}>
          <button
            type="button"
            onClick={proyectoMenu.alternar}
            aria-expanded={proyectoMenu.open}
            aria-haspopup="listbox"
            className="inline-flex items-center gap-2.5 h-10 pl-2 pr-3.5 rounded-full bg-surface/95 backdrop-blur-md border border-border text-[14px] text-text-1 gk-hover-pill max-w-[440px]"
          >
            <span
              className="w-6 h-6 rounded-full shrink-0 border border-black/10 flex items-center justify-center"
              style={{ backgroundColor: acentoProyecto }}
              aria-hidden="true"
            >
              <span className="w-2 h-2 rounded-full bg-[#141417]/75" />
            </span>
            <span className="font-semibold truncate max-w-[230px]">
              {eventoRef?.titulo?.split('—')[0]?.trim() || 'Mis eventos'}
            </span>
            <span className="w-1 h-1 rounded-full bg-text-3/60 shrink-0" aria-hidden="true" />
            <span className="text-text-2 font-medium truncate max-w-[130px]">{t(seccionActual)}</span>
            <ChevronDownIcon className={`w-4 h-4 text-text-2 shrink-0 transition-transform duration-200 ${proyectoMenu.open ? 'rotate-180' : ''}`} />
          </button>

          {proyectoMenu.open && (
            <div className="absolute left-0 pt-2 z-50">
              <div
                role="listbox"
                aria-label="Cambiar evento activo"
                className="cristal-glass gk-drop-panel w-[340px] max-w-[92vw] rounded-[24px] p-2.5 space-y-2"
              >
                <div className="flex items-center justify-between px-3 pt-1">
                  <p className="text-[11.5px] font-bold uppercase tracking-[0.1em] text-text-2">
                    Proyecto activo
                  </p>
                  <Link
                    to="/eventos"
                    onClick={proyectoMenu.cerrarAhora}
                    className="text-[12px] font-semibold text-text-2 hover:text-text-1 hover:underline"
                  >
                    Ver todos
                  </Link>
                </div>

                {eventosLista.length === 0 ? (
                  <p className="px-3 py-2 text-[13px] text-text-2">Aún no tienes eventos creados.</p>
                ) : (
                  <div className="max-h-60 overflow-y-auto space-y-1 pr-0.5">
                    {eventosLista.map((ev) => {
                      const activo = String(ev.id) === String(eventoRef?.id);
                      const colorEv = colorAcentoEvento(ev);
                      return (
                        <button
                          key={ev.id}
                          type="button"
                          role="option"
                          aria-selected={activo}
                          onClick={() => {
                            proyectoMenu.cerrarAhora();
                            guardarEventoActivoId(ev.id);
                            setEventoRef(ev);
                            if (pathname === '/eventos' || (pathname.startsWith('/eventos/') && pathname !== '/eventos/nuevo')) {
                              if (!activo || pathname === '/eventos') navigate(`/eventos/${ev.id}`);
                            }
                          }}
                          className={`w-full flex items-center gap-3 px-3 py-2 rounded-[16px] text-left transition-all ${
                            activo
                              ? 'bg-surface-2 ring-1 ring-border-2 text-text-1 font-semibold'
                              : 'hover:bg-black/5 dark:hover:bg-white/10 text-text-1'
                          }`}
                        >
                          <span
                            className="w-8 h-8 rounded-[10px] shrink-0 bg-cover bg-center border border-border flex items-center justify-center text-[12.5px] font-bold text-text-1"
                            style={{
                              backgroundColor: `${colorEv}28`,
                              backgroundImage: ev.cover_url ? `url("${ev.cover_url}")` : undefined,
                            }}
                          >
                            {!ev.cover_url && (ev.titulo || 'E').trim().slice(0, 1).toUpperCase()}
                          </span>
                          <span className="min-w-0 flex-1">
                            <strong className="block text-[14px] truncate leading-tight">
                              {ev.titulo}
                            </strong>
                            <small className="block text-[11.5px] text-text-3 capitalize truncate">
                              {ev.estado || 'borrador'}
                            </small>
                          </span>
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: activo ? colorEv : 'transparent', border: activo ? 'none' : '1px solid rgba(148,163,184,0.5)' }}
                            aria-hidden="true"
                          />
                        </button>
                      );
                    })}
                  </div>
                )}

                {(onRecargar || onCopiarEnlace) && (
                  <div className="grid grid-cols-2 gap-1.5 border-t border-border/70 pt-2">
                    {onRecargar && (
                      <button
                        type="button"
                        onClick={() => { proyectoMenu.cerrarAhora(); onRecargar(); }}
                        className="rounded-xl border border-border bg-surface-2 hover:bg-surface-3 px-2.5 py-1.5 text-[12px] font-semibold text-text-1"
                      >
                        Recargar
                      </button>
                    )}
                    {onCopiarEnlace && (
                      <button
                        type="button"
                        onClick={() => { proyectoMenu.cerrarAhora(); onCopiarEnlace(); }}
                        className="rounded-xl border border-border bg-surface-2 hover:bg-surface-3 px-2.5 py-1.5 text-[12px] font-semibold text-text-1"
                      >
                        Copiar link
                      </button>
                    )}
                  </div>
                )}

                <div className="border-t border-border/70 pt-2 flex items-center gap-1.5">
                  {eventoRef?.id && (
                    <Link
                      to={`/eventos/${eventoRef.id}`}
                      onClick={proyectoMenu.cerrarAhora}
                      className="flex-1 text-center rounded-xl border border-border bg-surface-2 hover:bg-surface-3 py-2 text-[12.5px] font-semibold text-text-1"
                    >
                      Abrir panel
                    </Link>
                  )}
                  {eventoRef?.slug && (
                    <Link
                      to={`/explorar/${eventoRef.slug}`}
                      onClick={proyectoMenu.cerrarAhora}
                      className="flex-1 text-center rounded-xl border border-border bg-surface-2 hover:bg-surface-3 py-2 text-[12.5px] font-semibold text-text-1"
                    >
                      Sitio público
                    </Link>
                  )}
                  <Link
                    to="/eventos/nuevo"
                    onClick={proyectoMenu.cerrarAhora}
                    className="rounded-xl bg-[#141417] text-white dark:bg-[#FFDB65] dark:text-[#141417] px-3 py-2 text-[12.5px] font-bold"
                  >
                    + Nuevo
                  </Link>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Derecha: Buscar + Estilo (hover-expand) + Perspectiva (hover-expand) + Notificaciones + Cuenta (hover-expand única) */}
      <div className="flex items-center gap-2.5">
        {/* Buscador rápido Ctrl K */}
        <button
          type="button"
          onClick={abrirBuscador}
          title="Buscar en todo Gestek (Ctrl+K)"
          className="hidden md:inline-flex items-center gap-2.5 h-10 px-4 rounded-full bg-surface/90 border border-border text-[14px] text-text-2 hover:text-text-1 gk-hover-pill"
        >
          <SearchIcon className="w-4 h-4" />
          <span>Buscar</span>
          <kbd className="text-[11.5px] font-mono bg-surface-2 px-1.5 py-0.5 rounded-md border border-border">Ctrl K</kbd>
        </button>

        {/* Selector de perspectiva en cristal (CU04) — se despliega suavemente al pasar el cursor */}
        <div ref={roleMenu.boxRef} className="relative" data-testid="topbar-perspectiva" {...roleMenu.hoverProps}>
          <button
            type="button"
            onClick={roleMenu.alternar}
            aria-expanded={roleMenu.open}
            aria-haspopup="listbox"
            className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-surface/95 backdrop-blur-md border border-border text-[14.5px] font-semibold text-text-1 gk-hover-pill max-w-[215px]"
          >
            <RolIcon className="w-4 h-4 text-text-2 shrink-0" />
            <span className="truncate">{rolInfo.label}</span>
            <ChevronDownIcon className={`w-4 h-4 text-text-2 shrink-0 transition-transform duration-200 ${roleMenu.open ? 'rotate-180' : ''}`} />
          </button>

          {roleMenu.open && (
            <div className="absolute right-0 pt-2 z-50">
              <div
                role="listbox"
                aria-label="Cambiar perspectiva"
                className="cristal-glass gk-drop-panel w-[330px] max-w-[92vw] rounded-[24px] p-2.5"
              >
                <p className="px-3 py-2 text-[12px] font-bold uppercase tracking-[0.1em] text-text-2">
                  Cambiar perspectiva
                </p>
                <div className="space-y-1">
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
                          roleMenu.cerrarAhora();
                          guardarPerspectiva(p.id);
                          navigate(p.ruta(eventoRef));
                        }}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-[16px] text-left transition-all ${
                          activo
                            ? 'bg-[#FFF3CE] text-[#141417] dark:bg-[#FFDB65]/20 dark:text-[#FFE99E] ring-1 ring-[#D6A526]/40'
                            : 'hover:bg-black/5 dark:hover:bg-white/10 text-text-1'
                        }`}
                      >
                        <span
                          className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
                            activo
                              ? 'bg-[#FFDB65] text-[#141417] shadow-sm'
                              : 'bg-surface-2 text-text-2'
                          }`}
                        >
                          <Icon className="w-[18px] h-[18px]" />
                        </span>
                        <span className="flex-1 min-w-0">
                          <strong className={`block text-[15px] font-semibold leading-tight ${activo ? 'text-[#141417] dark:text-[#FFE99E]' : 'text-text-1'}`}>
                            {p.label}
                          </strong>
                          <small className={`block text-[13px] truncate ${activo ? 'text-[#524628] dark:text-[#E6D49A]' : 'text-text-2'}`}>
                            {p.desc}
                          </small>
                        </span>
                        {activo && (
                          <span className="text-[#845C08] dark:text-[#FFDB65] shrink-0">
                            <CheckIcon className="w-4 h-4" />
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Notificaciones — hover + clic */}
        <div ref={notifMenu.boxRef} className="relative" {...notifMenu.hoverProps}>
          <button
            type="button"
            onClick={notifMenu.alternar}
            aria-label={t('Notificaciones')}
            className="relative w-10 h-10 rounded-full bg-surface/95 border border-border flex items-center justify-center text-text-1 gk-hover-pill"
          >
            <BellIcon className="w-[19px] h-[19px]" />
            {unread > 0 && (
              <span className="absolute top-2 right-2 w-2.5 h-2.5 bg-[#E0B12B] rounded-full ring-2 ring-surface" />
            )}
          </button>

          {notifMenu.open && (
            <>
              <div className="fixed inset-0 z-40 sm:hidden" onClick={notifMenu.cerrarAhora} />
              <div className="fixed left-3 right-3 top-14 sm:absolute sm:left-auto sm:right-0 sm:top-11 z-50 sm:w-96 cristal-glass rounded-[22px] overflow-hidden gk-drop-panel">
                <div className="px-4 py-3.5 border-b border-border flex items-center justify-between">
                  <h3 className="text-[15px] font-semibold text-text-1">{t('Notificaciones')}</h3>
                  {unread > 0 && (
                    <button type="button" onClick={markAllRead} className="text-[13px] font-semibold text-primary hover:underline">
                      {t('Marcar todas como leídas')}
                    </button>
                  )}
                </div>
                <div className="divide-y divide-border max-h-80 overflow-y-auto no-scrollbar">
                  {notifs.map((n) => (
                    <div key={n.id} className={`group flex items-start hover:bg-surface-2/60 transition-colors ${n.leida ? 'opacity-65' : ''}`}>
                      <button type="button" onClick={() => onClickNotif(n)} className="flex-1 min-w-0 text-left px-4 py-3">
                        <p className="text-[14.5px] text-text-1 font-semibold leading-snug">{n.titulo}</p>
                        {n.cuerpo && <p className="text-[13.5px] text-text-2 leading-relaxed mt-0.5">{n.cuerpo}</p>}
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
                  <p className="text-[14.5px] text-text-2 text-center py-8">{t('Sin notificaciones')}</p>
                )}
              </div>
            </>
          )}
        </div>

        {/* Cuenta unificada: píldora que se expande al pasar el cursor (igual que la barra lateral) */}
        <div ref={accountMenu.boxRef} className="relative" {...accountMenu.hoverProps}>
          <button
            type="button"
            onClick={accountMenu.alternar}
            aria-label={t('Cuenta')}
            aria-expanded={accountMenu.open}
            className={`group/acc inline-flex items-center h-10 rounded-full bg-surface/95 border border-border text-text-1 gk-hover-pill overflow-hidden transition-all duration-300 ${
              accountMenu.open ? 'pl-1.5 pr-3.5 gap-2.5 shadow-sm' : 'pl-1.5 pr-1.5 sm:hover:pr-3.5 gap-0 sm:hover:gap-2.5'
            }`}
          >
            <span className="w-7 h-7 rounded-full bg-[#FFF0C1] text-[#4D4332] text-[12.5px] font-bold flex items-center justify-center shrink-0">
              {initials}
            </span>
            <span
              className={`hidden sm:inline-block text-[14px] font-semibold text-text-1 whitespace-nowrap overflow-hidden transition-all duration-300 ${
                accountMenu.open ? 'max-w-[140px] opacity-100' : 'max-w-0 opacity-0 group-hover/acc:max-w-[140px] group-hover/acc:opacity-100'
              }`}
            >
              {usuario?.nombre?.split(' ')[0] || 'Cuenta'}
            </span>
          </button>

          {accountMenu.open && (
            <div className="absolute right-0 pt-2 z-50">
              <div className="w-[292px] cristal-glass rounded-[24px] overflow-hidden gk-drop-panel">
                <div className="px-4 py-3.5 border-b border-border flex items-center gap-3">
                  <span className="w-10 h-10 rounded-full bg-[#FFF0C1] text-[#4D4332] text-[14px] font-bold flex items-center justify-center shrink-0">
                    {initials}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold text-text-1 truncate">{usuario?.nombre || t('Usuario')}</p>
                    <p className="text-[13px] text-text-2 truncate">{usuario?.email || ''}</p>
                  </div>
                </div>

                <div className="p-2 space-y-0.5">
                  <MenuItem
                    icon={<UserIcon className="w-4 h-4" />}
                    onClick={() => { accountMenu.cerrarAhora(); navigate('/ajustes?a=perfil'); }}
                  >
                    Mi perfil y cuenta
                  </MenuItem>
                  <MenuItem
                    icon={<ChainIcon className="w-4 h-4" />}
                    onClick={() => { accountMenu.cerrarAhora(); navigate('/mi-cadena'); }}
                  >
                    Mi cadena 3D
                  </MenuItem>
                  <MenuItem
                    icon={<SupportIcon className="w-4 h-4" />}
                    onClick={abrirSoporte}
                  >
                    Buzón de soporte
                  </MenuItem>
                </div>

                {/* Controles rápidos Cristal A: Tema + Idioma en píldoras compactas */}
                <div className="px-3.5 py-3 border-t border-border space-y-2.5 bg-surface-2/40">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13.5px] font-medium text-text-2">Tema</span>
                    <button
                      type="button"
                      onClick={toggleTheme}
                      className="inline-flex items-center gap-1.5 rounded-full bg-surface border border-border px-3 py-1 text-[13px] font-semibold text-text-1 hover:border-border-2 transition-colors"
                    >
                      {theme === 'dark' ? (
                        <MoonIcon className="w-3.5 h-3.5 text-text-2" />
                      ) : (
                        <SunIcon className="w-3.5 h-3.5 text-text-2" />
                      )}
                      <span>{theme === 'dark' ? 'Oscuro' : 'Claro'}</span>
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13.5px] font-medium text-text-2">Idioma</span>
                    <div className="inline-flex rounded-full bg-surface border border-border p-0.5">
                      {['es', 'en'].map((code) => (
                        <button
                          key={code}
                          type="button"
                          onClick={() => setLang?.(code)}
                          className={`px-2.5 py-0.5 rounded-full text-[12.5px] font-semibold uppercase transition-colors ${
                            (lang || 'es').startsWith(code)
                              ? 'bg-[#141417] text-white dark:bg-[#FFDB65] dark:text-[#141417]'
                              : 'text-text-2 hover:text-text-1'
                          }`}
                        >
                          {code}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p-2 border-t border-border">
                  <MenuItem
                    icon={<LogoutIcon className="w-4 h-4" />}
                    onClick={() => { accountMenu.cerrarAhora(); logout(); navigate('/login'); }}
                    danger
                  >
                    {t('Cerrar sesión')}
                  </MenuItem>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      </div>
    </header>
  );
}

function MenuItem({ icon, children, onClick, danger = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-[14px] text-[14.5px] font-medium transition-colors text-left ${
        danger
          ? 'text-danger hover:bg-danger/10'
          : 'text-text-1 hover:bg-black/5 dark:hover:bg-white/10'
      }`}
    >
      <span className={danger ? 'text-danger' : 'text-text-2'}>{icon}</span>
      <span className="flex-1 truncate">{children}</span>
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
function UserIcon({ className }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><circle cx="12" cy="8" r="4" /><path strokeLinecap="round" d="M4 20c1.6-3.8 5-5.5 8-5.5s6.4 1.7 8 5.5" /></svg>;
}
function ChainIcon({ className }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round"><path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" /></svg>;
}
function SupportIcon({ className }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M4 6h16a2 2 0 012 2v8a2 2 0 01-2 2H8l-4 4V8a2 2 0 012-2z" /><path d="M8 10h8M8 14h5" /></svg>;
}
function LogoutIcon({ className }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9" /></svg>;
}
function SunIcon({ className }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" /></svg>;
}
function MoonIcon({ className }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" /></svg>;
}
