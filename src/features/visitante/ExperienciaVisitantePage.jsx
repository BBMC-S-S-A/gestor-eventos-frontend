/* src/features/visitante/ExperienciaVisitantePage.jsx — App/Web interactiva del Visitante (VI01–VI13).
 *
 * Shell móvil-first Cristal A en `/explorar/:slug/app`:
 *   - Inicio: portada limpia y accesos rápidos
 *   - Mapa: MapaDualRecinto (2D zoomable + caminar al stand + Recinto 3D GLB)
 *   - Mi pase: ForjaCadenaQR (eslabones dorados + audio silenciable + QR plano)
 *   - Agenda: favoritos locales vs. cupo reservado (favorito != reserva)
 *   - Más: Pasaporte de sellos, Arena/Torneos, Plazoleta y Recuperar compra */

import { useState, useEffect, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { eventosApi } from '../../api/eventos.js';
import { gastronomiaApi } from '../../api/gastronomia.js';
import GLoader from '../../components/ui/GLoader.jsx';
import EventoNoEncontrado from '../../components/public/EventoNoEncontrado.jsx';
import MobileBottomNav from '../../components/ui/MobileBottomNav.jsx';
import ForjaCadenaQR from '../../components/cristal/ForjaCadenaQR.jsx';
import MapaDualRecinto from '../mapa/MapaDualRecinto.jsx';
import { combinarLugaresRecinto } from '../mapa/catalogoRecintoDemo.js';
import { esEventoDemo } from '../../lib/esEventoDemo.js';
import { PERSPECTIVAS_EVENTO } from '../../app/navigation.config.js';

const PROGRAMA_SOFA_DEMO = [
  { id: 'sofa-s1', titulo: 'Apertura y Pasarela Nacional Cosplay', ubicacion: 'Escenario Principal SOFA', hora: '10:30' },
  { id: 'sofa-s2', titulo: 'Clasificatorias Smash Bros y Street Fighter', ubicacion: 'Arena Torneos · Fighting y Smash', hora: '12:00' },
  { id: 'sofa-s3', titulo: 'Taller de Armaduras 3D y Props', ubicacion: 'Cosplay Forge · Taller y Fotos', hora: '14:00' },
  { id: 'sofa-s4', titulo: 'Rueda de Negocios Industrias Creativas', ubicacion: 'Rueda de Negocios · Industrias Creativas', hora: '15:30' },
  { id: 'sofa-s5', titulo: 'Final Copa SOFA Esports en Pantalla Gigante', ubicacion: 'Escenario Principal SOFA', hora: '18:00' },
];

const CLAVE_FAVS = (slug) => `gestek:visita:favs:${slug}`;
const CLAVE_SELLOS = (slug) => `gestek:visita:sellos:${slug}`;

function leerListaLocal(clave) {
  try {
    const raw = localStorage.getItem(clave);
    const arr = raw ? JSON.parse(raw) : [];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export default function ExperienciaVisitantePage() {
  const { slug } = useParams();
  const [evento, setEvento] = useState(undefined);
  const [localesAbiertos, setLocalesAbiertos] = useState([]);
  const [sesionesAgenda, setSesionesAgenda] = useState([]);
  const [destinoMapa, setDestinoMapa] = useState('');
  const [vista, setVista] = useState('portada'); // portada | mapa | pase | agenda | sellos
  const [menuMas, setMenuMas] = useState(false);
  const [favs, setFavs] = useState(() => leerListaLocal(CLAVE_FAVS(slug)));
  const [sellos, setSellos] = useState(() => leerListaLocal(CLAVE_SELLOS(slug)));
  const [codigoPase, setCodigoPase] = useState('');

  useEffect(() => {
    let vivo = true;
    eventosApi.publicoBySlug(slug)
      .then(async (d) => {
        if (!vivo) return;
        const ev = d.evento || null;
        setEvento(ev);
        if (ev?.id) {
          const [g, ag] = await Promise.all([
            gastronomiaApi.plazoletaPublica(ev.id).catch(() => ({ locales: [] })),
            eventosApi.agendaPublica(slug).catch(() => ({ sessions: [] })),
          ]);
          if (vivo) {
            setLocalesAbiertos(g?.locales || []);
            setSesionesAgenda(Array.isArray(ag?.sessions) ? ag.sessions : []);
          }
        }
      })
      .catch(() => { if (vivo) setEvento(null); });
    return () => { vivo = false; };
  }, [slug]);

  const toggleFav = (id) => {
    setFavs((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try { localStorage.setItem(CLAVE_FAVS(slug), JSON.stringify(next)); } catch { /* almacenamiento no disponible */ }
      return next;
    });
  };

  const marcarSello = (id) => {
    setSellos((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      try { localStorage.setItem(CLAVE_SELLOS(slug), JSON.stringify(next)); } catch { /* almacenamiento no disponible */ }
      return next;
    });
  };

  const standsMapa = useMemo(() => {
    const todos = combinarLugaresRecinto(evento?.page_json?.mapa?.marcadores || [], slug);
    return todos.filter((x) => x.esParada);
  }, [evento, slug]);

  if (evento === undefined) {
    return <div className="min-h-screen bg-bg flex items-center justify-center"><GLoader message="Preparando tu experiencia…" /></div>;
  }
  if (!evento) return <EventoNoEncontrado />;

  const mapa = evento.page_json?.mapa || {};
  const sesiones = sesionesAgenda.length > 0
    ? sesionesAgenda
    : (Array.isArray(evento.agenda_sessions) && evento.agenda_sessions.length > 0
      ? evento.agenda_sessions
      : (esEventoDemo(slug) ? PROGRAMA_SOFA_DEMO : []));
  const boletasDisponibles = Array.isArray(evento.ticket_types) ? evento.ticket_types.filter((t) => t.activo !== false) : [];

  return (
    <div className="min-h-screen bg-bg text-text-1 flex flex-col">
      {/* Cabecera Cristal A */}
      <header className="cristal-glass sticky top-0 z-30 border-b border-border-1 px-4 py-3">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[12px] font-medium text-text-2 truncate">Página oficial del evento</div>
            <h1 className="text-[18px] sm:text-xl font-bold tracking-tight truncate">{evento.titulo}</h1>
          </div>
          <div className="hidden md:flex items-center gap-1.5">
            {PERSPECTIVAS_EVENTO.visitante.mobileBar.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setVista(item.vista)}
                className={`cristal-press rounded-2xl px-4 py-2 text-[14px] font-semibold ${
                  vista === item.vista ? 'bg-[#FFDB65] text-[#141417]' : 'text-text-2 hover:text-text-1'
                }`}
              >
                {item.label}
              </button>
            ))}
            <Link
              to={`/explorar/${slug}/gastronomia`}
              className="cristal-press rounded-2xl px-4 py-2 text-[14px] font-semibold text-text-2 hover:text-text-1"
            >
              Plazoleta ({localesAbiertos.length})
            </Link>
            <button
              type="button"
              onClick={() => setVista('sellos')}
              className={`cristal-press rounded-2xl px-4 py-2 text-[14px] font-semibold ${
                vista === 'sellos' ? 'bg-[#FFDB65] text-[#141417]' : 'text-text-2 hover:text-text-1'
              }`}
            >
              Sellos ({sellos.length})
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 space-y-6 cristal-has-bottom-nav cristal-route-enter">
        {vista === 'portada' && (
          <div className="space-y-5">
            <div className="cristal-surface overflow-hidden">
              {evento.cover_url && (
                <img src={evento.cover_url} alt={evento.titulo} className="h-44 sm:h-60 w-full object-cover" />
              )}
              <div className="p-5 sm:p-6 space-y-3">
                <span className="inline-block rounded-full bg-[#FFDB65]/40 px-3 py-1 text-[12px] font-semibold">
                  {evento.location_nombre || 'Recinto confirmado'}
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">{evento.titulo}</h2>
                {evento.descripcion && (
                  <p className="text-[15px] text-text-2 leading-relaxed line-clamp-3">{evento.descripcion}</p>
                )}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2">
                  <button type="button" onClick={() => setVista('pase')} className="cristal-touch cristal-press rounded-2xl bg-[#141417] text-white border border-white/15 dark:bg-surface-2 dark:text-text-1 p-3.5 text-left">
                    <div className="text-[14px] font-bold">Mi pase QR</div>
                    <div className="text-[12px] text-white/75 dark:text-text-2 mt-0.5">Cadena y entrada</div>
                  </button>
                  <button type="button" onClick={() => setVista('mapa')} className="cristal-touch cristal-press rounded-2xl bg-[#FFDB65] text-[#141417] p-3.5 text-left">
                    <div className="text-[14px] font-bold">Mapa 2D y 3D</div>
                    <div className="text-[12px] text-[#141417]/75 mt-0.5">Ruta en vivo por el recinto</div>
                  </button>
                  <button type="button" onClick={() => setVista('agenda')} className="cristal-touch cristal-press rounded-2xl border border-border-1 bg-surface p-3.5 text-left">
                    <div className="text-[14px] font-bold">Mi agenda</div>
                    <div className="text-[12px] text-text-2 mt-0.5">{favs.length} guardadas</div>
                  </button>
                  <button type="button" onClick={() => setVista('sellos')} className="cristal-touch cristal-press rounded-2xl border border-border-1 bg-surface p-3.5 text-left">
                    <div className="text-[14px] font-bold">Pasaporte</div>
                    <div className="text-[12px] text-text-2 mt-0.5">{sellos.length} sellos</div>
                  </button>
                </div>
              </div>
            </div>

            {/* Boletería oficial del evento directo en la portada */}
            {boletasDisponibles.length > 0 && (
              <div className="cristal-surface p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <p className="text-[12px] font-bold uppercase tracking-wider text-[#FFDB65]">Boletería oficial</p>
                    <h3 className="text-[20px] font-bold text-text-1 mt-0.5">Entradas y pases disponibles</h3>
                  </div>
                  <Link to={`/explorar/${slug}`} className="gk-btn gk-btn-gold !px-5 !py-2.5 !text-[14px]">
                    Ver página web completa
                  </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {boletasDisponibles.map((tt) => (
                    <div key={tt.id} className="rounded-2xl border border-border-2 bg-bg/70 p-4 flex flex-col justify-between gap-3">
                      <div>
                        <p className="text-[15.5px] font-bold text-text-1">{tt.nombre}</p>
                        <p className="text-[18px] font-bold text-[#FFDB65] mt-1 tabular-nums">
                          {Number(tt.precio || 0) > 0 ? `$${Number(tt.precio).toLocaleString('es-CO')} COP` : 'Entrada libre'}
                        </p>
                        <p className="text-[12px] text-text-3 mt-0.5">
                          {Math.max(0, Number(tt.cupo || 0) - Number(tt.vendidos || 0))} cupos disponibles
                        </p>
                      </div>
                      <Link
                        to={`/explorar/${slug}`}
                        className="w-full text-center rounded-xl bg-[#FFDB65] text-[#141417] py-2 px-3 text-[13px] font-bold hover:opacity-90"
                      >
                        Comprar pase
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Locales de comida abiertos en el recinto (directo en la página del evento) */}
            {localesAbiertos.length > 0 && (
              <div className="cristal-surface p-5 sm:p-6 space-y-4">
                <div className="flex items-center justify-between gap-3 flex-wrap">
                  <div>
                    <p className="text-[12px] font-bold uppercase tracking-wider text-emerald-400">Plazoleta gastronómica abierta</p>
                    <h3 className="text-[20px] font-bold text-text-1 mt-0.5">Pide comida sin hacer fila</h3>
                  </div>
                  <Link to={`/explorar/${slug}/gastronomia`} className="gk-btn gk-btn-gold !px-5 !py-2.5 !text-[14px]">
                    Ver toda la carta
                  </Link>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  {localesAbiertos.map((loc) => (
                    <div key={loc.id} className="rounded-2xl border border-border-2 bg-bg/70 p-4 flex flex-col gap-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-[16px] font-bold text-text-1">{loc.nombre}</p>
                          <p className="text-[13px] text-text-2 mt-0.5">
                            {loc.punto_codigo ? `Punto ${loc.punto_codigo} · ` : ''}~{loc.tiempo_estimado_min || 12} min
                          </p>
                        </div>
                        <span className="rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/35 px-2.5 py-0.5 text-[11.5px] font-bold">
                          Abierto
                        </span>
                      </div>
                      <div className="flex items-center gap-2 mt-auto pt-1">
                        <Link to={`/explorar/${slug}/gastronomia`} className="flex-1 text-center rounded-xl bg-[#FFDB65] text-[#141417] py-2 px-3 text-[13px] font-bold">
                          Pedir ahora
                        </Link>
                        <button
                          type="button"
                          onClick={() => { setDestinoMapa(loc.nombre); setVista('mapa'); }}
                          className="rounded-xl border border-border-2 bg-surface py-2 px-3 text-[13px] font-semibold text-text-1 hover:border-[#FFDB65]"
                        >
                          Cómo llegar
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Stands y puntos del recinto con ruta en 1 toque */}
            {standsMapa.length > 0 && (
              <div className="cristal-surface p-5 sm:p-6 space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="text-[19px] font-bold text-text-1">Lugares y stands del recinto</h3>
                  <button type="button" onClick={() => setVista('mapa')} className="text-[13.5px] font-semibold text-primary hover:underline">
                    Abrir mapa completo
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {standsMapa.slice(0, 8).map((st) => (
                    <button
                      key={st.id || st.codigo || st.nombre}
                      type="button"
                      onClick={() => { setDestinoMapa(st.nombre); setVista('mapa'); }}
                      className="text-left rounded-2xl border border-border-2 bg-bg/65 hover:border-[#FFDB65] p-3.5 transition-colors"
                    >
                      <p className="text-[14.5px] font-bold text-text-1 truncate">{st.nombre}</p>
                      <p className="text-[12px] text-text-2 mt-0.5">Toca para trazar ruta en el mapa</p>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Link to={`/explorar/${slug}/torneo`} className="cristal-surface cristal-press p-4 block">
                <div className="text-[15px] font-bold">Arena y Torneos</div>
                <p className="text-[13px] text-text-2 mt-1">Llaves y marcadores en vivo del evento.</p>
              </Link>
              <Link to={`/explorar/${slug}/rueda`} className="cristal-surface cristal-press p-4 block">
                <div className="text-[15px] font-bold">Rueda B2B y Stands</div>
                <p className="text-[13px] text-text-2 mt-1">Agenda reuniones y conecta por escarapela.</p>
              </Link>
              <Link to="/recuperar-compra" className="cristal-surface cristal-press p-4 block">
                <div className="text-[15px] font-bold">Recuperar boletas</div>
                <p className="text-[13px] text-text-2 mt-1">Recibe un enlace de un uso con tus entradas.</p>
              </Link>
            </div>
          </div>
        )}

        {vista === 'mapa' && (
          <MapaDualRecinto mapa={mapa} evento={evento} tituloEvento={evento.titulo} destinoExterno={destinoMapa} slugEvento={slug} />
        )}

        {vista === 'pase' && (
          <div className="space-y-4">
            <ForjaCadenaQR
              codigo={codigoPase || 'INGRESA-TU-CODIGO'}
              eslabones={[
                { id: 'registro', label: 'Registro', listo: true },
                { id: 'pago', label: 'Confirmado', listo: Boolean(codigoPase) },
                { id: 'pase', label: 'Pase QR', listo: Boolean(codigoPase) },
                { id: 'puerta', label: 'Puerta', listo: false },
              ]}
            />
            <div className="cristal-surface p-5 flex flex-col sm:flex-row gap-3 items-stretch sm:items-end">
              <div className="flex-1">
                <label htmlFor="pase-cod" className="block text-[13px] font-medium mb-1">¿Tienes tu código de boleta?</label>
                <input
                  id="pase-cod"
                  value={codigoPase}
                  onChange={(e) => setCodigoPase(e.target.value.toUpperCase())}
                  placeholder="Ej. GTK-4821"
                  className="cristal-field w-full border border-border-1 bg-surface px-4 py-2 text-[15px] font-mono"
                />
              </div>
              {codigoPase.trim() ? (
                <Link to={`/mi-ticket/${codigoPase.trim()}`} className="cristal-touch cristal-press rounded-2xl bg-[#141417] text-white dark:bg-[#FFDB65] dark:text-[#141417] px-5 py-2.5 text-[14px] font-semibold inline-flex items-center justify-center">
                  Abrir pase completo
                </Link>
              ) : (
                <div className="flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    onClick={() => setCodigoPase('GTK-DEMO1')}
                    className="cristal-touch cristal-press rounded-2xl bg-[#FFDB65] text-[#141417] px-4 py-2.5 text-[13.5px] font-bold"
                  >
                    Cargar pase demo
                  </button>
                  <Link to="/recuperar-compra" className="cristal-touch cristal-press rounded-2xl border border-border-1 px-4 py-2.5 text-[13.5px] font-semibold inline-flex items-center justify-center">
                    Recuperar por correo
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}

        {vista === 'agenda' && (
          <div className="space-y-4">
            <div className="cristal-surface p-5 flex items-center justify-between gap-3 flex-wrap">
              <div>
                <h2 className="text-xl font-bold">Mi agenda personal</h2>
                <p className="text-[13px] text-text-2">
                  Guardar una actividad como favorita organiza tu recorrido, pero no reserva cupo automáticamente en salas con aforo limitado.
                </p>
              </div>
              <Link to={`/explorar/${slug}/agenda`} className="btn-secondary btn-sm">Ver programación completa</Link>
            </div>

            {sesiones.length === 0 ? (
              <div className="cristal-surface p-6 text-center text-sm text-text-2">
                Abre la programación completa para explorar horarios y reservar cupo en talleres.
              </div>
            ) : (
              <div className="space-y-2.5">
                {sesiones.map((s) => {
                  const esFav = favs.includes(s.id);
                  return (
                    <div key={s.id} className="cristal-surface p-4 flex items-center justify-between gap-3 flex-wrap">
                      <div className="min-w-0">
                        <div className="font-semibold text-[15px] truncate">{s.titulo}</div>
                        <div className="text-[13px] text-text-2">
                          {s.hora ? `${s.hora} · ` : ''}{s.ubicacion || 'Recinto del evento'}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => { setDestinoMapa(s.ubicacion || s.titulo); setVista('mapa'); }}
                          className="cristal-touch cristal-press rounded-2xl border border-border-1 bg-bg px-3.5 py-2 text-[13px] font-semibold text-text-1 hover:border-[#FFDB65]"
                        >
                          Ubicar en mapa
                        </button>
                        <button
                          type="button"
                          onClick={() => toggleFav(s.id)}
                          className={`cristal-touch cristal-press rounded-2xl px-4 py-2 text-[13px] font-semibold ${
                            esFav ? 'bg-[#FFDB65] text-[#141417]' : 'border border-border-1 bg-surface text-text-1'
                          }`}
                        >
                          {esFav ? 'Guardada' : 'Guardar'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {vista === 'sellos' && (
          <div className="cristal-surface p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <div>
                <h2 className="text-xl font-bold">Pasaporte de sellos</h2>
                <p className="text-[13px] text-text-2">Visita stands del recorrido y registra tus sellos para desbloquear recompensas.</p>
              </div>
              <span className="rounded-full bg-[#14644E] px-3.5 py-1 text-[13px] font-semibold text-white">
                {sellos.length} de {Math.max(standsMapa.length, 4)} sellos
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {(standsMapa.length > 0 ? standsMapa : [
                { _k: 's1', nombre: 'Stand principal', codigo: 'A1' },
                { _k: 's2', nombre: 'Zona innovación', codigo: 'B2' },
                { _k: 's3', nombre: 'Arena torneos', codigo: 'C3' },
                { _k: 's4', nombre: 'Plazoleta gastronómica', codigo: 'G1' },
              ]).map((st, idx) => {
                const sid = st._k || st.id || `st-${idx}`;
                const listo = sellos.includes(sid);
                return (
                  <div key={sid} className="rounded-2xl border border-border-1 p-4 flex items-center justify-between gap-3">
                    <div>
                      <div className="font-semibold text-[14px]">{st.nombre || `Stand ${idx + 1}`}</div>
                      <div className="text-[12px] text-text-2">{listo ? 'Sello registrado' : 'Pendiente por visitar'}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => marcarSello(sid)}
                      disabled={listo}
                      className={`cristal-touch cristal-press rounded-2xl px-3.5 py-2 text-[13px] font-semibold ${
                        listo
                          ? 'bg-[#14644E]/15 text-[#14644E] dark:text-[#6EE7B7]'
                          : 'bg-[#141417] text-white dark:bg-[#FFDB65] dark:text-[#141417]'
                      }`}
                    >
                      {listo ? 'Sellado' : 'Registrar'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </main>

      {/* Drawer "Más" en móvil */}
      {menuMas && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/50 backdrop-blur-sm" onClick={() => setMenuMas(false)}>
          <div className="cristal-surface w-full rounded-b-none rounded-t-3xl p-5 space-y-2.5" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between pb-1">
              <span className="text-[15px] font-bold">Más en {evento.titulo}</span>
              <button type="button" onClick={() => setMenuMas(false)} className="text-[13px] font-semibold text-text-2">Cerrar</button>
            </div>
            <button type="button" onClick={() => { setVista('sellos'); setMenuMas(false); }} className="cristal-touch w-full text-left rounded-2xl border border-border-1 px-4 py-3 text-[14px] font-semibold">
              Pasaporte de sellos ({sellos.length})
            </button>
            <Link to={`/explorar/${slug}/gastronomia`} className="cristal-touch block rounded-2xl border border-border-1 px-4 py-3 text-[14px] font-semibold">
              Plazoleta gastronómica y pedidos
            </Link>
            <Link to={`/explorar/${slug}/torneo`} className="cristal-touch block rounded-2xl border border-border-1 px-4 py-3 text-[14px] font-semibold">
              Arena y Torneos en vivo
            </Link>
            <Link to={`/explorar/${slug}/rueda`} className="cristal-touch block rounded-2xl border border-border-1 px-4 py-3 text-[14px] font-semibold">
              Rueda de negocios B2B
            </Link>
            <Link to="/recuperar-compra" className="cristal-touch block rounded-2xl border border-border-1 px-4 py-3 text-[14px] font-semibold">
              Recuperar mis boletas
            </Link>
          </div>
        </div>
      )}

      <MobileBottomNav
        items={PERSPECTIVAS_EVENTO.visitante.mobileBar}
        activeId={PERSPECTIVAS_EVENTO.visitante.mobileBar.find((m) => m.vista === vista)?.id || null}
        onSelect={(m) => setVista(m.vista)}
        onMore={() => setMenuMas(true)}
      />
    </div>
  );
}
