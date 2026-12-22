/* src/components/layout/Sidebar.jsx — Barra lateral flotante de cristal (CU03 / Navegacion.gif).
 *
 * Unificada: la cuenta vive únicamente en la cabecera superior (TopBar) para evitar duplicados;
 * el pie de la barra aloja Buzón de soporte y Fijar menú. */

import { useEffect, useState } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import GestekMark from './GestekMark.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import { eventosApi } from '../../api/eventos.js';
import { leerPerspectiva, EVENTO_PERSPECTIVA } from '../../lib/perspectivaActiva.js';
import { elegirEventoActivo, EVENTO_ACTIVO_CAMBIO } from '../../lib/eventoActivo.js';

const ETIQUETA_ROL = {
  admin:     'Organizador',
  visitante: 'Visitante',
  puerta:    'Personal de acceso',
  stand:     'Expositor',
  cocina:    'Local de comida',
  jurado:    'Jurado y arena',
};

function gruposPorPerspectiva(rol, slug) {
  const baseSlug = slug ? `/e/${slug}` : '/app/explorar';
  if (rol === 'visitante') {
    return [
      {
        id: 'visitante',
        label: 'Experiencia asistente',
        items: [
          { to: '/app/explorar', icon: CompassIcon, label: 'Explorar eventos' },
          { to: '/mis-boletas',  icon: TicketIcon,  label: 'Mis boletas y QR' },
          { to: '/mi-cadena',    icon: ChainIcon,   label: 'Mi cadena 3D' },
          { to: baseSlug,        icon: GridIcon,    label: 'Recinto, mapa y comida' },
        ],
      },
    ];
  }
  if (rol === 'puerta') {
    return [
      {
        id: 'puerta',
        label: 'Control de ingreso',
        items: [
          { to: slug ? `/e/${slug}/puerta` : '/eventos', icon: TicketIcon,    label: 'Escáner QR puerta' },
          { to: '/mi-espacio',                           icon: BriefcaseIcon, label: 'Mi turno y trabajo' },
        ],
      },
    ];
  }
  if (rol === 'stand') {
    return [
      {
        id: 'stand',
        label: 'Espacio expositor',
        items: [
          { to: slug ? `/e/${slug}/stand` : '/eventos', icon: GridIcon,      label: 'Mi stand y leads' },
          { to: baseSlug,                               icon: CompassIcon,   label: 'Ver mapa del evento' },
          { to: '/mi-espacio',                          icon: BriefcaseIcon, label: 'Mi trabajo' },
        ],
      },
    ];
  }
  if (rol === 'cocina') {
    return [
      {
        id: 'cocina',
        label: 'Plazoleta POS',
        items: [
          { to: slug ? `/e/${slug}/cocina` : '/eventos', icon: GridIcon,      label: 'Cocina y pedidos POS' },
          { to: '/mi-espacio',                           icon: BriefcaseIcon, label: 'Mi trabajo' },
        ],
      },
    ];
  }
  if (rol === 'jurado') {
    return [
      {
        id: 'jurado',
        label: 'Arena y torneos',
        items: [
          { to: slug ? `/e/${slug}/jurado` : '/eventos', icon: GridIcon,      label: 'Llaves y actas' },
          { to: '/mi-espacio',                           icon: BriefcaseIcon, label: 'Mi trabajo' },
        ],
      },
    ];
  }
  /* Vista realista de Organizador (Admin) */
  return [
    {
      id: 'principal',
      label: 'Organizador',
      items: [
        { to: '/inicio',     icon: GridIcon,      label: 'Dashboard'   },
        { to: '/eventos',    icon: CalendarIcon,  label: 'Mis eventos' },
        { to: '/mi-espacio', icon: BriefcaseIcon, label: 'Mi trabajo'  },
      ],
    },
    {
      id: 'herramientas',
      label: 'Herramientas',
      items: [
        { to: '/modulos', icon: ModulesIcon,  label: 'Todos los módulos' },
        { to: '/gestbot', icon: SparkIcon,    label: 'GestBot'           },
        { to: '/ajustes', icon: SettingsIcon, label: 'Ajustes e IA'      },
      ],
    },
  ];
}

export default function Sidebar({ mobile = false, onClose, pinned = false, onTogglePin }) {
  const { t } = useI18n();
  const { pathname } = useLocation();
  const [eventoActivo, setEventoActivo] = useState(null);
  const [eventosLista, setEventosLista] = useState([]);
  const [perspectiva, setPerspectiva] = useState(() => leerPerspectiva(pathname));
  const [gruposAbiertos, setGruposAbiertos] = useState({
    principal: true,
    herramientas: true,
    visitante: true,
    puerta: true,
    stand: true,
    cocina: true,
    jurado: true,
  });

  useEffect(() => {
    setPerspectiva(leerPerspectiva(pathname));
  }, [pathname]);

  useEffect(() => {
    const onCambio = (e) => {
      if (e?.detail) setPerspectiva(e.detail);
    };
    window.addEventListener(EVENTO_PERSPECTIVA, onCambio);
    return () => window.removeEventListener(EVENTO_PERSPECTIVA, onCambio);
  }, []);

  const navGrupos = gruposPorPerspectiva(perspectiva, eventoActivo?.slug);

  useEffect(() => {
    const grupoRuta = navGrupos.find((g) => g.items.some((it) => pathname.startsWith(it.to)));
    if (grupoRuta) {
      setGruposAbiertos((prev) => (prev[grupoRuta.id] ? prev : { ...prev, [grupoRuta.id]: true }));
    }
  }, [pathname, perspectiva]);

  const toggleGrupo = (gid) => {
    setGruposAbiertos((prev) => ({ ...prev, [gid]: !prev[gid] }));
  };

  useEffect(() => {
    let vivo = true;
    eventosApi.list({ limit: 12 })
      .then((d) => {
        if (!vivo) return;
        const lista = d?.eventos || [];
        setEventosLista(lista);
        setEventoActivo(elegirEventoActivo(lista));
      })
      // Si falla el listado rápido de evento activo, la barra lateral sigue mostrando los accesos globales
      .catch(() => {});
    return () => { vivo = false; };
  }, []);

  useEffect(() => {
    const onCambioActivo = (e) => {
      const elegido = elegirEventoActivo(eventosLista, e?.detail || '');
      if (elegido) setEventoActivo(elegido);
    };
    window.addEventListener(EVENTO_ACTIVO_CAMBIO, onCambioActivo);
    return () => window.removeEventListener(EVENTO_ACTIVO_CAMBIO, onCambioActivo);
  }, [eventosLista]);

  const containerCls = mobile
    ? 'gk-rail-mobile h-full w-full bg-surface/95 backdrop-blur-2xl border-r border-border-2 flex flex-col p-4 overflow-y-auto'
    : `gk-rail-shell ${pinned ? 'gk-rail-pinned' : ''} h-full flex flex-col px-2.5 py-3.5`;

  return (
    <aside className={containerCls} data-cristal="sidebar">
      {/* Logo Gestek */}
      <div className="flex items-center justify-between gap-2 px-1.5 pb-3">
        <NavLink
          to="/inicio"
          onClick={mobile ? onClose : undefined}
          className="flex items-center gap-3.5 min-w-0 h-11"
          aria-label="Gestek Inicio"
        >
          <div className="w-8 h-8 flex items-center justify-center shrink-0">
            <GestekMark size={32} />
          </div>
          <span className="gk-rail-text gk-display text-[23px] tracking-[-0.06em] text-text-1 font-bold">
            Gestek
          </span>
        </NavLink>
        {mobile && (
          <button
            type="button"
            onClick={onClose}
            aria-label={t('Cerrar')}
            className="w-9 h-9 rounded-full bg-surface-2 flex items-center justify-center text-text-1 text-lg"
          >
            ×
          </button>
        )}
      </div>

      {/* Selector rápido de evento activo */}
      <Link
        to={eventoActivo ? `/eventos/${eventoActivo.id}` : '/eventos'}
        onClick={mobile ? onClose : undefined}
        title={eventoActivo ? eventoActivo.titulo : 'Mis eventos'}
        className="flex items-center gap-3 p-1.5 rounded-[16px] border border-border bg-surface/80 hover:bg-surface transition-colors mb-2 min-h-[46px]"
      >
        <span
          className="w-9 h-9 rounded-[11px] shrink-0 bg-cover bg-center border border-black/5"
          style={{
            backgroundImage: `url("${eventoActivo?.cover_url || '/destacados/festech/03-ibague-robot-publico.webp'}")`,
          }}
        />
        <span className="gk-rail-text min-w-0 flex-1 overflow-hidden">
          <strong className="block text-[14.5px] font-semibold text-text-1 truncate leading-tight">
            {eventoActivo?.titulo?.split('—')[0]?.trim() || 'Mis eventos'}
          </strong>
          <small className="block text-[12px] text-primary font-semibold truncate">
            Proyecto · {ETIQUETA_ROL[perspectiva] || 'Organizador'}
          </small>
        </span>
      </Link>

      {/* Navegación principal en secciones desplegables */}
      <nav className="flex-1 overflow-y-auto no-scrollbar space-y-1 py-0.5" aria-label="Navegación principal">
        {navGrupos.map((grupo) => {
          const abierto = Boolean(gruposAbiertos[grupo.id]);
          const tieneActivo = grupo.items.some((it) => pathname.startsWith(it.to));
          return (
            <div key={grupo.id} className="space-y-0.5">
              <button
                type="button"
                onClick={() => toggleGrupo(grupo.id)}
                aria-expanded={abierto}
                className="gk-rail-group-btn text-text-2 hover:text-text-1"
              >
                <span className="gk-rail-text flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.08em] truncate">
                  {tieneActivo && !abierto && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#D6A526] shrink-0" aria-hidden="true" />
                  )}
                  <span className="truncate">{t(grupo.label)}</span>
                </span>
                <svg
                  className={`gk-rail-text w-3.5 h-3.5 shrink-0 text-text-3 transition-transform duration-200 ${abierto ? 'rotate-180' : ''}`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M6 9l6 6 6-6" />
                </svg>
              </button>

              <div className="gk-accordion-grid" data-open={abierto ? 'true' : 'false'}>
                <div className="space-y-0.5 pt-0.5">
                  {grupo.items.map(({ to, icon: Icon, label }) => (
                    <NavLink
                      key={to}
                      to={to}
                      title={t(label)}
                      onClick={mobile ? onClose : undefined}
                      className={({ isActive }) =>
                        `gk-rail-item flex items-center gap-3.5 px-3 py-2.5 min-h-[44px] rounded-[15px] text-[15px] font-medium ${
                          isActive ? 'gk-rail-item-active' : ''
                        }`
                      }
                    >
                      <Icon className="w-[20px] h-[20px] shrink-0" />
                      <span className="gk-rail-text truncate">{t(label)}</span>
                    </NavLink>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </nav>

      {/* Pie limpio: Soporte + Fijar menú (sin duplicar el botón de Cuenta) */}
      <div className="pt-2 mt-2 border-t border-border space-y-1">
        <button
          type="button"
          onClick={() => {
            if (mobile) onClose?.();
            window.dispatchEvent(new CustomEvent('gestek:abrir-soporte'));
          }}
          title="Buzón de soporte y solicitudes"
          className="gk-rail-item w-full flex items-center gap-3.5 px-3 py-2.5 min-h-[43px] rounded-[14px] text-[14.5px] font-medium"
        >
          <SupportIcon className="w-[20px] h-[20px] shrink-0" />
          <span className="gk-rail-text">Soporte</span>
        </button>

        {!mobile && onTogglePin && (
          <button
            type="button"
            onClick={onTogglePin}
            aria-pressed={pinned}
            title={pinned ? 'Contraer menú' : 'Fijar menú'}
            className="gk-rail-item w-full flex items-center gap-3.5 px-3 py-2.5 min-h-[43px] rounded-[14px] text-[14.5px] font-medium"
          >
            <SidebarPinIcon className="w-[20px] h-[20px] shrink-0" />
            <span className="gk-rail-text">{pinned ? 'Contraer menú' : 'Fijar menú'}</span>
          </button>
        )}
      </div>
    </aside>
  );
}

/* ── Iconos limpios 24×24 estilo Cristal A ── */
function GridIcon({ className }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7" rx="2" /><rect x="14" y="3" width="7" height="7" rx="2" /><rect x="3" y="14" width="7" height="7" rx="2" /><rect x="14" y="14" width="7" height="7" rx="2" /></svg>;
}
function CalendarIcon({ className }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M8 3v4M16 3v4M3 10h18" /></svg>;
}
function CompassIcon({ className }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5-5 2 2-5 5-2z" /></svg>;
}
function TicketIcon({ className }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M3 8a2 2 0 012-2h14a2 2 0 012 2v2.5a2 2 0 000 3V16a2 2 0 01-2 2H5a2 2 0 01-2-2v-2.5a2 2 0 000-3V8z" /><path d="M15 6v2m0 3v2m0 3v2" /></svg>;
}
function ChainIcon({ className }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 007.54.54l3-3a5 5 0 00-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 00-7.54-.54l-3 3a5 5 0 007.07 7.07l1.71-1.71" /></svg>;
}
function BriefcaseIcon({ className }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="7" width="18" height="13" rx="3" /><path d="M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2M3 12c5 2.5 13 2.5 18 0" /></svg>;
}
function ModulesIcon({ className }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M4 6h16M4 12h16M4 18h10" /><circle cx="18" cy="18" r="2" /></svg>;
}
function SparkIcon({ className }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M12 2l2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6z" /></svg>;
}
function SettingsIcon({ className }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M3 7h7m4 0h7M3 17h11m4 0h3" /><circle cx="12" cy="7" r="2.2" /><circle cx="16" cy="17" r="2.2" /></svg>;
}
function SupportIcon({ className }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M4 6h16a2 2 0 012 2v8a2 2 0 01-2 2H8l-4 4V8a2 2 0 012-2z" /><path d="M8 10h8M8 14h5" /></svg>;
}
function SidebarPinIcon({ className }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="3" /><path d="M9 3v18" /></svg>;
}
