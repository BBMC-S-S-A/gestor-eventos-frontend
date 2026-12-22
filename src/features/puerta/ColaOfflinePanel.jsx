/* src/features/puerta/ColaOfflinePanel.jsx — Gestor real de cola offline en /e/:slug/puerta.
 *
 * Guarda lecturas en cola local por evento (con `operation_id`, `puerta` y `secuencia`),
 * sincroniza contra `POST /eventos/:id/acceso/sincronizar` al recuperar señal y resalta
 * conflictos 409 (doble uso en dos puertas offline) para revisión del jefe de puerta. */

import { useState, useEffect } from 'react';
import client from '../../api/client.js';
import { useToast } from '../../context/ToastContext.jsx';

const CLAVE = (eventoId) => `gestek:puerta:cola:${eventoId}`;

function leerCola(eventoId) {
  try {
    const raw = localStorage.getItem(CLAVE(eventoId));
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export default function ColaOfflinePanel({ evento }) {
  const { success, error } = useToast();
  const [cola, setCola] = useState(() => leerCola(evento.id));
  const [codigo, setCodigo] = useState('');
  const [puerta, setPuerta] = useState('Puerta Norte');
  const [sincronizando, setSincronizando] = useState(false);

  const persistir = (next) => {
    setCola(next);
    try {
      localStorage.setItem(CLAVE(evento.id), JSON.stringify(next));
    } catch { /* almacenamiento lleno o modo privado */ }
  };

  useEffect(() => { setCola(leerCola(evento.id)); }, [evento.id]);

  const encolarLocal = (e) => {
    e.preventDefault();
    const cod = codigo.trim().toUpperCase();
    if (!cod) return;
    const item = {
      operation_id: `off-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      codigo: cod,
      tipo: 'entrada',
      puerta: puerta.trim() || 'Principal',
      secuencia: cola.length + 1,
      offline_at: new Date().toISOString(),
      estado: 'pendiente',
      detalle: null,
    };
    persistir([item, ...cola]);
    setCodigo('');
    success(`Lectura ${cod} guardada en cola local.`);
  };

  const sincronizar = async () => {
    const pendientes = cola.filter((c) => c.estado === 'pendiente');
    if (pendientes.length === 0) {
      success('No hay lecturas pendientes por sincronizar.');
      return;
    }
    setSincronizando(true);
    try {
      const res = await client.post(`/eventos/${evento.id}/acceso/sincronizar`, {
        dispositivo_id: 'puerta-web',
        movimientos: pendientes,
      });
      const mapa = new Map((res.data?.resultados || []).map((r) => [r.operation_id, r]));
      const actualizada = cola.map((item) => {
        const r = mapa.get(item.operation_id);
        if (!r) return item;
        return { ...item, estado: r.estado, detalle: r.error || 'Sincronizado' };
      });
      persistir(actualizada);
      success(`Sincronizados: ${res.data?.confirmados || 0} · Conflictos: ${res.data?.conflictos || 0}`);
    } catch (err) {
      error(err?.response?.data?.error || 'Sin conexión con el servidor; la cola sigue segura en el dispositivo.');
    } finally {
      setSincronizando(false);
    }
  };

  const pendientesCount = cola.filter((c) => c.estado === 'pendiente').length;
  const conflictosCount = cola.filter((c) => c.estado === 'conflicto').length;

  return (
    <div className="space-y-5">
      <div className="cristal-surface p-5 flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-xl font-bold">Cola sin conexión y reconciliación</h2>
          <p className="text-[13px] text-text-2">
            Pendientes: <b>{pendientesCount}</b> · Conflictos 409: <b className={conflictosCount ? 'text-[#9D3432] dark:text-[#FCA5A5]' : ''}>{conflictosCount}</b> · Total en dispositivo: <b>{cola.length}</b>
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button
            type="button"
            onClick={sincronizar}
            disabled={sincronizando || pendientesCount === 0}
            className="cristal-touch cristal-press rounded-2xl bg-[#14644E] text-white px-4 py-2 text-[13px] font-semibold disabled:opacity-50"
          >
            {sincronizando ? 'Sincronizando…' : `Sincronizar ahora (${pendientesCount})`}
          </button>
          {cola.length > 0 && (
            <button
              type="button"
              onClick={() => persistir(cola.filter((c) => c.estado === 'pendiente' || c.estado === 'conflicto'))}
              className="cristal-touch rounded-2xl border border-border-1 px-3.5 py-2 text-[13px] font-medium"
            >
              Limpiar confirmados
            </button>
          )}
        </div>
      </div>

      {/* Captura manual offline */}
      <form onSubmit={encolarLocal} className="cristal-surface p-5 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <input
          required
          value={codigo}
          onChange={(e) => setCodigo(e.target.value.toUpperCase())}
          placeholder="Código de boleta offline (ej. MESA-04)"
          className="cristal-field border border-border-1 bg-surface px-3.5 py-2 font-mono text-[14px]"
        />
        <input
          value={puerta}
          onChange={(e) => setPuerta(e.target.value)}
          placeholder="Puerta (ej. Puerta Norte)"
          className="cristal-field border border-border-1 bg-surface px-3.5 py-2 text-[14px]"
        />
        <button type="submit" className="cristal-touch cristal-press rounded-2xl bg-[#141417] text-white dark:bg-[#FFDB65] dark:text-[#141417] text-[14px] font-semibold">
          Guardar lectura en cola local
        </button>
      </form>

      {/* Lista de lecturas en cola */}
      <div className="cristal-surface p-5 space-y-2.5">
        {cola.length === 0 ? (
          <p className="text-[13px] text-text-2 text-center py-4">No hay lecturas en cola local.</p>
        ) : cola.map((item) => (
          <div key={item.operation_id} className="rounded-2xl border border-border-1 p-3.5 flex items-center justify-between gap-3 flex-wrap">
            <div>
              <div className="font-mono font-bold text-[14px]">{item.codigo}</div>
              <div className="text-[12px] text-text-2">
                {item.puerta} · #{item.secuencia} · {new Date(item.offline_at).toLocaleTimeString('es-CO')}
                {item.detalle ? ` · ${item.detalle}` : ''}
              </div>
            </div>
            <span className={`rounded-full px-3 py-1 text-[12px] font-semibold ${
              item.estado === 'confirmado' || item.estado === 'idempotente'
                ? 'bg-[#14644E]/15 text-[#14644E] dark:text-[#6EE7B7]'
                : item.estado === 'conflicto'
                  ? 'bg-[#9D3432]/15 text-[#9D3432] dark:text-[#FCA5A5]'
                  : 'bg-[#FFDB65]/40 text-[#141417]'
            }`}>
              {item.estado}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
