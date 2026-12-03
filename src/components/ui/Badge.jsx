import StatusBadge, { ESTADOS_EVENTO } from './StatusBadge.jsx';

/* Los badges de siempre, ahora sobre los tonos semánticos (UI-16).

   El estado del evento lleva icono y texto, para no depender del color.
   Modalidad y rol no son estados: van en neutro. Antes «Físico» era dorado,
   «Virtual» dorado más claro e «Híbrido» verde, colores que no querían decir
   nada y que se confundían con «Configuración» y «En curso». */

const MODALIDAD_MAP = {
  fisico    : 'Físico',
  presencial: 'Presencial',
  virtual   : 'Virtual',
  hibrido   : 'Híbrido',
};

const ROL_MAP = {
  admin_global: { tono: 'progreso', label: 'Admin Global' },
  organizador : { tono: 'neutro',   label: 'Organizador'  },
  asistente   : { tono: 'neutro',   label: 'Asistente'    },
};

export function EstadoBadge({ estado }) {
  const m = ESTADOS_EVENTO[estado] || { tono: 'neutro', texto: estado };
  return <StatusBadge tono={m.tono}>{m.texto}</StatusBadge>;
}

export function ModalidadBadge({ modalidad }) {
  if (!modalidad) return null;
  return <StatusBadge tono="neutro" icono={false}>{MODALIDAD_MAP[modalidad] || modalidad}</StatusBadge>;
}

export function RolBadge({ rol }) {
  const m = ROL_MAP[rol] || { tono: 'neutro', label: rol };
  return <StatusBadge tono={m.tono} icono={false}>{m.label}</StatusBadge>;
}
