import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { eventosApi } from '../../api/eventos.js';
import { fmtNum, fmtFecha, colorSeguro } from '../../lib/casoExito.js';

/* Caso de éxito de un evento: la identidad del EVENTO (portada, marca, lugar),
   no la de la cuenta organizadora. Sólo cifras agregadas y anónimas. */

const RED_ETIQUETA = {
  instagram: 'Instagram', facebook: 'Facebook', x: 'X', twitter: 'X', tiktok: 'TikTok',
  youtube: 'YouTube', linkedin: 'LinkedIn', web: 'Sitio web', whatsapp: 'WhatsApp',
};

function Tile({ valor, etiqueta, acento }) {
  /* «Más de 5.000»: el «Más de» va chico arriba y la cifra grande, sin partirse. */
  const m = /^(más de|cerca de)\s+(.+)$/i.exec(String(valor));
  return (
    <div className="card p-4 sm:p-6">
      {m && <p className="text-xs sm:text-sm font-semibold uppercase tracking-wider text-text-3 mb-1">{m[1]}</p>}
      <p className="text-3xl sm:text-5xl font-extrabold leading-none tracking-tight" style={{ color: acento }}>{m ? m[2] : valor}</p>
      <p className="text-xs sm:text-sm text-text-2 mt-2">{etiqueta}</p>
    </div>
  );
}

export default function CasoExitoPage() {
  const { slug } = useParams();
  const [d, setD] = useState(null);
  const [estado, setEstado] = useState('cargando');

  useEffect(() => {
    let vivo = true;
    setEstado('cargando');
    eventosApi.casoPublico(slug)
      .then(r => { if (vivo) { setD(r); setEstado(r?.evento ? 'ok' : 'no'); } })
      .catch(e => { if (vivo) setEstado(e.response?.status === 404 ? 'no' : 'error'); });
    return () => { vivo = false; };
  }, [slug]);

  useEffect(() => {
    if (d?.evento?.titulo) document.title = `${d.caso?.titulo || d.evento.titulo} | Casos de éxito GESTEK`;
  }, [d]);

  if (estado === 'cargando') return <div className="max-w-5xl mx-auto px-4 py-16"><div className="card h-80 animate-pulse" /></div>;
  if (estado !== 'ok') {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-text-1">{estado === 'no' ? 'Este caso no está disponible' : 'No pudimos cargar el caso'}</h1>
        <Link to="/casos" className="btn-primary mt-6 inline-flex">Ver otros casos</Link>
      </div>
    );
  }

  const { evento: ev, caso = {}, metricas: m = {}, funciones_usadas: funciones = [] } = d;
  const br = ev.branding || {};
  const primario = colorSeguro(br.primary, '#C9A227');
  const fondo = colorSeguro(br.bg, '#070C18');
  const lugar = [ev.lugar, ev.ciudad].filter(Boolean).join(', ');
  const fechas = ev.fecha_fin && fmtFecha(ev.fecha_fin) !== fmtFecha(ev.fecha_inicio)
    ? `${fmtFecha(ev.fecha_inicio)} al ${fmtFecha(ev.fecha_fin)}` : fmtFecha(ev.fecha_inicio);

  /* Cifras que escribió soporte (ya redondeadas, «Más de X») van primero:
     no salen de las boletas de la plataforma sino de la fuente pública. */
  const curadas = (caso.cifras || []).map(x => ({ valor: x.valor, etiqueta: x.etiqueta }));
  const tiles = [
    ...curadas,
    m.asistentes > 0 && { valor: fmtNum(m.asistentes), etiqueta: 'asistentes que ingresaron' },
    m.boletas_emitidas > 0 && { valor: fmtNum(m.boletas_emitidas), etiqueta: 'boletas registradas' },
    m.tasa_asistencia > 0 && { valor: `${fmtNum(m.tasa_asistencia)}%`, etiqueta: 'tasa de asistencia' },
    m.ingreso_total != null && { valor: `$${fmtNum(m.ingreso_total)}`, etiqueta: 'recaudado en boletería (COP)' },
    m.actividades > 0 && { valor: fmtNum(m.actividades), etiqueta: 'actividades en agenda' },
    m.speakers > 0 && { valor: fmtNum(m.speakers), etiqueta: 'speakers' },
    m.expositores > 0 && { valor: fmtNum(m.expositores), etiqueta: 'expositores y stands' },
    m.torneos > 0 && { valor: fmtNum(m.torneos), etiqueta: 'torneos' },
    m.tipos_boleta > 0 && { valor: fmtNum(m.tipos_boleta), etiqueta: 'tipos de boleta' },
  ].filter(Boolean);

  const redes = (ev.redes || []).filter(r => /^https?:\/\//i.test(r?.url || ''));
  const galeria = (ev.gallery || []).filter(Boolean).slice(0, 9);

  return (
    <main className="pb-16">
      {/* Hero con portada y colores del evento */}
      <section className="relative overflow-hidden text-white" style={{ background: fondo }}>
        {ev.cover_url && <img src={ev.cover_url} alt="" className="absolute inset-0 w-full h-full object-cover opacity-50" />}
        <div className="absolute inset-0" style={{ background: `linear-gradient(to top, ${fondo} 5%, ${fondo}99 45%, transparent)` }} />
        <div className="relative max-w-5xl mx-auto px-4 sm:px-6 pt-24 pb-10 sm:pt-44 sm:pb-16">
          <Link to="/casos" className="text-xs text-white/70 hover:text-white">&larr; Casos de éxito</Link>
          {br.logo_url && <img src={br.logo_url} alt="" className="h-12 sm:h-16 w-auto mt-4 object-contain" />}
          <p className="text-xs font-semibold uppercase tracking-widest mt-4" style={{ color: primario }}>
            {[ev.categoria, 'Caso de éxito'].filter(Boolean).join(' · ')}
          </p>
          <h1 className="text-3xl sm:text-6xl font-extrabold leading-tight mt-2">{caso.titulo || ev.titulo}</h1>
          <p className="mt-3 text-sm sm:text-base text-white/80">{[fechas, lugar].filter(Boolean).join(' · ')}</p>
          {caso.resumen && <p className="mt-4 max-w-2xl text-base sm:text-lg text-white/90">{caso.resumen}</p>}
        </div>
      </section>

      <div className="max-w-5xl mx-auto px-4 sm:px-6">
        {tiles.length > 0 && (
          <section className="mt-8 sm:mt-12">
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
              {tiles.map(t => <Tile key={t.etiqueta} {...t} acento={primario} />)}
            </div>
            {m.pico?.hora && (
              <p className="text-sm text-text-2 mt-4">
                Pico de ingresos: <strong className="text-text-1">{fmtNum(m.pico.ingresos)} personas</strong> entraron en la franja de las {m.pico.hora}.
              </p>
            )}
          </section>
        )}

        {caso.necesidad && (
          <section className="mt-10">
            <h2 className="text-xl sm:text-2xl font-bold text-text-1 mb-3">La necesidad</h2>
            <p className="text-text-2 leading-relaxed">{caso.necesidad}</p>
          </section>
        )}

        {(caso.ayuda || []).length > 0 && (
          <section className="mt-10">
            <h2 className="text-xl sm:text-2xl font-bold text-text-1 mb-3">Cómo ayudó GESTEK</h2>
            <ul className="grid sm:grid-cols-2 gap-2">
              {caso.ayuda.map(x => (
                <li key={x} className="card p-3 text-sm text-text-1 flex gap-2"><span style={{ color: primario }}>&#10003;</span>{x}</li>
              ))}
            </ul>
          </section>
        )}

        {(caso.secciones || []).map(sec => (
          <section key={sec.titulo} className="mt-10">
            <h2 className="text-xl sm:text-2xl font-bold text-text-1 mb-3">{sec.titulo}</h2>
            <ul className="grid sm:grid-cols-2 gap-2">
              {sec.items.map(x => (
                <li key={x} className="card p-3 text-sm text-text-1">{x}</li>
              ))}
            </ul>
          </section>
        ))}

        {(caso.destacar || []).length > 0 && (
          <section className="mt-10">
            <h2 className="text-xl sm:text-2xl font-bold text-text-1 mb-3">Lo más destacado</h2>
            <ul className="grid sm:grid-cols-2 gap-2">
              {caso.destacar.map(x => (
                <li key={x} className="card p-3 text-sm text-text-1 flex gap-2"><span style={{ color: primario }}>&#10003;</span>{x}</li>
              ))}
            </ul>
          </section>
        )}

        {ev.descripcion && (
          <section className="mt-10">
            <h2 className="text-xl sm:text-2xl font-bold text-text-1 mb-3">Sobre el evento</h2>
            <p className="text-text-2 whitespace-pre-line leading-relaxed">{ev.descripcion}</p>
          </section>
        )}

        {funciones.length > 0 && (
          <section className="mt-10">
            <h2 className="text-xl sm:text-2xl font-bold text-text-1 mb-3">Funciones de GESTEK que usó</h2>
            <div className="flex flex-wrap gap-2">
              {funciones.map(f => (
                <span key={f} className="px-3 py-1.5 rounded-full text-sm border border-border-2 bg-surface text-text-1">{f}</span>
              ))}
            </div>
          </section>
        )}

        {galeria.length > 0 && (
          <section className="mt-10">
            <h2 className="text-xl sm:text-2xl font-bold text-text-1 mb-3">Galería</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-3">
              {galeria.map((u, i) => (
                <img key={u + i} src={u} alt="" loading="lazy" className="w-full aspect-[4/3] object-cover rounded-xl" />
              ))}
            </div>
          </section>
        )}

        {caso.testimonio && (
          <section className="mt-10">
            <blockquote className="card p-6 sm:p-10 border-l-4" style={{ borderLeftColor: primario }}>
              <p className="text-lg sm:text-2xl text-text-1 leading-snug italic">&ldquo;{caso.testimonio}&rdquo;</p>
              {caso.testimonio_autor && <footer className="mt-4 text-sm text-text-2">{caso.testimonio_autor}</footer>}
            </blockquote>
          </section>
        )}

        {redes.length > 0 && (
          <section className="mt-10">
            <h2 className="text-xl sm:text-2xl font-bold text-text-1 mb-3">Sigue al evento</h2>
            <div className="flex flex-wrap gap-2">
              {redes.map(r => (
                <a key={r.url} href={r.url} target="_blank" rel="noopener noreferrer" className="btn-secondary btn-sm">
                  {RED_ETIQUETA[String(r.tipo).toLowerCase()] || r.tipo}
                </a>
              ))}
            </div>
          </section>
        )}

        <section className="mt-12 card p-6 sm:p-10 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-text-1">¿Quieres un evento así?</h2>
          <p className="text-text-2 mt-2">Habla con GESTEK y monta el tuyo con las mismas herramientas.</p>
          <Link to="/register" className="btn-primary mt-5 inline-flex">Habla con GESTEK</Link>
        </section>
      </div>
    </main>
  );
}
