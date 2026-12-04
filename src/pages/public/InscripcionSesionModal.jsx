import { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { eventosApi } from '../../api/eventos.js';
import CampoFormulario, { primerFallo } from '../../components/ui/CampoFormulario.jsx';
import AceptarTerminos, { useLegalEvento } from '../../components/public/AceptarTerminos.jsx';
import CamposAgrupados from '../../components/CamposAgrupados.jsx';
import { useCierreSeguro, alPulsarElFondo } from '../../components/ui/cierreSeguro.js';

/* ──────────────────────────────────────────────────────────────────
   Apuntarse a un sub-evento desde la agenda pública.

   El endpoint existía desde la 0055 y nadie lo llamaba: se podía marcar un
   taller como «pide inscripción» y no había manera de apuntarse salvo que
   alguien del equipo lo metiera a mano desde el panel.

   Dos caminos, y el orden importa:

     · CON código de boleta — el normal. La boleta ya dice quién eres, así que
       no se te piden otra vez el nombre y el correo. Es lo primero que se
       ofrece.
     · SIN código — para quien aparece en el taller sin haber pasado por la
       entrada general. Pasa siempre, y si no se le puede registrar el conteo
       de participación miente.

   Las preguntas propias del sub-evento (modo 'propio') llegan con la agenda;
   el modo 'evento' manda al formulario completo, que se llena al comprar y no
   se repite aquí.
   ────────────────────────────────────────────────────────────────── */

/* `onTerminar` (opcional): cuando esto se abre desde la confirmación de la
   reserva —donde el siguiente paso natural es apuntarse a más actividades—, la
   pantalla de «quedaste inscrito» ofrece dos salidas: volver a la lista o dar el
   registro por terminado. Sin `onTerminar` (uso desde la agenda pública) hay un
   solo botón, como siempre. */
export default function InscripcionSesionModal({ slug, sesion, preguntas = [], boleta = null, onClose, onInscrito, onTerminar, onRegistroGeneral }) {
  const [conBoleta, setConBoleta] = useState(true);
  const [codigo, setCodigo] = useState(boleta?.codigo || '');
  /* Cuando ya sabemos la boleta —porque se llegó desde ella o porque hay
     sesión iniciada— no se pide nada: se dice de parte de quién se apunta y se
     deja una salida por si el equipo está apuntando a otra persona. */
  const [reconocida, setReconocida] = useState(Boolean(boleta?.codigo));
  const [form, setForm] = useState({ nombre: '', email: '', telefono: '' });
  const [respuestas, setRespuestas] = useState({});
  const [working, setWorking] = useState(false);
  const [err, setErr] = useState('');
  const [hecho, setHecho] = useState(false);
  const [acepta, setAcepta] = useState(false);
  /* Cerrojo del doble toque: `disabled` se aplica cuando React pinta, y dos
     toques en el mismo fotograma —lo normal en un movil— entran los dos.
     Serian dos inscripciones de la misma persona ocupando dos plazas de un
     taller. Un `ref` cambia en el acto. */
  const enviando = useRef(false);

  /* Este modal no tenía NADA legal, y pide nombre, correo y teléfono a quien
     entra sin boleta. Mismos documentos del evento que en la compra. */
  const legal = useLegalEvento(slug);

  const pide = sesion.formulario_modo === 'propio' ? preguntas : [];
  const modoEvento = sesion.formulario_modo === 'evento';

  /* Lo que habia al abrir, para distinguir «no toque nada» de «rellene el
     formulario entero». Arranca en vacio y la actualiza el prellenado. */
  const partida = useRef(JSON.stringify({}));
  const setResp = (id, v) => setRespuestas(r => ({ ...r, [id]: v }));

  /* ── Lo que ya contestó al comprar su boleta ──────────────────────────────
   *
   * La identidad ya se heredaba —quien va con su código no vuelve a escribir su
   * nombre ni su correo— pero las respuestas del formulario no viajaban a
   * ninguna parte. Si el formulario general pregunta «empresa» y el taller
   * vuelve a preguntar «empresa», la escribía dos veces; y las dos respuestas
   * quedaban en cajas distintas, así que después ni siquiera cuadraban.
   *
   * El servidor cruza por ETIQUETA —es lo único que une dos campos que viven en
   * filas distintas— y devuelve SÓLO lo que este formulario pregunta.
   *
   * Se pide cuando hay código y hay preguntas. Lo que ya esté escrito no se
   * toca: esto rellena huecos, no corrige a nadie. */
  const [heredadas, setHeredadas] = useState(0);
  const codigoListo = conBoleta ? codigo.trim().toUpperCase() : '';
  useEffect(() => {
    if (!codigoListo || codigoListo.length < 4 || !pide.length) return;
    let vivo = true;
    /* Con espera: el código se teclea letra a letra y cada pausa del dedo era
       una petición, que además cuentan contra el límite de pruebas de códigos
       del servidor. Sólo se pregunta cuando se deja de escribir. */
    const espera = setTimeout(() => {
    eventosApi.prellenarSesion(slug, sesion.id, codigoListo)
      .then(d => {
        if (!vivo || !d?.respuestas) return;
        setRespuestas(r => {
          const nuevas = { ...r };
          let n = 0;
          for (const [id, v] of Object.entries(d.respuestas)) {
            /* Lo escrito manda. Pisar lo que alguien acaba de teclear es peor
               que no prellenar nada. */
            const yaHay = nuevas[id];
            const vacio = yaHay === undefined || yaHay === null || yaHay === ''
              || (Array.isArray(yaHay) && yaHay.length === 0);
            if (vacio) { nuevas[id] = v; n++; }
          }
          setHeredadas(n);
          /* Lo prellenado NO es trabajo de quien mira: es lo que ya habia
             puesto al registrarse. Si contara como «cambios sin guardar», el
             aviso saldria al cerrar sin haber tecleado nada — y un aviso que
             sale cuando no hay nada que perder se aprende a despachar sin
             leerlo, y entonces no protege el dia que si hay. */
          partida.current = JSON.stringify(nuevas);
          return nuevas;
        });
      })
      /* Que esto falle no puede impedir apuntarse: es una comodidad, no un
         requisito. Se queda todo en blanco y ya. */
      .catch(() => {});
    }, 500);
    return () => { vivo = false; clearTimeout(espera); };
  }, [slug, sesion.id, codigoListo, pide.length]);

  const submit = async (e) => {
    e.preventDefault();
    setErr('');

    if (conBoleta && !codigo.trim()) { setErr('Escribe el código de tu boleta.'); return; }
    if (!conBoleta) {
      if (!form.nombre.trim()) { setErr('Necesitamos tu nombre.'); return; }
      if (!form.email.includes('@')) { setErr('Necesitamos un correo válido.'); return; }
    }
    /* Misma regla que el servidor (lib/formularioCampos.js). */
    const fallo = primerFallo(pide, respuestas);
    if (fallo) { setErr(fallo); return; }
    if (legal.exige && !acepta) { setErr('Debes aceptar los términos del evento para continuar.'); return; }

    if (enviando.current) return;
    enviando.current = true;
    setWorking(true);
    try {
      await eventosApi.inscribirSesion(slug, sesion.id, {
        ...(conBoleta ? { codigo: codigo.trim().toUpperCase() } : form),
        respuestas,
        ...(acepta ? { legal_aceptado: true } : {}),
      });
      setHecho(true);
      onInscrito?.(sesion.id);
    } catch (e) {
      setErr(e.response?.data?.error || e.message);
    } finally { enviando.current = false; setWorking(false); }
  };

  if (hecho) {
    return createPortal(
      <Fondo onClose={onClose} titulado="inscripcion-hecha">
        <div className="p-8 text-center">
          <p className="text-4xl mb-3" aria-hidden="true">✓</p>
          <h3 id="inscripcion-hecha" className="text-lg font-bold font-display text-text-1 mb-1">Quedaste inscrito</h3>
          <p className="text-sm text-text-2 mb-6">
            Te apuntamos a «{sesion.titulo}». Si nos diste un correo, te llega la confirmación.
          </p>
          {onTerminar ? (
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2">
              <button onClick={onClose} className="btn-ghost">Ver más actividades</button>
              <button onClick={onTerminar} className="btn-primary">Terminar registro</button>
            </div>
          ) : (
            <button onClick={onClose} className="btn-primary">Listo</button>
          )}
        </div>
      </Fondo>,
      document.body,
    );
  }

  return createPortal(
    <Fondo onClose={onClose} titulado="inscripcion-sesion"
      hayCambios={Boolean(form.nombre || form.email || form.telefono
        || JSON.stringify(respuestas) !== partida.current)}>
      <form onSubmit={submit} className="p-6 space-y-5 max-h-[85vh] overflow-y-auto">
        <div>
          <p className="text-xs uppercase tracking-widest text-text-3 font-semibold mb-1.5">Apuntarse</p>
          <h3 id="inscripcion-sesion" className="text-xl font-bold font-display text-text-1 tracking-tight">{sesion.titulo}</h3>
          {sesion.libres != null && (
            <p className="text-xs text-text-3 mt-1">
              {sesion.libres > 0 ? `Quedan ${sesion.libres} lugares.` : 'Sin lugares libres.'}
            </p>
          )}
        </div>

        {err && (
          <div className="px-4 py-3 rounded-2xl bg-danger/10 border border-danger/20 text-danger-light text-sm">{err}</div>
        )}

        {/* Con boleta primero: es el camino normal y el que evita escribir dos
            veces los mismos datos. El selector sobra cuando ya sabemos quién
            es: preguntarle «¿tienes boleta?» a quien acaba de llegar desde su
            boleta es hacerle contestar algo que ya contestó. */}
        {!reconocida && (
          <div className="flex items-center gap-1 bg-surface-2 border border-border rounded-xl p-1">
            {[[true, 'Tengo boleta'], [false, 'No tengo boleta']].map(([v, label]) => (
              <button key={String(v)} type="button" onClick={() => { setConBoleta(v); setErr(''); }}
                className={`flex-1 px-3 py-1.5 rounded-lg text-xs font-medium transition-all
                            ${conBoleta === v ? 'bg-surface-3 text-text-1' : 'text-text-3 hover:text-text-2'}`}>
                {label}
              </button>
            ))}
          </div>
        )}

        {reconocida ? (
          <div className="rounded-2xl border border-success/30 bg-success/5 px-4 py-3">
            <p className="text-sm text-text-1">
              Te apuntas como <strong>{boleta?.nombre || 'titular de la boleta'}</strong>
            </p>
            <p className="text-[11px] text-text-3 mt-0.5">
              Boleta <span className="font-mono tracking-wider">{codigo}</span>. No hace falta que escribas nada más.
            </p>
            <button type="button"
              onClick={() => { setReconocida(false); setCodigo(''); setErr(''); }}
              className="text-[11px] text-primary-light hover:underline mt-1.5">
              Apuntar a otra persona
            </button>
          </div>
        ) : conBoleta ? (
          <div className="field">
            <label className="label">Código de tu boleta *</label>
            <input value={codigo} onChange={e => setCodigo(e.target.value.toUpperCase())}
              placeholder="ABCD1234" autoFocus
              className="input-form font-mono tracking-widest uppercase" />
            <p className="text-[11px] text-text-3 mt-1.5">
              Está en el correo de tu entrada y en tu boleta digital. Con él no hace falta
              que vuelvas a escribir tus datos.
            </p>
          </div>
        ) : (
          <>
            {/* ── El registro general va primero ───────────────────────────
             *
             * Un taller es una actividad DENTRO del evento: quien va tiene que
             * estar en el evento. Apuntarse aquí sin boleta deja a alguien
             * creyendo que ya está adentro, y el día del evento se lo
             * encuentra la persona de la puerta principal, no la del taller.
             *
             * No se PROHÍBE, y es a propósito: en la práctica siempre aparece
             * quien llega directo al taller, y si no se le puede registrar el
             * conteo miente. Lo que se hace es pedir lo que falta y decir por
             * qué — que es lo que resuelve el caso normal sin cerrarle la
             * puerta al raro.
             *
             * `onRegistroGeneral` lo pone la página del evento, que es la que
             * sabe abrir el registro. Sin él —en la agenda pública suelta— se
             * dice igual, sin botón: saber que hace falta ya es la mitad. */}
            <div className="rounded-2xl border border-warning/40 bg-warning/5 px-4 py-3 space-y-2">
              <p className="text-[13px] text-text-2 leading-relaxed">
                Esta actividad es parte del evento, así que primero hay que estar registrado en él.
                {onRegistroGeneral
                  ? ' Regístrate y vuelves aquí: no tendrás que escribir tus datos otra vez.'
                  : ' Regístrate en el evento y vuelve con el código de tu boleta.'}
              </p>
              {onRegistroGeneral && (
                <button type="button" onClick={onRegistroGeneral} className="btn btn-sm">
                  Registrarme en el evento
                </button>
              )}
              <p className="text-[11px] text-text-3 leading-relaxed">
                Si ya te registraste, usa <b className="text-text-2">Tengo boleta</b> con tu código.
                Y si estás en la puerta del taller sin haber pasado por la entrada, sigue aquí abajo:
                el equipo te registra igual.
              </p>
            </div>

            <div className="field">
              <label className="label">Nombre completo *</label>
              <input value={form.nombre} onChange={e => setForm(f => ({ ...f, nombre: e.target.value }))}
                className="input-form" placeholder="Tu nombre" autoFocus />
            </div>
            <div className="field">
              <label className="label">Correo *</label>
              <input type="email" value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
                className="input-form" placeholder="tu@correo.com" />
            </div>
            <div className="field">
              <label className="label">Teléfono <span className="lowercase tracking-normal font-normal text-text-3">(opcional)</span></label>
              <input value={form.telefono} onChange={e => setForm(f => ({ ...f, telefono: e.target.value }))}
                className="input-form" placeholder="300 000 0000" />
            </div>
          </>
        )}

        {/* Se dice que están rellenadas y de dónde salen. Ver aparecer datos
            escritos sin explicación hace dudar de si ya se envió algo. */}
        {heredadas > 0 && (
          <p className="text-[11px] text-text-3 leading-relaxed rounded-xl border border-border bg-surface-2/40 px-3 py-2">
            {heredadas === 1
              ? 'Rellenamos 1 respuesta con lo que pusiste al registrarte.'
              : `Rellenamos ${heredadas} respuestas con lo que pusiste al registrarte.`}
            {' '}Puedes cambiarlas si algo ya no aplica.
          </p>
        )}
        <CamposAgrupados campos={pide} render={c => (
          <CampoFormulario campo={c} value={respuestas[c.id]} onChange={v => setResp(c.id, v)} />
        )} />

        {/* El modo 'evento' reutiliza el formulario de compra: preguntarlo aquí
            otra vez sería pedirle lo mismo dos veces a la misma persona. */}
        {modoEvento && (
          <p className="text-[11px] text-text-3 leading-relaxed">
            Este sub-evento usa el formulario del evento. Si ya lo llenaste al sacar tu
            boleta, no hay nada más que escribir.
          </p>
        )}

        <AceptarTerminos slug={slug} estado={legal} aceptado={acepta} onChange={setAcepta} />

        <div className="flex items-center justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="btn-ghost">Cancelar</button>
          <button type="submit" disabled={working || sesion.lleno} className="btn-gradient">
            {working ? 'Apuntando…' : sesion.lleno ? 'Sin lugares' : 'Apuntarme'}
          </button>
        </div>
      </form>
    </Fondo>,
    document.body,
  );
}

/* El fondo del modal, y lo que le faltaba para ser un modal de verdad.
 *
 * No se anunciaba como diálogo: para un lector de pantalla esto era un div más
 * en medio de la página. Se abría, el foco seguía donde estaba, y nada decía
 * que había aparecido algo nuevo ni cómo se llamaba.
 *
 * Con `role="dialog"` y `aria-modal`, el título deja además de tener que
 * encajar en el esquema de encabezados de la página que hay debajo: un diálogo
 * es su propio contexto, y `aria-labelledby` es lo que lo nombra. Por eso el
 * H3 de dentro no es un salto de nivel.
 *
 * Escape cierra, que es lo que intenta todo el mundo antes de buscar la X. */
function Fondo({ children, onClose, titulado, hayCambios = false }) {
  /* Escape y el clic fuera pasan por el mismo sitio, y con lo escrito dentro
     preguntan antes de tirarlo. Aqui pesa mas que en el panel: quien rellena
     esto es alguien que va al evento, no del equipo — no va a volver a
     escribirlo, se va. */
  const cerrar = useCierreSeguro(hayCambios, onClose, {
    mensaje: 'Escribiste respuestas que todavia no se han enviado. Si cierras ahora se pierden y no quedas inscrito.',
  });

  return (
    <div className="fixed inset-0 z-[9998] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
         onClick={alPulsarElFondo(cerrar)}>
      <div role="dialog" aria-modal="true" aria-labelledby={titulado}
           className="w-full max-w-lg bg-surface border border-border rounded-3xl shadow-2xl overflow-hidden"
           onClick={e => e.stopPropagation()}>
        {children}
      </div>
    </div>
  );
}
