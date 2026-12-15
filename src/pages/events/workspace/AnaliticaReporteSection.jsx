/* src/pages/events/workspace/AnaliticaReporteSection.jsx
 * Vista unificada de Zona 1: Analítica general, Reporte imprimible PDF e Ingresos por hora. */
import { useState, useEffect, lazy, Suspense } from 'react';
import { useSearchParams } from 'react-router-dom';
import GLoader from '../../../components/ui/GLoader.jsx';

const AnalyticsTab           = lazy(() => import('../tabs/AnalyticsTab.jsx'));
const ReporteTab             = lazy(() => import('../tabs/ReporteTab.jsx'));
const IngresosPorHoraSection = lazy(() => import('./asistentes/IngresosPorHoraSection.jsx'));

const SUBVISTAS = [
  { id: 'analitica', label: 'Analítica general',  desc: 'Ventas, tráfico, conversión y fuentes de visita' },
  { id: 'reporte',   label: 'Reporte imprimible', desc: 'Resumen ejecutivo listo para exportar a PDF' },
  { id: 'porhora',   label: 'Ingresos por hora',  desc: 'Curva real de accesos en puerta hora a hora' },
];

export default function AnaliticaReporteSection({
  evento,
  soyOwner = false,
  permisos = [],
  vistaInicial = null,
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const mandaTodo = soyOwner || (permisos || []).includes('*');
  const puedeAnalitica = mandaTodo || (permisos || []).includes('ver_analytics');
  const puedePorHora   = puedeAnalitica || (permisos || []).includes('ver_clientes');

  const disponibles = SUBVISTAS.filter((v) => {
    if (v.id === 'porhora') return puedePorHora;
    return puedeAnalitica;
  });

  const subParam = searchParams.get('sub') || vistaInicial || '';
  const inicial = disponibles.some((v) => v.id === subParam)
    ? subParam
    : (disponibles[0]?.id || 'analitica');

  const [vista, setVista] = useState(inicial);

  useEffect(() => {
    if (subParam && disponibles.some((v) => v.id === subParam)) {
      setVista(subParam);
    }
  }, [subParam, disponibles.length]);

  const cambiarVista = (id) => {
    setVista(id);
    const next = new URLSearchParams(searchParams);
    next.set('s', 'resumen');
    next.set('t', 'analytics');
    if (id === 'analitica') next.delete('sub');
    else next.set('sub', id);
    setSearchParams(next, { replace: true });
  };

  const actual = disponibles.find((v) => v.id === vista) || disponibles[0];

  if (!actual) {
    return (
      <div className="gk-sheet p-6 text-center text-text-2 text-[15px]">
        No tienes permisos asignados para consultar analítica o ingresos por hora en este evento.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="gk-sheet p-4 sm:p-5 flex items-center justify-between gap-4 flex-wrap">
        <div className="min-w-0">
          <p className="gk-eyebrow">ZONA 1 · MEDICIÓN DEL EVENTO</p>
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

      <Suspense fallback={<GLoader message="Cargando medición..." />}>
        {actual.id === 'analitica' && <AnalyticsTab evento={evento} />}
        {actual.id === 'reporte'   && <ReporteTab evento={evento} />}
        {actual.id === 'porhora'   && <IngresosPorHoraSection evento={evento} />}
      </Suspense>
    </div>
  );
}
