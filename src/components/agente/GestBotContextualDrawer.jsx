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
import { agenteApi } from '../../api/agente.js';
import { faseEApi } from '../../api/faseE.js';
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
  if (enEvento && s === 'zonas' && t === 'mapa') {
    return {
      id: 'zona',
      etiqueta: 'Recinto y mapa · 2D, 3D y temática',
      saludo: 'Estás en Recinto y mapa. Puedes personalizar la temática 2D y 3D desde aquí o vía MCP (mapa.tema), ajustar puertas y zonas o arrastrar un PDF del plano.',
      sugerencias: [
        'Revisa el estado del mapa 2D y 3D con sus marcadores',
        '¿Qué presets de temática existen para mapa.tema vía MCP?',
        'Crea la zona Pabellón Innovación con capacidad para 600 personas',
      ],
    };
  }
  if (enEvento && s === 'zonas' && t === 'gastronomia') {
    return {
      id: 'zona',
      etiqueta: 'Gastronomía y Plazoleta POS',
      saludo: 'Estás en Gastronomía y Plazoleta POS. Te ayudo a organizar locales, cartas, elegir entre modo simple cafetería o plazoleta completa y revisar el arqueo diario.',
      sugerencias: [
        '¿Cómo está el arqueo de la plazoleta gastronómica POS?',
        'Diferencia entre modo simple cafetería y plazoleta completa',
        '¿Cómo funciona el QR de entrega y la pasarela propia de cada local?',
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
  if (enEvento && s === 'actividades' && t === 'torneos') {
    return {
      id: 'sesion',
      etiqueta: 'Actividades · Torneos y llaves',
      saludo: 'Estás en Torneos. Puedo ayudarte a organizar brackets, revisar actas arbitrales y configurar la temática y la inscripción pública (torneoTema) manualmente o vía MCP.',
      sugerencias: [
        'Revisa las actas del torneo oficial',
        '¿Cómo activar o cerrar la inscripción pública en torneoTema?',
        'Propón una estructura de eliminatoria para 16 equipos',
      ],
    };
  }
  if (enEvento && s === 'actividades' && t === 'networking') {
    return {
      id: 'sesion',
      etiqueta: 'Actividades · Rueda de negocios B2B',
      saludo: 'Estás en Rueda de negocios B2B. Te ayudo a organizar mesas, franjas horarias y personalizar colores y permisos de citas (ruedaTema) manualmente o vía MCP.',
      sugerencias: [
        '¿Cómo organizar franjas de 20 minutos para 12 mesas B2B?',
        '¿Cómo personalizar ruedaTema vía MCP o desde el panel?',
        '¿Qué datos pedir en una solicitud de reunión B2B?',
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
  if (enEvento && s === 'asistentes') {
    return {
      id: 'evento',
      etiqueta: 'Gestión de ingreso · QR y NFC',
      saludo: 'Estás en Gestión de ingreso. Te ayudo a revisar el flujo por hora, la sincronización offline en puerta, las manillas Web NFC y el diseño de la Tarjeta QR marca blanca.',
      sugerencias: [
        '¿Cómo funciona la sincronización offline en puerta?',
        'Verifica qué falta en los 6 eslabones de mi evento',
        'Explica cómo el escaneo en puerta desbloquea el Mapa 3D y POS',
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
  '/explorar/',
  '/e/',
  '/mi-ticket',
  '/recuperar-compra',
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

  const [faseDrawer, setFaseDrawer] = useState('cerrado'); // cerrado | agarrando | arrastrando | retrayendo | abierto | cerrando
  const [fijado, setFijado] = useState(() => {
    try { return localStorage.getItem('gestek-gestbot-pinned') === '1'; } catch { return false; }
  });
  const toggleFijado = () => {
    setFijado((v) => {
      const next = !v;
      try { localStorage.setItem('gestek-gestbot-pinned', next ? '1' : '0'); } catch { /* noop */ }
      return next;
    });
  };
  const [overrideCtx, setOverrideCtx] = useState(null); // { contexto, ticketId, ticketNombre, seccion }
  const [mensajes, setMensajes] = useState([]);
  const [entrada, setEntrada] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [arrastrando, setArrastrando] = useState(false);
  const [leyendoArchivo, setLeyendoArchivo] = useState(false);
  const [camposExtraidos, setCamposExtraidos] = useState(null); // { contexto, campos, origen, ticketId }

  const fileInputRef = useRef(null);
  const scrollRef = useRef(null);
  const animTimersRef = useRef([]);

  const limpiarAnimTimers = () => {
    animTimersRef.current.forEach(clearTimeout);
    animTimersRef.current = [];
  };

  useEffect(() => () => limpiarAnimTimers(), []);

  const abrirConAnimacion = () => {
    if (faseDrawer === 'abierto' || faseDrawer === 'arrastrando' || faseDrawer === 'agarrando' || faseDrawer === 'retrayendo') return;
    limpiarAnimTimers();
    const reducido = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducido) {
      setFaseDrawer('abierto');
      return;
    }
    /* Secuencia continua estilo Luffy:
       1) agarrando (0–300ms): GestBot saca el brazo derecho en zigzag y agarra el borde
       2) arrastrando (300–760ms): GestBot se desliza jalando la barra con el brazo conectado a su hombro
       3) retrayendo (760–1120ms): la barra ya llegó; el brazo en zigzag vuelve completo hacia GestBot
       4) abierto (1120ms+): GestBot pasa a su escritorio abajo */
    setFaseDrawer('agarrando');
    animTimersRef.current.push(setTimeout(() => setFaseDrawer('arrastrando'), 300));
    animTimersRef.current.push(setTimeout(() => setFaseDrawer('retrayendo'), 760));
    animTimersRef.current.push(setTimeout(() => setFaseDrawer('abierto'), 1120));
  };

  const cerrarConAnimacion = () => {
    if (faseDrawer === 'cerrado' || faseDrawer === 'cerrando') return;
    limpiarAnimTimers();
    const reducido = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducido) {
      setFaseDrawer('cerrado');
      return;
    }
    setFaseDrawer('cerrando');
    animTimersRef.current.push(setTimeout(() => setFaseDrawer('cerrado'), 260));
  };

  const drawerVisible = faseDrawer === 'arrastrando' || faseDrawer === 'retrayendo' || faseDrawer === 'abierto' || faseDrawer === 'cerrando';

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
      abrirConAnimacion();
    };
    window.addEventListener('gestbot:abrir', onAbrir);
    return () => window.removeEventListener('gestbot:abrir', onAbrir);
  }, [faseDrawer]);

  useEffect(() => {
    if (!drawerVisible) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') cerrarConAnimacion(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerVisible, faseDrawer]);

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
      let archivadoEnDocs = false;
      const matchEvento = location.pathname.match(/^\/eventos\/([^/]+)/);
      const eventoIdActual = matchEvento?.[1] || null;
      if (eventoIdActual && /\.pdf$/i.test(file.name || '')) {
        try {
          const base64 = await new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result || '').split(',')[1] || '');
            reader.onerror = reject;
            reader.readAsDataURL(file);
          });
          if (base64) {
            await faseEApi.subirDocumentoPdf(eventoIdActual, {
              nombre: file.name,
              base64,
              origen: 'gestbot',
              zona_contexto: ctxActual.id,
            });
            archivadoEnDocs = true;
          }
        } catch {
          /* si el backend no tiene ruta de documentos PDF activa, continuamos con la extracción */
        }
      }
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
          content: `Leí "${leido.nombre}" y detecté los datos clave para **${ctxActual.etiqueta}**. Pulsa "Aplicar al formulario" y yo lleno los campos por ti para que solo edites lo que quieras.${archivadoEnDocs ? '\n\nTambién guardé una copia en **Documentos del evento**.' : ''}`,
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
  const esRutaPublicaLanding = ['/', '/como-funciona', '/producto', '/casos', '/precios', '/explorar', '/cotizar', '/faq', '/privacidad', '/terminos'].some(
    (r) => pathname === r || (r !== '/' && pathname.startsWith(`${r}/`)),
  );
  /* En la landing pública o sin sesión, GestBot no está activo para evitar consumo de tokens;
     solo se muestra como demostración visual en la portada. */
  const ocultarEscritorio = !token || esRutaPublicaLanding || esMarcaBlanca || OCULTAR_ESCRITORIO_EN.some((pref) => pathname.startsWith(pref));

  return (
    <>
      {/* Cabecita circular compacta de GestBot: al hacer clic saca la mano y arrastra el panel lateral */}
      {/* Cuerpo circular de GestBot permanece SIEMPRE quieto en la esquina mientras estira el brazo, jala la barra, recoge el brazo y luego se instala en su escritorio con computador ahí mismo */}
      {!ocultarEscritorio && (faseDrawer === 'cerrado' || faseDrawer === 'agarrando' || faseDrawer === 'arrastrando' || faseDrawer === 'retrayendo') && (
        <GestBotCabezaCircular
          fase={faseDrawer}
          onAbrir={abrirConAnimacion}
        />
      )}

      {/* Drawer lateral contextual arrastrado por el brazo zigzag de GestBot; soporta modo fijado para navegar libremente */}
      {drawerVisible && typeof document !== 'undefined' && createPortal(
        <div
          className={`fixed inset-0 z-[10010] flex justify-end ${fijado ? 'pointer-events-none' : ''}`}
          role="dialog"
          aria-modal={!fijado}
          aria-label="GestBot asistente contextual"
          data-testid="gestbot-contextual-drawer"
        >
          {!fijado && (
            <div
              className={`absolute inset-0 bg-[#111218]/35 backdrop-blur-[2px] transition-opacity duration-300 ${
                faseDrawer === 'cerrando' ? 'opacity-0' : 'opacity-100'
              }`}
              onClick={cerrarConAnimacion}
            />
          )}

          <aside
            onDragOver={(e) => { e.preventDefault(); setArrastrando(true); }}
            onDragLeave={(e) => { if (e.currentTarget === e.target) setArrastrando(false); }}
            onDrop={(e) => {
              e.preventDefault();
              setArrastrando(false);
              const f = e.dataTransfer?.files?.[0];
              if (f) procesarArchivo(f);
            }}
            className={`pointer-events-auto relative z-10 h-full w-[450px] max-w-[95vw] bg-surface text-text-1 backdrop-blur-2xl border-l border-border-2 shadow-2xl flex flex-col ${
              faseDrawer === 'cerrando' ? 'gk-drawer-push-out' : 'gk-drawer-pull-in'
            } ${arrastrando ? 'ring-4 ring-inset ring-[#FFDB65]' : ''}`}
          >
            {/* Cabecera contextual limpia (GestBot vive abajo en su escritorio) */}
            <div className="px-5 py-3.5 border-b border-border flex items-center justify-between gap-3 bg-surface">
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

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={toggleFijado}
                  aria-pressed={fijado}
                  title={fijado ? 'Soltar barra lateral' : 'Mantener barra fija mientras navegas'}
                  className={`px-3 py-1.5 rounded-full text-[12.5px] font-semibold transition-colors ${
                    fijado
                      ? 'bg-[#FFDB65] text-[#141417]'
                      : 'bg-surface-2 hover:bg-surface-3 text-text-1'
                  }`}
                >
                  {fijado ? 'Fijada' : 'Fijar'}
                </button>
                {token && (
                  <Link
                    to="/gestbot"
                    onClick={cerrarConAnimacion}
                    title="Abrir vista completa y conexiones MCP"
                    className="px-3 py-1.5 rounded-full bg-surface-2 hover:bg-surface-3 text-[12.5px] font-semibold text-text-1 transition-colors"
                  >
                    Ampliar
                  </Link>
                )}
                <button
                  type="button"
                  onClick={cerrarConAnimacion}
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
              className="px-4 py-3 border-t border-border bg-surface/85 flex items-center gap-2"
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

            {/* Escritorio de GestBot con su computador escribiendo + lámpara interactiva en el mismo sitio de la esquina */}
            <div className={`border-t border-border bg-surface-2/75 px-4 pt-1 pb-2 overflow-hidden transition-opacity duration-300 ${
              faseDrawer === 'abierto' ? 'opacity-100' : 'opacity-0'
            }`}>
              <div className="gk-desk-settle flex items-end justify-between gap-2">
                <div className="min-w-0 pb-3 pl-1 hidden sm:block">
                  <span className="inline-flex items-center gap-1.5 text-[11.5px] font-bold uppercase tracking-wider text-primary">
                    <span className="w-2 h-2 rounded-full bg-[#FFDB65] gk-bot-typing" />
                    {enviando || leyendoArchivo ? 'Escribiendo en su equipo...' : 'Listo en su escritorio'}
                  </span>
                  <p className="text-[12.5px] text-text-2 leading-snug mt-1 max-w-[155px]">
                    GestBot escribe en su portátil desde aquí. Toca la lámpara para cambiar claro y oscuro.
                  </p>
                </div>
                <div className="shrink-0 origin-bottom-right scale-[0.82] -my-4">
                  <Acompanante embebido alAbrir={false} />
                </div>
              </div>
            </div>
          </aside>
        </div>,
        document.body,
      )}
    </>
  );
}

/* Cuerpo circular flotante de GestBot con ojos reactivos y brazo derecho en zigzag continuo (sale, jala y vuelve a él) */
function GestBotCabezaCircular({ fase, onAbrir }) {
  const btnRef = useRef(null);
  const [mirada, setMirada] = useState({ x: 0, y: 0 });
  const [hover, setHover] = useState(false);

  const brazoActivo = fase === 'agarrando' || fase === 'arrastrando' || fase === 'retrayendo';
  const pathCls = fase === 'agarrando'
    ? 'gk-luffy-path-extend'
    : fase === 'arrastrando'
      ? 'gk-luffy-path-hold'
      : 'gk-luffy-path-retract';
  const fistCls = fase === 'agarrando'
    ? 'gk-luffy-fist-shoot'
    : fase === 'arrastrando'
      ? 'gk-luffy-fist-hold'
      : 'gk-luffy-fist-back';

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;
    const onMove = (e) => {
      const el = btnRef.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const dx = e.clientX - (r.left + r.width / 2);
      const dy = e.clientY - (r.top + r.height / 2);
      const dist = Math.hypot(dx, dy) || 1;
      const max = 2.6;
      setMirada({ x: (dx / dist) * max, y: (dy / dist) * max * 0.75 });
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  return (
    <div
      className="fixed right-5 bottom-5 z-[10020] flex items-center gap-2.5 select-none"
      data-testid="gestbot-launcher-circular"
    >
      {hover && !brazoActivo && (
        <span className="hidden sm:inline-flex items-center gap-2 rounded-full gk-drop-panel px-3.5 py-1.5 text-[13px] font-semibold text-text-1 animate-[fadeUp_0.2s_ease_both]">
          <span className="w-2 h-2 rounded-full bg-[#FFDB65]" />
          Abrir GestBot IA
        </span>
      )}

      <div className="relative">
        <button
          ref={btnRef}
          type="button"
          onClick={onAbrir}
          onPointerEnter={() => setHover(true)}
          onPointerLeave={() => setHover(false)}
          aria-label="Abrir GestBot IA"
          title="Abrir GestBot IA"
          className={`relative w-[74px] h-[74px] rounded-full p-0 overflow-visible border-2 border-[#D6A526]/75 bg-gradient-to-br from-[#2B3140] via-[#1C202B] to-[#11131A] shadow-[0_12px_30px_rgba(0,0,0,0.38),0_0_0_4px_rgba(255,219,101,0.16)] hover:shadow-[0_14px_34px_rgba(255,219,101,0.32),0_0_0_5px_rgba(255,219,101,0.28)] transition-all duration-200 hover:scale-105 active:scale-95 flex items-center justify-center cursor-pointer ${
            brazoActivo ? 'gk-bot-head-lean' : 'gk-bot-head-pop'
          }`}
        >
          {/* Cuerpo completo de GestBot dentro del círculo */}
          <span className="w-full h-full rounded-full overflow-hidden flex items-end justify-center">
            <svg viewBox="0 0 96 96" width="70" height="70" aria-hidden="true">
              <defs>
                <linearGradient id="gbh-shell" x1="0" y1="0" x2="0.4" y2="1">
                  <stop offset="0%" stopColor="#41495A" />
                  <stop offset="55%" stopColor="#252B37" />
                  <stop offset="100%" stopColor="#13171F" />
                </linearGradient>
                <linearGradient id="gbh-brass" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FFF0B8" />
                  <stop offset="100%" stopColor="#B8891E" />
                </linearGradient>
                <radialGradient id="gbh-visor" cx="50%" cy="38%" r="76%">
                  <stop offset="0%" stopColor="#3B2F13" />
                  <stop offset="68%" stopColor="#161308" />
                  <stop offset="100%" stopColor="#080A0D" />
                </radialGradient>
              </defs>

              {/* Antena luminosa */}
              <path d="M48 16 Q49 10 47 7" stroke="#7A8396" strokeWidth="2.4" fill="none" strokeLinecap="round" />
              <circle cx="47" cy="6" r="3.6" fill="#FFDB65" />

              {/* Hombros y torso mecánico de GestBot con el logo en X de Gestek en el pecho */}
              <rect x="24" y="61" width="48" height="32" rx="16" fill="url(#gbh-shell)" stroke="#D6A526" strokeWidth="1.4" strokeOpacity="0.65" />
              <rect x="35" y="67" width="26" height="19" rx="6" fill="#0F131C" stroke="#D6A526" strokeWidth="1.1" strokeOpacity="0.55" />
              {/* Emblema en X de los dos eslabones Gestek en el pecho */}
              <g transform="translate(48 76.5)">
                <rect x="-8" y="-3.2" width="16" height="6.4" rx="3.2" transform="rotate(45)" fill="none" stroke="#FFDB65" strokeWidth="2.1" />
                <rect x="-8" y="-3.2" width="16" height="6.4" rx="3.2" transform="rotate(-45)" fill="none" stroke="#FFF0B8" strokeWidth="1.9" />
              </g>
              {/* Brazo derecho (lado opuesto al borde derecho): en reposo apoya; al hacer clic se estira en zigzag hacia el borde */}
              {!brazoActivo && (
                <path d="M26 70 Q17 77 20 88" stroke="#2D3443" strokeWidth="7.5" strokeLinecap="round" fill="none" />
              )}
              {/* Brazo izquierdo apoyado junto al borde */}
              <path d="M70 70 Q79 77 76 88" stroke="#2D3443" strokeWidth="7.5" strokeLinecap="round" fill="none" />

              {/* Cuello */}
              <rect x="42" y="55" width="12" height="8" rx="3" fill="#181C26" />

              {/* Orejas de latón */}
              <rect x="13" y="30" width="7.5" height="15" rx="3.7" fill="url(#gbh-brass)" />
              <rect x="75.5" y="30" width="7.5" height="15" rx="3.7" fill="url(#gbh-brass)" />

              {/* Cabeza */}
              <rect x="19" y="16" width="58" height="42" rx="18" fill="url(#gbh-shell)" stroke="#D6A526" strokeWidth="1.4" strokeOpacity="0.65" />

              {/* Visor */}
              <rect x="25.5" y="22.5" width="45" height="29" rx="13" fill="url(#gbh-visor)" stroke="#D6A526" strokeWidth="1.1" strokeOpacity="0.45" />

              {/* Ojos con mirada reactiva al cursor + sonrisa cálida */}
              <g transform={`translate(${mirada.x.toFixed(2)}, ${mirada.y.toFixed(2)})`}>
                <ellipse cx="39.5" cy="35" rx="3.9" ry={brazoActivo ? 4.8 : 4.4} fill="#FFE694" />
                <ellipse cx="56.5" cy="35" rx="3.9" ry={brazoActivo ? 4.8 : 4.4} fill="#FFE694" />
                <circle cx="38.3" cy="33.3" r="1.3" fill="#FFFFFF" opacity="0.85" />
                <circle cx="55.3" cy="33.3" r="1.3" fill="#FFFFFF" opacity="0.85" />
                <path
                  d={hover || brazoActivo ? 'M41 43.5 Q48 48.5 55 43.5' : 'M42.5 44 Q48 47 53.5 44'}
                  fill="none"
                  stroke="#FFE694"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
              </g>
            </svg>
          </span>

          {/* Brazo derecho conectado físicamente al hombro de GestBot: sale en zigzag, jala la barra y regresa en zigzag a su cuerpo */}
          {brazoActivo && (
            <svg
              width="116"
              height="48"
              viewBox="0 0 116 48"
              fill="none"
              aria-hidden="true"
              className="pointer-events-none absolute left-[18px] bottom-[4px] z-20 overflow-visible"
            >
              <path
                d="M4 26 Q15 8 26 24 T48 24 T70 24 T92 22"
                stroke="#2A303E"
                strokeWidth="8.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                className={pathCls}
              />
              <path
                d="M4 26 Q15 8 26 24 T48 24 T70 24 T92 22"
                stroke="#FFDB65"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeOpacity="0.85"
                className={pathCls}
              />
              <g className={fistCls}>
                <rect x="86" y="10" width="21" height="24" rx="8" fill="#1F2430" stroke="#FFDB65" strokeWidth="1.9" />
                <path d="M94 15 H104 M94 22 H105 M94 29 H104" stroke="#FFDB65" strokeWidth="2.2" strokeLinecap="round" />
                <circle cx="109" cy="22" r="4" fill="#FFDB65" fillOpacity="0.45" />
              </g>
            </svg>
          )}
        </button>
      </div>
    </div>
  );
}
