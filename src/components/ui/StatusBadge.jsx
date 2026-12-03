/* Badge de estado con color SEMÁNTICO, icono y texto (UI-16).

   Seis tonos y nada más: info, progreso, ok, alerta, error y neutro. Cada uno
   tiene fondo, borde y texto propios (index.css, `--estado-*`) y su texto
   pasa AA sobre su fondo en claro y en oscuro. El icono hace que no dependa
   sólo del color: «Cancelado» y «Pendiente» se confundían en el móvil.

   <StatusBadge tono="ok">Pagado</StatusBadge>
   <StatusBadge tono="alerta" icono={false}>3 por revisar</StatusBadge>
   <EstadoEventoBadge estado="en_curso" /> */

export const TONOS = ['info', 'progreso', 'ok', 'alerta', 'error', 'neutro'];

const ICONOS = {
  info    : <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></>,
  progreso: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  ok      : <><circle cx="12" cy="12" r="9" /><path d="m8 12.5 2.8 2.8L16 10" /></>,
  alerta  : <><path d="M12 4.5 2.8 20h18.4L12 4.5Z" /><path d="M12 10v4M12 17h.01" /></>,
  error   : <><circle cx="12" cy="12" r="9" /><path d="m9 9 6 6M15 9l-6 6" /></>,
  neutro  : <><circle cx="12" cy="12" r="9" /><path d="M8 12h8" /></>,
};

export function IconoEstado({ tono, className = 'w-3.5 h-3.5' }) {
  return (
    <svg className={`shrink-0 ${className}`} viewBox="0 0 24 24" fill="none" stroke="currentColor"
         strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {ICONOS[tono] || ICONOS.neutro}
    </svg>
  );
}

export default function StatusBadge({ tono = 'neutro', icono = true, children, className = '', title }) {
  const t = TONOS.includes(tono) ? tono : 'neutro';
  return (
    <span
      title={title}
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-xs font-semibold leading-5 whitespace-nowrap shrink-0 estado-${t} ${className}`}
    >
      {icono && <IconoEstado tono={t} />}
      {children}
    </span>
  );
}

/* Estado de un evento → tono y texto. Una sola tabla para toda la app. */
export const ESTADOS_EVENTO = {
  borrador     : { tono: 'alerta',   texto: 'Borrador' },
  configuracion: { tono: 'info',     texto: 'Configuración' },
  publicado    : { tono: 'ok',       texto: 'Publicado' },
  en_curso     : { tono: 'progreso', texto: 'En curso' },
  finalizado   : { tono: 'neutro',   texto: 'Finalizado' },
  cerrado      : { tono: 'neutro',   texto: 'Cerrado' },
  archivado    : { tono: 'neutro',   texto: 'Archivado' },
  cancelado    : { tono: 'error',    texto: 'Cancelado' },
};

export function EstadoEventoBadge({ estado, className }) {
  const m = ESTADOS_EVENTO[estado] || { tono: 'neutro', texto: estado || 'Sin estado' };
  return <StatusBadge tono={m.tono} className={className}>{m.texto}</StatusBadge>;
}
