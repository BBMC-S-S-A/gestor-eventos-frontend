import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { eventosApi } from '../../../api/eventos.js';
import { useToast } from '../../../context/ToastContext.jsx';
import { confirmDialog } from '../../../components/ui/Confirm.jsx';
import { TEMA_DEFECTO, ICONOS_TEMA, ANIMACIONES_TEMA } from '../../../lib/temaPagina.js';

/* El TEMA de la página pública, en «Modo desarrollador».
 *
 * GESTEK aporta la información del evento; el diseño —barra, aviso de entrada,
 * logo, fondo, animaciones, boletas, pie, escarapelas, agenda— lo decide quien
 * organiza, aquí o con su IA por MCP (`ver_tema_pagina` / `editar_tema_pagina`).
 * Es el MISMO JSON: lo que se escribe aquí lo puede leer y cambiar el agente, y
 * al revés.
 *
 *   · A la izquierda, el JSON y los controles de lo más común (cambian el JSON).
 *   · A la derecha, la página pública REAL en un iframe del mismo origen: el
 *     tema se le manda por postMessage en cada cambio, así que la vista previa
 *     es la página de verdad, no una maqueta.
 *   · Guardar escribe un BORRADOR (sólo se ve con `?vista_tema=borrador` y
 *     sesión). Publicar lo pone en el aire; si un agente pidió publicar, queda
 *     una PENDIENTE que se confirma o se rechaza aquí.
 *
 * La validación es la del servidor (`POST …/tema/validar`): no hay una segunda
 * opinión escrita aquí. */

const clon = (o) => JSON.parse(JSON.stringify(o ?? {}));

function ponerEn(obj, ruta, valor) {
  const r = clon(obj);
  const trozos = ruta.split('.');
  let cur = r;
  for (let i = 0; i < trozos.length - 1; i++) {
    /* Un trozo numérico es un índice de lista (`boletas.disenos.0.nombre`). */
    const siguienteEsIndice = /^\d+$/.test(trozos[i + 1]);
    const actual = cur[trozos[i]];
    const valido = siguienteEsIndice ? Array.isArray(actual) : (actual && typeof actual === 'object' && !Array.isArray(actual));
    if (!valido) cur[trozos[i]] = siguienteEsIndice ? [] : {};
    cur = cur[trozos[i]];
  }
  const ultimo = trozos[trozos.length - 1];
  if (valor === undefined || valor === '') delete cur[ultimo]; else cur[ultimo] = valor;
  return r;
}
function leerDe(obj, ruta, defecto) {
  let cur = obj;
  for (const t of ruta.split('.')) { if (cur == null) return defecto; cur = cur[t]; }
  return cur === undefined ? defecto : cur;
}
const defectoDe = (ruta) => leerDe(TEMA_DEFECTO, ruta, undefined);

function Etiqueta({ texto, children }) {
  return (
    <label className="flex items-center justify-between gap-3 text-[13.5px] text-text-2 py-1.5">
      <span className="min-w-0 font-medium">{texto}</span>
      <span className="flex-shrink-0">{children}</span>
    </label>
  );
}

/* Los controles viven FUERA del componente: definidos dentro se recrean en
   cada tecla y el cuadro pierde el foco. Leen `{ v, cambiar }` del contexto. */
const Ctl = createContext(null);

function Sel({ ruta, opciones }) {
  const { v, cambiar } = useContext(Ctl);
  return (
    <select
      value={v(ruta) ?? opciones[0]}
      onChange={e => cambiar(ruta, e.target.value)}
      className="input !h-9 !py-1 !px-3 text-[13.5px] min-w-[140px] max-w-[190px]"
    >
      {opciones.map(o => <option key={o} value={o}>{o}</option>)}
    </select>
  );
}
function Chk({ ruta }) {
  const { v, cambiar } = useContext(Ctl);
  return <input type="checkbox" className="h-4 w-4 accent-[#FFDB65]" checked={Boolean(v(ruta))} onChange={e => cambiar(ruta, e.target.checked)} />;
}
function Txt({ ruta, ancho = 'w-44' }) {
  const { v, cambiar } = useContext(Ctl);
  return <input value={v(ruta) ?? ''} onChange={e => cambiar(ruta, e.target.value)} className={`input !h-9 !py-1 !px-3 text-[13.5px] ${ancho}`} />;
}
function Col({ ruta, defecto = '#000000' }) {
  const { v, cambiar } = useContext(Ctl);
  return (
    <span className="inline-flex items-center gap-1.5">
      <input type="color" value={/^#[0-9a-f]{6}$/i.test(v(ruta) || '') ? v(ruta) : defecto} onChange={e => cambiar(ruta, e.target.value)} className="h-8 w-10 rounded-lg border border-border p-0.5 bg-transparent cursor-pointer" />
      {v(ruta) && <button type="button" onClick={() => cambiar(ruta, undefined)} className="text-[12px] text-text-3 hover:text-text-1">quitar</button>}
    </span>
  );
}
function Num({ ruta, min, max, paso = 1 }) {
  const { v, cambiar } = useContext(Ctl);
  return (
    <input type="number" min={min} max={max} step={paso} value={v(ruta)}
      onChange={e => cambiar(ruta, e.target.value === '' ? undefined : Number(e.target.value))} className="input !h-9 !py-1 !px-2.5 text-[13.5px] w-24" />
  );
}
function Grupo({ titulo, children }) {
  return (
    <details className="rounded-2xl border border-border bg-surface/50 px-4 py-2.5">
      <summary className="cursor-pointer text-[14px] font-semibold text-text-1 select-none">{titulo}</summary>
      <div className="mt-2.5 pt-2 border-t border-border/60 space-y-1">{children}</div>
    </details>
  );
}

const COLORES_FORMULARIO = [
  ['fondo', 'Fondo'], ['texto', 'Texto'], ['borde', 'Borde'], ['acento', 'Acento y botón'], ['boton_texto', 'Texto del botón'],
  ['cabecera', 'Fondo de la cabecera'], ['cabecera_texto', 'Texto de la cabecera'],
  ['campo_fondo', 'Fondo de los campos'], ['campo_texto', 'Texto de los campos'], ['campo_borde', 'Borde de los campos'],
];

/* `boletas.disenos[]`: hasta 6 diseños; cada uno nombra sus tipos de boleta y
   puede traer su propio formulario de reserva. Mismo JSON que edita la IA. */
function DisenosBoleta({ parseado, sel, setSel, tipos, cambiar }) {
  const lista = Array.isArray(parseado?.boletas?.disenos) ? parseado.boletas.disenos : [];
  const i = Math.min(sel, Math.max(0, lista.length - 1));
  const d = lista[i];
  const base = `boletas.disenos.${i}`;
  const nuevo = () => {
    if (lista.length >= 6) return;
    cambiar('boletas.disenos', [...lista, { nombre: `Diseño ${lista.length + 1}`, tipos: [] }]);
    setSel(lista.length);
  };
  const quitar = () => { cambiar('boletas.disenos', lista.filter((_, j) => j !== i)); setSel(0); };
  const marcar = (id, si) => {
    const actuales = Array.isArray(d?.tipos) ? d.tipos : [];
    cambiar(`${base}.tipos`, si ? [...new Set([...actuales, String(id)])] : actuales.filter(x => x !== String(id)));
  };
  return (
    <div className="space-y-1">
      <p className="text-[11px] text-text-3 pb-1">Cada diseño pinta las boletas que elijas (varias pueden compartirlo) y, si quieres, también su formulario de reserva.</p>
      <div className="flex items-center gap-2 flex-wrap pb-1">
        {lista.map((x, j) => (
          <button key={j} type="button" onClick={() => setSel(j)}
            className={`text-[11px] px-2.5 py-1 rounded-full border ${j === i ? 'border-primary text-text-1 bg-primary/15' : 'border-border text-text-3'}`}>
            {x?.nombre || `Diseño ${j + 1}`}
          </button>
        ))}
        <button type="button" onClick={nuevo} disabled={lista.length >= 6} className="text-[11px] text-primary-light hover:underline disabled:opacity-50">+ Nuevo diseño</button>
      </div>
      {d && (<>
        <Etiqueta texto="Nombre (no se ve)"><Txt ruta={`${base}.nombre`} /></Etiqueta>
        <div className="py-1">
          <p className="text-xs text-text-2 mb-1">Boletas con este diseño</p>
          {tipos.length ? tipos.map(t => (
            <label key={t.id} className="flex items-center gap-2 text-xs text-text-2 py-0.5">
              <input type="checkbox" checked={Array.isArray(d.tipos) && d.tipos.includes(String(t.id))} onChange={e => marcar(t.id, e.target.checked)} />
              <span>{t.nombre}</span>
            </label>
          )) : <p className="text-[11px] text-text-3">Crea boletas en «Entradas» para asignarlas aquí (o pon sus ids en el JSON).</p>}
        </div>
        <Etiqueta texto="Cinta destacada"><Txt ruta={`${base}.etiqueta`} /></Etiqueta>
        <Etiqueta texto="Aspecto de la tarjeta"><Sel ruta={`${base}.estilo`} opciones={['heredar', 'predeterminada', 'plana', 'borde', 'elevada', 'cristal']} /></Etiqueta>
        <Etiqueta texto="Redondeo"><Sel ruta={`${base}.radio`} opciones={['heredar', 'ninguno', 'sm', 'md', 'lg', 'xl']} /></Etiqueta>
        <Etiqueta texto="Disposición"><Sel ruta={`${base}.disposicion`} opciones={['heredar', 'auto', 'horizontal', 'vertical']} /></Etiqueta>
        <Etiqueta texto="Imagen de fondo (https)"><Txt ruta={`${base}.imagen_fondo`} ancho="w-44" /></Etiqueta>
        {COLORES_TARJETA.map(([k, t]) => (
          <Etiqueta key={k} texto={`Tarjeta · ${t}`}><Col ruta={`${base}.colores.${k}`} /></Etiqueta>
        ))}
        <p className="text-xs font-semibold text-text-1 pt-2">Su formulario de reserva</p>
        <p className="text-[11px] text-text-3 pb-1">Vacío o «heredar» = como el formulario general.</p>
        <Etiqueta texto="Rótulo de la cabecera"><Txt ruta={`${base}.formulario.titulo`} ancho="w-44" /></Etiqueta>
        <Etiqueta texto="Nota bajo el precio"><Txt ruta={`${base}.formulario.nota`} ancho="w-44" /></Etiqueta>
        <Etiqueta texto="Texto del botón"><Txt ruta={`${base}.formulario.texto_boton`} /></Etiqueta>
        <Etiqueta texto="Cabecera"><Sel ruta={`${base}.formulario.cabecera`} opciones={['heredar', 'auto', 'solida', 'degradado', 'imagen', 'ninguna']} /></Etiqueta>
        <Etiqueta texto="Imagen de la cabecera (https)"><Txt ruta={`${base}.formulario.cabecera_imagen`} ancho="w-44" /></Etiqueta>
        <Etiqueta texto="Campos"><Sel ruta={`${base}.formulario.campos`} opciones={['heredar', 'relleno', 'contorno', 'linea']} /></Etiqueta>
        {COLORES_FORMULARIO.map(([k, t]) => <Etiqueta key={k} texto={t}><Col ruta={`${base}.formulario.colores.${k}`} /></Etiqueta>)}
        <button type="button" onClick={quitar} className="text-[11px] text-danger hover:underline pt-1">Quitar este diseño</button>
      </>)}
    </div>
  );
}
const COLORES_TARJETA = [['fondo', 'Fondo'], ['texto', 'Texto'], ['borde', 'Borde'], ['acento', 'Acento'], ['boton', 'Botón'], ['boton_texto', 'Texto del botón']];

export default function TemaDesarrollador({ evento, puedePublicar = true, tipos = [] }) {
  const toast = useToast();
  const [estado, setEstado] = useState(null);
  const [texto, setTexto] = useState('{}');
  const [errores, setErrores] = useState([]);
  const [guardando, setGuardando] = useState(false);
  const [tocado, setTocado] = useState(false);
  const [disenoSel, setDisenoSel] = useState(0);
  const iframe = useRef(null);
  const listo = useRef(false);

  const cargar = useCallback(async () => {
    try {
      const r = await eventosApi.temaVer(evento.id);
      setEstado(r);
      setTexto(JSON.stringify(r.base_de_edicion || {}, null, 2));
      setTocado(false);
    } catch (e) { toast.error(e?.response?.data?.error || 'No se pudo leer el tema.'); }
  }, [evento.id, toast]);
  useEffect(() => { cargar(); }, [cargar]);

  /* El JSON, leído; `null` si no es JSON válido. */
  const parseado = useMemo(() => { try { const v = JSON.parse(texto); return v && typeof v === 'object' && !Array.isArray(v) ? v : null; } catch { return null; } }, [texto]);

  /* Valida en el servidor (con un poco de calma) y, si vale, lo manda a la vista previa. */
  useEffect(() => {
    if (parseado === null) { setErrores(['No es un objeto JSON válido.']); return undefined; }
    const t = setTimeout(async () => {
      try {
        const r = await eventosApi.temaValidar(evento.id, parseado);
        setErrores(r.valido ? [] : r.errores || []);
        if (r.valido && listo.current) iframe.current?.contentWindow?.postMessage({ tipo: 'gestek-tema', tema: r.tema }, window.location.origin);
      } catch { setErrores(['No se pudo validar (¿sin conexión?).']); }
    }, 350);
    return () => clearTimeout(t);
  }, [parseado, evento.id]);

  useEffect(() => {
    const alRecibir = (e) => {
      if (e.origin !== window.location.origin || e.source !== iframe.current?.contentWindow) return;
      if (e.data?.tipo === 'gestek-tema-listo') {
        listo.current = true;
        if (parseado) iframe.current.contentWindow.postMessage({ tipo: 'gestek-tema', tema: parseado }, window.location.origin);
      }
    };
    window.addEventListener('message', alRecibir);
    return () => window.removeEventListener('message', alRecibir);
  }, [parseado]);

  const cambiar = (ruta, valor) => {
    if (parseado === null) { toast.error('Arregla el JSON antes de usar los controles.'); return; }
    setTexto(JSON.stringify(ponerEn(parseado, ruta, valor), null, 2));
    setTocado(true);
  };
  const v = (ruta) => leerDe(parseado || {}, ruta, defectoDe(ruta));

  const guardar = async () => {
    if (parseado === null || errores.length) { toast.error('El tema tiene errores: míralos arriba.'); return null; }
    setGuardando(true);
    try {
      const r = await eventosApi.temaGuardar(evento.id, { tema: parseado });
      toast.success('Borrador guardado. Aún no es público.');
      await cargar();
      return r;
    } catch (e) {
      toast.error(e?.response?.data?.error || 'No se pudo guardar.');
      return null;
    } finally { setGuardando(false); }
  };

  const publicar = async () => {
    if (!(await confirmDialog({ title: '¿Publicar este tema?', message: 'Todo el público verá el nuevo diseño de la página en cuanto lo confirmes.', confirmLabel: 'Publicar' }))) return;
    const r = tocado || !estado?.borrador ? await guardar() : { hash: estado.borrador.hash };
    if (!r) return;
    try { await eventosApi.temaPublicar(evento.id, r.hash); toast.success('Tema publicado.'); await cargar(); }
    catch (e) { toast.error(e?.response?.data?.error || 'No se pudo publicar.'); }
  };

  const confirmar = async () => {
    try { await eventosApi.temaConfirmar(evento.id, estado.pendiente.hash); toast.success('Tema publicado.'); await cargar(); }
    catch (e) { toast.error(e?.response?.data?.error || 'No se pudo confirmar.'); }
  };
  const rechazar = async () => {
    try { await eventosApi.temaRechazar(evento.id); toast.success('Publicación rechazada.'); await cargar(); }
    catch (e) { toast.error(e?.response?.data?.error || 'No se pudo rechazar.'); }
  };
  const descartar = async () => {
    if (!(await confirmDialog({ title: '¿Descartar el borrador?', message: 'Vuelves al tema publicado.', confirmLabel: 'Descartar', danger: true }))) return;
    try { await eventosApi.temaDescartar(evento.id); await cargar(); } catch (e) { toast.error(e?.response?.data?.error || 'No se pudo descartar.'); }
  };

  const urlPrevia = `${window.location.origin}/explorar/${evento.slug}?vista_tema=editor`;

  return (
    <Ctl.Provider value={{ v, cambiar }}>
    <div className="rounded-2xl border border-primary/40 bg-surface/40 p-4 space-y-3" data-tema-desarrollador>
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-text-1">Tema de la página pública</p>
          <p className="text-xs text-text-3 mt-0.5 leading-relaxed max-w-2xl">
            GESTEK pone la información; el diseño es tuyo: barra, fondo, logo, animaciones, boletas, pie. Es un
            JSON con claves cerradas (no hay CSS ni HTML libre) y lo mismo lo puede editar tu IA por MCP
            (<code className="text-text-2">editar_tema_pagina</code>). Guardar crea un borrador; publicar lo pone en el aire.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap flex-shrink-0">
          <button onClick={guardar} disabled={guardando || errores.length > 0} className="btn-secondary btn-sm">Guardar borrador</button>
          {estado?.borrador && <button onClick={descartar} className="btn-secondary btn-sm">Descartar borrador</button>}
          <button onClick={publicar} disabled={guardando || errores.length > 0 || !puedePublicar} className="btn-primary btn-sm"
            title={puedePublicar ? undefined : 'Publicar necesita el permiso «Publicar evento».'}>Publicar</button>
        </div>
      </div>

      {estado?.pendiente && (
        <div role="status" className="rounded-xl border border-warning/40 bg-warning/10 px-3 py-2.5 text-xs text-text-1 flex items-center justify-between gap-3 flex-wrap">
          <span>
            <b>Publicación pendiente</b> — {estado.pendiente.via === 'panel' ? 'pedida desde el panel' : 'la pidió tu IA por MCP'}
            {estado.pendiente.nota ? `: «${estado.pendiente.nota}»` : ''}. El público sigue viendo el tema anterior.
          </span>
          <span className="flex gap-2">
            <button onClick={confirmar} disabled={!puedePublicar} className="btn-primary btn-sm">Confirmar y publicar</button>
            <button onClick={rechazar} className="btn-secondary btn-sm">Rechazar</button>
          </span>
        </div>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-3 min-w-0">
          {errores.length > 0 && (
            <div className="text-xs text-danger-light rounded-xl bg-danger/10 border border-danger/20 px-3 py-2 space-y-0.5" role="alert">
              {errores.slice(0, 6).map((e, i) => <p key={i}>{e}</p>)}
            </div>
          )}

          <div className="space-y-2">
            <Grupo titulo="Barra de navegación">
              <Etiqueta texto="Mostrar la barra"><Chk ruta="navbar.visible" /></Etiqueta>
              <Etiqueta texto="Fija al hacer scroll"><Chk ruta="navbar.fija" /></Etiqueta>
              <Etiqueta texto="Estilo"><Sel ruta="navbar.estilo" opciones={['difuminada', 'solida', 'transparente', 'linea']} /></Etiqueta>
              <Etiqueta texto="Forma de botones"><Sel ruta="navbar.forma_botones" opciones={['pildora', 'redondeado', 'cuadrado']} /></Etiqueta>
              <Etiqueta texto="Distribución"><Sel ruta="navbar.distribucion" opciones={['entre', 'inicio', 'centro', 'fin']} /></Etiqueta>
              <Etiqueta texto="Color de texto"><Col ruta="navbar.colores.texto" defecto="#ffffff" /></Etiqueta>
              <Etiqueta texto="Color de borde"><Col ruta="navbar.colores.borde" defecto="#888888" /></Etiqueta>
              <Etiqueta texto="Mostrar Explorar eventos"><Chk ruta="navbar.explorar.visible" /></Etiqueta>
              <Etiqueta texto="Texto de explorar"><Txt ruta="navbar.explorar.texto" /></Etiqueta>
              <Etiqueta texto="Mostrar Mi panel"><Chk ruta="navbar.panel.visible" /></Etiqueta>
              <Etiqueta texto="Texto de panel"><Txt ruta="navbar.panel.texto" /></Etiqueta>
              <Etiqueta texto="Mostrar Compartir"><Chk ruta="navbar.compartir.visible" /></Etiqueta>
              <Etiqueta texto="Texto de compartir"><Txt ruta="navbar.compartir.texto" /></Etiqueta>
              <Etiqueta texto="Botones de secciones (torneo, mapa...)"><Chk ruta="navbar.secciones.visible" /></Etiqueta>
              <p className="text-[12px] text-text-3 pt-1">Enlaces propios, orden e iconos disponibles en el JSON avanzado.</p>
            </Grupo>

            <Grupo titulo="Aviso Ver mi entrada">
              <Etiqueta texto="Mostrarlo"><Chk ruta="aviso_entrada.visible" /></Etiqueta>
              <Etiqueta texto="Estilo"><Sel ruta="aviso_entrada.estilo" opciones={['texto', 'boton', 'tarjeta']} /></Etiqueta>
              <Etiqueta texto="Alineación"><Sel ruta="aviso_entrada.alineacion" opciones={['izquierda', 'centro', 'derecha']} /></Etiqueta>
              <Etiqueta texto="Texto"><Txt ruta="aviso_entrada.texto" ancho="w-44" /></Etiqueta>
              <Etiqueta texto="Texto del enlace"><Txt ruta="aviso_entrada.texto_enlace" /></Etiqueta>
            </Grupo>

            <Grupo titulo="Logo">
              <Etiqueta texto="En la barra"><Chk ruta="logo.visible_en_barra" /></Etiqueta>
              <Etiqueta texto="En el encabezado (sin portada)"><Chk ruta="logo.visible_en_encabezado" /></Etiqueta>
              <Etiqueta texto="Tamaño en barra (px)"><Num ruta="logo.tamano_barra" min={16} max={96} /></Etiqueta>
              <Etiqueta texto="Forma en barra"><Sel ruta="logo.forma_barra" opciones={['circulo', 'redondeado', 'cuadrado', 'libre']} /></Etiqueta>
              <Etiqueta texto="Imagen propia (https)"><Txt ruta="logo.imagen_url" ancho="w-44" /></Etiqueta>
            </Grupo>

            <Grupo titulo="Fondo">
              <Etiqueta texto="Tipo"><Sel ruta="fondo.tipo" opciones={['marca', 'color', 'degradado', 'imagen']} /></Etiqueta>
              <Etiqueta texto="Color"><Col ruta="fondo.color" defecto="#070C18" /></Etiqueta>
              <Etiqueta texto="Ángulo del degradado"><Num ruta="fondo.degradado.angulo" min={0} max={360} /></Etiqueta>
              <Etiqueta texto="Imagen de fondo (https)"><Txt ruta="fondo.imagen.url" ancho="w-44" /></Etiqueta>
              <Etiqueta texto="Oscurecer imagen (0–0.9)"><Num ruta="fondo.imagen.oscurecer" min={0} max={0.9} paso={0.05} /></Etiqueta>
              <Etiqueta texto="Patrón"><Sel ruta="fondo.patron.tipo" opciones={['ninguno', 'puntos', 'rejilla', 'lineas', 'diagonal']} /></Etiqueta>
              <p className="text-[11px] text-text-3 pt-1">Los colores del degradado (2 a 5): en el JSON (<code>fondo.degradado.colores</code>).</p>
            </Grupo>

            <Grupo titulo="Animaciones">
              <Etiqueta texto="Activas"><Chk ruta="animaciones.activas" /></Etiqueta>
              <Etiqueta texto="Entrada"><Sel ruta="animaciones.entrada" opciones={ANIMACIONES_TEMA} /></Etiqueta>
              <Etiqueta texto="Duración (s)"><Num ruta="animaciones.duracion" min={0.1} max={3} paso={0.1} /></Etiqueta>
              <Etiqueta texto="Escalonado (s)"><Num ruta="animaciones.escalonado" min={0} max={0.6} paso={0.02} /></Etiqueta>
              <Etiqueta texto="Al hacer scroll"><Chk ruta="animaciones.al_scroll" /></Etiqueta>
              <Etiqueta texto="Respetar «menos movimiento»"><Chk ruta="animaciones.respetar_movimiento_reducido" /></Etiqueta>
            </Grupo>

            <Grupo titulo="Boletas">
              <Etiqueta texto="Título"><Txt ruta="boletas.encabezado" ancho="w-44" /></Etiqueta>
              <Etiqueta texto="Mostrar título"><Chk ruta="boletas.mostrar_encabezado" /></Etiqueta>
              <Etiqueta texto="Estilo de tarjeta"><Sel ruta="boletas.estilo" opciones={['predeterminada', 'plana', 'borde', 'elevada', 'cristal']} /></Etiqueta>
              <Etiqueta texto="Redondeo"><Sel ruta="boletas.radio" opciones={['ninguno', 'sm', 'md', 'lg', 'xl']} /></Etiqueta>
              <Etiqueta texto="Texto del botón"><Txt ruta="boletas.boton.texto" /></Etiqueta>
              <Etiqueta texto="Estilo del botón"><Sel ruta="boletas.boton.estilo" opciones={['predeterminado', 'marca', 'contorno', 'suave']} /></Etiqueta>
              <Etiqueta texto="Forma del botón"><Sel ruta="boletas.boton.forma" opciones={['pildora', 'redondeado', 'cuadrado']} /></Etiqueta>
              <Etiqueta texto="Escarapela en la boleta"><Chk ruta="escarapelas.mostrar_en_boletas" /></Etiqueta>
            </Grupo>

            <Grupo titulo="Formulario de reserva y compra">
              <p className="text-[11px] text-text-3 pb-1">El recuadro que se abre al reservar. Vale para todas las boletas; un diseño de boleta puede cambiarlo para las suyas (abajo). Los campos que se piden se eligen en la pestaña Formulario.</p>
              <Etiqueta texto="Ancho"><Sel ruta="compra.ancho" opciones={['angosto', 'normal', 'ancho']} /></Etiqueta>
              <Etiqueta texto="Aspecto"><Sel ruta="compra.estilo" opciones={['predeterminado', 'plano', 'cristal', 'elevado']} /></Etiqueta>
              <Etiqueta texto="Redondeo"><Sel ruta="compra.radio" opciones={['ninguno', 'sm', 'md', 'lg', 'xl']} /></Etiqueta>
              <Etiqueta texto="Rótulo de la cabecera"><Txt ruta="compra.titulo" ancho="w-44" /></Etiqueta>
              <Etiqueta texto="Nota bajo el precio"><Txt ruta="compra.nota" ancho="w-44" /></Etiqueta>
              <Etiqueta texto="Cabecera"><Sel ruta="compra.cabecera" opciones={['auto', 'solida', 'degradado', 'imagen', 'ninguna']} /></Etiqueta>
              <Etiqueta texto="Imagen de la cabecera (https)"><Txt ruta="compra.cabecera_imagen" ancho="w-44" /></Etiqueta>
              <Etiqueta texto="Campos"><Sel ruta="compra.campos" opciones={['relleno', 'contorno', 'linea']} /></Etiqueta>
              <Etiqueta texto="Columnas"><Sel ruta="compra.columnas" opciones={['auto', '1', '2']} /></Etiqueta>
              <Etiqueta texto="Mostrar enlace Ya te registraste"><Chk ruta="compra.mostrar_ya_registrado" /></Etiqueta>
              <Etiqueta texto="Texto del botón"><Txt ruta="compra.texto_boton" /></Etiqueta>
              <Etiqueta texto="Texto de cancelar"><Txt ruta="compra.texto_cancelar" /></Etiqueta>
              <Etiqueta texto="Estilo del botón"><Sel ruta="compra.boton_estilo" opciones={['predeterminado', 'marca', 'contorno', 'suave']} /></Etiqueta>
              <Etiqueta texto="Forma del botón"><Sel ruta="compra.boton_forma" opciones={['pildora', 'redondeado', 'cuadrado']} /></Etiqueta>
              {COLORES_FORMULARIO.map(([k, t]) => <Etiqueta key={k} texto={t}><Col ruta={`compra.colores.${k}`} /></Etiqueta>)}
            </Grupo>

            <Grupo titulo="Diseños por tipo de boleta">
              <DisenosBoleta parseado={parseado} sel={disenoSel} setSel={setDisenoSel} tipos={tipos} cambiar={cambiar} />
            </Grupo>

            <Grupo titulo="Pie">
              <Etiqueta texto="Mostrar el pie"><Chk ruta="pie.visible" /></Etiqueta>
              <Etiqueta texto="Mostrar Volver a explorar"><Chk ruta="pie.mostrar_volver" /></Etiqueta>
              <Etiqueta texto="Firma de GESTEK"><Chk ruta="pie.mostrar_firma" /></Etiqueta>
              <Etiqueta texto="Línea propia"><Txt ruta="pie.texto" ancho="w-44" /></Etiqueta>
            </Grupo>
          </div>

          <details className="rounded-2xl border border-border bg-surface/40 px-4 py-2.5">
            <summary className="cursor-pointer text-[13.5px] font-semibold text-text-2 hover:text-text-1 select-none">
              Ver y editar JSON avanzado
            </summary>
            <div className="mt-3 space-y-2">
              <textarea value={texto} onChange={e => { setTexto(e.target.value); setTocado(true); }}
                spellCheck={false} rows={14} aria-label="Tema en JSON"
                className="input w-full font-mono text-[12px] leading-relaxed resize-y" />
              <p className="text-[12px] text-text-3 leading-relaxed">Iconos disponibles: {ICONOS_TEMA.join(', ')}, por_defecto.</p>
            </div>
          </details>
        </div>

        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-widest text-text-3 font-semibold mb-1.5">Vista previa en vivo · la página real</p>
          <iframe ref={iframe} title="Vista previa de la página" src={urlPrevia}
            onLoad={() => { listo.current = false; }}
            className="w-full h-[640px] rounded-xl border border-border bg-bg" />
          {evento.estado !== 'publicado' && (
            <p className="text-[11px] text-text-3 mt-1">Si el evento aún no está publicado, la vista previa puede no cargar.</p>
          )}
        </div>
      </div>
    </div>
    </Ctl.Provider>
  );
}
