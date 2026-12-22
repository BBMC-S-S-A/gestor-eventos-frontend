/* src/pages/public/MapaPublicoPage.jsx
 * Plano público del evento con concurrencia exacta en vivo, animación de fuego
 * en la zona más concurrida y registro automático de visita al escanear QR de stand. */
import { useEffect, useState, useCallback } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { eventosApi } from '../../api/eventos.js';
import { trazabilidadApi } from '../../api/trazabilidad.js';
import { useSondeo } from '../../hooks/useSondeo.js';
import GLoader from '../../components/ui/GLoader.jsx';
import BarraEvento from '../../components/public/BarraEvento.jsx';
import EventoNoEncontrado from '../../components/public/EventoNoEncontrado.jsx';
import MapaDualRecinto from '../../features/mapa/MapaDualRecinto.jsx';
import { esEventoDemo } from '../../lib/esEventoDemo.js';

export default function MapaPublicoPage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const standQrId = searchParams.get('stand');
  const destinoParam = searchParams.get('destino') || searchParams.get('zona') || '';

  const [evento, setEvento] = useState(undefined);
  const [calor, setCalor] = useState(null);
  const [fichaStand, setFichaStand] = useState(null);
  const [zonaSeleccionada, setZonaSeleccionada] = useState(destinoParam);

  useEffect(() => {
    if (!destinoParam) return;
    setZonaSeleccionada(destinoParam);
    const timer = window.setTimeout(() => {
      document.getElementById('mapa-interactivo-recinto')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 180);
    return () => window.clearTimeout(timer);
  }, [destinoParam]);

  useEffect(() => {
    let vivo = true;
    eventosApi.publicoBySlug(slug)
      .then((d) => { if (vivo) setEvento(d.evento); })
      .catch(() => { if (vivo) setEvento(null); });
    return () => { vivo = false; };
  }, [slug]);

  const cargarCalor = useCallback(async () => {
    if (!slug) return;
    try {
      const d = await trazabilidadApi.mapaCalorPublico(slug);
      setCalor(d);
    } catch { /* el mapa sigue visible aunque no haya telemetría en vivo */ }
  }, [slug]);

  useEffect(() => { cargarCalor(); }, [cargarCalor]);
  useSondeo(cargarCalor, 15000);

  /* Si el visitante llega escaneando el QR de un stand, registramos su visita automáticamente */
  useEffect(() => {
    if (!slug || !standQrId) return;
    let vivo = true;
    trazabilidadApi.registrarVisitaStand(slug, standQrId, { origen: 'qr' })
      .catch(() => null)
      .finally(() => {
        trazabilidadApi.fichaStand(slug, standQrId)
          .then((d) => { if (vivo && d?.stand) setFichaStand(d.stand); })
          // Si la ficha individual no responde, el mapa y el calor siguen visibles.
          .catch(() => {});
      });
    return () => { vivo = false; };
  }, [slug, standQrId]);

  if (evento === undefined) return (
    <section className="px-5 py-20 max-w-2xl mx-auto"><GLoader message="Cargando el mapa..." /></section>
  );

  if (!evento) return <EventoNoEncontrado />;

  const mapa = evento.page_json?.mapa || {};
  const tieneMapa = Boolean(
    esEventoDemo(slug)
    || mapa.imagen_url
    || mapa.modelo_3d_url
    || (mapa.marcadores && mapa.marcadores.length > 0),
  );
  const zonasEnVivo = Array.isArray(calor?.zonas) ? calor.zonas : [];
  const zonaFuego = calor?.zona_mas_concurrida || zonasEnVivo.find((z) => z.en_fuego) || null;

  return (
    <section className="px-4 sm:px-6 lg:px-10 py-10 max-w-[1440px] mx-auto space-y-6 cristal-route-enter">
      <BarraEvento actual="mapa" evento={evento} />

      {/* Ficha animada cuando el asistente acaba de escanear el QR de un stand */}
      {fichaStand && (
        <div className="gk-sheet p-5 border border-[#D6A526]/45 bg-[#FFF8E1]/60 dark:bg-[#FFDB65]/10 flex items-center justify-between gap-4 flex-wrap animate-[fadeUp_0.35s_ease-out]">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#14644E] text-white">
              Visita registrada por QR
            </span>
            <h2 className="gk-display text-[22px] text-text-1 leading-tight">
              {fichaStand.nombre} {fichaStand.stand_numero ? `· ${fichaStand.stand_numero}` : ''}
            </h2>
            <p className="text-sm text-text-2">
              {Number(fichaStand.personas_en_vivo || 0)} personas en este stand ahora · {Number(fichaStand.visitas_total || 0)} visitas acumuladas
            </p>
          </div>
          {fichaStand.en_fuego && (
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#EF4444] to-[#F59E0B] text-white text-xs font-bold shadow-sm animate-pulse">
              <FlameIcon /> Stand en tendencia
            </span>
          )}
        </div>
      )}

      {/* Concurrencia exacta en vivo + animación de fuego en la zona más concurrida */}
      {zonasEnVivo.length > 0 && (
        <div className="gk-sheet p-5 space-y-4">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <p className="gk-eyebrow">CONCURRENCIA EN VIVO</p>
              <h2 className="gk-display text-[22px] text-text-1">
                {Number(calor?.total_personas_en_vivo || 0).toLocaleString('es-CO')} personas recorriendo el evento ahora
              </h2>
            </div>
            {zonaFuego && (
              <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-full bg-gradient-to-r from-[#EF4444]/15 via-[#F59E0B]/20 to-[#FDE047]/20 border border-[#F59E0B]/45 text-[#B45309] dark:text-[#FDE047] text-[13px] font-bold">
                <span className="inline-flex text-[#EF4444] dark:text-[#FBBF24] animate-bounce"><FlameIcon /></span>
                <span>Más concurrida: {zonaFuego.nombre} ({Number(zonaFuego.personas_en_vivo || 0)})</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {zonasEnVivo.map((z) => {
              const activa = zonaSeleccionada === z.nombre;
              return (
                <button
                  key={z.zona_id}
                  type="button"
                  onClick={() => {
                    setZonaSeleccionada(z.nombre);
                    document.getElementById('mapa-interactivo-recinto')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }}
                  className={`text-left rounded-2xl p-4 border transition-all flex items-center justify-between gap-3 cursor-pointer hover:scale-[1.01] ${
                    activa
                      ? 'border-[#FFDB65] ring-2 ring-[#FFDB65]/40 bg-[#FFDB65]/15'
                      : z.en_fuego
                        ? 'border-[#F59E0B]/60 bg-gradient-to-br from-[#FFF8E1] to-[#FFEDD5]/70 dark:from-[#F59E0B]/15 dark:to-[#EF4444]/10 shadow-sm'
                        : 'border-border bg-surface-2/60 hover:border-border-2'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      {z.en_fuego && <span className="text-[#EF4444] dark:text-[#FBBF24] animate-pulse shrink-0"><FlameIcon /></span>}
                      <p className="text-[15px] font-bold text-text-1 truncate">{z.nombre}</p>
                    </div>
                    <p className="text-[12.5px] text-text-3 mt-0.5 tabular-nums">
                      {z.aforo_max ? `Ocupación ${Number(z.ocupacion_pct || 0)}%` : 'Zona abierta'}
                      {z.visitas_qr > 0 ? ` · ${z.visitas_qr} visitas QR` : ''} · Toca para ubicar
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-lg font-bold text-text-1 tabular-nums">
                      {Number(z.personas_en_vivo || 0).toLocaleString('es-CO')}
                    </span>
                    <span className="block text-[10.5px] uppercase tracking-wider text-text-3">personas</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div id="mapa-interactivo-recinto">
        {tieneMapa
          ? <MapaDualRecinto mapa={mapa} evento={evento} tituloEvento={evento.titulo} destinoExterno={zonaSeleccionada} slugEvento={slug} />
          : (
            <div className="rounded-3xl border border-border bg-surface/40 px-6 py-16 text-center">
              <p className="text-sm text-text-3">Este evento todavía no publicó su mapa.</p>
            </div>
          )}
      </div>
    </section>
  );
}

function FlameIcon() {
  return (
    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M13.5 2.2c.3 3.2-1.8 5.2-3.4 6.9-1.5 1.6-2.6 3.1-2.6 5.4a5.5 5.5 0 0011 0c0-3.4-2.2-5.9-3.6-8.1-.5-.8-1-2.4-1.4-4.2z" />
    </svg>
  );
}
