/* src/components/ui/GestekEstadoAnimado.jsx
 * Biblioteca viva de 8 micro-animaciones construidas sobre los dos eslabones en X del logo Gestek:
 *   - cargando   : eslabones dorados orbitando y respirando en forja continua
 *   - hecho      : los dos eslabones encajan con onda dorada y chulo de confirmación
 *   - fallo      : fricción, chispas y fractura limpia de los eslabones (algo salió mal)
 *   - cancelado  : los eslabones se desenganchan y separan con calma (sin romperse)
 *   - enviado    : los eslabones se impulsan hacia arriba a la derecha con estela dorada
 *   - pdf        : hoja de documento sellada con los eslabones dorados de Gestek
 *   - conectando : ondas radar saliendo desde los eslabones bloqueados (QR, NFC, sync)
 *   - alerta     : eslabones inclinándose en ámbar con chispa de aviso */

const CENTRO = { transformBox: 'view-box', transformOrigin: '32px 32px' };

export const ESTADOS_GESTEK_CATALOGO = [
  { id: 'cargando',   label: 'Cargando',      desc: 'Eslabones en X orbitando y respirando en dorado' },
  { id: 'hecho',      label: 'Hecho',         desc: 'Encaje firme de eslabones con onda y confirmación' },
  { id: 'fallo',      label: 'Algo falló',    desc: 'Fricción, chispas y fractura de eslabones al separarse' },
  { id: 'cancelado',  label: 'Cancelado',     desc: 'Desenganche suave y separación controlada sin rotura' },
  { id: 'enviado',    label: 'Enviado',       desc: 'Impulso diagonal con estela dorada de envío' },
  { id: 'pdf',        label: 'PDF guardado',  desc: 'Sello metálico de los eslabones sobre documento' },
  { id: 'conectando', label: 'Conectando',    desc: 'Ondas de sincronización desde la unión central' },
  { id: 'alerta',     label: 'Atención',      desc: 'Balanceo ámbar con destello de advertencia' },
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
      {estado === 'enviado' && <EscenaEnviado />}
      {estado === 'pdf' && <EscenaPdf />}
      {estado === 'conectando' && <EscenaConectando />}
      {estado === 'alerta' && <EscenaAlerta />}
    </svg>
  );
}

/* Eslabón base centrado en (32, 32) antes de rotar ±45° */
function Eslabon({ stroke = 'url(#gk-st-gold)', strokeWidth = 5.6, opacity = 1 }) {
  return (
    <rect
      x="14"
      y="23"
      width="36"
      height="18"
      rx="9"
      stroke={stroke}
      strokeWidth={strokeWidth}
      opacity={opacity}
    />
  );
}

function EscenaCargando() {
  return (
    <g>
      <circle cx="32" cy="32" r="24" fill="#FFDB65" fillOpacity="0.1" />
      <g style={CENTRO} className="gk-link-orbit-a">
        <Eslabon />
      </g>
      <g style={CENTRO} className="gk-link-orbit-b">
        <Eslabon stroke="#FFE694" strokeWidth={5.2} />
      </g>
      <circle cx="32" cy="32" r="3" fill="#FFF3C4" className="gk-chef-brillo" style={CENTRO} />
    </g>
  );
}

function EscenaHecho() {
  return (
    <g>
      <circle cx="32" cy="32" r="22" stroke="#39D38C" strokeWidth="2.4" fill="none" style={CENTRO} className="gk-link-radar" />
      <g style={CENTRO} className="gk-link-snap-a">
        <Eslabon stroke="url(#gk-st-ok)" />
      </g>
      <g style={CENTRO} className="gk-link-snap-b">
        <Eslabon stroke="url(#gk-st-gold)" strokeWidth={5.2} />
      </g>
      <circle cx="32" cy="32" r="10.5" fill="#14644E" stroke="#FFDB65" strokeWidth="1.6" />
      <path d="M27.5 32.3 L30.6 35.4 L37 28.8" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" className="gk-check-path" />
    </g>
  );
}

/* Fricción entre los dos eslabones, chispas en la unión y rotura limpia del eslabón frontal */
function EscenaFallo() {
  return (
    <g>
      {/* Eslabón trasero vibrando bajo tensión */}
      <g style={CENTRO} className="gk-link-strain">
        <Eslabon stroke="url(#gk-st-err)" strokeWidth={5.4} />
      </g>

      {/* Eslabón frontal rotado 45° partido en dos mitades que salen despedidas */}
      <g transform="rotate(45 32 32)">
        <g style={CENTRO} className="gk-link-break-top">
          <path d="M30 23 H23 A9 9 0 0 0 23 41 H29" stroke="#E0635B" strokeWidth="5.4" strokeLinecap="round" />
        </g>
        <g style={CENTRO} className="gk-link-break-bot">
          <path d="M35 23 H41 A9 9 0 0 1 41 41 H34" stroke="#E0635B" strokeWidth="5.4" strokeLinecap="round" />
        </g>
      </g>

      {/* Chispas de fricción en el punto de fractura */}
      <g style={CENTRO} className="gk-link-spark">
        <path d="M32 18 L32 23 M46 32 L41 32 M22 22 L25.5 25.5 M42 42 L38.5 38.5" stroke="#FFDB65" strokeWidth="2.4" strokeLinecap="round" />
      </g>
    </g>
  );
}

/* Desenganche suave y separación controlada (sin romperse) */
function EscenaCancelado() {
  return (
    <g>
      <g style={CENTRO} className="gk-link-unhook-a">
        <Eslabon stroke="#8B92A5" strokeWidth={5.2} />
      </g>
      <g style={CENTRO} className="gk-link-unhook-b">
        <Eslabon stroke="#A8AEBE" strokeWidth={5.2} />
      </g>
    </g>
  );
}

/* Impulso diagonal de envío con estela dorada */
function EscenaEnviado() {
  return (
    <g>
      <path d="M12 52 L24 40 M18 54 L27 45 M10 46 L19 37" stroke="#FFDB65" strokeWidth="2.2" strokeLinecap="round" opacity="0.55" />
      <g style={CENTRO} className="gk-link-launch">
        <g transform="rotate(45 32 32)">
          <Eslabon stroke="url(#gk-st-gold)" strokeWidth={5} />
        </g>
        <g transform="rotate(-45 32 32)">
          <Eslabon stroke="#FFE99A" strokeWidth={4.6} />
        </g>
      </g>
    </g>
  );
}

/* Hoja PDF + sello forjado con los eslabones dorados */
function EscenaPdf() {
  return (
    <g>
      <rect x="13" y="8" width="32" height="42" rx="6" fill="currentColor" fillOpacity="0.08" stroke="currentColor" strokeOpacity="0.35" strokeWidth="2" />
      <path d="M20 20 H38 M20 27 H36 M20 34 H30" stroke="currentColor" strokeOpacity="0.45" strokeWidth="2.2" strokeLinecap="round" />
      <g transform="translate(30 30) scale(0.48)" style={{ transformBox: 'fill-box', transformOrigin: 'center' }} className="gk-link-stamp">
        <circle cx="32" cy="32" r="28" fill="#14644E" stroke="#FFDB65" strokeWidth="3.5" />
        <g transform="rotate(45 32 32)"><Eslabon stroke="#FFDB65" strokeWidth={6} /></g>
        <g transform="rotate(-45 32 32)"><Eslabon stroke="#FFF0B8" strokeWidth={5.5} /></g>
      </g>
    </g>
  );
}

/* Ondas radar desde el nudo central */
function EscenaConectando() {
  return (
    <g>
      <circle cx="32" cy="32" r="20" stroke="#FFDB65" strokeWidth="2" fill="none" style={CENTRO} className="gk-link-radar" />
      <circle cx="32" cy="32" r="20" stroke="#39D38C" strokeWidth="1.6" fill="none" style={{ ...CENTRO, animationDelay: '0.6s' }} className="gk-link-radar" />
      <g transform="rotate(45 32 32)"><Eslabon stroke="url(#gk-st-gold)" strokeWidth={5} /></g>
      <g transform="rotate(-45 32 32)"><Eslabon stroke="#FFE99A" strokeWidth={4.8} /></g>
    </g>
  );
}

/* Aviso ámbar con balanceo */
function EscenaAlerta() {
  return (
    <g style={CENTRO} className="gk-link-warn">
      <g transform="rotate(45 32 32)"><Eslabon stroke="#E89A3D" strokeWidth={5.2} /></g>
      <g transform="rotate(-45 32 32)"><Eslabon stroke="#FFDB65" strokeWidth={5} /></g>
      <circle cx="32" cy="32" r="8.5" fill="#B45309" stroke="#FFE99A" strokeWidth="1.5" />
      <path d="M32 28 V33 M32 36 V36.4" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" />
    </g>
  );
}
