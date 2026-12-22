/* src/components/public/PerfilQrSinLoginCard.jsx
 * Edición del perfil QR marca blanca en /mi-ticket/:codigo sin iniciar sesión,
 * autenticada por mi_ticket_token (?token=...) o qr_token de la boleta. */
import { useEffect, useState } from 'react';
import { trazabilidadApi } from '../../api/trazabilidad.js';
import { useToast } from '../../context/ToastContext.jsx';

const COLORES_TEMA = ['#14644E', '#1F2937', '#8B5CF6', '#B45309', '#BE123C', '#0F766E'];

export default function PerfilQrSinLoginCard({ ticket, tokenUrl = '' }) {
  const { success, error: toastErr } = useToast();
  const [token, setToken] = useState(tokenUrl || ticket?.qr_token || '');
  const [emailVerif, setEmailVerif] = useState('');
  const [abierto, setAbierto] = useState(Boolean(tokenUrl));
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [form, setForm] = useState({
    opt_in: false,
    nombre_publico: ticket?.nombre || '',
    cargo: '',
    empresa: '',
    bio: '',
    email_publico: '',
    telefono: '',
    tema_color: '#14644E',
    linkedin: '',
  });

  useEffect(() => {
    if (!ticket?.codigo) return undefined;
    let vivo = true;
    setCargando(true);
    trazabilidadApi.obtenerPerfilQr(ticket.codigo)
      .then((d) => {
        if (!vivo) return;
        const p = d?.perfil;
        if (p) {
          const linkLi = (p.enlaces || []).find((e) => e.tipo === 'linkedin')?.url || '';
          setForm({
            opt_in: Boolean(d.opt_in ?? p.opt_in),
            nombre_publico: p.nombre_publico || ticket.nombre || '',
            cargo: p.cargo || '',
            empresa: p.empresa || '',
            bio: p.bio || '',
            email_publico: p.email_publico || '',
            telefono: p.telefono || '',
            tema_color: p.tema_color || '#14644E',
            linkedin: linkLi,
          });
        }
      })
      /* boleta aún sin perfil QR registrado */
      .catch(() => {})
      .finally(() => { if (vivo) setCargando(false); });
    return () => { vivo = false; };
  }, [ticket?.codigo, ticket?.nombre]);

  const pedirEnlaceMagico = async (e) => {
    e.preventDefault();
    try {
      const resp = await trazabilidadApi.solicitarEnlaceMagico(ticket.codigo, {
        ...(ticket.qr_token ? { qr_token: ticket.qr_token } : {}),
        ...(emailVerif.trim() ? { email: emailVerif.trim() } : {}),
      });
      if (resp?.mi_ticket_token) {
        setToken(resp.mi_ticket_token);
        setAbierto(true);
        success('Acceso verificado sin contraseña. Ya puedes editar tu Tarjeta QR.');
      }
    } catch (err) {
      toastErr(err?.response?.data?.error || 'Verifica que el correo coincida con el de tu boleta.');
    }
  };

  const guardar = async (e) => {
    e.preventDefault();
    setGuardando(true);
    try {
      const enlaces = form.linkedin.trim()
        ? [{ tipo: 'linkedin', etiqueta: 'LinkedIn', url: form.linkedin.trim() }]
        : [];
      await trazabilidadApi.guardarPerfilQr(
        ticket.codigo,
        {
          opt_in: form.opt_in,
          nombre_publico: form.nombre_publico.trim(),
          cargo: form.cargo.trim(),
          empresa: form.empresa.trim(),
          bio: form.bio.trim(),
          email_publico: form.email_publico.trim(),
          telefono: form.telefono.trim(),
          tema_color: form.tema_color,
          enlaces,
        },
        token,
      );
      success(form.opt_in ? 'Tu Tarjeta QR quedó lista para compartir al escanear.' : 'Tarjeta QR desactivada.');
    } catch (err) {
      toastErr(err?.response?.data?.error || 'No se pudo guardar tu Tarjeta QR.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="mt-8 rounded-[24px] border border-border bg-surface/80 p-5 space-y-4 no-print">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-text-3">
            Tarjeta QR marca blanca · Sin crear cuenta
          </p>
          <h2 className="text-[16px] font-bold text-text-1 mt-0.5">
            Personaliza tu perfil para networking y stands
          </h2>
          <p className="text-[13px] text-text-2 mt-0.5">
            Si lo activas, cuando escaneen tu QR o manilla NFC en el evento se mostrará tu tarjeta con lo que elijas compartir.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setAbierto((v) => !v)}
          className="shrink-0 rounded-full border border-border bg-surface-2 hover:bg-surface-3 px-3.5 py-1.5 text-[13px] font-semibold text-text-1"
        >
          {abierto ? 'Ocultar' : (form.opt_in ? 'Editar tarjeta' : 'Configurar')}
        </button>
      </div>

      {abierto && (
        cargando ? (
          <p className="text-[13px] text-text-3">Cargando tu tarjeta...</p>
        ) : !token ? (
          <form onSubmit={pedirEnlaceMagico} className="space-y-3 rounded-2xl border border-border bg-surface-2/60 p-4">
            <p className="text-[13px] text-text-2">
              Confirma el correo con el que sacaste esta boleta para activar tu enlace mágico de edición:
            </p>
            <div className="flex gap-2">
              <input
                type="email"
                value={emailVerif}
                onChange={(e) => setEmailVerif(e.target.value)}
                placeholder="tu@correo.com"
                className="input flex-1"
                required
              />
              <button type="submit" className="btn-primary rounded-2xl px-4 text-[13px] font-semibold">
                Verificar
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={guardar} className="space-y-4">
            <label className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface-2/60 px-4 py-3 cursor-pointer">
              <span className="text-[14px] font-semibold text-text-1">
                Compartir mi Tarjeta QR al escanear mi escarapela
              </span>
              <input
                type="checkbox"
                checked={form.opt_in}
                onChange={(e) => setForm((f) => ({ ...f, opt_in: e.target.checked }))}
                className="h-5 w-5 accent-[#14644E]"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                value={form.nombre_publico}
                onChange={(e) => setForm((f) => ({ ...f, nombre_publico: e.target.value }))}
                placeholder="Nombre público"
                className="input"
              />
              <input
                value={form.cargo}
                onChange={(e) => setForm((f) => ({ ...f, cargo: e.target.value }))}
                placeholder="Cargo o especialidad"
                className="input"
              />
              <input
                value={form.empresa}
                onChange={(e) => setForm((f) => ({ ...f, empresa: e.target.value }))}
                placeholder="Empresa o proyecto"
                className="input"
              />
              <input
                value={form.email_publico}
                onChange={(e) => setForm((f) => ({ ...f, email_publico: e.target.value }))}
                placeholder="Correo público (opcional)"
                className="input"
              />
              <input
                value={form.telefono}
                onChange={(e) => setForm((f) => ({ ...f, telefono: e.target.value }))}
                placeholder="Teléfono o WhatsApp (opcional)"
                className="input"
              />
              <input
                value={form.linkedin}
                onChange={(e) => setForm((f) => ({ ...f, linkedin: e.target.value }))}
                placeholder="Enlace de LinkedIn o portafolio"
                className="input"
              />
            </div>

            <textarea
              rows={2}
              value={form.bio}
              onChange={(e) => setForm((f) => ({ ...f, bio: e.target.value }))}
              placeholder="Qué buscas o qué ofreces en el evento (opcional)"
              className="input w-full"
            />

            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2">
                <span className="text-[12px] font-semibold text-text-3">Color de tarjeta:</span>
                {COLORES_TEMA.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, tema_color: c }))}
                    aria-label={`Color ${c}`}
                    className={`w-6 h-6 rounded-full border-2 transition-transform ${
                      form.tema_color === c ? 'scale-110 border-text-1' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
              <button
                type="submit"
                disabled={guardando}
                className="btn-primary rounded-full px-5 py-2 text-[13.5px] font-semibold"
              >
                {guardando ? 'Guardando...' : 'Guardar Tarjeta QR'}
              </button>
            </div>
          </form>
        )
      )}
    </div>
  );
}
