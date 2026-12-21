/* src/components/evento/SelectorTematicaModulo.jsx
 * Configurador manual de temática y opciones para Mapa 2D/3D, Torneos y Rueda B2B.
 * Escribe sobre el mismo esquema `page_json` que utiliza el servidor MCP para que
 * ambos caminos (edición manual e IA) sean 100 % compatibles. */

import { useState } from 'react';
import { eventosApi } from '../../api/eventos.js';
import { useToast } from '../../context/ToastContext.jsx';
import { TEMATICAS_MODULO, resolverTemaModulo } from '../../lib/temaModulosEvento.js';

const META_MODULO = {
  mapa: {
    titulo: 'Temática del Mapa 2D y 3D',
    descripcion: 'Define el estilo visual del plano y el recinto 3D para este evento (también editable vía MCP).',
    rutaJson: 'page_json.mapa.tema',
  },
  torneo: {
    titulo: 'Temática y opciones de Torneos',
    descripcion: 'Personaliza colores, encabezado y si las inscripciones públicas están abiertas.',
    rutaJson: 'page_json.torneoTema',
  },
  rueda: {
    titulo: 'Temática y opciones de Rueda B2B',
    descripcion: 'Personaliza colores, encabezado y si los visitantes pueden solicitar citas directamente.',
    rutaJson: 'page_json.ruedaTema',
  },
};

export default function SelectorTematicaModulo({ evento, modulo = 'mapa', onGuardado = null }) {
  const { success, error } = useToast();
  const meta = META_MODULO[modulo] || META_MODULO.mapa;
  const inicial = resolverTemaModulo(evento, modulo);

  const [abierto, setAbierto] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [preset, setPreset] = useState(inicial.preset);
  const [acento, setAcento] = useState(inicial.acento);
  const [encabezado, setEncabezado] = useState(inicial.encabezado);
  const [subtitulo, setSubtitulo] = useState(inicial.subtitulo);
  const [permitirInscripcion, setPermitirInscripcion] = useState(inicial.permitirInscripcion);
  const [permitirCitas, setPermitirCitas] = useState(inicial.permitirCitas);

  const elegirPreset = (p) => {
    setPreset(p.id);
    setAcento(p.acento);
  };

  const guardar = async (e) => {
    e?.preventDefault?.();
    if (!evento?.id) return;
    setGuardando(true);
    try {
      const basePreset = TEMATICAS_MODULO.find((p) => p.id === preset) || TEMATICAS_MODULO[0];
      const bloqueTema = {
        preset: basePreset.id,
        acento,
        fondo: basePreset.fondo,
        superficie: basePreset.superficie,
        piso: basePreset.piso,
        pasillos: basePreset.pasillos,
        paredes: basePreset.paredes,
        encabezado: encabezado.trim(),
        subtitulo: subtitulo.trim(),
        avatarDefecto: basePreset.avatarDefecto,
        ...(modulo === 'torneo' ? { permitirInscripcion } : {}),
        ...(modulo === 'rueda' ? { permitirCitas } : {}),
      };

      const prevPj = evento.page_json || {};
      const parche = modulo === 'mapa'
        ? {
          ...prevPj,
          mapa: { ...(prevPj.mapa || {}), tema: bloqueTema },
        }
        : modulo === 'torneo'
          ? { ...prevPj, torneoTema: bloqueTema }
          : { ...prevPj, ruedaTema: bloqueTema };

      await eventosApi.update(evento.id, { page_json: parche });
      onGuardado?.(parche);
      success('Temática del módulo guardada.');
    } catch (err) {
      error(err?.response?.data?.error || 'No se pudo guardar la temática.');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="rounded-2xl border border-border-2 bg-surface/65 overflow-hidden">
      <button
        type="button"
        onClick={() => setAbierto((v) => !v)}
        className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-surface-2/50 transition-colors"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className="h-3.5 w-3.5 rounded-full border border-white/25 shrink-0"
            style={{ backgroundColor: acento }}
            aria-hidden="true"
          />
          <div className="min-w-0">
            <p className="text-[13.5px] font-bold text-text-1 truncate">
              Personalizar temática y opciones (Manual o MCP)
            </p>
            <p className="text-[11.5px] text-text-3 truncate">
              {meta.titulo} · Guardado en <span className="font-mono">{meta.rutaJson}</span>
            </p>
          </div>
        </div>
        <span className="text-[12px] font-bold text-text-2 shrink-0">
          {abierto ? 'Ocultar' : 'Configurar'}
        </span>
      </button>

      {abierto && (
        <form onSubmit={guardar} className="border-t border-border px-4 py-4 space-y-4">
          <p className="text-[12.5px] text-text-2">{meta.descripcion}</p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {TEMATICAS_MODULO.map((p) => {
              const activa = preset === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => elegirPreset(p)}
                  className={`text-left rounded-xl border p-3 transition-all ${
                    activa
                      ? 'border-[#FFDB65] bg-surface-2'
                      : 'border-border-2 bg-bg/50 hover:border-border'
                  }`}
                  style={activa ? { borderColor: p.acento } : undefined}
                >
                  <div className="flex items-center gap-2">
                    <span className="h-3.5 w-3.5 rounded-full shrink-0" style={{ backgroundColor: p.acento }} />
                    <span className="text-[13px] font-bold text-text-1 truncate">{p.nombre}</span>
                  </div>
                  <p className="text-[11px] text-text-3 mt-1 leading-snug">{p.descripcion}</p>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="block text-[12px] text-text-2">
              Color de acento personalizado
              <div className="mt-1 flex items-center gap-2">
                <input
                  type="color"
                  value={acento}
                  onChange={(e) => setAcento(e.target.value)}
                  className="h-9 w-12 rounded-lg border border-border-2 bg-bg p-0.5 cursor-pointer"
                />
                <input
                  type="text"
                  value={acento}
                  onChange={(e) => setAcento(e.target.value)}
                  placeholder="#FFDB65"
                  className="input flex-1 font-mono text-[13px]"
                />
              </div>
            </label>

            <label className="block text-[12px] text-text-2">
              Encabezado personalizado
              <input
                type="text"
                value={encabezado}
                onChange={(e) => setEncabezado(e.target.value)}
                placeholder="Opcional"
                className="input mt-1 w-full text-[13px]"
              />
            </label>

            <label className="block text-[12px] text-text-2">
              Subtítulo personalizado
              <input
                type="text"
                value={subtitulo}
                onChange={(e) => setSubtitulo(e.target.value)}
                placeholder="Opcional"
                className="input mt-1 w-full text-[13px]"
              />
            </label>
          </div>

          {modulo === 'torneo' && (
            <label className="inline-flex items-center gap-2 text-[13px] text-text-1 cursor-pointer">
              <input
                type="checkbox"
                checked={permitirInscripcion}
                onChange={(e) => setPermitirInscripcion(e.target.checked)}
                className="h-4 w-4 accent-[#FFDB65]"
              />
              Permitir inscripción pública directa desde la pestaña Torneo
            </label>
          )}

          {modulo === 'rueda' && (
            <label className="inline-flex items-center gap-2 text-[13px] text-text-1 cursor-pointer">
              <input
                type="checkbox"
                checked={permitirCitas}
                onChange={(e) => setPermitirCitas(e.target.checked)}
                className="h-4 w-4 accent-[#FFDB65]"
              />
              Permitir solicitar citas B2B tocando horarios libres
            </label>
          )}

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={guardando}
              className="rounded-xl px-4 py-2 text-[13px] font-bold transition-opacity disabled:opacity-50"
              style={{ backgroundColor: acento, color: (TEMATICAS_MODULO.find((p) => p.id === preset)?.textoBoton || '#141417') }}
            >
              {guardando ? 'Guardando…' : 'Guardar temática'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
