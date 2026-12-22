/* src/pages/inicio/InicioPage.jsx — Dashboard personal Cristal A (CU01 / CU02 / CU04 / Navegacion.gif).
 *
 * Estructura fiel a la propuesta:
 *   1. Cabecera abierta con `Hola, {nombre}` (tipografía Apple Display) + píldora "Mi cadena"
 *      + botón circular desplegable "+" → "+ Crear evento" (CU02)
 *   2. Bento superior: Tarjeta fotográfica del evento activo ("En curso" + Gestionar / Ver feria)
 *      + hoja blanca 2×2 con los 4 indicadores grandes
 *   3. Escenario interactivo 3D en 3 pestañas:
 *        · Vida del evento (6 eslabones metálicos 3D con forja y sonido real)
 *        · Mi cadena 3D → QR (13 eslabones WebGL2 Oro/Plata/Cobre)
 *        · Recinto 3D (.glb) con cámaras desde silla
 *   4. Dos hojas inferiores: Próximas actividades y Accesos rápidos + widgets personalizables */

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
import { useDesignStyle } from '../../context/DesignStyleContext.jsx';
import NumeroOdometro from '../../components/dashboard/NumeroOdometro.jsx';
import BarraPildoraElastica from '../../components/dashboard/BarraPildoraElastica.jsx';
import {
  TarjetaOcupacionBoletas,
  TarjetaCalendarioSemanal,
  TarjetaNotificacionesPestanas,
} from '../../components/dashboard/GraficasEventoBento.jsx';
import VistaColaborador from '../../components/inicio/VistaColaborador.jsx';
import { EspacioDataProvider } from '../../components/widgets/espacio/EspacioData.jsx';
import { useWidgets, WIDGETS_META } from '../../hooks/useWidgets.js';
import { InicioDataProvider, useInicioData } from '../../components/inicio/InicioDataContext.jsx';
import WidgetGrid from '../../components/widgets/WidgetGrid.jsx';
import WidgetShell from '../../components/widgets/WidgetShell.jsx';
import PersonalizarPanel from '../../components/widgets/PersonalizarPanel.jsx';

import EventosActivosWidget from '../../components/widgets/items/EventosActivosWidget.jsx';
import MiTrabajoWidget from '../../components/widgets/items/MiTrabajoWidget.jsx';
import CalendarioWidget from '../../components/widgets/items/CalendarioWidget.jsx';
import ActividadWidget from '../../components/widgets/items/ActividadWidget.jsx';
import GestbotWidget from '../../components/widgets/items/GestbotWidget.jsx';
import VentasWidget from '../../components/widgets/items/VentasWidget.jsx';
import MensajesWidget from '../../components/widgets/items/MensajesWidget.jsx';
import RecordatoriosWidget from '../../components/widgets/items/RecordatoriosWidget.jsx';
import NotificacionesWidget from '../../components/widgets/items/NotificacionesWidget.jsx';

const VisorRecinto3D = lazy(() => import('../../features/mapa/VisorRecinto3D.jsx'));

const CAMARAS_DEMO_3D = [
  { id: 'cam-arena',  nombre: 'Palco Arena Central',        pos: [0, 4.4, 5.2],     target: [0, 2.3, -6.2] },
  { id: 'cam-stand',  nombre: 'Stand B12 · Expositores',    pos: [-5.8, 3.6, 3.8],  target: [-10.5, 1.4, -1.6] },
  { id: 'cam-pos',    nombre: 'Plazoleta Gastronómica POS', pos: [3.2, 4.2, 5.5],   target: [10.4, 1.5, -0.5] },
  { id: 'cam-puerta', nombre: 'Puerta Norte (Ingreso)',     pos: [-6.0, 3.4, 14.5], target: [-6.0, 2.0, 4.0] },
];

const ACTIVIDADES_DEMO = [
  { id: 'robots', hora: '11:30', titulo: 'Robots que dibujan', lugar: 'Órbita Lab · Stand B12', img: '/destacados/festech/03-ibague-robot-publico.webp' },
  { id: 'tinta',  hora: '13:00', titulo: 'De la viñeta al escenario', lugar: 'Galería gráfica · A04', img: '/destacados/festech/06-espinal-feria-stands.webp' },
  { id: 'final',  hora: '15:00', titulo: 'Final de la Copa Pixel', lugar: 'Arena Pixel · Escenario C07', img: '/destacados/festech/04-ibague-torneo-gamer.webp' },
];

const COMPONENTES = {
  'eventos'       : EventosActivosWidget,
  'mi-trabajo'    : MiTrabajoWidget,
  'calendario'    : CalendarioWidget,
  'actividad'     : ActividadWidget,
  'gestbot'       : GestbotWidget,
  'ventas'        : VentasWidget,
  'mensajes'      : MensajesWidget,
  'recordatorios' : RecordatoriosWidget,
  'notificaciones': NotificacionesWidget,
};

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
  const { openStyleModal } = useDesignStyle();
  const VISTA_KEY = `gestek-inicio-vista:${usuario?.id || 'anon'}`;
  const [vistaRol, setVistaRol] = useState(() => {
    try { return localStorage.getItem(VISTA_KEY) || 'organizador'; } catch { return 'organizador'; }
  });
  const cambiarVista = (v) => {
    setVistaRol(v);
    try { localStorage.setItem(VISTA_KEY, v); } catch { /* noop */ }
  };

  const { layout, visibles, toggle, setSize, mover, reset } = useWidgets('inicio', WIDGETS_META);
  const [panelOpen, setPanelOpen] = useState(false);
  const [tab3D, setTab3D] = useState('vida'); // 'vida' | 'cadena' | 'recinto'
  const [eventoActivoId, setEventoActivoId] = useState('');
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

  return (
    <div className="space-y-7 py-2">
      {/* Cabecera unificada con proyecto activo siempre visible */}
      <header className="space-y-4">
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <p className="gk-kicker flex items-center gap-2">
              <span className="inline-block w-2 h-2 rounded-full" style={{ backgroundColor: acentoEvento }} aria-hidden="true" />
              <span>{eventoPrincipal ? `Trabajando en ${eventoPrincipal.titulo.split('—')[0].trim()}` : 'Mi espacio · Panel en vivo'}</span>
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
                  className={`px-3.5 py-1.5 rounded-full text-[14px] font-semibold transition-all ${
                    vistaRol === v
                      ? 'bg-[#151518] text-white dark:bg-[#FFDB65] dark:text-[#141417]'
                      : 'text-text-2 hover:text-text-1'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <Link to="/mi-cadena" className="gk-btn">
              <svg className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 8a2 2 0 012-2h14a2 2 0 012 2v2.5a2 2 0 000 3V16a2 2 0 01-2 2H5a2 2 0 01-2-2v-2.5a2 2 0 000-3V8zM15 6v2m0 3v2m0 3v2" />
              </svg>
              Mi cadena
            </Link>

            <BotonCrearDesplegable to="/eventos/nuevo" label={t('Crear evento')} />
          </div>
        </div>

        {/* Selector rápido de proyecto (1 clic para cambiar entre eventos sin salir del dashboard) */}
        {vistaRol === 'organizador' && eventos.length > 1 && (
          <BarraPildoraElastica
            size="sm"
            ariaLabel="Cambiar evento en dashboard"
            acento={acentoEvento}
            textoAcento={textoAcentoEvento}
            activoId={eventoPrincipal?.id}
            onChange={(id) => {
              setEventoActivoId(id);
              guardarEventoActivoId(id);
            }}
            items={eventos.slice(0, 6).map((ev) => ({
              id: ev.id,
              label: ev.titulo?.split('—')[0]?.trim() || 'Evento',
            }))}
          />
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
          {/* Onboarding claro para organizadores nuevos: Cuenta y marca vs Primer evento */}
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
                    Tu cuenta en Gestek es tu espacio como organizador. Desde aquí defines tu perfil, identidad general y accesos. Crear tu cuenta aún no crea un evento público.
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
                    Cada evento tiene su propia landing marca blanca, boletas con QR, mapa del recinto, agenda y puertas de ingreso independientes.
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

          {/* Franja oscura rápida a Gastronomía (solo cuando el evento activo usa gastronomía) */}
          {eventoPrincipal && (
            Array.isArray(eventoPrincipal.page_json?.modulos)
              ? eventoPrincipal.page_json.modulos.includes('gastronomia')
              : ['feria', 'festival', 'gastronomia'].includes(String(eventoPrincipal.modalidad || '').toLowerCase())
          ) && (
            <div className="rounded-[20px] bg-[#202126] text-white px-5 py-3.5 flex items-center justify-between gap-3 flex-wrap shadow-sm">
              <span className="text-[15px] font-medium flex items-center gap-2.5">
                <span className="text-[#FFDB65]">●</span>
                {eventoPrincipal.titulo.split('—')[0].trim()} · Plazoleta gastronómica y operación POS activa
              </span>
              <div className="flex items-center gap-2 flex-wrap">
                <Link
                  to={`/explorar/${eventoPrincipal.slug}/gastronomia`}
                  className="rounded-full bg-white text-[#141417] px-4 py-2 text-[14px] font-semibold hover:brightness-95 transition"
                >
                  Ver locales
                </Link>
                <Link
                  to={`/eventos/${eventoPrincipal.id}`}
                  className="rounded-full bg-white/12 text-white border border-white/25 px-4 py-2 text-[14px] font-semibold hover:bg-white/20 transition"
                >
                  Abrir panel
                </Link>
              </div>
            </div>
          )}

          {/* BENTO ROW 1: Tarjeta fotográfica del evento + Hoja 2×2 de métricas */}
          <div className="grid grid-cols-1 lg:grid-cols-[1.42fr_1fr] gap-5">
            <article
              className="relative min-h-[280px] rounded-[24px] overflow-hidden flex flex-col items-start justify-between p-6 sm:p-7 text-white isolation-auto shadow-sm"
              style={{
                backgroundImage: `linear-gradient(90deg, rgba(18,14,32,0.74), rgba(19,13,23,0.18) 92%), linear-gradient(0deg, rgba(21,20,33,0.75), transparent 62%), url("${coverEvento}")`,
                backgroundSize: 'cover',
                backgroundPosition: '68% center',
              }}
            >
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur-xl border border-white/30 px-3.5 py-1.5 text-[13px] font-semibold">
                <i className="w-2 h-2 rounded-full bg-[#9CF5B9]" />
                {!eventoPrincipal ? 'Sin eventos todavía' : eventoPrincipal.estado === 'borrador' ? 'Borrador' : 'En curso'}
              </span>

              <div className="space-y-2 max-w-xl">
                <h2 className="gk-display text-[34px] sm:text-[44px] leading-none text-white">
                  {eventoPrincipal?.titulo?.split('—')[0]?.trim() || 'Aún no has creado un evento'}
                </h2>
                <p className="text-[16px] text-white/90 font-medium">
                  {eventoPrincipal?.location_nombre || 'Tu cuenta está lista. Crea tu primer evento para activar landing, boletas y mapa.'}
                </p>
                <div className="flex items-center gap-2.5 flex-wrap pt-2">
                  <Link
                    to={eventoPrincipal ? `/eventos/${eventoPrincipal.id}` : '/eventos/nuevo'}
                    className="gk-btn gk-btn-primary !min-h-[42px]"
                  >
                    {eventoPrincipal ? 'Gestionar evento' : 'Crear primer evento'}
                  </Link>
                  {eventoPrincipal?.slug && (
                    <Link
                      to={`/explorar/${eventoPrincipal.slug}`}
                      className="gk-btn !min-h-[42px] !text-white !border-white/40"
                      style={{
                        background: 'linear-gradient(125deg, rgba(255,255,255,0.28), rgba(255,255,255,0.10))',
                        backdropFilter: 'blur(20px)',
                      }}
                    >
                      Ver página pública
                    </Link>
                  )}
                </div>
              </div>
            </article>

            {/* Hoja 2×2 de indicadores Bento con contadores rodantes tipo odómetro */}
            <div className="gk-sheet overflow-hidden grid grid-cols-2">
              {[
                {
                  val: loading ? null : vendidosEvento,
                  label: eventoPrincipal ? 'Boletas del proyecto' : t('Boletas vendidas'),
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
              ].map((m, idx) => (
                <button
                  key={m.label}
                  type="button"
                  onClick={() => navigate(m.to)}
                  className={`p-5 sm:p-6 text-left flex flex-col justify-center gap-2 hover:bg-surface-2/50 transition-colors ${
                    idx % 2 === 0 ? 'border-r border-border' : ''
                  } ${idx < 2 ? 'border-b border-border' : ''}`}
                >
                  {m.val === null ? (
                    <span className="gk-display text-[36px] sm:text-[42px] leading-none text-text-3">…</span>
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

          {/* BENTO ROW 2: Motor 3D real — Vida del evento (6 eslabones) · Mi cadena 3D → QR · Recinto 3D */}
          <section className="space-y-4">
            <div className="flex items-end justify-between gap-4 flex-wrap">
              <div>
                <p className="gk-kicker">Motores 3D de Gestek · Cristal A</p>
                <h2 className="gk-display text-[26px] sm:text-[32px] text-text-1 mt-0.5">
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
                        to={`/eventos/${eventoPrincipal.id}?s=zonas&t=mapa`}
                        className="gk-btn gk-btn-primary !min-h-[40px] inline-flex"
                      >
                        Subir modelo 3D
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

          {/* BENTO ROW 3: Ocupación y agenda semanal + Centro de actividad con pestañas */}
          <div className="grid grid-cols-1 lg:grid-cols-[1.42fr_1fr] gap-5 items-start">
            <div className="space-y-5 min-w-0">
              {eventoPrincipal && (
                <TarjetaOcupacionBoletas
                  evento={eventoPrincipal}
                  vendidas={vendidosEvento}
                  acento={acentoEvento}
                  onIrABoletas={() => navigate(`/eventos/${eventoPrincipal.id}?s=comercial&t=boletas`)}
                />
              )}

              <TarjetaCalendarioSemanal
                sesiones={Array.isArray(eventoPrincipal?.agenda_sessions) ? eventoPrincipal.agenda_sessions : []}
                acento={acentoEvento}
                onVerAgenda={() => navigate(eventoPrincipal ? `/eventos/${eventoPrincipal.id}?s=actividades&t=calendario` : '/app/explorar')}
              />
            </div>

            <div className="space-y-5 min-w-0">
              <TarjetaNotificacionesPestanas
                notifs={notifs}
                solicitudes={solicitudes}
                acento={acentoEvento}
                onAbrirLink={(to) => navigate(to)}
              />

              <section className="gk-sheet p-6">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <h2 className="gk-display text-[23px] text-text-1">Accesos rápidos</h2>
                  <Link to="/modulos" className="text-[14px] font-medium text-text-2 hover:text-text-1 hover:underline">
                    Todos
                  </Link>
                </div>

                <div className="divide-y divide-border">
                  {[
                    { titulo: 'Mis boletas', desc: 'Pase de feria y cadena personal', to: '/mis-boletas' },
                    { titulo: 'Crear boletas', desc: 'Precios, cupos y reglas', to: eventoPrincipal ? `/eventos/${eventoPrincipal.id}?s=comercial&t=boletas` : '/eventos' },
                    { titulo: 'GestBot e IA', desc: 'Asistente integrado y conector MCP', to: '/gestbot' },
                    { titulo: 'Personalizar estilo', desc: 'Cambiar entre Cristal, Ranura y Editorial', onClick: openStyleModal },
                  ].map((ac) => (
                    <button
                      key={ac.titulo}
                      type="button"
                      onClick={() => (ac.onClick ? ac.onClick() : navigate(ac.to))}
                      className="w-full py-3.5 flex items-center gap-3.5 text-left hover:bg-surface-2/40 rounded-xl px-2 -mx-2 transition-colors"
                    >
                      <i className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: acentoEvento }} />
                      <div className="flex-1 min-w-0">
                        <strong className="block text-[15px] font-semibold text-text-1">{ac.titulo}</strong>
                        <small className="block text-[13px] text-text-2 mt-0.5">{ac.desc}</small>
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            </div>
          </div>

          {/* Widgets personalizables de la cuenta */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between gap-3">
              <h2 className="gk-display text-[22px] text-text-1">Tu espacio personalizado</h2>
              <button type="button" onClick={() => setPanelOpen(true)} className="gk-btn !min-h-[38px] !py-1.5 !px-4 !text-[14px]">
                Personalizar widgets
              </button>
            </div>
            <WidgetGrid visibles={visibles} onMove={mover}>
              {visibles.map((id) => {
                const Comp = COMPONENTES[id];
                const meta = WIDGETS_META.find((w) => w.id === id);
                if (!Comp || !meta) return null;
                return (
                  <WidgetShell
                    key={id}
                    id={id}
                    titulo={t(meta.titulo)}
                    size={layout.config[id]?.size || meta.defaultSize}
                    onSize={(sz) => setSize(id, sz)}
                    onHide={() => toggle(id)}
                    onMove={mover}
                  >
                    <Comp />
                  </WidgetShell>
                );
              })}
            </WidgetGrid>
          </div>
        </>
      )}

      <PersonalizarPanel
        open={panelOpen}
        onClose={() => setPanelOpen(false)}
        metas={WIDGETS_META}
        visibles={visibles}
        config={layout.config}
        onToggle={toggle}
        onSize={setSize}
        onReset={reset}
      />
    </div>
  );
}
