/* src/features/mapa/MapaDualRecinto.jsx — Mapa interactivo Dual 2D + 3D del evento.
 *
 * Permite al visitante:
 *   1. Buscar cualquier stand, zona, actividad o puerta.
 *   2. Alternar entre Plano 2D (zoomable) y Recinto 3D (.glb) si el organizador subió modelo 3D.
 *   3. Trazar ruta peatonal en el dispositivo ("Caminar al stand") eligiendo su puerta
 *      o punto de referencia actual (sin rastreo en servidor). */

import { useState, useMemo, lazy, Suspense } from 'react';
import GLoader from '../../components/ui/GLoader.jsx';
import { calcularRutaRecinto } from '../../lib/rutaRecinto.js';

const VisorRecinto3D = lazy(() => import('./VisorRecinto3D.jsx'));

const TIPO_LABEL = {
  expositor: 'Stand',
  sesion: 'Actividad',
  zona: 'Zona',
  acceso: 'Puerta',
  punto: 'Punto',
};

export default function MapaDualRecinto({
  mapa = {},
  tituloEvento = '',
  modoInicial = null,
}) {
  const imagenUrl = mapa?.imagen_url || '';
  const modelo3dUrl = mapa?.modelo_3d_url || '';
  const camarasSillas = Array.isArray(mapa?.camaras_sillas) ? mapa.camaras_sillas : [];
  const marcadores = useMemo(() => (Array.isArray(mapa?.marcadores) ? mapa.marcadores : []), [mapa]);

  const [modo, setModo] = useState(modoInicial || (modelo3dUrl ? '3d' : '2d'));
  const [busqueda, setBusqueda] = useState('');
  const [filtroTipo, setFiltroTipo] = useState('todos');
  const [zoom, setZoom] = useState(1);
  const [origenKey, setOrigenKey] = useState('');
  const [destinoKey, setDestinoKey] = useState('');

  const puntosNormalizados = useMemo(() => marcadores.map((m, idx) => ({
    key: m._k || m.id || `m-${idx}`,
    id: m.id || m._k || `m-${idx}`,
    tipo: m.tipo || 'punto',
    nombre: m.nombre || m.label || m.codigo || `Punto ${idx + 1}`,
    codigo: m.codigo || String(idx + 1),
    x: Number(m.x ?? 50),
    y: Number(m.y ?? 50),
    color: m.color || '#FFDB65',
  })), [marcadores]);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return puntosNormalizados.filter((p) => {
      if (filtroTipo !== 'todos' && p.tipo !== filtroTipo) return false;
      if (!q) return true;
      return p.nombre.toLowerCase().includes(q) || p.codigo.toLowerCase().includes(q);
    });
  }, [puntosNormalizados, busqueda, filtroTipo]);

  const origenObj = useMemo(() => {
    if (origenKey) return puntosNormalizados.find((p) => p.key === origenKey) || null;
    return puntosNormalizados.find((p) => p.tipo === 'acceso') || puntosNormalizados[0] || null;
  }, [puntosNormalizados, origenKey]);

  const destinoObj = useMemo(
    () => puntosNormalizados.find((p) => p.key === destinoKey) || null,
    [puntosNormalizados, destinoKey],
  );

  const ruta = useMemo(() => {
    if (!origenObj || !destinoObj || origenObj.key === destinoObj.key) return null;
    return calcularRutaRecinto({
      origen: origenObj,
      destino: destinoObj,
      grafo: mapa?.grafo_ruta || null,
    });
  }, [origenObj, destinoObj, mapa?.grafo_ruta]);

  return (
    <div className="space-y-4" data-testid="mapa-dual-recinto">
      {/* Encabezado + selector 2D / 3D */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
            Mapa del recinto {tituloEvento ? `· ${tituloEvento}` : ''}
          </h2>
          <p className="text-[14px] text-text-2">
            Busca stands o zonas y traza tu camino en el dispositivo sin compartir ubicación.
          </p>
        </div>

        <div className="inline-flex rounded-2xl border border-border-1 bg-surface p-1 gap-1">
          {modelo3dUrl && (
            <button
              type="button"
              onClick={() => setModo('3d')}
              className={`cristal-press rounded-xl px-4 py-2 text-sm font-bold ${
                modo === '3d' ? 'bg-[#FFDB65] text-[#141417]' : 'text-text-2 hover:text-text-1'
              }`}
            >
              Recinto 3D
            </button>
          )}
          <button
            type="button"
            onClick={() => setModo('2d')}
            className={`cristal-press rounded-xl px-4 py-2 text-sm font-semibold ${
              modo === '2d' ? 'bg-[#141417] text-white' : 'text-text-2 hover:text-text-1'
            }`}
          >
            Plano 2D
          </button>
        </div>
      </div>

      {/* Buscador y filtros */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar stand, zona, puerta o actividad…"
          className="cristal-field flex-1 border border-border-1 bg-surface px-4 py-2 text-[14px]"
        />
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {['todos', 'expositor', 'zona', 'acceso', 'sesion', 'punto'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFiltroTipo(t)}
              className={`cristal-press shrink-0 rounded-2xl px-3 py-2 text-[13px] font-medium border ${
                filtroTipo === t
                  ? 'border-[#141417] bg-[#141417] text-white'
                  : 'border-border-1 bg-surface text-text-2 hover:text-text-1'
              }`}
            >
              {t === 'todos' ? 'Todos' : TIPO_LABEL[t]}
            </button>
          ))}
        </div>
      </div>

      {/* Vista principal: 3D o 2D */}
      {modo === '3d' && modelo3dUrl ? (
        <Suspense fallback={<div className="cristal-surface p-10"><GLoader message="Preparando motor 3D..." /></div>}>
          <VisorRecinto3D
            modeloUrl={modelo3dUrl}
            camaras={camarasSillas}
            onFallback2D={() => setModo('2d')}
          />
        </Suspense>
      ) : (
        <div className="cristal-surface overflow-hidden p-3 sm:p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 text-[13px] text-text-2">
              <label htmlFor="mapa-origen" className="font-medium text-text-1">Estoy en:</label>
              <select
                id="mapa-origen"
                value={origenObj?.key || ''}
                onChange={(e) => setOrigenKey(e.target.value)}
                className="rounded-xl border border-border-1 bg-surface px-2.5 py-1.5 text-[13px] text-text-1"
              >
                {puntosNormalizados.map((p) => (
                  <option key={p.key} value={p.key}>{p.nombre}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))} className="cristal-touch rounded-xl border border-border-1 px-3 py-1 text-[14px] font-bold">−</button>
              <span className="text-[13px] font-mono w-12 text-center">{Math.round(zoom * 100)}%</span>
              <button type="button" onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))} className="cristal-touch rounded-xl border border-border-1 px-3 py-1 text-[14px] font-bold">+</button>
            </div>
          </div>

          <div className="relative overflow-auto rounded-2xl border border-border-1 bg-surface-2/40 max-h-[480px]">
            <div
              className="relative mx-auto transition-transform origin-top-left"
              style={{ width: `${zoom * 100}%`, minHeight: '320px' }}
            >
              {imagenUrl ? (
                <img src={imagenUrl} alt="Plano del recinto" className="block w-full h-auto select-none" />
              ) : (
                <div className="h-[340px] w-full bg-[radial-gradient(#00000018_1px,transparent_1px)] [background-size:20px_20px]" />
              )}

              {/* Capa vectorial de ruta peatonal */}
              {ruta && (
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                >
                  <polyline
                    points={ruta.svgPoints}
                    fill="none"
                    stroke="#141417"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.35"
                  />
                  <polyline
                    points={ruta.svgPoints}
                    fill="none"
                    stroke="#FFDB65"
                    strokeWidth="0.9"
                    strokeDasharray="2 1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}

              {/* Marcadores interactivos */}
              {filtrados.map((p) => {
                const esDestino = destinoObj?.key === p.key;
                const esOrigen = origenObj?.key === p.key;
                return (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => setDestinoKey(p.key)}
                    style={{ left: `${p.x}%`, top: `${p.y}%` }}
                    className={`-translate-x-1/2 -translate-y-1/2 absolute flex items-center gap-1 whitespace-nowrap rounded-full border-2 px-2.5 py-1 text-[12px] font-semibold shadow-md transition-transform ${
                      esDestino
                        ? 'z-20 scale-110 border-[#141417] bg-[#FFDB65] text-[#141417]'
                        : esOrigen
                          ? 'z-10 border-white bg-[#14644E] text-white'
                          : 'z-10 border-white bg-[#141417]/90 text-white hover:scale-105'
                    }`}
                  >
                    <span>{p.codigo}</span>
                    <span className="hidden sm:inline max-w-[110px] truncate">{p.nombre}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Tarjeta de ruta paso a paso */}
          {ruta && destinoObj && (
            <div className="rounded-2xl border border-[#14644E]/30 bg-[#14644E]/10 p-4 flex items-center justify-between gap-3 flex-wrap">
              <div>
                <div className="text-[14px] font-bold text-[#14644E]">
                  Caminar a {destinoObj.nombre} · ~{ruta.metros} m ({ruta.tiempoTexto})
                </div>
                <p className="text-[13px] text-text-2 mt-0.5">{ruta.pasos.join(', luego ')}</p>
              </div>
              <button
                type="button"
                onClick={() => setDestinoKey('')}
                className="rounded-xl border border-border-1 bg-surface px-3 py-1.5 text-[13px] font-medium"
              >
                Limpiar ruta
              </button>
            </div>
          )}
        </div>
      )}

      {/* Directorio táctil de puntos */}
      {filtrados.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {filtrados.slice(0, 12).map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => { setDestinoKey(p.key); setModo('2d'); }}
              className={`cristal-press text-left rounded-2xl border p-3.5 transition-colors ${
                destinoObj?.key === p.key
                  ? 'border-[#141417] bg-[#FFDB65]/25'
                  : 'border-border-1 bg-surface hover:bg-surface-2/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[14px] truncate">{p.nombre}</span>
                <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[12px] font-medium text-text-2">
                  {TIPO_LABEL[p.tipo] || 'Punto'}
                </span>
              </div>
              <div className="mt-1 text-[12px] text-text-2">Toca para trazar ruta desde {origenObj?.nombre || 'puerta'}</div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
