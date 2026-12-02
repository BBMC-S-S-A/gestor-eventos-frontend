import { useState } from 'react';
import { Link } from 'react-router-dom';
import { API } from '../../lib/apiUrl.js';
import {
  CORREO_COTIZAR, PREGUNTAS, PREOCUPACIONES, esGratis, solucionPara,
  resumenRespuestas, mailtoCotizar,
} from '../../lib/cotizar.js';

/* «Cotiza tu evento»: asistente de 3 pasos. No muestra precios; la solución se
   calcula aquí y el desenlace es «Solicitar una reunión» (o empezar gratis si
   el evento es pequeño). */

const PASOS = ['Tu evento', 'Lo que te preocupa', 'Tu solución'];
const CAMPO = 'w-full rounded-xl border border-border-2 bg-surface px-4 py-3 text-base text-text-1 focus:outline-none focus:ring-2 focus:ring-primary/40';

function Opcion({ activa, onClick, children }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={activa}
      className={`min-h-[52px] rounded-xl border px-4 py-3 text-left text-base font-medium transition-colors ${
        activa ? 'border-primary bg-primary/10 text-text-1' : 'border-border-2 bg-surface text-text-2 hover:border-primary/50'}`}>
      {children}
    </button>
  );
}

export default function CotizarPage() {
  const [paso, setPaso] = useState(0);
  const [r, setR] = useState({ preocupaciones: [] });
  const [f, setF] = useState({ nombre: '', correo: '', telefono: '', empresa: '', fecha: '', mensaje: '', web: '' });
  const [estado, setEstado] = useState('idle'); // idle | enviando | ok | error
  const [error, setError] = useState('');

  const completo = PREGUNTAS.every((p) => r[p.id]);
  const gratis = esGratis(r);
  const solucion = solucionPara(r);
  const set = (k) => (e) => setF((v) => ({ ...v, [k]: e.target.value }));

  const alternar = (id) => setR((v) => ({
    ...v,
    preocupaciones: v.preocupaciones.includes(id) ? v.preocupaciones.filter((x) => x !== id) : [...v.preocupaciones, id],
  }));

  async function enviar(e) {
    e.preventDefault();
    setEstado('enviando'); setError('');
    try {
      const res = await fetch(`${API}/publico/cotizacion`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...f, respuestas: resumenRespuestas(r) }),
      });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(j.error || 'No pudimos enviar tu solicitud.');
      setEstado('ok');
    } catch (err) {
      setError(err.message || 'No pudimos enviar tu solicitud.');
      setEstado('error');
    }
  }

  if (estado === 'ok') {
    return (
      <section className="px-4 sm:px-8 py-16 max-w-xl mx-auto text-center">
        <h1 className="text-3xl font-bold font-display text-text-1 mb-3">¡Listo, recibimos tu solicitud!</h1>
        <p className="text-text-2 mb-8">Te escribiremos al correo que dejaste para agendar la reunión.</p>
        <Link to="/" className="inline-flex min-h-[48px] items-center rounded-xl bg-primary px-6 font-semibold text-white">Volver al inicio</Link>
      </section>
    );
  }

  return (
    <section className="px-4 sm:px-8 py-10 max-w-2xl mx-auto">
      <header className="mb-6">
        <h1 className="text-3xl sm:text-4xl font-bold font-display tracking-tight text-text-1 mb-2">Cotiza tu evento</h1>
        <p className="text-text-2">Cuéntanos de tu evento y te mostramos cómo lo resolvería GESTEK.</p>
        <ol className="mt-5 flex gap-2" aria-label="Pasos">
          {PASOS.map((n, i) => (
            <li key={n} className={`flex-1 rounded-full h-1.5 ${i <= paso ? 'bg-primary' : 'bg-surface-3'}`} aria-current={i === paso ? 'step' : undefined} title={n} />
          ))}
        </ol>
        <p className="mt-2 text-sm text-text-3">Paso {paso + 1} de 3 · {PASOS[paso]}</p>
      </header>

      {paso === 0 && (
        <div className="space-y-6">
          {PREGUNTAS.map((p) => (
            <fieldset key={p.id}>
              <legend className="font-semibold text-text-1 mb-2">{p.titulo}</legend>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {p.opciones.map(([v, txt]) => (
                  <Opcion key={v} activa={r[p.id] === v} onClick={() => setR((x) => ({ ...x, [p.id]: v }))}>{txt}</Opcion>
                ))}
              </div>
            </fieldset>
          ))}
        </div>
      )}

      {paso === 1 && (
        <div>
          <p className="font-semibold text-text-1 mb-2">¿Qué te preocupa? Elige todo lo que aplique.</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {PREOCUPACIONES.map((p) => (
              <Opcion key={p.id} activa={r.preocupaciones.includes(p.id)} onClick={() => alternar(p.id)}>{p.texto}</Opcion>
            ))}
          </div>
        </div>
      )}

      {paso === 2 && (
        <div className="space-y-6">
          {gratis && (
            <div className="rounded-2xl border border-primary/40 bg-primary/10 p-5">
              <h2 className="text-xl font-bold text-text-1 mb-1">Puedes hacerlo gratis</h2>
              <p className="text-text-2 mb-4">Para eventos de hasta 100 entradas, GESTEK es gratis. Crea tu cuenta y monta tu evento hoy.</p>
              <Link to="/register" className="inline-flex min-h-[48px] items-center rounded-xl bg-primary px-6 font-semibold text-white">Empieza gratis</Link>
            </div>
          )}

          {solucion.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-lg font-bold text-text-1">Así lo resolvemos</h2>
              {solucion.map((s) => (
                <div key={s.id} className="rounded-xl border border-border-2 bg-surface p-4">
                  <p className="text-xs uppercase tracking-wider text-text-3">{s.texto}</p>
                  <p className="font-semibold text-text-1">{s.funcion}</p>
                  <p className="text-sm text-text-2 mt-1">{s.como}</p>
                </div>
              ))}
            </div>
          )}

          <form onSubmit={enviar} className="space-y-3 rounded-2xl border border-border-2 bg-surface p-5">
            <h2 className="text-lg font-bold text-text-1">{gratis ? '¿Prefieres hablar con nosotros?' : 'Solicitar una reunión'}</h2>
            <input className={CAMPO} placeholder="Nombre *" required maxLength={120} value={f.nombre} onChange={set('nombre')} autoComplete="name" />
            <input className={CAMPO} type="email" placeholder="Correo *" required maxLength={160} value={f.correo} onChange={set('correo')} autoComplete="email" />
            <input className={CAMPO} type="tel" placeholder="WhatsApp o teléfono" maxLength={40} value={f.telefono} onChange={set('telefono')} autoComplete="tel" />
            <input className={CAMPO} placeholder="Empresa u organización" maxLength={160} value={f.empresa} onChange={set('empresa')} autoComplete="organization" />
            <label className="block text-sm text-text-2">Fecha aproximada del evento
              <input className={`${CAMPO} mt-1`} type="date" value={f.fecha} onChange={set('fecha')} />
            </label>
            <textarea className={CAMPO} rows={3} placeholder="Mensaje (opcional)" maxLength={2000} value={f.mensaje} onChange={set('mensaje')} />
            {/* Honeypot: invisible para personas, los bots lo llenan */}
            <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', height: 0, overflow: 'hidden' }}>
              <label>No llenar<input name="web" tabIndex={-1} autoComplete="off" value={f.web} onChange={set('web')} /></label>
            </div>
            <p className="text-xs text-text-3">
              Usamos tus datos solo para contactarte por esta solicitud. Más en nuestra{' '}
              <Link to="/privacidad" className="underline">política de privacidad</Link>.
            </p>
            {estado === 'error' && (
              <p role="alert" className="text-sm text-red-600">
                {error} También puedes escribirnos por correo.
              </p>
            )}
            <button type="submit" disabled={estado === 'enviando'}
              className="w-full min-h-[52px] rounded-xl bg-primary px-6 font-semibold text-white disabled:opacity-60">
              {estado === 'enviando' ? 'Enviando…' : 'Solicitar una reunión'}
            </button>
            <p className="text-sm text-text-2 text-center">
              o escríbenos a{' '}
              <a className="underline" href={mailtoCotizar(r, f)}>{CORREO_COTIZAR}</a>
            </p>
          </form>
        </div>
      )}

      <div className="mt-8 flex items-center justify-between gap-3">
        {paso > 0
          ? <button type="button" onClick={() => setPaso(paso - 1)} className="min-h-[48px] rounded-xl border border-border-2 px-5 font-medium text-text-2">Atrás</button>
          : <span />}
        {paso < 2 && (
          <button type="button" onClick={() => { setPaso(paso + 1); window.scrollTo?.(0, 0); }}
            disabled={paso === 0 && !completo}
            className="min-h-[48px] rounded-xl bg-primary px-6 font-semibold text-white disabled:opacity-40">
            Siguiente
          </button>
        )}
      </div>
    </section>
  );
}
