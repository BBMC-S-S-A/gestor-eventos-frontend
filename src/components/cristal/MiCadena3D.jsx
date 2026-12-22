/* src/components/cristal/MiCadena3D.jsx — "Mi cadena" 3D WebGL2 → QR (VI03 / VI04 / Forja-y-cadena-QR.mp4).
 *
 * Implementación fiel del motor `makeLinks` + `accelerator9` + `projectLinks` + `moveCamera`:
 *   - 13 eslabones metálicos 3D reales en 3 geometrías y aleaciones:
 *       · Oro    · Ovalada  (Feria · Pase general)
 *       · Plata  · Facetada (Torneo · Boleta de día)
 *       · Cobre  · Trenzada (Rueda de negocios · Acreditación)
 *   - Transición suave de 2.880 ms en la que la cámara se eleva desde vista lateral a cenital
 *     y los propios eslabones metálicos revelan el código QR plano escaneable sobre blanco puro.
 *   - En modo rápido en puerta o `prefers-reduced-motion`, muestra el QR plano directo sin demora. */

import { useEffect, useRef, useState, useCallback, useMemo } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  VARIANTES_CADENA,
  crearEscenaCadena13,
  proyectarCadenaQR,
} from '../../lib/motorCadena3D.js';
import ForjaUnionModal from './ForjaUnionModal.jsx';
import { CRISTAL_A, prefiereMovimientoReducido } from '../../lib/cristalA.js';

const PASES_DEMO = [
  { id: 'P1', varianteIdx: 0, titular: 'Mariana León', codigo: 'GTKDEMO:P1', evento: 'Feria', pase: 'Pase general' },
  { id: 'G1', varianteIdx: 1, titular: 'Andrés Mora',  codigo: 'GTKDEMO:G1', evento: 'Torneo', pase: 'Boleta de día' },
  { id: 'X1', varianteIdx: 2, titular: 'Valeria Ríos', codigo: 'GTKDEMO:X1', evento: 'Rueda de negocios', pase: 'Acreditación' },
];

const smoother = (t) => t * t * (3 - 2 * t);

export default function MiCadena3D({
  codigo = '',
  qrValue = '',
  titular = '',
  tipoPase = '',
  eventoNombre = '',
  varianteInicial = 0,
  modoRapidoInicial = false,
  mostrarComparador = true,
  onProbarPuerta = null,
  altura = 390,
}) {
  const reducido = prefiereMovimientoReducido();
  const [paseActivoIdx, setPaseActivoIdx] = useState(
    Math.max(0, Math.min(2, Number(varianteInicial) || 0)),
  );
  const [modoQR, setModoQR] = useState(Boolean(reducido || modoRapidoInicial));
  const [progresoVisual, setProgresoVisual] = useState(reducido || modoRapidoInicial ? 1 : 0);
  const [hint, setHint] = useState(
    reducido || modoRapidoInicial ? 'QR listo para escanear' : 'Vista lateral · Selecciona Ver QR',
  );
  const [modalUnion, setModalUnion] = useState(false);

  const canvasRef = useRef(null);
  const sceneCacheRef = useRef(new Map());
  const angleRef = useRef(reducido || modoRapidoInicial ? 1 : 0);
  const rafRef = useRef(0);

  /* Si el padre pasó una boleta real, usamos sus datos reales en el pase principal */
  const pases = useMemo(() => {
    if (!codigo && !titular) return PASES_DEMO;
    return [
      {
        id: 'real',
        varianteIdx: Number(varianteInicial) || 0,
        titular: titular || 'Titular del pase',
        codigo: codigo || 'GTK-DEMO1',
        qrReal: qrValue || codigo || 'GTK-DEMO1',
        evento: eventoNombre || 'Feria',
        pase: tipoPase || 'Pase general',
      },
      ...PASES_DEMO.slice(1),
    ];
  }, [codigo, qrValue, titular, tipoPase, eventoNombre, varianteInicial]);

  const paseActual = pases[paseActivoIdx] || pases[0];
  const variante = VARIANTES_CADENA[paseActual.varianteIdx] || VARIANTES_CADENA[0];
  const payloadQR = paseActual.qrReal || paseActual.codigo;

  const obtenerEscena = useCallback(() => {
    const key = `${paseActual.varianteIdx}|${payloadQR}|${paseActual.titular}`;
    if (!sceneCacheRef.current.has(key)) {
      sceneCacheRef.current.set(
        key,
        crearEscenaCadena13({
          seed: paseActual.varianteIdx,
          codigo: payloadQR,
          titular: paseActual.titular,
        }),
      );
    }
    return sceneCacheRef.current.get(key);
  }, [paseActual, payloadQR]);

  const moverCamara = useCallback((destino, instant = false) => {
    cancelAnimationFrame(rafRef.current);
    const canvas = canvasRef.current;
    if (!canvas) return;

    const scene = obtenerEscena();
    const start = angleRef.current;
    setModoQR(destino === 1);

    const ms = instant || prefiereMovimientoReducido()
      ? 0
      : CRISTAL_A.motion.qrCameraMs * Math.max(0.14, Math.abs(destino - start));
    const then = performance.now();

    if (ms > 0) {
      setHint(destino ? 'Alineando los eslabones…' : 'Mostrando tu cadena…');
    }

    const step = (now) => {
      if (!canvas.isConnected) return;
      const f = ms ? Math.min(1, Math.max(0, (now - then) / ms)) : 1;
      const nextAngle = start + (destino - start) * smoother(f);
      angleRef.current = nextAngle;
      setProgresoVisual(nextAngle);

      const dpr = Math.min((window.devicePixelRatio || 1) + 0.25, 1.6);
      const quality = scene.gpu ? dpr : (f === 1 ? 1.4 : Math.min(1, 680 / Math.max(canvas.clientWidth, 1)));
      proyectarCadenaQR(canvas, scene, nextAngle, quality);

      if (f < 1) {
        rafRef.current = requestAnimationFrame(step);
        return;
      }
      setHint(destino ? 'QR listo para escanear' : 'Vista lateral · Selecciona Ver QR');
    };
    step(then);
  }, [obtenerEscena]);

  useEffect(() => {
    const destInicial = modoQR ? 1 : 0;
    moverCamara(destInicial, true);
    const onResize = () => moverCamara(angleRef.current >= 0.5 ? 1 : 0, true);
    window.addEventListener('resize', onResize);
    let ro = null;
    const el = canvasRef.current;
    let lastSize = el ? `${Math.round(el.clientWidth)}x${Math.round(el.clientHeight)}` : '';
    if (typeof window !== 'undefined' && 'ResizeObserver' in window && el) {
      ro = new window.ResizeObserver((entries) => {
        const cr = entries[0]?.contentRect;
        if (!cr || cr.width < 2 || cr.height < 2) return;
        const key = `${Math.round(cr.width)}x${Math.round(cr.height)}`;
        if (key === lastSize) return;
        lastSize = key;
        onResize();
      });
      ro.observe(el);
    }
    return () => {
      cancelAnimationFrame(rafRef.current);
      window.removeEventListener('resize', onResize);
      ro?.disconnect();
    };
  }, [paseActual.id, paseActual.varianteIdx, payloadQR]);

  const sceneActual = obtenerEscena();
  /* Si el payload real excede 14 chars (ej. UUID/JWT largo de producción), en la posición final (≥ 0.94)
     superponemos el `<QRCodeSVG>` exacto sobre blanco opaco para garantía de lectura 100% en puerta. */
  const mostrarOverlayQRExacto = !sceneActual.exacta && progresoVisual >= 0.94;

  return (
    <div className="space-y-4" data-testid="mi-cadena-3d">
      <div className={`grid gap-5 ${mostrarComparador ? 'grid-cols-1 lg:grid-cols-[1.62fr_0.92fr]' : 'grid-cols-1'}`}>
        {/* Escenario metálico 3D (VI03 / VI04) */}
        <div className="gk-chain-stage py-5 flex flex-col justify-between">
          <div className="px-6 flex items-center justify-between gap-2 text-[14px] text-[#BEBEC5]">
            <b className="text-[16px] text-white font-semibold">
              {paseActual.evento} · {variante.metalNombre}
            </b>
            <span>{variante.geometria} · 13 eslabones</span>
          </div>

          <div
            className="relative w-full my-3 flex items-center justify-center"
            style={{ height: `clamp(275px, 28vw, ${altura}px)` }}
          >
            <canvas
              ref={canvasRef}
              aria-label="Cadena metálica en tres dimensiones. Activa Ver QR para elevar la cámara hacia el código escaneable."
              className="absolute inset-0 w-full h-full block transition-colors"
            />
            {mostrarOverlayQRExacto && (
              <div className="relative z-10 flex items-center justify-center bg-white p-5 rounded-2xl shadow-sm animate-fade-in">
                <QRCodeSVG value={payloadQR} size={210} level="M" includeMargin={false} />
              </div>
            )}
          </div>

          <div className="flex flex-col items-center gap-3 px-4">
            <div className="inline-flex items-center rounded-full bg-white/10 p-1 backdrop-blur-md">
              <button
                type="button"
                onClick={() => moverCamara(0)}
                className={`rounded-full px-5 py-2.5 text-[14px] font-semibold transition-all ${
                  !modoQR
                    ? 'bg-white text-[#18181C] shadow-sm'
                    : 'text-[#D6D6DB] hover:text-white'
                }`}
              >
                Ver mi cadena
              </button>
              <button
                type="button"
                onClick={() => moverCamara(1)}
                className={`rounded-full px-5 py-2.5 text-[14px] font-semibold transition-all ${
                  modoQR
                    ? 'bg-white text-[#18181C] shadow-sm'
                    : 'text-[#D6D6DB] hover:text-white'
                }`}
              >
                Ver QR
              </button>
            </div>
            <small className="text-[13px] text-[#C8C8CE]" role="status">
              {hint}
            </small>
          </div>
        </div>

        {/* Panel derecho de detalles y comparador de metales (Oro / Plata / Cobre) */}
        {mostrarComparador && (
          <section className="gk-sheet p-6 flex flex-col justify-between gap-4">
            <div>
              <p className="gk-kicker">Pase digital verificado</p>
              <h3 className="gk-display text-[30px] text-text-1 mt-1.5 leading-tight">
                {paseActual.titular}
              </h3>
              <p className="text-[15px] text-text-2 mt-1">
                {paseActual.evento} · {paseActual.pase}
              </p>
              <div className="font-mono text-[14px] text-text-2 my-4 tracking-wider">
                {paseActual.codigo}
              </div>

              <div className="flex items-center gap-2.5 flex-wrap">
                {onProbarPuerta ? (
                  <button type="button" onClick={() => onProbarPuerta(paseActual)} className="gk-btn gk-btn-primary">
                    Probar en la puerta
                  </button>
                ) : (
                  <button type="button" onClick={() => moverCamara(modoQR ? 0 : 1)} className="gk-btn gk-btn-primary">
                    {modoQR ? 'Ver mi cadena 3D' : 'Mostrar QR de puerta'}
                  </button>
                )}
                <button type="button" onClick={() => setModalUnion(true)} className="gk-btn">
                  Ver unión 3D
                </button>
              </div>
            </div>

            <div className="pt-4 border-t border-border">
              <h4 className="text-[16px] font-semibold text-text-1">Comparar cadenas</h4>
              <p className="text-[14px] text-text-2 mt-1 mb-3 leading-snug">
                La forma identifica el evento y el metal, el tipo de entrada.
              </p>

              <div className="space-y-1.5">
                {pases.map((p, idx) => {
                  const v = VARIANTES_CADENA[p.varianteIdx];
                  const active = idx === paseActivoIdx;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setPaseActivoIdx(idx)}
                      className={`w-full flex items-center gap-3.5 px-3 py-2.5 rounded-[15px] text-left transition-colors ${
                        active
                          ? 'bg-surface-2 dark:bg-white/10'
                          : 'hover:bg-surface-2/60 dark:hover:bg-white/5'
                      }`}
                    >
                      <span
                        className="w-8 h-8 rounded-full shrink-0 shadow-sm"
                        style={{ background: v.esferaStyle }}
                        aria-hidden="true"
                      />
                      <span className="flex-1 min-w-0">
                        <strong className="block text-[15px] font-semibold text-text-1 truncate">
                          {p.titular}
                        </strong>
                        <small className="block text-[13px] text-text-2 truncate">
                          {p.evento} · {p.pase} ({v.geometria} · {v.metalNombre})
                        </small>
                      </span>
                      {active && (
                        <span className="text-[#845C08] dark:text-[#FFDB65] shrink-0" aria-label="Seleccionada">
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round"><path d="M5 13l4 4L19 7" /></svg>
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        )}
      </div>

      <ForjaUnionModal abierto={modalUnion} onClose={() => setModalUnion(false)} />
    </div>
  );
}
