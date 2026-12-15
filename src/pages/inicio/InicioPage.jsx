import { useEffect, useState, lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import PantallaCarga from '../../components/ui/PantallaCarga.jsx';
import ForjaCadenaQR from '../../components/cristal/ForjaCadenaQR.jsx';
import GLoader from '../../components/ui/GLoader.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useI18n } from '../../context/I18nContext.jsx';
import VistaColaborador from '../../components/inicio/VistaColaborador.jsx';
import { EspacioDataProvider } from '../../components/widgets/espacio/EspacioData.jsx';
import { useWidgets } from '../../hooks/useWidgets.js';
import { InicioDataProvider, useInicioData } from '../../components/inicio/InicioDataContext.jsx';
import QuickActions from '../../components/inicio/QuickActions.jsx';
import WidgetGrid from '../../components/widgets/WidgetGrid.jsx';
import WidgetShell from '../../components/widgets/WidgetShell.jsx';
import PersonalizarPanel from '../../components/widgets/PersonalizarPanel.jsx';
import { WIDGETS_META } from '../../hooks/useWidgets.js';

import EventosActivosWidget  from '../../components/widgets/items/EventosActivosWidget.jsx';
import MiTrabajoWidget       from '../../components/widgets/items/MiTrabajoWidget.jsx';
import CalendarioWidget      from '../../components/widgets/items/CalendarioWidget.jsx';
import ActividadWidget       from '../../components/widgets/items/ActividadWidget.jsx';
import GestbotWidget         from '../../components/widgets/items/GestbotWidget.jsx';
import VentasWidget          from '../../components/widgets/items/VentasWidget.jsx';
import MensajesWidget        from '../../components/widgets/items/MensajesWidget.jsx';
import RecordatoriosWidget   from '../../components/widgets/items/RecordatoriosWidget.jsx';
import NotificacionesWidget  from '../../components/widgets/items/NotificacionesWidget.jsx';

const VisorRecinto3D = lazy(() => import('../../features/mapa/VisorRecinto3D.jsx'));

const CAMARAS_DEMO_3D = [
  { id: 'cam-arena',  nombre: 'Palco Arena Central',        pos: [0, 4.4, 5.2],    target: [0, 2.3, -6.2] },
  { id: 'cam-stand',  nombre: 'Stand B12 · Expositores',    pos: [-5.8, 3.6, 3.8], target: [-10.5, 1.4, -1.6] },
  { id: 'cam-pos',    nombre: 'Plazoleta Gastronómica POS', pos: [3.2, 4.2, 5.5],  target: [10.4, 1.5, -0.5] },
  { id: 'cam-puerta', nombre: 'Puerta Norte (Ingreso)',     pos: [-6.0, 3.4, 14.5],target: [-6.0, 2.0, 4.0] },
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

/* ──────────────────────────────────────────────────────────────────
   Inicio — centro de operaciones (Rework Fase 1)
   Todo el contenido son widgets configurables por usuario.
   ────────────────────────────────────────────────────────────────── */
export default function InicioPage() {
  return (
    <InicioDataProvider>
      <InicioContent />
    </InicioDataProvider>
  );
}

function InicioContent() {
  const { usuario } = useAuth();
  const { t, lang } = useI18n();
  const VISTA_KEY = `gestek-inicio-vista:${usuario?.id || 'anon'}`;
  const [vistaRol, setVistaRol] = useState(() => { try { return localStorage.getItem(VISTA_KEY) || 'organizador'; } catch { return 'organizador'; } });
  const cambiarVista = (v) => { setVistaRol(v); try { localStorage.setItem(VISTA_KEY, v); } catch { /* noop */ } };
  const { layout, visibles, toggle, setSize, mover, reset } = useWidgets('inicio', WIDGETS_META);
  const [panelOpen, setPanelOpen] = useState(false);
  const [tab3D, setTab3D] = useState('recinto'); // 'recinto' | 'cadena'
  const { eventos, notifs, solicitudes, loading } = useInicioData();

  /* Sólo la PRIMERA carga enseña la pantalla del bot. Las recargas silenciosas
     —volver a la pestaña, refrescar datos— dejan lo que ya está en pantalla:
     sustituir contenido bueno por una animación hace que la aplicación parezca
     más lenta de lo que es. */
  const [yaCargo, setYaCargo] = useState(false);
  useEffect(() => { if (!loading) setYaCargo(true); }, [loading]);
  const primeraCarga = loading && !yaCargo;

  const hora   = new Date().getHours();
  const saludo = hora < 12 ? t('Buenos días') : hora < 18 ? t('Buenas tardes') : t('Buenas noches');
  const nombre = usuario?.nombre?.split(' ')[0] || t('Usuario');

  const activos    = eventos.filter(e => ['publicado', 'en_curso'].includes(e.estado)).length;
  const vendidos   = eventos.reduce((s, e) => s + (e.aforo_vendido || 0), 0);
  const pendientes = solicitudes.filter(s => s.estado === 'pendiente' || s.estado === 'abierta').length;
  const sinLeer    = notifs.filter(n => !n.leida).length;

  const eventoPrincipal = eventos.find((e) => e.estado === 'publicado') || eventos[0] || null;
  const modelo3d = eventoPrincipal?.page_json?.mapa?.modelo_3d_url || '/modelos/recinto-sofa-2026.glb';
  const camaras3d = Array.isArray(eventoPrincipal?.page_json?.mapa?.camaras_sillas) && eventoPrincipal.page_json.mapa.camaras_sillas.length > 0
    ? eventoPrincipal.page_json.mapa.camaras_sillas
    : CAMARAS_DEMO_3D;

  return (
    <div className="space-y-8 animate-[fadeUp_0.4s_ease_both] max-w-7xl mx-auto">
      {/* Saludo + acciones */}
      <header className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <span className="inline-flex items-center gap-2 rounded-full bg-[#FFDB65]/40 px-3.5 py-1 text-xs font-bold uppercase tracking-wider text-[#141417]">
            GESTEK · Cristal A
          </span>
          <h1 className="mt-2 text-3xl sm:text-4xl font-bold font-display text-text-1 tracking-tight">
            {saludo}, {nombre}
          </h1>
          <p className="text-base text-text-2 mt-1.5">
            {loading ? t('Cargando tu actividad…')
              : t('Tienes {a}, {b} y {c} sin leer.', {
                  a: plural(activos,    t('{n} evento activo'),      t('{n} eventos activos')),
                  b: plural(pendientes, t('{n} pendiente'),          t('{n} pendientes')),
                  c: plural(sinLeer,    t('{n} notificación'),       t('{n} notificaciones')),
                })}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {/* Vista: lo que administro vs. donde colaboro */}
          <div className="flex rounded-xl border border-border bg-surface overflow-hidden">
            {[['organizador', t('Organizador')], ['colaborador', t('Colaborador')]].map(([v, label]) => (
              <button
                key={v}
                onClick={() => cambiarVista(v)}
                className={`px-3.5 h-10 text-sm font-medium transition-colors
                            ${vistaRol === v ? 'bg-accent text-[#15171C]' : 'text-text-2 hover:text-text-1 hover:bg-surface-2'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <button onClick={() => setPanelOpen(true)} className="btn-secondary">
            <SlidersIcon className="w-4 h-4" />
            <span className="hidden sm:inline">{t('Personalizar')}</span>
          </button>
          <QuickActions />
        </div>
      </header>

      {vistaRol === 'colaborador' ? (
        <EspacioDataProvider>
          <VistaColaborador />
        </EspacioDataProvider>
      ) : (<>

      {primeraCarga ? <PantallaCarga /> : (<>
      {/* KPIs rápidos */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Kpi label={t('Eventos activos')}       valor={loading ? '—' : activos} />
        <Kpi label={t('Boletas vendidas')}      valor={loading ? '—' : vendidos.toLocaleString(lang === 'en' ? 'en-US' : 'es-CO')} />
        <Kpi label={t('Pendientes de trabajo')} valor={loading ? '—' : pendientes} />
        <Kpi label={t('Notificaciones')}        valor={loading ? '—' : sinLeer} />
      </div>

      {/* Vitrina Cristal A: Accesos a 6 Perspectivas + Recinto 3D y Forja Cadena 3D en vivo */}
      <section className="cristal-surface p-6 space-y-5">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-text-2">
              {eventoPrincipal ? eventoPrincipal.titulo : 'Espacio interactivo 3D · Cristal A'}
            </p>
            <h2 className="mt-1 text-2xl font-bold font-display text-text-1 tracking-tight">
              Propuesta 3D en vivo y 6 perspectivas operativas
            </h2>
            <p className="mt-1 text-sm text-text-2">
              Explora el recinto 3D real, forja la cadena metálica a QR o salta directo a cualquier estación del evento.
            </p>
          </div>
          <div className="inline-flex rounded-2xl border border-border-1 bg-surface-2/60 p-1 gap-1">
            <button
              type="button"
              onClick={() => setTab3D('recinto')}
              className={`cristal-press rounded-xl px-4 py-2 text-sm font-bold ${
                tab3D === 'recinto' ? 'bg-[#FFDB65] text-[#141417]' : 'text-text-2 hover:text-text-1'
              }`}
            >
              Recinto 3D (.glb)
            </button>
            <button
              type="button"
              onClick={() => setTab3D('cadena')}
              className={`cristal-press rounded-xl px-4 py-2 text-sm font-bold ${
                tab3D === 'cadena' ? 'bg-[#FFDB65] text-[#141417]' : 'text-text-2 hover:text-text-1'
              }`}
            >
              Forja Cadena 3D → QR
            </button>
          </div>
        </div>

        {/* 6 perspectivas del evento activo */}
        {eventoPrincipal && (
          <div className="flex flex-wrap gap-2">
            {[
              { label: 'Panel Admin', to: `/eventos/${eventoPrincipal.id}`, accent: true },
              { label: 'Puerta Offline', to: `/e/${eventoPrincipal.slug}/puerta` },
              { label: 'Cocina y POS', to: `/e/${eventoPrincipal.slug}/cocina` },
              { label: 'Jurado y Actas', to: `/e/${eventoPrincipal.slug}/jurado` },
              { label: 'Expositor / Stand', to: `/e/${eventoPrincipal.slug}/stand` },
              { label: 'App Visitante', to: `/e/${eventoPrincipal.slug}` },
              { label: 'Mapa Dual 2D/3D', to: `/explorar/${eventoPrincipal.slug}/mapa` },
              { label: 'Plazoleta POS', to: `/explorar/${eventoPrincipal.slug}/gastronomia` },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`cristal-press rounded-2xl px-4 py-2 text-sm font-semibold transition-all ${
                  item.accent
                    ? 'bg-[#141417] text-white'
                    : 'border border-border-1 bg-surface text-text-1 hover:bg-surface-2'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </div>
        )}

        {/* Visor 3D activo */}
        {tab3D === 'recinto' ? (
          <Suspense fallback={<div className="py-12"><GLoader message="Cargando recinto 3D…" /></div>}>
            <VisorRecinto3D modeloUrl={modelo3d} camaras={camaras3d} />
          </Suspense>
        ) : (
          <ForjaCadenaQR
            codigo="MESA-04"
            modoRapidoInicial={false}
            altura3D={290}
            qrRender={<QRCodeSVG value="MESA-04|DEMO-VALIDO" size={200} level="M" includeMargin={false} />}
            eslabones={[
              { id: 'registro', label: 'Registro', listo: true },
              { id: 'pago', label: 'Pagada', listo: true },
              { id: 'pase', label: 'Pase QR', listo: true },
              { id: 'puerta', label: 'Puerta', listo: false },
            ]}
          />
        )}
      </section>

      {/* Widgets */}
      <WidgetGrid visibles={visibles} onMove={mover}>
        {visibles.map(id => {
          const Comp = COMPONENTES[id];
          const meta = WIDGETS_META.find(w => w.id === id);
          if (!Comp || !meta) return null;
          return (
            <WidgetShell
              key={id}
              id={id}
              titulo={t(meta.titulo)}
              size={layout.config[id]?.size || meta.defaultSize}
              onSize={(t) => setSize(id, t)}
              onHide={() => toggle(id)}
            >
              <Comp />
            </WidgetShell>
          );
        })}
      </WidgetGrid>

      {visibles.length === 0 && (
        <div className="text-center py-16 rounded-3xl border border-dashed border-border-2">
          <p className="text-text-2 mb-3">{t('Tu Inicio está vacío.')}</p>
          <button onClick={() => setPanelOpen(true)} className="btn-primary">{t('Agregar widgets')}</button>
        </div>
      )}
      </>)}

      </>)}

      <PersonalizarPanel
        open={panelOpen}
        onClose={() => setPanelOpen(false)}
        layout={layout}
        toggle={toggle}
        setSize={setSize}
        reset={reset}
      />
    </div>
  );
}

/* Singular o plural según el número. El español y el inglés coinciden en la
   regla (1 = singular), así que basta con elegir la frase y sustituir {n}. */
function plural(n, singular, plural_) {
  return (n === 1 ? singular : plural_).replace('{n}', n);
}

/* El número entra con un fundido en vez de sustituir al guion de golpe.

   `key={valor}` es lo que lo hace posible: sin él React sólo cambia el texto
   del mismo nodo y la animación no vuelve a dispararse. Con él, cada cifra
   nueva es un elemento nuevo y entra sola — también cuando cambia después, no
   sólo al cargar. */
function Kpi({ label, valor }) {
  return (
    <div className="cristal-surface px-5 py-5">
      <p key={String(valor)}
         className="text-3xl sm:text-4xl font-bold font-display text-text-1 tabular-nums animate-[fadeIn_0.2s_cubic-bezier(0.16,1,0.3,1)_both]">
        {valor}
      </p>
      <p className="text-sm font-medium text-text-2 mt-1">{label}</p>
    </div>
  );
}

function SlidersIcon({ className }) {
  return <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" /></svg>;
}
