import { useCallback, useEffect, useState } from 'react';
import { integracionesApi } from '../../api/integraciones.js';
import { API } from '../../lib/apiUrl.js';
import { useToast } from '../../context/ToastContext.jsx';

/* Gestión real de API REST (/api/v1) y Webhooks salientes firmados (HMAC-SHA256)
   para conectar GESTEK con CRMs, automatizaciones (n8n, Zapier, Make) o sistemas internos. */

const TIPOS_EVENTO_DEFECTO = [
  { id: 'ticket.pagado',     label: 'Boleta pagada',     desc: 'Cuando se confirma un pago o registro.' },
  { id: 'checkin.realizado', label: 'Ingreso en puerta', desc: 'Cuando se escanea un QR en acceso.' },
  { id: 'evento.publicado',  label: 'Evento publicado',  desc: 'Cuando un evento pasa a estado público.' },
];

const ENDPOINTS_V1 = [
  { metodo: 'GET', ruta: '/api/v1/eventos',                 desc: 'Lista paginada de tus eventos' },
  { metodo: 'GET', ruta: '/api/v1/eventos/:id',             desc: 'Detalle completo de un evento' },
  { metodo: 'GET', ruta: '/api/v1/eventos/:id/asistentes',  desc: 'Asistentes, pases y estado de ingreso' },
  { metodo: 'GET', ruta: '/api/v1/eventos/:id/resumen',     desc: 'Resumen de ventas y aforo' },
];

export default function IntegracionesCrmCard() {
  const { success, error: toastErr } = useToast();

  const [tokens, setTokens] = useState([]);
  const [webhooks, setWebhooks] = useState([]);
  const [cargando, setCargando] = useState(true);

  const [nombreToken, setNombreToken] = useState('');
  const [creandoToken, setCreandoToken] = useState(false);
  const [tokenRecienCreado, setTokenRecienCreado] = useState(null);

  const [urlHook, setUrlHook] = useState('');
  const [eventosHook, setEventosHook] = useState(['ticket.pagado', 'checkin.realizado']);
  const [creandoHook, setCreandoHook] = useState(false);

  const [entregasPorHook, setEntregasPorHook] = useState({});
  const [hookAbierto, setHookAbierto] = useState(null);
  const [copiado, setCopiado] = useState('');

  const cargarTodo = useCallback(async () => {
    setCargando(true);
    try {
      const [resTok, resWh] = await Promise.all([
        integracionesApi.listTokens().catch(() => ({ tokens: [] })),
        integracionesApi.listWebhooks().catch(() => ({ webhooks: [] })),
      ]);
      setTokens((resTok.tokens || []).filter((t) => !t.revoked));
      setWebhooks(resWh.webhooks || []);
    } catch (e) {
      toastErr(e?.message || 'No pudimos cargar las integraciones.');
    } finally {
      setCargando(false);
    }
  }, [toastErr]);

  useEffect(() => {
    cargarTodo();
  }, [cargarTodo]);

  const copiar = async (texto, id) => {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(id);
      setTimeout(() => setCopiado(''), 1800);
    } catch {
      toastErr('No se pudo copiar al portapapeles.');
    }
  };

  const generarTokenApi = async (e) => {
    e.preventDefault();
    const limpio = nombreToken.trim();
    if (!limpio) { toastErr('Escribe un nombre para identificar la llave.'); return; }
    setCreandoToken(true);
    try {
      const res = await integracionesApi.crearToken(limpio, ['leer']);
      setTokenRecienCreado(res.token || null);
      setNombreToken('');
      success('Token de API REST generado.');
      cargarTodo();
    } catch (err) {
      toastErr(err?.response?.data?.error || err.message);
    } finally {
      setCreandoToken(false);
    }
  };

  const revocarTokenApi = async (id) => {
    try {
      await integracionesApi.revocarToken(id);
      success('Token revocado.');
      cargarTodo();
    } catch (err) {
      toastErr(err?.response?.data?.error || err.message);
    }
  };

  const alternarEventoHook = (tipo) => {
    setEventosHook((prev) => (
      prev.includes(tipo) ? prev.filter((x) => x !== tipo) : [...prev, tipo]
    ));
  };

  const crearNuevoWebhook = async (e) => {
    e.preventDefault();
    const url = urlHook.trim();
    if (!/^https?:\/\//.test(url)) { toastErr('La URL debe empezar por https:// o http://.'); return; }
    if (!eventosHook.length) { toastErr('Selecciona al menos un evento.'); return; }
    setCreandoHook(true);
    try {
      await integracionesApi.crearWebhook(url, eventosHook);
      setUrlHook('');
      success('Webhook registrado y firmado con HMAC-SHA256.');
      cargarTodo();
    } catch (err) {
      toastErr(err?.response?.data?.error || err.message);
    } finally {
      setCreandoHook(false);
    }
  };

  const cambiarEstadoWebhook = async (w) => {
    try {
      await integracionesApi.editarWebhook(w.id, { activo: !w.activo });
      success(w.activo ? 'Webhook pausado.' : 'Webhook activado.');
      cargarTodo();
    } catch (err) {
      toastErr(err?.response?.data?.error || err.message);
    }
  };

  const eliminarWebhook = async (id) => {
    try {
      await integracionesApi.borrarWebhook(id);
      success('Webhook eliminado.');
      if (hookAbierto === id) setHookAbierto(null);
      cargarTodo();
    } catch (err) {
      toastErr(err?.response?.data?.error || err.message);
    }
  };

  const verEntregas = async (id) => {
    if (hookAbierto === id) { setHookAbierto(null); return; }
    setHookAbierto(id);
    try {
      const res = await integracionesApi.deliveries(id);
      setEntregasPorHook((prev) => ({ ...prev, [id]: res.deliveries || [] }));
    } catch (err) {
      toastErr(err?.response?.data?.error || err.message);
    }
  };

  const baseApi = String(API || '').replace(/\/+$/, '');

  return (
    <div className="space-y-5">
      {/* 1. API REST pública v1 para CRM */}
      <div className="card p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFDB65]/20 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-text-1">
              API REST v1 · Solo lectura
            </span>
            <h2 className="mt-2 text-[18px] font-bold text-text-1">Conectar con tu CRM por API REST</h2>
            <p className="mt-1 text-[13.5px] text-text-2 leading-relaxed">
              Consulta tus eventos, asistentes y métricas desde HubSpot, Salesforce, n8n, Zapier o tu propio backend usando un token Bearer.
            </p>
          </div>
        </div>

        {/* Endpoints disponibles */}
        <div className="rounded-2xl border border-border bg-surface-2/40 p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[12px] font-bold uppercase tracking-wider text-text-3">Base de la API</p>
            <button
              type="button"
              onClick={() => copiar(`${baseApi}/api/v1/eventos`, 'base-api')}
              className="btn-secondary btn-sm"
            >
              {copiado === 'base-api' ? 'Copiado' : 'Copiar endpoint'}
            </button>
          </div>
          <code className="block text-[13px] text-text-1 font-mono break-all">
            {baseApi}/api/v1
          </code>
          <div className="grid sm:grid-cols-2 gap-2 pt-2">
            {ENDPOINTS_V1.map((ep) => (
              <div key={ep.ruta} className="rounded-xl border border-border bg-surface p-2.5">
                <p className="text-[12.5px] font-mono font-semibold text-text-1">
                  <span className="text-primary mr-1.5">{ep.metodo}</span>
                  {ep.ruta}
                </p>
                <p className="text-[12px] text-text-2 mt-0.5">{ep.desc}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Crear token API */}
        <form onSubmit={generarTokenApi} className="flex flex-col sm:flex-row gap-2.5">
          <input
            type="text"
            value={nombreToken}
            onChange={(e) => setNombreToken(e.target.value)}
            placeholder="Nombre del token (ej. CRM HubSpot o n8n)"
            className="input flex-1"
            maxLength={80}
          />
          <button type="submit" disabled={creandoToken} className="btn-primary btn-sm shrink-0">
            {creandoToken ? 'Generando…' : 'Crear token API'}
          </button>
        </form>

        {tokenRecienCreado?.valor && (
          <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4 space-y-2">
            <p className="text-[12.5px] font-bold text-emerald-400">
              Guarda este token ahora: solo se muestra una vez
            </p>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <code className="flex-1 text-[13px] font-mono text-text-1 bg-surface px-3 py-2 rounded-xl break-all">
                {tokenRecienCreado.valor}
              </code>
              <button
                type="button"
                onClick={() => copiar(tokenRecienCreado.valor, 'nuevo-token')}
                className="btn-primary btn-sm shrink-0"
              >
                {copiado === 'nuevo-token' ? 'Copiado' : 'Copiar token'}
              </button>
            </div>
          </div>
        )}

        {/* Lista de tokens activos */}
        {!cargando && tokens.length > 0 && (
          <div className="space-y-2">
            <p className="text-[12px] font-bold uppercase tracking-wider text-text-3">Tokens activos ({tokens.length})</p>
            <div className="divide-y divide-border rounded-2xl border border-border overflow-hidden">
              {tokens.map((tok) => (
                <div key={tok.id} className="p-3.5 flex flex-wrap items-center justify-between gap-3 bg-surface">
                  <div className="min-w-0">
                    <p className="text-[14px] font-semibold text-text-1">{tok.nombre}</p>
                    <p className="text-[12px] text-text-3 font-mono">
                      {tok.prefix}… {tok.last_used_at ? `· Último uso ${new Date(tok.last_used_at).toLocaleDateString('es-CO')}` : '· Sin uso todavía'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => revocarTokenApi(tok.id)}
                    className="btn-danger btn-sm"
                  >
                    Revocar
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 2. Webhooks salientes firmados HMAC-SHA256 */}
      <div className="card p-5 sm:p-6 space-y-5">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-emerald-400">
            Webhooks firmados · HMAC-SHA256
          </span>
          <h2 className="mt-2 text-[18px] font-bold text-text-1">Webhooks en tiempo real para CRM</h2>
          <p className="mt-1 text-[13.5px] text-text-2 leading-relaxed">
            Cada entrega viaja por POST en JSON con la firma en <code className="font-mono text-text-1">x-gestek-signature</code> y el tipo en <code className="font-mono text-text-1">x-gestek-event</code>, con reintento automático si tu servidor no responde.
          </p>
        </div>

        <form onSubmit={crearNuevoWebhook} className="space-y-3.5 rounded-2xl border border-border bg-surface-2/35 p-4">
          <div>
            <label className="block text-[12.5px] font-semibold text-text-2 mb-1">URL destino (HTTPS)</label>
            <input
              type="url"
              value={urlHook}
              onChange={(e) => setUrlHook(e.target.value)}
              placeholder="https://tu-crm.com/webhooks/gestek"
              className="input w-full"
              required
            />
          </div>

          <div className="space-y-2">
            <p className="text-[12.5px] font-semibold text-text-2">Eventos a notificar</p>
            <div className="grid sm:grid-cols-3 gap-2">
              {TIPOS_EVENTO_DEFECTO.map((ev) => {
                const marcado = eventosHook.includes(ev.id);
                return (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => alternarEventoHook(ev.id)}
                    aria-pressed={marcado}
                    className={`rounded-xl border p-3 text-left transition-all ${
                      marcado
                        ? 'border-[#FFDB65] bg-[#FFDB65]/12 text-text-1'
                        : 'border-border bg-surface text-text-2'
                    }`}
                  >
                    <p className="text-[13px] font-bold text-text-1">{ev.label}</p>
                    <p className="text-[11.5px] font-mono text-text-3 mt-0.5">{ev.id}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <button type="submit" disabled={creandoHook} className="btn-primary btn-sm">
            {creandoHook ? 'Registrando…' : 'Agregar webhook'}
          </button>
        </form>

        {cargando ? (
          <p className="text-[13.5px] text-text-3">Cargando webhooks…</p>
        ) : webhooks.length === 0 ? (
          <p className="text-[13.5px] text-text-3">Aún no tienes webhooks configurados.</p>
        ) : (
          <div className="space-y-3">
            {webhooks.map((w) => {
              const abierto = hookAbierto === w.id;
              const entregas = entregasPorHook[w.id] || [];
              return (
                <div key={w.id} className="rounded-2xl border border-border bg-surface p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`inline-block h-2 w-2 rounded-full ${w.activo ? 'bg-emerald-400' : 'bg-text-3'}`} />
                        <p className="text-[14px] font-mono font-semibold text-text-1 break-all">{w.url}</p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(w.eventos || []).map((ev) => (
                          <span key={ev} className="rounded-full bg-surface-2 px-2.5 py-0.5 text-[11.5px] font-mono text-text-2">
                            {ev}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => copiar(w.secret || '', `sec-${w.id}`)}
                        className="btn-secondary btn-sm"
                      >
                        {copiado === `sec-${w.id}` ? 'Secreto copiado' : 'Copiar secreto'}
                      </button>
                      <button
                        type="button"
                        onClick={() => verEntregas(w.id)}
                        className="btn-secondary btn-sm"
                      >
                        {abierto ? 'Ocultar entregas' : 'Ver entregas'}
                      </button>
                      <button
                        type="button"
                        onClick={() => cambiarEstadoWebhook(w)}
                        className="btn-secondary btn-sm"
                      >
                        {w.activo ? 'Pausar' : 'Activar'}
                      </button>
                      <button
                        type="button"
                        onClick={() => eliminarWebhook(w.id)}
                        className="btn-danger btn-sm"
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>

                  {abierto && (
                    <div className="pt-3 border-t border-border space-y-2">
                      <p className="text-[12px] font-bold uppercase tracking-wider text-text-3">
                        Últimas entregas ({entregas.length})
                      </p>
                      {entregas.length === 0 ? (
                        <p className="text-[13px] text-text-3">Todavía no se han disparado envíos para este webhook.</p>
                      ) : (
                        <div className="space-y-1.5">
                          {entregas.slice(0, 8).map((d) => (
                            <div key={d.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-surface-2/50 px-3 py-2 text-[12.5px]">
                              <span className="font-mono text-text-1">{d.evento_tipo}</span>
                              <span className={d.status === 'ok' ? 'text-emerald-400 font-semibold' : 'text-danger font-semibold'}>
                                {d.status === 'ok' ? 'Entregado' : 'Falló'} {d.response_code ? `(${d.response_code})` : ''} · {d.intentos || 1} intento(s)
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
