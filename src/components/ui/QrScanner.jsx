import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';

/* Escáner de QR con cámara a pantalla completa.
   Incluye retícula dorada con línea láser, linterna (torch), cambio de cámara
   (trasera y frontal), vibración háptica y deduplicación de 3 s. */
export default function QrScanner({
  onScan,
  overlay = null,
  titulo = 'Escaneando… apunta al QR',
  textoActivar = 'Activar cámara',
  descripcion = 'Se abrirá la cámara a pantalla completa para apuntar al QR del asistente. Tu navegador pedirá permisos la primera vez.',
  containerId = 'qr-reader',
}) {
  const scannerRef = useRef(null);
  const [active, setActive] = useState(false);
  const [facing, setFacing] = useState('environment'); // environment | user
  const [torchOn, setTorchOn] = useState(false);
  const [torchSoporte, setTorchSoporte] = useState(false);
  const [flashLectura, setFlashLectura] = useState(false);
  const [err, setErr] = useState('');
  const lastScanRef = useRef({ value: '', at: 0 });

  const onScanRef = useRef(onScan);
  useEffect(() => { onScanRef.current = onScan; }, [onScan]);

  useEffect(() => {
    if (!active) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [active]);

  useEffect(() => {
    if (!active) return undefined;
    let cancelado = false;
    setTorchOn(false);
    setTorchSoporte(false);

    const scanner = new Html5Qrcode(containerId, {
      verbose: false,
      formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
      experimentalFeatures: { useBarCodeDetectorIfSupported: true },
    });
    scannerRef.current = scanner;

    const alLeer = (decoded) => {
      const now = Date.now();
      if (lastScanRef.current.value === decoded && now - lastScanRef.current.at < 3000) return;
      lastScanRef.current = { value: decoded, at: now };
      try { navigator.vibrate?.(65); } catch { /* dispositivo sin vibración */ }
      setFlashLectura(true);
      setTimeout(() => setFlashLectura(false), 320);
      onScanRef.current?.(decoded);
    };

    const configBuena = {
      fps: 15,
      qrbox: calcularQrBox(),
      videoConstraints: {
        facingMode: facing,
        width: { ideal: 1920 },
        height: { ideal: 1080 },
        advanced: [{ focusMode: 'continuous' }],
      },
    };
    const configSencilla = { fps: 10, qrbox: calcularQrBox() };

    const revisarLinterna = () => {
      try {
        const caps = scanner.getRunningTrackCapabilities?.();
        if (!cancelado && caps?.torch) setTorchSoporte(true);
      } catch {
        /* capacidades de linterna no expuestas por este navegador */
      }
    };

    scanner.start({ facingMode: facing }, configBuena, alLeer, () => {})
      .then(revisarLinterna)
      /* Hay móviles que rechazan las restricciones: se abre en modo sencillo antes que dejar la puerta sin cámara. */
      .catch(() => (cancelado
        ? null
        : scanner.start({ facingMode: facing }, configSencilla, alLeer, () => {}).then(revisarLinterna)))
      .catch((e) => { if (!cancelado) setErr(e?.message || 'No se pudo iniciar la cámara.'); });

    return () => {
      cancelado = true;
      try {
        scanner.stop().then(() => scanner.clear()).catch(() => {
          try { scanner.clear(); } catch { /* limpieza opcional al desmontar */ }
        });
      } catch { /* limpieza opcional al desmontar */ }
    };
  }, [active, containerId, facing]);

  const alternarLinterna = async () => {
    const next = !torchOn;
    try {
      await scannerRef.current?.applyVideoConstraints?.({ advanced: [{ torch: next }] });
      setTorchOn(next);
    } catch {
      /* el hardware actual no permitió cambiar la linterna */
    }
  };

  if (!active) {
    return (
      <div className="rounded-3xl border border-border-2 bg-surface/55 p-8 sm:p-10 text-center space-y-4">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-[#FFDB65]/15 border border-[#FFDB65]/40 text-[#FFDB65]">
          <CameraIcon />
        </div>
        <div className="space-y-1.5">
          <h3 className="text-[20px] font-bold font-display text-text-1">{textoActivar}</h3>
          <p className="text-[15px] text-text-2 max-w-md mx-auto leading-relaxed">{descripcion}</p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => { setErr(''); setActive(true); }}
            className="gk-btn gk-btn-gold !px-7 !py-3 !text-[15.5px]"
          >
            {textoActivar}
          </button>
        </div>
        {err && <p className="text-[14px] text-danger font-medium">{err}</p>}
      </div>
    );
  }

  return createPortal(
    <div className="fixed inset-0 z-[9999] bg-black flex flex-col animate-[fadeIn_0.2s_ease_both]">
      {/* Barra superior HUD: título + linterna + cambio de cámara + cerrar */}
      <div className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between gap-2 px-4 py-3 pt-[max(0.75rem,env(safe-area-inset-top))] bg-gradient-to-b from-black/80 to-transparent">
        <div className="flex items-center gap-2 min-w-0">
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse shrink-0" />
          <span className="text-[14.5px] text-white font-semibold truncate">{titulo}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {torchSoporte && (
            <button
              type="button"
              onClick={alternarLinterna}
              aria-pressed={torchOn}
              className={`h-10 px-3.5 rounded-full text-[13px] font-semibold backdrop-blur-md transition-all ${
                torchOn ? 'bg-[#FFDB65] text-[#141417]' : 'bg-black/55 text-white border border-white/20'
              }`}
            >
              {torchOn ? 'Linterna ON' : 'Linterna'}
            </button>
          )}
          <button
            type="button"
            onClick={() => setFacing((f) => (f === 'environment' ? 'user' : 'environment'))}
            aria-label="Cambiar cámara"
            className="h-10 px-3.5 rounded-full bg-black/55 border border-white/20 text-white text-[13px] font-semibold backdrop-blur-md active:scale-95 transition-all"
          >
            {facing === 'environment' ? 'Frontal' : 'Trasera'}
          </button>
          <button
            type="button"
            onClick={() => setActive(false)}
            aria-label="Cerrar cámara"
            className="w-10 h-10 rounded-full bg-black/60 border border-white/20 text-white flex items-center justify-center backdrop-blur-md active:scale-95 transition-all"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </div>

      {/* Video de cámara */}
      <div id={containerId} className="flex-1 w-full h-full [&>video]:!w-full [&>video]:!h-full [&>video]:!object-cover" />

      {/* Retícula visual dorada de enfoque con láser animado */}
      <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center" aria-hidden="true">
        <div
          className={`relative w-[min(74vw,300px)] h-[min(74vw,300px)] rounded-3xl transition-all duration-200 ${
            flashLectura ? 'scale-105 ring-4 ring-emerald-400 bg-emerald-400/15' : 'ring-1 ring-white/20'
          }`}
        >
          <span className="absolute -top-0.5 -left-0.5 w-9 h-9 border-t-4 border-l-4 border-[#FFDB65] rounded-tl-2xl" />
          <span className="absolute -top-0.5 -right-0.5 w-9 h-9 border-t-4 border-r-4 border-[#FFDB65] rounded-tr-2xl" />
          <span className="absolute -bottom-0.5 -left-0.5 w-9 h-9 border-b-4 border-l-4 border-[#FFDB65] rounded-bl-2xl" />
          <span className="absolute -bottom-0.5 -right-0.5 w-9 h-9 border-b-4 border-r-4 border-[#FFDB65] rounded-br-2xl" />
          <span className="absolute inset-x-4 top-1/2 h-0.5 bg-gradient-to-r from-transparent via-[#FFDB65] to-transparent animate-pulse" />
        </div>
      </div>

      {err && (
        <div className="absolute inset-0 z-30 flex items-center justify-center bg-black/90 px-6">
          <div className="text-center max-w-sm space-y-4">
            <p className="text-[16px] text-danger font-medium">{err}</p>
            <button type="button" onClick={() => { setErr(''); setActive(false); }} className="gk-btn !px-6 !py-2.5">
              Volver
            </button>
          </div>
        </div>
      )}

      {overlay && (
        <div className="absolute bottom-0 left-0 right-0 z-20 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          {overlay}
        </div>
      )}
    </div>,
    document.body,
  );
}

function calcularQrBox() {
  if (typeof window === 'undefined') return { width: 280, height: 280 };
  const ladoCorto = Math.min(window.innerWidth, window.innerHeight);
  const tamano = Math.max(240, Math.min(Math.round(ladoCorto * 0.8), 420));
  return { width: tamano, height: tamano };
}

function CameraIcon() {
  return (
    <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
      <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
    </svg>
  );
}
