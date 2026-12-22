import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Laptop, Telefono } from './MarcoDispositivo.jsx';
import Criatura from '../../../components/agente/Criatura.jsx';
import { useI18n } from '../../../context/I18nContext.jsx';

/* Hero Sticky Scrollytelling (inspirado en IV FITTCA /explorar/nb):
   Contenedor de 340vh con escenario fijo 100svh que transforma el scroll continuo
   (0% a 100%) en 4 capítulos cinematográficos con crossfade de fotos reales,
   zoom de cámara suave, barra de progreso dorada inferior y cero sobrecarga pesada. */

const CAPITULOS_HERO = [
  {
    id: 'infraestructura',
    etiqueta: '01 · Infraestructura integral',
    kicker: 'GESTEK · SISTEMA OPERATIVO DE EVENTOS',
    foto: '/destacados/festech/03-ibague-robot-publico.webp',
    tituloSecundario: 'Todo tu evento en una sola plataforma',
    detalle: 'Boletería, puerta sin internet, mapa 3D, plazoleta POS, torneos y acreditación bajo tu propia marca.',
    dato: 'Una cuenta · 6 perspectivas',
  },
  {
    id: 'puerta-offline',
    etiqueta: '02 · Puerta offline y alta concurrencia',
    kicker: 'PROBADO EN CAMPO · IBAGUÉ Y HONDA',
    foto: '/destacados/honda/05-honda-escenario.jpg',
    tituloSecundario: 'Más de 7.000 ingresos validados y cero filas detenidas sin red',
    detalle: 'Escaneo QR con cola local en el dispositivo y sincronización automática cuando vuelve la señal.',
    dato: '0% comisión sobre tus boletas',
  },
  {
    id: 'experiencia-vivo',
    etiqueta: '03 · Arena, stands y plazoleta POS',
    kicker: 'EXPERIENCIA COMPLETA EN EL RECINTO',
    foto: '/destacados/festech/04-ibague-torneo-gamer.webp',
    tituloSecundario: 'Torneos, recorridos de stands y pedidos gastronómicos en vivo',
    detalle: 'Conecta el mapa interactivo con visitas QR a expositores, llaves competitivas y tablero de cocina.',
    dato: '100% marca blanca personalizable',
  },
  {
    id: 'gestbot-copiloto',
    etiqueta: '04 · GestBot copiloto en tu panel',
    kicker: 'INTELIGENCIA CONTEXTUAL AL INICIAR SESIÓN',
    foto: '/destacados/honda/04-honda-dia1.jpg',
    tituloSecundario: 'Arrastra un PDF y deja que GestBot pre-llene tu evento',
    detalle: 'GestBot se activa exclusivamente dentro de tu panel de organizador para proteger los recursos de tu cuenta.',
    dato: 'Listo para operar hoy mismo',
  },
];

export default function HeroScrollytelling({ modo, onCambiarModo }) {
  const { t } = useI18n();
  const pistaRef = useRef(null);
  const [progreso, setProgreso] = useState(0);

  useEffect(() => {
    let raf = 0;
    const calcular = () => {
      raf = 0;
      const el = pistaRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const recorrido = el.offsetHeight - window.innerHeight;
      if (recorrido <= 0) { setProgreso(0); return; }
      const p = Math.min(1, Math.max(0, -rect.top / recorrido));
      setProgreso(p);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(calcular);
    };
    calcular();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll, { passive: true });
    return () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);

  const total = CAPITULOS_HERO.length;
  const indice = Math.min(total - 1, Math.floor(progreso * total));
  const cap = CAPITULOS_HERO[indice];
  const progresoPct = Math.round(progreso * 100);
  const escalaCamara = 1.02 + progreso * 0.12;

  const irACapitulo = (idx) => {
    const el = pistaRef.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const recorrido = Math.max(1, el.offsetHeight - window.innerHeight);
    const destino = top + (idx / total) * recorrido + 12;
    window.scrollTo({ top: destino, behavior: 'smooth' });
  };

  return (
    <section
      ref={pistaRef}
      aria-label="Recorrido interactivo de GESTEK"
      className="relative w-full"
      style={{ height: '320vh' }}
    >
      <div className="sticky top-0 h-[100svh] w-full overflow-hidden bg-[#0A0D12] flex flex-col justify-between">
        {/* Capas fotográficas full-bleed con crossfade cinematográfico y zoom ligado al scroll */}
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
          {CAPITULOS_HERO.map((c, idx) => (
            <img
              key={c.id}
              src={c.foto}
              alt=""
              loading={idx === 0 ? 'eager' : 'lazy'}
              className="absolute inset-0 w-full h-full object-cover transition-opacity duration-700 ease-out"
              style={{
                opacity: idx === indice ? 0.42 : 0,
                transform: `scale(${idx === indice ? escalaCamara.toFixed(3) : 1.08})`,
                transition: 'opacity 700ms ease, transform 180ms linear',
              }}
            />
          ))}
          {/* Máscara editorial de alto contraste */}
          <div className="absolute inset-0 bg-gradient-to-r from-[#090B10]/95 via-[#090B10]/78 to-[#090B10]/45" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#090B10] via-transparent to-[#090B10]/55" />
        </div>

        {/* Contenido principal en ancho completo */}
        <div className="relative z-10 flex-1 flex items-center px-4 sm:px-6 lg:px-10 pt-20 pb-14">
          <div className="w-full max-w-[1440px] mx-auto grid lg:grid-cols-[1.02fr_0.98fr] gap-8 lg:gap-12 items-center">
            {/* Columna izquierda: titular fijo + narrativa reactiva al scroll */}
            <div className="text-center lg:text-left space-y-5 min-w-0">
              <p className="inline-flex items-center gap-2 rounded-full border border-[#FFDB65]/40 bg-black/55 backdrop-blur-md px-4 py-1.5 text-[12.5px] font-bold tracking-wider uppercase text-[#FFDB65]">
                <span className="h-2 w-2 rounded-full bg-[#FFDB65]" />
                {cap.kicker}
              </p>

              <h1 className="text-[34px] sm:text-[50px] lg:text-[60px] font-bold font-display tracking-tight text-white leading-[1.05]">
                {t('La infraestructura de software para tu evento')}
              </h1>

              <p className="text-[17px] sm:text-[20px] text-white/85 leading-relaxed max-w-2xl mx-auto lg:mx-0">
                {indice === 0
                  ? t('Boletería, puerta offline, ciclo de vida 3D, cadena QR metálica, recinto .glb, plazoleta POS, torneos y GestBot en una sola cuenta.')
                  : cap.detalle}
              </p>

              {/* CTAs principales */}
              <div className="pt-1 grid grid-cols-1 sm:flex sm:flex-row items-center justify-center lg:justify-start gap-3">
                <Link to="/cotizar" className="gk-btn gk-btn-gold w-full sm:w-auto justify-center !px-7 !py-3.5 !text-[16px]">
                  {t('Cotiza tu evento')}
                </Link>
                <Link to="/register" className="gk-btn gk-btn-primary w-full sm:w-auto justify-center !px-7 !py-3.5 !text-[16px]">
                  {t('Empieza gratis')}
                </Link>
                <Link to="/login" className="gk-btn w-full sm:w-auto justify-center !px-6 !py-3.5 !text-[16px] !bg-white/10 !text-white !border-white/25 hover:!bg-white/20">
                  {t('Probar panel')}
                </Link>
                <a href="#video-gestek" className="gk-btn w-full sm:w-auto justify-center !px-5 !py-3.5 !text-[15.5px] !bg-black/45 !text-[#FFDB65] !border-[#FFDB65]/40 hover:!bg-black/65">
                  Ver video (42 s)
                </a>
              </div>

              {/* Selector 2 en 1: Interactiva con scroll vs Clásica estática */}
              <div className="flex flex-wrap items-center justify-center lg:justify-start gap-3 pt-1">
                <div className="inline-flex items-center gap-1 rounded-2xl border border-white/20 bg-black/60 backdrop-blur-md p-1">
                  <button
                    type="button"
                    onClick={() => onCambiarModo('interactiva')}
                    aria-pressed={modo === 'interactiva'}
                    className={`rounded-xl px-3.5 py-1.5 text-[13.5px] font-semibold transition-all ${
                      modo === 'interactiva'
                        ? 'bg-[#FFDB65] text-[#141417]'
                        : 'text-white/80 hover:text-white'
                    }`}
                  >
                    Interactiva con scroll
                  </button>
                  <button
                    type="button"
                    onClick={() => onCambiarModo('clasica')}
                    aria-pressed={modo === 'clasica'}
                    className={`rounded-xl px-3.5 py-1.5 text-[13.5px] font-semibold transition-all ${
                      modo === 'clasica'
                        ? 'bg-[#FFDB65] text-[#141417]'
                        : 'text-white/80 hover:text-white'
                    }`}
                  >
                    Clásica estática
                  </button>
                </div>

                <span className="text-[14.5px] text-white/75">
                  {t('¿Ya compraste tu boleta?')}{' '}
                  <Link to="/recuperar-compra" className="font-semibold text-[#FFDB65] underline underline-offset-4">
                    {t('Recuperar mis boletas')}
                  </Link>
                </span>
              </div>
            </div>

            {/* Columna derecha: Escena visual que reacciona al capítulo activo del scroll */}
            <div className="relative min-w-0">
              {indice === 0 && (
                <div className="relative pb-10 sm:pb-12 pr-2 sm:pr-[8%] pl-2 sm:pl-[6%]">
                  <Laptop nombre="boleteria-pc" alt={t('Panel de boletería de GESTEK con los tipos de boleta de un evento')} />
                  <div className="absolute bottom-0 right-0 w-[28%] sm:w-[24%] z-20">
                    <Telefono nombre="puerta-cel" alt={t('Control de ingreso en el celular')} />
                  </div>
                  <div className="absolute -bottom-3 left-0 sm:-left-2 z-20 flex flex-col items-center rounded-3xl border border-white/20 bg-[#11141C]/92 backdrop-blur-md px-3 py-2 shadow-2xl">
                    <Criatura estado="idle" size={92} label="GestBot de GESTEK" />
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#FFDB65]">GestBot IA</span>
                  </div>
                </div>
              )}

              {indice === 1 && (
                <div className="rounded-3xl border border-[#FFDB65]/40 bg-[#10141D]/90 backdrop-blur-xl p-6 sm:p-8 shadow-2xl space-y-5">
                  <div className="flex items-center justify-between gap-3 border-b border-dashed border-white/20 pb-4">
                    <div>
                      <p className="text-[12px] font-bold uppercase tracking-wider text-[#FFDB65]">BOLETA QR · MODO OFFLINE</p>
                      <h2 className="text-[24px] font-bold text-white mt-1">Operación real sin depender de internet</h2>
                    </div>
                    <span className="rounded-xl bg-emerald-500/20 border border-emerald-400/40 px-3 py-1.5 text-[12.5px] font-bold text-emerald-300">
                      Cola local activa
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-3 text-center">
                    <div className="rounded-2xl bg-white/8 border border-white/12 p-4">
                      <p className="text-[24px] sm:text-[28px] font-bold font-display text-[#FFDB65]">+7.000</p>
                      <p className="text-[12.5px] text-white/80 mt-0.5">Ingresos Festech</p>
                    </div>
                    <div className="rounded-2xl bg-white/8 border border-white/12 p-4">
                      <p className="text-[24px] sm:text-[28px] font-bold font-display text-[#FFDB65]">2</p>
                      <p className="text-[12.5px] text-white/80 mt-0.5">Puertas en vivo</p>
                    </div>
                    <div className="rounded-2xl bg-white/8 border border-white/12 p-4">
                      <p className="text-[24px] sm:text-[28px] font-bold font-display text-emerald-300">0</p>
                      <p className="text-[12.5px] text-white/80 mt-0.5">Filas sin red</p>
                    </div>
                  </div>
                  <p className="text-[15.5px] text-white/85 leading-relaxed">
                    Probado en vivo en Festech Ibagué e IV Fittca Honda. Si cae la red en el recinto, el staff sigue escaneando y todo sincroniza al instante al volver la señal.
                  </p>
                </div>
              )}

              {indice === 2 && (
                <div className="rounded-3xl border border-white/20 bg-[#10141D]/90 backdrop-blur-xl p-6 sm:p-8 shadow-2xl space-y-5">
                  <p className="text-[12px] font-bold uppercase tracking-wider text-[#FFDB65]">MÓDULOS CONECTADOS</p>
                  <h2 className="text-[24px] sm:text-[28px] font-bold text-white leading-tight">{cap.tituloSecundario}</h2>
                  <div className="grid sm:grid-cols-2 gap-3">
                    {[
                      { t: 'Recinto 2D y 3D', d: 'Mapa interactivo con concurrencia por zona y stands con QR.' },
                      { t: 'Plazoleta POS', d: 'Pedidos por local, pantalla de cocina y arqueo automático.' },
                      { t: 'Torneos y arena', d: 'Llaves en vivo, actas arbitrales y ranking en pantalla.' },
                      { t: 'API REST y Webhooks', d: 'Conexión directa con tu CRM con firma HMAC-SHA256.' },
                    ].map((item) => (
                      <div key={item.t} className="rounded-2xl border border-white/12 bg-white/6 p-4">
                        <p className="text-[15.5px] font-bold text-[#FFDB65]">{item.t}</p>
                        <p className="text-[13.5px] text-white/80 mt-1 leading-snug">{item.d}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {indice === 3 && (
                <div className="rounded-3xl border border-[#FFDB65]/45 bg-[#10141D]/92 backdrop-blur-xl p-6 sm:p-8 shadow-2xl flex flex-col sm:flex-row items-center gap-6">
                  <div className="shrink-0 flex flex-col items-center rounded-3xl border border-white/15 bg-black/50 p-4">
                    <Criatura estado="talking" size={132} label="GestBot explicando tu panel" />
                    <span className="mt-1 rounded-full bg-[#FFDB65] px-3 py-0.5 text-[11.5px] font-bold text-[#141417]">
                      Solo en tu panel
                    </span>
                  </div>
                  <div className="space-y-3 text-center sm:text-left">
                    <p className="text-[12px] font-bold uppercase tracking-wider text-[#FFDB65]">COPILOTO CONTEXTUAL</p>
                    <h2 className="text-[24px] font-bold text-white leading-tight">{cap.tituloSecundario}</h2>
                    <p className="text-[15px] text-white/85 leading-relaxed">
                      Detecta si estás en Boletería, Stands, Mapa o POS. Arrástrale un PDF y deja todo precargado para que solo revises y guardes.
                    </p>
                    <p className="text-[13.5px] font-semibold text-emerald-300">
                      Cero consumo de tokens en la landing pública.
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Barra inferior estilo FITTCA: capítulo activo + línea de progreso dorada + indicador */}
        <div className="relative z-20 px-4 sm:px-6 lg:px-10 pb-5 pt-3 border-t border-white/10 bg-black/55 backdrop-blur-md">
          <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row sm:items-center gap-3">
            <div className="flex items-center justify-between sm:justify-start gap-4 sm:min-w-[270px]">
              <span className="text-[13.5px] font-bold text-[#FFDB65]">{cap.etiqueta}</span>
              <span className="sm:hidden text-[12px] font-semibold text-white/70">{progresoPct}%</span>
            </div>

            <div className="flex-1 flex items-center gap-3">
              <div className="flex-1 h-1.5 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#FFDB65] transition-[width] duration-150"
                  style={{ width: `${Math.max(4, progresoPct)}%` }}
                />
              </div>
              <div className="hidden md:flex items-center gap-1.5">
                {CAPITULOS_HERO.map((c, idx) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => irACapitulo(idx)}
                    aria-label={`Ir a ${c.etiqueta}`}
                    className={`h-2.5 rounded-full transition-all ${
                      idx === indice ? 'w-7 bg-[#FFDB65]' : 'w-2.5 bg-white/30 hover:bg-white/60'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="hidden sm:flex items-center justify-end gap-2 sm:min-w-[140px]">
              <span className="text-[12.5px] font-semibold uppercase tracking-wider text-white/75">
                {progresoPct < 96 ? 'Desplázate' : 'Explora abajo'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
