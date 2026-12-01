import { useEffect, useState } from 'react';
import { useParams, useSearchParams, useNavigate, Link } from 'react-router-dom';
import { eventosApi } from '../../api/eventos.js';
import GLoader from '../../components/ui/GLoader.jsx';

/* «Tus invitaciones» — a donde lleva el enlace personal ÚNICO de un invitado.
 *
 * 1 de diciembre de 2026: «si un mismo correo es invitado a varias entradas o
 * eventos debe aparecer dentro de un mismo enlace». El enlace es
 * `/explorar/<slug>/invitacion?inv=<token>`: el slug dice de qué organizador
 * es, y el servidor junta todas las entradas privadas de ese correo en todos
 * los eventos de ese organizador.
 *
 * Con un solo evento no hay nada que elegir: se salta directo a él, que es
 * donde está el aviso con sus entradas y el botón de registrarse. */

function fecha(e) {
  if (!e.fecha_inicio) return '';
  try {
    return new Date(e.fecha_inicio).toLocaleDateString('es-CO', {
      weekday: 'long', day: 'numeric', month: 'long', timeZone: e.timezone || 'America/Bogota',
    });
  } catch { return ''; }
}

export default function InvitacionesPage() {
  const { slug } = useParams();
  const [params] = useSearchParams();
  const inv = params.get('inv') || '';
  const navigate = useNavigate();
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!inv) { setError('Este enlace de invitación está incompleto.'); return; }
    let vivo = true;
    eventosApi.invitaciones(slug, inv)
      .then(d => {
        if (!vivo) return;
        if (d.invitaciones?.length === 1) {
          navigate(`/explorar/${d.invitaciones[0].slug}?inv=${encodeURIComponent(inv)}`, { replace: true });
          return;
        }
        setDatos(d);
      })
      .catch(e => { if (vivo) setError(e.response?.data?.error || 'No pudimos abrir tu invitación.'); });
    return () => { vivo = false; };
  }, [slug, inv, navigate]);

  if (error) {
    return (
      <div className="min-h-screen bg-bg flex items-center justify-center px-4">
        <div className="max-w-md text-center space-y-3">
          <p className="text-xs uppercase tracking-widest text-text-3">Invitación</p>
          <p className="text-lg font-semibold text-text-1">{error}</p>
          <p className="text-sm text-text-3">Si crees que es un error, escríbele a la organización que te invitó.</p>
        </div>
      </div>
    );
  }
  if (!datos) return <div className="min-h-screen bg-bg flex items-center justify-center"><GLoader /></div>;

  return (
    <div className="min-h-screen bg-bg px-4 py-10 sm:py-16">
      <div className="mx-auto max-w-2xl space-y-6">
        <header className="space-y-1">
          <p className="text-xs uppercase tracking-widest text-text-3">Tus invitaciones</p>
          <h1 className="text-2xl sm:text-3xl font-bold font-display text-text-1">
            {datos.invitaciones.length
              ? `Tienes invitaciones a ${datos.invitaciones.length} eventos`
              : 'No tienes invitaciones vigentes'}
          </h1>
          <p className="text-sm text-text-3">Para {datos.email}. Este enlace es personal: no lo compartas.</p>
        </header>

        <ul className="space-y-3">
          {datos.invitaciones.map(e => (
            <li key={e.slug} className="rounded-2xl border border-border bg-surface/60 overflow-hidden sm:flex">
              {e.cover_url && (
                <div className="sm:w-48 shrink-0 bg-surface-2" style={{ aspectRatio: '16 / 9' }}>
                  <img src={e.cover_url} alt="" className="w-full h-full object-contain" />
                </div>
              )}
              <div className="p-4 flex-1 min-w-0 space-y-2">
                <div>
                  <p className="text-base font-semibold text-text-1 break-words">{e.titulo}</p>
                  <p className="text-xs text-text-3">
                    {[fecha(e), e.location_nombre].filter(Boolean).join(' · ')}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {e.entradas.map(t => (
                    <span key={t.id} className="text-[11px] font-semibold uppercase tracking-wider px-2 py-1 rounded-md bg-surface-2 text-text-2">
                      {t.nombre}
                    </span>
                  ))}
                </div>
                <Link to={`/explorar/${e.slug}?inv=${encodeURIComponent(inv)}`}
                  className="btn-marca inline-block px-5 py-2 rounded-full text-sm font-semibold">
                  Ver y registrarme
                </Link>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
