/* src/pages/events/workspace/espacio/RecintoMapaAforoSection.jsx
 * Zona 4 consolidada: Zonas, Mapa 2D/3D, Concurrencia en vivo, Puertas y accesos, y Puestos numerados. */
import { useState, useEffect, lazy, Suspense } from 'react';
import { useSearchParams } from 'react-router-dom';
import GLoader from '../../../../components/ui/GLoader.jsx';

const ZonasSection   = lazy(() => import('./ZonasSection.jsx'));
const MapaSection    = lazy(() => import('../MapaSection.jsx'));
const AforoSection   = lazy(() => import('../asistentes/AforoSection.jsx'));
const AccesosSection = lazy(() => import('../asistentes/AccesosSection.jsx'));
const PlanoTab       = lazy(() => import('../../tabs/PlanoTab.jsx'));

const SUBVISTAS = [
  { id: 'zonas',   label: 'Zonas del recinto',    desc: 'Crea y organiza las zonas, stands y salones base del evento' },
  { id: 'mapa',    label: 'Mapa 2D y 3D',         desc: 'Plano interactivo del recinto, pines y recorrido 3D' },
  { id: 'aforo',   label: 'Concurrencia en vivo', desc: 'Aforo exacto por zona en tiempo real y control de ocupación' },
  { id: 'accesos', label: 'Puertas y accesos',    desc: 'Asigna puertas, reglas por tipo de boleta y responsables' },
  { id: 'plano',   label: 'Puestos numerados',    desc: 'Sillas, mesas, palcos y localidades vendibles por puesto' },
];

export default function RecintoMapaAforoSection({
  evento,
  soyOwner = false,
  permisos = [],
  reload,
  vistaInicial = null,
  puedeLimpiar = undefined,
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const mandaTodo = soyOwner || (permisos || []).includes('*');
  const tiene = (p) => mandaTodo || (permisos || []).includes(p);

  const disponibles = SUBVISTAS.filter((v) => {
    if (v.id === 'zonas')   return tiene('gestionar_zonas') || tiene('checkin');
    if (v.id === 'mapa')    return tiene('gestionar_zonas') || tiene('editar_evento');
    if (v.id === 'aforo')   return tiene('checkin') || tiene('gestionar_zonas');
    if (v.id === 'accesos') return tiene('gestionar_accesos');
    if (v.id === 'plano')   return tiene('gestionar_tickets');
    return false;
  });

  const subParam = searchParams.get('sub') || vistaInicial || '';
  const inicial = disponibles.some((v) => v.id === subParam)
    ? subParam
    : (disponibles[0]?.id || 'zonas');

  const [vista, setVista] = useState(inicial);

  useEffect(() => {
    if (subParam && disponibles.some((v) => v.id === subParam)) {
      setVista(subParam);
    }
  }, [subParam, disponibles.length]);

  const cambiarVista = (id) => {
    setVista(id);
    const next = new URLSearchParams(searchParams);
    next.set('s', 'zonas');
    next.set('t', 'zonas');
    if (id === 'zonas') next.delete('sub');
    else next.set('sub', id);
    setSearchParams(next, { replace: true });
  };

  const actual = disponibles.find((v) => v.id === vista) || disponibles[0];
  const puedeLimpiarAforo = puedeLimpiar !== undefined ? puedeLimpiar : (tiene('gestionar_accesos') || tiene('gestionar_clientes'));

  if (!actual) {
    return (
      <div className="gk-sheet p-6 text-center text-text-2 text-[15px]">
        No tienes permisos asignados para gestionar el recinto, el mapa o los accesos en este evento.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="gk-sheet p-4 sm:p-5 space-y-3.5">
        <div className="min-w-0">
          <p className="gk-eyebrow">ZONA 4 · RECINTO, MAPA Y AFORO</p>
          <p className="text-[14.5px] text-text-2 mt-0.5">{actual.desc}</p>
        </div>

        {disponibles.length > 1 && (
          <div className="flex items-center gap-1.5 flex-wrap">
            {disponibles.map((item) => {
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
        )}
      </div>

      <Suspense fallback={<GLoader message="Cargando recinto..." />}>
        {actual.id === 'zonas'   && <ZonasSection evento={evento} soyOwner={soyOwner} permisos={permisos} reload={reload} />}
        {actual.id === 'mapa'    && <MapaSection evento={evento} />}
        {actual.id === 'aforo'   && <AforoSection evento={evento} soyOwner={soyOwner} puedeLimpiar={puedeLimpiarAforo} />}
        {actual.id === 'accesos' && <AccesosSection evento={evento} />}
        {actual.id === 'plano'   && <PlanoTab evento={evento} recargarEvento={reload} />}
      </Suspense>
    </div>
  );
}
