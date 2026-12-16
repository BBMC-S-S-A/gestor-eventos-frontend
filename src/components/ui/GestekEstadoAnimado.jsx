/* src/components/ui/GestekEstadoAnimado.jsx
 * Biblioteca viva de 7 micro-animaciones fieles al trazado y proporciones reales del logo Gestek:
 *   - cargando   : el logo real de Gestek girando limpio sobre su propio eje
 *   - hecho      : los dos eslabones finos se frotan en tensión sin separarse y aparece el chulito
 *   - fallo      : empiezan íntegros, tiran con fricción, saltan chispas y AMBOS eslabones se dañan y separan
 *   - cancelado  : los dos eslabones estilizados se desenganchan y separan con calma (sin romperse)
 *   - pdf        : hoja de documento con un sello metálico pequeño del logo real Gestek en la esquina
 *   - conectando : ondas radar doradas/esmeralda saliendo desde el logo real Gestek
 *   - alerta     : logo real balanceándose en ámbar con señal de aviso */
import { NUDO_PATH, NUDO_VIEWBOX, NUDO_TRANSFORM } from '../layout/GestekMark.jsx';

const CENTRO = { transformBox: 'view-box', transformOrigin: '32px 32px' };

export const ESTADOS_GESTEK_CATALOGO = [
  { id: 'cargando',   label: 'Cargando',     desc: 'El logo oficial de Gestek girando limpio sobre su propio eje' },
  { id: 'hecho',      label: 'Hecho',        desc: 'Los dos eslabones se frotan con fuerza sin separarse y sale el chulito' },
  { id: 'fallo',      label: 'Algo falló',   desc: 'Empiezan unidos, friccionan con chispas y ambos eslabones se rompen y separan' },
  { id: 'cancelado',  label: 'Cancelado',    desc: 'Desenganche limpio y separación controlada sin fractura' },
  { id: 'pdf',        label: 'PDF guardado', desc: 'Documento con pequeño sello metálico dorado de Gestek en la esquina' },
  { id: 'conectando', label: 'Conectando',   desc: 'Ondas de sincronización saliendo desde el logo (QR, NFC, en vivo)' },
  { id: 'alerta',     label: 'Atención',     desc: 'Logo en balanceo ámbar con destello de aviso' },
];

export default function GestekEstadoAnimado({
  estado = 'cargando',
  size = 44,
  className = '',
  label,
}) {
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
        <linearGradient id="gk-st-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFE99A" />
          <stop offset="55%" stopColor="#E0B12B" />
          <stop offset="100%" stopColor="#A57B14" />
        </linearGradient>
        <linearGradient id="gk-st-ok" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6EE2AC" />
          <stop offset="100%" stopColor="#14644E" />
        </linearGradient>
        <linearGradient id="gk-st-err" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F59B8C" />
          <stop offset="100%" stopColor="#B83B38" />
        </linearGradient>
      </defs>

      {estado === 'cargando' && <EscenaCargando />}
      {estado === 'hecho' && <EscenaHecho />}
      {estado === 'fallo' && <EscenaFallo />}
      {estado === 'cancelado' && <EscenaCancelado />}
      {estado === 'pdf' && <EscenaPdf />}
      {estado === 'conectando' && <EscenaConectando />}
      {estado === 'alerta' && <EscenaAlerta />}
    </svg>
  );
}

/* Logo oficial de Gestek incrustado a tamaño exacto dentro de un rectángulo (x, y, w, h) */
function LogoReal({ x = 10, y = 10, size = 44, fill = 'url(#gk-st-gold)' }) {
  return (
    <svg x={x} y={y} width={size} height={size} viewBox={NUDO_VIEWBOX}>
      <g transform={NUDO_TRANSFORM} fill={fill}>
        <path d={NUDO_PATH} />
      </g>
    </svg>
  );
}

/* Eslabón estilizado largo y delgado con la proporción real del logo (46×14, rx=7) */
function EslabonFino({ stroke = 'url(#gk-st-gold)', strokeWidth = 4.6, opacity = 1 }) {
  return (
    <rect
      x="9"
      y="25"
      width="46"
      height="14"
      rx="7"
      stroke={stroke}
      strokeWidth={strokeWidth}
      opacity={opacity}
    />
  );
}

function EscenaCargando() {
  return (
    <g style={CENTRO} className="gk-logo-spin">
      <LogoReal x={10} y={10} size={44} fill="url(#gk-st-gold)" />
    </g>
  );
}

/* Los dos eslabones finos se frotan con fuerza sin separarse y sale el chulito */
function EscenaHecho() {
  return (
    <g>
      <circle cx="32" cy="32" r="22" stroke="#39D38C" strokeWidth="2.2" fill="none" style={CENTRO} className="gk-link-radar" />
      <g style={CENTRO} className="gk-link-rub-a">
        <EslabonFino stroke="url(#gk-st-gold)" strokeWidth={4.6} />
      </g>
      <g style={CENTRO} className="gk-link-rub-b">
        <EslabonFino stroke="url(#gk-st-ok)" strokeWidth={4.6} />
      </g>
      <g style={CENTRO} className="gk-check-appear">
        <circle cx="32" cy="32" r="10.5" fill="#14644E" stroke="#FFDB65" strokeWidth="1.6" />
        <path d="M27.4 32.3 L30.6 35.5 L37.1 28.8" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </g>
  );
}

/* Empiezan 100% íntegros y unidos -> friccionan con chispas -> AMBOS eslabones se dañan y separan */
function EscenaFallo() {
  return (
    <g>
      {/* Fase 1 (0–42%): ambos eslabones completamente íntegros vibrando en fricción */}
      <g className="gk-link-fail-intact">
        <g style={CENTRO} className="gk-link-fail-shake-a">
          <EslabonFino stroke="url(#gk-st-gold)" strokeWidth={4.6} />
        </g>
        <g style={CENTRO} className="gk-link-fail-shake-b">
          <EslabonFino stroke="url(#gk-st-err)" strokeWidth={4.6} />
        </g>
      </g>

      {/* Fase 2 (43–100%): AMBOS eslabones se parten y sus mitades salen despedidas */}
      <g className="gk-link-fail-broken">
        {/* Eslabón A (+45°) partido en 2 mitades */}
        <g transform="rotate(45 32 32)">
          <g style={CENTRO} className="gk-link-split-nw">
            <path d="M29 25 H16 A7 7 0 0 0 16 39 H28" stroke="#E0635B" strokeWidth="4.6" strokeLinecap="round" />
          </g>
          <g style={CENTRO} className="gk-link-split-se">
            <path d="M35 25 H48 A7 7 0 0 1 48 39 H36" stroke="#E0635B" strokeWidth="4.6" strokeLinecap="round" />
          </g>
        </g>
        {/* Eslabón B (-45°) también partido en 2 mitades */}
        <g transform="rotate(-45 32 32)">
          <g style={CENTRO} className="gk-link-split-sw">
            <path d="M29 25 H16 A7 7 0 0 0 16 39 H28" stroke="#D9705E" strokeWidth="4.6" strokeLinecap="round" />
          </g>
          <g style={CENTRO} className="gk-link-split-ne">
            <path d="M35 25 H48 A7 7 0 0 1 48 39 H36" stroke="#D9705E" strokeWidth="4.6" strokeLinecap="round" />
          </g>
        </g>
      </g>

      {/* Chispas justo en el instante de fractura */}
      <g style={CENTRO} className="gk-link-spark">
        <path d="M32 16 L32 22 M48 32 L42 32 M16 32 L22 32 M32 48 L32 42" stroke="#FFDB65" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    </g>
  );
}

/* Desenganche suave y separación controlada (sin romperse) */
function EscenaCancelado() {
  return (
    <g>
      <g style={CENTRO} className="gk-link-unhook-a">
        <EslabonFino stroke="#8B92A5" strokeWidth={4.4} />
      </g>
      <g style={CENTRO} className="gk-link-unhook-b">
        <EslabonFino stroke="#A8AEBE" strokeWidth={4.4} />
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
      {/* Sello metálico pequeño en la esquina inferior derecha */}
      <g style={{ transformBox: 'view-box', transformOrigin: '45px 46px' }} className="gk-link-stamp">
        <circle cx="45" cy="46" r="10.5" fill="#14644E" stroke="#FFDB65" strokeWidth="1.8" />
        <LogoReal x={38.5} y={39.5} size={13} fill="#FFDB65" />
      </g>
    </g>
  );
}

function EscenaConectando() {
  return (
    <g>
      <circle cx="32" cy="32" r="20" stroke="#FFDB65" strokeWidth="2" fill="none" style={CENTRO} className="gk-link-radar" />
      <circle cx="32" cy="32" r="20" stroke="#39D38C" strokeWidth="1.6" fill="none" style={{ ...CENTRO, animationDelay: '0.6s' }} className="gk-link-radar" />
      <LogoReal x={14} y={14} size={36} fill="url(#gk-st-gold)" />
    </g>
  );
}

function EscenaAlerta() {
  return (
    <g style={CENTRO} className="gk-link-warn">
      <LogoReal x={11} y={11} size={42} fill="#E89A3D" />
      <circle cx="46" cy="46" r="8.5" fill="#B45309" stroke="#FFE99A" strokeWidth="1.5" />
      <path d="M46 42.2 V46.8 M46 49.5 V49.9" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" />
    </g>
  );
}
