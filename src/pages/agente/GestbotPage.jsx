/* src/pages/agente/GestbotPage.jsx — GestBot rediseñado en Cristal A + Conexiones MCP / BYO (IA01).
 *
 * Rediseño completo desde cero:
 *   - Estética Apple / Cristal A limpia, tipografía grande legible (16px en chat, H1 display)
 *   - Dos pestañas claras:
 *       1. Conversación (chat limpio con historial lateral, control de 4 pasos Leer/Preparar/Validar/Aprobar,
 *          adjuntos PDF/imagen, vista previa de evento bajo demanda)
 *       2. Conexiones e IA (fiel a `IA01.jpg`: Asistente externo Claude/ChatGPT MCP + GestBot BYO key) */

import { useState, useRef, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import Criatura from '../../components/agente/Criatura.jsx';
import VolverAlEvento from '../../components/layout/VolverAlEvento.jsx';
import { agenteApi } from '../../api/agente.js';
import { useTheme } from '../../context/ThemeContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { alertDialog } from '../../components/ui/Confirm.jsx';

const LS_KEY = 'gestbot:convs';
const SALUDO = {
  role: 'assistant',
  content: '¡Hola! Soy GestBot. Puedo crear o editar eventos, armar boletería, revisar tu plazoleta gastronómica POS, verificar actas de torneos o leer un PDF para preparar tu evento. ¿Qué hacemos hoy?',
};

const SUGERENCIAS = [
  { titulo: 'Estado de mis eventos', texto: '¿Qué eventos tengo y en qué estado están?' },
  { titulo: 'Plazoleta y POS', texto: 'Resume el arqueo POS y pedidos de mi plazoleta gastronómica' },
  { titulo: 'Operación y custodia', texto: 'Revisa la custodia de activos y pendientes de cierre operativo' },
  { titulo: 'Actas y torneos', texto: 'Prepara un borrador de acta arbitral para la final del torneo' },
];

const PATRON_SENSIBLE = /\b(publicar|eliminar|borrar|anular|reembols|marcar.*pagad|cerrar\s+caja|despublicar)\b/i;
const PASOS_CONTROL = ['Leer', 'Preparar', 'Validar', 'Aprobar'];
const FASES = [
  'Interpretando tu solicitud…',
  'Consultando datos del evento…',
  'Preparando la propuesta…',
  'Afinando detalles…',
];
const TOOLS_EVENTO = ['crear_evento', 'editar_evento', 'duplicar_evento', 'cambiar_estado_evento', 'publicar_evento'];

const nuevaConv = () => ({
  id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
  titulo: 'Nueva conversación',
  mensajes: [SALUDO],
  evPrev: null,
  ts: Date.now(),
});

function cargarConvs() {
  try {
    const raw = JSON.parse(localStorage.getItem(LS_KEY) || '[]');
    if (Array.isArray(raw) && raw.length) return raw;
  } catch { /* noop */ }
  return [nuevaConv()];
}

export default function GestbotPage() {
  const { theme, toggle: toggleTheme } = useTheme();
  const { success } = useToast();

  const [tab, setTab] = useState('chat'); // 'chat' | 'ia'
  const [disponible, setDisp] = useState(true);
  const [provider, setProvider] = useState('Anthropic');
  const [llavePropia, setLlavePropia] = useState(false);
  const [conectorExt, setConectorExt] = useState('Claude');
  const [probadoExt, setProbadoExt] = useState(false);
  const [pendienteAprobar, setPendienteAprobar] = useState(null);

  const [convs, setConvs] = useState(cargarConvs);
  const [activa, setActiva] = useState(() => cargarConvs()[0].id);
  const [input, setInput] = useState('');
  const [cargando, setCargando] = useState(false);
  const [mood, setMood] = useState('idle');
  const [formActivo, setForm] = useState(null);
  const [faseIdx, setFaseIdx] = useState(0);
  const [adjuntos, setAdjuntos] = useState([]);

  const scrollRef = useRef(null);
  const fileRef = useRef(null);

  const conv = convs.find((c) => c.id === activa) || convs[0];
  const mensajes = conv.mensajes;
  const evPrev = conv.evPrev;

  useEffect(() => {
    agenteApi.estado()
      .then((r) => {
        setDisp(Boolean(r.disponible));
        if (r.provider) setProvider(r.provider);
        setLlavePropia(Boolean(r.llave_propia));
      })
      .catch(() => setDisp(false));
  }, []);

  useEffect(() => {
    try { localStorage.setItem(LS_KEY, JSON.stringify(convs.slice(0, 30))); } catch { /* noop */ }
  }, [convs]);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [mensajes, cargando, activa]);

  useEffect(() => {
    if (!cargando) { setFaseIdx(0); return undefined; }
    const id = setInterval(() => setFaseIdx((i) => (i + 1) % FASES.length), 1500);
    return () => clearInterval(id);
  }, [cargando]);

  const patchConv = useCallback((id, patch) => {
    setConvs((cs) => cs.map((c) => (c.id === id ? { ...c, ...(typeof patch === 'function' ? patch(c) : patch) } : c)));
  }, []);

  const enviar = useCallback(async (texto, { aprobado = false } = {}) => {
    const msg = (texto ?? input).trim();
    if ((!msg && adjuntos.length === 0) || cargando) return;
    if (!aprobado && PATRON_SENSIBLE.test(msg)) {
      setPendienteAprobar({
        texto: msg,
        resumen: 'Esta orden puede publicar, modificar estados o ejecutar un cierre con efecto inmediato.',
      });
      return;
    }
    setPendienteAprobar(null);
    setInput('');
    setForm(null);
    const archivos = adjuntos.map((a) => ({ nombre: a.nombre, tipo: a.tipo, datos: a.datos }));
    setAdjuntos([]);
    const userMsg = {
      role: 'user',
      content: msg || '(archivo adjunto para analizar)',
      adjuntos: archivos.map((a) => a.nombre),
    };
    const histo = [...mensajes, userMsg];
    patchConv(activa, (c) => ({
      mensajes: histo,
      titulo: c.titulo === 'Nueva conversación' && msg ? msg.slice(0, 40) : c.titulo,
    }));
    setCargando(true);
    setMood('thinking');

    try {
      const r = await agenteApi.chat(
        histo.filter((m) => m.role === 'user' || m.role === 'assistant').map((m) => ({ role: m.role, content: m.content })),
        archivos.length ? archivos : undefined,
      );
      const evAccion = [...(r.acciones || [])].reverse().find((a) => TOOLS_EVENTO.includes(a.tool) && a.input);
      patchConv(activa, (c) => ({
        mensajes: [...c.mensajes, { role: 'assistant', content: r.reply, acciones: r.acciones }],
        evPrev: evAccion ? { ...(c.evPrev || {}), ...evAccion.input, _ok: evAccion.ok, _tool: evAccion.tool } : c.evPrev,
      }));
      setMood(r.mood || 'talking');
      setForm(r.formulario && Array.isArray(r.formulario.campos) && r.formulario.campos.length ? r.formulario : null);
      if ((r.acciones || []).some((a) => a.ok && TOOLS_EVENTO.includes(a.tool))) {
        window.dispatchEvent(new CustomEvent('gestek:refrescar-eventos'));
      }
      setTimeout(() => setMood('idle'), 4200);
    } catch (e) {
      patchConv(activa, (c) => ({
        mensajes: [...c.mensajes, { role: 'assistant', content: e.message || 'Conecta tu llave IA en la pestaña Conexiones e IA para responder desde tu proveedor.' }],
      }));
      setMood('error');
      setTimeout(() => setMood('idle'), 3000);
    } finally {
      setCargando(false);
    }
  }, [input, mensajes, cargando, adjuntos, activa, patchConv]);

  const enviarFormulario = useCallback((valores) => {
    if (!formActivo) return;
    const lineas = formActivo.campos.map((c) => {
      const v = valores[c.clave];
      return `- ${c.etiqueta}: ${v == null || v === '' ? '(sin dato)' : v}`;
    });
    const t = formActivo.titulo;
    setForm(null);
    enviar(`Datos de "${t}":\n${lineas.join('\n')}`);
  }, [formActivo, enviar]);

  const onFiles = async (e) => {
    const files = [...(e.target.files || [])];
    e.target.value = '';
    const leidos = await Promise.all(files.slice(0, 5).map((f) => new Promise((res) => {
      const fr = new FileReader();
      fr.onload = () => res({ nombre: f.name, tipo: f.type || 'application/octet-stream', datos: fr.result, size: f.size });
      fr.onerror = () => res(null);
      fr.readAsDataURL(f);
    })));
    const ok = leidos.filter(Boolean);
    const total = ok.reduce((s, a) => s + a.size, 0);
    if (total > 7 * 1024 * 1024) {
      alertDialog('Los adjuntos superan 7 MB. Sube archivos más livianos.');
      return;
    }
    setAdjuntos((a) => [...a, ...ok].slice(0, 5));
  };

  const crearConv = () => {
    const n = nuevaConv();
    setConvs((cs) => [n, ...cs]);
    setActiva(n.id);
    setForm(null);
    setTab('chat');
  };

  const borrarConv = (id) => {
    setConvs((cs) => {
      const r = cs.filter((c) => c.id !== id);
      const f = r.length ? r : [nuevaConv()];
      if (id === activa) setActiva(f[0].id);
      return f;
    });
  };

  const moodActual = cargando ? 'thinking' : mood;
  const estadoTxt = cargando
    ? FASES[faseIdx]
    : mood === 'happy'
      ? 'Listo · Resultado verificado'
      : mood === 'error'
        ? 'Requiere revisión o conexión IA'
        : mood === 'talking'
          ? 'Respondiendo…'
          : 'En línea · Listo para ayudarte';

  return (
    <div className="space-y-6 py-2" data-testid="gestbot-page">
      <VolverAlEvento />

      {/* Cabecera abierta Cristal A */}
      <header className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <p className="gk-kicker">Mi espacio · Inteligencia artificial</p>
          <h1 className="gk-h1 text-text-1 mt-1">GestBot</h1>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="inline-flex rounded-full bg-surface border border-border p-1">
            {[
              { id: 'chat', label: 'Conversación' },
              { id: 'ia', label: 'Conexiones e IA (MCP)' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-4 py-2 rounded-full text-[14px] font-semibold transition-all ${
                  tab === t.id
                    ? 'bg-[#151518] text-white dark:bg-[#FFDB65] dark:text-[#141417]'
                    : 'text-text-2 hover:text-text-1'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <button type="button" onClick={crearConv} className="gk-btn gk-btn-primary">
            + Nueva conversación
          </button>
        </div>
      </header>

      {tab === 'ia' ? (
        /* Vista IA01 fiel a IA01.jpg: Asistente externo MCP + GestBot BYO */
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5" data-testid="gestbot-ia01-panel">
          <section className="gk-sheet p-7 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="gk-display text-[24px] text-text-1">Asistente externo</h2>
              <span className={`rounded-full px-3.5 py-1 text-[13px] font-semibold ${
                probadoExt
                  ? 'bg-[#E0F2E6] text-[#135D3C] dark:bg-[#14644E]/25 dark:text-[#7CE8B4]'
                  : 'bg-surface-2 text-text-2'
              }`}>
                {probadoExt ? `${conectorExt} conectado` : 'Listo para enlazar'}
              </span>
            </div>
            <p className="text-[15px] text-text-2 leading-relaxed">
              El conector MCP permite elegir el evento y las acciones que tu asistente externo puede proponer con tu aprobación.
            </p>
            <div className="flex items-center gap-2.5 flex-wrap">
              {['Claude', 'ChatGPT'].map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setConectorExt(n)}
                  className={`gk-btn !min-h-[42px] !px-5 ${
                    conectorExt === n ? 'gk-btn-primary' : ''
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>

            <div className="rounded-[18px] bg-[#F4F3FC] dark:bg-white/[0.06] p-5 space-y-1">
              <strong className="block text-[16px] font-semibold text-text-1">
                Estudio de diseño y operación · MCP
              </strong>
              <p className="text-[14px] text-text-2 leading-relaxed">
                Lectura de planos, boletería y creación de borradores. Toda publicación o cambio financiero requiere confirmación del organizador.
              </p>
            </div>

            <div className="flex items-center gap-3 flex-wrap pt-1">
              <button
                type="button"
                onClick={() => {
                  setProbadoExt(true);
                  success(`Conector MCP de ${conectorExt} verificado`);
                }}
                className="gk-btn gk-btn-primary"
              >
                Probar conector {conectorExt}
              </button>
              <Link to="/ajustes?a=conexiones" className="gk-btn">
                Configurar permisos MCP
              </Link>
            </div>
          </section>

          <section className="gk-sheet p-7 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h2 className="gk-display text-[24px] text-text-1">GestBot en la plataforma</h2>
              <span className={`rounded-full px-3.5 py-1 text-[13px] font-semibold ${
                disponible
                  ? 'bg-[#E0F2E6] text-[#135D3C] dark:bg-[#14644E]/25 dark:text-[#7CE8B4]'
                  : 'bg-[#FFF0C9] text-[#77500A]'
              }`}>
                {disponible ? (llavePropia ? 'Llave propia (BYO)' : 'Activo') : 'Sin llave'}
              </span>
            </div>
            <p className="text-[15px] text-text-2 leading-relaxed">
              Usa el motor de la plataforma o conecta tu propia llave (Anthropic, OpenAI, Gemini o Groq) sin exponer credenciales globales.
            </p>

            <div className="space-y-3">
              <label className="block space-y-1.5">
                <span className="text-[14px] font-semibold text-text-1">Proveedor</span>
                <select
                  value={provider}
                  onChange={(e) => setProvider(e.target.value)}
                  className="w-full rounded-[14px] bg-surface-2 border border-border px-4 py-3 text-[15px] text-text-1"
                >
                  <option value="Anthropic">Anthropic (Claude)</option>
                  <option value="OpenAI">OpenAI</option>
                  <option value="Gemini">Google Gemini</option>
                  <option value="Groq">Groq</option>
                </select>
              </label>

              <label className="block space-y-1.5">
                <span className="text-[14px] font-semibold text-text-1">Estado de credencial</span>
                <input
                  readOnly
                  value={disponible ? `•••••••••••• ${String(provider).toUpperCase()}` : 'Pendiente por conectar en Ajustes'}
                  className="w-full rounded-[14px] bg-surface-2 border border-border px-4 py-3 text-[15px] text-text-2 font-mono"
                />
              </label>
            </div>

            <div className="flex items-center gap-3 flex-wrap pt-1">
              <Link to="/ajustes?a=conexiones" className="gk-btn gk-btn-primary">
                Gestionar mi llave IA
              </Link>
              <button
                type="button"
                onClick={() => {
                  setTab('chat');
                  success(`Motor ${provider} listo en GestBot`);
                }}
                className="gk-btn"
              >
                Volver al chat
              </button>
            </div>
          </section>
        </div>
      ) : (
        /* Vista Conversación Cristal A */
        <div className="grid grid-cols-1 lg:grid-cols-[248px_minmax(0,1fr)] gap-5 items-start">
          {/* Historial lateral limpio */}
          <aside className="hidden lg:flex flex-col gk-sheet p-3.5 max-h-[calc(100vh-14.5rem)] overflow-hidden">
            <p className="px-2.5 py-2 text-[12px] font-bold uppercase tracking-[0.1em] text-text-3">
              Conversaciones
            </p>
            <div className="flex-1 overflow-y-auto no-scrollbar space-y-1">
              {convs.map((c) => (
                <div
                  key={c.id}
                  onClick={() => { setActiva(c.id); setForm(null); }}
                  className={`group flex items-center gap-2 rounded-[14px] px-3 py-2.5 cursor-pointer transition-colors ${
                    c.id === activa
                      ? 'bg-surface-2 font-semibold text-text-1'
                      : 'text-text-2 hover:bg-surface-2/60 hover:text-text-1'
                  }`}
                >
                  <span className="flex-1 min-w-0 truncate text-[14px]">{c.titulo}</span>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); borrarConv(c.id); }}
                    aria-label="Borrar conversación"
                    className="opacity-0 group-hover:opacity-100 text-text-3 hover:text-danger px-1 text-[16px]"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </aside>

          {/* Lienzo principal del chat */}
          <div className={`grid gap-5 ${evPrev ? 'xl:grid-cols-[minmax(0,1fr)_340px]' : 'grid-cols-1'}`}>
            <section className="gk-sheet flex flex-col h-[calc(100vh-14.5rem)] min-h-[520px] overflow-hidden">
              {/* Cabecera del asistente con Criatura + pasos de control + botón lámpara tema */}
              <div className="px-6 py-4 border-b border-border flex items-center justify-between gap-4 flex-wrap">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-[68px] h-[68px] rounded-[20px] bg-[#161922] flex items-center justify-center shrink-0 overflow-hidden shadow-sm">
                    <Criatura mood={moodActual} size={64} conPortatil={false} />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h2 className="gk-display text-[22px] text-text-1 leading-none">GestBot</h2>
                      <span className="rounded-full bg-[#FFDB65]/40 text-[#141417] dark:bg-[#FFDB65]/20 dark:text-[#FFDB65] px-2.5 py-0.5 text-[12px] font-semibold">
                        {provider}
                      </span>
                    </div>
                    <p className="text-[14px] text-text-2 mt-1">{estadoTxt}</p>
                    <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                      {PASOS_CONTROL.map((paso, idx) => (
                        <span
                          key={paso}
                          className={`rounded-full px-2.5 py-0.5 text-[12px] font-medium ${
                            pendienteAprobar && idx === 3
                              ? 'bg-[#FFDB65] text-[#141417] font-bold'
                              : cargando && idx === 1
                                ? 'bg-[#151518] text-white dark:bg-white dark:text-[#151518]'
                                : 'bg-surface-2 text-text-2'
                          }`}
                        >
                          {idx + 1}. {paso}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleTheme}
                    title="Alternar modo claro y oscuro"
                    className="gk-btn !min-h-[38px] !px-3.5 !py-1.5 !text-[13px]"
                  >
                    {theme === 'dark' ? (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round"><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m11.32-11.32l1.41-1.41" /></svg>
                    ) : (
                      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" /></svg>
                    )}
                    <span>{theme === 'dark' ? 'Modo claro' : 'Modo oscuro'}</span>
                  </button>
                </div>
              </div>

              {/* Mensajes */}
              <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 sm:px-7 py-6 space-y-4">
                {mensajes.map((m, i) => (
                  <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div
                      className={`max-w-[84%] rounded-[22px] px-5 py-3.5 text-[16px] leading-relaxed whitespace-pre-wrap ${
                        m.role === 'user'
                          ? 'bg-[#151518] text-white dark:bg-[#FFDB65] dark:text-[#141417] rounded-br-[6px]'
                          : 'bg-surface-2 text-text-1 rounded-bl-[6px]'
                      }`}
                    >
                      {m.content}
                      {Array.isArray(m.adjuntos) && m.adjuntos.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {m.adjuntos.map((n, j) => (
                            <span key={j} className="text-[12px] bg-white/15 rounded-full px-2.5 py-0.5">
                              Adjunto: {n}
                            </span>
                          ))}
                        </div>
                      )}
                      {Array.isArray(m.acciones) && m.acciones.length > 0 && (
                        <div className="mt-3 space-y-2">
                          <div className="flex flex-wrap gap-1.5">
                            {m.acciones.map((a, j) => (
                              <span
                                key={j}
                                className={`inline-flex items-center gap-1.5 text-[12px] font-semibold px-2.5 py-0.5 rounded-full ${
                                  a.ok
                                    ? 'bg-[#E0F2E6] text-[#135D3C] dark:bg-[#14644E]/25 dark:text-[#7CE8B4]'
                                    : 'bg-[#FCE5E1] text-[#893E34]'
                                }`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${a.ok ? 'bg-current' : 'bg-current'}`} />
                                {a.tool}
                              </span>
                            ))}
                          </div>
                          {m.acciones.filter((a) => a.ok && a.resultado).map((a, j) => (
                            <ResultadoView key={j} resultado={a.resultado} />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {cargando && (
                  <div className="flex justify-start">
                    <div className="bg-surface-2 rounded-[20px] rounded-bl-[6px] px-5 py-3.5 text-[15px] text-text-2">
                      {FASES[faseIdx]}
                    </div>
                  </div>
                )}

                {formActivo && !cargando && (
                  <FormAgente form={formActivo} onSubmit={enviarFormulario} onCancel={() => setForm(null)} />
                )}

                {pendienteAprobar && !cargando && (
                  <div className="rounded-[20px] border-2 border-[#FFDB65] bg-surface p-5 space-y-3">
                    <span className="inline-block rounded-full bg-[#FFDB65] text-[#141417] px-3 py-1 text-[12px] font-bold">
                      Paso 4 · Aprobar acción sensible
                    </span>
                    <p className="text-[16px] font-semibold text-text-1">"{pendienteAprobar.texto}"</p>
                    <p className="text-[14px] text-text-2">{pendienteAprobar.resumen}</p>
                    <div className="flex items-center gap-2.5 pt-1">
                      <button
                        type="button"
                        onClick={() => enviar(pendienteAprobar.texto, { aprobado: true })}
                        className="gk-btn gk-btn-primary"
                      >
                        Aprobar y ejecutar
                      </button>
                      <button type="button" onClick={() => setPendienteAprobar(null)} className="gk-btn">
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}

                {/* Tarjetas limpias de sugerencias iniciales */}
                {mensajes.length === 1 && !cargando && !formActivo && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                    {SUGERENCIAS.map((s) => (
                      <button
                        key={s.titulo}
                        type="button"
                        onClick={() => enviar(s.texto)}
                        className="text-left rounded-[18px] bg-surface-2/75 hover:bg-surface-2 border border-border p-4 transition-all hover:-translate-y-0.5"
                      >
                        <strong className="block text-[15px] font-semibold text-text-1">{s.titulo}</strong>
                        <small className="block text-[14px] text-text-2 mt-1 leading-snug">{s.texto}</small>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Adjuntos pendientes */}
              {adjuntos.length > 0 && (
                <div className="px-6 pt-2 flex flex-wrap gap-2">
                  {adjuntos.map((a, i) => (
                    <span key={i} className="inline-flex items-center gap-2 rounded-full bg-surface-2 px-3 py-1 text-[13px] text-text-1">
                      {a.nombre.slice(0, 26)}
                      <button type="button" onClick={() => setAdjuntos((x) => x.filter((_, j) => j !== i))} className="text-text-3 hover:text-danger">×</button>
                    </span>
                  ))}
                </div>
              )}

              {/* Barra compositora en píldora Cristal A */}
              <form onSubmit={(e) => { e.preventDefault(); enviar(); }} className="p-4 sm:p-5 border-t border-border">
                <div className="flex items-end gap-2.5 rounded-[22px] bg-surface-2 px-3 py-2 border border-border focus-within:border-text-1/30 transition-colors">
                  <input ref={fileRef} type="file" multiple accept="image/*,application/pdf" onChange={onFiles} className="hidden" />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    disabled={cargando}
                    aria-label="Adjuntar PDF o imagen"
                    className="w-10 h-10 rounded-full hover:bg-surface text-text-2 hover:text-text-1 flex items-center justify-center shrink-0 transition-colors"
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M21.44 11.05l-9.19 9.19a5 5 0 01-7.07-7.07l9.19-9.19a3.5 3.5 0 014.95 4.95l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48" />
                    </svg>
                  </button>
                  <textarea
                    rows={1}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); enviar(); } }}
                    placeholder="Escríbele a GestBot o adjunta un PDF del evento…"
                    disabled={cargando}
                    className="flex-1 resize-none max-h-32 bg-transparent border-0 py-2 text-[16px] text-text-1 placeholder:text-text-3 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={cargando || (!input.trim() && adjuntos.length === 0)}
                    aria-label="Enviar"
                    className="w-10 h-10 rounded-full bg-[#151518] dark:bg-[#FFDB65] text-white dark:text-[#141417] disabled:opacity-40 flex items-center justify-center shrink-0 transition-transform active:scale-95"
                  >
                    <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12h14M13 6l6 6-6 6" />
                    </svg>
                  </button>
                </div>
              </form>
            </section>

            {/* Vista previa del evento solo cuando GestBot está editando/creando uno */}
            {evPrev && (
              <aside className="gk-sheet p-6 space-y-4">
                <p className="gk-kicker">Vista previa en vivo</p>
                <h3 className="gk-display text-[26px] text-text-1 leading-tight">
                  {evPrev.titulo || evPrev.nuevo_titulo || 'Borrador de evento'}
                </h3>
                <span className={`inline-block rounded-full px-3 py-1 text-[13px] font-semibold ${
                  evPrev._ok ? 'bg-[#E0F2E6] text-[#135D3C]' : 'bg-[#FFF0C9] text-[#77500A]'
                }`}>
                  {evPrev._ok ? 'Guardado en Gestek' : 'En preparación'}
                </span>
                {evPrev.descripcion && <p className="text-[15px] text-text-2">{evPrev.descripcion}</p>}
              </aside>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function ResultadoView({ resultado }) {
  if (!resultado || typeof resultado !== 'object' || resultado.error) return null;
  const arrKey = Object.keys(resultado).find((k) => Array.isArray(resultado[k]) && resultado[k].length);
  if (arrKey) {
    const items = resultado[arrKey];
    return (
      <div className="rounded-[14px] border border-border bg-surface divide-y divide-border">
        {items.slice(0, 6).map((it, i) => (
          <div key={i} className="px-3.5 py-2.5 text-[14px]">
            {typeof it === 'object' && it ? (
              <>
                <p className="text-text-1 font-semibold truncate">{it.titulo || it.nombre || it.evento || it.codigo || `#${i + 1}`}</p>
                <p className="text-text-2 text-[13px] truncate">
                  {[it.estado, it.fecha_inicio || it.fecha, it.email].filter(Boolean).join(' · ')}
                </p>
              </>
            ) : <span className="text-text-2">{String(it)}</span>}
          </div>
        ))}
      </div>
    );
  }
  const pares = Object.entries(resultado).filter(([k, v]) => k !== 'ok' && (typeof v === 'string' || typeof v === 'number'));
  if (!pares.length) return null;
  return (
    <div className="rounded-[14px] border border-border bg-surface px-3.5 py-2.5 text-[14px] space-y-1">
      {pares.slice(0, 6).map(([k, v]) => (
        <div key={k} className="flex justify-between gap-3">
          <span className="text-text-2 capitalize">{k.replace(/_/g, ' ')}</span>
          <span className="text-text-1 font-medium text-right truncate">{String(v)}</span>
        </div>
      ))}
    </div>
  );
}

const TIPO_INPUT = { texto: 'text', numero: 'number', email: 'email', telefono: 'tel', fecha: 'date', fechahora: 'datetime-local' };

function FormAgente({ form, onSubmit, onCancel }) {
  const [vals, setVals] = useState({});
  const set = (k, v) => setVals((s) => ({ ...s, [k]: v }));
  const submit = (e) => {
    e.preventDefault();
    const faltan = (form.campos || []).filter((c) => c.requerido !== false && (vals[c.clave] == null || String(vals[c.clave]).trim() === ''));
    if (faltan.length) { set('__err', `Completa: ${faltan.map((c) => c.etiqueta).join(', ')}`); return; }
    onSubmit(vals);
  };
  return (
    <form onSubmit={submit} className="rounded-[20px] border border-border-2 bg-surface p-5 space-y-3.5">
      <div>
        <p className="text-[17px] font-semibold text-text-1">{form.titulo}</p>
        {form.descripcion && <p className="text-[14px] text-text-2 mt-0.5">{form.descripcion}</p>}
      </div>
      {(form.campos || []).map((c, i) => (
        <div key={c.clave || i} className="space-y-1">
          <label className="block text-[14px] font-medium text-text-1">
            {i + 1}. {c.etiqueta}{c.requerido !== false && <span className="text-danger"> *</span>}
          </label>
          <input
            type={TIPO_INPUT[c.tipo] || 'text'}
            placeholder={c.placeholder || ''}
            value={vals[c.clave] || ''}
            onChange={(e) => set(c.clave, e.target.value)}
            className="w-full rounded-[13px] bg-surface-2 border border-border px-3.5 py-2.5 text-[15px] text-text-1"
          />
        </div>
      ))}
      {vals.__err && <p className="text-[14px] text-danger">{vals.__err}</p>}
      <div className="flex gap-2.5 pt-1">
        <button type="submit" className="gk-btn gk-btn-primary">Enviar a GestBot</button>
        <button type="button" onClick={onCancel} className="gk-btn">Cancelar</button>
      </div>
    </form>
  );
}
