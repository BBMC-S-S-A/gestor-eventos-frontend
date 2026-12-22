/* src/pages/public/RecuperarCompraPage.jsx — CU10: Recuperar compra (P0).
 * Permite recuperar boletas compradas como invitado mediante documento + correo
 * (respuesta siempre neutra) y canjear el enlace de un solo uso recibido por email. */

import { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import client from '../../api/client.js';

export default function RecuperarCompraPage() {
  const [params] = useSearchParams();
  const tokenUrl = params.get('token') || '';

  const [documento, setDocumento] = useState('');
  const [email, setEmail] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [mensaje, setMensaje] = useState(null);
  const [error, setError] = useState(null);
  const [boletas, setBoletas] = useState(null);

  useEffect(() => {
    if (!tokenUrl) return;
    setEnviando(true);
    setError(null);
    client.post('/ventas/recuperar/canjear', { token: tokenUrl })
      .then((r) => setBoletas(r.data?.boletas || []))
      .catch((e) => setError(e?.response?.data?.error || 'El enlace de recuperación es inválido o ya expiró.'))
      .finally(() => setEnviando(false));
  }, [tokenUrl]);

  const solicitar = async (e) => {
    e.preventDefault();
    setError(null);
    setMensaje(null);
    setEnviando(true);
    try {
      const r = await client.post('/ventas/recuperar/solicitar', { documento, email });
      setMensaje(r.data?.mensaje || 'Si encontramos compras asociadas, enviamos un enlace de un solo uso a tu correo.');
    } catch (err) {
      setError(err?.response?.data?.error || 'Revisa tu documento y correo e inténtalo de nuevo.');
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-10 cristal-route-enter">
      <div className="cristal-surface p-6 sm:p-8 space-y-5">
        <div>
          <span className="inline-block rounded-full bg-[#FFDB65]/35 px-3 py-1 text-[12px] font-semibold">
            Recuperar compra
          </span>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight">
            {tokenUrl ? 'Tus entradas recuperadas' : 'Encuentra tus boletas'}
          </h1>
          <p className="mt-1.5 text-[15px] text-text-2 leading-relaxed">
            {tokenUrl
              ? 'Este enlace es de un solo uso. Guarda o abre tus pases directamente desde aquí.'
              : 'Ingresa el documento y correo con el que realizaste la compra. Te enviaremos un enlace seguro de un solo uso.'}
          </p>
        </div>

        {error && (
          <div role="alert" className="rounded-2xl border border-[#9D3432]/30 dark:border-[#FCA5A5]/45 bg-[#9D3432]/10 px-4 py-3 text-[14px] text-[#9D3432] dark:text-[#FCA5A5] font-medium">
            {error}
          </div>
        )}

        {mensaje && (
          <div role="status" className="rounded-2xl border border-[#14644E]/30 dark:border-[#6EE7B7]/45 bg-[#14644E]/10 px-4 py-3 text-[14px] text-[#14644E] dark:text-[#6EE7B7] font-medium">
            {mensaje}
          </div>
        )}

        {Array.isArray(boletas) ? (
          <div className="space-y-3">
            {boletas.length === 0 ? (
              <p className="text-sm text-text-2">No se encontraron boletas activas para este correo.</p>
            ) : (
              boletas.map((b) => (
                <div key={b.id || b.codigo} className="flex items-center justify-between gap-3 rounded-2xl border border-border-1 bg-surface-2/40 p-4">
                  <div className="min-w-0">
                    <div className="font-mono text-[14px] font-semibold">{b.codigo}</div>
                    <div className="text-[13px] text-text-2 truncate">{b.guest_nombre || b.guest_email} · {b.estado}</div>
                  </div>
                  <Link to={`/mi-ticket/${b.codigo}`} className="btn-primary btn-sm shrink-0">
                    Ver pase
                  </Link>
                </div>
              ))
            )}
          </div>
        ) : !tokenUrl && (
          <form onSubmit={solicitar} className="space-y-4">
            <div>
              <label htmlFor="recup-doc" className="block text-[14px] font-medium mb-1.5">Documento de identidad</label>
              <input
                id="recup-doc"
                type="text"
                required
                value={documento}
                onChange={(e) => setDocumento(e.target.value)}
                placeholder="Ej. 1012345678"
                className="cristal-field w-full border border-border-1 bg-surface px-4 py-2.5 text-[15px]"
              />
            </div>
            <div>
              <label htmlFor="recup-email" className="block text-[14px] font-medium mb-1.5">Correo electrónico</label>
              <input
                id="recup-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="correo@ejemplo.com"
                className="cristal-field w-full border border-border-1 bg-surface px-4 py-2.5 text-[15px]"
              />
            </div>
            <button
              type="submit"
              disabled={enviando}
              className="cristal-touch cristal-press w-full rounded-2xl bg-[#141417] text-white dark:bg-[#FFDB65] dark:text-[#141417] font-semibold py-3 text-[15px] disabled:opacity-60"
            >
              {enviando ? 'Enviando enlace...' : 'Enviar enlace de recuperación'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
