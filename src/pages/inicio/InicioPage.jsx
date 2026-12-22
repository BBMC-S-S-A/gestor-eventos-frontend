/* src/pages/inicio/InicioPage.jsx — Dashboard Bento unificado "todo en uno" del organizador.
 *
 * Un solo tablero cohesivo sin duplicar secciones ni dejar huecos vacíos:
 *   - Selector de proyecto activo + barra de navegación rápida con píldora elástica
 *     directa a las secciones reales del evento activo.
 *   - Grilla densa de 12 columnas (cada tarjeta ocupa 6 o 12 columnas: grid-flow-dense).
 *   - Modo "Personalizar tablero" real: 3 presets en 1 clic (Todo en uno, Operación en vivo,
 *     Enfoque ventas), ancho Mitad o Completo, reordenar y mostrar u ocultar por bloque. */

import { useEffect, useState, lazy, Suspense } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PantallaCarga from '../../components/ui/PantallaCarga.jsx';
import VidaDelEventoCadena from '../../components/cristal/VidaDelEventoCadena.jsx';
import MiCadena3D from '../../components/cristal/MiCadena3D.jsx';
import BotonCrearDesplegable from '../../components/cristal/BotonCrearDesplegable.jsx';
import GLoader from '../../components/ui/GLoader.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import { esEventoDemo } from '../../lib/esEventoDemo.js';
import {
  elegirEventoActivo,
  guardarEventoActivoId,
  EVENTO_ACTIVO_CAMBIO,
} from '../../lib/eventoActivo.js';
import { colorAcentoEvento, textoContraste } from '../../lib/temaModulosEvento.js';
import { useBentoInicio, BENTO_PRESETS } from '../../hooks/useBentoInicio.js';
import VistaColaborador from '../../components/inicio/VistaColaborador.jsx';
import { EspacioDataProvider } from '../../components/widgets/espacio/EspacioData.jsx';
import { InicioDataProvider, useInicioData } from '../../components/inicio/InicioDataContext.jsx';
import NumeroOdometro from '../../components/dashboard/NumeroOdometro.jsx';
import BarraPildoraElastica from '../../components/dashboard/BarraPildoraElastica.jsx';
import { agendaApi } from '../../api/agenda.js';
import {
  TarjetaOcupacionBoletas,
  TarjetaFlujoProduccionBento,
  TarjetaCalendarioSemanal,
  TarjetaNotificacionesPestanas,
  TarjetaMisEventosBento,
} from '../../components/dashboard/GraficasEventoBento.jsx';

const VisorRecinto3D = lazy(() => import('../../features/mapa/VisorRecinto3D.jsx'));

const CAMARAS_DEMO_3D = [
  { id: 'cam-arena',  nombre: 'Palco Arena Central',        pos: [0, 4.4, 5.2],     target: [0, 2.3, -6.2] },
  { id: 'cam-stand',  nombre: 'Stand B12 · Expositores',    pos: [-5.8, 3.6, 3.8],  target: [-10.5, 1.4, -1.6] },
  { id: 'cam-pos',    nombre: 'Plazoleta Gastronómica POS', pos: [3.2, 4.2, 5.5],   target: [10.4, 1.5, -0.5] },
  { id: 'cam-puerta', nombre: 'Puerta Norte (Ingreso)',     pos: [-6.0, 3.4, 14.5], target: [-6.0, 2.0, 4.0] },
];

export default function InicioPage() {
  return (
    <InicioDataProvider>
      <InicioContent />
    </InicioDataProvider>
  );
}

function InicioContent() {
  const navigate = useNavigate();
  const { usuario } = useAuth();
  const { t, lang } = useI18n();
  const VISTA_KEY = `gestek-inicio-vista:${usuario?.id || 'anon'}`;
  const [vistaRol, setVistaRol] = useState(() => {
    try { return localStorage.getItem(VISTA_KEY) || 'organizador'; } catch { return 'organizador'; }
  });
  const cambiarVista = (v) => {
    setVistaRol(v);
    try { localStorage.setItem(VISTA_KEY, v); } catch { /* almacenamiento no disponible */ }
  };

  const bento = useBentoInicio(usuario?.id);
  const [editandoTablero, setEditandoTablero] = useState(false);
  const [tab3D, setTab3D] = useState('vida'); // 'vida' | 'cadena' | 'recinto'
  const [eventoActivoId, setEventoActivoId] = useState('');
  const [sesionesEvento, setSesionesEvento] = useState([]);
  const { eventos, notifs, solicitudes, loading } = useInicioData();

  useEffect(() => {
    const onCambioActivo = (e) => setEventoActivoId(e?.detail || '');
    window.addEventListener(EVENTO_ACTIVO_CAMBIO, onCambioActivo);
    return () => window.removeEventListener(EVENTO_ACTIVO_CAMBIO, onCambioActivo);
  }, []);

  const [yaCargo, setYaCargo] = useState(false);
  useEffect(() => { if (!loading) setYaCargo(true); }, [loading]);
  const primeraCarga = loading && !yaCargo;

  const nombre = usuario?.nombre?.split(' ')[0] || t('Usuario');
  const pendientes = solicitudes.filter((s) => s.estado === 'pendiente' || s.estado === 'abierta').length;
  const sinLeer = notifs.filter((n) => !n.leida).length;

  const eventoPrincipal = elegirEventoActivo(eventos, eventoActivoId);
  useEffect(() => {
    const id = eventoPrincipal?.id;
    if (!id) {
      setSesionesEvento([]);
      return undefined;
    }
    let activo = true;
    agendaApi.sessions(id)
      .then((d) => {
        if (!activo) return;
        const lista = d?.sesiones || d?.sessions || [];
        setSesionesEvento(Array.isArray(lista) ? lista : []);
      })
      /* Sin agenda disponible, se usa lo que traiga el objeto del evento o lista vacía. */
      .catch(() => {
        if (activo) {
          setSesionesEvento(
            Array.isArray(eventoPrincipal?.agenda_sessions) ? eventoPrincipal.agenda_sessions : [],
          );
        }
      });
    return () => { activo = false; };
  }, [eventoPrincipal?.id, eventoPrincipal?.agenda_sessions]);
  const acentoEvento = colorAcentoEvento(eventoPrincipal);
  const textoAcentoEvento = textoContraste(acentoEvento);
  const tiposPrincipal = Array.isArray(eventoPrincipal?.ticket_types) ? eventoPrincipal.ticket_types : [];
  const vendidosEvento = Number(
    eventoPrincipal?.aforo_vendido
    ?? tiposPrincipal.reduce((acc, tt) => acc + Number(tt.vendidos || 0), 0),
  );
  const recaudoEvento = tiposPrincipal.reduce(
    (acc, tt) => acc + Number(tt.vendidos || 0) * Number(tt.precio || 0),
    0,
  );
  const esPrincipalDemo = !eventoPrincipal || esEventoDemo(eventoPrincipal?.slug);
  const coverEvento = eventoPrincipal?.cover_url || '/destacados/festech/01-ibague-latidos-de-futuro.webp';
  const modelo3d = eventoPrincipal?.page_json?.mapa?.modelo_3d_url || (esPrincipalDemo ? '/modelos/recinto-sofa-2026.glb' : '');
  const camaras3d = Array.isArray(eventoPrincipal?.page_json?.mapa?.camaras_sillas) && eventoPrincipal.page_json.mapa.camaras_sillas.length > 0
    ? eventoPrincipal.page_json.mapa.camaras_sillas
    : CAMARAS_DEMO_3D;

  const seleccionarProyecto = (id) => {
    setEventoActivoId(id);
    guardarEventoActivoId(id);
  };

  const navegarSeccionEvento = (secId) => {
    if (!eventoPrincipal?.id) return;
    if (secId === 'resumen') return;
    const rutas = {
      pagina:      `/eventos/${eventoPrincipal.id}?s=pagina&t=landing`,
      boletas:     `/eventos/${eventoPrincipal.id}?s=comercial&t=boletas`,
      actividades: `/eventos/${eventoPrincipal.id}?s=actividades&t=calendario`,
      zonas:       `/eventos/${eventoPrincipal.id}?s=zonas&t=zonas`,
      ingreso:     `/eventos/${eventoPrincipal.id}?s=asistentes&t=checkin`,
      equipo:      `/eventos/${eventoPrincipal.id}?s=equipo&t=tareas`,
    };
    if (rutas[secId]) navigate(rutas[secId]);
  };

  const renderBloque = (bloque, idx, total) => {
    let contenido = null;

    if (bloque.id === 'hero') {
      contenido = (
        <div className="grid grid-cols-1 lg:grid-cols-[1.45fr_1fr] gap-5">
          <article
            className="relative min-h-[268px] rounded-[24px] overflow-hidden flex flex-col items-start justify-between p-6 sm:p-7 text-white isolation-auto shadow-sm border border-white/10"
            style={{
              backgroundImage: `linear-gradient(90deg, rgba(18,14,32,0.78), rgba(19,13,23,0.20) 92%), linear-gradient(0deg, rgba(21,20,33,0.78), transparent 62%), url("${coverEvento}")`,
              backgroundSize: 'cover',
              backgroundPosition: '68% center',
            }}
          >
            <div className="flex items-center gap-2 flex-wrap">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur-xl border border-white/30 px-3.5 py-1.5 text-[12.5px] font-semibold">
                <i className="w-2 h-2 rounded-full" style={{ backgroundColor: acentoEvento }} />
                {!eventoPrincipal ? 'Sin eventos todavía' : eventoPrincipal.estado === 'borrador' ? 'Borrador' : 'Publicado'}
              </span>
              {eventoPrincipal?.location_nombre && (
                <span className="inline-flex items-center rounded-full bg-black/35 backdrop-blur-md border border-white/15 px-3 py-1 text-[12px] text-white/90 truncate max-w-[260px]">
                  {eventoPrincipal.location_nombre}
                </span>
              )}
            </div>

            <div className="space-y-2 max-w-xl">
              <h2 className="gk-display text-[32px] sm:text-[42px] leading-none text-white">
                {eventoPrincipal?.titulo?.split('—')[0]?.trim() || 'Aún no has creado un evento'}
              </h2>
              <p className="text-[15px] text-white/85 font-medium">
                {eventoPrincipal
                  ? 'Gestiona boletería, mapa 2D y 3D, agenda y puertas desde un solo tablero.'
                  : 'Crea tu primer evento para activar landing, boletas y mapa.'}
              </p>
              <div className="flex items-center gap-2.5 flex-wrap pt-2">
                <Link
                  to={eventoPrincipal ? `/eventos/${eventoPrincipal.id}` : '/eventos/nuevo'}
                  className="gk-btn gk-btn-primary !min-h-[40px]"
                  style={{ backgroundColor: acentoEvento, color: textoAcentoEvento, borderColor: 'transparent' }}
                >
                  {eventoPrincipal ? 'Gestionar evento' : 'Crear primer evento'}
                </Link>
                {eventoPrincipal?.slug && (
                  <Link
                    to={`/explorar/${eventoPrincipal.slug}`}
                    className="gk-btn !min-h-[40px] !text-white !border-white/35"
                    style={{
                      background: 'linear-gradient(125deg, rgba(255,255,255,0.24), rgba(255,255,255,0.08))',
                      backdropFilter: 'blur(20px)',
                    }}
                  >
                    Ver página pública
                  </Link>
                )}
              </div>
            </div>
          </article>

          <div className="gk-sheet overflow-hidden grid grid-cols-2">
            {[
              {
                val: loading ? null : vendidosEvento,
                label: 'Boletas del proyecto',
                to: eventoPrincipal ? `/eventos/${eventoPrincipal.id}?s=comercial&t=boletas` : '/eventos',
              },
              {
                val: loading ? null : recaudoEvento,
                prefijo: '$',
                label: 'Recaudo estimado',
                to: eventoPrincipal ? `/eventos/${eventoPrincipal.id}?s=comercial&t=dinero` : '/eventos',
              },
              {
                val: loading ? null : pendientes,
                label: t('Tareas pendientes'),
                to: eventoPrincipal ? `/eventos/${eventoPrincipal.id}?s=equipo&t=tareas` : '/mi-espacio',
              },
              {
                val: loading ? null : sinLeer,
                label: t('Avisos de equipo'),
                to: '/notificaciones',
              },
            ].map((m, i) => (
              <button
                key={m.label}
                type="button"
                onClick={() => navigate(m.to)}
                className={`p-5 sm:p-6 text-left flex flex-col justify-center gap-2 hover:bg-surface-2/50 transition-colors ${
                  i % 2 === 0 ? 'border-r border-border' : ''
                } ${i < 2 ? 'border-b border-border' : ''}`}
              >
                {m.val === null ? (
                  <span className="gk-display text-[36px] leading-none text-text-3">…</span>
                ) : (
                  <NumeroOdometro
                    valor={m.val}
                    prefijo={m.prefijo || ''}
                    locale={lang === 'en' ? 'en-US' : 'es-CO'}
                    className="gk-display text-[30px] sm:text-[38px] leading-none text-text-1"
                  />
                )}
                <small className="text-[13.5px] text-text-2 font-medium">{m.label}</small>
              </button>
            ))}
          </div>
        </div>
      );
    } else if (bloque.id === 'flujo') {
      contenido = (
        <TarjetaFlujoProduccionBento
          evento={eventoPrincipal}
          acento={acentoEvento}
          onVerAnalytics={() => navigate(eventoPrincipal ? `/eventos/${eventoPrincipal.id}?s=resumen&t=analytics` : '/eventos')}
          onVerPuerta={() => navigate(eventoPrincipal ? `/eventos/${eventoPrincipal.id}?s=asistentes&t=checkin` : '/eventos')}
        />
      );
    } else if (bloque.id === 'ocupacion') {
      contenido = (
        <TarjetaOcupacionBoletas
          evento={eventoPrincipal}
          vendidas={vendidosEvento}
          acento={acentoEvento}
          onIrABoletas={() => navigate(eventoPrincipal ? `/eventos/${eventoPrincipal.id}?s=comercial&t=boletas` : '/eventos')}
        />
      );
    } else if (bloque.id === 'actividad') {
      contenido = (
        <TarjetaNotificacionesPestanas
          notifs={notifs}
          solicitudes={solicitudes}
          acento={acentoEvento}
          onAbrirLink={(to) => navigate(to)}
        />
      );
    } else if (bloque.id === 'calendario') {
      contenido = (
        <TarjetaCalendarioSemanal
          sesiones={sesionesEvento}
          fechaEvento={eventoPrincipal?.fecha_inicio}
          acento={acentoEvento}
          onVerAgenda={() => navigate(eventoPrincipal ? `/eventos/${eventoPrincipal.id}?s=actividades&t=calendario` : '/app/explorar')}
        />
      );
    } else if (bloque.id === 'eventos') {
      contenido = (
        <TarjetaMisEventosBento
          eventos={eventos}
          eventoActivoId={eventoPrincipal?.id}
          acento={acentoEvento}
          onSeleccionar={seleccionarProyecto}
          onAbrirPanel={(id) => navigate(`/eventos/${id}`)}
          onCrear={() => navigate('/eventos/nuevo')}
        />
      );
    } else if (bloque.id === 'motores3d') {
      contenido = (
        <section className="space-y-4">
          <div className="flex items-end justify-between gap-4 flex-wrap">
            <div>
              <p className="gk-kicker">Motores 3D de Gestek</p>
              <h2 className="gk-display text-[24px] sm:text-[28px] text-text-1 mt-0.5">
                {tab3D === 'vida'
                  ? 'Ciclo de vida del evento en 6 eslabones 3D'
                  : tab3D === 'cadena'
                    ? 'Mi cadena metálica 3D y código QR'
                    : 'Recinto interactivo en 3D (.glb)'}
              </h2>
            </div>

            <BarraPildoraElastica
              ariaLabel="Motores 3D del evento"
              acento={acentoEvento}
              textoAcento={textoAcentoEvento}
              activoId={tab3D}
              onChange={setTab3D}
              items={[
                { id: 'vida', label: 'Vida del evento (6 eslabones)' },
                { id: 'cadena', label: 'Mi cadena 3D y QR' },
                { id: 'recinto', label: 'Recinto 3D (.glb)' },
              ]}
            />
          </div>

          {tab3D === 'vida' && (
            <VidaDelEventoCadena
              evento={eventoPrincipal}
              interactivoDemo
              onVerBoletas={() => navigate('/mis-boletas')}
              onConfigurar={(eslabon) => {
                if (eventoPrincipal?.id) {
                  navigate(`/eventos/${eventoPrincipal.id}?s=${eslabon.s}&t=${eslabon.t}`);
                } else {
                  navigate('/eventos/nuevo');
                }
              }}
            />
          )}

          {tab3D === 'cadena' && (
            <MiCadena3D
              mostrarComparador
              altura={390}
              onProbarPuerta={() => navigate(eventoPrincipal?.slug ? `/e/${eventoPrincipal.slug}/puerta` : '/eventos')}
            />
          )}

          {tab3D === 'recinto' && (
            <div className="gk-sheet p-5">
              {!modelo3d ? (
                <div className="py-10 text-center space-y-3">
                  <p className="text-[16px] font-semibold text-text-1">
                    Este evento aún no tiene modelo 3D (.glb) cargado.
                  </p>
                  <p className="text-[14px] text-text-2">
                    Sube un archivo .glb desde el editor del mapa para recorrer el recinto en 3D.
                  </p>
                  {eventoPrincipal && (
                    <Link
                      to={`/eventos/${eventoPrincipal.id}?s=zonas&t=zonas`}
                      className="gk-btn gk-btn-primary !min-h-[40px] inline-flex"
                    >
                      Abrir editor del recinto
                    </Link>
                  )}
                </div>
              ) : (
                <Suspense fallback={<div className="py-12"><GLoader message="Cargando recinto 3D…" /></div>}>
                  <VisorRecinto3D modeloUrl={modelo3d} camaras={camaras3d} />
                </Suspense>
              )}
            </div>
          )}
        </section>
      );
    }

    if (!contenido) return null;

    return (
      <div
        key={bloque.id}
        className={`min-w-0 space-y-2 ${bloque.span === 12 ? 'lg:col-span-12' : 'lg:col-span-6'}`}
      >
        {editandoTablero && (
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-border-2 bg-surface-2/85 px-3 py-1.5 text-[12px]">
            <span className="font-bold text-text-1 truncate">{bloque.label}</span>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => bento.cambiarAncho(bloque.id, bloque.span === 12 ? 6 : 12)}
                className="rounded-lg border border-border bg-surface px-2 py-0.5 font-semibold text-text-1 hover:bg-surface-3"
              >
                {bloque.span === 12 ? 'Mitad' : 'Completo'}
              </button>
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => bento.moverBloque(bloque.id, -1)}
                className="rounded-lg border border-border bg-surface px-2 py-0.5 font-semibold text-text-2 hover:text-text-1 disabled:opacity-35"
              >
                Subir
              </button>
              <button
                type="button"
                disabled={idx === total - 1}
                onClick={() => bento.moverBloque(bloque.id, 1)}
                className="rounded-lg border border-border bg-surface px-2 py-0.5 font-semibold text-text-2 hover:text-text-1 disabled:opacity-35"
              >
                Bajar
              </button>
              <button
                type="button"
                onClick={() => bento.toggleBloque(bloque.id)}
                className="rounded-lg border border-border bg-surface px-2 py-0.5 font-semibold text-text-3 hover:text-danger"
              >
                Ocultar
              </button>
            </div>
          </div>
        )}
        {contenido}
      </div>
    );
  };

  return (
    <div className="space-y-6 py-2">
      {/* Cabecera unificada con proyecto activo, personalizar y acciones */}
      <header className="space-y-4">
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <p className="gk-kicker flex items-center gap-2">
              <span className="inline-block w-2 h-2 rounded-full" style={{ backgroundColor: acentoEvento }} aria-hidden="true" />
              <span>{eventoPrincipal ? `Trabajando en ${eventoPrincipal.titulo.split('—')[0].trim()}` : 'Panel organizador'}</span>
            </p>
            <h1 className="gk-h1 text-text-1 mt-1">
              Hola, {nombre}
            </h1>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="inline-flex rounded-full bg-surface border border-border p-1">
              {[['organizador', t('Organizador')], ['colaborador', t('Colaborador')]].map(([v, label]) => (
                <button
                  key={v}
                  type="button"
                  onClick={() => cambiarVista(v)}
                  className={`px-3.5 py-1.5 rounded-full text-[13.5px] font-semibold transition-all ${
                    vistaRol === v
                      ? 'bg-[#151518] text-white dark:bg-[#FFDB65] dark:text-[#141417]'
                      : 'text-text-2 hover:text-text-1'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {vistaRol === 'organizador' && (
              <button
                type="button"
                onClick={() => setEditandoTablero((v) => !v)}
                className={`gk-btn !min-h-[40px] !py-1.5 !px-4 !text-[13.5px] ${
                  editandoTablero ? '!border-[#D6A526] !bg-[#FFDB65]/20 !text-text-1' : ''
                }`}
              >
                {editandoTablero ? 'Listo' : 'Personalizar tablero'}
              </button>
            )}

            <Link to="/mi-cadena" className="gk-btn !min-h-[40px] !text-[13.5px]">
              Mi cadena
            </Link>

            <BotonCrearDesplegable to="/eventos/nuevo" label={t('Crear evento')} />
          </div>
        </div>

        {/* Barra principal con píldora elástica: acceso directo a las secciones del evento activo */}
        {vistaRol === 'organizador' && eventoPrincipal && (
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <BarraPildoraElastica
              ariaLabel="Secciones del proyecto activo"
              acento={acentoEvento}
              textoAcento={textoAcentoEvento}
              activoId="resumen"
              onChange={navegarSeccionEvento}
              items={[
                { id: 'resumen',     label: 'Resumen en vivo' },
                { id: 'pagina',      label: 'Tu página' },
                { id: 'boletas',     label: 'Boletas' },
                { id: 'actividades', label: 'Actividades' },
                { id: 'zonas',       label: 'Recinto y mapa' },
                { id: 'ingreso',     label: 'Ingreso QR' },
                { id: 'equipo',      label: 'Equipo y tareas' },
              ]}
            />
          </div>
        )}
      </header>

      {vistaRol === 'colaborador' ? (
        <EspacioDataProvider>
          <VistaColaborador />
        </EspacioDataProvider>
      ) : primeraCarga ? (
        <PantallaCarga />
      ) : (
        <>
          {/* Panel inline de personalización real (presets + ancho + orden + visibilidad) */}
          {editandoTablero && (
            <section className="gk-sheet p-5 space-y-4 border border-[#D6A526]/45 animate-[fadeUp_0.2s_ease_both]">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h2 className="gk-display text-[20px] text-text-1">Personalizar tablero todo en uno</h2>
                  <p className="text-[13px] text-text-2">
                    Elige una plantilla rápida o ajusta qué bloques se muestran, su ancho (Mitad o Completo) y su orden. Nunca quedan huecos vacíos.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={bento.restablecer}
                  className="rounded-full border border-border bg-surface-2 px-3.5 py-1.5 text-[12.5px] font-semibold text-text-2 hover:text-text-1"
                >
                  Restablecer
                </button>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {BENTO_PRESETS.map((p) => {
                  const activo = bento.presetActivo === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => bento.aplicarPreset(p.id)}
                      style={activo ? { backgroundColor: acentoEvento, color: textoAcentoEvento, borderColor: 'transparent' } : undefined}
                      className={`rounded-full border px-4 py-1.5 text-[13px] font-semibold transition-all ${
                        activo ? '' : 'border-border bg-surface-2 text-text-2 hover:text-text-1'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {bento.bloques.map((b) => (
                  <div
                    key={b.id}
                    className={`rounded-2xl border p-3 flex items-center justify-between gap-2 ${
                      b.visible ? 'border-border-2 bg-surface-2/50' : 'border-border bg-bg/40 opacity-70'
                    }`}
                  >
                    <label className="flex items-center gap-2.5 min-w-0 cursor-pointer flex-1">
                      <input
                        type="checkbox"
                        checked={b.visible}
                        onChange={() => bento.toggleBloque(b.id)}
                        className="h-4 w-4 accent-[#FFDB65]"
                      />
                      <span className="text-[13.5px] font-semibold text-text-1 truncate">{b.label}</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => bento.cambiarAncho(b.id, b.span === 12 ? 6 : 12)}
                      className="shrink-0 rounded-lg border border-border bg-surface px-2 py-1 text-[11.5px] font-semibold text-text-2 hover:text-text-1"
                    >
                      {b.span === 12 ? '100%' : '50%'}
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Onboarding claro si aún no hay ningún evento */}
          {!eventoPrincipal && (
            <section className="grid grid-cols-1 md:grid-cols-2 gap-4" aria-label="Primeros pasos como organizador">
              <div className="gk-sheet p-6 flex flex-col justify-between gap-4 border border-border">
                <div className="space-y-2">
                  <span className="inline-flex items-center gap-2 rounded-full bg-surface-2 border border-border px-3 py-1 text-[12px] font-bold uppercase tracking-wider text-text-2">
                    Paso 1 · Tu cuenta de organizador
                  </span>
                  <h2 className="gk-display text-[24px] text-text-1 leading-tight">
                    Tu cuenta y marca global
                  </h2>
                  <p className="text-[14.5px] text-text-2 leading-relaxed">
                    Desde aquí defines tu perfil, identidad general y accesos. Crear tu cuenta aún no crea un evento público.
                  </p>
                </div>
                <div>
                  <Link to="/ajustes" className="gk-btn !min-h-[42px]">
                    Configurar mi cuenta
                  </Link>
                </div>
              </div>

              <div className="gk-sheet p-6 flex flex-col justify-between gap-4 border border-[#D6A526]/40 bg-[#FFF8E1]/50 dark:bg-[#FFDB65]/10">
                <div className="space-y-2">
                  <span className="inline-flex items-center gap-2 rounded-full bg-[#FFDB65]/30 border border-[#D6A526]/40 px-3 py-1 text-[12px] font-bold uppercase tracking-wider text-[#6E4D07] dark:text-[#FFE99E]">
                    Paso 2 · Tu primer evento
                  </span>
                  <h2 className="gk-display text-[24px] text-text-1 leading-tight">
                    Crea y personaliza tu evento
                  </h2>
                  <p className="text-[14.5px] text-text-2 leading-relaxed">
                    Cada evento tiene su propia landing marca blanca, boletas con QR, mapa del recinto, agenda y puertas independientes.
                  </p>
                </div>
                <div>
                  <Link to="/eventos/nuevo" className="gk-btn gk-btn-gold !min-h-[42px]">
                    Crear primer evento
                  </Link>
                </div>
              </div>
            </section>
          )}

          {/* Grilla Bento Única "Todo en uno" (12 columnas densas, cero huecos vacíos) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 grid-flow-dense gap-5 items-start">
            {bento.visibles.map((bloque, idx) => renderBloque(bloque, idx, bento.visibles.length))}
          </div>
        </>
      )}
    </div>
  );
}
