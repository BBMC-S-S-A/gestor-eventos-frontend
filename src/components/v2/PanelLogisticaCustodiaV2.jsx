import { useEffect, useState } from 'react';
import { operacionApi } from '../../api/operacion.js';

/* Panel de Logística y Custodia Electrónica v2 (Fase E):
   1. Lotes y entregas nominales de almuerzos y suministros (delegado a Staff logístico).
   2. Enrolamiento de equipos Gestek, último latido IP/GPS opt-in y bloqueo remoto. */

export default function PanelLogisticaCustodiaV2({ eventoId }) {
  const [suministros, setSuministros] = useState([]);
  const [activos, setActivos] = useState([]);
  const [suministroActivo, setSuministroActivo] = useState('');
  const [entregas, setEntregas] = useState([]);
  const [receptorNombre, setReceptorNombre] = useState('');
  const [receptorCodigoQr, setReceptorCodigoQr] = useState('');
  const [cantidadEntrega, setCantidadEntrega] = useState(1);
  const [recargaCantidad, setRecargaCantidad] = useState(25);
  const [tokenRecienEnrolado, setTokenRecienEnrolado] = useState('');
  const [aviso, setAviso] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const cargarTodo = async () => {
    if (!eventoId) return;
    try {
      const [sRes, aRes] = await Promise.all([
        operacionApi.listarSuministros(eventoId).catch(() => ({ suministros: [] })),
        operacionApi.listarActivos(eventoId).catch(() => ({ activos: [] })),
      ]);
      const listaSum = sRes?.suministros || [];
      setSuministros(listaSum);
      setActivos(aRes?.activos || []);
      if (!suministroActivo && listaSum[0]?.id) {
        setSuministroActivo(listaSum[0].id);
      }
    } catch (e) {
      setErrorMsg(e.message || 'No se pudo cargar operación.');
    }
  };

  useEffect(() => {
    cargarTodo();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventoId]);

  useEffect(() => {
    if (!eventoId || !suministroActivo) return;
    operacionApi.listarEntregasSuministro(eventoId, suministroActivo)
      .then((res) => setEntregas(res?.entregas || []))
      .catch(() => setEntregas([]));
  }, [eventoId, suministroActivo]);

  const registrarEntrega = async (e) => {
    e.preventDefault();
    if (!suministroActivo || !receptorNombre.trim()) return;
    setErrorMsg('');
    setAviso('');
    try {
      await operacionApi.registrarEntregaNominal(eventoId, suministroActivo, {
        receptor_nombre: receptorNombre.trim(),
        receptor_codigo_qr: receptorCodigoQr.trim() || undefined,
        cantidad: Number(cantidadEntrega) || 1,
        evitar_duplicado: true,
      });
      setReceptorNombre('');
      setReceptorCodigoQr('');
      setAviso('Entrega nominal registrada.');
      cargarTodo();
      const res = await operacionApi.listarEntregasSuministro(eventoId, suministroActivo);
      setEntregas(res?.entregas || []);
    } catch (err) {
      setErrorMsg(err.message || 'No se pudo registrar la entrega.');
    }
  };

  const ingresarLote = async () => {
    if (!suministroActivo) return;
    setErrorMsg('');
    setAviso('');
    try {
      await operacionApi.ingresarLoteSuministro(eventoId, suministroActivo, {
        cantidad: Number(recargaCantidad) || 10,
        nota: 'Ingreso de lote adicional',
      });
      setAviso(`Lote incrementado en ${recargaCantidad} unidades.`);
      cargarTodo();
    } catch (err) {
      setErrorMsg(err.message || 'No se pudo ingresar el lote.');
    }
  };

  const enrolar = async (activoId, gpsOptIn) => {
    setErrorMsg('');
    setAviso('');
    try {
      const res = await operacionApi.enrolarDispositivo(eventoId, activoId, { gps_opt_in: gpsOptIn });
      setTokenRecienEnrolado(res.device_token || '');
      setAviso('Equipo enrolado. Copia el token ahora para configurarlo en el dispositivo.');
      cargarTodo();
    } catch (err) {
      setErrorMsg(err.message || 'No se pudo enrolar el equipo.');
    }
  };

  const alternarBloqueo = async (activo) => {
    setErrorMsg('');
    setAviso('');
    const nuevoEstado = !activo.bloqueado_remoto;
    try {
      await operacionApi.bloquearDispositivo(eventoId, activo.id, {
        bloqueado: nuevoEstado,
        motivo: nuevoEstado ? 'Bloqueo preventivo desde coordinación' : null,
      });
      setAviso(nuevoEstado ? `Bloqueo remoto activado en ${activo.serial || activo.codigo_serie}.` : `Bloqueo remoto levantado.`);
      cargarTodo();
    } catch (err) {
      setErrorMsg(err.message || 'No se pudo actualizar el bloqueo remoto.');
    }
  };

  return (
    <div className="space-y-6">
      {errorMsg && <p className="text-xs text-danger font-medium">{errorMsg}</p>}
      {aviso && <p className="text-xs text-success font-medium">{aviso}</p>}

      {/* Bloque 1: Lotes y entregas nominales */}
      <section className="rounded-3xl border border-border bg-surface p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-text-1">Almuerzos y suministros nominales</h3>
            <p className="text-xs text-text-2 mt-0.5">
              Control de lotes ingresados y entregas nominales por persona o QR sin duplicados.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <select
              value={suministroActivo}
              onChange={(e) => setSuministroActivo(e.target.value)}
              className="input text-sm"
            >
              {suministros.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre} ({s.cantidad_entregada} de {s.cantidad_total} {s.unidad})
                </option>
              ))}
            </select>
            <input
              type="number"
              min={1}
              value={recargaCantidad}
              onChange={(e) => setRecargaCantidad(e.target.value)}
              className="input w-20 text-sm"
            />
            <button type="button" onClick={ingresarLote} className="btn-secondary btn-sm">
              Sumar lote
            </button>
          </div>
        </div>

        <form onSubmit={registrarEntrega} className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <input
            type="text"
            value={receptorNombre}
            onChange={(e) => setReceptorNombre(e.target.value)}
            placeholder="Nombre de quien recibe"
            className="input sm:col-span-2 text-sm"
          />
          <input
            type="text"
            value={receptorCodigoQr}
            onChange={(e) => setReceptorCodigoQr(e.target.value)}
            placeholder="Código QR opcional"
            className="input text-sm uppercase"
          />
          <div className="flex gap-2">
            <input
              type="number"
              min={1}
              value={cantidadEntrega}
              onChange={(e) => setCantidadEntrega(e.target.value)}
              className="input w-16 text-sm"
            />
            <button type="submit" className="btn-gradient btn-sm flex-1">Entregar</button>
          </div>
        </form>

        <div className="space-y-2 max-h-48 overflow-y-auto">
          {entregas.map((ent) => (
            <div key={ent.id} className="flex items-center justify-between rounded-xl border border-border bg-surface-2 px-3.5 py-2 text-xs">
              <span className="font-medium text-text-1">
                {ent.receptor_nombre}
                {ent.receptor_codigo_qr ? ` (${ent.receptor_codigo_qr})` : ''}
              </span>
              <span className="text-text-2">Cantidad: {ent.cantidad}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Bloque 2: Custodia electrónica de equipos */}
      <section className="rounded-3xl border border-border bg-surface p-6 space-y-4">
        <div>
          <h3 className="text-lg font-bold text-text-1">Custodia electrónica de equipos</h3>
          <p className="text-xs text-text-2 mt-0.5">
            Enrolamiento Gestek, último latido IP con GPS opt-in y bloqueo remoto inmediato.
          </p>
        </div>

        {tokenRecienEnrolado && (
          <div className="rounded-2xl border border-primary/40 bg-primary/5 p-3 text-xs space-y-1">
            <p className="font-semibold text-text-1">Token de dispositivo enrolado (guárdalo ahora):</p>
            <code className="block font-mono text-primary break-all">{tokenRecienEnrolado}</code>
          </div>
        )}

        <div className="space-y-3">
          {activos.map((a) => (
            <div key={a.id} className="rounded-2xl border border-border bg-surface-2 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold text-text-1">{a.codigo_serie || a.serial}</span>
                  <span className="text-sm font-semibold text-text-1">{a.nombre}</span>
                  {a.bloqueado_remoto && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-danger/15 text-danger">
                      Bloqueado remoto
                    </span>
                  )}
                </div>
                <p className="text-xs text-text-2">
                  Estado: {a.estado}
                  {a.custodio_nombre ? ` · Custodio: ${a.custodio_nombre}` : ''}
                  {a.ultima_ip ? ` · IP: ${a.ultima_ip}` : ''}
                  {a.ultimo_nivel_bateria != null ? ` · Batería: ${a.ultimo_nivel_bateria}%` : ''}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {!a.enrolado ? (
                  <>
                    <button type="button" onClick={() => enrolar(a.id, false)} className="btn-secondary btn-sm">
                      Enrolar (solo IP)
                    </button>
                    <button type="button" onClick={() => enrolar(a.id, true)} className="btn-secondary btn-sm">
                      Enrolar con GPS opt-in
                    </button>
                  </>
                ) : (
                  <button type="button" onClick={() => alternarBloqueo(a)} className="btn-secondary btn-sm">
                    {a.bloqueado_remoto ? 'Desbloquear equipo' : 'Bloquear remoto'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
