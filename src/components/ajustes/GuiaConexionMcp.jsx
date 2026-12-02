import { useState } from 'react';
import { Link } from 'react-router-dom';
import { API, API_DECLARADA, URL_MCP } from '../../lib/apiUrl.js';
import { useToast } from '../../context/ToastContext.jsx';

/* Cómo conectar un agente a GESTEK por MCP. Una sola guía, compartida por
 * Ajustes (ConectarClaude) y el modo desarrollador de la página del evento:
 * si cada pantalla tuviera su copia, la primera vez que cambie un paso una de
 * las dos mandaría a la gente a un menú que ya no existe.
 *
 * Con `eventoId` añade el «encargo para el agente»: el texto que se pega en la
 * conversación para que diseñe la página de ese evento siguiendo el flujo
 * seguro (borrador → vista previa → publicar sólo con tu OK). */

export function encargoParaAgente(eventoId) {
  return `Diseña desde cero la página del evento ${eventoId} en GESTEK con total libertad creativa. `
    + 'Sigue: ver_contrato_pagina → ver_datos_pagina → ver_imagenes_evento → diseña pintando desde GESTEK.evento '
    + '→ validar_pagina_html → guardar_pagina_html → dame la url_vista_previa → itera con editar_pagina_html. '
    + 'La página va aislada: no abre ventanas emergentes y los formularios no se envían, así que usa botones '
    + '(data-gestek o GESTEK.registrar) y GESTEK.externo para enlaces a otras webs. '
    + 'No publiques sin mi OK; cuando lo dé, usa publicar_pagina_html con el hash: eso deja la publicación '
    + 'pendiente y yo la confirmo en el panel de GESTEK.';
}

export const comandoClaudeCode = (url = URL_MCP) =>
  `claude mcp add --transport http gestek ${url} --header "Authorization: Bearer TOKEN"`;

export const configGenerica = (url = URL_MCP) =>
  JSON.stringify({ mcpServers: { gestek: { url, headers: { Authorization: 'Bearer TOKEN' } } } }, null, 2);

const PESTANAS = [
  { id: 'claudeai', label: 'claude.ai' },
  { id: 'code', label: 'Claude Code' },
  { id: 'generico', label: 'Otro cliente MCP' },
];

export default function GuiaConexionMcp({ eventoId = null }) {
  const toast = useToast();
  const [pestana, setPestana] = useState('claudeai');
  const [copiado, setCopiado] = useState('');

  const copiar = async (texto, cual) => {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(cual);
      setTimeout(() => setCopiado(''), 1800);
    } catch { toast.error('No se pudo copiar. Selecciónalo a mano.'); }
  };
  const Copiar = ({ texto, cual, deshabilitado = false }) => (
    <button type="button" onClick={() => copiar(texto, cual)} disabled={deshabilitado}
      className="btn-secondary btn-sm shrink-0 disabled:opacity-40">
      {copiado === cual ? '✓ Copiado' : 'Copiar'}
    </button>
  );

  const local = /^https?:\/\/(localhost|127\.0\.0\.1)/.test(API);

  return (
    <div className="space-y-3" data-guia-mcp>
      <div>
        <p className="text-[11px] uppercase tracking-widest text-text-3 font-semibold mb-1.5">Dirección del servidor MCP</p>
        <div className="flex gap-2 items-center flex-wrap">
          <code className="flex-1 min-w-0 text-xs text-text-1 break-all bg-bg/60 rounded-lg px-3 py-2">{URL_MCP}</code>
          <Copiar texto={URL_MCP} cual="url" deshabilitado={!API_DECLARADA} />
        </div>
        {!API_DECLARADA ? (
          <p className="text-[11px] text-danger mt-1.5">
            Este panel se construyó sin <code>VITE_API_URL</code>: esa dirección no sirve para un conector.
          </p>
        ) : local && (
          <p className="text-[11px] text-warning mt-1.5">
            Es una dirección local: un agente que corre fuera de este equipo no puede alcanzarla.
          </p>
        )}
      </div>

      <div role="tablist" className="flex gap-1 flex-wrap">
        {PESTANAS.map(p => (
          <button key={p.id} type="button" role="tab" aria-selected={pestana === p.id}
            onClick={() => setPestana(p.id)}
            className={`h-8 px-3 rounded-full text-xs font-medium transition-colors
              ${pestana === p.id ? 'bg-surface-2 text-text-1 border border-border-2' : 'text-text-3 hover:text-text-1'}`}>
            {p.label}
          </button>
        ))}
      </div>

      {pestana === 'claudeai' && (
        <ol className="space-y-1.5 text-xs text-text-2 list-decimal pl-5">
          <li>En claude.ai: <b className="text-text-1">Ajustes → Conectores → «Añadir conector personalizado»</b>.</li>
          <li>Pega la dirección de arriba.</li>
          <li>Pulsa <b className="text-text-1">«Conectar»</b>: Claude te trae a GESTEK para pedirte permiso.</li>
          <li>
            En GESTEK, aprueba marcando <b className="text-text-1">«Diseñar la página del evento»</b> (y «Publicar» sólo si
            quieres que publique sin pasar por ti).
          </li>
        </ol>
      )}

      {pestana === 'code' && (
        <div className="space-y-2 text-xs text-text-2">
          <p>En tu terminal (cambia <code>TOKEN</code> por un token <code>gtk_live_…</code>):</p>
          <div className="flex gap-2 items-start flex-wrap">
            <code className="flex-1 min-w-0 text-[11px] text-text-1 break-all bg-bg/60 rounded-lg px-3 py-2">{comandoClaudeCode()}</code>
            <Copiar texto={comandoClaudeCode()} cual="code" />
          </div>
          <p>
            El token se crea en{' '}
            <Link to="/ajustes?a=conexiones" className="text-primary-light hover:underline">Ajustes → Conexiones</Link>
            {' '}(«Conectar desde Claude Code o Claude Desktop»), eligiendo qué podrá hacer.
          </p>
        </div>
      )}

      {pestana === 'generico' && (
        <div className="space-y-2 text-xs text-text-2">
          <div className="flex gap-2 items-start flex-wrap">
            <pre className="flex-1 min-w-0 text-[11px] text-text-1 whitespace-pre-wrap break-all bg-bg/60 rounded-lg px-3 py-2">{configGenerica()}</pre>
            <Copiar texto={configGenerica()} cual="json" />
          </div>
          <p className="text-[11px] text-text-3">
            Streamable HTTP (JSON-RPC por POST); OAuth con descubrimiento en{' '}
            <code>/.well-known/oauth-protected-resource</code>, o Bearer <code>gtk_live_</code>.
          </p>
        </div>
      )}

      {eventoId && (
        <div className="rounded-2xl border border-primary/30 bg-primary/5 px-4 py-3 space-y-2">
          <p className="text-[11px] uppercase tracking-widest text-primary-light font-semibold">Encargo para el agente</p>
          <p className="text-xs text-text-1 leading-relaxed" data-encargo>{encargoParaAgente(eventoId)}</p>
          <Copiar texto={encargoParaAgente(eventoId)} cual="encargo" />
          <p className="text-[11px] text-text-3">
            El agente guarda un <b>borrador</b> y te da un enlace de vista previa. Lo publicado no cambia hasta que tú
            la publiques: si el agente pide publicarla, la petición aparece en el panel y la confirmas tras ver su vista previa.
          </p>
        </div>
      )}
    </div>
  );
}
