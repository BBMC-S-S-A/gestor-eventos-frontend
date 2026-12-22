/* src/pages/events/workspace/equipo/EquipoVacantesSection.jsx
 * Zona 6 · Fusión de Equipo y roles + Vacantes en una sola pantalla operativa,
 * incluyendo resumen de métricas acumuladas por operador (escaneos, reingresos, entregas). */
import { useEffect, useState } from 'react';
import EquipoTab from '../../tabs/EquipoTab.jsx';
import VacantesTab from '../../tabs/VacantesTab.jsx';
import { trazabilidadApi } from '../../../../api/trazabilidad.js';

export default function EquipoVacantesSection({
  evento,
  soyOwner = false,
  permisos = [],
  vistaInicial = null,
}) {
  const puede = (p) => soyOwner || permisos.includes('*') || permisos.includes(p);
  const puedeEquipo = puede('gestionar_roles') || puede('invitar_staff') || puede('remover_miembros');
  const puedeVacantes = puede('editar_evento') || puede('gestionar_vacantes');

  const [vista, setVista] = useState(() => {
    if (vistaInicial === 'vacantes' && puedeVacantes) return 'vacantes';
    if (puedeEquipo) return 'equipo';
    if (puedeVacantes) return 'vacantes';
    return 'metricas';
  });
  const [rankingStaff, setRankingStaff] = useState([]);

  useEffect(() => {
    if (!evento?.id) return undefined;
    let vivo = true;
    trazabilidadApi.rankingsEnVivo(evento.id)
      .then((d) => { if (vivo) setRankingStaff(d?.ranking_staff || []); })
      /* backend sin tabla de trazabilidad todavía */
      .catch(() => {});
    return () => { vivo = false; };
  }, [evento?.id]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 bg-surface-2 border border-border rounded-2xl p-1 max-w-full overflow-x-auto no-scrollbar">
          {puedeEquipo && (
            <button
              type="button"
              onClick={() => setVista('equipo')}
              className={`shrink-0 px-3.5 py-1.5 rounded-xl text-[14px] font-medium transition-all ${
                vista === 'equipo' ? 'bg-surface text-text-1 shadow-sm font-semibold' : 'text-text-2 hover:text-text-1'
              }`}
            >
              Equipo y roles
            </button>
          )}
          {puedeVacantes && (
            <button
              type="button"
              onClick={() => setVista('vacantes')}
              className={`shrink-0 px-3.5 py-1.5 rounded-xl text-[14px] font-medium transition-all ${
                vista === 'vacantes' ? 'bg-surface text-text-1 shadow-sm font-semibold' : 'text-text-2 hover:text-text-1'
              }`}
            >
              Vacantes
            </button>
          )}
          <button
            type="button"
            onClick={() => setVista('metricas')}
            className={`shrink-0 px-3.5 py-1.5 rounded-xl text-[14px] font-medium transition-all ${
              vista === 'metricas' ? 'bg-surface text-text-1 shadow-sm font-semibold' : 'text-text-2 hover:text-text-1'
            }`}
          >
            Productividad por operador ({rankingStaff.length})
          </button>
        </div>
      </div>

      {vista === 'equipo' && puedeEquipo && (
        <EquipoTab
          evento={evento}
          soyOwner={soyOwner}
          puedeInvitar={puede('invitar_staff')}
          puedeRoles={puede('gestionar_roles')}
          puedeRemover={puede('remover_miembros')}
        />
      )}

      {vista === 'vacantes' && puedeVacantes && (
        <VacantesTab evento={evento} soyOwner={soyOwner} puedeGestionar={puedeVacantes} />
      )}

      {vista === 'metricas' && (
        <div className="rounded-[24px] border border-border bg-surface/90 p-5 space-y-4">
          <div>
            <h3 className="text-[17px] font-bold text-text-1">Métricas acumuladas por operador</h3>
            <p className="text-[13.5px] text-text-2">
              Escaneos de puerta, reingresos, entregas de suministros y puntos gestionados por cada persona del equipo.
            </p>
          </div>

          {rankingStaff.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border bg-surface-2/40 px-4 py-6 text-center text-[14px] text-text-2">
              Aún no hay actividad registrada por operadores en este evento.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[14px]">
                <thead>
                  <tr className="border-b border-border text-[12px] uppercase tracking-wider text-text-3">
                    <th className="py-2.5 pr-3">Operador</th>
                    <th className="py-2.5 px-3 text-right">Escaneos</th>
                    <th className="py-2.5 px-3 text-right">Reingresos</th>
                    <th className="py-2.5 px-3 text-right">Entregas</th>
                    <th className="py-2.5 px-3 text-right">Puntos</th>
                    <th className="py-2.5 pl-3 text-right">Total acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {rankingStaff.map((op, i) => (
                    <tr key={op.operador_id || i} className="hover:bg-surface-2/45">
                      <td className="py-2.5 pr-3 font-semibold text-text-1">{op.nombre || 'Operador'}</td>
                      <td className="py-2.5 px-3 text-right font-mono">{op.escaneos ?? 0}</td>
                      <td className="py-2.5 px-3 text-right font-mono">{op.reingresos ?? 0}</td>
                      <td className="py-2.5 px-3 text-right font-mono">{op.entregas ?? 0}</td>
                      <td className="py-2.5 px-3 text-right font-mono">{op.puntos_otorgados ?? 0}</td>
                      <td className="py-2.5 pl-3 text-right font-mono font-bold text-text-1">{op.total_acciones ?? 0}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
