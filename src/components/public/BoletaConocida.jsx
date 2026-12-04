import { TEMA_DEFECTO, ALINEA_FLEX } from '../../lib/temaPagina.js';
import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { eventosApi } from '../../api/eventos.js';

/* «Ya tienes tu boleta para este evento.»
 *
 * Pedido del 1 de septiembre: quien vuelve a la página pública al día siguiente
 * no tenía camino — sólo el botón de registrarse otra vez. Ahora la página lo
 * reconoce (por el código guardado al registrarse, o pidiéndolo) y le ofrece lo
 * que de verdad quiere: ver su boleta y apuntarse a las actividades.
 *
 * El código se guarda en localStorage al confirmar la reserva
 * (`guardarBoleta`). Es por navegador y por evento; no viaja a ningún lado.
 */

const clave = (slug) => `gestek-boleta:${slug}`;

export function guardarBoleta(slug, codigo) {
  if (!slug || !codigo) return;
  try { localStorage.setItem(clave(slug), String(codigo).toUpperCase()); } catch { /* almacenamiento lleno / bloqueado */ }
}
export function olvidarBoleta(slug) {
  try { localStorage.removeItem(clave(slug)); } catch { /* noop */ }
}
function leerBoleta(slug) {
  try { return localStorage.getItem(clave(slug)) || ''; } catch { return ''; }
}
/* El código que este navegador ya conoce para ese evento. Lo usa la página
   hecha por IA para «mi entrada» — en el host: el código nunca va al iframe. */
export const codigoDeBoletaConocida = leerBoleta;

export default function BoletaConocida({ slug, tema }) {
  /* Textos y estilo del aviso: del tema (`aviso_entrada`); sin él, los de siempre. */
  const T = tema || TEMA_DEFECTO.aviso_entrada;
  const [boleta, setBoleta] = useState(null);   // { codigo, nombre } si está confirmada
  const [pidiendo, setPidiendo] = useState(false);
  const [codigo, setCodigo] = useState('');
  const [email, setEmail] = useState('');
  const [buscando, setBuscando] = useState(false);
  const [err, setErr] = useState('');

  /* Comprueba un código contra el servidor. Si es de este evento y existe, lo
     deja guardado y muestra la tarjeta. Si no, lo olvida en silencio. */
  const verificar = useCallback(async (cod, { guardar = true } = {}) => {
    const c = String(cod || '').trim().toUpperCase();
    if (c.length < 4) return false;
    try {
      const t = await eventosApi.ticketByCode(c);
      if (t?.evento?.slug === slug && t.estado !== 'anulado' && t.estado !== 'cancelado') {
        if (guardar) guardarBoleta(slug, c);
        setBoleta({ codigo: t.codigo, nombre: t.guest_nombre || '' });
        return true;
      }
    } catch { /* 404 o red: se trata como "no vale" */ }
    return false;
  }, [slug]);

  useEffect(() => {
    const guardado = leerBoleta(slug);
    if (!guardado) return;
    let vivo = true;
    verificar(guardado, { guardar: false }).then(ok => {
      if (vivo && !ok) olvidarBoleta(slug);   // el guardado ya no sirve
    });
    return () => { vivo = false; };
  }, [slug, verificar]);

  /* Quien NO tiene sesión se identifica con el correo con el que se registró
     Y el código de su boleta: las dos cosas. Sólo con el código bastaba para
     abrirla, pero pedir también el correo evita que alguien pruebe códigos al
     azar y descubra de quién son (el servidor contesta lo mismo a todo lo que
     no coincide). */
  const submit = async (e) => {
    e.preventDefault();
    setErr(''); setBuscando(true);
    let ok = false;
    try {
      const r = await eventosApi.miEntrada(slug, { email: email.trim(), codigo: codigo.trim() });
      if (r?.encontrada && r.codigo) {
        guardarBoleta(slug, r.codigo);
        setBoleta({ codigo: r.codigo, nombre: r.nombre || '' });
        ok = true;
      }
    } catch { /* 404 o red: se trata como «no coincide» */ }
    setBuscando(false);
    if (ok) { setPidiendo(false); setCodigo(''); setEmail(''); }
    else setErr('No encontramos una entrada con ese correo y ese código en este evento. Revísalos en el correo de confirmación.');
  };

  const cambiar = () => { olvidarBoleta(slug); setBoleta(null); setPidiendo(true); setCodigo(''); };

  /* El aviso entero se puede apagar desde el tema; quien ya tiene boleta la
     sigue viendo, porque eso no es decoración sino una salida. */
  if (!boleta && T.visible === false) return null;

  /* Ya reconocida: la tarjeta con las dos salidas. */
  if (boleta) {
    return (
      <div className="relative z-10 rounded-2xl border border-success/30 bg-success/5 px-4 py-3.5 mb-6 flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="flex-1 min-w-[200px]">
          <p className="text-sm text-text-1 font-medium">
            {T.conocida.titulo}
            {boleta.nombre ? <span className="text-text-3 font-normal">, {boleta.nombre.split(' ')[0]}</span> : ''}.
          </p>
          <p className="text-[11px] text-text-3">
            Código <span className="font-mono tracking-wider">{boleta.codigo}</span> · <button type="button" onClick={cambiar} className="hover:underline">no soy yo / usar otro</button>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to={`/mi-ticket/${boleta.codigo}`}
            className="px-4 py-2 rounded-full border border-border-2 text-text-1 hover:bg-surface-2 text-sm font-semibold transition-colors">
            {T.conocida.boton_boleta}
          </Link>
          {T.conocida.mostrar_actividades && (
            <Link to={`/explorar/${slug}/agenda?boleta=${encodeURIComponent(boleta.codigo)}`}
              className="px-4 py-2 rounded-full bg-text-1 text-bg hover:bg-white text-sm font-semibold transition-colors">
              {T.conocida.boton_actividades}
            </Link>
          )}
        </div>
      </div>
    );
  }

  /* Sin reconocer: una línea discreta que se abre a un campo. */
  return (
    /* `relative z-10`: la portada de borde a borde se estira 52 px hacia arriba
       (`-mt-[52px]`, herencia de cuando la barra era fija y la tapaba) y, al ir
       posicionada, pintaba ENCIMA de este aviso: «Ver mi entrada» no se podía
       pulsar. */
    <div data-tema-aviso className={`relative z-10 mb-6 flex ${ALINEA_FLEX[T.alineacion] || 'justify-start'}`}>
      <div className="min-w-0">
      {!pidiendo ? (
        <button type="button" onClick={() => setPidiendo(true)}
          /* `py-2.5` en móvil y no en escritorio: medía 21 px de alto, y esto
             lo pulsa alguien en la puerta, de pie, con el móvil en una mano.
             La recomendación es 44; con el ratón 21 va bien, así que el aire
             sólo se añade donde se toca con el dedo. No mueve nada alrededor
             porque va en su propia línea. */
          className={T.estilo === 'texto'
            ? 'text-sm text-text-3 hover:text-text-1 transition-colors py-2.5 sm:py-0 -my-2.5 sm:my-0'
            : T.estilo === 'boton'
              ? 'inline-flex items-center gap-2 px-4 py-2 rounded-full border border-border-2 text-sm text-text-1 hover:bg-surface-2 transition-colors'
              : 'block w-full text-left rounded-2xl border border-border bg-surface/50 px-4 py-3.5 text-sm text-text-2 hover:bg-surface-2 transition-colors'}>
          {T.texto}{' '}
          <span className={T.estilo === 'texto' ? 'text-primary-light hover:underline' : 'font-semibold text-text-1'}>{T.texto_enlace}</span>
        </button>
      ) : (
        <form onSubmit={submit} className="rounded-2xl border border-border bg-surface/50 px-4 py-3.5 max-w-md">
          <p className="text-sm text-text-1 font-medium">{T.formulario.titulo}</p>
          <p className="text-[11px] text-text-3 mb-2">{T.formulario.ayuda}</p>
          <div className="space-y-2">
            <label className="block">
              <span className="text-[11px] text-text-3">{T.formulario.etiqueta_correo}</span>
              <input type="email" inputMode="email" autoComplete="email" value={email} autoFocus
                onChange={e => { setEmail(e.target.value); setErr(''); }}
                placeholder="tucorreo@ejemplo.com" className="input-form w-full" />
            </label>
            <label className="block">
              <span className="text-[11px] text-text-3">{T.formulario.etiqueta_codigo}</span>
              <input value={codigo} onChange={e => { setCodigo(e.target.value.toUpperCase()); setErr(''); }}
                placeholder="ABCD1234" autoComplete="off"
                className="input-form w-full font-mono tracking-widest uppercase" />
            </label>
            <button type="submit" disabled={buscando || codigo.trim().length < 4 || !/^\S+@\S+\.\S+$/.test(email.trim())}
              className="w-full px-4 py-2.5 rounded-xl bg-text-1 text-bg hover:bg-white text-sm font-semibold transition-colors disabled:opacity-50">
              {buscando ? '…' : T.formulario.boton}
            </button>
          </div>
          {err && <p className="text-[11px] text-danger-light mt-1.5">{err}</p>}
          <button type="button" onClick={() => { setPidiendo(false); setErr(''); }}
            className="text-[11px] text-text-3 hover:text-text-1 mt-2">Cancelar</button>
        </form>
      )}
      </div>
    </div>
  );
}
