import { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { eventosApi } from '../../api/eventos.js';
import { vacantesApi, formatoPago } from '../../api/vacantes.js';
import { useI18n } from '../../context/I18nContext.jsx';
import DetalleVacante from '../vacantes/DetalleVacante.jsx';
import { ESTADO_EXPLORADOR } from '../../lib/origenExplorador.js';
import { CASOS_DESTACADOS_OFICIALES } from '../../data/casosDestacadosCatalogo.js';

/* Vitrina pública interactiva de GESTEK:
   Eventos públicos con búsqueda y filtros en vivo + Bolsa de vacantes para eventos. */

const CATEGORIAS = [
  { id: 'eventos',  label: 'Eventos públicos', sub: 'Ferias, congresos, festivales y torneos' },
  { id: 'vacantes', label: 'Vacantes para eventos', sub: 'Logística, puerta, producción, cocina y staff' },
];

export default function ExplorarPage() {
  const { t, lang } = useI18n();
  const [categoria, setCategoria] = useState(() => (
    new URLSearchParams(window.location.search).get('ver') === 'vacantes' ? 'vacantes' : 'eventos'
  ));

  const cambiar = (id) => {
    setCategoria(id);
    const url = new URL(window.location.href);
    if (id === 'eventos') url.searchParams.delete('ver');
    else url.searchParams.set('ver', id);
    window.history.replaceState({}, '', url);
  };

  const { search } = useLocation();
  useEffect(() => {
    setCategoria(new URLSearchParams(search).get('ver') === 'vacantes' ? 'vacantes' : 'eventos');
  }, [search]);

  return (
    <section className="px-4 sm:px-6 lg:px-10 py-10 sm:py-14 max-w-[1440px] mx-auto space-y-8">
      {/* Encabezado amplio con selector interactivo de vitrina */}
      <header className="rounded-3xl border border-border-2 bg-surface/65 p-6 sm:p-10">
        <div className="grid lg:grid-cols-[1.15fr_0.85fr] gap-6 items-end">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-[#FFDB65]/20 border border-[#FFDB65]/40 px-3.5 py-1 text-[13px] font-bold uppercase tracking-wider text-text-1">
              <span className="h-2 w-2 rounded-full bg-[#FFDB65]" />
              {t('Explorar GESTEK')}
            </p>
            <h1 className="mt-4 text-[34px] sm:text-[52px] font-bold font-display tracking-tight text-text-1 leading-[1.06]">
              {categoria === 'eventos' ? t('Eventos públicos en vivo') : t('Trabaja en eventos reales')}
            </h1>
            <p className="mt-3 text-[16.5px] sm:text-[18.5px] text-text-2 max-w-2xl leading-relaxed">
              {categoria === 'eventos'
                ? t('Descubre qué se está organizando con GESTEK ahora mismo. Filtra por ciudad o tema, reserva tu cupo o compra tu boleta desde la página pública de cada evento.')
                : t('Los organizadores publican aquí el personal que necesitan: logística, ingreso, sonido, cocina y guías. Arma tu perfil una vez y postúlate con un clic.')}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {CATEGORIAS.map((c) => {
              const activa = categoria === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => cambiar(c.id)}
                  aria-pressed={activa}
                  className={`rounded-2xl border p-4 text-left transition-all ${
                    activa
                      ? 'border-[#FFDB65] bg-[#FFDB65]/15 text-text-1 shadow-sm'
                      : 'border-border-2 bg-surface hover:bg-surface-2 text-text-2'
                  }`}
                >
                  <p className="text-[16px] font-bold text-text-1">{t(c.label)}</p>
                  <p className="mt-1 text-[13.5px] text-text-2 leading-snug">{c.sub}</p>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {categoria === 'eventos' ? <ListaEventos t={t} lang={lang} /> : <ListaVacantes t={t} />}

      {/* Franja inferior hacia casos culminados destacados */}
      <div className="rounded-3xl border border-border-2 bg-surface/50 p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <p className="text-[12.5px] font-bold uppercase tracking-wider text-primary">Eventos destacados culminados</p>
          <h2 className="text-[22px] sm:text-[26px] font-bold font-display text-text-1">
            Conoce cómo operaron {CASOS_DESTACADOS_OFICIALES.map((c) => c.titulo).join(' y ')}
          </h2>
          <p className="text-[15px] text-text-2">
            Explora los recorridos interactivos con galería real, problemáticas de campo y soluciones ya integradas.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {CASOS_DESTACADOS_OFICIALES.map((c) => (
            <Link key={c.slug} to={`/casos/${c.slug}`} className="gk-btn !px-5 !py-2.5 !text-[14.5px]">
              {c.titulo}
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ─────────── Eventos con búsqueda y filtros interactivos ─────────── */
function ListaEventos({ t, lang }) {
  const [eventos, setEventos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [filtroCat, setFiltroCat] = useState('todos');

  useEffect(() => {
    setLoading(true);
    eventosApi.publicos({ limit: 60 })
      .then((d) => setEventos(d.eventos || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const categoriasDisponibles = useMemo(() => {
    const set = new Set();
    for (const ev of eventos) {
      const n = ev.categoria?.nombre;
      if (n) set.add(n);
    }
    return ['todos', ...Array.from(set)];
  }, [eventos]);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return eventos.filter((ev) => {
      const catOk = filtroCat === 'todos' || (ev.categoria?.nombre || '') === filtroCat;
      if (!catOk) return false;
      if (!q) return true;
      const texto = [ev.titulo, ev.location_nombre, ev.categoria?.nombre, ev.organizador?.empresa, ev.organizador?.nombre]
        .filter(Boolean).join(' ').toLowerCase();
      return texto.includes(q);
    });
  }, [eventos, busqueda, filtroCat]);

  const fmt = (d) => (d
    ? new Date(d).toLocaleDateString(lang === 'en' ? 'en-US' : 'es-CO', { day: '2-digit', month: 'short', year: 'numeric' })
    : '');

  if (loading) return <Esqueleto />;
  if (error) return <p className="text-center text-[15.5px] text-danger py-12">{error}</p>;

  return (
    <div className="space-y-6">
      {/* Barra interactiva de búsqueda y chips de categoría */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-border-2 bg-surface/55 p-4">
        <input
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar por nombre del evento, ciudad o categoría..."
          className="w-full md:max-w-md rounded-xl border border-border-2 bg-bg px-4 py-2.5 text-[15.5px] text-text-1 focus:outline-none focus:ring-2 focus:ring-primary/40"
        />
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {categoriasDisponibles.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setFiltroCat(cat)}
              className={`shrink-0 rounded-xl px-4 py-2 text-[14px] font-semibold transition-all ${
                filtroCat === cat
                  ? 'bg-[#FFDB65] text-[#141417]'
                  : 'bg-surface-2 text-text-2 hover:text-text-1'
              }`}
            >
              {cat === 'todos' ? 'Todos' : cat}
            </button>
          ))}
        </div>
      </div>

      {!filtrados.length ? (
        <div className="rounded-3xl border border-border-2 bg-surface/40 px-6 py-14 text-center space-y-3">
          <p className="text-[18px] font-semibold text-text-1">
            {eventos.length ? 'No encontramos eventos con ese filtro' : t('Aún no hay eventos públicos. Vuelve pronto.')}
          </p>
          {eventos.length > 0 && (
            <button
              type="button"
              onClick={() => { setBusqueda(''); setFiltroCat('todos'); }}
              className="gk-btn !px-5 !py-2.5 !text-[14.5px]"
            >
              Limpiar filtros
            </button>
          )}
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtrados.map((ev) => (
            <Link
              key={ev.id}
              to={`/explorar/${ev.slug}`}
              state={ESTADO_EXPLORADOR}
              className="group rounded-3xl border border-border-2 bg-surface/60 hover:bg-surface/90 hover:border-primary/50 hover:-translate-y-0.5 transition-all overflow-hidden flex flex-col shadow-sm"
            >
              <div className="relative aspect-video bg-gradient-to-br from-primary/20 via-accent/10 to-bg flex items-center justify-center border-b border-border overflow-hidden">
                {(ev.cover_url || ev.gallery?.[0])
                  ? <img src={ev.cover_url || ev.gallery[0]} alt={ev.titulo} loading="lazy" decoding="async" className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  : <span className="text-[13px] font-bold text-text-3 uppercase tracking-widest">{ev.categoria?.nombre || t('Evento')}</span>}
                {ev.categoria?.nombre && (
                  <span className="absolute top-3 left-3 rounded-full bg-black/70 backdrop-blur px-3 py-1 text-[12px] font-semibold text-[#FFDB65]">
                    {ev.categoria.nombre}
                  </span>
                )}
              </div>
              <div className="p-6 flex-1 flex flex-col">
                <h2 className="text-[20px] font-bold text-text-1 mb-2 group-hover:text-primary transition-colors line-clamp-2 leading-snug">
                  {ev.titulo}
                </h2>
                <p className="text-[14.5px] text-text-2 mb-5">
                  {fmt(ev.fecha_inicio)}{ev.location_nombre ? ` · ${ev.location_nombre}` : ''}
                </p>
                <div className="mt-auto flex items-center justify-between gap-3 pt-4 border-t border-border">
                  <span className="text-[13.5px] text-text-3 truncate">
                    {ev.organizador?.empresa || ev.organizador?.nombre || 'Evento público'}
                  </span>
                  <span className="rounded-xl bg-[#FFDB65] px-3.5 py-1.5 text-[13.5px] font-bold text-[#141417] shrink-0">
                    {t('Ver evento')}
                  </span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

/* ─────────── Vacantes con filtros interactivos ─────────── */
function ListaVacantes({ t }) {
  const [vacantes, setVacantes] = useState([]);
  const [abierta, setAbierta] = useState(null);
  const [estado, setEstado] = useState('cargando');
  const [error, setError] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [modalidad, setModalidad] = useState('todas');

  const cargar = useCallback(() => {
    setEstado('cargando');
    vacantesApi.explorar({})
      .then((d) => { setVacantes(d.vacantes || []); setEstado('ok'); })
      .catch((e) => {
        if (e?.status === 401 || e?.status === 403) { setEstado('sesion'); return; }
        setError(e?.message || String(e));
        setEstado('error');
      });
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  const filtradas = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return vacantes.filter((v) => {
      const mod = String(v.modalidad || '').toLowerCase();
      if (modalidad !== 'todas' && mod !== modalidad) return false;
      if (!q) return true;
      const texto = [v.titulo, v.evento?.titulo, v.rol?.nombre, v.ciudad, v.modalidad]
        .filter(Boolean).join(' ').toLowerCase();
      return texto.includes(q);
    });
  }, [vacantes, busqueda, modalidad]);

  if (estado === 'cargando') return <Esqueleto alto="h-52" />;

  if (estado === 'sesion') return (
    <div className="rounded-3xl border border-border-2 bg-surface/55 px-6 py-16 text-center space-y-4">
      <h2 className="text-[24px] font-bold text-text-1">{t('Entra para ver las vacantes')}</h2>
      <p className="text-[16px] text-text-2 max-w-lg mx-auto">
        {t('Necesitas una cuenta para ver las ofertas y postularte. Crearla toma menos de un minuto y también te sirve para comprar boletas.')}
      </p>
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
        <Link to="/register" className="gk-btn gk-btn-gold !px-7 !py-3.5 !text-[15.5px]">
          {t('Crear cuenta gratis')}
        </Link>
        <Link to="/login" className="gk-btn !px-7 !py-3.5 !text-[15.5px]">
          {t('Iniciar sesión')}
        </Link>
      </div>
    </div>
  );

  if (estado === 'error') return <p className="text-center text-[15.5px] text-danger py-12">{error}</p>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-border-2 bg-surface/55 p-4">
        <input
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar por rol, ciudad o evento..."
          className="w-full md:max-w-md rounded-xl border border-border-2 bg-bg px-4 py-2.5 text-[15.5px] text-text-1 focus:outline-none focus:ring-2 focus:ring-primary/40"
        />
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {[
            { id: 'todas', label: 'Todas' },
            { id: 'presencial', label: 'Presencial' },
            { id: 'hibrido', label: 'Híbrido' },
            { id: 'remoto', label: 'Remoto' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setModalidad(m.id)}
              className={`shrink-0 rounded-xl px-4 py-2 text-[14px] font-semibold transition-all ${
                modalidad === m.id
                  ? 'bg-[#FFDB65] text-[#141417]'
                  : 'bg-surface-2 text-text-2 hover:text-text-1'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {!filtradas.length ? (
        <div className="rounded-3xl border border-border-2 bg-surface/40 px-6 py-14 text-center space-y-3">
          <p className="text-[18px] font-semibold text-text-1">
            {vacantes.length ? 'No hay vacantes con ese filtro' : t('Todavía no hay vacantes abiertas. Vuelve pronto.')}
          </p>
          <p className="text-[15px] text-text-2 max-w-md mx-auto">
            ¿Organizas un evento y necesitas staff de puerta, logística o producción? Publica tus vacantes desde tu panel.
          </p>
          <div className="pt-2">
            <Link to="/register" className="gk-btn gk-btn-gold !px-6 !py-3 !text-[15px]">
              Publicar vacantes en mi evento
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtradas.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setAbierta(v.id)}
              className="group text-left rounded-3xl border border-border-2 bg-surface/60 hover:bg-surface/90 hover:border-primary/50 hover:-translate-y-0.5 transition-all p-6 flex flex-col gap-3.5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-[19px] font-bold text-text-1 leading-snug line-clamp-2 group-hover:text-primary transition-colors">
                    {v.titulo}
                  </h2>
                  <p className="text-[14px] text-text-3 truncate mt-1">{v.evento?.titulo}</p>
                </div>
                {v.destacada && (
                  <span className="text-[11px] font-bold uppercase tracking-wider bg-[#FFDB65] text-[#141417] px-2.5 py-1 rounded-lg flex-shrink-0">
                    {t('Destacada')}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {v.rol?.nombre && <Etiqueta>{v.rol.nombre}</Etiqueta>}
                {v.ciudad && <Etiqueta>{v.ciudad}</Etiqueta>}
                {v.modalidad && (
                  <Etiqueta>{t(String(v.modalidad).charAt(0).toUpperCase() + String(v.modalidad).slice(1))}</Etiqueta>
                )}
              </div>

              <div className="mt-auto pt-4 border-t border-border flex items-center justify-between gap-3">
                <p className="text-[16px] font-bold text-success tabular-nums">
                  {formatoPago(v.pago_monto, v.pago_moneda, v.pago_periodo)}
                </p>
                <span className="text-[13.5px] font-semibold text-primary">Ver detalle</span>
              </div>
            </button>
          ))}
          {abierta && (
            <DetalleVacante id={abierta} onClose={() => setAbierta(null)} onPostulado={cargar} />
          )}
        </div>
      )}
    </div>
  );
}

const Etiqueta = ({ children }) => (
  <span className="text-[12.5px] font-medium bg-surface-2 text-text-2 px-3 py-1 rounded-full">{children}</span>
);

const Esqueleto = ({ alto = 'h-72' }) => (
  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
    {[...Array(6)].map((_, i) => (
      <div key={i} className={`${alto} rounded-3xl border border-border bg-surface/40 animate-pulse`} />
    ))}
  </div>
);
