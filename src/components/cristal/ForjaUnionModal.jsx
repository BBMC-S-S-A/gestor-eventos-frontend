/* src/components/cristal/ForjaUnionModal.jsx — Teatro 3D "Dos tirones, una unión" (Forja-y-cadena-QR.mp4 00:00–00:04).
 *
 * Reproduce la secuencia exacta de 3.280 ms:
 *   - 0 → 1.509 ms: Dos eslabones (oro y acero) se acercan y se entrelazan
 *   - 1.509 ms:     Golpe de forja + chispas doradas (`/sonido/Golpe-de-forja.wav`)
 *   - 2.240 ms:     Primer tirón de tensión (`/sonido/Doble-clin.wav`)
 *   - 2.808 ms:     Segundo tirón más suave y reposo estable */

import { useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { renderizarForjaEslabones } from '../../lib/motorCadena3D.js';
import { CRISTAL_A, estaSilenciado } from '../../lib/cristalA.js';

export default function ForjaUnionModal({ abierto, onClose, silenciado = null }) {
  const canvasRef = useRef(null);
  const rafRef = useRef(0);
  const hammerRef = useRef(null);
  const clinksRef = useRef(null);

  const esSilencio = silenciado !== null ? silenciado : estaSilenciado();

  const tocar = useCallback((tipo) => {
    if (typeof Audio === 'undefined') return;
    try {
      const src = tipo === 'golpe' ? '/sonido/Golpe-de-forja.wav' : '/sonido/Doble-clin.wav';
      const ref = tipo === 'golpe' ? hammerRef : clinksRef;
      if (!ref.current) ref.current = new Audio(src);
      const a = ref.current;
      a.pause();
      a.currentTime = 0;
      a.volume = tipo === 'golpe' ? 0.85 : 0.9;
      // El navegador puede bloquear reproducción automática de audio sin gesto previo
      a.play().catch(() => {});
    } catch { /* audio bloqueado */ }
  }, []);

  const ejecutarSecuencia = useCallback(() => {
    cancelAnimationFrame(rafRef.current);
    const canvas = canvasRef.current;
    if (!canvas) return;

    const duration = CRISTAL_A.motion.forgeMs;
    const start = performance.now();
    let golpeado = false;
    let tensionado = false;

    const draw = (now) => {
      if (!canvas.isConnected) return;
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      if (t >= 0.46 && !golpeado) {
        golpeado = true;
        if (!esSilencio) tocar('golpe');
      }
      if (t >= 0.683 && !tensionado) {
        tensionado = true;
        if (!esSilencio) tocar('clin');
      }
      renderizarForjaEslabones(canvas, [true, true], 1, t, { big: true, hq: t === 1 });
      if (t < 1) {
        rafRef.current = requestAnimationFrame(draw);
      }
    };
    draw(start);
  }, [esSilencio, tocar]);

  useEffect(() => {
    if (!abierto) return undefined;
    const tId = requestAnimationFrame(() => ejecutarSecuencia());
    const onResize = () => {
      if (canvasRef.current) {
        renderizarForjaEslabones(canvasRef.current, [true, true], 1, 1, { big: true, hq: true });
      }
    };
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('resize', onResize);
    window.addEventListener('keydown', onKey);
    return () => {
      cancelAnimationFrame(tId);
      cancelAnimationFrame(rafRef.current);
      hammerRef.current?.pause?.();
      clinksRef.current?.pause?.();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKey);
    };
  }, [abierto, ejecutarSecuencia, onClose]);

  if (!abierto || typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-[#0d111a]/65 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="forja-union-titulo"
      data-testid="forja-union-modal"
    >
      <div
        className="w-full max-w-[900px] rounded-[26px] bg-surface text-text-1 p-6 shadow-2xl border border-border-2 gk-drop-panel"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 mb-1">
          <span className="text-xs font-bold uppercase tracking-[0.12em] text-text-2">
            GESTEK · VIDA DEL EVENTO
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="w-9 h-9 rounded-full bg-surface-2 hover:bg-surface-3 flex items-center justify-center text-lg font-semibold text-text-1"
          >
            ×
          </button>
        </div>

        <h2 id="forja-union-titulo" className="gk-display text-[30px] text-text-1">
          Dos tirones, una unión
        </h2>

        <canvas
          ref={canvasRef}
          aria-label="Dos eslabones ovalados metálicos 3D se entrelazan y resisten dos tirones"
          className="w-full h-[220px] sm:h-[340px] block my-5 rounded-[22px]"
          style={{ background: 'radial-gradient(ellipse at center, #2c3441, #0e111b)' }}
        />

        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5 flex-wrap">
            <button type="button" onClick={ejecutarSecuencia} className="gk-btn gk-btn-primary">
              Repetir unión
            </button>
            <button type="button" onClick={() => tocar('golpe')} className="gk-btn">
              Golpe (1.509 ms)
            </button>
            <button type="button" onClick={() => tocar('clin')} className="gk-btn">
              Doble clin (2.240 ms)
            </button>
          </div>
          <button type="button" onClick={onClose} className="gk-btn">
            Volver
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
