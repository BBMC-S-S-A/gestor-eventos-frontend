import { useState } from 'react';
import { eventosApi } from '../../../api/eventos.js';
import { useToast } from '../../../context/ToastContext.jsx';
import PaginaHtmlPropia from '../../../components/public/PaginaHtmlPropia.jsx';

/* Página propia: hacer la página del evento con una IA y pegarla tal cual.
 *
 * Pedido del 1 de diciembre de 2026: el modo desarrollador sólo enseñaba el
 * JSON de la página («inicio.json»), y eso pegado en una IA no le dice qué
 * hacer. Aquí van los tres pasos que sí sirven:
 *
 *   1. Terminar de configurar el evento (GESTEK es el backend: boletas,
 *      formulario, agenda). La IA sólo pinta lo que ya existe.
 *   2. Copiar el prompt —el encargo completo, con los ids de las boletas y
 *      cómo conectar los botones— o conectar la IA por MCP.
 *   3. Pegar el HTML que devuelva, verlo y usarlo como página.
 *
 * El HTML se ve aislado (ver `PaginaHtmlPropia`): no puede tocar la sesión
 * de nadie, y registrar o cobrar lo sigue haciendo GESTEK. */
export default function PaginaPropiaHtml({ evento, pagina, onAplicarHtml }) {
  const toast = useToast();
  const [html, setHtml] = useState(pagina?.modo === 'html' ? (pagina.html || '') : '');
  const [vista, setVista] = useState(null);
  const [pidiendo, setPidiendo] = useState(false);
  const [faltantes, setFaltantes] = useState(null);
  const esHtml = pagina?.modo === 'html';

  async function copiarPrompt() {
    setPidiendo(true);
    try {
      const d = await eventosApi.promptPagina(evento.id);
      setFaltantes(d.faltantes || []);
      await navigator.clipboard.writeText(d.prompt);
      toast.success('Prompt copiado. Pégalo en tu IA (Claude, ChatGPT…).');
    } catch (e) {
      toast.error(e.response?.data?.error || 'No se pudo copiar el prompt.');
    } finally { setPidiendo(false); }
  }

  const datosVista = () => ({
    titulo: evento.titulo, slug: evento.slug, fecha_inicio: evento.fecha_inicio, fecha_fin: evento.fecha_fin,
    boletas: (evento.ticket_types || []).filter(t => t.activo && t.visible_publico !== false && !t.privada)
      .map(t => ({ id: t.id, nombre: t.nombre, precio: Number(t.precio) || 0, moneda: t.currency || 'COP' })),
  });

  return (
    <div className="space-y-4">
      <section className="rounded-2xl border border-border bg-surface/60 p-4 space-y-3">
        <h3 className="text-sm font-semibold text-text-1">Página propia, hecha con IA</h3>
        <ol className="text-sm text-text-2 space-y-2 list-decimal pl-5">
          <li>
            <b className="text-text-1">Termina de configurar el evento antes.</b> GESTEK es el backend: las boletas, el
            formulario de registro, la agenda y los pagos se configuran aquí. La IA sólo hace la parte visual y llama a
            GESTEK cuando alguien se quiere inscribir.
          </li>
          <li>
            <b className="text-text-1">Copia el prompt y pégalo en tu IA.</b> Lleva los datos del evento, las boletas con
            su id, la agenda, los colores y cómo conectar los botones.
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className="btn-primary btn-sm" onClick={copiarPrompt} disabled={pidiendo}>
                {pidiendo ? 'Preparando…' : 'Copiar prompt para tu IA'}
              </button>
            </div>
            {faltantes?.length > 0 && (
              <ul className="mt-2 text-xs text-warning space-y-0.5">
                {faltantes.map(f => <li key={f}>· {f}</li>)}
              </ul>
            )}
            <p className="text-xs text-text-3 mt-2">
              ¿Tu IA se conecta por MCP (por ejemplo Claude)? Conéctala en <b>Ajustes → Conexiones</b> y pídele
              «haz la página de este evento»: lee el encargo con <code>ver_prompt_pagina</code> y la guarda sola con{' '}
              <code>guardar_pagina_html</code>.
            </p>
          </li>
          <li><b className="text-text-1">Pega aquí el HTML que te devuelva</b>, mira la vista previa y úsalo.</li>
        </ol>
      </section>

      <section className="rounded-2xl border border-border bg-surface/60 p-4 space-y-3">
        <label className="block text-sm font-semibold text-text-1" htmlFor="html-propio">HTML de la página</label>
        <textarea id="html-propio" value={html} onChange={e => setHtml(e.target.value)} rows={10} spellCheck={false}
          placeholder="<!doctype html>…" className="input font-mono text-xs w-full" />
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-secondary btn-sm" disabled={!html.trim()}
            onClick={() => setVista({ html, datos: datosVista() })}>Ver vista previa</button>
          <button type="button" className="btn-primary btn-sm" disabled={!html.trim()}
            onClick={() => { onAplicarHtml(html); toast.success('Listo. Pulsa «Guardar cambios» para publicarla.'); }}>
            Usar como esta página
          </button>
          {esHtml && (
            <button type="button" className="btn-ghost btn-sm"
              onClick={() => { onAplicarHtml(null); setHtml(''); setVista(null); }}>
              Volver al editor por secciones
            </button>
          )}
        </div>
        <p className="text-xs text-text-3">
          Se ve tal cual la pegas, aislada del resto de GESTEK: no puede leer la sesión de nadie. Los botones con{' '}
          <code>data-gestek="registrar"</code> abren el registro de GESTEK.
        </p>
      </section>

      {vista && (
        <section className="rounded-2xl border border-border overflow-hidden">
          <PaginaHtmlPropia vista={vista} altoMinimo={500}
            onRegistrar={(b) => toast.success(`La página pidió el registro${b ? ` de la boleta ${b}` : ''}. En la página publicada se abre el formulario.`)}
            onAbrir={(d) => toast.success(`La página pidió abrir «${d}».`)} />
        </section>
      )}
    </div>
  );
}
