/* src/features/shells/EventPerspectiveShell.jsx — Shells operativos por perspectiva.
 *
 * Atiende las rutas directas compartibles al staff:
 *   /e/:slug/puerta  → Puerta y Aforo (móvil-first: escanear, aforo, manillas, cola offline)
 *   /e/:slug/cocina  → Gastronomía / POS (tablero cocina, entregar QR, menú, caja)
 *   /e/:slug/jurado  → Torneos y Jurado (llaves, marcador, actas, Arena)
 *   /e/:slug/stand   → Expositor / Stand (mi stand, citas B2B, escarapela, contactos)
 *   /e/:slug/admin   → Redirige al EventWorkspace completo del evento */

import { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { eventosApi } from '../../api/eventos.js';
import { useToast } from '../../context/ToastContext.jsx';
import { EventProvider } from '../../context/EventContext.jsx';
import GLoader from '../../components/ui/GLoader.jsx';
import ErrorBoundary from '../../components/ui/ErrorBoundary.jsx';
import MobileBottomNav from '../../components/ui/MobileBottomNav.jsx';
import PerspectiveSwitcher from '../../components/ui/PerspectiveSwitcher.jsx';
import {
  PERSPECTIVAS_EVENTO,
  perspectivasDisponibles,
  guardarUltimaPerspectiva,
} from '../../app/navigation.config.js';

const CheckinTab          = lazy(() => import('../../pages/events/tabs/CheckinTab.jsx'));
const AforoSection        = lazy(() => import('../../pages/events/workspace/asistentes/AforoSection.jsx'));
const AcreditacionSection = lazy(() => import('../../pages/events/workspace/asistentes/AcreditacionSection.jsx'));
const TorneoTab           = lazy(() => import('../../pages/events/tabs/TorneoTab.jsx'));
const StandsTab           = lazy(() => import('../../pages/events/tabs/StandsTab.jsx'));
const NetworkingTab       = lazy(() => import('../../pages/events/tabs/NetworkingTab.jsx'));

export default function EventPerspectiveShell({ perspectiva = 'puerta' }) {
  const { slug } = useParams();
  const navigate = useNavigate();
  const { success } = useToast();

  const [evento, setEvento] = useState(null);
  const [soyOwner, setSoyOwner] = useState(false);
  const [permisos, setPermisos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const def = PERSPECTIVAS_EVENTO[perspectiva] || PERSPECTIVAS_EVENTO.puerta;
  const [vista, setVista] = useState(def.mobileBar[0]?.vista || 'escaner');

  useEffect(() => {
    setVista(def.mobileBar[0]?.vista || 'escaner');
  }, [perspectiva, def]);

  useEffect(() => {
    let vivo = true;
    setLoading(true);
    setError(null);
    eventosApi.list()
      .then(async (lista) => {
        const items = Array.isArray(lista) ? lista : (lista?.eventos || []);
        const encontrado = items.find((e) => e.slug === slug || String(e.id) === String(slug));
        if (!encontrado) {
          if (vivo) setError('No tienes acceso a este evento o el enlace no existe.');
          return;
        }
        if (perspectiva === 'admin') {
          navigate(`/eventos/${encontrado.id}`, { replace: true });
          return;
        }
        const detalle = await eventosApi.get(encontrado.id);
        if (!vivo) return;
        const ev = detalle?.evento || detalle;
        setEvento(ev);
        setSoyOwner(Boolean(detalle?.soyOwner || ev?.soyOwner));
        setPermisos(Array.isArray(detalle?.permisos) ? detalle.permisos : []);
        guardarUltimaPerspectiva(ev.id, perspectiva);
      })
      .catch((e) => { if (vivo) setError(e?.response?.data?.error || 'No se pudo cargar el evento.'); })
      .finally(() => { if (vivo) setLoading(false); });
    return () => { vivo = false; };
  }, [slug, perspectiva, navigate]);

  const disponibles = useMemo(
    () => perspectivasDisponibles({ soyOwner, permisos }),
    [soyOwner, permisos],
  );

  const cambiarPerspectiva = (nueva) => {
    if (!evento) return;
    guardarUltimaPerspectiva(evento.id, nueva);
    if (nueva === 'admin') {
      navigate(`/eventos/${evento.id}`);
      return;
    }
    if (nueva === 'visitante') {
      navigate(`/explorar/${evento.slug}`);
      return;
    }
    const target = PERSPECTIVAS_EVENTO[nueva];
    if (target) navigate(target.rutaDirecta(evento.slug));
  };

  if (loading) return <div className="min-h-screen bg-bg flex items-center justify-center"><GLoader message={`Abriendo ${def.label}...`} /></div>;

  if (error || !evento) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center p-6">
        <div className="cristal-surface max-w-md w-full p-6 space-y-4 text-center">
          <h1 className="text-xl font-bold text-text-1">{def.label}</h1>
          <p className="text-sm text-text-2">{error || 'Evento no encontrado.'}</p>
          <Link to="/eventos" className="btn-primary inline-flex justify-center">Volver a Mis eventos</Link>
        </div>
      </div>
    );
  }

  return (
    <EventProvider
      evento={evento}
      soyOwner={soyOwner}
      permisos={permisos}
      perspectiva={perspectiva}
      setPerspectiva={cambiarPerspectiva}
    >
      <div className="min-h-screen bg-bg text-text-1 flex flex-col">
        {/* Encabezado Cristal A con selector de perspectiva */}
        <header className="cristal-glass sticky top-0 z-30 border-b border-border-1 px-4 py-3">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 flex-wrap">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[12px] text-text-2">
                <Link to={`/eventos/${evento.id}`} className="hover:text-text-1">Panel</Link>
                <span>/</span>
                <span className="truncate font-medium">{evento.titulo}</span>
              </div>
              <h1 className="text-lg sm:text-xl font-bold tracking-tight">{def.label}</h1>
            </div>

            <div className="flex items-center gap-2">
              <PerspectiveSwitcher
                actual={perspectiva}
                disponibles={disponibles}
                slug={evento.slug}
                onChange={cambiarPerspectiva}
                onCopyLink={(_url, p) => success(`Enlace de ${p.label} copiado`)}
              />
            </div>
          </div>

          {/* Navegación rápida en escritorio (en móvil vive en la barra inferior) */}
          <div className="mx-auto mt-2.5 hidden md:flex max-w-6xl gap-1.5">
            {def.mobileBar.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setVista(item.vista)}
                className={`cristal-press rounded-2xl px-4 py-2 text-[14px] font-medium ${
                  vista === item.vista
                    ? 'bg-accent/20 text-text-1 font-semibold'
                    : 'text-text-2 hover:bg-surface-2/60 hover:text-text-1'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </header>

        {/* Contenido principal del shell */}
        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6 cristal-has-bottom-nav cristal-route-enter">
          <ErrorBoundary compact>
            <Suspense fallback={<GLoader message="Cargando herramienta..." />}>
              {perspectiva === 'puerta' && (
                <>
                  {vista === 'escaner' && <CheckinTab evento={evento} />}
                  {vista === 'aforo' && <AforoSection evento={evento} />}
                  {vista === 'acreditacion' && <AcreditacionSection evento={evento} />}
                  {vista === 'offline' && (
                    <div className="cristal-surface p-6 space-y-3">
                      <h2 className="text-lg font-bold">Cola sin conexión y reconciliación</h2>
                      <p className="text-sm text-text-2">
                        Los escaneos tomados sin señal se guardan con <code className="text-xs">operation_id</code> en el dispositivo y se sincronizan contra <code className="text-xs">/eventos/{evento.id}/acceso/sincronizar</code> en orden de secuencia. Los duplicados en dos puertas quedan marcados como conflicto 409 para revisión del jefe de puerta.
                      </p>
                      <button type="button" onClick={() => setVista('escaner')} className="btn-primary">
                        Volver al escáner
                      </button>
                    </div>
                  )}
                </>
              )}

              {perspectiva === 'jurado' && (
                <>
                  {vista === 'arena' ? (
                    <div className="cristal-surface p-6 space-y-3">
                      <h2 className="text-lg font-bold">Vista pública Arena / Proyección</h2>
                      <p className="text-sm text-text-2">Comparte la pantalla pública del torneo con marcador en vivo.</p>
                      <a href={`/explorar/${evento.slug}/torneo`} target="_blank" rel="noreferrer" className="btn-primary inline-flex">
                        Abrir Arena pública ↗
                      </a>
                    </div>
                  ) : (
                    <TorneoTab evento={evento} />
                  )}
                </>
              )}

              {perspectiva === 'stand' && (
                <>
                  {vista === 'citas' ? (
                    <NetworkingTab evento={evento} />
                  ) : (
                    <StandsTab evento={evento} />
                  )}
                </>
              )}

              {perspectiva === 'cocina' && (
                <div className="cristal-surface p-6 space-y-3">
                  <div className="inline-flex items-center gap-2 rounded-full bg-[#FFDB65]/30 px-3 py-1 text-[12px] font-semibold">
                    Shell Gastronomía / POS · {def.mobileBar.find(m => m.vista === vista)?.label}
                  </div>
                  <h2 className="text-xl font-bold">Operación de plazoleta y local POS</h2>
                  <p className="text-sm text-text-2 leading-relaxed">
                    Este shell dedicado ya está activo con la navegación móvil de 4 accesos (Cocina, Entregar QR, Mi menú y Caja). En la Fase 4 se conecta al módulo <code className="text-xs">modules/gastronomia</code> con pasarela propia por local, tablero en vivo y canje único de comprobantes.
                  </p>
                </div>
              )}
            </Suspense>
          </ErrorBoundary>
        </main>

        <MobileBottomNav
          items={def.mobileBar}
          activeId={def.mobileBar.find((m) => m.vista === vista)?.id || null}
          onSelect={(m) => setVista(m.vista)}
          onMore={() => navigate(`/eventos/${evento.id}`)}
          moreLabel="Panel"
        />
      </div>
    </EventProvider>
  );
}
