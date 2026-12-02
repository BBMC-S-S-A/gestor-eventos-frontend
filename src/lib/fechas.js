/* GESTEK — Fechas en la hora DEL EVENTO, no en la de quien mira (P03).

   `toLocaleString()` a secas usa la zona del navegador. Un concierto a las
   20:00 de Bogotá aparecía como «21 de diciembre, 01:00 a. m.» en un teléfono
   en UTC: un turista, un móvil configurado en otro país o un servidor de
   capturas. La boleta dice una hora y la puerta abre a otra.

   Todo lo que muestra la fecha de un evento pasa por aquí con la zona del
   evento (`evento.timezone`) y, si no la tiene, la de Colombia. El segundo
   argumento acepta el evento entero o la zona en texto, para que nadie tenga
   que acordarse de qué campo lleva la zona.

   Nunca lanza: una fecha vacía o rota da '—' (SIN_DATO, el mismo respaldo
   que lib/formato), no «Invalid Date». Como en lib/formato, el respaldo se
   cambia con la opción `{ respaldo }` en el último argumento:
   fmtFecha(x, ev, { respaldo: 'Por definir' }). Por compatibilidad también
   se acepta el texto a secas. `diaEvento` es una clave para agrupar, no un
   texto, y sigue dando '' cuando no hay fecha. */

import { SIN_DATO } from './formato.js';

export const ZONA_POR_DEFECTO = 'America/Bogota';
const LOCALE = 'es-CO';

const zonasConocidas = new Map();
function esZonaValida(zona) {
  if (!zonasConocidas.has(zona)) {
    try {
      new Intl.DateTimeFormat('en', { timeZone: zona });
      zonasConocidas.set(zona, true);
    } catch {
      zonasConocidas.set(zona, false);
    }
  }
  return zonasConocidas.get(zona);
}

/* La zona con la que se muestra un evento. Acepta el evento, la zona en
   texto o nada. Una zona que el navegador no conoce cae a la de Colombia. */
export function zonaDe(eventoOZona) {
  const zona = typeof eventoOZona === 'string'
    ? eventoOZona
    : eventoOZona?.timezone || eventoOZona?.zona_horaria || eventoOZona?.tz;
  return zona && esZonaValida(zona) ? zona : ZONA_POR_DEFECTO;
}

function aFecha(instante) {
  if (instante === null || instante === undefined || instante === '') return null;
  const f = instante instanceof Date ? instante : new Date(instante);
  return Number.isNaN(f.getTime()) ? null : f;
}

// `{ respaldo }` como en lib/formato; un texto suelto también vale.
function respaldoDe(opcion) {
  if (typeof opcion === 'string') return opcion;
  return opcion?.respaldo ?? SIN_DATO;
}

const cache = new Map();
function formateador(zona, opciones) {
  const clave = zona + JSON.stringify(opciones);
  if (!cache.has(clave)) cache.set(clave, new Intl.DateTimeFormat(LOCALE, { ...opciones, timeZone: zona }));
  return cache.get(clave);
}

/* Formato libre: las mismas opciones de Intl.DateTimeFormat. */
export function fmtFechaEvento(instante, eventoOZona, opciones = {}, opcionRespaldo) {
  const f = aFecha(instante);
  if (!f) return respaldoDe(opcionRespaldo);
  return formateador(zonaDe(eventoOZona), opciones).format(f);
}

/* «domingo, 20 de diciembre de 2026» */
export const fmtFecha = (instante, ev, respaldo) =>
  fmtFechaEvento(instante, ev, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, respaldo);

/* «20 dic» — para listas y tablas, donde la fecha larga se parte en dos
   líneas. Intl da «20 de dic.»; aquí sólo el día y el mes. */
export function fmtFechaCorta(instante, ev, respaldo) {
  const f = aFecha(instante);
  if (!f) return respaldoDe(respaldo);
  const partes = formateador(zonaDe(ev), { day: '2-digit', month: 'short' }).formatToParts(f);
  const p = Object.fromEntries(partes.map(({ type, value }) => [type, value]));
  return `${p.day} ${p.month.replace('.', '')}`;
}

/* «8:00 p. m.» */
export const fmtHora = (instante, ev, respaldo) =>
  fmtFechaEvento(instante, ev, { hour: 'numeric', minute: '2-digit' }, respaldo);

/* «dom, 20 de dic, 8:00 p. m.» */
export const fmtFechaHora = (instante, ev, respaldo) =>
  fmtFechaEvento(instante, ev, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }, respaldo);

/* "2026-12-20" en la zona del evento: para agrupar por día sin que lo de
   después de las 7 p. m. caiga en el día siguiente. */
export function diaEvento(instante, ev) {
  const f = aFecha(instante);
  if (!f) return '';
  const partes = formateador(zonaDe(ev), { year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(f);
  const p = Object.fromEntries(partes.map(({ type, value }) => [type, value]));
  return `${p.year}-${p.month}-${p.day}`;
}

/* Inicio y fin juntos, sin repetir el día cuando es el mismo:
   «dom, 20 de dic, 8:00 p. m. – 11:30 p. m.» o
   «dom, 20 de dic, 8:00 p. m. – lun, 21 de dic, 2:00 a. m.» */
export function fmtRango(inicio, fin, ev, respaldo) {
  const a = aFecha(inicio);
  if (!a) return respaldoDe(respaldo);
  const b = aFecha(fin);
  const desde = fmtFechaHora(a, ev);
  if (!b) return desde;
  const hasta = diaEvento(a, ev) === diaEvento(b, ev) ? fmtHora(b, ev) : fmtFechaHora(b, ev);
  return `${desde} – ${hasta}`;
}

const CIUDADES = { Bogota: 'Bogotá', Mexico: 'México', Panama: 'Panamá', Asuncion: 'Asunción', };

/* Para poner junto a la hora cuando quien mira está en otra zona: «hora de
   Bogotá». Devuelve '' si la zona del evento es la del navegador. */
export function avisoDeZona(ev, zonaNavegador = Intl.DateTimeFormat().resolvedOptions().timeZone) {
  const zona = zonaDe(ev);
  if (zona === zonaNavegador) return '';
  const ciudad = zona.split('/').pop().replace(/_/g, ' ');
  return `hora de ${CIUDADES[ciudad] || ciudad}`;
}
