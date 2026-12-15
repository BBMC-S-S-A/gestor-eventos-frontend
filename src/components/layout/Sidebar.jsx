/* src/components/layout/Sidebar.jsx — Barra lateral flotante de cristal (CU03 / Navegacion.gif).
 *
 * En escritorio (≥ 901px):
 *   - Riel flotante translúcido (`gk-rail-shell`) de 70px plegado que se expande a 236px
 *     al pasar el cursor o recibir foco, o queda fijo con el botón "Fijar menú".
 *   - Identidad Gestek, selector rápido del evento activo, navegación principal limpia
 *     y ficha de cuenta abajo (iniciales + nombre).
 * En móvil (drawer): panel completo de vidrio translúcido con cierre limpio. */

import { useEffect, useState } from 'react';
import { NavLink, Link } from 'react-router-dom';
import GestekMark from './GestekMark.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { eventosApi } from '../../api/eventos.js';

const NAV_ITEMS = [
  { to: '/inicio',      icon: GridIcon,      label: 'Dashboard'         },
  { to: '/eventos',     icon: CalendarIcon,  label: 'Mis eventos'       },
  { to: '/app/explorar',icon: CompassIcon,   label: 'Explorar'          },
  { to: '/mis-boletas', icon: TicketIcon,    label: 'Mis boletas'       },
  { to: '/mi-cadena',   icon: ChainIcon,     label: 'Mi cadena'         },
  { to: '/mi-espacio',  icon: BriefcaseIcon, label: 'Mi espacio'        },
  { to: '/modulos',     icon: ModulesIcon,   label: 'Todos los módulos' },
  { to: '/gestbot',     icon: SparkIcon,     label: 'GestBot'           },
  { to: '/ajustes',     icon: SettingsIcon,  label: 'Ajustes e IA'      },
];

export default function Sidebar({ mobile = false, onClose, pinned = false, onTogglePin }) {
  const { t } = useI18n();
  const { usuario } = useAuth();
  const [eventoActivo, setEventoActivo] = useState(null);

  useEffect(() => {
    let vivo = true;
    // Si falla el listado rápido de evento activo, la barra lateral sigue mostrando los accesos globales sin bloquear
    eventosApi.list({ limit: 5 })
      .then((d) => {
        if (!vivo) return;
        const lista = d?.eventos || [];
        setEventoActivo(lista.find((e) => ['publicado', 'en_curso'].includes(e.estado)) || lista[0] || null);
      })
      // Si falla el listado rápido de evento activo, la barra lateral sigue mostrando los accesos globales
      .catch(() => {});
    return () => { vivo = false; };
  }, []);

  const initials = usuario?.nombre
    ?.split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase() || 'JM';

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
        className="flex items-center gap-3 p-1.5 rounded-[16px] border border-border bg-surface/75 hover:bg-surface transition-colors mb-2 min-h-[46px]"
      >
        <span
          className="w-9 h-9 rounded-[11px] shrink-0 bg-cover bg-center border border-black/5"
          style={{
            backgroundImage: `url("${eventoActivo?.cover_url || '/destacados/festech/01-ibague-latidos-de-futuro.webp'}")`,
          }}
        />
        <span className="gk-rail-text min-w-0 flex-1 overflow-hidden">
          <strong className="block text-[14px] font-semibold text-text-1 truncate leading-tight">
            {eventoActivo?.titulo?.split('—')[0]?.trim() || 'Mis eventos'}
          </strong>
          <small className="block text-[12px] text-text-2 truncate">
            {eventoActivo?.location_ciudad?.split(',')[0] || eventoActivo?.location_nombre || 'Abrir panel'}
          </small>
        </span>
      </Link>

      {/* Etiqueta Mi espacio */}
      <div className="gk-rail-text px-3 pt-2.5 pb-1 text-[11px] font-bold uppercase tracking-[0.09em] text-text-3">
        Mi espacio
      </div>

      {/* Navegación principal */}
      <nav className="flex-1 overflow-y-auto no-scrollbar space-y-1 py-0.5" aria-label="Navegación principal">
        {NAV_ITEMS.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            title={t(label)}
            onClick={mobile ? onClose : undefined}
            className={({ isActive }) =>
              `flex items-center gap-3.5 px-3 py-2.5 min-h-[43px] rounded-[15px] text-[15px] transition-all ${
                isActive
                  ? 'bg-surface text-text-1 font-semibold shadow-[0_2px_8px_rgba(0,0,0,0.07)] dark:bg-white/15 dark:text-white'
                  : 'text-text-2 font-medium hover:bg-surface/65 hover:text-text-1 dark:hover:bg-white/10'
              }`
            }
          >
            <Icon className="w-[20px] h-[20px] shrink-0" />
            <span className="gk-rail-text truncate">{t(label)}</span>
          </NavLink>
        ))}
      </nav>

      {/* Parte inferior: Fijar menú + Cuenta */}
      <div className="pt-2 mt-2 border-t border-border space-y-1">
        {!mobile && onTogglePin && (
          <button
            type="button"
            onClick={onTogglePin}
            aria-pressed={pinned}
            title={pinned ? 'Contraer menú' : 'Fijar menú'}
            className="w-full flex items-center gap-3.5 px-3 py-2.5 min-h-[42px] rounded-[14px] text-[14px] font-medium text-text-2 hover:bg-surface/70 hover:text-text-1 transition-colors"
          >
            <SidebarPinIcon className="w-[20px] h-[20px] shrink-0" />
            <span className="gk-rail-text">{pinned ? 'Contraer menú' : 'Fijar menú'}</span>
          </button>
        )}

        <Link
          to="/ajustes?a=perfil"
          onClick={mobile ? onClose : undefined}
          title={usuario?.nombre || 'Mi cuenta'}
          className="flex items-center gap-3 px-2 py-2 min-h-[46px] rounded-[15px] hover:bg-surface/70 transition-colors"
        >
          <span className="w-9 h-9 rounded-full bg-[#FFF0C1] text-[#4D4332] font-bold text-[13px] flex items-center justify-center shrink-0">
            {initials}
          </span>
          <span className="gk-rail-text min-w-0 flex-1 overflow-hidden">
            <strong className="block text-[14px] font-semibold text-text-1 truncate leading-tight">
              {usuario?.nombre || 'Mi cuenta'}
            </strong>
            <small className="block text-[12px] text-text-2 truncate">Mi cuenta</small>
          </span>
        </Link>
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
function SidebarPinIcon({ className }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="18" height="18" rx="3" /><path d="M9 3v18" /></svg>;
}
