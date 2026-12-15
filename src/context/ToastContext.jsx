import { createContext, useContext, useState, useCallback } from 'react';

const ToastContext = createContext(null);

let _id = 0;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => {
    setToasts((t) => t.map((x) => (x.id === id ? { ...x, leaving: true } : x)));
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 280);
  }, []);

  const toast = useCallback((message, type = 'info', duration = 4200, opts = {}) => {
    const id = ++_id;
    setToasts((t) => [...t.slice(-4), { id, message, type, duration, leaving: false, ...opts }]);
    if (duration > 0) setTimeout(() => dismiss(id), duration);
    return id;
  }, [dismiss]);

  const success = useCallback((msg, d, opts) => toast(msg, 'success', d ?? 3800, opts), [toast]);
  const error   = useCallback((msg, d, opts) => toast(msg, 'error',   d ?? 5400, opts), [toast]);
  const warning = useCallback((msg, d, opts) => toast(msg, 'warning', d ?? 4600, opts), [toast]);
  const info    = useCallback((msg, d, opts) => toast(msg, 'info',    d ?? 4000, opts), [toast]);

  return (
    <ToastContext.Provider value={{ toast, success, error, warning, info, dismiss }}>
      {children}
      <ToastContainer toasts={toasts} dismiss={dismiss} />
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);

/* Posicionado arriba a la derecha para no chocar con el escritorio de GestBot abajo a la derecha. */
function ToastContainer({ toasts, dismiss }) {
  if (!toasts.length) return null;
  return (
    <div
      className="fixed top-[72px] right-4 sm:right-6 z-[9980] flex flex-col gap-2.5 pointer-events-none max-w-[92vw] w-[380px]"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} dismiss={dismiss} />
      ))}
    </div>
  );
}

const TONE = {
  success: {
    ring: 'bg-[#14644E]/12 text-[#14644E] dark:bg-[#39D38C]/15 dark:text-[#6EE2AC] border border-[#14644E]/25 dark:border-[#39D38C]/30',
    bar: 'bg-[#14644E] dark:bg-[#39D38C]',
    label: 'Listo',
  },
  error: {
    ring: 'bg-[#9D3432]/12 text-[#9D3432] dark:bg-[#D9705E]/15 dark:text-[#F0A396] border border-[#9D3432]/25 dark:border-[#D9705E]/30',
    bar: 'bg-[#9D3432] dark:bg-[#E99181]',
    label: 'Algo salió mal',
  },
  warning: {
    ring: 'bg-[#BE6A1A]/12 text-[#905114] dark:bg-[#E89A3D]/15 dark:text-[#F6BC4B] border border-[#BE6A1A]/25',
    bar: 'bg-[#D8842D]',
    label: 'Atención',
  },
  info: {
    ring: 'bg-[#FFDB65]/28 text-[#715912] dark:bg-[#FFDB65]/16 dark:text-[#FFE48A] border border-[#C9A227]/30',
    bar: 'bg-[#E0B12B]',
    label: 'Gestek',
  },
};

function ToastIcon({ type }) {
  if (type === 'success') {
    return (
      <span className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 gk-pop-ring ${TONE.success.ring}`}>
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round">
          <path className="gk-check-path" d="M5 13l4 4L19 7" />
        </svg>
      </span>
    );
  }
  if (type === 'error') {
    return (
      <span className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 gk-pop-ring ${TONE.error.ring}`}>
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round">
          <path d="M15 9l-6 6M9 9l6 6" />
        </svg>
      </span>
    );
  }
  if (type === 'warning') {
    return (
      <span className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 gk-pop-ring ${TONE.warning.ring}`}>
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
        </svg>
      </span>
    );
  }
  return (
    <span className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 gk-pop-ring ${TONE.info.ring}`}>
      <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.1} strokeLinecap="round" strokeLinejoin="round">
        <path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z" />
      </svg>
    </span>
  );
}

function ToastItem({ toast, dismiss }) {
  const tone = TONE[toast.type] || TONE.info;
  const animCls = toast.leaving
    ? 'animate-[toastOut_0.25s_ease_forwards]'
    : toast.type === 'error'
      ? 'animate-[toastIn_0.34s_cubic-bezier(0.34,1.56,0.64,1)_both] gk-error-shake'
      : 'animate-[toastIn_0.36s_cubic-bezier(0.34,1.56,0.64,1)_both]';

  return (
    <div
      role={toast.type === 'error' ? 'alert' : 'status'}
      className={`pointer-events-auto relative overflow-hidden flex items-start gap-3 px-4 py-3.5 rounded-[20px]
        bg-surface/95 dark:bg-[#1E1F26]/95 backdrop-blur-2xl border border-border-2
        shadow-[0_14px_38px_rgba(17,17,26,0.16)] dark:shadow-[0_16px_42px_rgba(0,0,0,0.55)]
        text-text-1 ${animCls}`}
    >
      <ToastIcon type={toast.type} />
      <div className="flex-1 min-w-0 pt-0.5">
        <p className="text-[12px] font-bold uppercase tracking-wider text-text-3 leading-none mb-1">
          {tone.label}
        </p>
        <p className="text-[14.5px] font-medium text-text-1 leading-snug break-words">
          {toast.message}
        </p>
        {toast.type === 'error' && (
          <button
            type="button"
            onClick={() => {
              dismiss(toast.id);
              window.dispatchEvent(new CustomEvent('gestek:abrir-soporte', { detail: { asunto: `Reporte: ${toast.message}` } }));
            }}
            className="mt-1.5 text-[13px] font-semibold text-primary hover:underline"
          >
            Reportar al buzón de soporte →
          </button>
        )}
      </div>
      <button
        type="button"
        onClick={() => dismiss(toast.id)}
        aria-label="Cerrar aviso"
        className="w-7 h-7 rounded-full text-text-3 hover:text-text-1 hover:bg-surface-2 flex items-center justify-center shrink-0 transition-colors"
      >
        <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>

      {toast.duration > 0 && !toast.leaving && (
        <span
          aria-hidden="true"
          className={`absolute bottom-0 left-0 right-0 h-[3px] origin-left opacity-70 ${tone.bar}`}
          style={{ animation: `gkToastProgress ${toast.duration}ms linear forwards` }}
        />
      )}
    </div>
  );
}
