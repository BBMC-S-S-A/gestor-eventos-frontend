/* src/pages/events/workspace/comercial/BoletasBeneficiosSection.jsx
 * Zona 2 consolidada: Boletas (con diseño visual y MCP), Lo que incluye y Promociones y cupones. */
import { useState, useEffect, lazy, Suspense } from 'react';
import { useSearchParams } from 'react-router-dom';
import GLoader from '../../../../components/ui/GLoader.jsx';

const TicketsTab         = lazy(() => import('../../tabs/TicketsTab.jsx'));
const DerechosTab        = lazy(() => import('../../tabs/DerechosTab.jsx'));
const PromocionesSection = lazy(() => import('./PromocionesSection.jsx'));

const SUBVISTAS = [
  { id: 'boletas',     label: 'Boletas y diseño',      desc: 'Tipos de entrada, precios, cupos y estudio visual con QR y MCP' },
  { id: 'derechos',    label: 'Lo que incluye',        desc: 'Kits, almuerzos, manillas y beneficios entregables por boleta' },
  { id: 'promociones', label: 'Promociones y cupones', desc: 'Códigos de descuento, preventas y bonos por porcentaje o monto' },
];

export default function BoletasBeneficiosSection({
  evento,
  soyOwner = false,
  permisos = [],
  vistaInicial = null,
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const mandaTodo = soyOwner || (permisos || []).includes('*');
  const puedeBoletas = mandaTodo || (permisos || []).includes('gestionar_tickets');
  const puedePromos  = mandaTodo || (permisos || []).includes('gestionar_descuentos');

  const disponibles = SUBVISTAS.filter((v) => {
    if (v.id === 'promociones') return puedePromos;
    return puedeBoletas;
  });

  const subParam = searchParams.get('sub') || vistaInicial || '';
  const inicial = disponibles.some((v) => v.id === subParam)
    ? subParam
    : (disponibles[0]?.id || 'boletas');

  const [vista, setVista] = useState(inicial);

  useEffect(() => {
    if (subParam && disponibles.some((v) => v.id === subParam)) {
      setVista(subParam);
    }
  }, [subParam, disponibles.length]);

  const cambiarVista = (id) => {
    setVista(id);
    const next = new URLSearchParams(searchParams);
    next.set('s', 'comercial');
    next.set('t', 'boletas');
    if (id === 'boletas') next.delete('sub');
    else next.set('sub', id);
    setSearchParams(next, { replace: true });
  };

  const actual = disponibles.find((v) => v.id === vista) || disponibles[0];

  if (!actual) {
    return (
      <div className="gk-sheet p-6 text-center text-text-2 text-[15px]">
        No tienes permisos asignados para gestionar boletas o promociones en este evento.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="gk-sheet p-4 sm:p-5 flex items-center justify-between gap-4 flex-wrap">
        <div className="min-w-0">
          <p className="gk-eyebrow">ZONA 2 · BOLETAS Y BENEFICIOS</p>
          <p className="text-[14.5px] text-text-2 mt-0.5">{actual.desc}</p>
        </div>
        {disponibles.length > 1 && (
          <div className="inline-flex items-center gap-1.5 rounded-full bg-surface-2/85 border border-border p-1 flex-wrap">
            {disponibles.map((item) => {
              const activa = actual.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => cambiarVista(item.id)}
                  className={`px-4 py-1.5 rounded-full text-[14px] font-semibold transition-all ${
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
        )}
      </div>

      <Suspense fallback={<GLoader message="Cargando boletas..." />}>
        {actual.id === 'boletas'     && <TicketsTab evento={evento} />}
        {actual.id === 'derechos'    && <DerechosTab evento={evento} />}
        {actual.id === 'promociones' && <PromocionesSection evento={evento} />}
      </Suspense>
    </div>
  );
}
