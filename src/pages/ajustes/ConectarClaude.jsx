import { useEffect, useState } from 'react';
import { conexionesApi } from '../../api/conexiones.js';
import { integracionesApi } from '../../api/integraciones.js';
import { useToast } from '../../context/ToastContext.jsx';
import Spinner from '../../components/ui/Spinner.jsx';
import { URL_MCP } from '../../lib/apiUrl.js';
import GuiaConexionMcp from '../../components/ajustes/GuiaConexionMcp.jsx';

/* Conectar Claude — dos cosas distintas, y conviene no confundirlas.

   1. TU LLAVE. El asistente del panel corría con la cuenta de la plataforma:
      cada organizador que lo usara costaba dinero a GESTEK, que no escala.
      Aquí cada quien pega la suya y paga su consumo, igual que conecta su
      cuenta de Mercado Pago.

   2. GESTEK DENTRO DE CLAUDE. Un conector, y Claude puede operar la cuenta
      desde fuera del panel: «móntame el evento de septiembre».

   El camino normal del segundo es pegar UNA URL: el OAuth se encarga del
   resto y no hay token que copiar ni que se pueda filtrar. El token queda como
   plan B para Claude Code y Claude Desktop, que sí dejan poner una cabecera a
   mano y donde el conector de la web no aplica. Va replegado a propósito: si se
   ofrecen los dos caminos al mismo nivel, la mitad de la gente elige el que
   deja una credencial pegada en un archivo. */

/* El plan B era `''`, asi que sin la variable esta pantalla enseñaba «/mcp»
   a secas: una URL sin host, que se copia al conector y no conecta con nada. */

export default function ConectarClaude() {
  const { success, error: toastErr } = useToast();

  const [estado, setEstado] = useState(null);
  const [llave, setLlave] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [probando, setProbando] = useState(false);

  const [conexiones, setConexiones] = useState([]);
  const [verAvanzado, setVerAvanzado] = useState(false);
  const [tokenNuevo, setTokenNuevo] = useState(null);
  /* Qué podrá hacer ese token. El catálogo lo manda el servidor con la lista de
     tokens: mantener aquí una copia de los grupos sería la forma habitual de
     que se separen —el servidor añadiría uno y esta pantalla seguiría
     enseñando cuatro. */
  const [alcances, setAlcances] = useState([]);
  const [marcados, setMarcados] = useState(['leer']);
  const [creando, setCreando] = useState(false);
  const [copiado, setCopiado] = useState('');
  /* Los tokens `gtk_live_` que ya existen. Antes se creaban y no había dónde
     verlos ni revocarlos: «trátalo como una contraseña» sin botón de cambiarla. */
  const [tokens, setTokens] = useState([]);

  const cargar = () => {
    conexionesApi.verIA().then(setEstado)
      .catch(e => { toastErr(e.message); setEstado({ disponible: false }); });
    conexionesApi.verMCP().then(d => setConexiones(d.conexiones || [])).catch(() => setConexiones([]));
  };
  useEffect(cargar, []); // eslint-disable-line

  const copiar = async (texto, cual) => {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(cual);
      setTimeout(() => setCopiado(''), 1800);
    } catch { toastErr('No se pudo copiar. Selecciónalo a mano.'); }
  };

  const guardar = async () => {
    if (!llave.trim()) { toastErr('Pega tu llave de Anthropic.'); return; }
    setGuardando(true);
    try {
      const r = await conexionesApi.guardarIA({ llave: llave.trim() });
      setLlave('');
      if (r.conexion?.ok) success(r.aviso || 'Conectada.');
      else toastErr(r.conexion?.error || 'Se guardó, pero la comprobación falló.');
      cargar();
    } catch (e) { toastErr(e.response?.data?.error || e.message); }
    finally { setGuardando(false); }
  };

  const probar = async () => {
    setProbando(true);
    try {
      const r = await conexionesApi.probarIA();
      r.ok ? success(r.mensaje || 'La llave funciona.') : toastErr(r.error);
      cargar();
    } catch (e) { toastErr(e.response?.data?.error || e.message); }
    finally { setProbando(false); }
  };

  const desconectarIA = async () => {
    try { const r = await conexionesApi.borrarIA(); success(r.aviso || 'Desconectada.'); cargar(); }
    catch (e) { toastErr(e.response?.data?.error || e.message); }
  };

  const cortar = async (id) => {
    try { const r = await conexionesApi.cortarMCP(id); success(r.aviso || 'Conexión cortada.'); cargar(); }
    catch (e) { toastErr(e.response?.data?.error || e.message); }
  };

  /* El catálogo de permisos, junto al resto del estado de la pantalla. Si no
     llega, el token se crea con todo: es lo que hacía antes, y no poder elegir
     no puede impedir conectar. */
  const cargarTokens = () => integracionesApi.listTokens()
    .then(d => { setAlcances(d.alcances || []); setTokens((d.tokens || []).filter(t => !t.revoked)); })
    .catch(() => {});
  useEffect(() => { cargarTokens(); }, []); // eslint-disable-line

  const crearToken = async () => {
    setCreando(true);
    try {
      const r = await integracionesApi.crearToken('Claude (MCP)', marcados);
      /* El servidor devuelve `{ token: { id, nombre, …, valor } }`: el valor
         va dentro. Se guardaba el objeto entero y React no puede pintar un
         objeto — la pantalla se caía justo al crear el token. */
      const valor = typeof r.token === 'string' ? r.token : (r.token?.valor || r.raw || null);
      setTokenNuevo(valor);
      cargarTokens();
    } catch (e) { toastErr(e.response?.data?.error || e.message); }
    finally { setCreando(false); }
  };

  const revocarToken = async (id) => {
    try { await integracionesApi.revocarToken(id); success('Token revocado.'); cargarTokens(); }
    catch (e) { toastErr(e.response?.data?.error || e.message); }
  };

  const nombreAlcance = (id) => alcances.find(a => a.id === id)?.label || id;
  /* Qué puede una conexión OAuth. Las de antes del 2 de diciembre de 2026 sólo
     traen `mcp`: ésas lo pueden todo y conviene reconectarlas para acotarlas. */
  const textoScope = (scope) => {
    const partes = String(scope || '').split(/\s+/).filter(x => x && x !== 'mcp');
    if (!partes.length) return 'Todo (conexión antigua): reconéctala para acotarla';
    return partes.map(nombreAlcance).join(' · ');
  };

  if (!estado) return <div className="card p-5"><Spinner size="sm" /></div>;

  const c = estado.conexion;
  const conectada = Boolean(c && c.activo);

  return (
    <div className="space-y-4">

      {/* ── 1 · Tu llave ── */}
      <div className="card p-5 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-text-1">Tu cuenta de Claude</h3>
          <p className="text-xs text-text-3 mt-1 leading-relaxed">
            El asistente del panel usa <strong>tu</strong> llave de Anthropic, así que el consumo se
            factura a tu cuenta y no a la plataforma. Se genera en{' '}
            <a href="https://console.anthropic.com/settings/keys" target="_blank" rel="noreferrer noopener"
               className="text-primary-light hover:underline">console.anthropic.com → API Keys</a>.
          </p>
        </div>

        {/* El servidor dice POR QUÉ no está lista, no sólo que no lo está.
            Decir «falta SMTP_CRYPTO_KEY» cuando la variable sí está puesta pero
            mal —pegada dos veces, con un espacio— manda a buscar al sitio
            equivocado. */}
        {estado.cifrado_listo === false && (
          <Aviso tono="danger">
            No se puede guardar una llave de forma segura: el servidor no tiene el cifrado de
            secretos en condiciones.
            {estado.cifrado?.mensaje && (
              <span className="block mt-1.5 text-text-2">{estado.cifrado.mensaje}</span>
            )}
            {estado.cifrado?.arreglo && (
              <span className="block mt-1 text-[11px] text-text-3">{estado.cifrado.arreglo}</span>
            )}
            {!estado.cifrado && <> Falta <code>SMTP_CRYPTO_KEY</code>.</>}
          </Aviso>
        )}
        {estado.disponible === false && (
          <Aviso tono="warning">Falta aplicar la migración 0072 en la base de datos.</Aviso>
        )}

        {conectada ? (
          <div className="rounded-2xl border border-border bg-surface-2/40 px-4 py-3 space-y-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-mono text-sm text-text-1">{c.pista}</span>
              {c.verificado_ok === true && <Pastilla tono="success">comprobada</Pastilla>}
              {c.verificado_ok === false && <Pastilla tono="danger">falla</Pastilla>}
            </div>
            {c.verificado_at && (
              <p className="text-[11px] text-text-3">
                Última comprobación: {new Date(c.verificado_at).toLocaleString('es-CO')}
              </p>
            )}
            {c.verificado_error && <p className="text-xs text-danger-light">{c.verificado_error}</p>}
            <div className="flex gap-2 pt-1">
              <button onClick={probar} disabled={probando} className="btn-secondary btn-sm">
                {probando ? <Spinner size="sm" /> : 'Probar de nuevo'}
              </button>
              <button onClick={desconectarIA} className="btn-secondary btn-sm text-danger-light">Desconectar</button>
            </div>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="field">
              <label className="label text-xs">Llave de API</label>
              <input type="password" value={llave} onChange={e => setLlave(e.target.value)}
                placeholder="sk-ant-..." autoComplete="off"
                className="input rounded-xl py-2.5 text-sm font-mono" />
            </div>
            <button onClick={guardar} disabled={guardando || !llave.trim()} className="btn-primary btn-sm">
              {guardando ? <><Spinner size="sm" /> Comprobando…</> : 'Conectar'}
            </button>
            <p className="text-[11px] text-text-3">
              Se comprueba contra Anthropic antes de guardarla, y se guarda cifrada. No se vuelve a
              mostrar: si la pierdes, genera otra allá.
            </p>
          </div>
        )}
      </div>

      {/* ── 2 · GESTEK dentro de Claude ── */}
      <div className="card p-5 space-y-4">
        <div>
          <h3 className="text-sm font-semibold text-text-1">GESTEK dentro de Claude</h3>
          <p className="text-xs text-text-3 mt-1 leading-relaxed">
            Añádelo como conector en Claude y podrás pedirle las cosas desde ahí, sin entrar al
            panel: <em>«móntame el evento de septiembre, con una boleta general a 50 mil y una VIP
            a 120»</em>. Son las mismas herramientas del asistente.
          </p>
        </div>

        {/* El camino normal: una URL y aprobar. La guía es la misma que la
            del modo desarrollador de la página del evento. */}
        <div className="rounded-2xl border border-primary/30 bg-primary/5 px-4 py-4">
          <GuiaConexionMcp />
          <p className="text-[11px] text-text-3 leading-relaxed mt-3">
            Con claude.ai no hay token que copiar ni contraseña que compartir: Claude recibe un permiso que
            puedes cortar desde aquí cuando quieras.
          </p>
        </div>

        {/* Conexiones vivas, con su botón de cortar. */}
        {conexiones.length > 0 && (
          <div className="space-y-2">
            <p className="text-[11px] uppercase tracking-widest text-text-3 font-semibold">
              Conectado ahora
            </p>
            <div className="rounded-2xl border border-border divide-y divide-border overflow-hidden">
              {conexiones.map(cx => (
                <div key={cx.id} className="px-3 py-2.5 flex items-center gap-3 flex-wrap">
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm text-text-1 truncate">{cx.oauth_clients?.nombre || cx.client_id}</span>
                    <span className="block text-[11px] text-text-3">{textoScope(cx.scope)}</span>
                  </span>
                  <span className="text-[11px] text-text-3">
                    {cx.ultimo_uso_at
                      ? `usado ${new Date(cx.ultimo_uso_at).toLocaleDateString('es-CO')}`
                      : 'sin usar todavía'}
                  </span>
                  <button onClick={() => cortar(cx.id)}
                    className="text-[11px] text-danger-light hover:underline shrink-0">Cortar</button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Plan B, replegado. */}
        <div>
          <button onClick={() => setVerAvanzado(v => !v)}
            className="text-[11px] text-text-3 hover:text-text-2 underline">
            {verAvanzado ? 'Ocultar' : 'Conectar desde Claude Code o Claude Desktop'}
          </button>

          {verAvanzado && (
            <div className="mt-3 rounded-2xl border border-border bg-surface-2/40 px-4 py-3 space-y-3">
              <p className="text-xs text-text-2 leading-relaxed">
                Esos dos no usan el conector de la web: se les pone la cabecera a mano, y para eso
                hace falta un token.
              </p>

              {tokenNuevo ? (
                <div className="space-y-1.5">
                  <div className="flex gap-2 items-center flex-wrap">
                    <code className="flex-1 min-w-0 text-xs text-text-1 break-all bg-bg/60 rounded-lg px-3 py-2">
                      {tokenNuevo}
                    </code>
                    <button onClick={() => copiar(tokenNuevo, 'tok')} className="btn-secondary btn-sm shrink-0">
                      {copiado === 'tok' ? '✓' : 'Copiar'}
                    </button>
                  </div>
                  <p className="text-[11px] text-warning-light">
                    Cópialo ahora: no se vuelve a mostrar. Sólo guardamos su huella.
                  </p>
                  <p className="text-[11px] text-text-3">Después, en tu terminal:</p>
                  <code className="block text-[11px] text-text-2 break-all bg-bg/60 rounded-lg px-3 py-2">
                    claude mcp add --transport http gestek {URL_MCP} --header &quot;Authorization: Bearer TU_TOKEN&quot;
                  </code>
                </div>
              ) : (
                <div className="space-y-2">
                  {/* Qué podrá hacer. Antes un token valía para las 73
                      herramientas —incluidas emitir cortesías, marcar boletas
                      como pagadas y sacar gente del equipo— y no había forma
                      de acotarlo. */}
                  {alcances.length > 0 && (
                    <div className="space-y-1">
                      <p className="text-[11px] text-text-2">Qué podrá hacer con tu cuenta</p>
                      {alcances.map(a => {
                        const puesto = a.fijo || marcados.includes(a.id);
                        return (
                          <label key={a.id}
                            className={`flex items-start gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] leading-relaxed
                              ${puesto ? 'border-accent/50 bg-accent/5' : 'border-border'}
                              ${a.fijo ? 'cursor-default opacity-80' : 'cursor-pointer hover:bg-surface-2'}`}>
                            <input type="checkbox" checked={puesto} disabled={a.fijo}
                              onChange={() => !a.fijo && setMarcados(m =>
                                m.includes(a.id) ? m.filter(x => x !== a.id) : [...m, a.id])}
                              className="mt-0.5 accent-[#8B5CF6]" />
                            <span>
                              <span className="text-text-1">{a.label}</span>
                              <span className="text-text-3"> · {a.herramientas} herramientas{a.fijo ? ' · siempre' : ''}</span>
                              <span className="block text-text-3">{a.detalle}</span>
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                  <button onClick={crearToken} disabled={creando} className="btn-secondary btn-sm">
                    {creando ? <Spinner size="sm" /> : 'Generar el token'}
                  </button>
                </div>
              )}

              <p className="text-[11px] text-text-3 leading-relaxed">
                Un token no caduca: quien lo tenga entra a tu cuenta hasta que lo revoques. Trátalo
                como una contraseña. Ver información va siempre. Si no marcas nada más, el token sólo
                podrá leer.
              </p>

              {tokens.length > 0 && (
                <div className="space-y-1.5" data-tokens>
                  <p className="text-[11px] uppercase tracking-widest text-text-3 font-semibold">Tus tokens</p>
                  <div className="rounded-xl border border-border divide-y divide-border overflow-hidden">
                    {tokens.map(t => (
                      <div key={t.id} className="px-3 py-2 flex items-center gap-3 flex-wrap">
                        <span className="flex-1 min-w-0">
                          <span className="block text-xs text-text-1 truncate">
                            {t.nombre} <span className="font-mono text-text-3">{t.prefix ? `${t.prefix}…` : ''}</span>
                          </span>
                          <span className="block text-[11px] text-text-3">
                            {t.scopes?.length ? t.scopes.map(nombreAlcance).join(' · ') : 'Todo (token antiguo)'}
                            {' · '}
                            {t.last_used_at ? `usado ${new Date(t.last_used_at).toLocaleDateString('es-CO')}` : 'sin usar todavía'}
                          </span>
                        </span>
                        <button type="button" onClick={() => revocarToken(t.id)}
                          className="text-[11px] text-danger-light hover:underline shrink-0">Revocar</button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Aviso({ tono, children }) {
  const cls = tono === 'danger'
    ? 'text-danger-light bg-danger/10'
    : 'text-warning-light bg-warning/10';
  return <p className={`text-xs rounded-xl px-3 py-2 ${cls}`}>{children}</p>;
}

function Pastilla({ tono, children }) {
  const cls = tono === 'success' ? 'text-success' : 'text-danger-light';
  return <span className={`text-xs ${cls}`}>{tono === 'success' ? '✓' : '✗'} {children}</span>;
}
