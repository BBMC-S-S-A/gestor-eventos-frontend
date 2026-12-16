/* src/pages/events/workspace/TuPaginaEstudioSection.jsx
 * Estudio simplificado de Tu página: barra limpia única (Landing, Marca blanca, Publicación, SEO)
 * que deja el 100% del protagonismo a la vista previa y al editor sin cajas apiladas. */
import { useState, useEffect, lazy, Suspense } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import GLoader from '../../../components/ui/GLoader.jsx';

const PaginaPublicaTab   = lazy(() => import('../tabs/PaginaPublicaTab.jsx'));
const WhiteLabelSection  = lazy(() => import('./WhiteLabelSection.jsx'));
const PublicacionSection = lazy(() => import('./PublicacionSection.jsx'));
const SeoSection         = lazy(() => import('./comercial/SeoSection.jsx'));

const SUBVISTAS = [
  { id: 'landing',     label: 'Landing y editor' },
  { id: 'marca',       label: 'Marca blanca' },
  { id: 'publicacion', label: 'Publicación' },
  { id: 'seo',         label: 'SEO' },
];

export default function TuPaginaEstudioSection({
  evento,
  reload,
  puedePublicar = true,
  vistaInicial = null,
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const subParam = searchParams.get('sub') || vistaInicial || 'landing';
  const normalizada = subParam === 'whitelabel' ? 'marca' : subParam;
  const inicial = SUBVISTAS.some((v) => v.id === normalizada) ? normalizada : 'landing';

  const [vista, setVista] = useState(inicial);

  useEffect(() => {
    if (SUBVISTAS.some((v) => v.id === normalizada)) {
      setVista(normalizada);
    }
  }, [normalizada]);

  const cambiarVista = (id) => {
    setVista(id);
    const next = new URLSearchParams(searchParams);
    next.set('s', 'pagina');
    next.set('t', 'landing');
    if (id === 'landing') next.delete('sub');
    else next.set('sub', id);
    setSearchParams(next, { replace: true });
  };

  const actual = SUBVISTAS.find((v) => v.id === vista) || SUBVISTAS[0];

  return (
    <div className="space-y-4">
      {/* Navegación única y minimalista sin cajas redundantes */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-2/85 p-1 max-w-full overflow-x-auto no-scrollbar">
          {SUBVISTAS.map((item) => {
            const activa = actual.id === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => cambiarVista(item.id)}
                className={`shrink-0 px-4 py-1.5 rounded-full text-[14px] font-semibold transition-all ${
                  activa
                    ? 'bg-[#141417] text-white dark:bg-[#FFDB65] dark:text-[#141417] shadow-sm'
                    : 'text-text-2 hover:text-text-1'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <Link
          to="/ajustes"
          className="text-[13.5px] font-medium text-text-2 hover:text-text-1 transition-colors"
        >
          Marca global de mi cuenta
        </Link>
      </div>

      <Suspense fallback={<GLoader message="Cargando estudio web..." />}>
        {actual.id === 'landing'     && <PaginaPublicaTab evento={evento} puedePublicar={puedePublicar} />}
        {actual.id === 'marca'       && <WhiteLabelSection evento={evento} reload={reload} />}
        {actual.id === 'publicacion' && <PublicacionSection evento={evento} reload={reload} />}
        {actual.id === 'seo'         && <SeoSection evento={evento} />}
      </Suspense>
    </div>
  );
}
