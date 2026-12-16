/* src/components/ui/GestekEstadoAnimado.jsx
 * Biblioteca viva de 7 micro-animaciones usando 100% los eslabones REALES del logo Gestek (NUDO_PATH):
 *   - cargando   : el logo oficial de Gestek girando limpio sobre su propio eje
 *   - hecho      : los dos eslabones reales del logo se frotan en tensión sin separarse y sale el chulito
 *   - fallo      : empiezan íntegros con el logo real, friccionan con chispas y AMBOS eslabones reales se parten y separan
 *   - cancelado  : los dos eslabones reales del logo se desenganchan y separan suavemente sin romperse
 *   - pdf        : hoja de documento con un sello metálico pequeño del logo real Gestek en la esquina
 *   - conectando : el logo real respira al ritmo de ondas radar saliendo desde el centro
 *   - alerta     : logo real balanceándose en ámbar con señal de aviso */
import { useId } from 'react';
import { NUDO_PATH, NUDO_VIEWBOX, NUDO_TRANSFORM } from '../layout/GestekMark.jsx';

const CENTRO = { transformBox: 'view-box', transformOrigin: '32px 32px' };

/* Descompone NUDO_PATH en sus dos eslabones reales exactos (sin cambiar un solo píxel de la curva oficial) */
function descomponerNudoReal(pathStr) {
  const partes = pathStr.split(/(?=[Mm])/).map((s) => s.trim()).filter(Boolean);
  let sx = 0;
  let sy = 0;
  const absolutas = partes.map((p) => {
    const m = p.match(/^([Mm])\s*(-?\d+)\s+(-?\d+)([\s\S]*)$/);
    if (!m) return p;
    if (m[1] === 'M') {
      sx = Number(m[2]);
      sy = Number(m[3]);
    } else {
      sx += Number(m[2]);
      sy += Number(m[3]);
    }
    return `M${sx} ${sy}${m[4]}`;
  });
  return {
    eslabonA: absolutas[0] || pathStr,
    eslabonB: absolutas.slice(1).join(' ') || pathStr,
  };
}

const { eslabonA: ESLABON_REAL_A, eslabonB: ESLABON_REAL_B } = descomponerNudoReal(NUDO_PATH);

export const ESTADOS_GESTEK_CATALOGO = [
  { id: 'cargando',   label: 'Cargando',     desc: 'El logo oficial de Gestek girando limpio sobre su propio eje' },
  { id: 'hecho',      label: 'Hecho',        desc: 'Los dos eslabones reales del logo se frotan sin separarse y sale el chulito' },
  { id: 'fallo',      label: 'Algo falló',   desc: 'Empiezan unidos, friccionan con chispas y ambos eslabones reales se parten y separan' },
  { id: 'cancelado',  label: 'Cancelado',    desc: 'Los dos eslabones reales se desenganchan y separan suavemente sin fractura' },
  { id: 'pdf',        label: 'PDF guardado', desc: 'Documento con pequeño sello metálico dorado de Gestek en la esquina' },
  { id: 'conectando', label: 'Conectando',   desc: 'Logo oficial respirando mientras salen ondas de sincronización del centro' },
  { id: 'alerta',     label: 'Atención',     desc: 'Logo real en balanceo ámbar con destello de aviso' },
];

export default function GestekEstadoAnimado({
  estado = 'cargando',
  size = 44,
  className = '',
  label,
}) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const aria = label || ESTADOS_GESTEK_CATALOGO.find((e) => e.id === estado)?.label || 'Gestek';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      role="img"
      aria-label={aria}
      className={`shrink-0 overflow-visible ${className}`}
    >
      <defs>
        <linearGradient id={`${uid}-gold`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFE99A" />
          <stop offset="55%" stopColor="#E0B12B" />
          <stop offset="100%" stopColor="#A57B14" />
        </linearGradient>
        <linearGradient id={`${uid}-ok`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6EE2AC" />
          <stop offset="100%" stopColor="#14644E" />
        </linearGradient>
        <linearGradient id={`${uid}-err`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F59B8C" />
          <stop offset="100%" stopColor="#B83B38" />
        </linearGradient>
        {/* Clips diagonales exactos por el centro (32, 32) para fracturar ambos eslabones reales en 4 mitades */}
        <clipPath id={`${uid}-clip-nw`}>
          <polygon points="0,0 64,0 0,64" />
        </clipPath>
        <clipPath id={`${uid}-clip-se`}>
          <polygon points="64,0 64,64 0,64" />
        </clipPath>
        <clipPath id={`${uid}-clip-ne`}>
          <polygon points="0,0 64,0 64,64" />
        </clipPath>
        <clipPath id={`${uid}-clip-sw`}>
          <polygon points="0,0 64,64 0,64" />
        </clipPath>
      </defs>

      {estado === 'cargando' && <EscenaCargando uid={uid} />}
      {estado === 'hecho' && <EscenaHecho uid={uid} />}
      {estado === 'fallo' && <EscenaFallo uid={uid} />}
      {estado === 'cancelado' && <EscenaCancelado />}
      {estado === 'pdf' && <EscenaPdf />}
      {estado === 'conectando' && <EscenaConectando uid={uid} />}
      {estado === 'alerta' && <EscenaAlerta />}
    </svg>
  );
}

/* Trazo oficial completo o de un solo eslabón real, incrustado a tamaño exacto */
function TrazoNudo({ d = NUDO_PATH, x = 10, y = 10, size = 44, fill }) {
  return (
    <svg x={x} y={y} width={size} height={size} viewBox={NUDO_VIEWBOX}>
      <g transform={NUDO_TRANSFORM} fill={fill}>
        <path d={d} />
      </g>
    </svg>
  );
}

function EscenaCargando({ uid }) {
  return (
    <g style={CENTRO} className="gk-logo-spin">
      <TrazoNudo d={NUDO_PATH} x={10} y={10} size={44} fill={`url(#${uid}-gold)`} />
    </g>
  );
}

/* Los dos eslabones REALES del logo se frotan con fuerza sin separarse y sale el chulito */
function EscenaHecho({ uid }) {
  return (
    <g>
      <circle cx="32" cy="32" r="22" stroke="#39D38C" strokeWidth="2.2" fill="none" style={CENTRO} className="gk-link-radar" />
      <g style={CENTRO} className="gk-link-rub-a">
        <TrazoNudo d={ESLABON_REAL_A} x={10} y={10} size={44} fill={`url(#${uid}-gold)`} />
      </g>
      <g style={CENTRO} className="gk-link-rub-b">
        <TrazoNudo d={ESLABON_REAL_B} x={10} y={10} size={44} fill={`url(#${uid}-ok)`} />
      </g>
      <g style={CENTRO} className="gk-check-appear">
        <circle cx="32" cy="32" r="10.5" fill="#14644E" stroke="#FFDB65" strokeWidth="1.6" />
        <path d="M27.4 32.3 L30.6 35.5 L37.1 28.8" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </g>
  );
}

/* Empiezan 100% íntegros (logo real) -> friccionan con chispas -> AMBOS eslabones reales se parten en dos y se separan */
function EscenaFallo({ uid }) {
  return (
    <g>
      {/* Fase 1 (0–42%): ambos eslabones reales completamente íntegros vibrando en fricción */}
      <g className="gk-link-fail-intact">
        <g style={CENTRO} className="gk-link-fail-shake-a">
          <TrazoNudo d={ESLABON_REAL_A} x={10} y={10} size={44} fill={`url(#${uid}-gold)`} />
        </g>
        <g style={CENTRO} className="gk-link-fail-shake-b">
          <TrazoNudo d={ESLABON_REAL_B} x={10} y={10} size={44} fill={`url(#${uid}-err)`} />
        </g>
      </g>

      {/* Fase 2 (43–100%): AMBOS eslabones reales se parten por el centro y salen despedidos */}
      <g className="gk-link-fail-broken">
        {/* Eslabón real A (NW-SE) partido en mitad NW y mitad SE */}
        <g style={CENTRO} className="gk-link-split-nw">
          <g clipPath={`url(#${uid}-clip-nw)`}>
            <TrazoNudo d={ESLABON_REAL_A} x={10} y={10} size={44} fill={`url(#${uid}-err)`} />
          </g>
        </g>
        <g style={CENTRO} className="gk-link-split-se">
          <g clipPath={`url(#${uid}-clip-se)`}>
            <TrazoNudo d={ESLABON_REAL_A} x={10} y={10} size={44} fill={`url(#${uid}-err)`} />
          </g>
        </g>

        {/* Eslabón real B (NE-SW) también partido en mitad NE y mitad SW */}
        <g style={CENTRO} className="gk-link-split-ne">
          <g clipPath={`url(#${uid}-clip-ne)`}>
            <TrazoNudo d={ESLABON_REAL_B} x={10} y={10} size={44} fill="#D9705E" />
          </g>
        </g>
        <g style={CENTRO} className="gk-link-split-sw">
          <g clipPath={`url(#${uid}-clip-sw)`}>
            <TrazoNudo d={ESLABON_REAL_B} x={10} y={10} size={44} fill="#D9705E" />
          </g>
        </g>
      </g>

      {/* Chispas justo en el instante de fractura */}
      <g style={CENTRO} className="gk-link-spark">
        <path d="M32 15 L32 22 M49 32 L42 32 M15 32 L22 32 M32 49 L32 42" stroke="#FFDB65" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    </g>
  );
}

/* Los dos eslabones REALES del logo se desenganchan y separan con calma (sin romperse) */
function EscenaCancelado() {
  return (
    <g>
      <g style={CENTRO} className="gk-link-unhook-a">
        <TrazoNudo d={ESLABON_REAL_A} x={10} y={10} size={44} fill="#8B92A5" />
      </g>
      <g style={CENTRO} className="gk-link-unhook-b">
        <TrazoNudo d={ESLABON_REAL_B} x={10} y={10} size={44} fill="#A8AEBE" />
      </g>
    </g>
  );
}

/* Hoja de documento limpia + pequeño sello metálico dorado de Gestek en la esquina */
function EscenaPdf() {
  return (
    <g>
      <path d="M16 9 H38 L48 19 V54 A4 4 0 0 1 44 58 H16 A4 4 0 0 1 12 54 V13 A4 4 0 0 1 16 9 Z" fill="currentColor" fillOpacity="0.06" stroke="currentColor" strokeOpacity="0.38" strokeWidth="2" />
      <path d="M38 9 V19 H48" stroke="currentColor" strokeOpacity="0.38" strokeWidth="2" strokeLinejoin="round" />
      <path d="M19 25 H39 M19 32 H37 M19 39 H31" stroke="currentColor" strokeOpacity="0.45" strokeWidth="2.2" strokeLinecap="round" />
      <g style={{ transformBox: 'view-box', transformOrigin: '45px 46px' }} className="gk-link-stamp">
        <circle cx="45" cy="46" r="10.5" fill="#14644E" stroke="#FFDB65" strokeWidth="1.8" />
        <TrazoNudo d={NUDO_PATH} x={38.5} y={39.5} size={13} fill="#FFDB65" />
      </g>
    </g>
  );
}

/* Logo real respirando suavemente mientras salen ondas radar desde el centro */
function EscenaConectando({ uid }) {
  return (
    <g>
      <circle cx="32" cy="32" r="20" stroke="#FFDB65" strokeWidth="2" fill="none" style={CENTRO} className="gk-link-radar" />
      <circle cx="32" cy="32" r="20" stroke="#39D38C" strokeWidth="1.6" fill="none" style={{ ...CENTRO, animationDelay: '0.6s' }} className="gk-link-radar" />
      <g style={CENTRO} className="gk-logo-breathe">
        <TrazoNudo d={NUDO_PATH} x={14} y={14} size={36} fill={`url(#${uid}-gold)`} />
      </g>
    </g>
  );
}

function EscenaAlerta() {
  return (
    <g style={CENTRO} className="gk-link-warn">
      <TrazoNudo d={NUDO_PATH} x={11} y={11} size={42} fill="#E89A3D" />
      <circle cx="46" cy="46" r="8.5" fill="#B45309" stroke="#FFE99A" strokeWidth="1.5" />
      <path d="M46 42.2 V46.8 M46 49.5 V49.9" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
    </g>
  );
}
