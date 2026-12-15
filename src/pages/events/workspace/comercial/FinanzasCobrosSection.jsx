/* src/pages/events/workspace/comercial/FinanzasCobrosSection.jsx
 * Zona 2 consolidada: Dinero y conciliación, Facturación CSV y Pagos (Bre-B, Wompi, Mercado Pago). */
import { useState, useEffect, lazy, Suspense } from 'react';
import { useSearchParams } from 'react-router-dom';
import GLoader from '../../../../components/ui/GLoader.jsx';

const DineroSection      = lazy(() => import('./DineroSection.jsx'));
const FacturacionSection = lazy(() => import('./FacturacionSection.jsx'));
const PagosSection       = lazy(() => import('./PagosSection.jsx'));

const SUBVISTAS = [
  { id: 'dinero',      label: 'Dinero y saldo',    desc: 'Recaudo en vivo, cobrado, pendiente y devoluciones por localidad' },
  { id: 'facturacion', label: 'Facturación y CSV', desc: 'Detalle contable de ventas y exportación CSV lista para impuestos' },
  { id: 'pagos',       label: 'Pagos y pasarelas', desc: 'Llave Bre-B, Wompi, Mercado Pago y configuración de cobro' },
];

export default function FinanzasCobrosSection({
  evento,
  reload,
  soyOwner = false,
  permisos = [],
  vistaInicial = null,
}) {
  const [searchParams, setSearchParams] = useSearchParams();
  const mandaTodo = soyOwner || (permisos || []).includes('*');
  const puedeDinero = mandaTodo || (permisos || []).includes('ver_pagos');
  const puedePagos  = mandaTodo || (permisos || []).includes('editar_evento');
  const puedeFacturacion = puedeDinero || puedePagos;

  const disponibles = SUBVISTAS.filter((v) => {
    if (v.id === 'dinero') return puedeDinero;
    if (v.id === 'pagos') return puedePagos;
    return puedeFacturacion;
  });

  const subParam = searchParams.get('sub') || vistaInicial || '';
  const inicial = disponibles.some((v) => v.id === subParam)
    ? subParam
    : (disponibles[0]?.id || 'dinero');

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
    next.set('t', 'dinero');
    if (id === 'dinero') next.delete('sub');
    else next.set('sub', id);
    setSearchParams(next, { replace: true });
  };

  const actual = disponibles.find((v) => v.id === vista) || disponibles[0];

  if (!actual) {
    return (
      <div className="gk-sheet p-6 text-center text-text-2 text-[15px]">
        No tienes permisos asignados para consultar finanzas o pasarelas de cobro en este evento.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="gk-sheet p-4 sm:p-5 flex items-center justify-between gap-4 flex-wrap">
        <div className="min-w-0">
          <p className="gk-eyebrow">ZONA 2 · FINANZAS Y COBROS</p>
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

      <Suspense fallback={<GLoader message="Cargando finanzas..." />}>
        {actual.id === 'dinero'      && <DineroSection evento={evento} />}
        {actual.id === 'facturacion' && <FacturacionSection evento={evento} />}
        {actual.id === 'pagos'       && <PagosSection evento={evento} reload={reload} />}
      </Suspense>
    </div>
  );
}
