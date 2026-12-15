/* src/features/operacion/OperacionStaffSection.jsx — Centro de Operación de campo (TR05, TR06, TR09).
 * Custodia de activos por serial, distribución de suministros por sector y cierre con pendientes. */

import { useState, useEffect, useCallback } from 'react';
import { operacionApi } from '../../api/operacion.js';
import { useToast } from '../../context/ToastContext.jsx';
import GLoader from '../../components/ui/GLoader.jsx';
import { descargarCsv } from '../../lib/exportarCsv.js';

export default function OperacionStaffSection({ evento }) {
  const { success, error } = useToast();
  const [activos, setActivos] = useState(null);
  const [suministros, setSuministros] = useState([]);
  const [cierre, setCierre] = useState(null);

  const [activoForm, setActivoForm] = useState({ serial: '', nombre: '', categoria: 'Radio', sector: '' });
  const [custodioPorId, setCustodioPorId] = useState({});
  const [sumForm, setSumForm] = useState({ nombre: '', sector: '', cantidad_total: '', unidad: 'almuerzos' });

  const cargar = useCallback(async () => {
    try {
      const [a, s, c] = await Promise.all([
        operacionApi.listarActivos(evento.id).catch(() => { /* tabla aún no migrada */ return { activos: [] }; }),
        operacionApi.listarSuministros(evento.id).catch(() => { /* tabla aún no migrada */ return { suministros: [] }; }),
        operacionApi.resumenCierre(evento.id).catch(() => { /* tabla aún no migrada */ return null; }),
      ]);
      setActivos(a.activos || []);
      setSuministros(s.suministros || []);
      setCierre(c);
    } catch {
      /* si falla la red se mantiene estado actual */
      setActivos([]);
    }
  }, [evento.id]);

  useEffect(() => { cargar(); }, [cargar]);

  const agregarActivo = async (e) => {
    e.preventDefault();
    try {
      await operacionApi.registrarActivo(evento.id, activoForm);
      setActivoForm({ serial: '', nombre: '', categoria: 'Radio', sector: '' });
      await cargar();
      success('Activo registrado en inventario.');
    } catch (err) {
      error(err?.response?.data?.error || 'No se pudo registrar el activo.');
    }
  };

  const prestar = async (activoId) => {
    const custodio = (custodioPorId[activoId] || '').trim();
    if (!custodio) { error('Escribe el nombre del custodio.'); return; }
    try {
      await operacionApi.prestarActivo(evento.id, activoId, { custodio_nombre: custodio });
      setCustodioPorId((m) => ({ ...m, [activoId]: '' }));
      await cargar();
      success('Custodia asignada.');
    } catch (err) {
      error(err?.response?.data?.error || 'No se pudo prestar el activo.');
    }
  };

  const devolver = async (activoId, conNovedad = false) => {
    try {
      await operacionApi.devolverActivo(evento.id, activoId, {
        con_novedad: conNovedad,
        nota_novedad: conNovedad ? 'Reportado con novedad en cierre' : null,
      });
      await cargar();
      success(conNovedad ? 'Devolución registrada con novedad.' : 'Activo devuelto correctamente.');
    } catch (err) {
      error(err?.response?.data?.error || 'No se pudo registrar la devolución.');
    }
  };

  const agregarSuministro = async (e) => {
    e.preventDefault();
    try {
      await operacionApi.crearSuministro(evento.id, {
        ...sumForm,
        cantidad_total: Number(sumForm.cantidad_total),
      });
      setSumForm({ nombre: '', sector: '', cantidad_total: '', unidad: 'almuerzos' });
      await cargar();
      success('Lote de suministro creado.');
    } catch (err) {
      error(err?.response?.data?.error || 'No se pudo crear el suministro.');
    }
  };

  const entregarLote = async (suministroId, cantidad) => {
    try {
      await operacionApi.entregarSuministro(evento.id, suministroId, cantidad);
      await cargar();
      success(`Entrega de ${cantidad} registrada.`);
    } catch (err) {
      error(err?.response?.data?.error || 'No se pudo registrar la entrega.');
    }
  };

  const exportarCierreCsv = () => {
    const filas = [
      ...(activos || []).map((a) => ({
        tipo: 'Activo',
        codigo: a.serial || a.codigo_serie || '',
        nombre: a.nombre,
        sector: a.sector || '',
        estado: a.estado,
        detalle: a.custodio_nombre ? `Custodio: ${a.custodio_nombre}` : (a.nota_novedad || 'En bodega'),
      })),
      ...(suministros || []).map((s) => ({
        tipo: 'Suministro',
        codigo: s.unidad || 'lote',
        nombre: s.nombre,
        sector: s.sector || '',
        estado: Number(s.cantidad_entregada || 0) >= Number(s.cantidad_total || 0) ? 'completado' : 'abierto',
        detalle: `${s.cantidad_entregada || 0} / ${s.cantidad_total || 0} ${s.unidad || ''}`,
      })),
    ];
    descargarCsv(`cierre-operacion-${evento.slug || evento.id}.csv`, [
      { key: 'tipo', label: 'Tipo' },
      { key: 'codigo', label: 'Serial / Unidad' },
      { key: 'nombre', label: 'Nombre' },
      { key: 'sector', label: 'Sector' },
      { key: 'estado', label: 'Estado' },
      { key: 'detalle', label: 'Detalle / Custodio' },
    ], filas);
    success('Reporte de cierre operativo exportado en CSV.');
  };

  if (activos === null) return <GLoader message="Cargando operación de campo…" />;

  return (
    <div className="space-y-6">
      {/* Banner de cierre operativo con pendientes (TR09) */}
      {cierre && (
        <div className={`cristal-surface p-5 flex items-center justify-between gap-3 flex-wrap border-2 ${
          cierre.listo_para_cerrar ? 'border-[#14644E]/40' : 'border-[#9D3432]/40'
        }`}>
          <div>
            <span className={`inline-block rounded-full px-3 py-1 text-[12px] font-semibold text-white ${
              cierre.listo_para_cerrar ? 'bg-[#14644E]' : 'bg-[#9D3432]'
            }`}>
              {cierre.listo_para_cerrar ? 'Operación lista para cierre' : 'Cierre con pendientes'}
            </span>
            <p className="mt-1.5 text-[14px] text-text-2">
              Activos registrados: <b>{cierre.total_activos}</b> · Sin devolver: <b>{cierre.activos_sin_devolver}</b> · Con novedad: <b>{cierre.activos_con_novedad}</b> · Lotes de suministro abiertos: <b>{cierre.suministros_abiertos}</b>
            </p>
          </div>
          <button
            type="button"
            onClick={exportarCierreCsv}
            className="btn-secondary btn-sm"
          >
            Exportar cierre CSV
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        {/* Custodia de activos por serial (TR05) */}
        <section className="cristal-surface p-5 space-y-4">
          <div>
            <h2 className="text-lg font-bold">Custodia de activos por serial</h2>
            <p className="text-[13px] text-text-2">Registra radios, lectores, datáfonos o cámaras y controla quién responde por cada serial.</p>
          </div>

          <form onSubmit={agregarActivo} className="grid grid-cols-2 gap-2.5">
            <input
              required
              value={activoForm.serial}
              onChange={(e) => setActivoForm((f) => ({ ...f, serial: e.target.value.toUpperCase() }))}
              placeholder="Serial (RAD-042)"
              className="cristal-field border border-border-1 bg-surface px-3 py-2 font-mono text-[13px]"
            />
            <input
              required
              value={activoForm.nombre}
              onChange={(e) => setActivoForm((f) => ({ ...f, nombre: e.target.value }))}
              placeholder="Equipo (Radio Motorola)"
              className="cristal-field border border-border-1 bg-surface px-3 py-2 text-[13px]"
            />
            <input
              value={activoForm.sector}
              onChange={(e) => setActivoForm((f) => ({ ...f, sector: e.target.value }))}
              placeholder="Sector (Puerta Norte)"
              className="cristal-field border border-border-1 bg-surface px-3 py-2 text-[13px]"
            />
            <button type="submit" className="cristal-touch cristal-press rounded-2xl bg-[#141417] text-white text-[13px] font-semibold">
              + Registrar serial
            </button>
          </form>

          <div className="space-y-2.5">
            {activos.length === 0 ? (
              <p className="text-[13px] text-text-2 text-center py-4">Sin activos serializados todavía.</p>
            ) : activos.map((a) => (
              <div key={a.id} className="rounded-2xl border border-border-1 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-[12px] font-bold rounded bg-surface-2 px-2 py-0.5 mr-2">{a.serial}</span>
                    <span className="font-semibold text-[14px]">{a.nombre}</span>
                  </div>
                  <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${
                    a.estado === 'prestado' ? 'bg-[#FFDB65]/40 text-[#141417]' : a.estado === 'novedad' ? 'bg-[#9D3432]/15 text-[#9D3432]' : 'bg-[#14644E]/15 text-[#14644E]'
                  }`}>
                    {a.estado}
                  </span>
                </div>

                {a.estado === 'prestado' ? (
                  <div className="flex items-center justify-between gap-2 flex-wrap text-[13px]">
                    <span className="text-text-2">Custodio: <b>{a.custodio_nombre}</b></span>
                    <div className="flex gap-1.5">
                      <button type="button" onClick={() => devolver(a.id, false)} className="rounded-xl bg-[#14644E] text-white px-3 py-1.5 text-[12px] font-semibold">
                        Recibir devuelto
                      </button>
                      <button type="button" onClick={() => devolver(a.id, true)} className="rounded-xl border border-[#9D3432]/40 text-[#9D3432] px-3 py-1.5 text-[12px] font-semibold">
                        Novedad
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      value={custodioPorId[a.id] || ''}
                      onChange={(e) => setCustodioPorId((m) => ({ ...m, [a.id]: e.target.value }))}
                      placeholder="Nombre del custodio para asignar"
                      className="cristal-field flex-1 border border-border-1 bg-surface px-3 py-1.5 text-[13px]"
                    />
                    <button type="button" onClick={() => prestar(a.id)} className="rounded-xl bg-[#141417] text-white px-3.5 py-1.5 text-[12px] font-semibold">
                      Prestar
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Suministros por sector (TR06) */}
        <section className="cristal-surface p-5 space-y-4">
          <div>
            <h2 className="text-lg font-bold">Suministros por sector</h2>
            <p className="text-[13px] text-text-2">Controla entregas por lote (almuerzos, hidratación, manillas de montaje) por sector.</p>
          </div>

          <form onSubmit={agregarSuministro} className="grid grid-cols-2 gap-2.5">
            <input
              required
              value={sumForm.nombre}
              onChange={(e) => setSumForm((f) => ({ ...f, nombre: e.target.value }))}
              placeholder="Lote (Almuerzos staff)"
              className="cristal-field border border-border-1 bg-surface px-3 py-2 text-[13px]"
            />
            <input
              required
              value={sumForm.sector}
              onChange={(e) => setSumForm((f) => ({ ...f, sector: e.target.value }))}
              placeholder="Sector (Tarima / Norte)"
              className="cristal-field border border-border-1 bg-surface px-3 py-2 text-[13px]"
            />
            <input
              required
              type="number"
              min="1"
              value={sumForm.cantidad_total}
              onChange={(e) => setSumForm((f) => ({ ...f, cantidad_total: e.target.value }))}
              placeholder="Cantidad total (ej. 100)"
              className="cristal-field border border-border-1 bg-surface px-3 py-2 text-[13px]"
            />
            <button type="submit" className="cristal-touch cristal-press rounded-2xl bg-[#FFDB65] text-[#141417] text-[13px] font-bold">
              + Crear lote
            </button>
          </form>

          <div className="space-y-2.5">
            {suministros.length === 0 ? (
              <p className="text-[13px] text-text-2 text-center py-4">Sin lotes de suministro registrados.</p>
            ) : suministros.map((s) => {
              const pct = Math.min(100, Math.round((Number(s.cantidad_entregada || 0) / Math.max(1, Number(s.cantidad_total || 1))) * 100));
              const restantes = Math.max(0, Number(s.cantidad_total) - Number(s.cantidad_entregada || 0));
              return (
                <div key={s.id} className="rounded-2xl border border-border-1 p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-[14px]">{s.nombre}</div>
                      <div className="text-[12px] text-text-2">Sector {s.sector} · {s.cantidad_entregada} / {s.cantidad_total} {s.unidad}</div>
                    </div>
                    {restantes > 0 && (
                      <div className="flex gap-1.5">
                        <button type="button" onClick={() => entregarLote(s.id, Math.min(10, restantes))} className="rounded-xl bg-[#141417] text-white px-3 py-1.5 text-[12px] font-semibold">
                          +{Math.min(10, restantes)}
                        </button>
                        <button type="button" onClick={() => entregarLote(s.id, restantes)} className="rounded-xl border border-border-1 px-3 py-1.5 text-[12px] font-semibold">
                          Completar
                        </button>
                      </div>
                    )}
                  </div>
                  <div className="h-2 w-full rounded-full bg-surface-2 overflow-hidden">
                    <div className="h-full bg-[#14644E] transition-all" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
