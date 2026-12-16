/* src/pages/events/workspace/asistentes/GestionIngresoSection.jsx
 * Zona 5 · Gestión de ingreso diferenciada por rol:
 *   - Administrador / Organizador: abre en el Tablero en vivo de concurrencia,
 *     puertas activas y trazabilidad auditable por operador (escaneos, reingresos, entregas).
 *   - Staff de puerta: abre directo en el Escáner enfocado en Entrada, Salida,
 *     Reingreso y Actividad, con sub-vista Flujo por hora y lectura Web NFC. */
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import CheckinTab from '../../tabs/CheckinTab.jsx';
import IngresosPorHoraSection from './IngresosPorHoraSection.jsx';
import { trazabilidadApi } from '../../../../api/trazabilidad.js';
import { useAsistenciaEnVivo } from '../../../../hooks/useAsistenciaEnVivo.js';
import GestekEstadoAnimado from '../../../../components/ui/GestekEstadoAnimado.jsx';

export default function GestionIngresoSection({
  evento,
  miRolId = null,
  miUserId = null,
  permisos = [],
  soyOwner = false,
}) {
  const esAdmin = soyOwner || permisos.includes('*') || permisos.includes('editar_evento') || permisos.includes('ver_analytics');
  const puedeEscanear = esAdmin || permisos.includes('checkin') || permisos.includes('entregar');
  const puedePorHora = esAdmin || permisos.includes('ver_clientes') || permisos.includes('checkin');

  const [vista, setVista] = useState(() => (esAdmin ? 'tablero' : 'escaner'));
  const [traza, setTraza] = useState(null);
  const [cargandoTraza, setCargandoTraza] = useState(false);

  const asistencia = useAsistenciaEnVivo(evento?.id);
  const puertas = Array.isArray(evento?.page_json?.accesos) ? evento.page_json.accesos : [];

  const cargarTrazabilidad = useCallback(async () => {
    if (!evento?.id) return;
    setCargandoTraza(true);
    try {
      const data = await trazabilidadApi.rankingsEnVivo(evento.id);
      setTraza(data);
    } catch {
      /* backend antiguo sin tabla de trazabilidad */
      setTraza(null);
    } finally {
      setCargandoTraza(false);
    }
  }, [evento?.id]);

  useEffect(() => {
    if (vista === 'tablero') cargarTrazabilidad();
  }, [vista, cargarTrazabilidad]);

  const resumen = traza?.resumen || {};
  const rankingStaff = Array.isArray(traza?.ranking_staff) ? traza.ranking_staff : [];

  return (
    <div className="space-y-5">
      {/* Barra superior de sub-vistas + enlace directo al modo Staff /puerta */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 bg-surface-2 border border-border rounded-2xl p-1 max-w-full overflow-x-auto no-scrollbar">
          {esAdmin && (
            <button
              type="button"
              onClick={() => setVista('tablero')}
              className={`shrink-0 px-3.5 py-1.5 rounded-xl text-[14px] font-medium transition-all ${
                vista === 'tablero' ? 'bg-surface text-text-1 shadow-sm font-semibold' : 'text-text-2 hover:text-text-1'
              }`}
            >
              Tablero en vivo
            </button>
          )}
          {puedeEscanear && (
            <button
              type="button"
              onClick={() => setVista('escaner')}
              className={`shrink-0 px-3.5 py-1.5 rounded-xl text-[14px] font-medium transition-all ${
                vista === 'escaner' ? 'bg-surface text-text-1 shadow-sm font-semibold' : 'text-text-2 hover:text-text-1'
              }`}
            >
              Escáner de puerta
            </button>
          )}
          {puedePorHora && (
            <button
              type="button"
              onClick={() => setVista('porhora')}
              className={`shrink-0 px-3.5 py-1.5 rounded-xl text-[14px] font-medium transition-all ${
                vista === 'porhora' ? 'bg-surface text-text-1 shadow-sm font-semibold' : 'text-text-2 hover:text-text-1'
              }`}
            >
              Flujo por hora
            </button>
          )}
        </div>

        {evento?.slug && (
          <Link
            to={`/e/${evento.slug}/puerta`}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-surface-2 hover:bg-surface-3 px-4 py-2 text-[13.5px] font-semibold text-text-1 transition-colors"
          >
            Abrir modo móvil para Staff de puerta
          </Link>
        )}
      </div>

      {/* Vista 1: Tablero de Administrador con concurrencia, puertas y trazabilidad por operador */}
      {vista === 'tablero' && esAdmin && (
        <div className="space-y-5 animate-[fadeUp_0.25s_ease_both]">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <KpiIngreso
              titulo="Dentro ahora"
              valor={asistencia?.adentro ?? 0}
              detalle={`De ${asistencia?.total ?? 0} boletas válidas`}
              acento
            />
            <KpiIngreso
              titulo="Escaneos totales"
              valor={resumen.total_escaneos ?? asistencia?.entraron ?? 0}
              detalle="Entradas validadas en puerta"
            />
            <KpiIngreso
              titulo="Reingresos"
              valor={resumen.total_reingresos ?? 0}
              detalle="Salidas y reingresos registrados"
            />
            <KpiIngreso
              titulo="Puertas activas"
              valor={puertas.length}
              detalle="Configuradas en Recinto y aforo"
            />
          </div>

          {/* Trazabilidad auditable por operador de staff */}
          <div className="rounded-[24px] border border-border bg-surface/90 p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-[17px] font-bold text-text-1">Trazabilidad por operador de ingreso</h3>
                <p className="text-[13.5px] text-text-2">
                  Cada escaneo, reingreso y entrega queda asociado automáticamente a quien lo ejecutó.
                </p>
              </div>
              <button
                type="button"
                onClick={cargarTrazabilidad}
                disabled={cargandoTraza}
                className="rounded-full border border-border bg-surface-2 hover:bg-surface-3 px-3.5 py-1.5 text-[13px] font-semibold text-text-1"
              >
                {cargandoTraza ? 'Actualizando...' : 'Actualizar ahora'}
              </button>
            </div>

            {cargandoTraza && !traza ? (
              <div className="py-8 flex flex-col items-center gap-2 text-[13.5px] text-text-2">
                <GestekEstadoAnimado estado="cargando" size={38} />
                <span>Cargando actividad por operador...</span>
              </div>
            ) : rankingStaff.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-border bg-surface-2/40 px-4 py-6 text-center text-[14px] text-text-2">
                Aún no hay escaneos registrados en puerta. Cuando el staff escanee QR o manillas NFC aparecerán aquí sus métricas.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[14px]">
                  <thead>
                    <tr className="border-b border-border text-[12px] uppercase tracking-wider text-text-3">
                      <th className="py-2.5 pr-3">Operador</th>
                      <th className="py-2.5 px-3 text-right">Escaneos</th>
                      <th className="py-2.5 px-3 text-right">Reingresos</th>
                      <th className="py-2.5 px-3 text-right">Entregas</th>
                      <th className="py-2.5 pl-3 text-right">Acciones totales</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/70">
                    {rankingStaff.map((op, i) => (
                      <tr key={op.operador_id || i} className="hover:bg-surface-2/45">
                        <td className="py-2.5 pr-3 font-semibold text-text-1">
                          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-surface-2 text-[12px] font-bold text-text-2 mr-2">
                            {i + 1}
                          </span>
                          {op.nombre || 'Operador'}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono">{op.escaneos ?? 0}</td>
                        <td className="py-2.5 px-3 text-right font-mono">{op.reingresos ?? 0}</td>
                        <td className="py-2.5 px-3 text-right font-mono">{op.entregas ?? 0}</td>
                        <td className="py-2.5 pl-3 text-right font-mono font-bold text-text-1">{op.total_acciones ?? 0}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Vista 2: Escáner enfocado solo en Entrada, Salida, Reingreso y Actividad */}
      {vista === 'escaner' && puedeEscanear && (
        <CheckinTab
          evento={evento}
          miRolId={miRolId}
          miUserId={miUserId}
          permisos={permisos}
          soyOwner={soyOwner}
          soloPuerta
        />
      )}

      {/* Vista 3: Flujo por hora (compartida por Admin y Staff de puerta) */}
      {vista === 'porhora' && puedePorHora && (
        <IngresosPorHoraSection evento={evento} />
      )}
    </div>
  );
}

function KpiIngreso({ titulo, valor, detalle, acento = false }) {
  return (
    <div className={`rounded-[22px] border p-4 space-y-1 ${acento ? 'border-[#D6A526]/50 bg-[#FFDB65]/10' : 'border-border bg-surface/90'}`}>
      <p className="text-[12px] font-bold uppercase tracking-wider text-text-3">{titulo}</p>
      <p className="text-[28px] font-bold font-display text-text-1 leading-tight">{valor}</p>
      <p className="text-[12.5px] text-text-2">{detalle}</p>
    </div>
  );
}
