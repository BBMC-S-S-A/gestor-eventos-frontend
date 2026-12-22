/* src/features/torneos/JuradoArenaWorkspace.jsx — Shell profundo /e/:slug/jurado (TR07–TR08).
 * Llaves, Actas arbitrales versionadas con reclamos y entrega de premio con comprobante,
 * y Arena / pantalla pública con marcador independiente de la transmisión en vivo. */

import { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { operacionApi } from '../../api/operacion.js';
import { useToast } from '../../context/ToastContext.jsx';
import GLoader from '../../components/ui/GLoader.jsx';
import { descargarCsv } from '../../lib/exportarCsv.js';

const TorneoTab = lazy(() => import('../../pages/events/tabs/TorneoTab.jsx'));

export default function JuradoArenaWorkspace({ evento, vista = 'llaves', soyOwner = false }) {
  const { success, error } = useToast();
  const [actas, setActas] = useState([]);
  const [form, setForm] = useState({
    partido_id: '',
    equipo_a: '',
    equipo_b: '',
    marcador_a: 0,
    marcador_b: 0,
    ganador: '',
    observaciones: '',
  });
  const [streamUrl, setStreamUrl] = useState('');
  const [accionActa, setAccionActa] = useState(null); // { id, tipo: 'reclamo' | 'premio' }
  const [motivoReclamo, setMotivoReclamo] = useState('');
  const [premioForm, setPremioForm] = useState({ descripcion: '', comprobante: '' });

  const cargarActas = useCallback(async () => {
    try {
      const r = await operacionApi.listarActas(evento.id);
      setActas(r.actas || []);
    } catch {
      /* si aún no existe la tabla en un entorno viejo se muestra lista vacía */
      setActas([]);
    }
  }, [evento.id]);

  useEffect(() => {
    if (vista === 'actas' || vista === 'arena') cargarActas();
  }, [vista, cargarActas]);

  const firmarActa = async (e) => {
    e.preventDefault();
    try {
      await operacionApi.guardarActa(evento.id, form);
      setForm({ partido_id: '', equipo_a: '', equipo_b: '', marcador_a: 0, marcador_b: 0, ganador: '', observaciones: '' });
      await cargarActas();
      success('Acta arbitral versionada guardada.');
    } catch (err) {
      error(err?.response?.data?.error || 'No se pudo guardar el acta.');
    }
  };

  const impugnar = async (e) => {
    e.preventDefault();
    if (!accionActa?.id || !motivoReclamo.trim()) return;
    try {
      await operacionApi.reclamoActa(evento.id, accionActa.id, motivoReclamo.trim());
      setAccionActa(null);
      setMotivoReclamo('');
      await cargarActas();
      success('Reclamo registrado en auditoría.');
    } catch (err) {
      error(err?.response?.data?.error || 'No se pudo registrar el reclamo.');
    }
  };

  const entregarPremio = async (e) => {
    e.preventDefault();
    if (!accionActa?.id || !premioForm.descripcion.trim() || !premioForm.comprobante.trim()) return;
    try {
      await operacionApi.premioActa(evento.id, accionActa.id, {
        descripcion: premioForm.descripcion.trim(),
        comprobante: premioForm.comprobante.trim(),
      });
      setAccionActa(null);
      setPremioForm({ descripcion: '', comprobante: '' });
      await cargarActas();
      success('Premio y comprobante registrados.');
    } catch (err) {
      error(err?.response?.data?.error || 'No se pudo registrar la entrega del premio.');
    }
  };

  if (vista === 'llaves' || vista === 'marcador') {
    return (
      <Suspense fallback={<GLoader message="Cargando llaves del torneo…" />}>
        <TorneoTab evento={evento} soyOwner={soyOwner} />
      </Suspense>
    );
  }

  if (vista === 'actas') {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <form onSubmit={firmarActa} className="cristal-surface p-5 space-y-3">
          <h2 className="text-lg font-bold">Firmar acta arbitral (versionada)</h2>
          <p className="text-[13px] text-text-2">Si un partido ya tiene acta previa, guardar una nueva crea automáticamente la siguiente versión manteniendo el historial.</p>
          <input
            required
            value={form.partido_id}
            onChange={(e) => setForm((f) => ({ ...f, partido_id: e.target.value.toUpperCase() }))}
            placeholder="Código de partido (ej. FINAL-01)"
            className="cristal-field w-full border border-border-1 bg-surface px-3.5 py-2 font-mono text-[14px]"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <input value={form.equipo_a} onChange={(e) => setForm((f) => ({ ...f, equipo_a: e.target.value }))} placeholder="Equipo A" className="cristal-field border border-border-1 bg-surface px-3 py-2 text-[14px]" />
            <input value={form.equipo_b} onChange={(e) => setForm((f) => ({ ...f, equipo_b: e.target.value }))} placeholder="Equipo B" className="cristal-field border border-border-1 bg-surface px-3 py-2 text-[14px]" />
            <input type="number" min="0" value={form.marcador_a} onChange={(e) => setForm((f) => ({ ...f, marcador_a: e.target.value }))} placeholder="Marcador A" className="cristal-field border border-border-1 bg-surface px-3 py-2 text-[14px]" />
            <input type="number" min="0" value={form.marcador_b} onChange={(e) => setForm((f) => ({ ...f, marcador_b: e.target.value }))} placeholder="Marcador B" className="cristal-field border border-border-1 bg-surface px-3 py-2 text-[14px]" />
          </div>
          <input value={form.ganador} onChange={(e) => setForm((f) => ({ ...f, ganador: e.target.value }))} placeholder="Ganador oficial" className="cristal-field w-full border border-border-1 bg-surface px-3.5 py-2 text-[14px]" />
          <textarea value={form.observaciones} onChange={(e) => setForm((f) => ({ ...f, observaciones: e.target.value }))} rows={2} placeholder="Observaciones arbitrales" className="w-full rounded-2xl border border-border-1 bg-surface px-3.5 py-2 text-[14px]" />
          <button type="submit" className="cristal-touch cristal-press w-full rounded-2xl bg-[#141417] text-white dark:bg-[#FFDB65] dark:text-[#141417] py-2.5 text-[14px] font-semibold">
            Guardar y firmar acta
          </button>
        </form>

        <div className="cristal-surface p-5 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 className="text-lg font-bold">Historial de actas y premios ({actas.length})</h2>
            {actas.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  descargarCsv(`actas-torneo-${evento.slug || evento.id}.csv`, [
                    { key: 'partido_id', label: 'Partido' },
                    { key: 'version', label: 'Versión' },
                    { key: 'equipo_a', label: 'Equipo A' },
                    { key: 'marcador_a', label: 'Marcador A' },
                    { key: 'marcador_b', label: 'Marcador B' },
                    { key: 'equipo_b', label: 'Equipo B' },
                    { key: 'ganador', label: 'Ganador' },
                    { key: 'estado', label: 'Estado' },
                    { key: 'premio_descripcion', label: 'Premio' },
                    { key: 'premio_comprobante', label: 'Comprobante' },
                    { key: 'reclamo_motivo', label: 'Reclamo' },
                  ], actas);
                  success('Actas arbitrales exportadas en CSV.');
                }}
                className="btn-secondary btn-sm"
              >
                Exportar actas CSV
              </button>
            )}
          </div>
          {actas.length === 0 ? (
            <p className="text-[13px] text-text-2 py-4 text-center">Todavía no hay actas firmadas en este evento.</p>
          ) : actas.map((a) => (
            <div key={a.id} className="rounded-2xl border border-border-1 p-4 space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="font-bold text-[15px]">
                  {a.partido_id} <span className="font-mono text-[12px] text-text-2">v{a.version}</span>
                </div>
                <span className={`rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${
                  a.estado === 'impugnada'
                    ? 'bg-[#9D3432]/15 text-[#9D3432] dark:text-[#FCA5A5]'
                    : 'bg-[#14644E]/15 text-[#14644E] dark:text-[#6EE7B7]'
                }`}>
                  {a.estado}
                </span>
              </div>
              <div className="text-[14px]">
                {a.equipo_a || 'A'} <b>{a.marcador_a} : {a.marcador_b}</b> {a.equipo_b || 'B'}
                {a.ganador ? ` · Ganador: ${a.ganador}` : ''}
              </div>
              {a.reclamo_motivo && <p className="text-[12px] text-[#9D3432] dark:text-[#FCA5A5]">Reclamo: {a.reclamo_motivo}</p>}
              {a.premio_comprobante ? (
                <div className="rounded-xl bg-[#FFDB65]/30 px-3 py-2 text-[12px] font-semibold">
                  Premio entregado: {a.premio_descripcion} · Comprobante {a.premio_comprobante}
                </div>
              ) : (
                <div className="space-y-2 pt-1">
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setAccionActa({ id: a.id, tipo: 'premio' })}
                      className="rounded-xl bg-[#FFDB65] text-[#141417] px-3 py-1.5 text-[12px] font-bold"
                    >
                      Registrar premio
                    </button>
                    {a.estado !== 'impugnada' && (
                      <button
                        type="button"
                        onClick={() => setAccionActa({ id: a.id, tipo: 'reclamo' })}
                        className="rounded-xl border border-[#9D3432]/40 dark:border-[#FCA5A5]/45 text-[#9D3432] dark:text-[#FCA5A5] px-3 py-1.5 text-[12px] font-semibold"
                      >
                        Registrar reclamo
                      </button>
                    )}
                  </div>

                  {accionActa?.id === a.id && accionActa.tipo === 'reclamo' && (
                    <form onSubmit={impugnar} className="flex gap-2 pt-1">
                      <input
                        required
                        value={motivoReclamo}
                        onChange={(e) => setMotivoReclamo(e.target.value)}
                        placeholder="Motivo del reclamo"
                        className="cristal-field flex-1 border border-border-1 bg-surface px-3 py-1.5 text-[13px]"
                      />
                      <button type="submit" className="rounded-xl bg-[#9D3432] text-white px-3 py-1.5 text-[12px] font-semibold">Guardar</button>
                    </form>
                  )}

                  {accionActa?.id === a.id && accionActa.tipo === 'premio' && (
                    <form onSubmit={entregarPremio} className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                      <input
                        required
                        value={premioForm.descripcion}
                        onChange={(e) => setPremioForm((p) => ({ ...p, descripcion: e.target.value }))}
                        placeholder="Premio (ej. Trofeo + $2M)"
                        className="cristal-field border border-border-1 bg-surface px-3 py-1.5 text-[13px]"
                      />
                      <input
                        required
                        value={premioForm.comprobante}
                        onChange={(e) => setPremioForm((p) => ({ ...p, comprobante: e.target.value }))}
                        placeholder="Nº comprobante"
                        className="cristal-field border border-border-1 bg-surface px-3 py-1.5 font-mono text-[13px]"
                      />
                      <button type="submit" className="rounded-xl bg-[#14644E] text-white px-3 py-1.5 text-[12px] font-semibold">Confirmar entrega</button>
                    </form>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    );
  }

  /* Vista Arena / Proyección con marcador independiente del video (TR07 pág. 110) */
  const ultimaActa = actas[0] || null;
  return (
    <div className="space-y-5">
      <div className="cristal-surface p-6 space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h2 className="text-xl font-bold">Arena y señal en vivo (TR07)</h2>
            <p className="text-[13px] text-text-2">El marcador oficial se mantiene independiente de la señal de video embebida.</p>
          </div>
          <a href={`/explorar/${evento.slug}/torneo`} target="_blank" rel="noreferrer" className="btn-primary btn-sm">
            Abrir pantalla pública Arena
          </a>
        </div>

        {/* Marcador independiente en vivo */}
        <div className="rounded-3xl border border-white/10 bg-[#141417] text-white p-6 flex items-center justify-around gap-4 text-center">
          <div>
            <div className="text-[13px] text-white/70">Equipo A</div>
            <div className="text-xl font-bold mt-1">{ultimaActa?.equipo_a || 'Por definir'}</div>
          </div>
          <div className="rounded-2xl bg-[#FFDB65] text-[#141417] px-6 py-3 font-mono text-3xl font-bold">
            {ultimaActa ? `${ultimaActa.marcador_a} : ${ultimaActa.marcador_b}` : '0 : 0'}
          </div>
          <div>
            <div className="text-[13px] text-white/70">Equipo B</div>
            <div className="text-xl font-bold mt-1">{ultimaActa?.equipo_b || 'Por definir'}</div>
          </div>
        </div>

        <div className="space-y-2">
          <label htmlFor="arena-stream" className="block text-[13px] font-medium">Señal de transmisión opcional (YouTube o Twitch embed HTTPS)</label>
          <input
            id="arena-stream"
            type="url"
            value={streamUrl}
            onChange={(e) => setStreamUrl(e.target.value)}
            placeholder="https://www.youtube.com/embed/..."
            className="cristal-field w-full border border-border-1 bg-surface px-4 py-2 text-[14px]"
          />
          {/^https:\/\/(www\.)?(youtube\.com\/embed\/|player\.twitch\.tv\/)/.test(streamUrl) && (
            <div className="aspect-video w-full overflow-hidden rounded-2xl border border-border-1">
              <iframe title="Señal en vivo Arena" src={streamUrl} className="h-full w-full" allowFullScreen />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
