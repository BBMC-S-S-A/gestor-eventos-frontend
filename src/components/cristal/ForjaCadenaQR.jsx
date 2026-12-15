/* src/components/cristal/ForjaCadenaQR.jsx — Forja 3D, Cadena de eslabones y transición a QR (Cristal A).
 *
 * Implementa las especificaciones del Manual (págs. 21–24) y `Cristal-A.json`:
 *   - Cadena de eslabones ovalados metálicos (gris pendiente / oro #FFDB65 listo)
 *   - Secuencia de forja de 3.280 ms con audio sincronizado silenciable:
 *       1.509 ms: Golpe-de-forja.wav
 *       2.240 ms: Doble-clin.wav (dos tensiones)
 *   - Transición Cadena → QR plano sobre superficie opaca con quiet zone de 4 módulos
 *   - Botón "Modo rápido en puerta" y respeto total a `prefers-reduced-motion` */

import { useState, useEffect } from 'react';
import {
  CRISTAL_A,
  prefiereMovimientoReducido,
  estaSilenciado,
  fijarSilencio,
  reproducirSecuenciaForja,
} from '../../lib/cristalA.js';

export default function ForjaCadenaQR({
  eslabones = [
    { id: 'cuenta', label: 'Cuenta', listo: true },
    { id: 'pago', label: 'Pago', listo: true },
    { id: 'pase', label: 'Pase', listo: true },
    { id: 'puerta', label: 'Puerta', listo: false },
  ],
  qrRender = null,
  codigo = '',
  forjarAlMontar = false,
  modoRapidoInicial = false,
}) {
  const reducido = prefiereMovimientoReducido();
  const [silencio, setSilencio] = useState(estaSilenciado());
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

  return (
    <section
      aria-label="Cadena de módulos y pase QR"
      className="cristal-surface p-5 sm:p-6 space-y-4"
      data-testid="forja-cadena-qr"
    >
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div>
          <h3 className="text-[16px] font-semibold tracking-tight">
            {fase === 'qr' ? 'Pase QR listo' : 'Cadena del evento'}
          </h3>
          <p className="text-[13px] text-text-2">
            {fase === 'forjando'
              ? 'Forjando pase verificado...'
              : fase === 'qr'
                ? 'Superficie opaca de alto contraste para lectura en puerta.'
                : 'Cada eslabón dorado confirma un hito completado.'}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={alternarSilencio}
            className="cristal-touch cristal-press rounded-xl border border-border-1 px-3 py-1.5 text-[12px] font-medium text-text-2 hover:text-text-1"
            aria-pressed={silencio}
          >
            {silencio ? 'Sin sonido' : 'Sonido activo'}
          </button>
          <button
            type="button"
            onClick={() => setFase((f) => (f === 'qr' ? 'cadena' : 'qr'))}
            className="cristal-touch cristal-press rounded-xl border border-border-1 px-3 py-1.5 text-[12px] font-semibold text-text-1"
          >
            {fase === 'qr' ? 'Ver cadena' : 'Modo rápido en puerta'}
          </button>
        </div>
      </div>

      {fase !== 'qr' ? (
        <div className="rounded-3xl bg-[#141417] p-5 sm:p-6 text-white overflow-hidden">
          <div className="flex items-center justify-center gap-1.5 flex-wrap py-3">
            {eslabones.map((e, idx) => (
              <div key={e.id || idx} className="flex items-center">
                <div
                  className={`flex h-11 min-w-[66px] items-center justify-center whitespace-nowrap rounded-full border-2 px-3 text-[12px] font-semibold transition-all ${
                    e.listo || fase === 'forjando'
                      ? 'border-[#FFDB65] bg-gradient-to-br from-[#FFDB65] to-[#C9A227] text-[#141417] shadow-[0_0_24px_rgba(255,219,101,0.35)]'
                      : 'border-white/25 bg-white/10 text-white/75'
                  }`}
                  style={
                    fase === 'forjando' && !reducido
                      ? { transitionDuration: '600ms', transitionDelay: `${idx * 180}ms`, transform: 'scale(1.04)' }
                      : undefined
                  }
                >
                  {e.label}
                </div>
                {idx < eslabones.length - 1 && (
                  <div className={`hidden sm:block h-1 w-3 -mx-0.5 rounded-full ${e.listo ? 'bg-[#FFDB65]' : 'bg-white/20'}`} />
                )}
              </div>
            ))}
          </div>

          <div className="mt-4 flex justify-center">
            <button
              type="button"
              onClick={iniciarForja}
              disabled={fase === 'forjando'}
              className="cristal-touch cristal-press rounded-2xl bg-[#FFDB65] px-5 py-2.5 text-[14px] font-semibold text-[#141417] disabled:opacity-70"
            >
              {fase === 'forjando' ? 'Forjando pase...' : 'Revelar QR'}
            </button>
          </div>
        </div>
      ) : (
        /* Superficie 100% opaca con quiet zone mínima de 4 módulos (Cristal A pág. 24) */
        <div className="flex flex-col items-center justify-center rounded-3xl bg-white p-6 text-[#141417] border border-black/10">
          <div className="p-4 bg-white rounded-2xl">
            {qrRender || (
              <div className="flex h-48 w-48 items-center justify-center rounded-xl border-2 border-dashed border-[#141417]/25 font-mono text-[14px] font-bold">
                {codigo || 'QR-GESTEK'}
              </div>
            )}
          </div>
          {codigo && (
            <div className="mt-2 font-mono text-[15px] font-bold tracking-wider text-[#141417]">
              {codigo}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
