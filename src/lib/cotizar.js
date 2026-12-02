/* Datos y funciones puras del asistente «Cotiza tu evento» (/cotizar).
   Sin precios: el resultado es una solución y «Solicitar una reunión». */

export const CORREO_COTIZAR = 'gestek02@gmail.com';

export const PREGUNTAS = [
  { id: 'tipo', titulo: '¿Qué tipo de evento es?', opciones: [
    ['feria', 'Feria o expo'], ['congreso', 'Congreso o académico'], ['concierto', 'Concierto o festival'],
    ['corporativo', 'Corporativo'], ['deportivo', 'Deportivo o torneo'], ['otro', 'Otro'] ] },
  { id: 'tamano', titulo: '¿Cuántas personas esperas?', opciones: [
    ['menos100', 'Menos de 100'], ['100-1000', '100 a 1.000'], ['1000-5000', '1.000 a 5.000'], ['5000+', 'Más de 5.000'] ] },
  { id: 'duracion', titulo: '¿Cuánto dura?', opciones: [
    ['1dia', '1 día'], ['2-3dias', '2 a 3 días'], ['mas', 'Más de 3 días'] ] },
  { id: 'cobra', titulo: '¿Cobras entrada?', opciones: [
    ['si', 'Sí'], ['no', 'No'], ['mixto', 'Mixto'] ] },
  { id: 'lugar', titulo: '¿Ya tienes lugar?', opciones: [
    ['si', 'Sí'], ['no', 'Todavía no'] ] },
];

export const PREOCUPACIONES = [
  { id: 'boleteria', texto: 'Boletería y pagos',
    funcion: 'Entradas públicas o privadas y pasarelas de pago',
    como: 'Vendes entradas públicas o por enlace, o invitas por correo, y cobras con las pasarelas de pago que conectes a tu cuenta.' },
  { id: 'filas', texto: 'Filas en la puerta',
    funcion: 'Check-in con QR desde el celular',
    como: 'Cada entrada lleva un QR y tu equipo la valida con la cámara de su celular, en varias puertas a la vez y sin comprar equipos.' },
  { id: 'acreditacion', texto: 'Acreditación y escarapelas',
    funcion: 'Escarapelas con los colores del evento',
    como: 'Genera escarapelas con la marca y los colores de tu evento, listas para imprimir y entregar en la acreditación.' },
  { id: 'agenda', texto: 'Agenda y sub-eventos',
    funcion: 'Agenda con inscripción a sub-eventos',
    como: 'Publicas la agenda y los asistentes se inscriben a charlas, talleres o torneos con cupo propio.' },
  { id: 'comunicacion', texto: 'Comunicación con asistentes',
    funcion: 'Chat, correos y anuncios',
    como: 'Envías correos y anuncios a tus asistentes y mantienes un chat con ellos desde el mismo panel.' },
  { id: 'expositores', texto: 'Expositores y rueda de negocios',
    funcion: 'Stands y rueda de negocios',
    como: 'Gestionas stands y expositores, y organizas la rueda de negocios con citas entre participantes.' },
  { id: 'equipo', texto: 'Equipo y voluntarios',
    funcion: 'Roles y tareas del equipo',
    como: 'Invitas a tu equipo con roles y permisos, les asignas tareas y todos trabajan sobre el mismo evento.' },
  { id: 'web', texto: 'Tu propia página web',
    funcion: 'Página del evento y botón de registro',
    como: 'Tienes una página del evento con editor o hecha con IA, y un botón de registro que puedes pegar en tu propia web.' },
];

const etiqueta = (preg, valor) =>
  (PREGUNTAS.find((p) => p.id === preg)?.opciones.find(([v]) => v === valor) || [])[1] || '';

/* Etiquetas legibles de las respuestas (lo que viaja al backend y al correo). */
export function resumenRespuestas(r) {
  return {
    tipo: etiqueta('tipo', r.tipo),
    tamano: etiqueta('tamano', r.tamano),
    duracion: etiqueta('duracion', r.duracion),
    cobra: etiqueta('cobra', r.cobra),
    lugar: etiqueta('lugar', r.lugar),
    preocupaciones: (r.preocupaciones || [])
      .map((id) => PREOCUPACIONES.find((p) => p.id === id)?.texto).filter(Boolean),
  };
}

export const esGratis = (r) => r.tamano === 'menos100';

export function solucionPara(r) {
  return (r.preocupaciones || []).map((id) => PREOCUPACIONES.find((p) => p.id === id)).filter(Boolean);
}

/* Enlace mailto de respaldo, con el resumen ya escrito. */
export function mailtoCotizar(r, contacto = {}) {
  const x = resumenRespuestas(r);
  const cuerpo = [
    'Hola, quiero solicitar una reunión con GESTEK.', '',
    `Tipo de evento: ${x.tipo}`, `Tamaño: ${x.tamano}`, `Duración: ${x.duracion}`,
    `¿Cobra entrada?: ${x.cobra}`, `¿Ya tiene lugar?: ${x.lugar}`,
    `Le preocupa: ${x.preocupaciones.join(', ') || '—'}`, '',
    `Nombre: ${contacto.nombre || ''}`, `Teléfono: ${contacto.telefono || ''}`,
  ].join('\n');
  return `mailto:${CORREO_COTIZAR}?subject=${encodeURIComponent('Solicitud de reunión: cotizar evento')}&body=${encodeURIComponent(cuerpo)}`;
}
