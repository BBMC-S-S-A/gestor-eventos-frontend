/* src/features/gastronomia/CocinaPosWorkspace.jsx — Shell operativo /e/:slug/cocina (PO06–PO16).
 *
 * Vistas (controladas desde la barra inferior móvil de 4 accesos + tabs escritorio):
 *   - tablero  : Tablero cocina en vivo (Por preparar / En cocina / Listo) con sondeo cPanel
 *   - entregar : Validación atómica de QR (`POS-...`) o nº orden + 4 dígitos
 *   - menu     : Editor de platos/stock, pausa de pedidos y pasarela propia (Wompi / MP)
 *   - caja     : Venta de mostrador en efectivo/datáfono con cambio + Arqueo diario */

import { useState, useEffect, useCallback } from 'react';
import { gastronomiaApi } from '../../api/gastronomia.js';
import { eventosApi } from '../../api/eventos.js';
import { useSondeo } from '../../hooks/useSondeo.js';
import { useToast } from '../../context/ToastContext.jsx';
import GLoader from '../../components/ui/GLoader.jsx';
import { descargarCsv } from '../../lib/exportarCsv.js';
import GestBotChefEscena from './GestBotChefEscena.jsx';
import QrScanner from '../../components/ui/QrScanner.jsx';

const cop = (n) => `$${Number(n || 0).toLocaleString('es-CO')}`;

export default function CocinaPosWorkspace({ evento, vista = 'tablero' }) {
  const { success, error } = useToast();
  const [locales, setLocales] = useState(null);
  const [localId, setLocalId] = useState('');
  const [pedidos, setPedidos] = useState([]);
  const [platos, setPlatos] = useState([]);
  const [pasarelas, setPasarelas] = useState([]);
  const [arqueo, setArqueo] = useState(null);

  /* Formularios */
  const [nuevoLocal, setNuevoLocal] = useState({ nombre: '', punto_codigo: 'G01', tarifa_inscripcion_cop: 0 });
  const [platoForm, setPlatoForm] = useState({ nombre: '', precio_cop: '', stock: '' });
  const [pasarelaForm, setPasarelaForm] = useState({ proveedor: 'wompi', public_key: '', access_token: '', integrity_secret: '' });
  const [entregaForm, setEntregaForm] = useState({ codigo_qr: '', numero_orden: '', codigo_corto: '' });
  const [resultadoEntrega, setResultadoEntrega] = useState(null);
  const [mostradorCarrito, setMostradorCarrito] = useState({});
  const [efectivoRecibido, setEfectivoRecibido] = useState('');
  const [medioMostrador, setMedioMostrador] = useState('efectivo');
  const [escalaGastro, setEscalaGastro] = useState(() => (
    evento?.page_json?.escalaGastro === 'simple' ? 'simple' : 'plazoleta'
  ));
  const [guardandoEscala, setGuardandoEscala] = useState(false);
  const [escenaChefManual, setEscenaChefManual] = useState(null);

  const cambiarEscala = async (nuevaEscala) => {
    setEscalaGastro(nuevaEscala);
    setGuardandoEscala(true);
    try {
      await eventosApi.update(evento.id, {
        page_json: { ...(evento?.page_json || {}), escalaGastro: nuevaEscala },
      });
      success(nuevaEscala === 'simple' ? 'Gastronomía en modo simple (cafetería).' : 'Gastronomía en modo plazoleta completa.');
    } catch {
      /* en modo demo o si falla el guardado, mantiene la preferencia en pantalla */
    } finally {
      setGuardandoEscala(false);
    }
  };

  const cargarLocales = useCallback(async () => {
    try {
      const r = await gastronomiaApi.localesAdmin(evento.id);
      const lista = r.locales || [];
      setLocales(lista);
      setLocalId((actual) => actual || lista[0]?.id || '');
    } catch {
      setLocales([]);
    }
  }, [evento.id]);

  useEffect(() => { cargarLocales(); }, [cargarLocales]);

  const cargarDatosLocal = useCallback(async () => {
    if (!localId) return;
    try {
      const [coc, men, pas, arq] = await Promise.all([
        gastronomiaApi.tableroCocina(evento.id, localId).catch(() => ({ pedidos: [] })),
        gastronomiaApi.listarPlatos(evento.id, localId).catch(() => ({ platos: [] })),
        gastronomiaApi.estadoPasarela(evento.id, localId).catch(() => ({ pasarelas: [] })),
        gastronomiaApi.arqueoDiario(evento.id, localId).catch(() => null),
      ]);
      setPedidos(coc.pedidos || []);
      setPlatos(men.platos || []);
      setPasarelas(pas.pasarelas || []);
      setArqueo(arq);
    } catch { /* el siguiente sondeo reintenta */ }
  }, [evento.id, localId]);

  useEffect(() => { cargarDatosLocal(); }, [cargarDatosLocal]);
  /* Sondeo cPanel: cada 6 s y pausado automáticamente cuando la pestaña está oculta */
  useSondeo(cargarDatosLocal, 6000);

  const crearLocalRapido = async (e) => {
    e.preventDefault();
    try {
      const r = await gastronomiaApi.postularLocal(evento.id, {
        nombre: nuevoLocal.nombre,
        tarifaInscripcionCop: Number(nuevoLocal.tarifa_inscripcion_cop || 0),
      });
      if (r.local?.id) {
        await gastronomiaApi.asignarPunto(evento.id, r.local.id, {
          punto_codigo: nuevoLocal.punto_codigo || 'G01',
          aprobar: true,
        });
        if (Number(nuevoLocal.tarifa_inscripcion_cop || 0) > 0) {
          await gastronomiaApi.registrarInscripcionPagada(evento.id, r.local.id);
        }
        setNuevoLocal({ nombre: '', punto_codigo: 'G02', tarifa_inscripcion_cop: 0 });
        await cargarLocales();
        setLocalId(r.local.id);
        success('Local activado en la plazoleta.');
      }
    } catch (err) {
      error(err?.response?.data?.error || 'No se pudo crear el local.');
    }
  };

  const moverEstado = async (pedidoId, nuevoEstado) => {
    try {
      await gastronomiaApi.avanzarEstado(evento.id, localId, pedidoId, nuevoEstado);
      await cargarDatosLocal();
    } catch (err) {
      error(err?.response?.data?.error || 'No se pudo actualizar el pedido.');
    }
  };

  const validarEntrega = async (e) => {
    e.preventDefault();
    setResultadoEntrega(null);
    try {
      const opId = `ent-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const r = await gastronomiaApi.entregarPedido(evento.id, localId, {
        codigo_qr: entregaForm.codigo_qr.trim() || undefined,
        numero_orden: entregaForm.numero_orden ? Number(entregaForm.numero_orden) : undefined,
        codigo_corto: entregaForm.codigo_corto.trim() || undefined,
        operation_id: opId,
      });
      setResultadoEntrega({ ok: true, mensaje: `Orden #${r.pedido?.numero_orden} entregada. QR invalidado.` });
      setEntregaForm({ codigo_qr: '', numero_orden: '', codigo_corto: '' });
      await cargarDatosLocal();
    } catch (err) {
      setResultadoEntrega({ ok: false, mensaje: err?.response?.data?.error || 'Comprobante rechazado.' });
    }
  };

  const agregarPlato = async (e) => {
    e.preventDefault();
    try {
      await gastronomiaApi.guardarPlato(evento.id, localId, {
        nombre: platoForm.nombre,
        precio_cop: Number(platoForm.precio_cop),
        stock: platoForm.stock === '' ? null : Number(platoForm.stock),
      });
      setPlatoForm({ nombre: '', precio_cop: '', stock: '' });
      await cargarDatosLocal();
      success('Plato guardado en la carta.');
    } catch (err) {
      error(err?.response?.data?.error || 'No se pudo guardar el plato.');
    }
  };

  const guardarPasarela = async (e) => {
    e.preventDefault();
    try {
      await gastronomiaApi.conectarPasarela(evento.id, localId, pasarelaForm);
      setPasarelaForm({ proveedor: pasarelaForm.proveedor, public_key: '', access_token: '', integrity_secret: '' });
      await cargarDatosLocal();
      success('Pasarela propia del local conectada.');
    } catch (err) {
      error(err?.response?.data?.error || 'No se pudo conectar la pasarela.');
    }
  };

  const totalMostrador = platos.reduce(
    (acc, p) => acc + Number(p.precio_cop || 0) * Number(mostradorCarrito[p.id] || 0),
    0,
  );

  const registrarMostrador = async (e) => {
    e.preventDefault();
    const items = Object.entries(mostradorCarrito)
      .filter(([, q]) => q > 0)
      .map(([plato_id, cantidad]) => ({ plato_id, cantidad }));
    if (items.length === 0) return;
    try {
      const r = await gastronomiaApi.ventaMostrador(evento.id, localId, {
        items,
        medio_pago: medioMostrador,
        monto_recibido_cop: medioMostrador === 'efectivo' ? Number(efectivoRecibido || totalMostrador) : totalMostrador,
      });
      setMostradorCarrito({});
      setEfectivoRecibido('');
      await cargarDatosLocal();
      success(`Orden #${r.pedido?.numero_orden} registrada · Cambio: ${cop(r.cambio_cop)}`);
    } catch (err) {
      error(err?.response?.data?.error || 'No se pudo registrar la venta.');
    }
  };

  if (locales === null) return <GLoader message="Cargando operación gastronómica…" />;

  const localActual = locales.find((l) => l.id === localId) || null;

  return (
    <div className="space-y-5">
      {/* Selector de local o creación rápida del primero */}
      <div className="cristal-surface p-4 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="inline-flex items-center gap-1 rounded-full bg-surface-2 border border-border p-1">
            {[
              ['simple', 'Modo simple cafetería'],
              ['plazoleta', 'Plazoleta completa'],
            ].map(([k, l]) => (
              <button
                key={k}
                type="button"
                disabled={guardandoEscala}
                onClick={() => cambiarEscala(k)}
                className={`px-3 py-1 rounded-full text-[12.5px] font-semibold transition-all ${
                  escalaGastro === k
                    ? 'bg-[#141417] text-white dark:bg-[#FFDB65] dark:text-[#141417]'
                    : 'text-text-2 hover:text-text-1'
                }`}
              >
                {l}
              </button>
            ))}
          </div>
          {escalaGastro === 'plazoleta' && (
            <>
              <span className="text-[13px] font-semibold text-text-2">Local activo:</span>
              {locales.length > 0 ? (
                <select
                  value={localId}
                  onChange={(e) => setLocalId(e.target.value)}
                  className="cristal-field border border-border-1 bg-surface px-3 py-1.5 text-[14px] font-semibold"
                >
                  {locales.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.punto_codigo ? `[${l.punto_codigo}] ` : ''}{l.nombre} ({l.estado})
                    </option>
                  ))}
                </select>
              ) : (
                <span className="text-[13px] text-text-2">Aún no hay locales en este evento.</span>
              )}
            </>
          )}
        </div>
        {localActual && (
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={async () => {
                try {
                  await gastronomiaApi.actualizarLocal(evento.id, localActual.id, { pausado: !localActual.pausado });
                  await cargarLocales();
                  success(localActual.pausado ? 'Pedidos reactivados.' : 'Pedidos nuevos pausados.');
                } catch (err) {
                  error(err?.response?.data?.error || 'No se pudo cambiar el estado del local.');
                }
              }}
              className="btn-secondary btn-sm"
            >
              {localActual.pausado ? 'Reanudar pedidos' : 'Pausar pedidos'}
            </button>
            <a href={`/explorar/${evento.slug}/gastronomia`} target="_blank" rel="noreferrer" className="btn-secondary btn-sm">
              Ver plazoleta pública
            </a>
          </div>
        )}
      </div>

      {locales.length === 0 && (
        <form onSubmit={crearLocalRapido} className="cristal-surface p-5 space-y-3 max-w-lg">
          <h2 className="text-lg font-bold">Activar primer local gastronómico</h2>
          <input
            required
            value={nuevoLocal.nombre}
            onChange={(e) => setNuevoLocal((s) => ({ ...s, nombre: e.target.value }))}
            placeholder="Nombre del negocio (ej. Ramen Distrito)"
            className="cristal-field w-full border border-border-1 bg-surface px-3.5 py-2 text-[14px]"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <input
              value={nuevoLocal.punto_codigo}
              onChange={(e) => setNuevoLocal((s) => ({ ...s, punto_codigo: e.target.value.toUpperCase() }))}
              placeholder="Punto (G01)"
              className="cristal-field border border-border-1 bg-surface px-3.5 py-2 text-[14px]"
            />
            <input
              type="number"
              min="0"
              value={nuevoLocal.tarifa_inscripcion_cop}
              onChange={(e) => setNuevoLocal((s) => ({ ...s, tarifa_inscripcion_cop: e.target.value }))}
              placeholder="Tarifa inscripción COP"
              className="cristal-field border border-border-1 bg-surface px-3.5 py-2 text-[14px]"
            />
          </div>
          <button type="submit" className="cristal-touch cristal-press rounded-2xl bg-[#141417] text-white dark:bg-[#FFDB65] dark:text-[#141417] px-5 py-2.5 text-[14px] font-semibold">
            Crear y activar local
          </button>
        </form>
      )}

      {localActual && vista === 'tablero' && (
        <div className="space-y-4">
          {/* Escena animada en vivo de GestBot Chef según la actividad de cocina */}
          {(() => {
            const enCocinaCount = pedidos.filter((p) => p.estado_cocina === 'en_cocina').length;
            const recibidosCount = pedidos.filter((p) => p.estado_cocina === 'recibido').length;
            const listosCount = pedidos.filter((p) => p.estado_cocina === 'listo').length;
            const estadoAuto = enCocinaCount > 0 ? 'en_cocina' : (recibidosCount > 0 ? 'confirmado' : (listosCount > 0 ? 'listo' : 'confirmado'));
            const estadoChef = escenaChefManual || estadoAuto;
            return (
              <div className="grid grid-cols-1 lg:grid-cols-[360px_1fr] gap-4 items-stretch">
                <GestBotChefEscena estado={estadoChef} compacto />
                <div className="cristal-surface p-4 sm:p-5 flex flex-col justify-between gap-3">
                  <div>
                    <p className="gk-eyebrow">COCINA EN VIVO · GESTBOT CHEF</p>
                    <h3 className="gk-display text-[22px] text-text-1 mt-0.5">
                      {enCocinaCount > 0
                        ? `${enCocinaCount} pedido${enCocinaCount !== 1 ? 's' : ''} preparándose ahora`
                        : recibidosCount > 0
                          ? `${recibidosCount} pedido${recibidosCount !== 1 ? 's' : ''} confirmado${recibidosCount !== 1 ? 's' : ''} en cola`
                          : listosCount > 0
                            ? `${listosCount} pedido${listosCount !== 1 ? 's' : ''} listo${listosCount !== 1 ? 's' : ''} en barra`
                            : 'Cocina lista para recibir órdenes'}
                    </h3>
                    <p className="text-[13.5px] text-text-2 mt-1">
                      Las mismas animaciones de estado se muestran al cliente en su comprobante mientras preparas su orden.
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {[
                      ['confirmado', 'Confirmado'],
                      ['en_cocina', 'Preparándose'],
                      ['listo', 'Listo'],
                      ['entregado', 'Entregado'],
                    ].map(([k, l]) => (
                      <button
                        key={k}
                        type="button"
                        onClick={() => setEscenaChefManual(k)}
                        className={`px-3 py-1.5 rounded-full text-[12.5px] font-semibold border transition-all ${
                          estadoChef === k
                            ? 'bg-[#141417] text-white dark:bg-[#FFDB65] dark:text-[#141417] border-transparent'
                            : 'bg-surface-2 text-text-2 border-border hover:text-text-1'
                        }`}
                      >
                        {l}
                      </button>
                    ))}
                    {escenaChefManual && (
                      <button
                        type="button"
                        onClick={() => setEscenaChefManual(null)}
                        className="px-2.5 py-1.5 rounded-full text-[12px] text-text-3 hover:text-text-1"
                      >
                        Automático
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { id: 'recibido', titulo: 'Por preparar', siguiente: 'en_cocina', btn: 'Pasar a cocina' },
            { id: 'en_cocina', titulo: 'En cocina', siguiente: 'listo', btn: 'Marcar listo' },
            { id: 'listo', titulo: 'Listo para entregar', siguiente: null, btn: null },
          ].map((col) => {
            const lista = pedidos.filter((p) => p.estado_cocina === col.id);
            return (
              <div key={col.id} className="cristal-surface p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-[15px]">{col.titulo}</h3>
                  <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-[12px] font-bold">{lista.length}</span>
                </div>
                {lista.length === 0 ? (
                  <p className="text-[13px] text-text-2 py-4 text-center">Sin pedidos en esta columna.</p>
                ) : (
                  lista.map((ped) => (
                    <div key={ped.id} className="rounded-2xl border border-border-1 bg-surface-2/40 p-3.5 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-[15px]">Orden #{ped.numero_orden}</span>
                        <span className="font-mono text-[12px] rounded-lg bg-[#FFDB65]/40 px-2 py-0.5 font-bold">{ped.codigo_corto}</span>
                      </div>
                      <ul className="text-[13px] space-y-0.5">
                        {(ped.items || []).map((it) => (
                          <li key={it.id}>{it.cantidad}× {it.nombre_congelado}</li>
                        ))}
                      </ul>
                      {col.siguiente && (
                        <button
                          type="button"
                          onClick={() => moverEstado(ped.id, col.siguiente)}
                          className="cristal-touch cristal-press w-full rounded-xl bg-[#141417] text-white dark:bg-[#FFDB65] dark:text-[#141417] py-2 text-[13px] font-semibold"
                        >
                          {col.btn}
                        </button>
                      )}
                    </div>
                  ))
                )}
              </div>
            );
          })}
          </div>
        </div>
      )}

      {localActual && vista === 'entregar' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
          <div className="space-y-3">
            <QrScanner
              containerId="qr-cocina-pos"
              titulo="Escaneando QR de pedido POS…"
              textoActivar="Escanear QR de comida con cámara"
              descripcion="Apunta al código QR del comprobante del cliente para validar y entregar el pedido al instante."
              onScan={(valor) => {
                const limpio = String(valor || '').trim().toUpperCase();
                if (!limpio) return;
                setEntregaForm((s) => ({ ...s, codigo_qr: limpio }));
                gastronomiaApi.entregarPedido(evento.id, localId, {
                  codigo_qr: limpio,
                  operation_id: `ent-qr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                })
                  .then((r) => {
                    setResultadoEntrega({ ok: true, mensaje: `Orden #${r.pedido?.numero_orden} entregada por QR. Comprobante invalidado.` });
                    setEntregaForm({ codigo_qr: '', numero_orden: '', codigo_corto: '' });
                    cargarDatosLocal();
                  })
                  .catch((err) => {
                    setResultadoEntrega({ ok: false, mensaje: err?.response?.data?.error || 'Comprobante rechazado.' });
                  });
              }}
            />
          </div>

          <form onSubmit={validarEntrega} className="cristal-surface p-6 space-y-4">
            <h2 className="text-xl font-bold">Validar entrega manual (QR de comida)</h2>
            <p className="text-[13.5px] text-text-2">
              También puedes escribir el código <code className="text-xs">POS-...</code> o el número de orden y código de 4 dígitos. Al entregar, el comprobante se invalida automáticamente.
            </p>
            <input
              value={entregaForm.codigo_qr}
              onChange={(e) => setEntregaForm((s) => ({ ...s, codigo_qr: e.target.value.toUpperCase() }))}
            placeholder="Código QR (ej. POS-A1B2C3-D4E5F6)"
            className="cristal-field w-full border border-border-1 bg-surface px-4 py-2.5 font-mono text-[14px]"
          />
          <div className="grid grid-cols-2 gap-2.5">
            <input
              type="number"
              value={entregaForm.numero_orden}
              onChange={(e) => setEntregaForm((s) => ({ ...s, numero_orden: e.target.value }))}
              placeholder="Nº orden"
              className="cristal-field border border-border-1 bg-surface px-3.5 py-2 text-[14px]"
            />
            <input
              maxLength={4}
              value={entregaForm.codigo_corto}
              onChange={(e) => setEntregaForm((s) => ({ ...s, codigo_corto: e.target.value }))}
              placeholder="4 dígitos"
              className="cristal-field border border-border-1 bg-surface px-3.5 py-2 font-mono text-[14px]"
            />
          </div>
          {resultadoEntrega && (
            <div className={`rounded-2xl p-4 text-[14px] font-semibold ${
              resultadoEntrega.ok
                ? 'bg-[#14644E]/15 text-[#14644E] dark:text-[#6EE7B7]'
                : 'bg-[#9D3432]/15 text-[#9D3432] dark:text-[#FCA5A5]'
            }`}>
              {resultadoEntrega.mensaje}
            </div>
          )}
          <button type="submit" className="cristal-touch cristal-press w-full rounded-2xl bg-[#14644E] text-white py-3 text-[15px] font-bold">
            Confirmar entrega
          </button>
          </form>
        </div>
      )}

      {localActual && vista === 'menu' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form onSubmit={agregarPlato} className="cristal-surface p-5 space-y-3">
            <h2 className="text-lg font-bold">Carta y stock ({platos.length} platos)</h2>
            <input
              required
              value={platoForm.nombre}
              onChange={(e) => setPlatoForm((s) => ({ ...s, nombre: e.target.value }))}
              placeholder="Nombre del plato"
              className="cristal-field w-full border border-border-1 bg-surface px-3.5 py-2 text-[14px]"
            />
            <div className="grid grid-cols-2 gap-2.5">
              <input
                required
                type="number"
                min="0"
                value={platoForm.precio_cop}
                onChange={(e) => setPlatoForm((s) => ({ ...s, precio_cop: e.target.value }))}
                placeholder="Precio COP"
                className="cristal-field border border-border-1 bg-surface px-3.5 py-2 text-[14px]"
              />
              <input
                type="number"
                min="0"
                value={platoForm.stock}
                onChange={(e) => setPlatoForm((s) => ({ ...s, stock: e.target.value }))}
                placeholder="Stock (vacío = libre)"
                className="cristal-field border border-border-1 bg-surface px-3.5 py-2 text-[14px]"
              />
            </div>
            <button type="submit" className="cristal-touch cristal-press rounded-2xl bg-[#141417] text-white dark:bg-[#FFDB65] dark:text-[#141417] px-5 py-2.5 text-[14px] font-semibold">
              Guardar plato
            </button>

            <div className="space-y-2 pt-2">
              {platos.map((p) => (
                <div key={p.id} className="flex items-center justify-between rounded-xl border border-border-1 p-3 text-[14px]">
                  <div>
                    <div className="font-semibold">{p.nombre}</div>
                    <div className="text-[12px] text-text-2">{cop(p.precio_cop)} {p.stock !== null ? `· Stock ${p.stock}` : ''}</div>
                  </div>
                </div>
              ))}
            </div>
          </form>

          <form onSubmit={guardarPasarela} className="cristal-surface p-5 space-y-3">
            <h2 className="text-lg font-bold">Pasarela propia del local (dinero directo)</h2>
            <p className="text-[13px] text-text-2">
              Conecta la cuenta de Wompi o Mercado Pago de este negocio para recibir pagos desde la app sin intermediación.
            </p>
            {pasarelas.length > 0 && (
              <div className="rounded-xl bg-[#14644E]/15 text-[#14644E] dark:text-[#6EE7B7] p-3 text-[13px] font-semibold">
                Conectadas: {pasarelas.map((g) => g.proveedor.toUpperCase()).join(', ')}
              </div>
            )}
            <select
              value={pasarelaForm.proveedor}
              onChange={(e) => setPasarelaForm((s) => ({ ...s, proveedor: e.target.value }))}
              className="cristal-field w-full border border-border-1 bg-surface px-3.5 py-2 text-[14px]"
            >
              <option value="wompi">Wompi</option>
              <option value="mercadopago">Mercado Pago</option>
            </select>
            <input
              value={pasarelaForm.public_key}
              onChange={(e) => setPasarelaForm((s) => ({ ...s, public_key: e.target.value }))}
              placeholder="Public Key del local"
              className="cristal-field w-full border border-border-1 bg-surface px-3.5 py-2 text-[14px]"
            />
            <input
              type="password"
              value={pasarelaForm.access_token}
              onChange={(e) => setPasarelaForm((s) => ({ ...s, access_token: e.target.value }))}
              placeholder="Access Token o llave privada"
              className="cristal-field w-full border border-border-1 bg-surface px-3.5 py-2 text-[14px]"
            />
            <input
              type="password"
              value={pasarelaForm.integrity_secret}
              onChange={(e) => setPasarelaForm((s) => ({ ...s, integrity_secret: e.target.value }))}
              placeholder="Secreto de integridad de eventos"
              className="cristal-field w-full border border-border-1 bg-surface px-3.5 py-2 text-[14px]"
            />
            <button type="submit" className="cristal-touch cristal-press rounded-2xl bg-[#FFDB65] text-[#141417] px-5 py-2.5 text-[14px] font-bold">
              Guardar pasarela del local
            </button>
          </form>
        </div>
      )}

      {localActual && vista === 'caja' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <form onSubmit={registrarMostrador} className="cristal-surface p-5 space-y-3">
            <h2 className="text-lg font-bold">Venta de mostrador</h2>
            <div className="space-y-2">
              {platos.map((p) => {
                const qty = Number(mostradorCarrito[p.id] || 0);
                return (
                  <div key={p.id} className="flex items-center justify-between gap-2 rounded-xl border border-border-1 p-3">
                    <div>
                      <div className="font-semibold text-[14px]">{p.nombre}</div>
                      <div className="text-[12px] text-text-2">{cop(p.precio_cop)}</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button type="button" onClick={() => setMostradorCarrito((c) => ({ ...c, [p.id]: Math.max(0, qty - 1) }))} className="cristal-touch rounded-lg border px-2.5">−</button>
                      <span className="w-5 text-center font-bold">{qty}</span>
                      <button type="button" onClick={() => setMostradorCarrito((c) => ({ ...c, [p.id]: qty + 1 }))} className="cristal-touch rounded-lg bg-[#141417] text-white dark:bg-[#FFDB65] dark:text-[#141417] px-2.5">+</button>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex gap-2">
              {['efectivo', 'datafono'].map((m) => (
                <button key={m} type="button" onClick={() => setMedioMostrador(m)} className={`flex-1 rounded-xl border py-2 text-[13px] font-semibold ${medioMostrador === m ? 'bg-[#141417] text-white dark:bg-[#FFDB65] dark:text-[#141417] border-transparent' : 'border-border-2 text-text-2'}`}>
                  {m === 'efectivo' ? 'Efectivo' : 'Datáfono'}
                </button>
              ))}
            </div>
            {medioMostrador === 'efectivo' && (
              <input
                type="number"
                min={totalMostrador}
                value={efectivoRecibido}
                onChange={(e) => setEfectivoRecibido(e.target.value)}
                placeholder={`Efectivo recibido (mín. ${cop(totalMostrador)})`}
                className="cristal-field w-full border border-border-1 bg-surface px-3.5 py-2 text-[14px]"
              />
            )}
            <button type="submit" disabled={totalMostrador <= 0} className="cristal-touch cristal-press w-full rounded-2xl bg-[#FFDB65] text-[#141417] py-3 text-[15px] font-bold disabled:opacity-50">
              Cobrar {cop(totalMostrador)}
            </button>
          </form>

          {/* Arqueo diario separado de inscripción */}
          <div className="cristal-surface p-5 space-y-3">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <h2 className="text-lg font-bold">Arqueo y cierre diario</h2>
              {arqueo?.resumen && (
                <button
                  type="button"
                  onClick={() => {
                    const r = arqueo.resumen;
                    const filas = [
                      { concepto: 'Ventas netas del local', valor: Number(r.ventas_netas_cop || 0), detalle: localActual.nombre },
                      { concepto: 'Pedidos por app', valor: Number(r.por_canal?.app || 0), detalle: 'Canal app' },
                      { concepto: 'Ventas en mostrador', valor: Number(r.por_canal?.mostrador || 0), detalle: 'Canal mostrador' },
                      { concepto: 'Cobros en efectivo', valor: Number(r.por_medio?.efectivo || 0), detalle: 'Medio efectivo' },
                      { concepto: 'Cobros por datáfono', valor: Number(r.por_medio?.datafono || 0), detalle: 'Medio datáfono' },
                      { concepto: 'Cobros pasarela local (Wompi/MP)', valor: Number(r.por_medio?.wompi || 0) + Number(r.por_medio?.mercadopago || 0), detalle: 'Dinero directo al local' },
                      { concepto: 'Tarifa inscripción punto (aparte)', valor: Number(r.inscripcion?.tarifa_cop || 0), detalle: r.inscripcion?.pagada ? 'Pagada' : 'Pendiente' },
                    ];
                    descargarCsv(`arqueo-${evento.slug}-${localActual.punto_codigo || 'local'}.csv`, [
                      { key: 'concepto', label: 'Concepto' },
                      { key: 'valor', label: 'Valor COP' },
                      { key: 'detalle', label: 'Detalle' },
                    ], filas);
                    success('Arqueo diario exportado en CSV.');
                  }}
                  className="btn-secondary btn-sm"
                >
                  Exportar CSV
                </button>
              )}
            </div>
            {arqueo?.resumen ? (
              <div className="space-y-2.5 text-[14px]">
                <div className="flex justify-between font-bold text-[18px]">
                  <span>Ventas netas del local</span>
                  <span>{cop(arqueo.resumen.ventas_netas_cop)}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <div className="rounded-xl bg-surface-2/50 p-3">
                    <div className="text-[12px] text-text-2">Pedidos app</div>
                    <div className="font-bold">{cop(arqueo.resumen.por_canal?.app)}</div>
                  </div>
                  <div className="rounded-xl bg-surface-2/50 p-3">
                    <div className="text-[12px] text-text-2">Mostrador</div>
                    <div className="font-bold">{cop(arqueo.resumen.por_canal?.mostrador)}</div>
                  </div>
                  <div className="rounded-xl bg-surface-2/50 p-3">
                    <div className="text-[12px] text-text-2">Efectivo</div>
                    <div className="font-bold">{cop(arqueo.resumen.por_medio?.efectivo)}</div>
                  </div>
                  <div className="rounded-xl bg-surface-2/50 p-3">
                    <div className="text-[12px] text-text-2">Pasarela local</div>
                    <div className="font-bold">{cop((arqueo.resumen.por_medio?.wompi || 0) + (arqueo.resumen.por_medio?.mercadopago || 0))}</div>
                  </div>
                </div>
                <div className="rounded-xl border border-border-1 p-3 text-[13px] text-text-2">
                  Inscripción del punto (registro aparte de ventas): <b>{cop(arqueo.resumen.inscripcion?.tarifa_cop)}</b> · {arqueo.resumen.inscripcion?.pagada ? 'Pagada' : 'Pendiente'}
                </div>
              </div>
            ) : (
              <p className="text-[13px] text-text-2">Sin movimientos registrados todavía.</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
