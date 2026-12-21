/* src/features/mapa/MapaDualRecinto.jsx — Navegador interactivo Dual 2D y 3D estilo Uber.
 *
 * Plano 2D arquitectónico oscuro alineado 1 a 1 con las zonas del recinto 3D (.glb):
 *   - Arena Principal Esports (norte centro)
 *   - Pabellón de Expositores y Stands (ala oeste)
 *   - Plazoleta Gastronómica POS (ala este)
 *   - Corredor Central y Puerta Norte (sur frente)
 * Incluye navegación paso a paso en vivo con punto azul pulsante, ETA y llegada. */

import { useState, useMemo, useEffect, useRef, lazy, Suspense } from 'react';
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

const COLOR_TIPO = {
  expositor: '#38BDF8',
  zona: '#10B981',
  acceso: '#FFDB65',
  sesion: '#A78BFA',
  punto: '#F59E0B',
};

/* Interpola un punto (x, y) en porcentaje [0..100] a lo largo de la polilínea para t en [0..1] */
function puntoEnRuta(puntos = [], t = 0) {
  if (!puntos.length) return { x: 50, y: 50, angulo: 0 };
  if (puntos.length === 1 || t <= 0) return { x: Number(puntos[0].x), y: Number(puntos[0].y), angulo: 0 };
  if (t >= 1) {
    const u = puntos[puntos.length - 1];
    const p = puntos[Math.max(0, puntos.length - 2)];
    const ang = Math.atan2(Number(u.y) - Number(p.y), Number(u.x) - Number(p.x)) * (180 / Math.PI);
    return { x: Number(u.x), y: Number(u.y), angulo: ang };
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
  if (total <= 0.0001) return { x: Number(puntos[0].x), y: Number(puntos[0].y), angulo: 0 };
  let objetivo = t * total;
  for (let i = 0; i < largos.length; i += 1) {
    if (objetivo <= largos[i] || i === largos.length - 1) {
      const local = largos[i] > 0 ? Math.min(1, Math.max(0, objetivo / largos[i])) : 0;
      const a = puntos[i];
      const b = puntos[i + 1];
      const dx = Number(b.x) - Number(a.x);
      const dy = Number(b.y) - Number(a.y);
      return {
        x: Number(a.x) + dx * local,
        y: Number(a.y) + dy * local,
        angulo: Math.atan2(dy, dx) * (180 / Math.PI),
      };
    }
    objetivo -= largos[i];
  }
  return { x: Number(puntos[0].x), y: Number(puntos[0].y), angulo: 0 };
}

/* Plano arquitectónico oscuro 16:10 alineado geométricamente con recinto-sofa-2026.glb */
function PlanoArquitectonicoRecinto() {
  return (
    <svg
      viewBox="0 0 1000 625"
      className="block w-full h-full select-none"
      aria-hidden="true"
    >
      <defs>
        <pattern id="gk-map-grid" width="32" height="32" patternUnits="userSpaceOnUse">
          <path d="M 32 0 L 0 0 0 32" fill="none" stroke="#1E293B" strokeWidth="1" opacity="0.55" />
        </pattern>
        <radialGradient id="gk-arena-glow" cx="50%" cy="20%" r="45%">
          <stop offset="0%" stopColor="#FFDB65" stopOpacity="0.18" />
          <stop offset="100%" stopColor="#FFDB65" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Fondo base oscuro estilo mapa nocturno */}
      <rect width="1000" height="625" fill="#0B101B" />
      <rect width="1000" height="625" fill="url(#gk-map-grid)" />
      <rect width="1000" height="625" fill="url(#gk-arena-glow)" />

      {/* Perímetro arquitectónico del recinto */}
      <rect x="34" y="28" width="932" height="568" rx="28" fill="#0F1626" stroke="#2A3650" strokeWidth="2.5" />

      {/* Corredores peatonales internos (pasillos principales) */}
      <path
        d="M 110 470 L 890 470 M 500 220 L 500 540 M 235 160 L 235 470 M 765 160 L 765 470"
        fill="none"
        stroke="#1C2740"
        strokeWidth="36"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M 110 470 L 890 470 M 500 220 L 500 540 M 235 160 L 235 470 M 765 160 L 765 470"
        fill="none"
        stroke="#334466"
        strokeWidth="1.5"
        strokeDasharray="8 8"
        strokeLinecap="round"
      />

      {/* Zona Norte Centro: Arena Principal Esports (igual al escenario central del .glb) */}
      <g>
        <rect x="340" y="54" width="320" height="175" rx="22" fill="#181F33" stroke="#FFDB65" strokeWidth="2" strokeOpacity="0.65" />
        <rect x="405" y="72" width="190" height="36" rx="10" fill="#FFDB65" fillOpacity="0.16" stroke="#FFDB65" strokeWidth="1.5" />
        <text x="500" y="95" textAnchor="middle" fill="#FFDB65" fontSize="13" fontWeight="700" letterSpacing="1.6">
          ESCENARIO · ARENA PRINCIPAL
        </text>
        <path d="M 385 148 Q 500 185 615 148" fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="5 5" />
        <path d="M 372 175 Q 500 215 628 175" fill="none" stroke="#334155" strokeWidth="2" strokeDasharray="5 5" />
        <text x="500" y="212" textAnchor="middle" fill="#94A3B8" fontSize="11.5" fontWeight="600" letterSpacing="1.2">
          TRIBUNA Y PALCO CENTRAL
        </text>
      </g>

      {/* Ala Oeste: Pabellón de Expositores (Stands) */}
      <g>
        <rect x="64" y="64" width="246" height="320" rx="22" fill="#111C30" stroke="#38BDF8" strokeWidth="1.8" strokeOpacity="0.55" />
        <text x="187" y="94" textAnchor="middle" fill="#7DD3FC" fontSize="12.5" fontWeight="700" letterSpacing="1.4">
          PABELLÓN EXPOSITORES
        </text>
        {/* Módulos de stands */}
        <rect x="86" y="114" width="90" height="58" rx="10" fill="#172640" stroke="#38BDF8" strokeOpacity="0.35" />
        <rect x="196" y="114" width="90" height="58" rx="10" fill="#172640" stroke="#38BDF8" strokeOpacity="0.35" />
        <rect x="86" y="190" width="90" height="58" rx="10" fill="#172640" stroke="#38BDF8" strokeOpacity="0.55" />
        <rect x="196" y="190" width="90" height="58" rx="10" fill="#172640" stroke="#38BDF8" strokeOpacity="0.35" />
        <rect x="86" y="266" width="90" height="58" rx="10" fill="#172640" stroke="#38BDF8" strokeOpacity="0.35" />
        <rect x="196" y="266" width="90" height="58" rx="10" fill="#172640" stroke="#38BDF8" strokeOpacity="0.35" />
        <text x="187" y="362" textAnchor="middle" fill="#94A3B8" fontSize="11" fontWeight="600">
          STANDS B01 A B18 · DEMO TECH
        </text>
      </g>

      {/* Ala Este: Plazoleta Gastronómica POS */}
      <g>
        <rect x="690" y="64" width="246" height="320" rx="22" fill="#0E2223" stroke="#10B981" strokeWidth="1.8" strokeOpacity="0.55" />
        <text x="813" y="94" textAnchor="middle" fill="#6EE7B7" fontSize="12.5" fontWeight="700" letterSpacing="1.4">
          PLAZOLETA GASTRONÓMICA POS
        </text>
        <rect x="712" y="116" width="202" height="66" rx="12" fill="#12302F" stroke="#10B981" strokeOpacity="0.45" />
        <rect x="712" y="200" width="202" height="66" rx="12" fill="#12302F" stroke="#10B981" strokeOpacity="0.45" />
        <rect x="712" y="284" width="202" height="54" rx="12" fill="#12302F" stroke="#10B981" strokeOpacity="0.3" />
        <text x="813" y="362" textAnchor="middle" fill="#94A3B8" fontSize="11" fontWeight="600">
          PEDIDOS QR · MESAS Y RETIRO
        </text>
      </g>

      {/* Zona Sur: Corredor Central, Puerta Norte y Acreditación */}
      <g>
        <rect x="112" y="492" width="776" height="78" rx="18" fill="#151C2D" stroke="#475569" strokeWidth="1.5" strokeDasharray="6 6" />
        <text x="500" y="536" textAnchor="middle" fill="#CBD5E1" fontSize="13" fontWeight="700" letterSpacing="1.8">
          CORREDOR CENTRAL · PUERTA NORTE Y ACREDITACIÓN QR
        </text>
      </g>
    </svg>
  );
}

export default function MapaDualRecinto({
  mapa = {},
  tituloEvento = '',
  modoInicial = null,
  destinoExterno = '',
}) {
  const rawImagen = mapa?.imagen_url || '';
  /* Solo usamos imagen externa si el organizador subió una foto o plano real (no placeholders SVG blancos) */
  const usarFotoExterna = Boolean(rawImagen && !rawImagen.startsWith('data:image/svg'));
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
  const [progresoRuta, setProgresoRuta] = useState(0);
  const [llego, setLlego] = useState(false);
  const progresoRef = useRef(0);

  const puntosNormalizados = useMemo(() => marcadores.map((m, idx) => ({
    key: m._k || m.id || `m-${idx}`,
    id: m.id || m._k || `m-${idx}`,
    tipo: m.tipo || 'punto',
    nombre: m.nombre || m.label || m.codigo || `Punto ${idx + 1}`,
    codigo: m.codigo || String(idx + 1),
    x: Number(m.x ?? 50),
    y: Number(m.y ?? 50),
    color: m.color || COLOR_TIPO[m.tipo] || '#FFDB65',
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

  useEffect(() => {
    setNavegando(false);
    progresoRef.current = 0;
    setProgresoRuta(0);
    setLlego(false);
  }, [origenObj?.key, destinoObj?.key]);

  /* Cuando se toca una zona desde Concurrencia en vivo, la selecciona y traza ruta */
  useEffect(() => {
    if (!destinoExterno || !puntosNormalizados.length) return;
    const q = String(destinoExterno).toLowerCase().trim();
    const match = puntosNormalizados.find((p) => (
      p.nombre.toLowerCase().includes(q)
      || q.includes(p.nombre.toLowerCase())
      || (q.includes('arena') && p.nombre.toLowerCase().includes('arena'))
      || (q.includes('expositor') && (p.nombre.toLowerCase().includes('stand') || p.tipo === 'expositor'))
      || (q.includes('plazoleta') && (p.nombre.toLowerCase().includes('plazoleta') || p.nombre.toLowerCase().includes('ramen') || p.nombre.toLowerCase().includes('café')))
    ));
    if (match) {
      setDestinoKey(match.key);
      setModo('2d');
    }
  }, [destinoExterno, puntosNormalizados]);

  useEffect(() => {
    if (!navegando || !ruta) return undefined;
    let raf = 0;
    let vivo = true;
    let ultimo = performance.now();
    const duracionMs = Math.max(4500, Math.min(13000, ruta.segundos * 320));

    const paso = (ahora) => {
      if (!vivo) return;
      const dt = Math.min(100, Math.max(0, ahora - ultimo));
      ultimo = ahora;
      const next = Math.min(1, progresoRef.current + dt / duracionMs);
      progresoRef.current = next;
      setProgresoRuta(next);
      if (next >= 1) {
        setNavegando(false);
        setLlego(true);
        try { navigator.vibrate?.([45, 50, 85]); } catch { /* dispositivo sin vibración */ }
        return;
      }
      raf = requestAnimationFrame(paso);
    };

    raf = requestAnimationFrame(paso);
    return () => {
      vivo = false;
      if (raf) cancelAnimationFrame(raf);
    };
  }, [navegando, ruta]);

  const posUsuario = useMemo(
    () => (ruta ? puntoEnRuta(ruta.puntos, progresoRuta) : null),
    [ruta, progresoRuta],
  );

  /* Convierte puntos 0..100 al viewBox 1000x625 para trazos nítidos sin deformación */
  const rutaSvg1000 = useMemo(() => {
    if (!ruta?.puntos?.length) return '';
    return ruta.puntos
      .map((p) => `${(Number(p.x) * 10).toFixed(1)},${(Number(p.y) * 6.25).toFixed(1)}`)
      .join(' ');
  }, [ruta]);

  const metrosRestantes = ruta ? Math.max(0, Math.round(ruta.metros * (1 - progresoRuta))) : 0;
  const segundosRestantes = ruta ? Math.max(0, Math.round(ruta.segundos * (1 - progresoRuta))) : 0;
  const tiempoRestanteTexto = segundosRestantes >= 60
    ? `${Math.ceil(segundosRestantes / 60)} min`
    : `${segundosRestantes} s`;

  const instruccionActual = useMemo(() => {
    if (!ruta || !destinoObj) return '';
    if (llego || progresoRuta >= 0.98) return `Llegaste a ${destinoObj.nombre}`;
    if (progresoRuta < 0.32) return `Sal desde ${origenObj?.nombre || 'tu punto actual'} hacia el pasillo central`;
    if (progresoRuta < 0.72) return `Continúa por el corredor principal hacia ${destinoObj.nombre}`;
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
            Plano 2D alineado con el recinto 3D. Elige un destino y sigue tu ruta paso a paso.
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
            className={`cristal-press rounded-xl px-4 py-2 text-[14px] font-bold ${
              modo === '2d' ? 'bg-[#FFDB65] text-[#141417]' : 'text-text-2 hover:text-text-1'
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

      {/* Vista principal: 3D o Navegación 2D arquitectónica oscura estilo Uber */}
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
              <button type="button" onClick={() => setZoom((z) => Math.min(2.25, Number((z + 0.25).toFixed(2))))} className="cristal-touch rounded-xl border border-border-2 px-3 py-1 text-[15px] font-bold">+</button>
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
                      if (progresoRef.current >= 1) {
                        progresoRef.current = 0;
                        setProgresoRuta(0);
                      }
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

          {/* Lienzo 16:10 completo (todo el recinto visible sin recortes verticales) */}
          <div className="relative overflow-auto rounded-2xl border border-[#24304A] bg-[#0B101B]">
            <div
              className="relative mx-auto aspect-[16/10] transition-all"
              style={{ width: `${zoom * 100}%`, minWidth: '100%' }}
            >
              {usarFotoExterna ? (
                <img src={rawImagen} alt="Plano del recinto" className="block w-full h-full object-cover select-none" />
              ) : (
                <PlanoArquitectonicoRecinto />
              )}

              {/* Capa vectorial 1000x625 de ruta nítida estilo Uber */}
              {ruta && rutaSvg1000 && (
                <svg
                  viewBox="0 0 1000 625"
                  className="pointer-events-none absolute inset-0 h-full w-full"
                >
                  <polyline
                    points={rutaSvg1000}
                    fill="none"
                    stroke={llego ? '#10B981' : '#FFDB65'}
                    strokeWidth="16"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity="0.22"
                  />
                  <polyline
                    points={rutaSvg1000}
                    fill="none"
                    stroke={llego ? '#10B981' : '#FFDB65'}
                    strokeWidth="6"
                    strokeDasharray="14 10"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}

              {/* Punto azul pulsante estilo Uber avanzando en vivo sobre la ruta */}
              {posUsuario && (
                <div
                  style={{ left: `${posUsuario.x}%`, top: `${posUsuario.y}%` }}
                  className="-translate-x-1/2 -translate-y-1/2 absolute z-30 pointer-events-none"
                  aria-hidden="true"
                >
                  <span className="absolute -inset-3.5 rounded-full bg-[#3B82F6]/35 animate-ping" />
                  <span className="relative block h-4 w-4 rounded-full bg-[#3B82F6] border-2 border-white shadow-[0_0_16px_rgba(59,130,246,0.9)]" />
                </div>
              )}

              {/* Marcadores de alto contraste (siempre legibles sobre el plano oscuro) */}
              {filtrados.map((p) => {
                const esDestino = destinoObj?.key === p.key;
                const esOrigen = origenObj?.key === p.key;
                return (
                  <button
                    key={p.key}
                    type="button"
                    onClick={() => setDestinoKey(p.key)}
                    style={{ left: `${p.x}%`, top: `${p.y}%` }}
                    className={`-translate-x-1/2 -translate-y-1/2 absolute flex items-center gap-1.5 whitespace-nowrap rounded-full border-2 px-3 py-1.5 text-[12.5px] font-bold shadow-[0_8px_22px_rgba(0,0,0,0.55)] transition-transform ${
                      esDestino
                        ? 'z-20 scale-110 border-[#141417] bg-[#FFDB65] text-[#141417]'
                        : esOrigen
                          ? 'z-20 border-white bg-[#14644E] text-white'
                          : 'z-10 border-[#384664] bg-[#111827] text-white hover:border-[#FFDB65] hover:scale-105'
                    }`}
                  >
                    <span
                      className="h-2 w-2 rounded-full shrink-0"
                      style={{ backgroundColor: esDestino ? '#141417' : esOrigen ? '#6EE7B7' : p.color }}
                      aria-hidden="true"
                    />
                    <span>{p.codigo}</span>
                    <span className="hidden sm:inline max-w-[140px] truncate">{p.nombre}</span>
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
