/* src/features/mapa/MapaDualRecinto.jsx
 * Navegador Dual del Recinto (SOFA 2026 y eventos Gestek):
 *   1. Mapa 3D · Explorar con Avatar: recorrido interactivo con GestBot o personaje
 *      personalizable (flechas, WASD, mando táctil o ubicación GPS) y Paradas coleccionables.
 *   2. Mapa 2D · Qué hay en el lugar: plano arquitectónico instantáneo para hacer clic en
 *      cualquier stand, local de comida, torneo, networking o puerta y ver qué pasa allí. */

import { useState, useMemo, useEffect, lazy, Suspense } from 'react';
import GLoader from '../../components/ui/GLoader.jsx';
import { calcularRutaRecinto } from '../../lib/rutaRecinto.js';
import { eventosApi } from '../../api/eventos.js';
import { trazabilidadApi } from '../../api/trazabilidad.js';
import {
  useIngresoRecinto,
  activarIngresoRecinto,
  revocarIngresoRecinto,
} from '../../lib/estadoIngresoRecinto.js';
import { esEventoDemo, permiteSimulacionDemo } from '../../lib/esEventoDemo.js';
import { resolverTemaModulo } from '../../lib/temaModulosEvento.js';
import {
  CATEGORIAS_MAPA,
  ETIQUETA_CATEGORIA,
  combinarLugaresRecinto,
  cargarPerfilAvatar,
  guardarPerfilAvatar,
  cargarParadasVisitadas,
  guardarParadasVisitadas,
  cargarConexionesEvento,
  guardarConexionesEvento,
} from './catalogoRecintoDemo.js';
import PlanoInteractivo2D from './PlanoInteractivo2D.jsx';

const VisorRecinto3D = lazy(() => import('./VisorRecinto3D.jsx'));

export default function MapaDualRecinto({
  mapa = {},
  evento = null,
  tituloEvento = '',
  modoInicial = null,
  destinoExterno = '',
  slugEvento = '',
}) {
  const claveEvento = slugEvento || evento?.slug || '';
  const esDemo = esEventoDemo(claveEvento);
  const nombreEvento = tituloEvento || evento?.titulo || '';
  const temaMapa = useMemo(
    () => resolverTemaModulo(evento || { page_json: { mapa } }, 'mapa'),
    [evento, mapa],
  );

  const lugares = useMemo(
    () => combinarLugaresRecinto(Array.isArray(mapa?.marcadores) ? mapa.marcadores : [], claveEvento),
    [mapa, claveEvento],
  );

  const ingreso = useIngresoRecinto(claveEvento);
  const [modo, setModo] = useState(modoInicial || (ingreso.validado ? '3d' : '2d'));
  const [codigoValidar, setCodigoValidar] = useState('');
  const [errorValidar, setErrorValidar] = useState('');
  const [validandoQr, setValidandoQr] = useState(false);

  /* Si el staff escanea el QR en Puerta (incluso en otra pestaña), activamos el recorrido 3D al instante */
  useEffect(() => {
    if (ingreso.validado && !modoInicial) {
      setModo('3d');
    }
  }, [ingreso.validado, modoInicial]);

  const verificarCodigoIngreso = async (e) => {
    e.preventDefault();
    const cod = codigoValidar.trim().toUpperCase();
    if (!cod) return;
    setValidandoQr(true);
    setErrorValidar('');
    try {
      const d = await eventosApi.ticketByCode(cod);
      const tk = d?.ticket;
      if (tk && (tk.usado_puerta || tk.estado === 'usado' || tk.checked_in_at)) {
        activarIngresoRecinto(claveEvento, { codigo: tk.codigo, nombre: tk.guest_nombre || '' });
        setCodigoValidar('');
        setModo('3d');
      } else {
        setErrorValidar('Esta boleta aún no ha sido escaneada en la puerta de ingreso.');
      }
    } catch {
      setErrorValidar('No encontramos esa boleta. Pide en puerta que escaneen tu QR.');
    } finally {
      setValidandoQr(false);
    }
  };
  const [busqueda, setBusqueda] = useState('');
  const [filtroTipo, setFiltroTipo] = useState('todos');
  const [zoom, setZoom] = useState(1);
  const [origenId, setOrigenId] = useState('');
  const [seleccionadoId, setSeleccionadoId] = useState('');
  const [destinoCaminar3D, setDestinoCaminar3D] = useState(null);

  const [perfilAvatar, setPerfilAvatar] = useState(() => cargarPerfilAvatar());
  const [visitadas, setVisitadas] = useState(() => cargarParadasVisitadas(claveEvento));
  const [conexiones, setConexiones] = useState(() => cargarConexionesEvento(claveEvento));

  const visitadasSet = useMemo(() => new Set(visitadas), [visitadas]);

  const actualizarAvatar = (nuevo) => {
    setPerfilAvatar(nuevo);
    guardarPerfilAvatar(nuevo);
  };

  const desbloquearParada = (lugar) => {
    if (!lugar?.id) return;
    setVisitadas((prev) => {
      if (prev.includes(lugar.id)) return prev;
      const next = [...prev, lugar.id];
      guardarParadasVisitadas(claveEvento, next);
      return next;
    });
    if (claveEvento) {
      /* Respaldo optimista en localStorage si el backend aún no sincroniza la parada o no hay red. */
      trazabilidadApi.registrarVisitaStand(claveEvento, lugar.id, {
        origen: 'mapa_3d_parada',
        puntos: Number(lugar.puntos || 15),
      }).catch(() => {});
    }
  };

  const conectarPersona = (persona) => {
    if (!persona?.id) return;
    setConexiones((prev) => {
      if (prev.some((p) => p.id === persona.id)) return prev;
      const next = [persona, ...prev];
      guardarConexionesEvento(claveEvento, next);
      return next;
    });
    if (claveEvento) {
      /* Respaldo optimista local si el visitante no tiene red o la conexión es demo. */
      eventosApi.conectar(claveEvento, persona.codigo || persona.id).catch(() => {});
    }
  };

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return lugares.filter((p) => {
      if (filtroTipo !== 'todos' && p.tipo !== filtroTipo) return false;
      if (!q) return true;
      return (
        p.nombre.toLowerCase().includes(q)
        || p.codigo.toLowerCase().includes(q)
        || (p.zona || '').toLowerCase().includes(q)
        || (p.destacado || '').toLowerCase().includes(q)
      );
    });
  }, [lugares, busqueda, filtroTipo]);

  const origenObj = useMemo(() => {
    if (origenId) return lugares.find((p) => p.id === origenId) || null;
    return lugares.find((p) => p.tipo === 'acceso') || lugares[0] || null;
  }, [lugares, origenId]);

  const seleccionadoObj = useMemo(
    () => lugares.find((p) => p.id === seleccionadoId) || null,
    [lugares, seleccionadoId],
  );

  const ruta = useMemo(() => {
    if (!origenObj || !seleccionadoObj || origenObj.id === seleccionadoObj.id) return null;
    return calcularRutaRecinto({
      origen: origenObj,
      destino: seleccionadoObj,
      grafo: mapa?.grafo_ruta || null,
    });
  }, [origenObj, seleccionadoObj, mapa?.grafo_ruta]);

  const rutaSvg1000 = useMemo(() => {
    if (!ruta?.puntos?.length) return '';
    return ruta.puntos
      .map((p) => `${(Number(p.x) * 10).toFixed(1)},${(Number(p.y) * 6.25).toFixed(1)}`)
      .join(' ');
  }, [ruta]);

  /* Si el usuario tocó una zona desde Concurrencia en vivo, la ubicamos y abrimos su ficha */
  useEffect(() => {
    if (!destinoExterno || !lugares.length) return;
    const q = String(destinoExterno).toLowerCase().trim();
    const match = lugares.find((p) => (
      p.nombre.toLowerCase().includes(q)
      || q.includes(p.nombre.toLowerCase())
      || (p.zona || '').toLowerCase().includes(q)
      || (q.includes('arena') && p.tipo === 'torneo')
      || (q.includes('expositor') && p.tipo === 'expositor')
      || (q.includes('plazoleta') && p.tipo === 'comida')
    ));
    if (match) {
      setSeleccionadoId(match.id);
      setModo('2d');
    }
  }, [destinoExterno, lugares]);

  const caminarEn3DHacia = (lugar) => {
    if (!lugar) return;
    setSeleccionadoId(lugar.id);
    setDestinoCaminar3D({ ...lugar, _ts: Date.now() });
    setModo('3d');
  };

  return (
    <div className="space-y-4" data-testid="mapa-dual-recinto">
      {/* Encabezado + selector claro entre Mapa 3D con Avatar y Mapa 2D instantáneo */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h2 className="text-[22px] sm:text-[26px] font-bold font-display tracking-tight text-text-1">
            {temaMapa.encabezado || `Mapa del recinto${tituloEvento ? ` · ${tituloEvento}` : ''}`}
          </h2>
          <p className="text-[14.5px] text-text-2">
            {temaMapa.subtitulo || (modo === '3d'
              ? 'Recorre el lugar en 3D con tu avatar, usa flechas o GPS y desbloquea Paradas en cada stand.'
              : 'Toca cualquier stand, local de comida, escenario o puerta para ver al instante qué hay allí.')}
          </p>
        </div>

        <div className="inline-flex rounded-2xl border border-border-2 bg-surface p-1 gap-1">
          <button
            type="button"
            onClick={() => setModo('3d')}
            style={modo === '3d' ? { backgroundColor: temaMapa.acento, color: temaMapa.textoBoton } : undefined}
            className={`cristal-press rounded-xl px-4 py-2 text-[14px] font-bold ${
              modo === '3d' ? '' : 'text-text-2 hover:text-text-1'
            }`}
          >
            Mapa 3D · Avatar
          </button>
          <button
            type="button"
            onClick={() => setModo('2d')}
            style={modo === '2d' ? { backgroundColor: temaMapa.acento, color: temaMapa.textoBoton } : undefined}
            className={`cristal-press rounded-xl px-4 py-2 text-[14px] font-bold ${
              modo === '2d' ? '' : 'text-text-2 hover:text-text-1'
            }`}
          >
            Mapa 2D · Qué hay
          </button>
        </div>
      </div>

      {/* Buscador y filtros por tipo de lugar */}
      {!esDemo && lugares.length === 0 ? (
        <div className="cristal-surface p-6 sm:p-8 text-center space-y-4">
          {mapa?.imagen_url && !String(mapa.imagen_url).startsWith('data:image/svg') && (
            <div className="overflow-hidden rounded-2xl border border-border-2 max-w-4xl mx-auto">
              <img
                src={mapa.imagen_url}
                alt={`Plano de ${nombreEvento || 'este evento'}`}
                className="block w-full h-auto object-contain"
              />
            </div>
          )}
          <div className="space-y-1.5 max-w-lg mx-auto">
            <h3 className="text-[19px] font-bold text-text-1">
              Aún no hay zonas ni stands ubicados en el plano de este evento
            </h3>
            <p className="text-[14px] text-text-2">
              Cuando el organizador agregue puertas, escenarios o stands al mapa, podrás explorarlos en 2D y recorrerlos en 3D desde aquí.
            </p>
          </div>
        </div>
      ) : (
        <>
      <div className="flex flex-col sm:flex-row gap-2.5">
        <input
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar stand, ramen, cosplay, torneo, networking o puerta…"
          className="cristal-field flex-1 border border-border-2 bg-surface px-4 py-2.5 text-[15px] text-text-1"
        />
        <div className="flex gap-1.5 overflow-x-auto pb-0.5">
          {CATEGORIAS_MAPA.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setFiltroTipo(cat.id)}
              className={`cristal-press shrink-0 rounded-2xl px-3.5 py-2 text-[13.5px] font-semibold border ${
                filtroTipo === cat.id
                  ? 'border-[#FFDB65] bg-[#FFDB65] text-[#141417]'
                  : 'border-border-2 bg-surface text-text-2 hover:text-text-1'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Pill compacto de estado tras escanear QR en puerta (1 sola línea en móvil) */}
      {ingreso.validado && (
        <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-2 flex items-center justify-between gap-2 flex-wrap">
          <span className="inline-flex items-center gap-2 text-[12.5px] font-semibold text-emerald-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400 shrink-0" aria-hidden="true" />
            Ingreso validado {ingreso.codigo ? `(${ingreso.codigo})` : ''} · Recorrido 3D activo
          </span>
          {permiteSimulacionDemo(claveEvento) && (
            <button
              type="button"
              onClick={() => revocarIngresoRecinto(claveEvento)}
              className="text-[11.5px] font-semibold text-text-3 hover:text-text-1 underline"
            >
              Ver estado antes de entrar
            </button>
          )}
        </div>
      )}

      {/* MODO 1: Mapa 3D Interactivo con Avatar caminante y Paradas (activo tras validar QR en puerta) */}
      {modo === '3d' ? (
        !ingreso.validado ? (
          <div className="cristal-surface p-6 sm:p-8 max-w-2xl mx-auto text-center space-y-4">
            <span
              className="inline-block rounded-full border px-3.5 py-1 text-[12px] font-bold uppercase tracking-wider"
              style={{
                backgroundColor: `${temaMapa.acento}28`,
                borderColor: `${temaMapa.acento}73`,
                color: temaMapa.acento,
              }}
            >
              Se activa al ingresar al recinto
            </span>
            <h3 className="text-[22px] font-bold text-text-1">
              Escanea tu boleta QR en puerta para activar el recorrido 3D
            </h3>
            <p className="text-[14.5px] text-text-2 leading-relaxed">
              Cuando el equipo de puerta valide tu entrada, se desbloquearán automáticamente tu avatar caminante, las Paradas coleccionables de cada stand y las conexiones QR. Mientras tanto puedes consultar todo en el Mapa 2D.
            </p>

            <form onSubmit={verificarCodigoIngreso} className="flex flex-col sm:flex-row gap-2 max-w-md mx-auto pt-1">
              <input
                type="text"
                value={codigoValidar}
                onChange={(e) => setCodigoValidar(e.target.value.toUpperCase())}
                placeholder="Tu código ya validado (ej. MESA-04)"
                className="flex-1 rounded-xl border border-border-2 bg-bg px-3.5 py-2.5 text-[14px] font-mono text-text-1"
              />
              <button
                type="submit"
                disabled={validandoQr}
                style={{ backgroundColor: temaMapa.acento, color: temaMapa.textoBoton }}
                className="rounded-xl px-4 py-2.5 text-[13.5px] font-bold disabled:opacity-50"
              >
                {validandoQr ? 'Verificando…' : 'Verificar ingreso'}
              </button>
            </form>
            {errorValidar && <p className="text-[13px] text-danger">{errorValidar}</p>}

            <div className="flex items-center justify-center gap-3 pt-2 flex-wrap">
              <button
                type="button"
                onClick={() => setModo('2d')}
                className="rounded-xl border border-border-2 bg-surface px-4 py-2 text-[13.5px] font-bold text-text-1 hover:border-[#FFDB65]"
              >
                Ver Mapa 2D informativo
              </button>
              {permiteSimulacionDemo(claveEvento) && (
                <button
                  type="button"
                  onClick={() => {
                    activarIngresoRecinto(claveEvento, { codigo: 'MESA-04', nombre: 'Valeria Mendoza' });
                    setModo('3d');
                  }}
                  className="rounded-xl border border-emerald-500/45 bg-emerald-500/15 text-emerald-300 px-4 py-2 text-[13.5px] font-bold hover:bg-emerald-500/25"
                >
                  Simular visto bueno en puerta (demo)
                </button>
              )}
            </div>
          </div>
        ) : (
        <Suspense fallback={<div className="cristal-surface p-10"><GLoader message="Cargando recinto 3D y avatar…" /></div>}>
          <VisorRecinto3D
            lugares={filtrados.length > 0 ? filtrados : lugares}
            visitadas={visitadas}
            conexiones={conexiones}
            temaMapa={temaMapa}
            esDemo={esDemo}
            tituloEvento={nombreEvento}
            perfilAvatar={perfilAvatar}
            destinoCaminar={destinoCaminar3D}
            onCambiarAvatar={actualizarAvatar}
            onDesbloquearParada={desbloquearParada}
            onConectarPersona={conectarPersona}
            onVerEn2D={(lugar) => {
              setSeleccionadoId(lugar.id);
              setModo('2d');
            }}
            onFallback2D={() => setModo('2d')}
          />
        </Suspense>
        )
      ) : (
        /* MODO 2: Mapa 2D Arquitectónico de Navegación Instantánea */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <div className="lg:col-span-8 cristal-surface overflow-hidden p-3.5 sm:p-4 space-y-3">
            {/* Barra de origen y zoom */}
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 text-[13.5px] text-text-2 flex-wrap">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 ring-4 ring-emerald-400/20" aria-hidden="true" />
                <label htmlFor="mapa-origen" className="font-semibold text-text-1">Desde:</label>
                <select
                  id="mapa-origen"
                  value={origenObj?.id || ''}
                  onChange={(e) => setOrigenId(e.target.value)}
                  className="rounded-xl border border-border-2 bg-bg px-3 py-1.5 text-[13.5px] font-medium text-text-1"
                >
                  {lugares.map((p) => (
                    <option key={p.id} value={p.id}>{p.nombre}</option>
                  ))}
                </select>
              </div>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))} className="cristal-touch rounded-xl border border-border-2 px-3 py-1 text-[15px] font-bold">−</button>
                <span className="text-[13px] font-mono w-12 text-center">{Math.round(zoom * 100)}%</span>
                <button type="button" onClick={() => setZoom((z) => Math.min(2, Number((z + 0.25).toFixed(2))))} className="cristal-touch rounded-xl border border-border-2 px-3 py-1 text-[15px] font-bold">+</button>
              </div>
            </div>

            <PlanoInteractivo2D
              lugares={filtrados}
              seleccionado={seleccionadoObj}
              origen={origenObj}
              rutaSvg1000={rutaSvg1000}
              visitadasSet={visitadasSet}
              zoom={zoom}
              temaMapa={temaMapa}
              esDemo={esDemo}
              imagenPlanoUrl={mapa?.imagen_url || ''}
              onSeleccionar={(lugar) => setSeleccionadoId(lugar.id)}
            />
          </div>

          {/* Ficha instantánea de qué hay en el lugar seleccionado */}
          <aside className="lg:col-span-4 cristal-surface p-5 space-y-4">
            {seleccionadoObj ? (
              <>
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span
                    className="rounded-full px-3 py-1 text-[11.5px] font-bold uppercase tracking-wider text-[#141417]"
                    style={{ backgroundColor: seleccionadoObj.color || '#FFDB65' }}
                  >
                    {ETIQUETA_CATEGORIA[seleccionadoObj.tipo] || 'Lugar'} · {seleccionadoObj.codigo}
                  </span>
                  <span className="text-[12.5px] font-bold text-emerald-400">
                    {seleccionadoObj.estado}
                  </span>
                </div>

                <div>
                  <h3 className="text-[20px] font-bold text-text-1 leading-tight">{seleccionadoObj.nombre}</h3>
                  <p className="text-[13px] text-text-3 mt-0.5">{seleccionadoObj.zona} · {seleccionadoObj.horario}</p>
                </div>

                <div className="rounded-2xl border border-[#FFDB65]/35 bg-[#FFDB65]/10 p-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFDB65]">Qué hay ahora</p>
                  <p className="text-[14px] font-semibold text-text-1 mt-0.5">{seleccionadoObj.destacado}</p>
                </div>

                <p className="text-[14px] text-text-2 leading-relaxed">{seleccionadoObj.descripcion}</p>

                <div className="grid grid-cols-2 gap-2.5 text-[13px]">
                  <div className="rounded-xl border border-border-2 bg-bg/60 p-3">
                    <span className="block text-[11px] text-text-3 uppercase">Concurrencia</span>
                    <strong className="text-[16px] text-text-1 tabular-nums">{seleccionadoObj.concurrencia} personas</strong>
                  </div>
                  <div className="rounded-xl border border-border-2 bg-bg/60 p-3">
                    <span className="block text-[11px] text-text-3 uppercase">Distancia</span>
                    <strong className="text-[16px] text-text-1 tabular-nums">
                      {ruta ? `${ruta.metros} m · ${ruta.segundos} s` : 'Tu ubicación'}
                    </strong>
                  </div>
                </div>

                <div className="flex flex-col gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => caminarEn3DHacia(seleccionadoObj)}
                    className="cristal-press w-full rounded-2xl bg-[#FFDB65] text-[#141417] px-4 py-3 text-[14.5px] font-bold hover:opacity-90"
                  >
                    Caminar aquí con mi Avatar 3D
                  </button>
                  {seleccionadoObj.esParada && !visitadasSet.has(seleccionadoObj.id) && (
                    <button
                      type="button"
                      onClick={() => desbloquearParada(seleccionadoObj)}
                      className="cristal-press w-full rounded-2xl border border-emerald-500/45 bg-emerald-500/15 text-emerald-300 px-4 py-2.5 text-[13.5px] font-bold"
                    >
                      Registrar visita QR (+{seleccionadoObj.puntosParada} pts)
                    </button>
                  )}
                </div>
              </>
            ) : (
              <div className="space-y-3 py-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFDB65]">Navegación instantánea</p>
                <h3 className="text-[18px] font-bold text-text-1">Toca cualquier punto del plano</h3>
                <p className="text-[14px] text-text-2 leading-relaxed">
                  Explora al instante qué stands, locales de comida, torneos, mesas de networking y puertas están abiertos ahora mismo en el recinto.
                </p>
                <div className="pt-2 space-y-2">
                  {filtrados.slice(0, 4).map((l) => (
                    <button
                      key={l.id}
                      type="button"
                      onClick={() => setSeleccionadoId(l.id)}
                      className="w-full text-left rounded-xl border border-border-2 bg-bg/60 px-3.5 py-2.5 hover:border-[#FFDB65] transition-colors flex items-center justify-between gap-2"
                    >
                      <span className="text-[13.5px] font-bold text-text-1 truncate">{l.nombre}</span>
                      <span className="text-[11.5px] font-semibold text-text-3 shrink-0">{l.codigo}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Directorio compacto agrupado (no ocupa toda la pantalla con 14 tarjetas gigantes) */}
      {filtrados.length > 0 && (
        <div className="rounded-2xl border border-border-2 bg-surface/70 p-4 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <p className="text-[12px] font-bold uppercase tracking-wider text-text-3">
              Directorio rápido ({filtrados.length} lugares)
            </p>
            <span className="text-[12px] text-text-3">Toca un lugar para ubicarlo al instante</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {filtrados.map((p) => {
              const visitada = visitadasSet.has(p.id);
              const activo = seleccionadoObj?.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setSeleccionadoId(p.id);
                    if (modo === '3d' && ingreso.validado) {
                      caminarEn3DHacia(p);
                    } else {
                      setModo('2d');
                    }
                  }}
                  className={`text-left rounded-xl border px-3 py-2.5 transition-all flex items-center justify-between gap-2 ${
                    activo
                      ? 'border-[#FFDB65] bg-[#FFDB65]/15'
                      : 'border-border-2 bg-bg/60 hover:border-[#FFDB65]/50'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: visitada ? '#10B981' : p.color }}
                        aria-hidden="true"
                      />
                      <span className="font-bold text-[13px] text-text-1 truncate">
                        {p.nombre.split('·')[0].trim()}
                      </span>
                    </div>
                    <p className="text-[11.5px] text-text-3 truncate mt-0.5">
                      {p.codigo} · {p.zona}
                    </p>
                  </div>
                  <span className="rounded-lg bg-surface-2 px-2 py-0.5 text-[10.5px] font-bold text-text-2 shrink-0">
                    {visitada ? 'Visitada' : ETIQUETA_CATEGORIA[p.tipo] || 'Punto'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
}
