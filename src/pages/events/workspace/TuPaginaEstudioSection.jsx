/* src/pages/events/workspace/TuPaginaEstudioSection.jsx
 * Estudio marca blanca unificado de Zona 1: Landing, Marca blanca, Publicación y embeds, y SEO. */
import { useState, useEffect, lazy, Suspense } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import GLoader from '../../../components/ui/GLoader.jsx';

const PaginaPublicaTab   = lazy(() => import('../tabs/PaginaPublicaTab.jsx'));
const WhiteLabelSection  = lazy(() => import('./WhiteLabelSection.jsx'));
const PublicacionSection = lazy(() => import('./PublicacionSection.jsx'));
const SeoSection         = lazy(() => import('./comercial/SeoSection.jsx'));

const SUBVISTAS = [
  { id: 'landing',     label: 'Landing y vista previa', desc: 'Edita bloques, orden visual y prueba tu sitio público en vivo' },
  { id: 'marca',       label: 'Marca blanca',           desc: 'Logo, colores, tipografía y dominio propio de este evento' },
  { id: 'publicacion', label: 'Publicación y embeds',   desc: 'Enlace público, sitio externo y bloques incrustables' },
  { id: 'seo',         label: 'SEO y metadatos',        desc: 'Título en buscadores, descripción e imagen al compartir' },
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
    <div className="space-y-5">
      <div className="gk-sheet p-4 sm:p-5 space-y-3.5">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div className="min-w-0">
            <p className="gk-eyebrow">ESTUDIO MARCA BLANCA DEL EVENTO</p>
            <p className="text-[14.5px] text-text-2 mt-0.5">{actual.desc}</p>
          </div>
          <Link
            to="/ajustes"
            className="text-[13px] font-medium text-text-2 hover:text-text-1 underline-offset-4 hover:underline shrink-0"
          >
            Editar marca global de mi cuenta
          </Link>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap pt-1">
          {SUBVISTAS.map((item) => {
            const activa = actual.id === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => cambiarVista(item.id)}
                className={`px-4 py-2 rounded-full text-[14px] font-semibold transition-all ${
                  activa
                    ? 'bg-[#141417] text-white dark:bg-[#FFDB65] dark:text-[#141417] shadow-sm'
                    : 'bg-surface-2/80 text-text-2 hover:text-text-1 border border-border'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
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
