/* src/components/agente/GestBotContextualDrawer.jsx — GestBot unificado, consciente del contexto
 * y con arrastre de PDF/archivos para auto-rellenar formularios en cualquier pantalla.
 *
 * Montado una sola vez en App.jsx:
 *   1. Dibuja a GestBot en su escritorio con lámpara interactiva en TODAS las vistas principales
 *      (incluido el workspace del evento `/eventos/:id`, dashboard, módulos, portada…).
 *   2. Al hacer clic en GestBot o en cualquier botón «Rellenar con GestBot» / «Diseñar con IA»,
 *      abre el panel lateral de cristal sin salir de la pantalla ni perder los campos escritos.
 *   3. Detecta automáticamente la ruta, sección (`?s=...&t=...`) y evento actual, sugiere acciones
 *      exactas y permite arrastrar un PDF o escribir para llenar el formulario al instante. */

import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useLocation } from 'react-router-dom';
import Acompanante from './Acompanante.jsx';
import Criatura from './Criatura.jsx';
import { agenteApi } from '../../api/agente.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import {
  leerArchivoParaGestbot,
  extraerCamposPorContexto,
} from '../../lib/extractorDocumentoIA.js';

function detectarContextoPantalla(pathname, search) {
  const params = new URLSearchParams(search || '');
  const s = params.get('s') || '';
  const t = params.get('t') || '';
  const enEvento = /^\/eventos\/([^/]+)/.test(pathname) && pathname !== '/eventos/nuevo';

  if (enEvento && s === 'zonas' && t === 'stands') {
    return {
      id: 'stand',
      etiqueta: 'Zonas del evento · Stands',
      saludo: 'Detecté que estás en Zonas del evento, Stands. ¿Agregamos un stand nuevo? Arrástrame un PDF, ficha comercial o imagen del expositor y relleno nombre, número de stand, descripción y sitio web para que solo revises y guardes.',
      sugerencias: [
        'Agrega el stand Café del Valle en el puesto B-14, café de especialidad, web https://cafedelvalle.co',
        'Rellena un stand patrocinador tecnológico en el pabellón principal',
        '¿Qué datos me recomiendas pedir a cada expositor?',
      ],
    };
  }
  if (enEvento && s === 'comercial' && (!t || t === 'boletas')) {
    return {
      id: 'boleta',
      etiqueta: 'Entradas y dinero · Boletas y diseño',
      saludo: 'Estás en Entradas y dinero, Boletas. Puedo crear boletas desde un PDF de tarifas o personalizar el diseño visual de cualquiera (colores, estilo Cristal, Oscuro o Metálico, aleación Oro, Plata o Cobre e insignia) al instante o vía MCP.',
      sugerencias: [
        'Diseña una boleta VIP oscura con acento dorado y metal Oro',
        'Crea un Pase General en $45.000 con 500 cupos y estilo Cristal',
        'Haz un diseño minimalista color esmeralda para Prensa',
      ],
    };
  }
  if (enEvento && s === 'zonas') {
    return {
      id: 'zona',
      etiqueta: 'Zonas del evento · Recinto y mapa',
      saludo: 'Estás en Zonas del evento. Arrástrame un PDF o plano con tus zonas, aforos o stands y te ayudo a estructurarlas o revisar la operación del recinto.',
      sugerencias: [
        'Revisa el estado del mapa 2D y 3D con sus marcadores',
        'Crea la zona Pabellón Innovación con capacidad para 600 personas',
        '¿Cómo está el arqueo de la plazoleta gastronómica POS?',
      ],
    };
  }
  if (enEvento && s === 'actividades') {
    return {
      id: 'sesion',
      etiqueta: 'Actividades · Programa y torneos',
      saludo: 'Estás en Actividades del evento. Arrástrame un PDF del cronograma o escríbeme las charlas y te ayudo a cargar agenda, ponentes o actas de torneo.',
      sugerencias: [
        'Revisa las actas del torneo oficial',
        'Propón una agenda de 3 bloques para feria tecnológica',
        '¿Qué actividades tienen más participación?',
      ],
    };
  }
  if (enEvento) {
    return {
      id: 'evento',
      etiqueta: 'Workspace del evento · Resumen',
      saludo: 'Estoy siguiendo tu evento activo. Puedes arrastrarme un PDF para extraer información o pedirme revisar los 6 eslabones de Vida del evento, ventas, plazoleta POS, custodia de activos o actas.',
      sugerencias: [
        '¿Cuál es el arqueo de la plazoleta POS?',
        'Revisa la custodia de activos y el cierre de operación',
        'Verifica qué falta en los 6 eslabones de mi evento',
      ],
    };
  }
  if (pathname === '/eventos/nuevo') {
    return {
      id: 'evento',
      etiqueta: 'Crear evento nuevo',
      saludo: '¡Vamos a crear tu evento! Arrástrame el brochure o PDF del evento aquí y extraigo título, lugar, ciudad y descripción para pre-llenar el formulario.',
      sugerencias: [
        'Ayúdame a estructurar una feria de tecnología para 3.000 personas',
        'Sugiere tipos de boleta y precios para un congreso de 2 días',
      ],
    };
  }
  return {
    id: 'general',
    etiqueta: pathname === '/' ? 'Portada Gestek' : 'Mi espacio Gestek',
    saludo: '¡Hola! Soy GestBot. Detecto la pantalla en la que trabajas y puedo ayudarte a rellenar formularios arrastrando un PDF, diseñar boletas, consultar ventas o conectar tus herramientas por MCP.',
    sugerencias: [
      'Resume mis eventos activos',
      '¿Cuál es el arqueo de la plazoleta POS?',
      'Explícame cómo funciona Mi cadena 3D y los 6 eslabones',
    ],
  };
}

const OCULTAR_ESCRITORIO_EN = [
  '/embed/',
  '/vista-previa/',
  '/login',
  '/register',
  '/recuperar',
  '/restablecer',
  '/confirmar',
  '/completar-perfil',
  '/gestbot',
];

export default function GestBotContextualDrawer() {
  const { pathname, search } = useLocation();
  const { token } = useAuth();
  const { success, error: toastErr } = useToast();

  const contextoBase = useMemo(
    () => detectarContextoPantalla(pathname, search),
    [pathname, search],
  );

  const [abierto, setAbierto] = useState(false);
  const [overrideCtx, setOverrideCtx] = useState(null); // { contexto, ticketId, ticketNombre, seccion }
  const [mensajes, setMensajes] = useState([]);
  const [entrada, setEntrada] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [arrastrando, setArrastrando] = useState(false);
  const [leyendoArchivo, setLeyendoArchivo] = useState(false);
  const [camposExtraidos, setCamposExtraidos] = useState(null); // { contexto, campos, origen, ticketId }

  const fileInputRef = useRef(null);
  const scrollRef = useRef(null);

  const ctxActual = useMemo(() => {
    if (!overrideCtx) return contextoBase;
    return {
      ...contextoBase,
      id: overrideCtx.contexto || contextoBase.id,
      etiqueta: overrideCtx.seccion || contextoBase.etiqueta,
      ticketId: overrideCtx.ticketId || null,
      ticketNombre: overrideCtx.ticketNombre || null,
    };
  }, [contextoBase, overrideCtx]);

  /* Al cambiar de pantalla limpiamos overrides anteriores y actualizamos contexto */
  useEffect(() => {
    setOverrideCtx(null);
    setCamposExtraidos(null);
  }, [pathname, search]);

  /* Escuchar apertura contextual desde cualquier botón de la app */
  useEffect(() => {
    const onAbrir = (e) => {
      const detail = e?.detail || {};
      if (detail.contexto || detail.ticketId || detail.seccion) {
        setOverrideCtx({
          contexto: detail.contexto || null,
          ticketId: detail.ticketId || null,
          ticketNombre: detail.ticketNombre || null,
          seccion: detail.seccion || null,
        });
      }
      if (detail.promptSugerido) {
        setEntrada(detail.promptSugerido);
      }
      setAbierto(true);
    };
    window.addEventListener('gestbot:abrir', onAbrir);
    return () => window.removeEventListener('gestbot:abrir', onAbrir);
  }, []);

  useEffect(() => {
    if (!abierto) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setAbierto(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [abierto]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [mensajes, camposExtraidos, enviando]);

  const aplicarCamposAlFormulario = (paquete) => {
    if (!paquete?.campos) return;
    window.dispatchEvent(new CustomEvent('gestbot:autofill', {
      detail: {
        contexto: paquete.contexto,
        campos: paquete.campos,
        ticketId: paquete.ticketId || ctxActual.ticketId || null,
      },
    }));
    success('Campos aplicados al formulario. Revisa los datos y guarda cuando estés listo.');
  };

  const procesarArchivo = async (file) => {
    if (!file) return;
    setLeyendoArchivo(true);
    try {
      const leido = await leerArchivoParaGestbot(file);
      const campos = extraerCamposPorContexto(leido.texto, ctxActual.id, {
        nombreArchivo: leido.nombre,
        previewUrl: leido.previewUrl,
      });
      const paquete = {
        contexto: ctxActual.id,
        campos,
        origen: leido.nombre,
        ticketId: ctxActual.ticketId || null,
      };
      setCamposExtraidos(paquete);
      setMensajes((prev) => [
        ...prev,
        {
          role: 'user',
          content: `Adjunté "${leido.nombre}"${leido.paginas ? ` (${leido.paginas} pág.)` : ''}.`,
        },
        {
          role: 'assistant',
          content: `Leí "${leido.nombre}" y detecté los datos clave para **${ctxActual.etiqueta}**. Pulsa "Aplicar al formulario" y yo lleno los campos por ti para que solo edites lo que quieras.`,
        },
      ]);
      /* Auto-aplicar directo cuando ya hay un formulario de stand o boleta escuchando */
      if (['stand', 'boleta', 'diseno_boleta'].includes(ctxActual.id)) {
        aplicarCamposAlFormulario(paquete);
      }
    } catch (err) {
      toastErr(err?.message || 'No pude leer ese archivo. Prueba con PDF, TXT, CSV o imagen.');
    } finally {
      setLeyendoArchivo(false);
    }
  };

  const enviarMensaje = async (textoDirecto) => {
    const limpio = String(textoDirecto ?? entrada).trim();
    if (!limpio || enviando) return;
    setEntrada('');

    const nuevoHistorial = [...mensajes, { role: 'user', content: limpio }];
    setMensajes(nuevoHistorial);

    /* Detección inmediata de intención de rellenar o diseñar en el contexto activo */
    const pideRellenarODisenar = /(agrega|crea|rellena|llena|pon|diseña|disena|cambia|edita|color|dorad|oscur|minimal|oro|plata|cobre|stand|boleta|pase)/i.test(limpio);
    if (pideRellenarODisenar && ['stand', 'boleta', 'diseno_boleta', 'zona', 'sesion'].includes(ctxActual.id)) {
      const campos = extraerCamposPorContexto(limpio, ctxActual.id);
      const paquete = {
        contexto: ctxActual.id,
        campos,
        origen: 'Instrucción en chat',
        ticketId: ctxActual.ticketId || null,
      };
      setCamposExtraidos(paquete);
    }

    setEnviando(true);
    try {
      if (token) {
        const contextoPrompt = `[Contexto UI: ${ctxActual.etiqueta}${ctxActual.ticketNombre ? ` · Boleta "${ctxActual.ticketNombre}"` : ''}] ${limpio}`;
        const d = await agenteApi.chat([
          ...mensajes.slice(-8),
          { role: 'user', content: contextoPrompt },
        ]);
        setMensajes((prev) => [
          ...prev,
          { role: 'assistant', content: d?.reply || 'Listo. Ya preparé la propuesta abajo para aplicarla al formulario.' },
        ]);
      } else {
        setMensajes((prev) => [
          ...prev,
          { role: 'assistant', content: 'Preparé una propuesta según tu mensaje. Inicia sesión para sincronizarla directamente con tu cuenta y tus conectores MCP.' },
        ]);
      }
    } catch {
      setMensajes((prev) => [
        ...prev,
        { role: 'assistant', content: 'Preparé los campos detectados abajo. Puedes aplicarlos al formulario ahora mismo y editarlos manualmente.' },
      ]);
    } finally {
      setEnviando(false);
    }
  };

  const esMarcaBlanca = (/^\/(app\/)?explorar\/[^/]+/.test(pathname) && !/^\/(app\/)?explorar\/?$/.test(pathname))
    || pathname.startsWith('/mi-ticket/');
  const ocultarEscritorio = esMarcaBlanca || OCULTAR_ESCRITORIO_EN.some((pref) => pathname.startsWith(pref));

  return (
    <>
      {/* GestBot en su escritorio con lámpara interactiva — presente en toda la app */}
      {!ocultarEscritorio && (
        <Acompanante lado="derecha" alAbrir={() => setAbierto(true)} />
      )}

      {/* Drawer lateral contextual de cristal (sin salir de tu pantalla actual) */}
      {abierto && typeof document !== 'undefined' && createPortal(
        <div
          className="fixed inset-0 z-[10010] flex justify-end"
          role="dialog"
          aria-modal="true"
          aria-label="GestBot asistente contextual"
          data-testid="gestbot-contextual-drawer"
        >
          <div
            className="absolute inset-0 bg-[#111218]/35 backdrop-blur-[2px]"
            onClick={() => setAbierto(false)}
          />

          <aside
            onDragOver={(e) => { e.preventDefault(); setArrastrando(true); }}
            onDragLeave={(e) => { if (e.currentTarget === e.target) setArrastrando(false); }}
            onDrop={(e) => {
              e.preventDefault();
              setArrastrando(false);
              const f = e.dataTransfer?.files?.[0];
              if (f) procesarArchivo(f);
            }}
            className={`relative z-10 h-full w-[455px] max-w-[95vw] bg-surface/95 dark:bg-[#181920]/95 backdrop-blur-2xl border-l border-border-2 shadow-2xl flex flex-col gk-slide-over ${
              arrastrando ? 'ring-4 ring-inset ring-[#FFDB65]' : ''
            }`}
          >
            {/* Cabecera contextual */}
            <div className="px-5 py-4 border-b border-border flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="shrink-0 -my-1">
                  <Criatura size={44} mood={enviando || leyendoArchivo ? 'thinking' : 'happy'} sinAura />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="gk-display text-[20px] text-text-1 font-semibold leading-tight">GestBot</h2>
                    <span className="text-[11.5px] font-semibold px-2 py-0.5 rounded-full bg-[#FFF3CE] text-[#715912] dark:bg-[#FFDB65]/20 dark:text-[#FFE48A]">
                      IA Contextual
                    </span>
                  </div>
                  <p className="text-[13px] text-text-2 truncate mt-0.5">
                    Detectado: <strong className="text-text-1">{ctxActual.etiqueta}</strong>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {token && (
                  <Link
                    to="/gestbot"
                    onClick={() => setAbierto(false)}
                    title="Abrir vista completa y conexiones MCP"
                    className="px-3 py-1.5 rounded-full bg-surface-2 hover:bg-surface-3 text-[13px] font-semibold text-text-1 transition-colors"
                  >
                    Pantalla completa
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => setAbierto(false)}
                  aria-label="Cerrar GestBot"
                  className="w-9 h-9 rounded-full bg-surface-2 hover:bg-surface-3 text-text-1 text-lg flex items-center justify-center transition-colors"
                >
                  ×
                </button>
              </div>
            </div>

            {/* Zona de arrastre PDF / Archivo */}
            <div className="px-5 pt-3.5 pb-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={leyendoArchivo}
                className={`w-full rounded-[18px] border-2 border-dashed px-4 py-3 text-left transition-all flex items-center gap-3 ${
                  arrastrando
                    ? 'border-[#D6A526] bg-[#FFF5D4] dark:bg-[#FFDB65]/15 scale-[1.01]'
                    : 'border-border-2 bg-surface-2/50 hover:border-[#D6A526]/70 hover:bg-surface-2'
                }`}
              >
                <span className="w-10 h-10 rounded-xl bg-[#FFDB65]/25 text-[#715912] dark:text-[#FFE48A] flex items-center justify-center shrink-0">
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                    <path d="M14 2v6h6M12 18v-6m-3 3l3-3 3 3" />
                  </svg>
                </span>
                <span className="min-w-0 flex-1">
                  <strong className="block text-[14px] font-semibold text-text-1">
                    {leyendoArchivo
                      ? 'Leyendo archivo y extrayendo campos…'
                      : arrastrando
                        ? '¡Suelta aquí el archivo!'
                        : 'Arrastra un PDF, ficha o imagen aquí'}
                  </strong>
                  <small className="block text-[12.5px] text-text-2 truncate">
                    Extraigo los datos para {ctxActual.etiqueta} y tú solo revisas y guardas.
                  </small>
                </span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.txt,.md,.csv,.json,image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) procesarArchivo(f);
                  e.target.value = '';
                }}
              />
            </div>

            {/* Conversación + tarjeta de auto-relleno */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-3 space-y-3.5 no-scrollbar">
              {/* Mensaje de bienvenida contextual */}
              <div className="rounded-[20px] bg-surface-2/80 border border-border px-4 py-3.5 text-[14.5px] text-text-1 leading-relaxed">
                {ctxActual.ticketNombre && (
                  <p className="text-[12.5px] font-semibold text-primary mb-1">
                    Editando diseño de: {ctxActual.ticketNombre}
                  </p>
                )}
                {ctxActual.saludo}
              </div>

              {/* Sugerencias rápidas del lugar actual */}
              {mensajes.length === 0 && (
                <div className="space-y-1.5">
                  <p className="text-[12px] font-bold uppercase tracking-wider text-text-3 px-1">
                    Acciones rápidas para esta ventana
                  </p>
                  {ctxActual.sugerencias.map((sug) => (
                    <button
                      key={sug}
                      type="button"
                      onClick={() => enviarMensaje(sug)}
                      className="w-full text-left rounded-[15px] border border-border bg-surface hover:bg-surface-2 px-3.5 py-2.5 text-[14px] text-text-1 transition-all cristal-press"
                    >
                      {sug}
                    </button>
                  ))}
                </div>
              )}

              {/* Burbujas del chat */}
              {mensajes.map((m, i) => (
                <div
                  key={i}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} animate-[fadeUp_0.25s_ease_both]`}
                >
                  <div
                    className={`max-w-[88%] rounded-[18px] px-4 py-3 text-[14.5px] leading-relaxed whitespace-pre-line ${
                      m.role === 'user'
                        ? 'bg-[#141417] text-white dark:bg-[#FFDB65] dark:text-[#141417] font-medium'
                        : 'bg-surface-2 border border-border text-text-1'
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))}

              {/* Tarjeta de campos listos para aplicar al formulario */}
              {camposExtraidos && (
                <div className="rounded-[20px] border-2 border-[#D6A526]/55 bg-[#FFF9E6] dark:bg-[#FFDB65]/10 p-4 space-y-3 animate-[fadeUp_0.3s_ease_both]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] font-bold uppercase tracking-wider text-[#715912] dark:text-[#FFE48A]">
                      Datos listos ({camposExtraidos.origen})
                    </span>
                    <button
                      type="button"
                      onClick={() => setCamposExtraidos(null)}
                      className="text-text-3 hover:text-text-1 text-sm"
                    >
                      ×
                    </button>
                  </div>
                  <div className="space-y-1.5 text-[13.5px]">
                    {Object.entries(camposExtraidos.campos)
                      .filter(([k, v]) => v !== '' && v !== null && k !== 'logo_url')
                      .map(([k, v]) => (
                        <div key={k} className="flex items-start justify-between gap-2 bg-surface/80 rounded-xl px-3 py-1.5 border border-border">
                          <span className="text-text-2 capitalize font-medium">{k.replace('_', ' ')}</span>
                          <span className="text-text-1 font-semibold text-right truncate max-w-[210px]">
                            {typeof v === 'object' ? `${v.estilo} · ${v.metal} · ${v.insignia}` : String(v)}
                          </span>
                        </div>
                      ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => aplicarCamposAlFormulario(camposExtraidos)}
                    className="gk-btn gk-btn-gold w-full !py-2.5 !text-[14.5px]"
                  >
                    Aplicar al formulario ahora
                  </button>
                </div>
              )}

              {enviando && (
                <div className="flex items-center gap-2.5 text-[14px] text-text-2 px-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#E0B12B] animate-pulse" />
                  GestBot está pensando…
                </div>
              )}
            </div>

            {/* Compositor inferior */}
            <form
              onSubmit={(e) => { e.preventDefault(); enviarMensaje(); }}
              className="p-4 border-t border-border bg-surface/80 flex items-center gap-2"
            >
              <input
                type="text"
                value={entrada}
                onChange={(e) => setEntrada(e.target.value)}
                placeholder="Pídele algo a GestBot o arrastra un PDF…"
                className="flex-1 rounded-full bg-surface-2 border border-border px-4 py-2.5 text-[14.5px] text-text-1 placeholder:text-text-3 focus:outline-none focus:ring-2 focus:ring-primary/40"
              />
              <button
                type="submit"
                disabled={enviando || !entrada.trim()}
                className="gk-btn gk-btn-primary !min-h-[42px] !px-4 !text-[14px]"
              >
                Enviar
              </button>
            </form>
          </aside>
        </div>,
        document.body,
      )}
    </>
  );
}
