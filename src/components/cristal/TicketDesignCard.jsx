/* src/components/cristal/TicketDesignCard.jsx — Vista visual y estudio completo de diseño de cada boleta.
 *
 * Muestra la tarjeta y QR real de cada tipo de boleta en Entradas y dinero y en Vida del evento,
 * y permite personalizar el diseño real de la boleta (formato, plantilla, fondo, degradado, imagen,
 * color de acento, color del QR, textos y elementos visibles) manualmente o mediante GestBot y MCP. */

import { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { QRCodeSVG } from 'qrcode.react';

export const DISENO_BOLETA_DEFAULT = {
  estilo: 'cristal',           // cristal | oscuro | metalico | minimal | degradado
  formato: 'talon',            // clasica | talon | pase
  metal: 'oro',                // oro | plata | cobre
  acento: '#FFDB65',
  fondoColor: '#181B26',
  fondoSecundario: '#3C2C12',
  colorQr: '#141417',
  fondoImagen: '',
  insignia: 'PASE OFICIAL',
  subtitulo: 'Acceso verificado · Gestek',
  notaPie: '',
  mostrar_qr: true,
  mostrarPrecio: true,
  mostrarCupo: true,
};

const METALES = {
  oro:   { label: 'Oro',   desc: 'Ovalada',  esfera: 'radial-gradient(circle at 34% 20%, #fff3e5, #f6c773 35%, #91601b 75%, #efcf91)' },
  plata: { label: 'Plata', desc: 'Facetada', esfera: 'radial-gradient(circle at 34% 20%, #ffffff, #d9dce4 35%, #5e636e 76%, #e1e4eb)' },
  cobre: { label: 'Cobre', desc: 'Trenzada', esfera: 'radial-gradient(circle at 34% 20%, #ffece2, #ee8c5c 35%, #8d3d16 74%, #f4a47b)' },
};

const FORMATOS_BOLETA = [
  { id: 'talon',   label: 'Talón perforado', desc: 'Corte lateral clásico y zona QR' },
  { id: 'clasica', label: 'Tarjeta limpia',  desc: 'Borde continuo estilo Cristal A' },
  { id: 'pase',    label: 'Pase VIP',        desc: 'Cabecera de acento destacada' },
];

const ESTILOS_VISUALES = [
  { id: 'cristal',   label: 'Cristal A',  desc: 'Vidrio luminoso limpio' },
  { id: 'oscuro',    label: 'Noche VIP',  desc: 'Grafito profundo con brillo' },
  { id: 'metalico',  label: 'Metálico',   desc: 'Acabado forjado de aleación' },
  { id: 'minimal',   label: 'Minimal',    desc: 'Editorial blanco puro' },
  { id: 'degradado', label: 'Degradado',  desc: 'Tus dos colores de marca' },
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

const COLORES_QR = [
  { hex: '#141417', nombre: 'Negro puro' },
  { hex: '#14644E', nombre: 'Verde esmeralda' },
  { hex: '#1E3A8A', nombre: 'Azul profundo' },
  { hex: '#581C87', nombre: 'Morado oscuro' },
  { hex: '#78480C', nombre: 'Bronce oscuro' },
];

function colorEsClaro(hex) {
  const limpio = String(hex || '').replace('#', '');
  if (limpio.length !== 6) return false;
  const r = parseInt(limpio.slice(0, 2), 16);
  const g = parseInt(limpio.slice(2, 4), 16);
  const b = parseInt(limpio.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 165;
}

export function normalizarDisenoBoleta(ticket) {
  const raw = ticket?.diseno || {};
  const isVip = /vip|palco|backstage|platino/i.test(ticket?.nombre || '');
  const isStand = Boolean(ticket?.es_stand || /stand|expositor/i.test(ticket?.nombre || ''));
  return {
    estilo: raw.estilo || (isVip ? 'oscuro' : isStand ? 'metalico' : DISENO_BOLETA_DEFAULT.estilo),
    formato: raw.formato || DISENO_BOLETA_DEFAULT.formato,
    metal: raw.metal || (isVip ? 'oro' : isStand ? 'cobre' : 'plata'),
    acento: raw.acento || (isVip ? '#FFDB65' : isStand ? '#D97742' : '#14644E'),
    fondoColor: raw.fondoColor || (isVip ? '#171922' : '#182436'),
    fondoSecundario: raw.fondoSecundario || (isVip ? '#3D2D12' : '#14644E'),
    colorQr: raw.colorQr || DISENO_BOLETA_DEFAULT.colorQr,
    fondoImagen: raw.fondoImagen || '',
    insignia: raw.insignia || (isVip ? 'VIP ACCESS' : isStand ? 'EXPOSITOR' : 'PASE OFICIAL'),
    subtitulo: raw.subtitulo || DISENO_BOLETA_DEFAULT.subtitulo,
    notaPie: raw.notaPie || '',
    mostrar_qr: raw.mostrar_qr !== false,
    mostrarPrecio: raw.mostrarPrecio !== false,
    mostrarCupo: raw.mostrarCupo !== false,
  };
}

export function TicketDesignCard({ ticket, eventoTitulo = 'Evento Gestek', disenoOverride = null, compacto = false }) {
  const d = disenoOverride ? { ...normalizarDisenoBoleta(ticket), ...disenoOverride } : normalizarDisenoBoleta(ticket);
  const metal = METALES[d.metal] || METALES.oro;
  const precioNum = Number(ticket?.precio || 0);
  const precioTxt = precioNum === 0
    ? 'Gratis'
    : `$${precioNum.toLocaleString('es-CO')} ${ticket?.currency || 'COP'}`;

  const degradadoClaro = d.estilo === 'degradado' && colorEsClaro(d.fondoColor);

  const estilosCard = {
    cristal: {
      bg: 'linear-gradient(135deg, rgba(255,255,255,0.96) 0%, rgba(244,244,249,0.94) 60%, rgba(255,244,210,0.48) 100%)',
      ink: '#141417',
      muted: '#555866',
      border: '1px solid rgba(20,20,23,0.12)',
      divider: 'rgba(20,20,23,0.16)',
    },
    oscuro: {
      bg: 'radial-gradient(ellipse at 85% 0%, rgba(255,219,101,0.22), transparent 55%), linear-gradient(140deg, #171922 0%, #0E1016 100%)',
      ink: '#FFFFFF',
      muted: '#C0C5D2',
      border: '1px solid rgba(255,255,255,0.18)',
      divider: 'rgba(255,255,255,0.22)',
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
      divider: d.metal === 'plata' ? 'rgba(20,20,23,0.18)' : 'rgba(255,255,255,0.28)',
    },
    minimal: {
      bg: '#FFFFFF',
      ink: '#141417',
      muted: '#616472',
      border: '1.5px solid #E4E4EA',
      divider: 'rgba(20,20,23,0.15)',
    },
    degradado: {
      bg: `linear-gradient(135deg, ${d.fondoColor} 0%, ${d.fondoSecundario} 100%)`,
      ink: degradadoClaro ? '#141417' : '#FFFFFF',
      muted: degradadoClaro ? '#3C3F4D' : 'rgba(255,255,255,0.82)',
      border: degradadoClaro ? '1px solid rgba(20,20,23,0.14)' : '1px solid rgba(255,255,255,0.22)',
      divider: degradadoClaro ? 'rgba(20,20,23,0.18)' : 'rgba(255,255,255,0.28)',
    },
  };

  const look = estilosCard[d.estilo] || estilosCard.cristal;
  const acentoTexto = colorEsClaro(d.acento) ? '#141417' : '#FFFFFF';
  const esTalon = d.formato === 'talon';
  const esPase = d.formato === 'pase';

  return (
    <div
      className="relative overflow-hidden rounded-[22px] transition-all duration-300"
      style={{
        background: look.bg,
        color: look.ink,
        border: look.border,
        boxShadow: '0 10px 28px rgba(17,17,24,0.14)',
      }}
    >
      {/* Imagen de fondo opcional de la boleta */}
      {d.fondoImagen && (
        <>
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-cover bg-center opacity-30"
            style={{ backgroundImage: `url("${d.fondoImagen}")` }}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0"
            style={{
              background: look.ink === '#FFFFFF'
                ? 'linear-gradient(110deg, rgba(14,16,22,0.88) 0%, rgba(14,16,22,0.55) 100%)'
                : 'linear-gradient(110deg, rgba(255,255,255,0.92) 0%, rgba(255,255,255,0.68) 100%)',
            }}
          />
        </>
      )}

      {/* Cabecera de acento para formato Pase VIP */}
      {esPase && (
        <div
          className="relative z-10 px-5 py-2 flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-[0.12em]"
          style={{ background: d.acento, color: acentoTexto }}
        >
          <span className="truncate">{d.insignia}</span>
          <span className="opacity-85 shrink-0">{metal.label} · {metal.desc}</span>
        </div>
      )}

      {/* Banda lateral de acento para formato Clásica y Talón */}
      {!esPase && (
        <span
          aria-hidden="true"
          className="absolute left-0 top-0 bottom-0 w-1.5 z-10"
          style={{ background: d.acento }}
        />
      )}

      <div className={`relative z-10 flex items-stretch ${compacto ? 'p-3.5 gap-3' : 'p-5 gap-4'}`}>
        <div className={`min-w-0 flex-1 flex flex-col justify-between space-y-1.5 ${esPase ? '' : 'pl-2'}`}>
          <div className="space-y-1">
            {!esPase && (
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className="w-4 h-4 rounded-full shrink-0 shadow-sm border border-white/40"
                  style={{ background: metal.esfera }}
                  title={`${metal.label} · ${metal.desc}`}
                />
                <span
                  className="text-[11px] font-bold uppercase tracking-[0.11em] px-2.5 py-0.5 rounded-full"
                  style={{ background: d.acento, color: acentoTexto }}
                >
                  {d.insignia}
                </span>
                <span className="text-[11.5px] font-medium opacity-75 truncate">
                  {metal.label}
                </span>
              </div>
            )}

            <h4 className={`gk-display font-bold leading-tight truncate ${compacto ? 'text-[18px]' : 'text-[22px] sm:text-[24px]'}`}>
              {ticket?.nombre || 'Boleta de evento'}
            </h4>
            <p className={`${compacto ? 'text-[12px]' : 'text-[13px]'} truncate`} style={{ color: look.muted }}>
              {eventoTitulo?.split('—')[0]?.trim()} · {d.subtitulo}
            </p>
          </div>

          <div className="pt-1 flex items-center gap-3 flex-wrap">
            {d.mostrarPrecio && (
              <span className={`${compacto ? 'text-[15.5px]' : 'text-[18px]'} font-bold tabular-nums`}>
                {precioTxt}
              </span>
            )}
            {d.mostrarCupo && ticket?.cupo ? (
              <span className="text-[12px] font-medium opacity-80 tabular-nums">
                Cupo {Number(ticket.cupo).toLocaleString('es-CO')}
              </span>
            ) : null}
          </div>

          {d.notaPie && (
            <p className="text-[11.5px] truncate pt-0.5 opacity-80" style={{ color: look.muted }}>
              {d.notaPie}
            </p>
          )}
        </div>

        {/* Separador perforado + muescas de talón clásico */}
        {d.mostrar_qr && esTalon && (
          <div className="relative flex items-center shrink-0 px-0.5" aria-hidden="true">
            <span className="h-full border-l-2 border-dashed" style={{ borderColor: look.divider }} />
            <span className="absolute -top-6 -left-2.5 w-5 h-5 rounded-full bg-bg dark:bg-[#141722] border border-white/10" />
            <span className="absolute -bottom-6 -left-2.5 w-5 h-5 rounded-full bg-bg dark:bg-[#141722] border border-white/10" />
          </div>
        )}

        {d.mostrar_qr && (
          <div className="shrink-0 flex flex-col items-center justify-center gap-1">
            <div className="bg-white p-2 rounded-[14px] shadow-md border border-black/10">
              <QRCodeSVG
                value={`GTK:${ticket?.id || 'PREVIEW'}`}
                size={compacto ? 54 : 74}
                fgColor={d.colorQr || '#141417'}
                bgColor="#FFFFFF"
                level="M"
                includeMargin={false}
              />
            </div>
            {!compacto && (
              <span className="text-[10px] font-mono uppercase tracking-wider opacity-70">
                QR VERIFICADO
              </span>
            )}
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
      className="fixed inset-0 z-[10015] flex items-center justify-center p-4 bg-[#111218]/65 backdrop-blur-md"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Estudio de diseño de boleta"
    >
      <div
        className="w-full max-w-[1060px] max-h-[92vh] overflow-y-auto rounded-[28px] bg-surface text-text-1 p-6 sm:p-7 border border-border-2 shadow-2xl gk-drop-panel"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 mb-6">
          <div className="min-w-0">
            <p className="gk-eyebrow">ESTUDIO DE BOLETA · MANUAL O VÍA MCP</p>
            <h3 className="gk-display text-[26px] sm:text-[30px] text-text-1 mt-1 truncate">
              Diseña {ticket.nombre}
            </h3>
            <p className="text-[14.5px] text-text-2 mt-0.5">
              Personaliza el formato, fondo, colores, QR y textos de esta boleta. Los cambios se aplican al pase digital y al conector MCP.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar estudio"
            className="w-10 h-10 shrink-0 rounded-full bg-surface-2 hover:bg-surface-3 flex items-center justify-center text-xl text-text-1"
          >
            ×
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Columna izquierda: vista previa en vivo fija */}
          <div className="lg:col-span-6 space-y-4 lg:sticky lg:top-2">
            <div className="rounded-[24px] bg-surface-2/80 border border-border p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-[12px] font-bold uppercase tracking-wider text-text-3">
                  Vista previa real de la boleta
                </p>
                <span className="text-[12px] font-medium text-text-2 capitalize">
                  {diseno.formato} · {diseno.estilo}
                </span>
              </div>
              <TicketDesignCard ticket={ticket} eventoTitulo={eventoTitulo} disenoOverride={diseno} />
            </div>

            <div className="rounded-[20px] bg-[#FFF8E1] dark:bg-[#FFDB65]/10 border border-[#D6A526]/35 p-4 flex items-center justify-between gap-3 flex-wrap">
              <div className="min-w-0 flex-1">
                <strong className="block text-[14.5px] text-text-1">¿Prefieres diseñarla con IA o MCP?</strong>
                <small className="block text-[13px] text-text-2 mt-0.5">
                  Pídele a GestBot el estilo, degradado, textos o acabado y aplica los cambios en un clic.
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
                      promptSugerido: `Diseña la boleta "${ticket.nombre}" con estilo oscuro elegante, formato talón, metal oro y acento dorado.`,
                    },
                  }));
                }}
                className="gk-btn gk-btn-gold !py-2 !px-4 !min-h-[40px] !text-[13.5px]"
              >
                Diseñar con GestBot
              </button>
            </div>
          </div>

          {/* Columna derecha: controles completos del diseño de boleta sin recortes */}
          <div className="lg:col-span-6 space-y-5">
            {/* 1. Formato de la boleta */}
            <div>
              <label className="label">Formato de la boleta</label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {FORMATOS_BOLETA.map((fmt) => (
                  <button
                    key={fmt.id}
                    type="button"
                    onClick={() => setDiseno((prev) => ({ ...prev, formato: fmt.id }))}
                    className={`text-left rounded-[14px] px-3 py-2.5 border transition-all ${
                      diseno.formato === fmt.id
                        ? 'bg-[#FFF3CE] text-[#141417] dark:bg-[#FFDB65]/20 dark:text-[#FFE99E] border-[#D6A526]'
                        : 'bg-surface-2/60 border-border hover:border-border-2 text-text-2'
                    }`}
                  >
                    <strong className={`block text-[13.5px] leading-tight ${diseno.formato === fmt.id ? 'text-[#141417] dark:text-[#FFE99E]' : 'text-text-1'}`}>
                      {fmt.label}
                    </strong>
                    <small className={`block text-[11.5px] mt-0.5 ${diseno.formato === fmt.id ? 'text-[#524628] dark:text-[#E6D49A]' : 'text-text-2'}`}>
                      {fmt.desc}
                    </small>
                  </button>
                ))}
              </div>
            </div>

            {/* 2. Estilo y fondo de la boleta */}
            <div>
              <label className="label">Estilo visual de la boleta</label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {ESTILOS_VISUALES.map((st) => (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => setDiseno((prev) => ({ ...prev, estilo: st.id }))}
                    className={`text-left rounded-[14px] px-3 py-2.5 border transition-all ${
                      diseno.estilo === st.id
                        ? 'bg-[#FFF3CE] text-[#141417] dark:bg-[#FFDB65]/20 dark:text-[#FFE99E] border-[#D6A526]'
                        : 'bg-surface-2/60 border-border hover:border-border-2 text-text-2'
                    }`}
                  >
                    <strong className={`block text-[13.5px] leading-tight ${diseno.estilo === st.id ? 'text-[#141417] dark:text-[#FFE99E]' : 'text-text-1'}`}>
                      {st.label}
                    </strong>
                    <small className={`block text-[11.5px] mt-0.5 ${diseno.estilo === st.id ? 'text-[#524628] dark:text-[#E6D49A]' : 'text-text-2'}`}>
                      {st.desc}
                    </small>
                  </button>
                ))}
              </div>
            </div>

            {/* Colores propios de degradado cuando el estilo es Degradado */}
            {diseno.estilo === 'degradado' && (
              <div className="grid grid-cols-2 gap-3 rounded-[16px] bg-surface-2/60 border border-border p-3.5">
                <label className="flex items-center justify-between gap-2 text-[13px] font-medium text-text-1 cursor-pointer">
                  <span>Color fondo 1</span>
                  <span className="inline-flex items-center gap-2">
                    <span className="font-mono text-[12px] text-text-2">{diseno.fondoColor}</span>
                    <input
                      type="color"
                      value={diseno.fondoColor}
                      onChange={(e) => setDiseno((prev) => ({ ...prev, fondoColor: e.target.value }))}
                      className="w-8 h-8 rounded-full cursor-pointer border border-border bg-transparent"
                    />
                  </span>
                </label>
                <label className="flex items-center justify-between gap-2 text-[13px] font-medium text-text-1 cursor-pointer">
                  <span>Color fondo 2</span>
                  <span className="inline-flex items-center gap-2">
                    <span className="font-mono text-[12px] text-text-2">{diseno.fondoSecundario}</span>
                    <input
                      type="color"
                      value={diseno.fondoSecundario}
                      onChange={(e) => setDiseno((prev) => ({ ...prev, fondoSecundario: e.target.value }))}
                      className="w-8 h-8 rounded-full cursor-pointer border border-border bg-transparent"
                    />
                  </span>
                </label>
              </div>
            )}

            {/* 3. Colores: Acento y QR */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="label">Color de acento</label>
                <div className="flex items-center gap-2 flex-wrap">
                  {ACENTOS.map((a) => (
                    <button
                      key={a.hex}
                      type="button"
                      title={a.nombre}
                      onClick={() => setDiseno((prev) => ({ ...prev, acento: a.hex }))}
                      className={`w-8 h-8 rounded-full border-2 transition-transform ${
                        diseno.acento === a.hex ? 'scale-110 border-text-1 shadow-md' : 'border-white/70 hover:scale-105'
                      }`}
                      style={{ background: a.hex }}
                    />
                  ))}
                  <label
                    title="Elegir otro color"
                    className="relative w-8 h-8 rounded-full border-2 border-dashed border-border-2 overflow-hidden cursor-pointer flex items-center justify-center"
                    style={{ background: diseno.acento }}
                  >
                    <input
                      type="color"
                      value={diseno.acento}
                      onChange={(e) => setDiseno((prev) => ({ ...prev, acento: e.target.value }))}
                      aria-label="Color de acento personalizado"
                      className="opacity-0 absolute inset-0 w-full h-full cursor-pointer"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="label">Color del código QR</label>
                <div className="flex items-center gap-2 flex-wrap">
                  {COLORES_QR.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      title={c.nombre}
                      onClick={() => setDiseno((prev) => ({ ...prev, colorQr: c.hex }))}
                      className={`w-8 h-8 rounded-full border-2 transition-transform ${
                        diseno.colorQr === c.hex ? 'scale-110 border-text-1 shadow-md' : 'border-white/70 hover:scale-105'
                      }`}
                      style={{ background: c.hex }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* 4. Textos amplios de la boleta (sin recortes) */}
            <div className="space-y-3">
              <div className="field">
                <label className="label">Insignia superior</label>
                <input
                  type="text"
                  maxLength={32}
                  value={diseno.insignia}
                  onChange={(e) => setDiseno((prev) => ({ ...prev, insignia: e.target.value }))}
                  placeholder="Ej. PASE OFICIAL, VIP ACCESS, EXPOSITOR"
                  className="input w-full"
                />
              </div>
              <div className="field">
                <label className="label">Subtítulo del pase</label>
                <input
                  type="text"
                  maxLength={80}
                  value={diseno.subtitulo}
                  onChange={(e) => setDiseno((prev) => ({ ...prev, subtitulo: e.target.value }))}
                  placeholder="Ej. Acceso verificado · Corferias Bogotá"
                  className="input w-full"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="field">
                  <label className="label">Nota al pie (opcional)</label>
                  <input
                    type="text"
                    maxLength={90}
                    value={diseno.notaPie}
                    onChange={(e) => setDiseno((prev) => ({ ...prev, notaPie: e.target.value }))}
                    placeholder="Ej. Presenta tu QR en Puerta Norte"
                    className="input w-full"
                  />
                </div>
                <div className="field">
                  <label className="label">Imagen de fondo (URL opcional)</label>
                  <input
                    type="url"
                    value={diseno.fondoImagen}
                    onChange={(e) => setDiseno((prev) => ({ ...prev, fondoImagen: e.target.value }))}
                    placeholder="https://... o /destacados/..."
                    className="input w-full"
                  />
                </div>
              </div>
            </div>

            {/* 5. Acabado metálico de Mi cadena 3D (espacioso, sin cortar texto) */}
            <div>
              <label className="label">Acabado en Mi cadena 3D</label>
              <div className="grid grid-cols-3 gap-2.5">
                {Object.entries(METALES).map(([id, m]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setDiseno((prev) => ({ ...prev, metal: id }))}
                    className={`flex items-center justify-center gap-2 rounded-[14px] px-3 py-2.5 border transition-all ${
                      diseno.metal === id
                        ? 'bg-[#FFF3CE] text-[#141417] dark:bg-[#FFDB65]/20 dark:text-[#FFE99E] border-[#D6A526] font-semibold'
                        : 'bg-surface-2/60 border-border hover:border-border-2 text-text-2'
                    }`}
                  >
                    <span className="w-4 h-4 rounded-full shrink-0" style={{ background: m.esfera }} />
                    <span className="text-[13.5px] whitespace-nowrap">{m.label}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* 6. Elementos visibles */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1">
              <label className="flex items-center gap-2 cursor-pointer text-[14px] text-text-1">
                <input
                  type="checkbox"
                  checked={diseno.mostrar_qr}
                  onChange={(e) => setDiseno((prev) => ({ ...prev, mostrar_qr: e.target.checked }))}
                  className="w-4 h-4 accent-current text-primary"
                />
                Mostrar código QR
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-[14px] text-text-1">
                <input
                  type="checkbox"
                  checked={diseno.mostrarPrecio}
                  onChange={(e) => setDiseno((prev) => ({ ...prev, mostrarPrecio: e.target.checked }))}
                  className="w-4 h-4 accent-current text-primary"
                />
                Mostrar precio
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-[14px] text-text-1">
                <input
                  type="checkbox"
                  checked={diseno.mostrarCupo}
                  onChange={(e) => setDiseno((prev) => ({ ...prev, mostrarCupo: e.target.checked }))}
                  className="w-4 h-4 accent-current text-primary"
                />
                Mostrar cupo
              </label>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-border">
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
