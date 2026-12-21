/* src/features/mapa/MapaDualRecinto.jsx — Navegador interactivo Dual 2D y 3D estilo Uber.
 *
 * Permite al visitante:
 *   1. Buscar cualquier stand, zona, actividad o puerta.
 *   2. Alternar entre Plano 2D con navegación paso a paso y Recinto 3D (.glb).
 *   3. Iniciar recorrido en vivo estilo Uber: punto pulsante animado sobre la ruta,
 *      cuenta regresiva de metros y segundos, indicaciones giro a giro y aviso de llegada. */

import { useState, useMemo, useEffect, lazy, Suspense } from 'react';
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

/* Interpola un punto (x, y) a lo largo de la polilínea de ruta para t en [0..1] */
function puntoEnRuta(puntos = [], t = 0) {
  if (!puntos.length) return { x: 50, y: 50, segmento: 0 };
  if (puntos.length === 1 || t <= 0) return { x: Number(puntos[0].x), y: Number(puntos[0].y), segmento: 0 };
  if (t >= 1) {
    const u = puntos[puntos.length - 1];
    return { x: Number(u.x), y: Number(u.y), segmento: puntos.length - 1 };
  }
  const largos = [];
  let total = 0;
  for (let i = 0; i < puntos.length - 1; i += 1) {
    const d = Math.hypot(
      Number(puntos[i + 1].x) - Number(puntos[i].x),
      Number(puntos[i + 1].y) - Number(puntos[i].y),
    );
    largos.push(d);
    total += d;
  }
  if (total <= 0.0001) return { x: Number(puntos[0].x), y: Number(puntos[0].y), segmento: 0 };
  let objetivo = t * total;
  for (let i = 0; i < largos.length; i += 1) {
    if (objetivo <= largos[i] || i === largos.length - 1) {
      const local = largos[i] > 0 ? Math.min(1, Math.max(0, objetivo / largos[i])) : 0;
      const a = puntos[i];
      const b = puntos[i + 1];
      return {
        x: Number(a.x) + (Number(b.x) - Number(a.x)) * local,
        y: Number(a.y) + (Number(b.y) - Number(a.y)) * local,
        segmento: i,
      };
    }
    objetivo -= largos[i];
  }
  return { x: Number(puntos[0].x), y: Number(puntos[0].y), segmento: 0 };
}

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

  /* Estado de navegación en vivo estilo Uber */
  const [navegando, setNavegando] = useState(false);
  const [progresoRuta, setProgresoRuta] = useState(0); // 0..1
  const [llego, setLlego] = useState(false);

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

  /* Reinicia navegación cuando cambia origen o destino */
  useEffect(() => {
    setNavegando(false);
    setProgresoRuta(0);
    setLlego(false);
  }, [origenObj?.key, destinoObj?.key]);

  /* Animación fluida del punto de usuario en tiempo real a lo largo de la ruta */
  useEffect(() => {
    if (!navegando || !ruta) return undefined;
    let raf = 0;
    let ultimo = performance.now();
    const duracionMs = Math.max(4500, Math.min(14000, ruta.segundos * 350));

    const paso = (ahora) => {
      const dt = ahora - ultimo;
      ultimo = ahora;
      setProgresoRuta((prev) => {
        const next = Math.min(1, prev + dt / duracionMs);
        if (next >= 1) {
          setNavegando(false);
          setLlego(true);
          try { navigator.vibrate?.([45, 50, 85]); } catch { /* dispositivo sin vibración */ }
          return 1;
        }
        raf = requestAnimationFrame(paso);
        return next;
      });
    };

    raf = requestAnimationFrame(paso);
    return () => { if (raf) cancelAnimationFrame(raf); };
  }, [navegando, ruta]);

  const posUsuario = useMemo(
    () => (ruta ? puntoEnRuta(ruta.puntos, progresoRuta) : null),
    [ruta, progresoRuta],
  );

  const metrosRestantes = ruta ? Math.max(0, Math.round(ruta.metros * (1 - progresoRuta))) : 0;
  const segundosRestantes = ruta ? Math.max(0, Math.round(ruta.segundos * (1 - progresoRuta))) : 0;
  const tiempoRestanteTexto = segundosRestantes >= 60
    ? `${Math.ceil(segundosRestantes / 60)} min`
    : `${segundosRestantes} s`;

  const instruccionActual = useMemo(() => {
    if (!ruta || !destinoObj) return '';
    if (llego || progresoRuta >= 0.98) return `Llegaste a ${destinoObj.nombre}`;
    if (progresoRuta < 0.32) return `Sal desde ${origenObj?.nombre || 'tu punto actual'} siguiendo el corredor dorado`;
    if (progresoRuta < 0.72) return `Continúa por el pasillo principal hacia ${destinoObj.nombre}`;
    return `Estás a pocos metros de ${destinoObj.nombre}`;
  }, [ruta, destinoObj, origenObj, llego, progresoRuta]);

  return (
    <div className="space-y-4" data-testid="mapa-dual-recinto">
      {/* Encabezado + selector 2D y 3D */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-[22px] sm:text-[26px] font-bold font-display tracking-tight text-text-1">
            Mapa del recinto {tituloEvento ? `· ${tituloEvento}` : ''}
          </h2>
          <p className="text-[15px] text-text-2">
            Elige tu destino y sigue la ruta paso a paso en vivo por el recinto.
          </p>
        </div>

        <div className="inline-flex rounded-2xl border border-border-2 bg-surface p-1 gap-1">
          {modelo3dUrl && (
            <button
              type="button"
              onClick={() => setModo('3d')}
              className={`cristal-press rounded-xl px-4 py-2 text-[14px] font-bold ${
                modo === '3d' ? 'bg-[#FFDB65] text-[#141417]' : 'text-text-2 hover:text-text-1'
              }`}
            >
              Recinto 3D
            </button>
          )}
          <button
            type="button"
            onClick={() => setModo('2d')}
            className={`cristal-press rounded-xl px-4 py-2 text-[14px] font-semibold ${
              modo === '2d' ? 'bg-[#141417] text-white dark:bg-[#FFDB65] dark:text-[#141417]' : 'text-text-2 hover:text-text-1'
            }`}
          >
            Navegación 2D
          </button>
        </div>
      </div>

      {/* Buscador y filtros */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="¿A qué stand, zona de comida, puerta o torneo vas?"
          className="cristal-field flex-1 border border-border-2 bg-surface px-4 py-2.5 text-[15px] text-text-1"
        />
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {['todos', 'expositor', 'zona', 'acceso', 'sesion', 'punto'].map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setFiltroTipo(t)}
              className={`cristal-press shrink-0 rounded-2xl px-3.5 py-2 text-[13.5px] font-semibold border ${
                filtroTipo === t
                  ? 'border-[#FFDB65] bg-[#FFDB65] text-[#141417]'
                  : 'border-border-2 bg-surface text-text-2 hover:text-text-1'
              }`}
            >
              {t === 'todos' ? 'Todos' : TIPO_LABEL[t]}
            </button>
          ))}
        </div>
      </div>

      {/* Vista principal: 3D o Navegación 2D estilo Uber */}
      {modo === '3d' && modelo3dUrl ? (
        <Suspense fallback={<div className="cristal-surface p-10"><GLoader message="Preparando motor 3D..." /></div>}>
          <VisorRecinto3D
            modeloUrl={modelo3dUrl}
            camaras={camarasSillas}
            onFallback2D={() => setModo('2d')}
          />
        </Suspense>
      ) : (
        <div className="cristal-surface overflow-hidden p-3.5 sm:p-5 space-y-4">
          {/* Barra superior de origen + zoom */}
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 text-[14px] text-text-2 flex-wrap">
              <span className="h-2.5 w-2.5 rounded-full bg-[#3B82F6] ring-4 ring-[#3B82F6]/25" aria-hidden="true" />
              <label htmlFor="mapa-origen" className="font-semibold text-text-1">Tu ubicación:</label>
              <select
                id="mapa-origen"
                value={origenObj?.key || ''}
                onChange={(e) => setOrigenKey(e.target.value)}
                className="rounded-xl border border-border-2 bg-bg px-3 py-1.5 text-[14px] font-medium text-text-1"
              >
                {puntosNormalizados.map((p) => (
                  <option key={p.key} value={p.key}>{p.nombre}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))} className="cristal-touch rounded-xl border border-border-2 px-3 py-1 text-[15px] font-bold">−</button>
              <span className="text-[13.5px] font-mono w-12 text-center">{Math.round(zoom * 100)}%</span>
              <button type="button" onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))} className="cristal-touch rounded-xl border border-border-2 px-3 py-1 text-[15px] font-bold">+</button>
            </div>
          </div>

          {/* Banner superior estilo Uber cuando hay ruta activa */}
          {ruta && destinoObj && (
            <div
              className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                llego
                  ? 'border-emerald-500/50 bg-emerald-500/15'
                  : 'border-[#FFDB65]/45 bg-[#121622] text-white'
              }`}
            >
              <div className="space-y-1">
                <p className={`text-[12px] font-bold uppercase tracking-wider ${llego ? 'text-emerald-400' : 'text-[#FFDB65]'}`}>
                  {llego ? 'Destino alcanzado' : navegando ? 'Navegación en vivo activa' : 'Ruta lista para iniciar'}
                </p>
                <p className={`text-[17px] sm:text-[19px] font-bold ${llego ? 'text-text-1' : 'text-white'}`}>
                  {instruccionActual}
                </p>
                <p className={`text-[13.5px] ${llego ? 'text-text-2' : 'text-white/75'}`}>
                  {llego
                    ? `Recorrido completado desde ${origenObj?.nombre || 'tu inicio'}`
                    : `${metrosRestantes} m restantes · ${tiempoRestanteTexto} caminando`}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0 flex-wrap">
                {!llego ? (
                  <button
                    type="button"
                    onClick={() => {
                      if (progresoRuta >= 1) setProgresoRuta(0);
                      setNavegando((v) => !v);
                    }}
                    className="rounded-xl bg-[#FFDB65] text-[#141417] px-4 py-2.5 text-[14px] font-bold hover:opacity-90 transition-opacity"
                  >
                    {navegando ? 'Pausar recorrido' : progresoRuta > 0 ? 'Continuar recorrido' : 'Iniciar recorrido'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => { setOrigenKey(destinoObj.key); setDestinoKey(''); }}
                    className="rounded-xl bg-emerald-500 text-[#0B120E] px-4 py-2.5 text-[14px] font-bold"
                  >
                    Fijar como mi ubicación
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => { setNavegando(false); setDestinoKey(''); }}
                  className="rounded-xl border border-white/25 bg-white/10 px-3.5 py-2.5 text-[13.5px] font-semibold text-white hover:bg-white/20"
                >
                  Salir
                </button>
              </div>
            </div>
          )}

          {/* Lienzo interactivo del mapa */}
          <div className="relative overflow-auto rounded-2xl border border-border-2 bg-[#0F131C] max-h-[520px]">
            <div
              className="relative mx-auto transition-transform origin-top-left"
              style={{ width: `${zoom * 100}%`, minHeight: '360px' }}
            >
              {imagenUrl ? (
                <img src={imagenUrl} alt="Plano del recinto" className="block w-full h-auto select-none" />
              ) : (
                <div className="h-[380px] w-full bg-[radial-gradient(#ffffff18_1px,transparent_1px)] [background-size:22px_22px]" />
              )}

              {/* Capa vectorial de ruta estilo Uber */}
              {ruta && (
                <svg
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                >
                  {/* Halo suave de ruta */}
                  <polyline
                    points={ruta.svgPoints}
                    fill="none"
                    stroke="#FFDB65"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.24"
                  />
                  {/* Línea principal punteada animada */}
                  <polyline
                    points={ruta.svgPoints}
                    fill="none"
                    stroke={llego ? '#10B981' : '#FFDB65'}
                    strokeWidth="1.2"
                    strokeDasharray="2.4 1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}

              {/* Indicador en vivo de tu posición avanzando por la ruta (punto azul pulsante estilo Uber) */}
              {posUsuario && (
                <div
                  style={{ left: `${posUsuario.x}%`, top: `${posUsuario.y}%` }}
                  className="-translate-x-1/2 -translate-y-1/2 absolute z-30 pointer-events-none"
                  aria-hidden="true"
                >
                  <span className="absolute -inset-3 rounded-full bg-[#3B82F6]/35 animate-ping" />
                  <span className="relative block h-4 w-4 rounded-full bg-[#3B82F6] border-2 border-white shadow-lg" />
                </div>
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
                    className={`-translate-x-1/2 -translate-y-1/2 absolute flex items-center gap-1.5 whitespace-nowrap rounded-full border-2 px-3 py-1 text-[12.5px] font-bold shadow-lg transition-transform ${
                      esDestino
                        ? 'z-20 scale-110 border-[#141417] bg-[#FFDB65] text-[#141417]'
                        : esOrigen
                          ? 'z-10 border-white bg-[#14644E] text-white'
                          : 'z-10 border-white/80 bg-[#141417]/92 text-white hover:scale-105'
                    }`}
                  >
                    <span>{p.codigo}</span>
                    <span className="hidden sm:inline max-w-[125px] truncate">{p.nombre}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Barra de progreso de caminata */}
          {ruta && destinoObj && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[13px] text-text-2">
                <span>{origenObj?.nombre}</span>
                <span className="font-bold text-text-1">{Math.round(progresoRuta * 100)}% del recorrido</span>
                <span>{destinoObj.nombre}</span>
              </div>
              <div className="h-2 rounded-full bg-surface-2 overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-150 ${llego ? 'bg-emerald-500' : 'bg-[#FFDB65]'}`}
                  style={{ width: `${Math.max(4, Math.round(progresoRuta * 100))}%` }}
                />
              </div>
            </div>
          )}
        </div>
      )}

      {/* Directorio táctil de puntos */}
      {filtrados.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtrados.slice(0, 12).map((p) => (
            <button
              key={p.key}
              type="button"
              onClick={() => { setDestinoKey(p.key); setModo('2d'); }}
              className={`cristal-press text-left rounded-2xl border p-4 transition-colors ${
                destinoObj?.key === p.key
                  ? 'border-[#FFDB65] bg-[#FFDB65]/18'
                  : 'border-border-2 bg-surface hover:bg-surface-2/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold text-[15px] text-text-1 truncate">{p.nombre}</span>
                <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-[12px] font-semibold text-text-2">
                  {TIPO_LABEL[p.tipo] || 'Punto'}
                </span>
              </div>
              <div className="mt-1 text-[13px] text-text-2">
                Toca para trazar ruta en vivo desde {origenObj?.nombre || 'puerta'}
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
