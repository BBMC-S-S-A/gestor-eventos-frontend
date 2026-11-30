import { hmLocal, ymdLocal } from './fechaLocal.js';

const porZona = new Map();

function formato(zona) {
  if (!zona) return null;
  if (!porZona.has(zona)) {
    try {
      porZona.set(zona, new Intl.DateTimeFormat('en-GB', {
        timeZone: zona, year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
      }));
    } catch {
      porZona.set(zona, null);
    }
  }
  return porZona.get(zona);
}

export function fechaHoraEnZona(instant, zona) {
  if (!instant) return '';
  const fecha = new Date(instant);
  if (!Number.isFinite(fecha.getTime())) return '';
  const reloj = formato(zona);
  if (!reloj) return `${ymdLocal(fecha)}T${hmLocal(fecha)}`;
  const partes = Object.fromEntries(reloj.formatToParts(fecha).map(({ type, value }) => [type, value]));
  return `${partes.year}-${partes.month}-${partes.day}T${partes.hour}:${partes.minute}`;
}

/* Un horario repetido conserva el instante original cuando se edita. Al crear
   en esa franja se usa la primera ocurrencia. Un salto sin esa hora es inválido. */
export function instanteDeAgenda(valor, zona, original) {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(valor)) return null;
  if (original && fechaHoraEnZona(original, zona) === valor) return original;
  const utc = Date.parse(valor + 'Z');
  if (!Number.isFinite(utc)) return null;

  if (!formato(zona)) {
    const local = new Date(valor);
    return fechaHoraEnZona(local, zona) === valor ? local.toISOString() : null;
  }

  const DIA = 86_400_000;
  const candidatos = [utc - DIA, utc, utc + DIA].map(muestra => {
    const local = Date.parse(fechaHoraEnZona(muestra, zona) + 'Z');
    return utc - (local - muestra);
  }).filter(instante => fechaHoraEnZona(instante, zona) === valor);
  return candidatos.length ? new Date(Math.min(...candidatos)).toISOString() : null;
}

export const diaDeAgenda = (instant, zona) => fechaHoraEnZona(instant, zona).slice(0, 10);
export const horaDeAgenda = (instant, zona) => {
  const hora = fechaHoraEnZona(instant, zona).slice(11, 13);
  return hora ? Number(hora) : NaN;
};

export const horaCorta = (instant, zona) => instant ? new Date(instant).toLocaleTimeString('es-CO', {
  hour: '2-digit', minute: '2-digit', timeZone: formato(zona)?.resolvedOptions().timeZone,
}) : '';

export const fechaLarga = (instant, zona) => new Date(instant).toLocaleDateString('es-CO', {
  weekday: 'long', day: '2-digit', month: 'long', year: 'numeric',
  timeZone: formato(zona)?.resolvedOptions().timeZone,
});
