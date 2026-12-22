/* src/components/ui/MobileBottomNav.jsx — Barra inferior móvil Cristal A (≤ 900px).
 * Máximo 4 destinos principales + botón "Más" que abre el panel lateral/menú.
 * Objetivos táctiles ≥ 44px y tipografía legible ≥ 12px. */

import { Link } from 'react-router-dom';

function IconoNav({ name, active }) {
  const cls = `w-5 h-5 ${active ? 'stroke-[2.2]' : 'stroke-[1.7]'}`;
  switch (name) {
    case 'home':
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M3 10.5L12 3l9 7.5V20a1 1 0 01-1 1h-5v-6H9v6H4a1 1 0 01-1-1v-9.5z" /></svg>;
    case 'calendar':
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3" y="5" width="18" height="16" rx="3" /><path strokeLinecap="round" d="M16 3v4M8 3v4M3 10h18" /></svg>;
    case 'compass':
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="9" /><path strokeLinecap="round" strokeLinejoin="round" d="M15.5 8.5l-2 5-5 2 2-5 5-2z" /></svg>;
    case 'ticket':
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M4 7a2 2 0 012-2h12a2 2 0 012 2v3a2 2 0 100 4v3a2 2 0 01-2 2H6a2 2 0 01-2-2v-3a2 2 0 100-4V7z" /></svg>;
    case 'qr':
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><path strokeLinecap="round" d="M14 14h3v3h-3zM18 18h3v3h-3zM18 14h3M14 18v3" /></svg>;
    case 'users':
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="9" cy="8" r="3.5" /><path strokeLinecap="round" d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" /><circle cx="17" cy="9" r="2.5" /><path strokeLinecap="round" d="M17 14c2.2 0 4 1.8 4 4" /></svg>;
    case 'gauge':
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" d="M4 16a8 8 0 1116 0" /><path strokeLinecap="round" d="M12 16l4-5" /></svg>;
    case 'flame':
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M12 3c2 3 5 5.5 5 9.5a5 5 0 11-10 0c0-2 .8-3.8 2-5.2.3 1.5 1.2 2.2 2 2.2-.3-2.5.3-4.7 1-6.5z" /></svg>;
    case 'cash':
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor"><rect x="2.5" y="6" width="19" height="12" rx="2.5" /><circle cx="12" cy="12" r="2.5" /></svg>;
    case 'trophy':
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M8 4h8v5a4 4 0 01-8 0V4zM8 6H5a2 2 0 002 4h1M16 6h3a2 2 0 01-2 4h-1M12 13v5M8 20h8" /></svg>;
    case 'store':
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M3 9l1.5-5h15L21 9M4 9v10a1 1 0 001 1h14a1 1 0 001-1V9M9 20v-6h6v6" /></svg>;
    case 'map':
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" d="M9 4l-6 2v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14" /></svg>;
    default:
      return <svg className={cls} viewBox="0 0 24 24" fill="none" stroke="currentColor"><circle cx="12" cy="12" r="8" /></svg>;
  }
}

export default function MobileBottomNav({
  items = [],
  activeId = null,
  onSelect = null,
  onMore = null,
  moreLabel = 'Más',
}) {
  const visibles = items.slice(0, 4);

  return (
    <nav
      aria-label="Navegación móvil"
      className="cristal-bottom-nav cristal-glass border-t border-border-1 px-2 pt-1.5"
      data-testid="mobile-bottom-nav"
    >
      <div className="mx-auto flex max-w-lg items-center justify-around gap-1">
        {visibles.map((item) => {
          const active = activeId === item.id;
          const baseCls = `cristal-touch cristal-press flex flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-1.5 py-1 text-[12px] font-medium leading-tight ${
            active
              ? 'bg-accent/20 text-text-1 font-semibold'
              : 'text-text-2 hover:text-text-1'
          }`;

          if (item.to && !onSelect) {
            return (
              <Link key={item.id} to={item.to} className={baseCls} aria-current={active ? 'page' : undefined}>
                <IconoNav name={item.icon} active={active} />
                <span className="truncate max-w-[72px]">{item.shortLabel || item.label}</span>
              </Link>
            );
          }

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect && onSelect(item)}
              className={baseCls}
              aria-current={active ? 'page' : undefined}
            >
              <IconoNav name={item.icon} active={active} />
              <span className="truncate max-w-[72px]">{item.shortLabel || item.label}</span>
            </button>
          );
        })}

        {onMore && (
          <button
            type="button"
            onClick={onMore}
            className="cristal-touch cristal-press flex flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-1.5 py-1 text-[12px] font-medium leading-tight text-text-2 hover:text-text-1"
            aria-label="Abrir más opciones"
          >
            <svg className="w-5 h-5 stroke-[1.8]" viewBox="0 0 24 24" fill="none" stroke="currentColor">
              <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
            </svg>
            <span>{moreLabel}</span>
          </button>
        )}
      </div>
    </nav>
  );
}
