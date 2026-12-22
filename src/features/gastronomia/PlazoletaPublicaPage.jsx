/* src/features/gastronomia/PlazoletaPublicaPage.jsx — Plazoleta pública (PO01, PO09–PO11).
 * Carrito estricto de UN solo local, pago directo a la pasarela del local y recibo con QR POS. */

import { useState, useEffect, useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { eventosApi } from '../../api/eventos.js';
import { gastronomiaApi } from '../../api/gastronomia.js';
import {
  useIngresoRecinto,
  activarIngresoRecinto,
} from '../../lib/estadoIngresoRecinto.js';
import { permiteSimulacionDemo } from '../../lib/esEventoDemo.js';
import { colorAcentoEvento, textoContraste } from '../../lib/temaModulosEvento.js';
import GLoader from '../../components/ui/GLoader.jsx';
import BarraEvento from '../../components/public/BarraEvento.jsx';
import EventoNoEncontrado from '../../components/public/EventoNoEncontrado.jsx';
import GestBotChefEscena from './GestBotChefEscena.jsx';

const cop = (n) => `$${Number(n || 0).toLocaleString('es-CO')}`;
const CLAVE_RECIBO = (slug) => `gestek-pos-recibo-v1:${slug}`;

function leerReciboGuardado(slug) {
  if (!slug) return null;
  try {
    const raw = localStorage.getItem(CLAVE_RECIBO(slug));
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.pedido ? parsed : null;
  } catch {
    return null;
  }
}

export default function PlazoletaPublicaPage() {
  const { slug } = useParams();
  const ingreso = useIngresoRecinto(slug);
  const [evento, setEvento] = useState(undefined);
  const [locales, setLocales] = useState([]);
  const [localId, setLocalId] = useState(null);
  const [carrito, setCarrito] = useState({}); // { [platoId]: cantidad }
  const [clienteNombre, setClienteNombre] = useState('');
  const [clienteEmail, setClienteEmail] = useState('');
  const [medioPago, setMedioPago] = useState('wompi');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState(null);
  const [recibo, setRecibo] = useState(() => leerReciboGuardado(slug));
  const [qrPantallaCompleta, setQrPantallaCompleta] = useState(false);
  const [codigoValidar, setCodigoValidar] = useState('');
  const [errorValidar, setErrorValidar] = useState('');
  const [validandoQr, setValidandoQr] = useState(false);

  const acento = colorAcentoEvento(evento);
  const textoAcento = textoContraste(acento);

  useEffect(() => {
    setRecibo(leerReciboGuardado(slug));
  }, [slug]);

  const guardarRecibo = (data) => {
    setRecibo(data);
    try {
      if (data) localStorage.setItem(CLAVE_RECIBO(slug), JSON.stringify(data));
      else localStorage.removeItem(CLAVE_RECIBO(slug));
    } catch { /* almacenamiento no disponible */ }
  };

  const verificarCodigoIngreso = async (e) => {
    e.preventDefault();
    const cod = codigoValidar.trim().toUpperCase();
    if (!cod) return;
    setValidandoQr(true);
    setErrorValidar('');
    try {
      const d = await eventosApi.ticketByCode(cod);
      const tk = d?.ticket;
      if (tk && (tk.usado_puerta || tk.estado === 'usado' || tk.checked_in_at)) {
        activarIngresoRecinto(slug, { codigo: tk.codigo, nombre: tk.guest_nombre || '' });
        setCodigoValidar('');
      } else {
        setErrorValidar('Esta boleta aún no ha sido escaneada en la puerta de ingreso.');
      }
    } catch {
      setErrorValidar('No encontramos esa boleta. Pide en puerta que escaneen tu QR.');
    } finally {
      setValidandoQr(false);
    }
  };

  useEffect(() => {
    let vivo = true;
    eventosApi.publicoBySlug(slug)
      .then(async (d) => {
        const ev = d.evento || null;
        if (!vivo) return;
        setEvento(ev);
        if (ev) {
          const p = await gastronomiaApi.plazoletaPublica(ev.id).catch(() => ({ locales: [] }));
          if (!vivo) return;
          const lista = p.locales || [];
          setLocales(lista);
          if (lista[0]) setLocalId(lista[0].id);
        }
      })
      .catch(() => { if (vivo) setEvento(null); });
    return () => { vivo = false; };
  }, [slug]);

  const localActivo = useMemo(
    () => locales.find((l) => l.id === localId) || null,
    [locales, localId],
  );

  /* Cambiar de local limpia el carrito: nunca se mezclan platos de dos negocios (PO09). */
  const elegirLocal = (id) => {
    if (id === localId) return;
    setLocalId(id);
    setCarrito({});
    setRecibo(null);
    setError(null);
  };

  const sumarPlato = (platoId, delta) => {
    setCarrito((prev) => {
      const next = Math.max(0, Number(prev[platoId] || 0) + delta);
      const copia = { ...prev };
      if (next === 0) delete copia[platoId];
      else copia[platoId] = next;
      return copia;
    });
  };

  const resumenCarrito = useMemo(() => {
    if (!localActivo) return { items: [], total: 0, unidades: 0 };
    const items = [];
    let total = 0;
    let unidades = 0;
    for (const plato of localActivo.platos || []) {
      const qty = Number(carrito[plato.id] || 0);
      if (qty > 0) {
        items.push({ plato_id: plato.id, nombre: plato.nombre, precio_cop: plato.precio_cop, cantidad: qty });
        total += Number(plato.precio_cop) * qty;
        unidades += qty;
      }
    }
    return { items, total, unidades };
  }, [localActivo, carrito]);

  const enviarPedido = async (e) => {
    e.preventDefault();
    if (!evento || !localActivo || resumenCarrito.items.length === 0) return;
    setError(null);
    setEnviando(true);
    try {
      const res = await gastronomiaApi.crearPedidoApp(evento.id, localActivo.id, {
        items: resumenCarrito.items.map((i) => ({ plato_id: i.plato_id, cantidad: i.cantidad })),
        cliente_nombre: clienteNombre,
        cliente_email: clienteEmail,
        medio_pago: medioPago,
      });
      setRecibo(res);
      try { localStorage.setItem(CLAVE_RECIBO(slug), JSON.stringify(res)); } catch { /* almacenamiento no disponible */ }
      setCarrito({});
    } catch (err) {
      setError(err?.response?.data?.error || 'No se pudo iniciar el pedido.');
    } finally {
      setEnviando(false);
    }
  };

  if (evento === undefined) return <section className="px-4 sm:px-6 lg:px-10 py-20 max-w-[1440px] mx-auto"><GLoader message="Cargando plazoleta…" /></section>;
  if (!evento) return <EventoNoEncontrado />;

  return (
    <section className="px-4 sm:px-6 lg:px-10 py-10 max-w-[1440px] mx-auto space-y-6 cristal-route-enter">
      <BarraEvento actual="gastronomia" evento={evento} />

      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Plazoleta gastronómica</h1>
        <p className="text-[14px] text-text-2">
          Elige un local, arma tu pedido y paga directo a la cuenta del negocio. Cada pedido genera su propio QR de entrega.
        </p>
      </div>

      {!ingreso.validado ? (
        <div
          className="rounded-2xl border px-4 py-4 space-y-3"
          style={{ borderColor: `${acento}73`, backgroundColor: `${acento}1A` }}
        >
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <p className="text-[13.5px] font-bold text-text-1">
                Los pedidos se activan al validar tu entrada QR en puerta
              </p>
              <p className="text-[12.5px] text-text-2">
                Puedes explorar la carta y precios ahora; en cuanto ingreses al recinto podrás enviar pedidos sin fila.
              </p>
            </div>
            {permiteSimulacionDemo(slug) && (
              <button
                type="button"
                onClick={() => activarIngresoRecinto(slug, { codigo: 'MESA-04', nombre: 'Valeria Mendoza' })}
                style={{ backgroundColor: acento, color: textoAcento }}
                className="rounded-xl px-3.5 py-2 text-[13px] font-bold shrink-0"
              >
                Simular ingreso en puerta (demo)
              </button>
            )}
          </div>
          <form onSubmit={verificarCodigoIngreso} className="flex flex-col sm:flex-row gap-2 max-w-md">
            <input
              type="text"
              value={codigoValidar}
              onChange={(e) => setCodigoValidar(e.target.value.toUpperCase())}
              placeholder="Código de tu boleta ya escaneada"
              className="flex-1 rounded-xl border border-border-2 bg-bg px-3.5 py-2 text-[13.5px] font-mono text-text-1"
            />
            <button
              type="submit"
              disabled={validandoQr}
              style={{ backgroundColor: acento, color: textoAcento }}
              className="rounded-xl px-4 py-2 text-[13px] font-bold disabled:opacity-50"
            >
              {validandoQr ? 'Verificando…' : 'Verificar ingreso'}
            </button>
          </form>
          {errorValidar && <p className="text-[12.5px] text-danger">{errorValidar}</p>}
        </div>
      ) : (
        <div className="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2.5 text-[13px] font-semibold text-emerald-300">
          Ingreso validado en puerta {ingreso.codigo ? `(${ingreso.codigo})` : ''} · Pedidos en Plazoleta POS activos.
        </div>
      )}

      {locales.length === 0 ? (
        <div className="cristal-surface p-8 text-center text-sm text-text-2">
          Este evento todavía no tiene locales gastronómicos publicados.
        </div>
      ) : (
        <>
          {/* Selector de locales */}
          <div className="flex gap-2.5 overflow-x-auto pb-1">
            {locales.map((l) => (
              <button
                key={l.id}
                type="button"
                onClick={() => elegirLocal(l.id)}
                style={l.id === localId ? { borderColor: acento, backgroundColor: `${acento}30` } : undefined}
                className={`cristal-press shrink-0 rounded-2xl border px-4 py-3 text-left ${
                  l.id === localId
                    ? 'text-text-1'
                    : 'border-border-1 bg-surface text-text-2 hover:text-text-1'
                }`}
              >
                <div className="font-bold text-[14px]">{l.nombre}</div>
                <div className="text-[12px] text-text-2">
                  {l.punto_codigo ? `Punto ${l.punto_codigo} · ` : ''}~{l.tiempo_estimado_min || 12} min
                </div>
              </button>
            ))}
          </div>

          {recibo && (
            <div className="cristal-surface p-6 space-y-4 border-2 border-[#14644E]/40">
              <GestBotChefEscena estado={recibo.pedido?.estado_cocina || 'confirmado'} />
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div>
                  <span className="rounded-full bg-[#14644E] px-3 py-1 text-[12px] font-semibold text-white">
                    Orden #{recibo.pedido?.numero_orden} · Pago directo al local
                  </span>
                  <h2 className="mt-2 text-xl font-bold">Comprobante de pedido</h2>
                  <p className="text-[13px] text-text-2">
                    Presenta este QR o el código manual <b>{recibo.pedido?.codigo_corto}</b> en el punto {localActivo?.punto_codigo || localActivo?.nombre} cuando se confirme el pago.
                  </p>
                </div>
                <div className="rounded-2xl bg-white p-4 border border-black/10">
                  <QRCodeSVG value={recibo.pedido?.codigo_qr || 'POS-GESTEK'} size={132} marginSize={4} />
                </div>
              </div>
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="font-mono text-[13.5px] text-text-2">
                  {recibo.pedido?.codigo_qr} · Total {cop(recibo.pedido?.total_cop)}
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  {localActivo && (
                    <Link
                      to={`/explorar/${slug}/mapa?destino=${encodeURIComponent(localActivo.nombre)}`}
                      className="rounded-xl border border-border-2 bg-bg px-3.5 py-2 text-[13px] font-bold text-text-1 hover:opacity-90"
                    >
                      Ubicar en el mapa
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => guardarRecibo(null)}
                    className="rounded-xl border border-border-2 bg-bg px-3.5 py-2 text-[13px] font-semibold text-text-2 hover:text-text-1"
                  >
                    Nuevo pedido
                  </button>
                  <button
                    type="button"
                    onClick={() => setQrPantallaCompleta(true)}
                    style={{ backgroundColor: acento, color: textoAcento }}
                    className="rounded-xl px-4 py-2 text-[13.5px] font-bold hover:opacity-90 transition"
                  >
                    Mostrar QR en mostrador
                  </button>
                </div>
              </div>
            </div>
          )}

          {qrPantallaCompleta && recibo && (
            <div
              role="dialog"
              aria-modal="true"
              aria-label="QR de reclamo de pedido"
              className="fixed inset-0 z-[9998] bg-white text-[#141417] flex flex-col items-center justify-between p-6 sm:p-10 animate-[fadeIn_0.2s_ease_both]"
            >
              <div className="w-full max-w-md flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-2 rounded-full bg-emerald-100 text-emerald-900 px-3.5 py-1.5 text-[13px] font-bold">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 animate-pulse" />
                  Orden #{recibo.pedido?.numero_orden}
                </span>
                <button
                  type="button"
                  onClick={() => setQrPantallaCompleta(false)}
                  className="rounded-full border border-black/15 px-4 py-2 text-[14px] font-bold text-[#141417]"
                >
                  Cerrar
                </button>
              </div>
              <div className="flex flex-col items-center text-center space-y-4 my-auto">
                <h2 className="text-[24px] font-bold font-display text-[#141417]">{localActivo?.nombre}</h2>
                <div className="rounded-3xl border-4 border-[#141417] bg-white p-5 shadow-xl">
                  <QRCodeSVG value={recibo.pedido?.codigo_qr || 'POS-GESTEK'} size={250} level="M" includeMargin={false} />
                </div>
                <p className="font-mono text-[26px] font-bold tracking-[0.18em] text-[#141417]">
                  {recibo.pedido?.codigo_corto}
                </p>
                <p className="text-[15px] text-neutral-600">
                  Total pagado: <b>{cop(recibo.pedido?.total_cop)}</b>
                </p>
              </div>
              <p className="text-[13px] text-neutral-500 text-center">
                Presenta este código en el punto {localActivo?.punto_codigo || localActivo?.nombre}.
              </p>
            </div>
          )}

          {localActivo && (
            <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-5 items-start">
              {/* Carta del local */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="min-w-0">
                    <h2 className="text-[18px] font-bold text-text-1 truncate">{localActivo.nombre}</h2>
                    {localActivo.punto_codigo && (
                      <p className="text-[12.5px] text-text-3">Punto de retiro {localActivo.punto_codigo}</p>
                    )}
                  </div>
                  <Link
                    to={`/explorar/${slug}/mapa?destino=${encodeURIComponent(localActivo.nombre)}`}
                    style={{ borderColor: `${acento}73`, backgroundColor: `${acento}1F`, color: acento }}
                    className="rounded-full border px-3 py-1 text-[12px] font-bold hover:opacity-90 shrink-0"
                  >
                    Ubicar en el mapa
                  </Link>
                </div>
                {(localActivo.platos || []).map((plato) => {
                  const qty = Number(carrito[plato.id] || 0);
                  return (
                    <div key={plato.id} className="cristal-surface p-4 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="font-semibold text-[15px]">{plato.nombre}</div>
                        {plato.descripcion && <p className="text-[13px] text-text-2 mt-0.5">{plato.descripcion}</p>}
                        <div className="mt-1 font-bold text-[15px]">{cop(plato.precio_cop)}</div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {qty > 0 && (
                          <button type="button" onClick={() => sumarPlato(plato.id, -1)} className="cristal-touch rounded-xl border border-border-1 px-3 py-1 font-bold">−</button>
                        )}
                        {qty > 0 && <span className="w-6 text-center font-semibold">{qty}</span>}
                        <button
                          type="button"
                          onClick={() => sumarPlato(plato.id, 1)}
                          style={{ backgroundColor: acento, color: textoAcento }}
                          className="cristal-touch rounded-xl px-3.5 py-1.5 font-bold text-[13.5px]"
                        >
                          {qty > 0 ? '+' : 'Agregar'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Carrito de un solo local */}
              <form onSubmit={enviarPedido} className="cristal-surface p-5 space-y-4 sticky top-20">
                <h2 className="text-lg font-bold">Tu pedido en {localActivo.nombre}</h2>
                {resumenCarrito.items.length === 0 ? (
                  <p className="text-[13px] text-text-2">Agrega platos de este local para continuar.</p>
                ) : (
                  <div className="space-y-2 text-[14px]">
                    {resumenCarrito.items.map((it) => (
                      <div key={it.plato_id} className="flex justify-between gap-2">
                        <span className="truncate">{it.cantidad}× {it.nombre}</span>
                        <span className="font-medium shrink-0">{cop(it.precio_cop * it.cantidad)}</span>
                      </div>
                    ))}
                    <div className="border-t border-border-1 pt-2 flex justify-between font-bold text-[16px]">
                      <span>Total</span>
                      <span>{cop(resumenCarrito.total)}</span>
                    </div>
                  </div>
                )}

                {error && (
                  <div className="rounded-xl border border-[#9D3432]/30 dark:border-[#FCA5A5]/40 bg-[#9D3432]/10 p-3 text-[13px] text-[#9D3432] dark:text-[#FCA5A5]">{error}</div>
                )}

                <input
                  value={clienteNombre}
                  onChange={(e) => setClienteNombre(e.target.value)}
                  placeholder="Tu nombre para llamar el pedido"
                  required
                  className="cristal-field w-full border border-border-1 bg-surface px-3.5 py-2 text-[14px]"
                />
                <input
                  type="email"
                  value={clienteEmail}
                  onChange={(e) => setClienteEmail(e.target.value)}
                  placeholder="Correo para tu recibo (opcional)"
                  className="cristal-field w-full border border-border-1 bg-surface px-3.5 py-2 text-[14px]"
                />

                <div className="flex gap-2">
                  {['wompi', 'mercadopago'].map((prov) => (
                    <button
                      key={prov}
                      type="button"
                      onClick={() => setMedioPago(prov)}
                      style={medioPago === prov ? { borderColor: acento, backgroundColor: acento, color: textoAcento } : undefined}
                      className={`cristal-press flex-1 rounded-xl border py-2 text-[13.5px] font-bold ${
                        medioPago === prov ? '' : 'border-border-2 bg-surface text-text-2'
                      }`}
                    >
                      {prov === 'wompi' ? 'Wompi' : 'Mercado Pago'}
                    </button>
                  ))}
                </div>

                <button
                  type="submit"
                  disabled={!ingreso.validado || enviando || resumenCarrito.items.length === 0}
                  style={{ backgroundColor: acento, color: textoAcento }}
                  className="cristal-touch cristal-press w-full rounded-2xl font-bold py-3 text-[15px] disabled:opacity-50"
                >
                  {!ingreso.validado
                    ? 'Valida tu entrada QR en puerta para pedir'
                    : enviando
                      ? 'Creando pedido…'
                      : `Pagar ${cop(resumenCarrito.total)}`}
                </button>
              </form>
            </div>
          )}
        </>
      )}
    </section>
  );
}
