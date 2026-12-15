/* src/pages/modulos/TodosModulosPage.jsx — Directorio de las 44 opciones en 9 grupos (CU11). */

import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { eventosApi } from '../../api/eventos.js';

const GRUPOS_MODULOS = [
  {
    id: 'resumen',
    titulo: 'Resumen',
    items: [
      { nombre: 'Vida del evento (Resumen)', s: 'resumen', t: 'general' },
      { nombre: 'Analytics', s: 'resumen', t: 'analytics' },
      { nombre: 'Reporte de cierre', s: 'resumen', t: 'reporte' },
    ],
  },
  {
    id: 'pagina',
    titulo: 'Tu página',
    items: [
      { nombre: 'Landing pública', s: 'pagina', t: 'landing' },
      { nombre: 'Publicación y revisiones', s: 'pagina', t: 'publicacion' },
      { nombre: 'Formularios de inscripción', s: 'pagina', t: 'formularios' },
      { nombre: 'Marca del evento', s: 'pagina', t: 'whitelabel' },
      { nombre: 'Visibilidad en buscadores (SEO)', s: 'pagina', t: 'seo' },
    ],
  },
  {
    id: 'actividades',
    titulo: 'Actividades del evento',
    items: [
      { nombre: 'Calendario y subeventos', s: 'actividades', t: 'calendario' },
      { nombre: 'Control de torneos', s: 'actividades', t: 'torneos' },
      { nombre: 'Rueda de negocios', s: 'actividades', t: 'networking' },
      { nombre: 'Ponentes y perfiles (Speakers)', s: 'actividades', t: 'speakers' },
      { nombre: 'Clasificación y ranking', s: 'actividades', t: 'ranking' },
    ],
  },
  {
    id: 'zonas',
    titulo: 'Zonas del evento',
    items: [
      { nombre: 'Zonas de interés', s: 'zonas', t: 'zonas' },
      { nombre: 'Mapa del evento (2D / 3D)', s: 'zonas', t: 'mapa' },
      { nombre: 'Aforo por zonas', s: 'zonas', t: 'aforo' },
      { nombre: 'Stands y expositores', s: 'zonas', t: 'stands' },
      { nombre: 'Accesos e ingresos', s: 'zonas', t: 'accesos' },
      { nombre: 'Gastronomía y plazoleta POS', s: 'zonas', t: 'gastronomia' },
    ],
  },
  {
    id: 'comercial',
    titulo: 'Entradas y dinero',
    items: [
      { nombre: 'Creación de boletas', s: 'comercial', t: 'boletas' },
      { nombre: 'Lo que incluye la boleta', s: 'comercial', t: 'derechos' },
      { nombre: 'Plano de venta', s: 'comercial', t: 'plano' },
      { nombre: 'Proceso de compra', s: 'comercial', t: 'checkout' },
      { nombre: 'Promociones y códigos', s: 'comercial', t: 'promociones' },
      { nombre: 'Pagos y pasarelas', s: 'comercial', t: 'pagos' },
      { nombre: 'Dinero y conciliación', s: 'comercial', t: 'dinero' },
      { nombre: 'Facturación', s: 'comercial', t: 'facturacion' },
    ],
  },
  {
    id: 'asistentes',
    titulo: 'Asistentes',
    items: [
      { nombre: 'Clientes y asistentes', s: 'asistentes', t: 'clientes' },
      { nombre: 'Escáner de entrada', s: 'asistentes', t: 'checkin' },
      { nombre: 'Acreditación y manillas', s: 'asistentes', t: 'acreditacion' },
      { nombre: 'Quién entra (Acreditados)', s: 'asistentes', t: 'acreditados' },
      { nombre: 'Invitaciones y lista de espera', s: 'asistentes', t: 'previos' },
      { nombre: 'Ingresos por hora', s: 'asistentes', t: 'porhora' },
    ],
  },
  {
    id: 'equipo',
    titulo: 'Equipo y tareas',
    items: [
      { nombre: 'Equipo y roles', s: 'equipo', t: 'equipo' },
      { nombre: 'Tareas del evento', s: 'equipo', t: 'tareas' },
      { nombre: 'Vacantes y postulaciones', s: 'equipo', t: 'vacantes' },
      { nombre: 'Sugerencias y reportes', s: 'equipo', t: 'solicitudes' },
      { nombre: 'Operación, custodia e insumos', s: 'equipo', t: 'operacion' },
      { nombre: 'Documentos y protocolos', s: 'equipo', t: 'documentos' },
    ],
  },
  {
    id: 'mensajes',
    titulo: 'Mensajes',
    items: [
      { nombre: 'Chats por sector', s: 'mensajes', t: 'chat' },
      { nombre: 'Anuncios al público y staff', s: 'mensajes', t: 'anuncios' },
      { nombre: 'Correos y plantillas', s: 'mensajes', t: 'emails' },
    ],
  },
  {
    id: 'configuracion',
    titulo: 'Configuración',
    items: [
      { nombre: 'Configuración general', s: 'configuracion', t: 'general' },
      { nombre: 'Integraciones y API', s: 'configuracion', t: 'integraciones' },
      { nombre: 'Automatizaciones', s: 'configuracion', t: 'automatizaciones' },
    ],
  },
];

const normalizar = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();

export default function TodosModulosPage() {
  const navigate = useNavigate();
  const [evento, setEvento] = useState(null);
  const [query, setQuery] = useState('');
  const [abiertos, setAbiertos] = useState(() => new Set(['resumen']));

  useEffect(() => {
    let vivo = true;
    eventosApi.list({ limit: 5 })
      .then((d) => {
        if (!vivo) return;
        const l = d?.eventos || [];
        setEvento(l.find((e) => ['publicado', 'en_curso'].includes(e.estado)) || l[0] || null);
      })
      // Si no hay evento activo o falla la petición, los módulos redirigen a /eventos para elegir uno
      .catch(() => {});
    return () => { vivo = false; };
  }, []);

  const toggleGrupo = (id) => {
    setAbiertos((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const qNorm = normalizar(query);
  const gruposFiltrados = GRUPOS_MODULOS.map((g) => ({
    ...g,
    items: g.items.filter((it) => !qNorm || normalizar(`${g.titulo} ${it.nombre}`).includes(qNorm)),
  })).filter((g) => g.items.length > 0);

  const abrirModulo = (item) => {
    if (evento?.id) {
      navigate(`/eventos/${evento.id}?s=${item.s}&t=${item.t}`);
    } else {
      navigate('/eventos');
    }
  };

  return (
    <div className="space-y-6 py-2">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <p className="gk-kicker">
            {evento ? `${evento.titulo} · Organización` : 'Organización'}
          </p>
          <h1 className="gk-h1 text-text-1 mt-1">Todos los módulos</h1>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          {evento && (
            <Link to={`/eventos/${evento.id}`} className="gk-btn">
              Ver resumen
            </Link>
          )}
          <Link to="/app/estilos" className="gk-btn">
            Ver estilos
          </Link>
        </div>
      </div>

      {evento && (
        <div className="rounded-[20px] bg-[#202126] text-white px-5 py-4 flex items-center justify-between gap-3 flex-wrap">
          <span className="text-[15px] font-medium flex items-center gap-2.5">
            <span className="text-[#FFDB65]">●</span>
            {evento.titulo} · Plazoleta y operación activas
          </span>
          <Link
            to={`/eventos/${evento.id}?s=zonas&t=gastronomia`}
            className="rounded-full bg-white text-[#141417] px-4 py-2 text-[14px] font-semibold hover:brightness-95 transition"
          >
            Gestionar locales
          </Link>
        </div>
      )}

      {/* Buscador CU11 */}
      <div className="flex items-center gap-3 bg-surface rounded-[20px] px-5 py-3 border border-border shadow-sm">
        <svg className="w-5 h-5 text-text-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <circle cx="11" cy="11" r="7" /><path strokeLinecap="round" d="M20 20l-3.5-3.5" />
        </svg>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar entre 45 opciones (ej. boletas, mapa, torneo, gastronomía…)"
          className="flex-1 bg-transparent border-0 text-[16px] text-text-1 placeholder:text-text-3 focus:outline-none"
        />
        <span className="hidden sm:inline text-[13px] font-medium text-text-3">Ctrl K</span>
      </div>

      {/* Acordeón de 9 secciones */}
      <div className="space-y-2.5">
        {gruposFiltrados.map((g) => {
          const isOpen = qNorm ? true : abiertos.has(g.id);
          return (
            <section key={g.id} className="gk-sheet overflow-hidden">
              <button
                type="button"
                onClick={() => toggleGrupo(g.id)}
                aria-expanded={isOpen}
                className="w-full flex items-center gap-3.5 px-6 py-4 text-left hover:bg-surface-2/40 transition-colors"
              >
                <span className="text-[16px] font-semibold text-text-1 flex-1">{g.titulo}</span>
                <span className="text-[14px] text-text-2">{g.items.length}</span>
                <svg
                  className={`w-4 h-4 text-text-2 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`}
                  fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6" />
                </svg>
              </button>

              {isOpen && (
                <div className="divide-y divide-border border-t border-border">
                  {g.items.map((it) => (
                    <button
                      key={`${it.s}-${it.t}`}
                      type="button"
                      onClick={() => abrirModulo(it)}
                      className="w-full flex items-center justify-between px-8 py-3.5 text-left text-[15px] text-text-1 hover:bg-surface-2/50 transition-colors group"
                    >
                      <span>{it.nombre}</span>
                      <span className="text-text-2 transition-transform group-hover:translate-x-1">→</span>
                    </button>
                  ))}
                </div>
              )}
            </section>
          );
        })}
        {gruposFiltrados.length === 0 && (
          <p className="text-[15px] text-text-2 py-8 text-center">
            No hay coincidencias. Prueba con «boletas», «mapa» o «tareas».
          </p>
        )}
      </div>
    </div>
  );
}
