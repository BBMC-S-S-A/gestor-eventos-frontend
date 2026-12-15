/* src/components/cristal/ForjaCadenaQR.jsx — Forja 3D real, Cadena metálica y transición a QR (Cristal A).
 *
 * Implementa las especificaciones del Manual (págs. 21–24), `Gestek-Recorrido.html` y `Cristal-A.json`:
 *   - Cadena metálica 3D real en Three.js (arrastrable, acabados Oro / Plata / Bronce)
 *   - Secuencia de forja de 3.280 ms con chispas 3D y audio sincronizado silenciable:
 *       1.509 ms: Golpe-de-forja.wav
 *       2.240 ms: Doble-clin.wav (dos tensiones)
 *   - Transición Cadena 3D → QR plano sobre superficie 100% opaca con quiet zone de 4 módulos
 *   - Botón "Modo rápido en puerta" y respeto total a `prefers-reduced-motion` */

import { useState, useEffect, lazy, Suspense } from 'react';
import {
  CRISTAL_A,
  prefiereMovimientoReducido,
  estaSilenciado,
  fijarSilencio,
  reproducirSecuenciaForja,
} from '../../lib/cristalA.js';

const ForjaCadena3D = lazy(() => import('./ForjaCadena3D.jsx'));

const METALES = [
  { id: 'oro',    nombre: 'Oro Cristal A',  muestra: 'radial-gradient(circle at 32% 22%, #fff6d0, #ffdb65 40%, #8a6412 85%)' },
  { id: 'plata',  nombre: 'Plata Pulida',   muestra: 'radial-gradient(circle at 32% 22%, #ffffff, #d3d7e2 45%, #5b6170 85%)' },
  { id: 'bronce', nombre: 'Bronce Forjado', muestra: 'radial-gradient(circle at 32% 22%, #ffe0c4, #d98e54 42%, #6b3510 85%)' },
];

export default function ForjaCadenaQR({
  eslabones = [
    { id: 'cuenta', label: 'Cuenta', listo: true },
    { id: 'pago',   label: 'Pago',   listo: true },
    { id: 'pase',   label: 'Pase',   listo: true },
    { id: 'puerta', label: 'Puerta', listo: false },
  ],
  qrRender = null,
  codigo = '',
  forjarAlMontar = false,
  modoRapidoInicial = false,
  altura3D = 260,
}) {
  const reducido = prefiereMovimientoReducido();
  const [silencio, setSilencio] = useState(estaSilenciado());
  const [metal, setMetal] = useState('oro');
  const [fase, setFase] = useState(reducido || modoRapidoInicial ? 'qr' : (forjarAlMontar ? 'forjando' : 'cadena'));

  useEffect(() => {
    if (fase !== 'forjando' || reducido) return undefined;
    const cancelarAudio = reproducirSecuenciaForja({ silenciado: silencio });
    const tFin = window.setTimeout(() => setFase('qr'), CRISTAL_A.motion.forgeMs);
    return () => {
      cancelarAudio();
      window.clearTimeout(tFin);
    };
  }, [fase, silencio, reducido]);

  const alternarSilencio = () => {
    const nuevo = !silencio;
    setSilencio(nuevo);
    fijarSilencio(nuevo);
  };

  const iniciarForja = () => {
    if (reducido) {
      setFase('qr');
      return;
    }
    setFase('forjando');
  };

  const eslabonesListos = eslabones.filter((e) => e.listo).length;

  return (
    <section
      aria-label="Cadena 3D de módulos y pase QR"
      className="cristal-surface p-5 sm:p-6 space-y-4 w-full"
      data-testid="forja-cadena-qr"
    >
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <h3 className="text-lg font-bold tracking-tight text-text-1">
            {fase === 'qr' ? 'Pase QR verificado' : 'Forja Cadena 3D'}
          </h3>
          <p className="text-sm text-text-2">
            {fase === 'forjando'
              ? 'Forjando pase con golpe y doble clin…'
              : fase === 'qr'
                ? 'Superficie opaca de alto contraste para lectura en puerta.'
                : 'Arrastra la cadena 3D para girarla o fórjala para revelar el pase QR.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={alternarSilencio}
            className="cristal-touch cristal-press rounded-2xl border border-border-1 px-3.5 py-2 text-sm font-medium text-text-2 hover:text-text-1"
            aria-pressed={silencio}
          >
            {silencio ? 'Sin sonido' : 'Sonido activo'}
          </button>
          <button
            type="button"
            onClick={() => setFase((f) => (f === 'qr' ? 'cadena' : 'qr'))}
            className="cristal-touch cristal-press rounded-2xl border border-border-1 px-3.5 py-2 text-sm font-semibold text-text-1"
          >
            {fase === 'qr' ? 'Ver cadena 3D' : 'Modo rápido en puerta'}
          </button>
        </div>
      </div>

      {fase !== 'qr' ? (
        <div
          className="rounded-3xl p-4 sm:p-5 text-white overflow-hidden space-y-4"
          style={{ background: 'radial-gradient(ellipse at 50% 35%, #47413d, #1c1c22 54%, #131317 90%)' }}
        >
          {/* Visor 3D metálico interactivo */}
          <Suspense fallback={<div className="h-[240px] flex items-center justify-center text-sm text-white/75">Preparando cadena 3D…</div>}>
            <ForjaCadena3D
              metal={metal}
              forjando={fase === 'forjando'}
              eslabonesListos={eslabonesListos}
              altura={altura3D}
            />
          </Suspense>

          {/* Selector de acabado metálico + eslabones */}
          <div className="flex items-center justify-between gap-3 flex-wrap px-1">
            <div className="flex items-center gap-2 flex-wrap">
              {METALES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMetal(m.id)}
                  className={`cristal-press inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition-all ${
                    metal === m.id
                      ? 'bg-white text-[#141417] font-semibold'
                      : 'bg-white/10 text-white/85 hover:bg-white/20'
                  }`}
                >
                  <span className="h-4 w-4 rounded-full shrink-0" style={{ background: m.muestra }} />
                  {m.nombre}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {eslabones.map((e, idx) => (
                <span
                  key={e.id || idx}
                  className={`rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
                    e.listo || fase === 'forjando'
                      ? 'bg-[#FFDB65] text-[#141417]'
                      : 'bg-white/15 text-white/75'
                  }`}
                >
                  {e.label}
                </span>
              ))}
            </div>
          </div>

          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={iniciarForja}
              disabled={fase === 'forjando'}
              className="cristal-touch cristal-press rounded-2xl bg-[#FFDB65] px-6 py-3 text-base font-bold text-[#141417] shadow-md hover:brightness-105 disabled:opacity-70"
            >
              {fase === 'forjando' ? 'Forjando pase QR…' : 'Forjar y revelar QR'}
            </button>
          </div>
        </div>
      ) : (
        /* Superficie 100% opaca con quiet zone mínima de 4 módulos (Cristal A pág. 24) */
        <div className="flex flex-col items-center justify-center rounded-3xl bg-white p-6 text-[#141417] border border-black/10">
          <div className="p-4 bg-white rounded-2xl">
            {qrRender || (
              <div className="flex h-48 w-48 items-center justify-center rounded-xl border-2 border-dashed border-[#141417]/25 font-mono text-base font-bold">
                {codigo || 'QR-GESTEK'}
              </div>
            )}
          </div>
          {codigo && (
            <div className="mt-2 font-mono text-base font-bold tracking-wider text-[#141417]">
              {codigo}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
