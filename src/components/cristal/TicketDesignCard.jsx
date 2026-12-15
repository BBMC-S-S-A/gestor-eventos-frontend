/* src/components/cristal/TicketDesignCard.jsx — Vista visual y editor de diseño de cada boleta.
 *
 * Muestra la tarjeta/pase real de cada tipo de boleta directamente en Entradas y dinero,
 * y permite personalizarla manualmente o mediante GestBot / servidor MCP (`actualizar_diseno_boleta`). */

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { QRCodeSVG } from 'qrcode.react';

export const DISENO_BOLETA_DEFAULT = {
  estilo: 'cristal',     // cristal | oscuro | metalico | minimal
  metal: 'oro',          // oro | plata | cobre
  acento: '#FFDB65',
  insignia: 'PASE OFICIAL',
  subtitulo: 'Acceso verificado · Cadena 3D Gestek',
  mostrar_qr: true,
};

const METALES = {
  oro:   { label: 'Oro · Ovalada',    esfera: 'radial-gradient(circle at 34% 20%, #fff3e5, #f6c773 35%, #91601b 75%, #efcf91)' },
  plata: { label: 'Plata · Facetada', esfera: 'radial-gradient(circle at 34% 20%, #ffffff, #d9dce4 35%, #5e636e 76%, #e1e4eb)' },
  cobre: { label: 'Cobre · Trenzada', esfera: 'radial-gradient(circle at 34% 20%, #ffece2, #ee8c5c 35%, #8d3d16 74%, #f4a47b)' },
};

const ESTILOS_VISUALES = [
  { id: 'cristal',  label: 'Cristal A',  desc: 'Vidrio luminoso limpio' },
  { id: 'oscuro',   label: 'Noche VIP',  desc: 'Grafito profundo + brillo' },
  { id: 'metalico', label: 'Metálico',   desc: 'Acabado forjado de aleación' },
  { id: 'minimal',  label: 'Minimal',    desc: 'Editorial blanco puro' },
];

const ACENTOS = [
  { hex: '#FFDB65', nombre: 'Oro Gestek' },
  { hex: '#14644E', nombre: 'Esmeralda' },
  { hex: '#2563EB', nombre: 'Zafiro' },
  { hex: '#7C3AED', nombre: 'Amatista' },
  { hex: '#D97742', nombre: 'Cobre' },
  { hex: '#DC2626', nombre: 'Carmesí' },
  { hex: '#141417', nombre: 'Tinta' },
];

export function normalizarDisenoBoleta(ticket) {
  const raw = ticket?.diseno || {};
  const isVip = /vip|palco|backstage|platino/i.test(ticket?.nombre || '');
  const isStand = Boolean(ticket?.es_stand || /stand|expositor/i.test(ticket?.nombre || ''));
  return {
    estilo: raw.estilo || (isVip ? 'oscuro' : isStand ? 'metalico' : DISENO_BOLETA_DEFAULT.estilo),
    metal: raw.metal || (isVip ? 'oro' : isStand ? 'cobre' : 'plata'),
    acento: raw.acento || (isVip ? '#FFDB65' : isStand ? '#D97742' : '#14644E'),
    insignia: raw.insignia || (isVip ? 'VIP ACCESS' : isStand ? 'EXPOSITOR' : 'PASE OFICIAL'),
    subtitulo: raw.subtitulo || DISENO_BOLETA_DEFAULT.subtitulo,
    mostrar_qr: raw.mostrar_qr !== false,
  };
}

export function TicketDesignCard({ ticket, eventoTitulo = 'Evento Gestek', disenoOverride = null, compacto = false }) {
  const d = disenoOverride ? { ...normalizarDisenoBoleta(ticket), ...disenoOverride } : normalizarDisenoBoleta(ticket);
  const metal = METALES[d.metal] || METALES.oro;
  const precioNum = Number(ticket?.precio || 0);
  const precioTxt = precioNum === 0
    ? 'Gratis'
    : `$${precioNum.toLocaleString('es-CO')} ${ticket?.currency || 'COP'}`;

  const estilosCard = {
    cristal: {
      bg: 'linear-gradient(135deg, rgba(255,255,255,0.94) 0%, rgba(244,244,249,0.92) 60%, rgba(255,244,210,0.42) 100%)',
      ink: '#141417',
      muted: '#555866',
      border: '1px solid rgba(20,20,23,0.10)',
    },
    oscuro: {
      bg: 'radial-gradient(ellipse at 85% 0%, rgba(255,219,101,0.22), transparent 55%), linear-gradient(140deg, #171922 0%, #0E1016 100%)',
      ink: '#FFFFFF',
      muted: '#B9BDC9',
      border: '1px solid rgba(255,255,255,0.16)',
    },
    metalico: {
      bg: d.metal === 'plata'
        ? 'linear-gradient(135deg, #F3F5F8 0%, #D8DCE5 45%, #AEB4C2 100%)'
        : d.metal === 'cobre'
          ? 'linear-gradient(135deg, #3D1F12 0%, #8C4420 55%, #C87143 100%)'
          : 'linear-gradient(135deg, #2A210D 0%, #6D5116 55%, #B88B28 100%)',
      ink: d.metal === 'plata' ? '#141417' : '#FFFFFF',
      muted: d.metal === 'plata' ? '#3B3F4C' : '#F3E5C2',
      border: '1px solid rgba(255,255,255,0.28)',
    },
    minimal: {
      bg: '#FFFFFF',
      ink: '#141417',
      muted: '#616472',
      border: '1.5px solid #E4E4EA',
    },
  };

  const look = estilosCard[d.estilo] || estilosCard.cristal;

  return (
    <div
      className={`relative overflow-hidden rounded-[22px] transition-all duration-300 ${compacto ? 'p-4' : 'p-5'}`}
      style={{
        background: look.bg,
        color: look.ink,
        border: look.border,
        boxShadow: '0 10px 28px rgba(17,17,24,0.10)',
      }}
    >
      {/* Banda lateral de acento */}
      <span
        aria-hidden="true"
        className="absolute left-0 top-0 bottom-0 w-1.5"
        style={{ background: d.acento }}
      />

      <div className="pl-2 flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className="w-4 h-4 rounded-full shrink-0 shadow-sm border border-white/40"
              style={{ background: metal.esfera }}
              title={metal.label}
            />
            <span
              className="text-[11px] font-bold uppercase tracking-[0.12em] px-2.5 py-0.5 rounded-full"
              style={{
                background: d.acento,
                color: ['#FFDB65', '#E9D485'].includes(d.acento) ? '#141417' : '#FFFFFF',
              }}
            >
              {d.insignia}
            </span>
            <span className="text-[12px] font-medium opacity-80 truncate">
              {metal.label}
            </span>
          </div>

          <h4 className="gk-display text-[21px] sm:text-[23px] font-bold leading-tight truncate">
            {ticket?.nombre || 'Boleta de evento'}
          </h4>
          <p className="text-[13px] truncate" style={{ color: look.muted }}>
            {eventoTitulo?.split('—')[0]?.trim()} · {d.subtitulo}
          </p>

          <div className="pt-1 flex items-center gap-3 flex-wrap">
            <span className="text-[17px] font-bold tabular-nums">{precioTxt}</span>
            {ticket?.cupo ? (
              <span className="text-[12px] font-medium opacity-80">
                Cupo {ticket.cupo}
              </span>
            ) : null}
          </div>
        </div>

        {d.mostrar_qr && (
          <div className="shrink-0 bg-white p-2 rounded-[14px] shadow-md border border-black/10">
            <QRCodeSVG
              value={`GTK:${ticket?.id || 'PREVIEW'}`}
              size={compacto ? 58 : 72}
              level="M"
              includeMargin={false}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export function TicketDesignStudioModal({
  abierto,
  ticket,
  eventoTitulo,
  onClose,
  onGuardar,
}) {
  const [diseno, setDiseno] = useState(() => normalizarDisenoBoleta(ticket));
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (abierto && ticket) {
      setDiseno(normalizarDisenoBoleta(ticket));
    }
  }, [abierto, ticket]);

  useEffect(() => {
    if (!abierto) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') onClose?.(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [abierto, onClose]);

  if (!abierto || !ticket || typeof document === 'undefined') return null;

  const guardar = async () => {
    setGuardando(true);
    try {
      await onGuardar(ticket.id, diseno);
      onClose?.();
    } finally {
      setGuardando(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[10015] flex items-center justify-center p-4 bg-[#111218]/55 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Estudio de diseño de boleta"
    >
      <div
        className="w-full max-w-[880px] max-h-[90vh] overflow-y-auto rounded-[28px] bg-surface text-text-1 p-6 sm:p-7 border border-border-2 shadow-2xl gk-drop-panel"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <p className="gk-eyebrow">DISEÑO DE BOLETA · MANUAL O VÍA MCP</p>
            <h3 className="gk-display text-[28px] text-text-1 mt-1">
              Personaliza {ticket.nombre}
            </h3>
            <p className="text-[14.5px] text-text-2 mt-0.5">
              Los cambios se reflejan en el pase digital, la tienda pública y el conector MCP (<code className="font-mono text-[13px]">actualizar_diseno_boleta</code>).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar estudio"
            className="w-10 h-10 rounded-full bg-surface-2 hover:bg-surface-3 flex items-center justify-center text-xl text-text-1"
          >
            ×
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_1fr] gap-6 items-start">
          {/* Vista previa en vivo */}
          <div className="space-y-4">
            <div className="rounded-[24px] bg-surface-2/70 border border-border p-5">
              <p className="text-[12px] font-bold uppercase tracking-wider text-text-3 mb-3">
                Vista previa en vivo
              </p>
              <TicketDesignCard ticket={ticket} eventoTitulo={eventoTitulo} disenoOverride={diseno} />
            </div>

            <div className="rounded-[20px] bg-[#FFF8E1] dark:bg-[#FFDB65]/10 border border-[#D6A526]/35 p-4 flex items-center justify-between gap-3 flex-wrap">
              <div className="min-w-0 flex-1">
                <strong className="block text-[14.5px] text-text-1">¿Prefieres editarla con IA o MCP?</strong>
                <small className="block text-[13px] text-text-2 mt-0.5">
                  Pídele a GestBot el estilo, color o metal y aplica los cambios en un clic.
                </small>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose?.();
                  window.dispatchEvent(new CustomEvent('gestbot:abrir', {
                    detail: {
                      contexto: 'diseno_boleta',
                      ticketId: ticket.id,
                      ticketNombre: ticket.nombre,
                      seccion: `Diseño de boleta · ${ticket.nombre}`,
                      promptSugerido: `Diseña la boleta "${ticket.nombre}" con estilo oscuro elegante, metal oro y acento dorado.`,
                    },
                  }));
                }}
                className="gk-btn gk-btn-gold !py-2 !px-4 !min-h-[40px] !text-[13.5px]"
              >
                Diseñar con GestBot
              </button>
            </div>
          </div>

          {/* Controles manuales */}
          <div className="space-y-4">
            <div>
              <label className="label">Plantilla visual</label>
              <div className="grid grid-cols-2 gap-2">
                {ESTILOS_VISUALES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setDiseno((prev) => ({ ...prev, estilo: st.id }))}
                    className={`text-left rounded-[14px] px-3 py-2.5 border transition-all ${
                      diseno.estilo === st.id
                        ? 'bg-[#FFF3CE] text-[#141417] dark:bg-[#FFDB65]/20 dark:text-[#FFE99E] border-[#D6A526]'
                        : 'bg-surface-2/50 border-border hover:border-border-2 text-text-2'
                    }`}
                  >
                    <strong className="block text-[14px] text-text-1">{st.label}</strong>
                    <small className="block text-[12px] text-text-2">{st.desc}</small>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="label">Metal de Mi cadena 3D</label>
              <div className="grid grid-cols-3 gap-2">
                {Object.entries(METALES).map(([id, m]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setDiseno((prev) => ({ ...prev, metal: id }))}
                    className={`flex items-center gap-2 rounded-[14px] px-3 py-2 border transition-all ${
                      diseno.metal === id
                        ? 'bg-[#FFF3CE] text-[#141417] dark:bg-[#FFDB65]/20 dark:text-[#FFE99E] border-[#D6A526] font-semibold'
                        : 'bg-surface-2/50 border-border hover:border-border-2 text-text-2'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-full shrink-0" style={{ background: m.esfera }} />
                    <span className="text-[13.5px] capitalize">{id}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="label">Color de acento</label>
              <div className="flex items-center gap-2 flex-wrap">
                {ACENTOS.map((a) => (
                  <button
                    key={a.hex}
                    type="button"
                    title={a.nombre}
                    onClick={() => setDiseno((prev) => ({ ...prev, acento: a.hex }))}
                    className={`w-9 h-9 rounded-full border-2 transition-transform ${
                      diseno.acento === a.hex ? 'scale-110 border-text-1 shadow-md' : 'border-white/70 hover:scale-105'
                    }`}
                    style={{ background: a.hex }}
                  />
                ))}
                <input
                  type="color"
                  value={diseno.acento}
                  onChange={(e) => setDiseno((prev) => ({ ...prev, acento: e.target.value }))}
                  aria-label="Color personalizado"
                  className="w-9 h-9 rounded-full cursor-pointer border border-border bg-transparent p-0.5"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="field">
                <label className="label">Insignia superior</label>
                <input
                  type="text"
                  maxLength={24}
                  value={diseno.insignia}
                  onChange={(e) => setDiseno((prev) => ({ ...prev, insignia: e.target.value }))}
                  className="input"
                />
              </div>
              <div className="field">
                <label className="label">Subtítulo del pase</label>
                <input
                  type="text"
                  maxLength={64}
                  value={diseno.subtitulo}
                  onChange={(e) => setDiseno((prev) => ({ ...prev, subtitulo: e.target.value }))}
                  className="input"
                />
              </div>
            </div>

            <label className="flex items-center gap-3 cursor-pointer text-[14.5px] text-text-1">
              <input
                type="checkbox"
                checked={diseno.mostrar_qr}
                onChange={(e) => setDiseno((prev) => ({ ...prev, mostrar_qr: e.target.checked }))}
                className="w-4 h-4 accent-current text-primary"
              />
              Mostrar vista rápida de QR en la tarjeta de boleta
            </label>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-border">
              <button type="button" onClick={onClose} className="gk-btn">
                Cancelar
              </button>
              <button type="button" onClick={guardar} disabled={guardando} className="gk-btn gk-btn-primary">
                {guardando ? 'Guardando diseño…' : 'Guardar diseño'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
