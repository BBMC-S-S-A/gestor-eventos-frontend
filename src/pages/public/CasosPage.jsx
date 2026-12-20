import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { eventosApi } from '../../api/eventos.js';
import { combinarCasosDestacados } from '../../data/casosDestacadosCatalogo.js';
import { valorDeCifra, fmtFecha } from '../../lib/casoExito.js';
import { useI18n } from '../../context/I18nContext.jsx';
import CadenaEslabones from './landing/CadenaEslabones.jsx';
import CadenaSerpiente from './landing/CadenaSerpiente.jsx';

/* Eventos destacados — la vitrina de eventos hechos en GESTEK.

   La misma cadena de «Cómo funciona»: cada evento es un eslabón, con su
   tarjeta a un lado. Al pasar el cursor (o con el foco) la tarjeta se abre en
   una vista previa de la página del evento: portada, cifras y el botón para
   entrar. El último eslabón invita a cotizar: el próximo puede ser el tuyo.
   Sólo cifras agregadas y anónimas; nada personal ni del organizador. */

export default function CasosPage() {
  const { t } = useI18n();
  const [casos, setCasos] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    document.title = 'Eventos destacados | GESTEK';
    let vivo = true;
    eventosApi.casosPublicos()
      .then(d => { if (vivo) setCasos(combinarCasosDestacados(d?.casos || [])); })
      /* si el backend no responde mostramos igual el catálogo oficial curado */
      .catch(() => { if (vivo) setCasos(combinarCasosDestacados([])); });
    return () => { vivo = false; };
  }, []);

  const pasos = casos ? [
    ...casos.map((c, i) => ({ n: String(i + 1).padStart(2, '0'), caso: c })),
    { n: String(casos.length + 1).padStart(2, '0'), cierre: true },
  ] : [];

  return (
    <main className="px-4 sm:px-6 lg:px-10 py-12 sm:py-20 max-w-[1440px] mx-auto">
      <header className="text-center max-w-3xl mx-auto mb-14">
        <p className="text-sm uppercase tracking-widest text-primary-light font-semibold mb-4">{t('Eventos destacados')}</p>
        <h1 className="text-4xl sm:text-5xl font-bold font-display tracking-tight text-text-1 leading-tight">
          {t('Los mejores eventos se promocionan solos.')}
        </h1>
        <p className="mt-4 text-base sm:text-lg text-text-2">
          {t('Eventos reales que se organizaron de punta a punta en GESTEK. Cada uno es un eslabón de la cadena: pasa el cursor para ver cómo se vivió por dentro.')}
        </p>
      </header>

      {error && <p className="text-danger text-sm text-center">{error}</p>}
      {!casos && !error && <div className="mx-auto max-w-xl h-72 rounded-3xl bg-surface/40 animate-pulse" />}
      {/* Escritorio: el camino en serpiente con los eslabones de «Cómo
          funciona». Móvil: la misma cadena, recta, con las tarjetas al lado. */}
      {casos && (
        <div className="hidden md:block">
          <CadenaSerpiente casos={casos} />
        </div>
      )}
      {casos && (
        <div className="md:hidden">
          <CadenaEslabones pasos={pasos}>
            {(paso) => (paso.cierre ? <TarjetaCierre /> : <TarjetaDestacado c={paso.caso} n={paso.n} />)}
          </CadenaEslabones>
        </div>
      )}
    </main>
  );
}

/* La tarjeta de un evento. Compacta mientras se recorre la cadena; al pasar
   el cursor o enfocarla se abre la vista previa de su página. */
function TarjetaDestacado({ c, n }) {
  const { t } = useI18n();
  const [abierta, setAbierta] = useState(false);
  const lugar = c.ciudad || c.location_nombre;
  return (
    <div
      onMouseEnter={() => setAbierta(true)} onMouseLeave={() => setAbierta(false)}
      onFocus={() => setAbierta(true)} onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setAbierta(false); }}
      data-destacado={c.slug}
      className={`rounded-3xl border overflow-hidden transition-all duration-500 ${abierta ? 'border-primary/50 bg-surface/80 shadow-[0_30px_80px_rgba(0,0,0,.45)]' : 'border-border bg-surface/40'}`}
    >
      {/* La portada aparece al abrirse: la vista previa de la página. */}
      <div className={`relative overflow-hidden transition-all duration-500 ${abierta ? 'max-h-[320px]' : 'max-h-0'}`}>
        <div className="flex items-center gap-1.5 px-4 py-2 border-b border-border bg-surface-2/60">
          <span className="w-2.5 h-2.5 rounded-full bg-[#ff5f57]" /><span className="w-2.5 h-2.5 rounded-full bg-[#febc2e]" /><span className="w-2.5 h-2.5 rounded-full bg-[#28c840]" />
          <span className="ml-2 text-[11px] text-text-3 truncate">gestek · /casos/{c.slug}</span>
        </div>
        <div className="relative aspect-[16/7] bg-surface-2">
          {c.cover_url && <img src={c.cover_url} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
          <p className="absolute left-5 bottom-4 text-[11px] uppercase tracking-widest text-primary-light font-semibold">{t('Evento destacado')}</p>
        </div>
      </div>

      <div className="p-6 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <span className="lg:hidden inline-block text-xs font-mono text-primary tracking-widest mb-2">{n}</span>
            <p className="text-xs text-text-3 mb-1">{[c.categoria, lugar].filter(Boolean).join(' · ')}</p>
            <h2 className="text-xl sm:text-2xl font-bold font-display text-text-1 leading-snug">{c.titulo}</h2>
            <p className="text-sm text-text-3 mt-1">{fmtFecha(c.fecha_inicio)}</p>
          </div>
          <span className="hidden lg:inline-flex items-center px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-xs font-semibold text-primary tracking-wider uppercase whitespace-nowrap flex-shrink-0">
            {t('Destacado')}
          </span>
        </div>
        <div className="grid grid-cols-3 gap-3 mt-5">
          {(c.cifras || []).slice(0, 3).map(x => (
            <div key={x.etiqueta}>
              <p className="text-lg sm:text-xl font-bold text-primary leading-none">{valorDeCifra(x)}</p>
              <p className="text-[11px] text-text-3 mt-1 leading-tight">{x.etiqueta}</p>
            </div>
          ))}
        </div>
        <Link to={`/casos/${c.slug}`}
          className={`mt-5 inline-flex items-center gap-1 rounded-full text-sm font-semibold px-4 py-2 transition-all ${abierta ? 'bg-primary text-black' : 'border border-border text-text-1 hover:border-primary/40'}`}>
          {t('Ver cómo se vivió')}
        </Link>
      </div>
    </div>
  );
}

/* El último eslabón: el próximo evento destacado puede ser el tuyo. */
function TarjetaCierre() {
  const { t } = useI18n();
  return (
    <Link to="/cotizar" className="block rounded-3xl border border-primary/30 bg-primary/5 hover:bg-primary/10 transition-colors p-6 sm:p-7">
      <p className="text-xs uppercase tracking-widest text-primary font-semibold">{t('El próximo eslabón')}</p>
      <p className="text-xl sm:text-2xl font-bold font-display text-text-1 mt-2 leading-snug">{t('Tu evento puede ser el siguiente destacado')}</p>
      <p className="text-sm text-text-2 mt-2">{t('Organízalo en GESTEK y deja que hable por sí solo.')}</p>
      <p className="text-sm text-primary font-semibold mt-3">{t('Cotiza tu evento')}</p>
    </Link>
  );
}
