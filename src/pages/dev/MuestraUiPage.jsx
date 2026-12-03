import { useEffect, useState } from 'react';
import { useTheme } from '../../context/ThemeContext.jsx';
import PageHeader from '../../components/ui/PageHeader.jsx';
import IconButton from '../../components/ui/IconButton.jsx';
import StatusBadge, { TONOS, ESTADOS_EVENTO, EstadoEventoBadge } from '../../components/ui/StatusBadge.jsx';
import { EstadoBadge, ModalidadBadge, RolBadge } from '../../components/ui/Badge.jsx';
import EmptyState from '../../components/ui/EmptyState.jsx';
import ErrorState from '../../components/ui/ErrorState.jsx';
import Skeleton, { SkeletonTexto, SkeletonTarjeta, SkeletonGrupo } from '../../components/ui/Skeleton.jsx';
import SaveBar from '../../components/ui/SaveBar.jsx';
import Tabs from '../../components/ui/Tabs.jsx';
import { fmtFecha, fmtFechaCorta, fmtHora, fmtFechaHora, fmtRango, avisoDeZona } from '../../lib/fechas.js';
import { fmtMoneda, fmtNumero, fmtPorcentaje, fmtCompacto } from '../../lib/formato.js';

/* Página de muestra del sistema visual (L1-A). Sólo existe en `npm run dev`:
   la ruta /dev/ui se registra con `import.meta.env.DEV` y el build de
   producción la elimina junto con este archivo.

   Sirve para revisar cada componente en claro y oscuro, a 390 y 1280 px, sin
   tener que buscar una pantalla que lo use. Los contrastes se miden en vivo
   con los colores que el navegador calcula, no con los de la documentación. */

function rgbDe(el, prop) {
  const m = getComputedStyle(el)[prop].match(/[\d.]+/g);
  return m ? m.slice(0, 3).map(Number) : [0, 0, 0];
}
function luminancia([r, g, b]) {
  const c = [r, g, b].map(v => v / 255).map(v => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function contraste(a, b) {
  const x = luminancia(a), y = luminancia(b);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/* Un texto sobre un fondo, con su contraste medido. */
function Par({ fondo, texto, muestra = 'Texto de ejemplo', nota, juntos = false }) {
  const [ratio, setRatio] = useState(null);
  const { theme } = useTheme();
  useEffect(() => {
    const id = requestAnimationFrame(() => {
      const el = document.getElementById(`par-${fondo}-${texto}`);
      if (!el) return;
      setRatio(contraste(rgbDe(el.firstChild, 'color'), rgbDe(el, 'backgroundColor')));
    });
    return () => cancelAnimationFrame(id);
  }, [fondo, texto, theme]);
  const ok = ratio != null && ratio >= 4.5;
  return (
    <div id={`par-${fondo}-${texto}`} className={`${fondo} rounded-xl border border-border px-3 py-2.5 flex items-center justify-between gap-3`}>
      {/* `juntos`: fondo y texto en el MISMO elemento, como en el sidebar
          (ahí es donde index.css corrige `bg-accent text-white`). */}
      <span className={`${juntos ? fondo : ''} ${texto} text-sm font-medium`}>{muestra}</span>
      <span className={`text-xs font-mono ${ok ? 'text-estado-ok' : 'text-estado-error'}`} title={nota}>
        {ratio ? `${ratio.toFixed(2)}:1 ${ok ? 'AA' : '✕'}` : '…'}
      </span>
    </div>
  );
}

function Seccion({ titulo, children, id }) {
  return (
    <section id={id} className="card p-4 sm:p-6 space-y-4">
      <h2 className="text-lg font-display font-semibold text-text-1">{titulo}</h2>
      {children}
    </section>
  );
}

const EV = { timezone: 'America/Bogota' };
const INICIO = '2026-12-20T20:00:00-05:00';
const FIN = '2026-12-21T02:00:00-05:00';

const PESTANAS = [
  'Resumen', 'Clientes', 'Boletas', 'Check-in', 'Agenda', 'Equipo', 'Stands', 'Patrocinadores', 'Página', 'Analítica', 'Pagos', 'Ajustes',
].map(l => ({ id: l.toLowerCase(), label: l }));

export default function MuestraUiPage() {
  const { theme, toggle } = useTheme();
  const [tab, setTab] = useState('resumen');
  const [tabP, setTabP] = useState('todo');
  const [sucio, setSucio] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [reintentando, setReintentando] = useState(false);

  useEffect(() => { document.title = 'Sistema visual · GESTEK (dev)'; }, []);

  const guardar = () => {
    setGuardando(true);
    setTimeout(() => { setGuardando(false); setSucio(false); }, 900);
  };

  return (
    <div className="min-h-screen bg-bg text-text-1">
      <main className="max-w-5xl mx-auto px-4 py-6 sm:py-10 space-y-6 pb-32">
        <PageHeader
          antetitulo="Sólo en desarrollo"
          titulo="Sistema visual base"
          descripcion="Tokens, componentes y formatos comunes (lote L1-A). Revisa cada bloque en claro y oscuro, con ratón y con el dedo."
          acciones={<>
            <button type="button" className="btn-secondary btn-sm" onClick={toggle}>Tema: {theme === 'dark' ? 'oscuro' : 'claro'}</button>
            <button type="button" className="btn-primary btn-sm" onClick={() => setSucio(true)}>Simular cambio</button>
          </>}
        />

        <Seccion titulo="Contraste (medido en vivo)" id="contraste">
          <div className="grid gap-2 sm:grid-cols-2">
            <Par fondo="bg-bg" texto="text-text-3" muestra="text-3 sobre bg" />
            <Par fondo="bg-surface" texto="text-text-3" muestra="text-3 sobre surface" />
            <Par fondo="bg-surface-2" texto="text-text-3" muestra="text-3 sobre surface-2" />
            <Par fondo="bg-surface-2" texto="text-text-2" muestra="text-2 sobre surface-2" />
            <Par fondo="bg-surface" texto="text-accent" muestra="Ver tareas → (text-accent)" />
            <Par fondo="bg-surface" texto="text-accent-light" muestra="text-accent-light" />
            <Par fondo="bg-surface" texto="text-primary-light" muestra="text-primary-light" />
            <Par juntos fondo="bg-accent" texto="text-white" muestra="Ítem activo (bg-accent text-white)" />
            <Par juntos fondo="bg-primary" texto="text-white" muestra="bg-primary text-white" />
            <Par fondo="bg-sidebar" texto="text-accent" muestra="Dorado dentro del sidebar" />
            {TONOS.map(t => <Par key={t} fondo={`estado-${t}`} texto="" muestra={`estado-${t}`} />)}
          </div>
        </Seccion>

        <Seccion titulo="Botones (44 px con el dedo)" id="botones">
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="btn-primary">Primario</button>
            <button type="button" className="btn-secondary">Secundario</button>
            <button type="button" className="btn-ghost">Fantasma</button>
            <button type="button" className="btn-danger">Peligro</button>
            <button type="button" className="btn-gradient btn-sm">Gradiente sm</button>
            <button type="button" className="btn-secondary btn-sm">Secundario sm</button>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {['ghost', 'secondary', 'primary', 'danger'].map(v => (
              <IconButton key={v} label={`Acciones (${v})`} variante={v}>
                <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>
              </IconButton>
            ))}
            <IconButton label="Cerrar (sm)" tamano="sm">
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
            </IconButton>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="field"><span className="label">Input</span><input className="input" placeholder="Escribe aquí" /></label>
            <label className="field"><span className="label">Select</span><select className="input"><option>General</option><option>VIP</option></select></label>
          </div>
        </Seccion>

        <Seccion titulo="Estados" id="estados">
          <div className="flex flex-wrap gap-2">
            {TONOS.map(t => <StatusBadge key={t} tono={t}>{t[0].toUpperCase() + t.slice(1)}</StatusBadge>)}
          </div>
          <div className="flex flex-wrap gap-2">
            {Object.keys(ESTADOS_EVENTO).map(e => <EstadoEventoBadge key={e} estado={e} />)}
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <EstadoBadge estado="publicado" /><ModalidadBadge modalidad="hibrido" /><RolBadge rol="admin_global" />
            <span className="badge-blue">badge-blue</span><span className="badge-purple">badge-purple</span>
            <span className="badge-green">badge-green</span><span className="badge-yellow">badge-yellow</span>
            <span className="badge-red">badge-red</span><span className="badge-gray">badge-gray</span>
          </div>
        </Seccion>

        <Seccion titulo="Pestañas con desborde" id="tabs">
          <p className="text-sm text-text-2">Estrecha la ventana: aparece la máscara en el lado con más pestañas, y la activa se desplaza hasta verse.</p>
          <Tabs etiqueta="Secciones del evento" items={PESTANAS} value={tab} onChange={setTab} />
          <Tabs etiqueta="Filtro" variante="pildora" value={tabP} onChange={setTabP}
                items={[{ id: 'todo', label: 'Todo', badge: 12 }, { id: 'pagado', label: 'Pagados', badge: 6 }, { id: 'pend', label: 'Pendientes', badge: 3 }, { id: 'off', label: 'Deshabilitada', disabled: true }]} />
        </Seccion>

        <Seccion titulo="Vacío, error y carga" id="vacio">
          <div className="grid gap-4 sm:grid-cols-2">
            <EmptyState compacto title="Aún no hay clientes" description="Cuando alguien compre o se registre, aparecerá aquí." action={<button type="button" className="btn-secondary btn-sm">Importar Excel</button>} />
            <ErrorState compacto onReintentar={() => { setReintentando(true); setTimeout(() => setReintentando(false), 900); }} reintentando={reintentando} detalle="Código: ANL-503" />
          </div>
          <ErrorState titulo="No pudimos cargar la analítica" onReintentar={() => {}} />
          <SkeletonGrupo etiqueta="Cargando clientes…" className="grid gap-4 sm:grid-cols-2">
            <SkeletonTarjeta />
            <div className="card p-5 space-y-3"><Skeleton className="h-6 w-1/3" /><SkeletonTexto lineas={4} /></div>
          </SkeletonGrupo>
        </Seccion>

        <Seccion titulo="Fechas en la zona del evento" id="fechas">
          <dl className="grid gap-x-4 gap-y-1.5 sm:grid-cols-[max-content_1fr] text-sm">
            <dt className="text-text-3">fmtFecha</dt><dd>{fmtFecha(INICIO, EV)}</dd>
            <dt className="text-text-3">fmtFechaCorta</dt><dd>{fmtFechaCorta(INICIO, EV)}</dd>
            <dt className="text-text-3">fmtHora</dt><dd>{fmtHora(INICIO, EV)} <span className="text-text-3">{avisoDeZona(EV)}</span></dd>
            <dt className="text-text-3">fmtFechaHora</dt><dd>{fmtFechaHora(INICIO, EV)}</dd>
            <dt className="text-text-3">fmtRango</dt><dd>{fmtRango(INICIO, FIN, EV)}</dd>
          </dl>
        </Seccion>

        <Seccion titulo="Números y dinero (es-CO)" id="formato">
          <dl className="grid gap-x-4 gap-y-1.5 sm:grid-cols-[max-content_1fr] text-sm">
            <dt className="text-text-3">fmtMoneda(80000)</dt><dd>{fmtMoneda(80000)}</dd>
            <dt className="text-text-3">fmtMoneda(25.5, 'USD')</dt><dd>{fmtMoneda(25.5, 'USD')}</dd>
            <dt className="text-text-3">fmtMoneda(undefined)</dt><dd>{fmtMoneda(undefined)}</dd>
            <dt className="text-text-3">fmtNumero(1234567)</dt><dd>{fmtNumero(1234567)}</dd>
            <dt className="text-text-3">fmtPorcentaje(12.4)</dt><dd>{fmtPorcentaje(12.4)}</dd>
            <dt className="text-text-3">fmtCompacto(65400000)</dt><dd>{fmtCompacto(65400000)}</dd>
          </dl>
        </Seccion>
      </main>
      <SaveBar sucio={sucio} guardando={guardando} onGuardar={guardar} onDescartar={() => setSucio(false)} />
    </div>
  );
}
