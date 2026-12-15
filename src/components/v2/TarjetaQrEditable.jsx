import { useEffect, useState } from 'react';
import { experienciaApi } from '../../api/experiencia.js';

/* Editor y vista previa de la Tarjeta QR marca blanca opt-in sin login (/mi-ticket).
   Usa exclusivamente campos snake_case del contrato v2 (docs/CONTRATOS_V2.md). */

export default function TarjetaQrEditable({ codigo, tokenInicial = '', qrToken = '', emailInicial = '', onGuardado }) {
  const [token, setToken] = useState(tokenInicial || qrToken || '');
  const [emailVerif, setEmailVerif] = useState(emailInicial || '');
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [form, setForm] = useState({
    opt_in: true,
    nombre_publico: '',
    cargo: '',
    empresa: '',
    bio: '',
    telefono: '',
    email_publico: '',
    tema_color: '#14644E',
    enlaces: [],
  });
  const [nuevoEnlace, setNuevoEnlace] = useState({ tipo: 'linkedin', etiqueta: 'LinkedIn', url: '' });

  useEffect(() => {
    if (!codigo) return;
    let vivo = true;
    setCargando(true);
    experienciaApi.leerPerfilQrPublico(codigo)
      .then((res) => {
        if (!vivo) return;
        const p = res?.perfil;
        if (p) {
          setForm({
            opt_in: Boolean(res.opt_in),
            nombre_publico: p.nombre_publico || '',
            cargo: p.cargo || '',
            empresa: p.empresa || '',
            bio: p.bio || '',
            telefono: p.telefono || '',
            email_publico: p.email_publico || '',
            tema_color: p.tema_color || '#14644E',
            enlaces: Array.isArray(p.enlaces) ? p.enlaces : [],
          });
        } else {
          setForm((prev) => ({ ...prev, opt_in: Boolean(res?.opt_in) }));
        }
      })
      .catch((e) => { if (vivo) setErrorMsg(e.message || 'No se pudo cargar la Tarjeta QR.'); })
      .finally(() => { if (vivo) setCargando(false); });
    return () => { vivo = false; };
  }, [codigo]);

  const solicitarEnlaceMagico = async () => {
    setErrorMsg('');
    setMensaje('');
    try {
      const res = await experienciaApi.emitirEnlaceMagicoMiTicket(codigo, {
        qr_token: qrToken || undefined,
        email: emailVerif || undefined,
      });
      if (res?.mi_ticket_token) {
        setToken(res.mi_ticket_token);
        setMensaje('Enlace mágico validado. Ya puedes editar tu Tarjeta QR.');
      }
    } catch (e) {
      setErrorMsg(e.message || 'No se pudo validar tu boleta.');
    }
  };

  const agregarEnlace = () => {
    const url = nuevoEnlace.url.trim();
    if (!/^https?:\/\//i.test(url)) {
      setErrorMsg('Ingresa una URL que empiece por https://');
      return;
    }
    setErrorMsg('');
    setForm((prev) => ({
      ...prev,
      enlaces: [...prev.enlaces, { ...nuevoEnlace, url }],
    }));
    setNuevoEnlace({ tipo: 'web', etiqueta: 'Sitio web', url: '' });
  };

  const quitarEnlace = (idx) => {
    setForm((prev) => ({ ...prev, enlaces: prev.enlaces.filter((_, i) => i !== idx) }));
  };

  const guardar = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setMensaje('');
    if (!token) {
      setErrorMsg('Valida primero tu boleta con el correo registrado o tu QR.');
      return;
    }
    setGuardando(true);
    try {
      const res = await experienciaApi.actualizarPerfilQrMiTicket(codigo, token, form);
      setMensaje('Tarjeta QR actualizada correctamente.');
      if (onGuardado) onGuardado(res);
    } catch (err) {
      setErrorMsg(err.message || 'No se pudo guardar el perfil QR.');
    } finally {
      setGuardando(false);
    }
  };

  if (cargando) {
    return (
      <div className="rounded-2xl border border-border bg-surface p-5 text-sm text-text-2">
        Cargando Tarjeta QR...
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
      {/* Vista previa de Tarjeta QR marca blanca */}
      <div className="rounded-3xl border border-border bg-surface p-6 shadow-sm flex flex-col justify-between gap-4">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-text-3">
            Vista previa de Tarjeta QR
          </span>
          <span
            className="px-2.5 py-1 rounded-full text-xs font-medium text-white"
            style={{ backgroundColor: form.tema_color || '#14644E' }}
          >
            {form.opt_in ? 'Visible al escanear' : 'Privada'}
          </span>
        </div>

        <div className="rounded-2xl border border-border bg-surface-2 p-5 space-y-3">
          <div className="flex items-center gap-3">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center text-white font-bold text-lg shrink-0"
              style={{ backgroundColor: form.tema_color || '#14644E' }}
            >
              {(form.nombre_publico || codigo || 'G').slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h3 className="text-lg font-bold text-text-1 truncate">
                {form.nombre_publico || 'Asistente del evento'}
              </h3>
              <p className="text-sm text-text-2 truncate">
                {[form.cargo, form.empresa].filter(Boolean).join(' en ') || 'Sin cargo ni empresa declarados'}
              </p>
            </div>
          </div>

          {form.bio && <p className="text-sm text-text-2 leading-relaxed">{form.bio}</p>}

          <div className="flex flex-wrap gap-2 text-xs text-text-2">
            {form.email_publico && (
              <span className="px-2.5 py-1 rounded-lg bg-surface border border-border">{form.email_publico}</span>
            )}
            {form.telefono && (
              <span className="px-2.5 py-1 rounded-lg bg-surface border border-border">{form.telefono}</span>
            )}
          </div>

          {form.enlaces.length > 0 && (
            <div className="flex flex-wrap gap-2 pt-1">
              {form.enlaces.map((en, idx) => (
                <a
                  key={`${en.url}-${idx}`}
                  href={en.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 rounded-xl text-xs font-medium bg-surface border border-border text-text-1 hover:border-primary transition-colors"
                >
                  {en.etiqueta || en.tipo}
                </a>
              ))}
            </div>
          )}
        </div>

        <p className="text-xs text-text-3">
          Boleta {codigo}. Si desactivas la visibilidad, tu QR sigue abriendo la puerta sin mostrar datos de contacto.
        </p>
      </div>

      {/* Formulario sin inicio de sesión */}
      <form onSubmit={guardar} className="rounded-3xl border border-border bg-surface p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-bold text-text-1">Personalizar Tarjeta QR</h3>
          <label className="inline-flex items-center gap-2 text-xs font-medium text-text-2 cursor-pointer">
            <input
              type="checkbox"
              checked={form.opt_in}
              onChange={(e) => setForm((p) => ({ ...p, opt_in: e.target.checked }))}
              className="rounded border-border"
            />
            Compartir al escanear
          </label>
        </div>

        {!token && (
          <div className="rounded-2xl border border-border bg-surface-2 p-3.5 space-y-2">
            <p className="text-xs text-text-2">
              Confirma el correo de tu boleta para habilitar la edición sin iniciar sesión.
            </p>
            <div className="flex gap-2">
              <input
                type="email"
                value={emailVerif}
                onChange={(e) => setEmailVerif(e.target.value)}
                placeholder="correo@ejemplo.com"
                className="input flex-1 text-sm"
              />
              <button type="button" onClick={solicitarEnlaceMagico} className="btn-secondary btn-sm">
                Validar boleta
              </button>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-text-2 mb-1">Nombre público</label>
            <input
              type="text"
              value={form.nombre_publico}
              onChange={(e) => setForm((p) => ({ ...p, nombre_publico: e.target.value }))}
              className="input w-full text-sm"
              maxLength={160}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-2 mb-1">Color de acento</label>
            <input
              type="color"
              value={form.tema_color || '#14644E'}
              onChange={(e) => setForm((p) => ({ ...p, tema_color: e.target.value }))}
              className="h-10 w-full rounded-xl border border-border bg-surface cursor-pointer"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-2 mb-1">Cargo</label>
            <input
              type="text"
              value={form.cargo}
              onChange={(e) => setForm((p) => ({ ...p, cargo: e.target.value }))}
              className="input w-full text-sm"
              maxLength={120}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-2 mb-1">Empresa</label>
            <input
              type="text"
              value={form.empresa}
              onChange={(e) => setForm((p) => ({ ...p, empresa: e.target.value }))}
              className="input w-full text-sm"
              maxLength={140}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-2 mb-1">Correo público</label>
            <input
              type="email"
              value={form.email_publico}
              onChange={(e) => setForm((p) => ({ ...p, email_publico: e.target.value }))}
              className="input w-full text-sm"
              maxLength={160}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-2 mb-1">Teléfono</label>
            <input
              type="tel"
              value={form.telefono}
              onChange={(e) => setForm((p) => ({ ...p, telefono: e.target.value }))}
              className="input w-full text-sm"
              maxLength={40}
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-text-2 mb-1">Resumen breve</label>
          <textarea
            rows={2}
            value={form.bio}
            onChange={(e) => setForm((p) => ({ ...p, bio: e.target.value }))}
            className="input w-full text-sm"
            maxLength={400}
          />
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-medium text-text-2">Enlaces de contacto</label>
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={nuevoEnlace.etiqueta}
              onChange={(e) => setNuevoEnlace((p) => ({ ...p, etiqueta: e.target.value }))}
              placeholder="Etiqueta"
              className="input w-32 text-sm"
            />
            <input
              type="url"
              value={nuevoEnlace.url}
              onChange={(e) => setNuevoEnlace((p) => ({ ...p, url: e.target.value }))}
              placeholder="https://linkedin.com/in/..."
              className="input flex-1 text-sm"
            />
            <button type="button" onClick={agregarEnlace} className="btn-secondary btn-sm">
              Añadir
            </button>
          </div>
          {form.enlaces.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {form.enlaces.map((en, i) => (
                <span key={`${en.url}-${i}`} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-2 border border-border text-xs text-text-1">
                  {en.etiqueta}
                  <button type="button" onClick={() => quitarEnlace(i)} className="text-danger font-bold" aria-label="Quitar enlace">
                    x
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {errorMsg && <p className="text-xs text-danger font-medium">{errorMsg}</p>}
        {mensaje && <p className="text-xs text-success font-medium">{mensaje}</p>}

        <button type="submit" disabled={guardando} className="btn-gradient w-full">
          {guardando ? 'Guardando cambios...' : 'Guardar Tarjeta QR'}
        </button>
      </form>
    </div>
  );
}
