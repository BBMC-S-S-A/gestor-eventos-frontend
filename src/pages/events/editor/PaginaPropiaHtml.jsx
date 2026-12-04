import { useCallback, useEffect, useRef, useState } from 'react';
import { eventosApi } from '../../../api/eventos.js';
import { useToast } from '../../../context/ToastContext.jsx';
import { confirmDialog } from '../../../components/ui/Confirm.jsx';
import PaginaHtmlPropia from '../../../components/public/PaginaHtmlPropia.jsx';
import GuiaConexionMcp from '../../../components/ajustes/GuiaConexionMcp.jsx';
import ImagenesPagina from './ImagenesPagina.jsx';
import {
  vistaDeLaPendiente, puedeConfirmarPendiente, fechaDePendiente,
  tokenDeVistaPrevia, sePuedeOirLaCarga, escucharVistasCargadas,
} from '../../../lib/publicacionPendiente.js';
import { SIN_PERMISO_PUBLICAR, AVISO_SIN_PERMISO_PUBLICAR, paginaHtmlPublicada } from '../../../lib/permisoPublicar.js';

/* Modo desarrollador: la página del evento hecha por una IA, en HTML.
 *
 * Pedido del 2 de diciembre de 2026: conectar la página de cada evento con un
 * agente por MCP para que la diseñe DESDE CERO, con libertad creativa, usando
 * lo que el evento ya tiene (boletas, agenda, ponentes, registro…).
 *
 * El HTML vive aparte de la landing (tabla `paginas_html` en el backend) con
 * dos estados, y esta pantalla los enseña tal cual:
 *
 *   BORRADOR   lo que se está haciendo. Guardar escribe aquí y NUNCA toca lo
 *              publicado. Se revisa con la vista previa firmada.
 *   PUBLICADO  lo que ve el público. Sólo cambia al pulsar «Publicar», y se
 *              publica el borrador que se REVISÓ: va su `hash`, y si alguien
 *              (el agente, otra pestaña) lo cambió después, el servidor dice
 *              409 en vez de publicar algo que nadie vio.
 *
 * Dos caminos, en dos pestañas:
 *   - «Código»: copiar el prompt, pegar el HTML que devuelva la IA, validar,
 *     guardar borrador, vista previa, publicar.
 *   - «Hacerla con un agente (MCP)»: conectar el agente y darle el encargo;
 *     él guarda el borrador y aquí se ve el estado y se publica.
 *
 * El HTML se ve siempre aislado (ver `PaginaHtmlPropia`): no puede tocar la
 * sesión de nadie, y registrar o cobrar lo sigue haciendo GESTEK.
 *
 * PUBLICACIÓN PENDIENTE: cuando el agente llama a `publicar_pagina_html`, el
 * servidor no publica; deja una petición que se confirma aquí («Tu agente
 * pidió publicar una nueva versión»). Lo que publica siempre es una persona
 * que pudo ver la vista previa.
 *
 * PERMISOS: publicar, confirmar la pendiente y quitar una página publicada
 * piden `publicar_evento` en el servidor. Sin él (`puedePublicar` en false,
 * lo decide `EventWorkspace`), esos botones se deshabilitan con la razón;
 * ver, guardar, descartar el borrador y rechazar la pendiente siguen.
 *
 * `onPaginaHtml({id, nombre})` avisa al editor cuando el servidor creó la
 * página HTML (`pid = 'nueva'`), para que la landing la conserve al guardar;
 * `onPaginaHtml(null)` la devuelve al editor por secciones. */

const fecha = (v) => (v ? new Date(v).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' }) : '');
const errorDe = (e, porDefecto) => e?.response?.data?.error || e?.message || porDefecto;

export default function PaginaPropiaHtml({ evento, pagina, onPaginaHtml, puedePublicar = true }) {
  const toast = useToast();
  const esHtml = pagina?.modo === 'html';
  const [pestana, setPestana] = useState('codigo');
  const [estado, setEstado] = useState(null);       // EstadoPagina
  const [html, setHtml] = useState('');
  const [htmlGuardado, setHtmlGuardado] = useState(null);
  const [hash, setHash] = useState(null);           // del último borrador guardado o previsualizado
  const [validacion, setValidacion] = useState(null);
  const [vista, setVista] = useState(null);
  const [ocupado, setOcupado] = useState('');
  /* La página ES la landing entera: sin la barra ni la portada de GESTEK. */
  const [completa, setCompleta] = useState(pagina?.pantalla_completa === true);
  const [faltantes, setFaltantes] = useState(null);
  const [pendiente, setPendiente] = useState(null); // publicación que pidió el agente
  const [pendienteVista, setPendienteVista] = useState(null); // hash de la pendiente cuya vista previa CARGÓ
  /* La vista previa abierta que aún no ha confirmado que cargó: `{hash, token}`.
     Va también en una ref para que el aviso de la otra pestaña, que puede
     llegar antes que el siguiente render, la encuentre. */
  const [esperandoVista, setEsperandoVistaEstado] = useState(null);
  const esperandoRef = useRef(null);
  const setEsperandoVista = (v) => { esperandoRef.current = v; setEsperandoVistaEstado(v); };
  const [errorPendiente, setErrorPendiente] = useState('');

  /* Lo que hay en el servidor: publicado y borrador, con su HTML. */
  const cargar = useCallback(async () => {
    if (!esHtml) { setEstado(null); return; }
    try {
      const d = await eventosApi.paginaHtml(evento.id, pagina.id, 'ambos');
      setEstado(d);
      setCompleta((d?.paginas || []).find(x => x.id === d?.pagina?.id)?.pantalla_completa === true);
      const texto = d.borrador?.html ?? d.publicado?.html ?? pagina?.html ?? '';
      setHtml(h => (h ? h : texto));
      setHtmlGuardado(d.borrador?.html ?? null);
      if (d.borrador?.hash) setHash(d.borrador.hash);
      /* La publicación pendiente puede venir en el estado o por su ruta. */
      if (d.pendiente !== undefined) setPendiente(d.pendiente || null);
      else {
        eventosApi.publicacionPendiente(evento.id, pagina.id)
          .then(p => setPendiente(p?.pendiente || null))
          .catch(() => setPendiente(null));
      }
    } catch (e) {
      if (e?.response?.status !== 404) toast.error(errorDe(e, 'No se pudo leer la página.'));
      setEstado(null);
    }
  }, [esHtml, evento.id, pagina?.id]); // eslint-disable-line
  useEffect(() => { cargar(); }, [cargar]);

  /* El agente trabaja en otra ventana: al volver a esta pestaña se mira si
     dejó un borrador o una publicación pendiente. */
  useEffect(() => {
    if (!esHtml) return undefined;
    const alVolver = () => { if (document.visibilityState === 'visible') cargar(); };
    document.addEventListener('visibilitychange', alVolver);
    return () => document.removeEventListener('visibilitychange', alVolver);
  }, [esHtml, cargar]);

  /* «Publicar» la pendiente se habilita cuando la pestaña de la vista previa
     dice que el servidor aceptó su token (ver `lib/publicacionPendiente.js`). */
  useEffect(() => {
    if (!esHtml) return undefined;
    return escucharVistasCargadas((token) => {
      const e = esperandoRef.current;
      if (!e || e.token !== token) return;
      setPendienteVista(e.hash);
      setEsperandoVista(null);
    });
  }, [esHtml]);

  const sucio = html.trim() !== '' && html !== htmlGuardado;

  async function copiarPrompt() {
    setOcupado('prompt');
    try {
      const d = await eventosApi.promptPagina(evento.id);
      setFaltantes(d.faltantes || []);
      await navigator.clipboard.writeText(d.prompt);
      toast.success('Prompt copiado. Pégalo en tu IA (Claude, ChatGPT…).');
    } catch (e) {
      toast.error(errorDe(e, 'No se pudo copiar el prompt.'));
    } finally { setOcupado(''); }
  }

  async function validar() {
    setOcupado('validar');
    try {
      const r = await eventosApi.validarPaginaHtml(evento.id, html);
      setValidacion(r);
      if (r.ok) toast.success(r.avisos?.length ? `Válida, con ${r.avisos.length} aviso(s).` : 'Válida.');
      else toast.error(`Tiene ${r.errores.length} error(es): no se puede guardar así.`);
    } catch (e) { toast.error(errorDe(e, 'No se pudo validar.')); }
    finally { setOcupado(''); }
  }

  /* Guarda el BORRADOR. Si la página todavía no es HTML en el servidor, se
     crea (`'nueva'`) y se avisa al editor de su id. */
  async function guardar({ silencioso = false } = {}) {
    const pid = esHtml ? pagina.id : 'nueva';
    setOcupado('guardar');
    try {
      const r = await eventosApi.guardarBorradorHtml(evento.id, pid, { html, nombre: pagina?.nombre, pantalla_completa: completa });
      setHash(r.borrador?.hash || null);
      setHtmlGuardado(html);
      setValidacion({ ok: true, errores: [], avisos: r.avisos || [], resumen: r.resumen });
      if (pid === 'nueva' && r.pagina?.id) onPaginaHtml?.({ id: r.pagina.id, nombre: r.pagina.nombre || pagina?.nombre });
      if (!silencioso) toast.success('Borrador guardado. Lo publicado no cambió.');
      if (pid !== 'nueva') cargar();
      return r;
    } catch (e) {
      if (e?.response?.status === 422 && e.response.data?.detalle) {
        setValidacion(e.response.data.detalle);
        toast.error('El HTML tiene errores: corrígelos y vuelve a guardar.');
      } else toast.error(errorDe(e, 'No se pudo guardar el borrador.'));
      return null;
    } finally { setOcupado(''); }
  }

  /* La vista previa firmada, en una pestaña nueva. La pestaña se abre ANTES
     de pedir la URL: abrirla después de un `await` la bloquea el navegador
     por no venir del clic. */
  async function abrirVistaPrevia() {
    const w = window.open('', '_blank');
    setOcupado('vista');
    try {
      let url;
      if (sucio || !esHtml) {
        const r = await guardar({ silencioso: true });
        if (!r) { w?.close(); return; }
        url = r.url_vista_previa;
      } else {
        const r = await eventosApi.vistaPreviaHtml(evento.id, pagina.id);
        setHash(r.hash || null);
        url = r.url_vista_previa;
      }
      if (w) { w.opener = null; w.location.href = url; } else window.open(url, '_blank', 'noopener');
    } catch (e) {
      w?.close();
      toast.error(e?.response?.status === 404 ? 'No hay borrador: guarda uno primero.' : errorDe(e, 'No se pudo abrir la vista previa.'));
    } finally { setOcupado(''); }
  }

  async function publicar() {
    if (!puedePublicar) { toast.error(SIN_PERMISO_PUBLICAR); return; }
    const h = hash || estado?.borrador?.hash;
    if (!h) { toast.error('No hay borrador que publicar.'); return; }
    if (sucio) { toast.error('Tienes cambios sin guardar: guarda y revisa la vista previa antes de publicar.'); return; }
    const ok = await confirmDialog({
      title: 'Publicar la página',
      message: 'Se publica el borrador que revisaste en la vista previa. El público lo verá en un minuto. La versión publicada actual queda en el historial.',
      confirmLabel: 'Publicar',
    });
    if (!ok) return;
    setOcupado('publicar');
    try {
      const r = await eventosApi.publicarPaginaHtml(evento.id, pagina.id, h);
      toast.success(r.aviso || `Publicada (v${r.version}).`);
      cargar();
    } catch (e) {
      if (e?.response?.status === 409) toast.error('El borrador cambió; vuelve a revisar la vista previa.');
      else toast.error(errorDe(e, 'No se pudo publicar.'));
    } finally { setOcupado(''); }
  }

  /* La publicación que pidió el agente: ver, publicar o descartar.
     «Ver vista previa» enseña la PENDIENTE (su `url_vista_previa`, firmada con
     su hash; si el estado no la trae, o ya caducó, se pide `GET …/html/pendiente`).
     Nunca la del borrador: ver `lib/publicacionPendiente.js`. «Publicar» manda
     el hash de la pendiente que se vio, y no se habilita hasta que la vista
     previa CARGÓ (lo avisa su pestaña); si no hay forma de oírla, basta con
     haber abierto una URL vigente. */
  async function verPendiente() {
    const w = window.open('', '_blank');
    setOcupado('pendiente');
    setErrorPendiente('');
    try {
      const r = await vistaDeLaPendiente(pendiente,
        () => eventosApi.publicacionPendiente(evento.id, pagina.id));
      if (r.pendiente !== pendiente) setPendiente(r.pendiente);
      setPendienteVista(null);
      if (sePuedeOirLaCarga(r.url)) setEsperandoVista({ hash: r.hash, token: tokenDeVistaPrevia(r.url) });
      else { setEsperandoVista(null); setPendienteVista(r.hash); }
      if (w) { w.opener = null; w.location.href = r.url; } else window.open(r.url, '_blank', 'noopener');
    } catch (e) {
      w?.close();
      setPendienteVista(null);
      setEsperandoVista(null);
      const msg = errorDe(e, 'No se pudo abrir la vista previa de lo que pidió tu agente.');
      setErrorPendiente(msg);
      toast.error(msg);
    } finally { setOcupado(''); }
  }

  const pendienteVisto = puedeConfirmarPendiente(pendiente, pendienteVista);

  async function publicarPendiente() {
    if (!puedePublicar) { toast.error(SIN_PERMISO_PUBLICAR); return; }
    if (!pendienteVisto) {
      toast.error('Abre antes la vista previa de lo que pidió tu agente.');
      return;
    }
    const hashVisto = pendienteVista;
    const ok = await confirmDialog({
      title: 'Publicar lo que pidió tu agente',
      message: 'Se publica la versión que tu agente dejó lista. El código lo escribió tu agente. Revisa la vista previa; GESTEK limita lo que la página puede hacer, pero no garantiza su comportamiento. La versión publicada actual queda en el historial.',
      confirmLabel: 'Publicar',
    });
    if (!ok) return;
    setOcupado('pendiente');
    try {
      const r = await eventosApi.confirmarPublicacionPendiente(evento.id, pagina.id, hashVisto);
      setPendiente(null);
      setPendienteVista(null);
      setEsperandoVista(null);
      toast.success(r?.aviso || (r?.version ? `Publicada (v${r.version}).` : 'Publicada.'));
      cargar();
    } catch (e) {
      if (e?.response?.status === 409) {
        setPendienteVista(null);
        setEsperandoVista(null);
        toast.error('La petición cambió después de que la vieras; vuelve a revisar la vista previa.');
      }
      else toast.error(errorDe(e, 'No se pudo publicar.'));
      cargar();
    } finally { setOcupado(''); }
  }

  async function descartarPendiente() {
    setOcupado('pendiente');
    try {
      await eventosApi.rechazarPublicacionPendiente(evento.id, pagina.id);
      setPendiente(null);
      setPendienteVista(null);
      setEsperandoVista(null);
      toast.success('Petición descartada. Lo publicado no cambió y el borrador sigue ahí.');
    } catch (e) { toast.error(errorDe(e, 'No se pudo descartar la petición.')); }
    finally { setOcupado(''); }
  }

  async function descartar() {
    const ok = await confirmDialog({
      title: 'Descartar el borrador',
      message: 'Se borra el borrador. Lo publicado no cambia.',
      confirmLabel: 'Descartar', danger: true,
    });
    if (!ok) return;
    setOcupado('descartar');
    try {
      await eventosApi.descartarBorradorHtml(evento.id, pagina.id);
      setHtml(estado?.publicado?.html || '');
      setHtmlGuardado(null); setHash(null); setValidacion(null);
      toast.success('Borrador descartado.');
      cargar();
    } catch (e) { toast.error(errorDe(e, 'No se pudo descartar.')); }
    finally { setOcupado(''); }
  }

  /* La vista previa embebida: el HTML del cuadro de texto, sin guardar, con
     los MISMOS datos que tendrá publicada (`GESTEK.evento`). */
  async function verAqui() {
    setOcupado('aqui');
    try {
      const d = await eventosApi.datosPagina(evento.id);
      setVista({ html, datos: d.evento || {} });
    } catch (e) { toast.error(errorDe(e, 'No se pudieron leer los datos del evento.')); }
    finally { setOcupado(''); }
  }

  const pub = estado?.publicado;
  const pedidaEn = fechaDePendiente(pendiente);
  const bor = estado?.borrador;
  const hayBorrador = Boolean(bor) || Boolean(htmlGuardado);
  /* Volver al editor por secciones quita la página HTML de la landing: si
     estaba publicada, es quitarla del aire. */
  const quitarlaEsDespublicar = Boolean(pub) || paginaHtmlPublicada(pagina);
  const esperandoEsta = Boolean(esperandoVista && pendiente?.hash === esperandoVista.hash);

  return (
    <div className="space-y-4" data-modo-desarrollador>
      {esHtml && pendiente && (
        <div role="status" data-publicacion-pendiente
          className="rounded-2xl border border-warning/50 bg-warning/10 px-4 py-3 flex items-center gap-x-3 gap-y-2 flex-wrap text-sm">
          <p className="text-text-1 font-semibold flex-1 min-w-[12rem]">
            Tu agente pidió publicar una nueva versión
            {(pendiente.caracteres != null || pedidaEn) && (
              <span className="block text-xs font-normal text-text-3">
                {pendiente.caracteres != null ? `${Number(pendiente.caracteres).toLocaleString('es-CO')} caracteres` : ''}
                {pendiente.caracteres != null && pedidaEn ? ' · ' : ''}
                {pedidaEn ? fecha(pedidaEn) : ''}
                {pendiente.nota ? ` · «${pendiente.nota}»` : ''}
              </span>
            )}
            {errorPendiente ? (
              <span role="alert" className="block text-xs font-normal text-danger-light">{errorPendiente}</span>
            ) : !puedePublicar ? (
              <span className="block text-xs font-normal text-text-3" data-sin-permiso-publicar>
                {SIN_PERMISO_PUBLICAR} Puedes verla o descartarla.
              </span>
            ) : esperandoEsta && !pendienteVisto ? (
              <span className="block text-xs font-normal text-text-3">Esperando a que cargue la vista previa…</span>
            ) : !pendienteVisto && (
              <span className="block text-xs font-normal text-text-3">Ábrela en la vista previa antes de publicarla.</span>
            )}
          </p>
          <div className="flex gap-2 flex-wrap">
            <button type="button" className="btn-secondary btn-sm" disabled={Boolean(ocupado)} onClick={verPendiente}>
              Ver vista previa
            </button>
            <button type="button" className="btn-marca btn-sm" disabled={Boolean(ocupado) || !pendienteVisto || !puedePublicar}
              title={!puedePublicar ? SIN_PERMISO_PUBLICAR : pendienteVisto ? undefined : 'Abre antes la vista previa'} onClick={publicarPendiente}>
              {ocupado === 'pendiente' ? 'Un momento…' : 'Publicar'}
            </button>
            <button type="button" className="btn-ghost btn-sm text-danger-light" disabled={Boolean(ocupado)} onClick={descartarPendiente}>
              Descartar
            </button>
          </div>
        </div>
      )}
      <section className="rounded-2xl border border-border bg-surface/60 p-4 space-y-3">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h3 className="text-sm font-semibold text-text-1">Página hecha con IA</h3>
            <p className="text-xs text-text-3 mt-0.5">
              Diseñada desde cero por una IA, con las boletas, la agenda y el registro de GESTEK.
            </p>
          </div>
          {/* Estado: lo que ve el público y lo que está a medias. */}
          <div className="text-xs text-right space-y-0.5" data-estado-pagina>
            <p className={pub ? 'text-success' : 'text-text-3'}>
              {pub ? `Publicado v${pub.version} · ${fecha(pub.publicado_en)}` : 'Sin publicar'}
            </p>
            {(bor || htmlGuardado) && (
              <p className="text-warning-light">
                Borrador sin publicar ({(bor?.caracteres ?? htmlGuardado?.length ?? 0).toLocaleString('es-CO')} caracteres)
              </p>
            )}
          </div>
        </div>

        <div role="tablist" className="flex gap-1 flex-wrap border-b border-border">
          {[['codigo', 'Pegar el código'], ['agente', 'Hacerla con un agente (MCP)']].map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={pestana === id} onClick={() => setPestana(id)}
              className={`px-3 py-2 text-xs font-semibold -mb-px border-b-2 transition-colors
                ${pestana === id ? 'border-accent text-text-1' : 'border-transparent text-text-3 hover:text-text-1'}`}>
              {label}
            </button>
          ))}
        </div>

        {pestana === 'agente' ? (
          <div className="space-y-3">
            <p className="text-xs text-text-2 leading-relaxed">
              Conecta tu agente (Claude u otro cliente MCP) y pégale el encargo. Lee los datos del evento, diseña la
              página, la valida y guarda un <b className="text-text-1">borrador</b>; te da un enlace de vista previa.
              Si le pides que la publique, aquí arriba aparece la petición y eres tú quien la confirma.
            </p>
            <GuiaConexionMcp eventoId={evento.id} />
          </div>
        ) : (
          <ol className="text-sm text-text-2 space-y-2 list-decimal pl-5">
            <li>
              <b className="text-text-1">Termina de configurar el evento antes.</b> GESTEK es el backend: boletas,
              formulario, agenda y pagos se configuran aquí. La página los pinta desde <code>GESTEK.evento</code> y
              se mantiene al día sola.
            </li>
            <li>
              <b className="text-text-1">Copia el prompt y pégalo en tu IA.</b> Lleva el contrato de la página, los
              datos del evento y cómo conectar los botones.
              <div className="mt-2">
                <button type="button" className="btn-primary btn-sm" onClick={copiarPrompt} disabled={ocupado === 'prompt'}>
                  {ocupado === 'prompt' ? 'Preparando…' : 'Copiar prompt para tu IA'}
                </button>
              </div>
              {faltantes?.length > 0 && (
                <ul className="mt-2 text-xs text-warning space-y-0.5">
                  {faltantes.map(f => <li key={f}>· {f}</li>)}
                </ul>
              )}
            </li>
            <li><b className="text-text-1">Pega aquí el HTML</b>, valídalo, guarda el borrador, revísalo y publícalo.</li>
          </ol>
        )}
      </section>

      <ImagenesPagina evento={evento} />

      <section className="rounded-2xl border border-border bg-surface/60 p-4 space-y-3">
        <label className="block text-sm font-semibold text-text-1" htmlFor="html-propio">
          HTML de la página {sucio && <span className="text-[11px] font-normal text-warning-light">· cambios sin guardar</span>}
        </label>
        <textarea id="html-propio" value={html} onChange={e => setHtml(e.target.value)} rows={12} spellCheck={false}
          placeholder="<!doctype html>…" className="input font-mono text-xs w-full" />
        <label className="flex items-start gap-2 text-xs text-text-2 cursor-pointer">
          <input type="checkbox" className="mt-0.5" checked={completa} onChange={e => setCompleta(e.target.checked)} />
          <span>
            <b className="text-text-1">Landing a pantalla completa.</b> Tu HTML es toda la página: GESTEK no pinta su barra
            ni su portada, así que la barra (Explorar, Mi panel, Ver mi entrada), la portada y el pie van en tu HTML.
            Sólo queda la marca de agua de GESTEK debajo. Se aplica al guardar el borrador.
          </span>
        </label>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn-secondary btn-sm" disabled={!html.trim() || Boolean(ocupado)} onClick={validar}>
            {ocupado === 'validar' ? 'Validando…' : 'Validar'}
          </button>
          <button type="button" className="btn-primary btn-sm" disabled={!html.trim() || Boolean(ocupado)} onClick={() => guardar()}>
            {ocupado === 'guardar' ? 'Guardando…' : 'Guardar borrador'}
          </button>
          <button type="button" className="btn-secondary btn-sm" disabled={!html.trim() || Boolean(ocupado)} onClick={verAqui}>
            Ver aquí
          </button>
          <button type="button" className="btn-secondary btn-sm" disabled={(!hayBorrador && !html.trim()) || Boolean(ocupado)} onClick={abrirVistaPrevia}>
            {ocupado === 'vista' ? 'Abriendo…' : 'Abrir vista previa'}
          </button>
          <button type="button" className="btn-marca btn-sm" disabled={!esHtml || !hayBorrador || sucio || Boolean(ocupado) || !puedePublicar} onClick={publicar}
            title={!puedePublicar ? SIN_PERMISO_PUBLICAR : sucio ? 'Guarda el borrador antes de publicar' : undefined}>
            {ocupado === 'publicar' ? 'Publicando…' : 'Publicar'}
          </button>
          {esHtml && hayBorrador && (
            <button type="button" className="btn-ghost btn-sm text-danger-light" disabled={Boolean(ocupado)} onClick={descartar}>
              Descartar borrador
            </button>
          )}
          {esHtml && (
            <button type="button" className="btn-ghost btn-sm" disabled={Boolean(ocupado) || (quitarlaEsDespublicar && !puedePublicar)}
              title={quitarlaEsDespublicar && !puedePublicar ? AVISO_SIN_PERMISO_PUBLICAR : undefined}
              onClick={async () => {
                const ok = await confirmDialog({
                  title: 'Volver al editor por secciones',
                  message: 'Al guardar la landing, esta página deja de ser HTML y se borran su borrador y sus versiones.',
                  confirmLabel: 'Volver', danger: true,
                });
                if (ok) { onPaginaHtml?.(null); setHtml(''); setVista(null); }
              }}>
              Volver al editor por secciones
            </button>
          )}
        </div>
        {!puedePublicar && (
          <p className="text-xs text-warning-light" data-sin-permiso-publicar>
            {SIN_PERMISO_PUBLICAR} Puedes guardar borradores y revisarlos; publicar o quitar la página publicada lo
            hace quien tenga ese permiso.
          </p>
        )}
        <p className="text-xs text-text-3">
          Guardar crea un <b>borrador</b>: lo publicado no cambia hasta que pulses «Publicar». Se ve aislada del resto
          de GESTEK. El HTML puede enviar a terceros lo que el visitante escriba en él: lo mitigan{' '}
          <code>form-action &apos;none&apos;</code> y la validación, y responde el organizador.
        </p>
      </section>

      {validacion && <ResultadoValidacion v={validacion} />}

      {vista && (
        <section className="rounded-2xl border border-border overflow-hidden">
          <PaginaHtmlPropia vista={vista} altoMinimo={500}
            onAccion={(accion, p) => toast.info(`Vista previa: ${accion} → ${p.boleta || p.sesion || p.destino || 'sin id'}`)} />
        </section>
      )}
    </div>
  );
}

function ResultadoValidacion({ v }) {
  const errores = v.errores || [];
  const avisos = v.avisos || [];
  const checklist = v.resumen?.checklist || [];
  return (
    <section className="rounded-2xl border border-border bg-surface/60 p-4 space-y-2 text-xs" data-validacion>
      <p className={`font-semibold ${errores.length ? 'text-danger-light' : 'text-success'}`}>
        {errores.length ? `${errores.length} error(es): no se puede guardar así` : 'Sin errores'}
        {v.resumen?.caracteres != null && <span className="font-normal text-text-3"> · {v.resumen.caracteres.toLocaleString('es-CO')} caracteres</span>}
      </p>
      {errores.length > 0 && <ul className="space-y-0.5 text-danger-light">{errores.map(e => <li key={e}>✗ {e}</li>)}</ul>}
      {avisos.length > 0 && <ul className="space-y-0.5 text-warning-light">{avisos.map(a => <li key={a}>! {a}</li>)}</ul>}
      {checklist.length > 0 && (
        <>
          <p className="text-text-3 uppercase tracking-widest text-[10px] font-semibold pt-1">Lista de comprobación</p>
          <ul className="space-y-0.5 text-text-2">{checklist.map(c => <li key={c}>· {c}</li>)}</ul>
        </>
      )}
    </section>
  );
}
