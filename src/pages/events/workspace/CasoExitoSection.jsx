import { useState } from 'react';
import { Link } from 'react-router-dom';
import { eventosApi } from '../../../api/eventos.js';
import { useToast } from '../../../context/ToastContext.jsx';
import {
  listaATexto, textoALista, cifrasATexto, textoACifras, seccionesATexto, textoASecciones,
} from '../../../lib/casoExito.js';

/* Editor del caso de éxito. Sólo para cuentas de soporte de GESTEK: el
   servidor lo exige igual (PUT /eventos/:id/caso-exito). Se guarda en
   page_json.caso_exito; la página pública sólo muestra cifras agregadas. */

export const esSoporteDelEvento = (evento) => evento?.es_soporte === true || evento?.mi_rol === 'Soporte';

export default function CasoExitoSection({ evento }) {
  const { success, error: toastErr } = useToast();
  const base = evento.page_json?.caso_exito || {};
  const [f, setF] = useState({
    publicado: base.publicado === true,
    titulo: base.titulo || '',
    resumen: base.resumen || '',
    testimonio: base.testimonio || '',
    testimonio_autor: base.testimonio_autor || '',
    mostrar_ingresos: base.mostrar_ingresos === true,
    necesidad: base.necesidad || '',
    ayuda: listaATexto(base.ayuda),
    cifras: cifrasATexto(base.cifras),
    secciones: seccionesATexto(base.secciones),
    orden: Number.isFinite(Number(base.orden)) ? Number(base.orden) : 0,
  });
  const [guardando, setGuardando] = useState(false);
  const set = (k, v) => setF(x => ({ ...x, [k]: v }));

  const guardar = async () => {
    setGuardando(true);
    try {
      await eventosApi.guardarCasoExito(evento.id, {
        ...base, ...f,
        ayuda: textoALista(f.ayuda), cifras: textoACifras(f.cifras), secciones: textoASecciones(f.secciones),
      });
      success('Caso de éxito guardado.');
    } catch (e) { toastErr(e.response?.data?.error || e.message); }
    finally { setGuardando(false); }
  };

  return (
    <div className="card">
      <div className="card-header"><h3 className="text-base font-semibold text-text-1">Caso de éxito (soporte GESTEK)</h3></div>
      <div className="card-body space-y-3 text-sm">
        <p className="text-xs text-text-3">Página pública con cifras agregadas y anónimas del evento. Sólo se ve cuando el evento ya terminó.</p>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={f.publicado} onChange={e => set('publicado', e.target.checked)} />
          <span>Publicado</span>
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={f.mostrar_ingresos} onChange={e => set('mostrar_ingresos', e.target.checked)} />
          <span>Mostrar el ingreso total cobrado</span>
        </label>
        <label className="flex items-center gap-2">
          <span>Orden</span>
          <input type="number" min={0} max={999} className="input w-24" value={f.orden}
            onChange={e => set('orden', e.target.value === '' ? 0 : Number(e.target.value))} />
          <span className="text-xs text-text-3">Menor sale primero. Publicado = aparece en Casos de éxito y en las piezas del inicio (es la misma lista).</span>
        </label>
        <input className="input" maxLength={120} placeholder="Título (opcional)" value={f.titulo} onChange={e => set('titulo', e.target.value)} />
        <textarea className="input" rows={3} maxLength={600} placeholder="Resumen" value={f.resumen} onChange={e => set('resumen', e.target.value)} />
        <textarea className="input" rows={3} maxLength={600} placeholder="Testimonio" value={f.testimonio} onChange={e => set('testimonio', e.target.value)} />
        <input className="input" maxLength={120} placeholder="Autor del testimonio" value={f.testimonio_autor} onChange={e => set('testimonio_autor', e.target.value)} />

        <p className="text-xs text-text-3 pt-2">Relato del caso (opcional). Las cifras se escriben redondeadas, «Más de X», nunca exactas.</p>
        <textarea className="input" rows={3} maxLength={2000} placeholder="La necesidad: qué hacía falta antes de GESTEK" value={f.necesidad} onChange={e => set('necesidad', e.target.value)} />
        <textarea className="input" rows={4} placeholder="Cómo ayudó GESTEK (una línea por punto, máx. 8)" value={f.ayuda} onChange={e => set('ayuda', e.target.value)} />
        <textarea className="input font-mono text-xs" rows={4} placeholder="Cifras, una por línea: valor | etiqueta (ej. Más de 5.000 | asistentes)" value={f.cifras} onChange={e => set('cifras', e.target.value)} />
        <textarea className="input font-mono text-xs" rows={6} placeholder="Secciones: «## Título» y debajo un elemento por línea (ej. ## Torneos, luego Torneo Gamer)" value={f.secciones} onChange={e => set('secciones', e.target.value)} />
      </div>
      <div className="card-body border-t border-border flex flex-wrap gap-2">
        <button onClick={guardar} disabled={guardando} className="btn-primary btn-sm">{guardando ? 'Guardando…' : 'Guardar caso'}</button>
        <Link to={`/casos/${evento.slug}`} target="_blank" className="btn-ghost btn-sm">Ver caso de éxito</Link>
      </div>
    </div>
  );
}
