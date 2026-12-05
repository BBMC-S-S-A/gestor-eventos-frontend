/* El TEMA de la página pública del evento, del lado de quien la pinta.
 *
 * El servidor valida el tema al guardarlo (gestor-eventos-backend,
 * lib/temaPagina.js). Esto es la SEGUNDA barrera: la página pública lo vuelve a
 * sanear al pintarlo, porque el JSON lo escribe también un agente y porque un
 * tema guardado por una versión anterior no puede romper la página.
 *
 * Los defectos y los rangos NO se escriben aquí: salen de `temaEsquema.js`,
 * generado desde el mismo esquema que valida el servidor. Así los defectos
 * reproducen el aspecto de siempre y no pueden separarse.
 *
 * `resolverTema(guardado, navbarLegado)` devuelve SIEMPRE un tema completo y
 * seguro: cada valor que no encaja con su regla cae a su defecto, sin avisar
 * (avisar es cosa del servidor y del editor). El resto del archivo son
 * funciones puras que traducen valores ya saneados a clases y estilos; no hay
 * ningún sitio por el que una cadena del tema llegue a CSS sin pasar por aquí. */

import ESQUEMA from './temaEsquema.js';
import { enlaceSeguro } from './enlaceSeguro.js';

export const VERSION_TEMA = ESQUEMA.version;
export const TEMA_DEFECTO = ESQUEMA.defecto;
export const ICONOS_TEMA = ESQUEMA.iconos;
export const ANIMACIONES_TEMA = ESQUEMA.animaciones;
const REGLAS = ESQUEMA.reglas;

const esObjeto = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

/* ── Saneado de valores ─────────────────────────────────────────────────── */

const RE_HEX = /^#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const RE_FUNC = /^(?:rgb|rgba|hsl|hsla)\(\s*[0-9.%\s,/-]{3,40}\)$/i;
const RE_VAR = /^var\(--brand-(?:primary|accent|boton)\)$/;

export function colorSeguro(v) {
  if (typeof v !== 'string') return null;
  const s = v.trim();
  return RE_HEX.test(s) || RE_FUNC.test(s) || RE_VAR.test(s) || s === 'transparent' ? s : null;
}

/* Una imagen: https o ruta propia, sin lo que rompería un `url("…")`. */
export function imagenSegura(v) {
  const s = enlaceSeguro(v);
  if (!s || s.startsWith('#') || /^(mailto|tel):/i.test(s)) return null;
  if (/["'()\s<>]/.test(s)) return null;
  return s;
}

function valorValido(regla, v, ruta) {
  switch (regla.t) {
    case 'bool': return typeof v === 'boolean';
    case 'num': return typeof v === 'number' && Number.isFinite(v) && v >= regla.min && v <= regla.max;
    case 'str': return typeof v === 'string' && v.length <= regla.max && !/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/.test(v);
    case 'enum': return regla.v.includes(v);
    case 'icono': return v === 'por_defecto' || ICONOS_TEMA.includes(v);
    case 'color': return colorSeguro(v) !== null;
    case 'url': {
      if (typeof v !== 'string') return false;
      if (v === '') return true;
      const imagen = /logo|fondo/.test(ruta) && /imagen|url$/.test(ruta);
      return (imagen ? imagenSegura(v) : enlaceSeguro(v)) !== null;
    }
    default: return false;
  }
}

const listaDe = (v, max) => (Array.isArray(v) ? v.slice(0, max) : null);

/* El defecto de UN elemento de una lista de objetos, armado desde las reglas
   `ruta[].clave` (y `ruta[].obj.clave`) del esquema generado. */
function defectoDeItem(ruta) {
  const pref = `${ruta}[].`;
  const out = {};
  for (const [k, regla] of Object.entries(REGLAS)) {
    if (!k.startsWith(pref)) continue;
    const partes = k.slice(pref.length).split('.');
    let o = out;
    for (const p of partes.slice(0, -1)) o = (o[p] ||= {});
    o[partes[partes.length - 1]] = Array.isArray(regla.def) ? [...regla.def] : (regla.def ?? null);
  }
  return out;
}

/* Recorre el defecto y toma de `guardado` lo que encaja. */
function sanear(defecto, guardado, ruta) {
  const out = {};
  for (const [k, def] of Object.entries(defecto)) {
    const r = ruta ? `${ruta}.${k}` : k;
    const v = esObjeto(guardado) ? guardado[k] : undefined;
    const regla = REGLAS[r];

    if (esObjeto(def)) { out[k] = sanear(def, v, r); continue; }

    if (r === 'version') { out[k] = VERSION_TEMA; continue; }

    if (regla?.t === 'list') {
      const items = listaDe(v, regla.max);
      if (!items) { out[k] = def; continue; }
      const saneados = items.map(it => sanear(defectoDeItem(r), it, `${r}[]`));
      /* Los enlaces de la barra sin texto o sin destino seguro no se pintan. */
      out[k] = r === 'navbar.enlaces'
        ? saneados.filter(it => it.texto.trim() && it.url.trim() && enlaceSeguro(it.url))
        : saneados;
      continue;
    }
    if (regla?.t === 'ids') {
      out[k] = Array.isArray(v) ? v.filter(x => typeof x === 'string' && /^[\w-]{1,64}$/.test(x)).slice(0, regla.max) : def;
      continue;
    }
    if (regla?.t === 'colorlist') {
      out[k] = Array.isArray(v) && v.length >= regla.min && v.length <= regla.max && v.every(c => colorSeguro(c))
        ? v.map(c => colorSeguro(c)) : def;
      continue;
    }
    if (regla?.t === 'orden') {
      out[k] = Array.isArray(v) && v.every(x => regla.v.includes(x)) && new Set(v).size === v.length ? v : def;
      continue;
    }
    if (regla && v !== undefined && v !== null && valorValido(regla, v, r)) {
      out[k] = regla.t === 'color' ? colorSeguro(v) : regla.t === 'url' && v ? (/logo|fondo/.test(r) && /imagen|url$/.test(r) ? imagenSegura(v) : enlaceSeguro(v)) : v;
    } else out[k] = def;
  }
  return out;
}

/* Los ajustes de la barra de ANTES del tema (`eventos.navbar`): siguen
   mandando donde el tema no dice nada, para que un evento ya configurado no
   cambie de aspecto. */
function baseConLegado(navbarLegado) {
  const base = structuredClone(TEMA_DEFECTO);
  const n = esObjeto(navbarLegado) ? navbarLegado : {};
  const nav = base.navbar;
  if (n.mostrar_explorar === false) nav.explorar.visible = false;
  if (n.mostrar_compartir === false) nav.compartir.visible = false;
  if (n.alineacion === 'left') nav.distribucion = 'inicio';
  if (n.alineacion === 'right') nav.distribucion = 'fin';
  if (Array.isArray(n.enlaces) && n.enlaces.length) {
    nav.enlaces = n.enlaces.filter(e => e && e.label).slice(0, 8)
      .map(e => ({ texto: String(e.label), url: String(e.url || ''), icono: 'ninguno', nueva_pestana: /^https?:/i.test(e.url || '') }));
  }
  if (esObjeto(n.secciones)) {
    for (const s of Object.keys(nav.secciones)) {
      if (esObjeto(nav.secciones[s]) && ['auto', 'si', 'no'].includes(n.secciones[s])) nav.secciones[s].modo = n.secciones[s];
    }
  }
  return base;
}

/* Mezcla (objetos por clave, listas enteras) para que lo guardado pise al legado. */
function mezclar(base, extra) {
  if (!esObjeto(base) || !esObjeto(extra)) return extra === undefined ? base : extra;
  const out = { ...base };
  for (const [k, v] of Object.entries(extra)) out[k] = esObjeto(v) && esObjeto(base[k]) ? mezclar(base[k], v) : v;
  return out;
}

export function resolverTema(guardado, navbarLegado) {
  const base = baseConLegado(navbarLegado);
  /* Lo guardado se sanea contra el defecto (los valores malos desaparecen) y
     luego se mezcla sobre la base; pero sólo cuentan las claves que el tema
     trae de verdad, no las que sanear rellenó con el defecto. */
  const g = esObjeto(guardado) ? guardado : {};
  const presentes = soloPresentes(sanear(TEMA_DEFECTO, g, ''), g);
  return mezclar(base, presentes);
}

function soloPresentes(saneado, original) {
  if (!esObjeto(original)) return undefined;
  const out = {};
  for (const [k, v] of Object.entries(saneado)) {
    if (!(k in original) || original[k] === null || original[k] === undefined) continue;
    if (esObjeto(v)) {
      const sub = soloPresentes(v, original[k]);
      if (sub && Object.keys(sub).length) out[k] = sub;
    } else out[k] = v;
  }
  return out;
}

/* El tema de un evento tal como llega de la API: `page_json.tema` + el navbar
   de antes. `borrador` lo pasa la vista previa del dueño. */
export function temaDe(evento, borrador) {
  const pj = evento?.page_json;
  return resolverTema(borrador ?? pj?.tema, pj?.navbar ?? evento?.navbar);
}

/* ── De valores a clases y estilos ──────────────────────────────────────── */

export const FORMA_BOTON = { pildora: 'rounded-full', redondeado: 'rounded-xl', cuadrado: 'rounded-md' };
export const FORMA_LOGO = { circulo: 'rounded-full object-cover', redondeado: 'rounded-2xl object-cover', cuadrado: 'rounded-none object-cover', libre: 'rounded-none object-contain' };
export const DISTRIBUCION = { entre: 'justify-between', inicio: 'justify-start', centro: 'justify-center', fin: 'justify-end' };
export const ALINEA_TEXTO = { izquierda: 'text-left', centro: 'text-center', derecha: 'text-right' };
export const ALINEA_FLEX = { izquierda: 'justify-start', centro: 'justify-center', derecha: 'justify-end' };

const RADIO_PX = { ninguno: '0px', sm: '6px', md: '12px', lg: '18px', xl: '26px' };
export const radioDe = (r) => RADIO_PX[r] ?? RADIO_PX.xl;

const mezcla = (c, pct) => `color-mix(in srgb, ${c} ${Math.round(pct * 100)}%, transparent)`;

/* Estilo de la barra de salidas según `navbar.estilo` y `navbar.colores`. */
export function estiloBarra(nav) {
  const c = nav.colores;
  const borde = c.borde || 'color-mix(in srgb, var(--brand-primary, #C9A227) 20%, transparent)';
  const base = { borderBottom: `1px solid ${borde}` };
  const fondo = c.fondo;
  switch (nav.estilo) {
    case 'solida': return { clase: 'bg-bg', estilo: { ...base, ...(fondo ? { background: fondo } : {}) } };
    case 'transparente': return { clase: '', estilo: { borderBottom: c.borde ? `1px solid ${c.borde}` : 'none', ...(fondo ? { background: fondo } : {}) } };
    case 'linea': return { clase: '', estilo: { ...base, ...(fondo ? { background: fondo } : {}) } };
    default: return {
      clase: fondo ? 'backdrop-blur-md' : 'bg-gradient-to-b from-bg via-bg/90 to-bg/0 backdrop-blur-md',
      estilo: { ...base, ...(fondo ? { background: fondo } : {}) },
    };
  }
}

export function estiloBoton(nav, activo = false) {
  const c = nav.colores;
  const s = {};
  if (c.texto) s.color = c.texto;
  if (c.borde) s.borderColor = c.borde;
  if (activo && c.activo) s.background = c.activo;
  return s;
}

/* El fondo de la página: lo que va en `style` del contenedor. `undefined` =
   dejar el de la marca. */
export function estiloFondo(fondo) {
  if (!fondo) return undefined;
  const capas = [];
  const p = fondo.patron;
  if (p && p.tipo !== 'ninguno') {
    const c = mezcla(p.color, p.opacidad);
    const t = `${p.tamano}px`;
    if (p.tipo === 'puntos') capas.push({ img: `radial-gradient(${c} 1.2px, transparent 1.7px)`, size: `${t} ${t}` });
    else if (p.tipo === 'rejilla') {
      capas.push({ img: `linear-gradient(${c} 1px, transparent 1px)`, size: `${t} ${t}` });
      capas.push({ img: `linear-gradient(90deg, ${c} 1px, transparent 1px)`, size: `${t} ${t}` });
    } else if (p.tipo === 'lineas') capas.push({ img: `repeating-linear-gradient(0deg, ${c} 0 1px, transparent 1px ${t})`, size: 'auto' });
    else if (p.tipo === 'diagonal') capas.push({ img: `repeating-linear-gradient(45deg, ${c} 0 1px, transparent 1px ${t})`, size: 'auto' });
  }

  let base = null;
  let sobre = null;
  if (fondo.tipo === 'color') base = { color: fondo.color };
  else if (fondo.tipo === 'degradado') base = { img: `linear-gradient(${fondo.degradado.angulo}deg, ${fondo.degradado.colores.join(', ')})`, color: fondo.degradado.colores[0] };
  else if (fondo.tipo === 'imagen' && fondo.imagen.url) {
    const i = fondo.imagen;
    const url = `url("${i.url}")`;
    sobre = i.oscurecer > 0 ? `linear-gradient(rgba(0,0,0,${i.oscurecer}), rgba(0,0,0,${i.oscurecer}))` : null;
    base = {
      img: url,
      size: i.ajuste === 'mosaico' ? 'auto' : i.ajuste === 'contener' ? 'contain' : 'cover',
      repeat: i.ajuste === 'mosaico' ? 'repeat' : 'no-repeat',
      pos: { centro: 'center', arriba: 'top', abajo: 'bottom', izquierda: 'left', derecha: 'right' }[i.posicion] || 'center',
      fixed: i.fija,
      color: '#000',
    };
  }
  if (!base && !capas.length) return undefined;

  /* Orden de pintado (de arriba a abajo): patrón, velo, imagen/degradado. */
  const imgs = []; const sizes = []; const repeats = []; const poss = []; const atts = [];
  for (const c of capas) { imgs.push(c.img); sizes.push(c.size); repeats.push('repeat'); poss.push('0 0'); atts.push('scroll'); }
  if (sobre) { imgs.push(sobre); sizes.push('auto'); repeats.push('no-repeat'); poss.push('center'); atts.push(base?.fixed ? 'fixed' : 'scroll'); }
  if (base?.img) { imgs.push(base.img); sizes.push(base.size || 'auto'); repeats.push(base.repeat || 'no-repeat'); poss.push(base.pos || 'center'); atts.push(base.fixed ? 'fixed' : 'scroll'); }
  const estilo = {};
  if (imgs.length) {
    estilo.backgroundImage = imgs.join(', ');
    estilo.backgroundSize = sizes.join(', ');
    estilo.backgroundRepeat = repeats.join(', ');
    estilo.backgroundPosition = poss.join(', ');
    estilo.backgroundAttachment = atts.join(', ');
  }
  /* `background` de la marca lleva color y todo: lo pisamos entero. */
  estilo.backgroundColor = base?.color || (fondo.tipo === 'marca' ? undefined : fondo.color);
  if (estilo.backgroundColor === undefined) delete estilo.backgroundColor;
  return estilo;
}

/* Animación de una sección. `indice` escalona; `propia` es el `_anim` del
   bloque (manda sobre el tema). */
const CLASE_ANIM = {
  aparecer: 'gk-anim-fade', subir: 'gk-anim-up', bajar: 'gk-anim-down', zoom: 'gk-anim-zoom', izq: 'gk-anim-left',
  der: 'gk-anim-right', rebote: 'gk-anim-bounce', girar: 'gk-anim-rotate', voltear: 'gk-anim-flip', desenfoque: 'gk-anim-blur',
};
export const CLASE_ANIM_PROPIA = CLASE_ANIM;

export function animacionDe(tema, indice = 0) {
  const a = tema.animaciones;
  const sin = { clase: '', estilo: undefined, revelar: false, activa: false };
  if (!a.activas || a.entrada === 'ninguna') return sin;
  const clase = a.entrada === 'predeterminada' ? 'animate-[fadeUp_0.4s_ease_both]' : (CLASE_ANIM[a.entrada] || 'animate-[fadeUp_0.4s_ease_both]');
  const estilo = { animationDuration: `${a.duracion}s` };
  if (a.escalonado > 0) estilo.animationDelay = `${Math.min(indice * a.escalonado, 3)}s`;
  return {
    clase: `${a.al_scroll ? 'gk-revelar ' : ''}${a.respetar_movimiento_reducido ? 'gk-respeta-movimiento ' : ''}${clase}`.trim(),
    estilo, revelar: a.al_scroll, activa: true,
  };
}

/* Tarjetas de boletas. */
export const ESTILO_TARJETA = {
  predeterminada: 'border border-border bg-surface/50',
  plana: 'border border-transparent bg-surface-2/60',
  borde: 'border-2 border-border-2 bg-transparent',
  elevada: 'border border-border bg-surface shadow-xl shadow-black/30',
  cristal: 'border border-white/15 bg-white/5 backdrop-blur-md',
};
export const ESTILO_CONTENEDOR = {
  predeterminada: 'border border-border-2 bg-surface/60',
  plana: 'border border-transparent bg-surface/40',
  borde: 'border-2 border-border-2 bg-transparent',
  elevada: 'border border-border-2 bg-surface shadow-2xl shadow-black/30',
  cristal: 'border border-white/15 bg-white/5 backdrop-blur-md',
};

export function claseBotonBoleta(b, paleta) {
  const forma = FORMA_BOTON[b.forma] || FORMA_BOTON.pildora;
  const tipo = {
    marca: 'btn-marca',
    contorno: 'border-2 border-current bg-transparent text-text-1 hover:bg-surface-2',
    suave: 'bg-surface-2 text-text-1 hover:bg-surface-3',
    predeterminado: paleta ? 'btn-marca' : 'bg-text-1 text-bg hover:bg-white',
  }[b.estilo] || 'bg-text-1 text-bg hover:bg-white';
  return `whitespace-nowrap px-4 py-2 ${forma} text-xs font-semibold transition-all disabled:bg-surface-3 disabled:text-text-3 disabled:cursor-not-allowed ${tipo}`;
}
export function estiloBotonBoleta(b) {
  const s = {};
  if (b.color) s.background = b.color;
  if (b.color_texto) s.color = b.color_texto;
  return Object.keys(s).length ? s : undefined;
}

/* ── Lienzo total: tipografía, disposición, compra y espacio ────────────── */

/* Atributos que el CSS de index.css traduce a pilas de fuentes (`[data-ft]`,
   `[data-fx]`, `[data-pt]`): ninguna cadena del tema llega a una propiedad CSS. */
export function atributosLienzo(tema) {
  const t = tema.tipografia;
  return {
    'data-lienzo': '',
    'data-ft': t.titulos,
    'data-fx': t.texto,
    'data-pt': t.peso_titulos,
    ...(t.mayusculas_titulos ? { 'data-mayus': '' } : {}),
  };
}
/* `zoom` escala TAMBIÉN los `rem` de Tailwind, que un `font-size` no alcanza. */
export function estiloLienzo(tema) {
  const e = tema.tipografia.escala;
  return e && e !== 1 ? { zoom: e } : undefined;
}

export const ANCHO_BLOQUE = { angosto: 'max-w-2xl mx-auto', normal: 'max-w-4xl mx-auto', ancho: 'max-w-6xl mx-auto', completo: '' };
export const ESPACIADO = { compacto: 'space-y-4', normal: 'space-y-8', amplio: 'space-y-14' };

/* Orden y ocultación de bloques. La compra (`tickets`) NUNCA se oculta: es la
   única puerta de entrada al evento. Los tipos que el tema nombra van primero,
   en su orden; el resto conserva el suyo y va después. */
export function ordenarBloques(bloques, disposicion) {
  const lista = Array.isArray(bloques) ? bloques : [];
  const ocultos = new Set((disposicion?.ocultar_bloques || []).filter(t => t !== 'tickets'));
  const visibles = lista.filter(b => b && !ocultos.has(b.type));
  const orden = disposicion?.orden_bloques || [];
  if (!orden.length) return visibles;
  const rango = (b) => { const i = orden.indexOf(b.type); return i < 0 ? orden.length : i; };
  return visibles.map((b, i) => ({ b, i })).sort((x, y) => rango(x.b) - rango(y.b) || x.i - y.i).map(x => x.b);
}

/* Texto legible (blanco o casi negro) sobre un color de acento hex/rgb. */
export function textoSobre(c) {
  const s = String(c || '').trim();
  let r; let g; let b;
  const h = /^#([0-9a-f]{3}|[0-9a-f]{6})/i.exec(s);
  if (h) {
    const x = h[1].length === 3 ? h[1].split('').map(d => d + d).join('') : h[1];
    [r, g, b] = [0, 2, 4].map(i => parseInt(x.slice(i, i + 2), 16));
  } else {
    const f = /^rgba?\(\s*(\d+)[\s,]+(\d+)[\s,]+(\d+)/i.exec(s);
    if (!f) return '#FFFFFF';
    [r, g, b] = [Number(f[1]), Number(f[2]), Number(f[3])];
  }
  return (0.299 * r + 0.587 * g + 0.114 * b) > 150 ? '#15171C' : '#FFFFFF';
}

/* La tarjeta de UNA boleta: colores propios del tema (`boletas.tarjeta.colores`). */
export function estiloTarjetaBoleta(c) {
  const s = {};
  if (!c) return s;
  if (c.fondo) s.background = c.fondo;
  if (c.texto) s.color = c.texto;
  if (c.borde) s.borderColor = c.borde;
  return s;
}

/* El formulario de compra (modal): clases y estilo del recuadro. */
export const ESTILO_MODAL = {
  predeterminado: 'border-border-2 bg-surface',
  plano: 'border-transparent bg-surface',
  cristal: 'border-white/15 bg-white/10 backdrop-blur-xl',
  elevado: 'border-border-2 bg-surface shadow-[0_30px_80px_rgba(0,0,0,0.6)]',
};
export const ANCHO_COMPRA = { angosto: 'sm:max-w-md', ancho: 'sm:max-w-5xl' };
export function estiloCompra(c) {
  if (!c) return undefined;
  const s = {};
  if (c.fondo) s.background = c.fondo;
  if (c.texto) s.color = c.texto;
  if (c.borde) s.borderColor = c.borde;
  if (c.radio && c.radio !== 'xl') s.borderRadius = radioDe(c.radio);
  if (c.colores?.fondo) s.background = c.colores.fondo;
  if (c.colores?.texto) s.color = c.colores.texto;
  if (c.colores?.borde) s.borderColor = c.colores.borde;
  if (c.colores?.acento) { s['--brand-boton'] = c.colores.acento; s['--brand-boton-texto'] = textoSobre(c.colores.acento); }
  if (c.colores?.boton_texto) s['--brand-boton-texto'] = c.colores.boton_texto;
  /* Con texto propio, los grises de GESTEK de dentro del modal pasan a ese
     color (ver `[data-compra-texto]` en index.css): si no, en un fondo claro
     los rótulos quedan gris claro sobre crema y no se leen. */
  /* Sin texto propio pero con fondo propio, el texto es el que se lee sobre
     ese fondo: un modal crema con los grises claros del tema oscuro de GESTEK
     no se leía (rótulos, «¿Ya te registraste?», la confirmación). */
  const textoModal = c.colores?.texto || (c.colores?.fondo && /^#|^rgb/i.test(c.colores.fondo) ? textoSobre(c.colores.fondo) : null);
  if (textoModal) s['--compra-texto'] = textoModal;
  return Object.keys(s).length ? s : undefined;
}

/* El formulario de UNA boleta: `compra` (todo el evento) con encima el
   `formulario` del diseño que la nombra en `boletas.disenos[].tipos`. Lo que el
   diseño deja en null o `heredar` sale de `compra`. Los campos y su validación
   no se tocan: son del evento (invariante). */
export function formularioDeBoleta(tema, tipoId) {
  const base = tema?.compra || null;
  const d = (tema?.boletas?.disenos || []).find(x => Array.isArray(x?.tipos) && x.tipos.includes(String(tipoId)));
  const f = d?.formulario;
  if (!f || typeof f !== 'object') return base;
  const r = { ...(base || {}), colores: { ...(base?.colores || {}) } };
  for (const [k, v] of Object.entries(f)) {
    if (k === 'colores' || v == null || v === '' || v === 'heredar') continue;
    r[k] = v;
  }
  for (const [k, v] of Object.entries(f.colores || {})) if (v) r.colores[k] = v;
  return r;
}

/* La cabecera del formulario (nombre y precio). `null` = la de siempre: la
   decide quien llama (la franja de la escarapela, si la hay). */
export function cabeceraFormulario(c) {
  const tipo = c?.cabecera || 'auto';
  if (tipo === 'auto') return null;
  const col = c.colores || {};
  if (tipo === 'ninguna') return { franja: false, style: col.cabecera_texto ? { color: col.cabecera_texto } : undefined };
  const img = tipo === 'imagen' ? imagenSegura(c.cabecera_imagen) : null;
  const fondo = col.cabecera || col.acento || 'var(--brand-boton, #4f46e5)';
  let background;
  if (img) background = `linear-gradient(rgba(0,0,0,.5), rgba(0,0,0,.55)), url("${img}") center / cover no-repeat`;
  else if (tipo === 'degradado') background = `linear-gradient(135deg, ${fondo} 0%, ${col.cabecera_fin || (col.cabecera ? col.acento : null) || fondo} 100%)`;
  else background = fondo;
  const texto = col.cabecera_texto || (img ? '#FFFFFF' : (/^#|^rgb/i.test(fondo) ? textoSobre(fondo) : '#FFFFFF'));
  return { franja: true, style: { background, color: texto } };
}

/* Los campos del formulario: data-atributos y variables que lee index.css
   (`.grid-form[data-campos]`). Sólo se pone lo que el tema dice. */
export function camposFormulario(c) {
  const col = c?.colores || {};
  const attrs = {};
  const style = {};
  /* El botón del tema manda sobre el de la escarapela, que el formulario pone
     en su propio estilo (varsDeMarca): por eso se repite aquí y no sólo en el
     recuadro del modal. */
  if (col.acento) { style['--brand-boton'] = col.acento; style['--brand-boton-texto'] = col.boton_texto || textoSobre(col.acento); }
  else if (col.boton_texto) style['--brand-boton-texto'] = col.boton_texto;
  if (c?.campos && c.campos !== 'relleno') attrs['data-campos'] = c.campos;
  if (col.campo_fondo) { attrs['data-cf'] = ''; style['--campo-fondo'] = col.campo_fondo; }
  if (col.campo_texto) { attrs['data-ct'] = ''; style['--campo-texto'] = col.campo_texto; }
  if (col.campo_borde) { attrs['data-cb'] = ''; style['--campo-borde'] = col.campo_borde; }
  return { attrs, style };
}

/* Las sesiones del Espacio del evento. */
export function estiloEspacio(e) {
  const c = e?.colores || {};
  const s = {};
  if (c.fondo) s.background = c.fondo;
  if (c.texto) s.color = c.texto;
  if (c.borde) s.borderColor = c.borde;
  if (e && e.radio) s.borderRadius = radioDe(e.radio);
  if (c.acento) s['--gk-acento'] = c.acento;
  /* El título y los textos de cada sesión llevan clases de color de GESTEK
     (text-text-1/2/3): sin esto ignoraban el color del tema y en un fondo
     claro quedaban casi invisibles. Ver `[data-espacio-texto]` en index.css. */
  if (c.texto) s['--esp-texto'] = c.texto;
  return s;
}
