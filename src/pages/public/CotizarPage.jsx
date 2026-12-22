import { useState } from 'react';
import { Link } from 'react-router-dom';
import { API } from '../../lib/apiUrl.js';
import {
  CORREO_COTIZAR, PREGUNTAS, PREOCUPACIONES, esGratis, solucionPara,
  resumenRespuestas, mailtoCotizar,
} from '../../lib/cotizar.js';

/* «Cotiza tu evento»: configurador interactivo de 3 pasos con arquitectura en vivo.
   Ancho completo (max-w-[1440px]), estilo Ranura + Bahnschrift y cero flechas. */

const PASOS = ['Tu evento', 'Lo que te preocupa', 'Tu solución'];
const CAMPO = 'w-full rounded-xl border border-border-2 bg-bg px-4 py-3.5 text-[16px] text-text-1 focus:outline-none focus:ring-2 focus:ring-primary/40';

const MODULOS_EXTRA = [
  { id: 'puerta-offline', nombre: 'Puerta QR sin internet', desc: 'Cola local y sincronización automática ante caídas de red.' },
  { id: 'mapa-3d',        nombre: 'Recinto 2D y 3D interactivo', desc: 'Mapa con stands, concurrencia en vivo y rutas.' },
  { id: 'pos-comida',     nombre: 'Plazoleta Gastronómica POS', desc: 'Pedidos por local, tablero de cocina y arqueo.' },
  { id: 'torneos',        nombre: 'Torneos y arena en vivo', desc: 'Llaves, actas arbitrales y ranking en pantalla.' },
  { id: 'escarapelas',    nombre: 'Escarapelas y manillas NFC', desc: 'Acreditación ágil y perfiles QR para rueda de negocios.' },
  { id: 'gestbot',        nombre: 'GestBot IA en tu panel', desc: 'Asistente contextual para configurar y consultar operación.' },
];

function Opcion({ activa, onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={activa}
      className={`min-h-[58px] rounded-2xl border px-5 py-3.5 text-left text-[16px] font-semibold transition-all flex items-center justify-between gap-3 ${
        activa
          ? 'border-[#FFDB65] bg-[#FFDB65]/15 text-text-1 shadow-sm'
          : 'border-border-2 bg-surface hover:bg-surface-2 text-text-2 hover:border-primary/50'
      }`}
    >
      <span>{children}</span>
      <span
        className={`h-5 w-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-colors ${
          activa ? 'border-[#FFDB65] bg-[#FFDB65]' : 'border-border-2'
        }`}
        aria-hidden="true"
      >
        {activa && <span className="h-2 w-2 rounded-full bg-[#141417]" />}
      </span>
    </button>
  );
}

export default function CotizarPage() {
  const [paso, setPaso] = useState(0);
  const [r, setR] = useState({ preocupaciones: [] });
  const [modulos, setModulos] = useState(['puerta-offline']);
  const [f, setF] = useState({ nombre: '', correo: '', telefono: '', empresa: '', fecha: '', mensaje: '', web: '' });
  const [estado, setEstado] = useState('idle');
  const [error, setError] = useState('');

  const completo = PREGUNTAS.every((p) => r[p.id]);
  const gratis = esGratis(r);
  const solucion = solucionPara(r);
  const set = (k) => (e) => setF((v) => ({ ...v, [k]: e.target.value }));

  const alternar = (id) => setR((v) => ({
    ...v,
    preocupaciones: v.preocupaciones.includes(id)
      ? v.preocupaciones.filter((x) => x !== id)
      : [...v.preocupaciones, id],
  }));

  const alternarModulo = (id) => setModulos((prev) => (
    prev.includes(id) ? prev.filter((m) => m !== id) : [...prev, id]
  ));

  const nombresModulos = MODULOS_EXTRA.filter((m) => modulos.includes(m.id)).map((m) => m.nombre);
  const resumenActual = resumenRespuestas(r);
  const preguntasRespondidas = PREGUNTAS.filter((p) => Boolean(r[p.id])).length;
  const avancePct = Math.round(((preguntasRespondidas + (r.preocupaciones.length > 0 ? 1 : 0) + (paso === 2 ? 1 : 0)) / (PREGUNTAS.length + 2)) * 100);

  async function enviar(e) {
    e.preventDefault();
    setEstado('enviando');
    setError('');
    try {
      const notaModulos = nombresModulos.length ? `Módulos de interés: ${nombresModulos.join(', ')}.` : '';
      const mensajeFinal = [f.mensaje.trim(), notaModulos].filter(Boolean).join('\n');
      const res = await fetch(`${API}/publico/cotizacion`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...f, mensaje: mensajeFinal, respuestas: resumenRespuestas(r) }),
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
      <section className="px-4 sm:px-6 lg:px-10 py-20 max-w-2xl mx-auto text-center space-y-5">
        <span className="inline-flex items-center gap-2 rounded-full bg-emerald-500/15 border border-emerald-500/40 px-4 py-1.5 text-[13px] font-bold text-emerald-400">
          Solicitud confirmada
        </span>
        <h1 className="text-[36px] sm:text-[46px] font-bold font-display text-text-1">¡Listo, recibimos tu solicitud!</h1>
        <p className="text-[18px] text-text-2 leading-relaxed">
          Te escribiremos al correo que dejaste para agendar la reunión con la propuesta lista para tu evento.
        </p>
        <div className="pt-3">
          <Link to="/" className="gk-btn gk-btn-gold !px-8 !py-3.5 !text-[16px]">Volver al inicio</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="px-4 sm:px-6 lg:px-10 py-10 sm:py-14 max-w-[1440px] mx-auto">
      <header className="mb-8 rounded-3xl border border-border-2 bg-surface/65 p-6 sm:p-9">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-[#FFDB65]/20 border border-[#FFDB65]/40 px-3.5 py-1 text-[13px] font-bold uppercase tracking-wider text-text-1">
              <span className="h-2 w-2 rounded-full bg-[#FFDB65]" />
              Configurador interactivo
            </span>
            <h1 className="mt-3 text-[34px] sm:text-[50px] font-bold font-display tracking-tight text-text-1 leading-[1.08]">
              Cotiza tu evento
            </h1>
            <p className="mt-2.5 text-[17px] sm:text-[19px] text-text-2 leading-relaxed">
              Cuéntanos de tu evento y arma en vivo la arquitectura que GESTEK desplegaría para tu operación.
            </p>
          </div>

          {/* Stepper clicable de 3 pasos */}
          <ol className="grid grid-cols-3 gap-2 sm:min-w-[420px]" aria-label="Pasos">
            {PASOS.map((n, i) => {
              const habilitado = i === 0 || (i > 0 && completo);
              const activo = i === paso;
              const listo = i < paso;
              return (
                <li key={n} aria-current={activo ? 'step' : undefined}>
                  <button
                    type="button"
                    disabled={!habilitado}
                    onClick={() => habilitado && setPaso(i)}
                    className={`w-full rounded-2xl border px-3.5 py-3 text-left transition-all disabled:opacity-45 ${
                      activo
                        ? 'border-[#FFDB65] bg-[#FFDB65]/15 text-text-1'
                        : listo
                          ? 'border-emerald-500/40 bg-emerald-500/10 text-text-1'
                          : 'border-border-2 bg-surface text-text-2'
                    }`}
                  >
                    <p className="text-[11.5px] font-bold uppercase tracking-wider text-text-3">Paso {i + 1}</p>
                    <p className="text-[14px] font-bold truncate">{n}</p>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      </header>

      <div className="grid lg:grid-cols-[1.25fr_0.75fr] gap-8 items-start">
        {/* Columna izquierda: Pasos interactivos */}
        <div className="rounded-3xl border border-border-2 bg-surface/55 p-6 sm:p-8 space-y-7">
          {paso === 0 && (
            <div className="space-y-7">
              {PREGUNTAS.map((p) => (
                <fieldset key={p.id}>
                  <legend className="text-[19px] font-bold text-text-1 mb-3">{p.titulo}</legend>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {p.opciones.map(([v, txt]) => (
                      <Opcion key={v} activa={r[p.id] === v} onClick={() => setR((x) => ({ ...x, [p.id]: v }))}>
                        {txt}
                      </Opcion>
                    ))}
                  </div>
                </fieldset>
              ))}
            </div>
          )}

          {paso === 1 && (
            <div className="space-y-8">
              <div>
                <h2 className="text-[21px] font-bold text-text-1 mb-1.5">¿Qué te preocupa? Elige todo lo que aplique.</h2>
                <p className="text-[15.5px] text-text-2 mb-4">Cada reto activa una solución concreta en tu propuesta.</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {PREOCUPACIONES.map((p) => (
                    <Opcion key={p.id} activa={r.preocupaciones.includes(p.id)} onClick={() => alternar(p.id)}>
                      {p.texto}
                    </Opcion>
                  ))}
                </div>
              </div>

              <div className="pt-5 border-t border-border">
                <h2 className="text-[20px] font-bold text-text-1 mb-1.5">Módulos que quieres incluir</h2>
                <p className="text-[15px] text-text-2 mb-4">Activa las capacidades que te gustaría probar en la demostración.</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {MODULOS_EXTRA.map((m) => {
                    const activo = modulos.includes(m.id);
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => alternarModulo(m.id)}
                        aria-pressed={activo}
                        className={`rounded-2xl border p-4 text-left transition-all ${
                          activo
                            ? 'border-[#FFDB65] bg-[#FFDB65]/15'
                            : 'border-border-2 bg-surface hover:bg-surface-2'
                        }`}
                      >
                        <p className="text-[15.5px] font-bold text-text-1">{m.nombre}</p>
                        <p className="mt-1 text-[13.5px] text-text-2 leading-snug">{m.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {paso === 2 && (
            <div className="space-y-6">
              {gratis && (
                <div className="rounded-2xl border border-[#FFDB65]/50 bg-[#FFDB65]/12 p-6 space-y-3">
                  <h2 className="text-[22px] font-bold text-text-1">Puedes hacerlo gratis</h2>
                  <p className="text-[16px] text-text-2 leading-relaxed">
                    Para eventos de hasta 100 entradas, GESTEK es gratis. Crea tu cuenta y monta tu evento hoy mismo.
                  </p>
                  <Link to="/register" className="gk-btn gk-btn-gold inline-flex !px-7 !py-3 !text-[15.5px]">
                    Empieza gratis
                  </Link>
                </div>
              )}

              {solucion.length > 0 && (
                <div className="space-y-3">
                  <h2 className="text-[20px] font-bold text-text-1">Así lo resolvemos</h2>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {solucion.map((s) => (
                      <div key={s.id} className="rounded-2xl border border-border-2 bg-bg/70 p-4 space-y-1">
                        <p className="text-[12px] font-bold uppercase tracking-wider text-primary">{s.texto}</p>
                        <p className="text-[16px] font-bold text-text-1">{s.funcion}</p>
                        <p className="text-[14.5px] text-text-2 leading-relaxed">{s.como}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <form onSubmit={enviar} className="space-y-4 rounded-2xl border border-border-2 bg-bg/70 p-6">
                <h2 className="text-[20px] font-bold text-text-1">
                  {gratis ? '¿Prefieres hablar con nosotros?' : 'Solicitar una reunión'}
                </h2>
                <div className="grid sm:grid-cols-2 gap-3.5">
                  <input className={CAMPO} placeholder="Nombre *" required maxLength={120} value={f.nombre} onChange={set('nombre')} autoComplete="name" />
                  <input className={CAMPO} type="email" placeholder="Correo *" required maxLength={160} value={f.correo} onChange={set('correo')} autoComplete="email" />
                  <input className={CAMPO} type="tel" placeholder="WhatsApp o teléfono" maxLength={40} value={f.telefono} onChange={set('telefono')} autoComplete="tel" />
                  <input className={CAMPO} placeholder="Empresa u organización" maxLength={160} value={f.empresa} onChange={set('empresa')} autoComplete="organization" />
                </div>
                <label className="block text-[14.5px] font-medium text-text-2">
                  Fecha aproximada del evento
                  <input className={`${CAMPO} mt-1.5`} type="date" value={f.fecha} onChange={set('fecha')} />
                </label>
                <textarea
                  className={CAMPO}
                  rows={3}
                  placeholder="Cuéntanos detalles adicionales (opcional)"
                  maxLength={2000}
                  value={f.mensaje}
                  onChange={set('mensaje')}
                />
                {/* Honeypot: invisible para personas, los bots lo llenan */}
                <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', height: 0, overflow: 'hidden' }}>
                  <label>No llenar<input name="web" tabIndex={-1} autoComplete="off" value={f.web} onChange={set('web')} /></label>
                </div>
                <p className="text-[13.5px] text-text-3">
                  Usamos tus datos solo para contactarte por esta solicitud. Más en nuestra{' '}
                  <Link to="/privacidad" className="underline">política de privacidad</Link>.
                </p>
                {estado === 'error' && (
                  <p role="alert" className="text-[14.5px] text-danger font-medium">
                    {error} También puedes escribirnos por correo.
                  </p>
                )}
                <button
                  type="submit"
                  disabled={estado === 'enviando'}
                  className="gk-btn gk-btn-gold w-full justify-center !py-3.5 !text-[16px] disabled:opacity-60"
                >
                  {estado === 'enviando' ? 'Enviando…' : 'Solicitar una reunión'}
                </button>
                <p className="text-[14.5px] text-text-2 text-center">
                  o escríbenos a{' '}
                  <a className="underline font-semibold" href={mailtoCotizar(r, f)}>{CORREO_COTIZAR}</a>
                </p>
              </form>
            </div>
          )}

          <div className="pt-4 border-t border-border flex items-center justify-between gap-3">
            {paso > 0
              ? <button type="button" onClick={() => setPaso(paso - 1)} className="gk-btn !px-6 !py-3 !text-[15.5px]">Atrás</button>
              : <span className="text-[14px] text-text-3">{preguntasRespondidas} de {PREGUNTAS.length} respuestas listas</span>}
            {paso < 2 && (
              <button
                type="button"
                onClick={() => { setPaso(paso + 1); window.scrollTo?.(0, 0); }}
                disabled={paso === 0 && !completo}
                className="gk-btn gk-btn-gold !px-7 !py-3 !text-[15.5px] disabled:opacity-40"
              >
                Siguiente
              </button>
            )}
          </div>
        </div>

        {/* Columna derecha fija: Arquitectura en vivo de tu evento */}
        <aside className="lg:sticky lg:top-24 rounded-3xl border border-border-2 bg-surface/80 p-6 sm:p-7 space-y-5 shadow-md">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-[19px] font-bold font-display text-text-1">Tu arquitectura GESTEK</h2>
            <span className="rounded-full bg-[#FFDB65]/20 px-3 py-1 text-[12.5px] font-bold text-[#FFDB65]">
              {avancePct}% listo
            </span>
          </div>

          <div className="h-2 rounded-full bg-surface-2 overflow-hidden">
            <div className="h-full rounded-full bg-[#FFDB65] transition-all duration-300" style={{ width: `${Math.max(12, avancePct)}%` }} />
          </div>

          <div className="space-y-2.5 text-[14.5px]">
            <div className="rounded-2xl border border-border bg-bg/60 p-3.5 flex items-center justify-between gap-2">
              <span className="text-text-3">Modalidad sugerida</span>
              <span className="font-bold text-text-1">{resumenActual.tipo || 'Por definir'}</span>
            </div>
            <div className="rounded-2xl border border-border bg-bg/60 p-3.5 flex items-center justify-between gap-2">
              <span className="text-text-3">Escala del evento</span>
              <span className="font-bold text-text-1">{resumenActual.tamano || 'Por definir'}</span>
            </div>
            <div className="rounded-2xl border border-border bg-bg/60 p-3.5 flex items-center justify-between gap-2">
              <span className="text-text-3">Ruta recomendada</span>
              <span className="font-bold text-[#FFDB65]">
                {completo ? (gratis ? 'Gratis hasta 100 entradas' : 'Plan a medida con acompañamiento') : 'Completa el paso 1'}
              </span>
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-border">
            <p className="text-[12.5px] font-bold uppercase tracking-wider text-text-3">
              Módulos seleccionados ({nombresModulos.length})
            </p>
            <div className="flex flex-wrap gap-2">
              {nombresModulos.length > 0 ? nombresModulos.map((m) => (
                <span key={m} className="rounded-xl border border-[#FFDB65]/40 bg-[#FFDB65]/12 px-3 py-1 text-[13px] font-semibold text-text-1">
                  {m}
                </span>
              )) : (
                <span className="text-[14px] text-text-3">Elige tus módulos en el paso 2.</span>
              )}
            </div>
          </div>

          {r.preocupaciones.length > 0 && (
            <div className="space-y-2 pt-2 border-t border-border">
              <p className="text-[12.5px] font-bold uppercase tracking-wider text-text-3">
                Retos cubiertos ({r.preocupaciones.length})
              </p>
              <ul className="space-y-1.5 text-[14px] text-text-2">
                {solucion.map((s) => (
                  <li key={s.id} className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-400 shrink-0" />
                    <span className="truncate">{s.funcion}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
