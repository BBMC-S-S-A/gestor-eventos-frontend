/* Branding del organizador en páginas públicas:
   colores, fondo, tipografía, radio de bordes, modo claro/oscuro,
   header con tagline + redes, y footer. */

import { t } from '../../lib/i18n.js';
import { botonDeMarca } from '../../lib/esquemaAnfitrion.js';
import { FORMA_LOGO } from '../../lib/temaPagina.js';
import { enlaceWeb, enlaceInstagram, imagenSegura } from '../../lib/enlaceSeguro.js';

const FONTS = {
  sans   : "'Inter', system-ui, sans-serif",
  display: "'Space Grotesk', 'Inter', sans-serif",
  serif  : "Georgia, 'Times New Roman', serif",
  mono   : "'JetBrains Mono', 'Fira Code', monospace",
};
const RADIUS = { none: '0px', sm: '6px', md: '12px', lg: '18px', xl: '26px' };

/* Estilos scoped para que el modo claro afecte de verdad a la página */
const STYLE_ID = 'gestek-brand-css';
const CSS = `
.brand-scope{transition:background .25s}
.brand-scope[style*="--brand-radius"] .rounded-2xl,
.brand-scope[style*="--brand-radius"] .rounded-3xl,
.brand-scope[style*="--brand-radius"] .rounded-xl,
.brand-scope[style*="--brand-radius"] .rounded-lg{border-radius:var(--brand-radius)!important}
.brand-scope[style*="--brand-radius"] .rounded-full{border-radius:9999px!important}
`;
function injectCss() {
  if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
  const el = document.createElement('style');
  el.id = STYLE_ID; el.textContent = CSS;
  document.head.appendChild(el);
}

export function BrandingProvider({ organizador, fondo, children }) {
  injectCss();
  const b = organizador?.branding || {};
  const primary = b.primary || '#3B82F6';
  const accent  = b.accent  || '#8B5CF6';
  const bg      = b.bg || '#070C18';
  const font    = FONTS[b.font] || null;
  const radius  = RADIUS[b.radius];
  const boton   = botonDeMarca(primary);

  return (
    <div
      className="brand-scope min-h-screen"
      style={{
        '--brand-primary': primary,
        '--brand-accent' : accent,
        '--brand-glow'   : `${primary}30`,
        /* El botón que lleva la marca: su fondo y el texto que se lee encima.
           Sin esto, un botón dorado con el texto claro de siempre queda
           ilegible; y un morado medio no se lee con ninguno de los dos. */
        '--brand-boton': boton.fondo || primary,
        '--brand-boton-texto': boton.texto,
        ...(radius ? { '--brand-radius': radius } : {}),
        background: bg,
        /* El fondo del TEMA (degradado, imagen, patrón…) pisa el de la marca. */
        ...(fondo || {}),
        ...(font ? { fontFamily: font } : {}),
      }}
    >
      {children}
    </div>
  );
}

/* Defensa en profundidad: los href salen de datos del organizador, así que
   pasan por el saneador aunque el backend ya los valide al guardar. Un valor
   que no sea http(s) no se pinta. */
function SocialLinks({ b }) {
  const web = enlaceWeb(b.web);
  const instagram = enlaceInstagram(b.instagram);
  const whatsapp = String(b.whatsapp || '').replace(/[^0-9]/g, '');
  const items = [
    web && { href: web, label: 'Sitio web', icon: 'M3.6 9h16.8M3.6 15h16.8M12 3a15 15 0 010 18M12 3a15 15 0 000 18M3 12a9 9 0 1018 0 9 9 0 00-18 0z' },
    instagram && { href: instagram, label: 'Instagram', icon: 'M7 2h10a5 5 0 015 5v10a5 5 0 01-5 5H7a5 5 0 01-5-5V7a5 5 0 015-5zm5 5a5 5 0 100 10 5 5 0 000-10zm5.5-.5h.01' },
    whatsapp && { href: `https://wa.me/${whatsapp}`, label: 'WhatsApp', icon: 'M12 2a10 10 0 00-8.7 15l-1.3 5 5.1-1.3A10 10 0 1012 2z' },
  ].filter(Boolean);
  if (!items.length) return null;
  return (
    <div className="flex items-center gap-2">
      {items.map((it, i) => (
        <a key={i} href={it.href} target="_blank" rel="noreferrer" title={it.label} data-fuera
           className="w-8 h-8 rounded-lg flex items-center justify-center border border-border
                      text-text-2 hover:text-text-1 hover:bg-surface-2 transition">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d={it.icon} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </a>
      ))}
    </div>
  );
}

export function BrandHeader({ organizador, size = 'sm', logoTema }) {
  if (!organizador) return null;
  const b = organizador.branding || {};
  const logo       = imagenSegura(organizador.empresa_logo_url);
  const plataforma = b.plataforma || organizador.empresa;
  const tagline    = b.tagline;
  if (!logo && !plataforma && !b.web && !b.instagram && !b.whatsapp) return null;

  /* Variante grande y centrada — usada como header principal de la página de evento */
  if (size === 'lg') {
    return (
      <div className="flex flex-col items-center text-center gap-3">
        {logo || logoTema?.imagen_url
          ? <img src={logoTema?.imagen_url || logo} alt={plataforma || ''}
                 className={logoTema ? `${FORMA_LOGO[logoTema.forma_encabezado] || 'rounded-2xl object-cover'} shadow-lg shadow-black/20` : 'w-20 h-20 sm:w-24 sm:h-24 rounded-2xl object-cover shadow-lg shadow-black/20'}
                 style={logoTema ? { width: logoTema.tamano_encabezado, height: logoTema.tamano_encabezado } : undefined} />
          : (
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl flex items-center justify-center text-white font-bold text-3xl shadow-lg shadow-black/20"
                 style={{ background: `linear-gradient(135deg, var(--brand-primary), var(--brand-accent))` }}>
              {plataforma?.charAt(0)?.toUpperCase() || 'O'}
            </div>
          )}
        {plataforma && (
          <div>
            <p className="text-[11px] uppercase tracking-widest text-text-3 font-semibold">{t('brand.presenta')}</p>
            <p className="text-2xl sm:text-3xl font-bold font-display text-text-1 tracking-tight mt-1">{plataforma}</p>
            {tagline && <p className="text-sm text-text-2 mt-1.5 max-w-md">{tagline}</p>}
          </div>
        )}
        <SocialLinks b={b} />
      </div>
    );
  }

  /* Variante compacta original — usada en barras secundarias */
  return (
    <div className="flex items-center gap-3 px-5 py-3 rounded-2xl border border-border
                    bg-surface/40 backdrop-blur-md w-fit">
      {logo
        ? <img src={logo} alt={plataforma || ''} className="w-10 h-10 rounded-lg object-cover" />
        : (
          <div className="w-10 h-10 rounded-lg flex items-center justify-center text-white font-bold text-base"
               style={{ background: `linear-gradient(135deg, var(--brand-primary), var(--brand-accent))` }}>
            {plataforma?.charAt(0)?.toUpperCase() || 'O'}
          </div>
        )}
      {plataforma && (
        <div className="mr-1">
          <p className="text-[10px] uppercase tracking-widest text-text-3 font-semibold leading-none">{t('brand.presenta')}</p>
          <p className="text-base font-bold text-text-1 leading-tight mt-0.5">{plataforma}</p>
          {tagline && <p className="text-xs text-text-2 leading-tight mt-0.5">{tagline}</p>}
        </div>
      )}
      <SocialLinks b={b} />
    </div>
  );
}

/* Redes del evento (bloque `redes` de la landing), en chips pequeños. */
export function RedesCompactas({ redes }) {
  const seguras = (redes || [])
    .map(r => ({ ...r, url: enlaceWeb(r?.url) }))
    .filter(r => r.url);
  if (!seguras.length) return null;
  return (
    <div className="flex flex-wrap items-center justify-center gap-1.5">
      {seguras.map((r, i) => (
        <a key={i} href={r.url} target="_blank" rel="noreferrer noopener" data-fuera
           className="px-2.5 py-1 rounded-full border border-border text-[11px] text-text-2 hover:text-text-1 hover:bg-surface-2 transition capitalize">
          {r.tipo === 'x' ? 'X' : r.tipo === 'custom' ? 'Enlace' : r.tipo}
        </a>
      ))}
    </div>
  );
}

export function PoweredBy({ organizador, sinFirma = false, alinea = 'text-center' }) {
  const b = organizador?.branding || {};
  /* Rework: sin planes. El White Label del evento decide si se muestra
     la marca GESTEK en el footer. */
  if (b.ocultar_marca || sinFirma) {
    return b.footer
      ? <p className={`text-xs text-text-3 mt-6 ${alinea}`}>{b.footer}</p>
      : null;
  }
  return (
    <p className={`text-xs text-text-3 mt-6 ${alinea}`}>
      {b.footer ? <span className="block mb-1">{b.footer}</span> : null}
      {/* Con aire alrededor: dentro de un párrafo, la caja del enlace medía
          15 px de alto. Es el pie —no es lo que más se pulsa— pero cuesta un
          `inline-block` y deja de ser imposible de acertar. */}
      Eventos gestionados con{' '}
      {/* `data-fuera`: lleva fuera del evento, así que en una pantalla del
          recinto se esconde. Ver `.pantalla-kiosco` en index.css. */}
      <a href="/" data-fuera className="inline-block py-2 sm:py-0 text-text-2 hover:text-text-1 underline">GESTEK</a>
    </p>
  );
}
