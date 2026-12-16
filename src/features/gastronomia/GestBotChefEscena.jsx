/* src/features/gastronomia/GestBotChefEscena.jsx
 * GestBot Chef estilo robot compacto (onda WALL-E, no humanoide) sobre mini orugas metálicas,
 * con gorro de chef completo (sin recortes), delantal pequeño sobre el chasis con logo Gestek
 * y sus dos brazos mecánicos trabajando a la vez en cocina POS. */
import { useEffect, useId, useState } from 'react';

const CADA_ESCENA_MS = 6000;

const C = {
  casco: '#1B2030',
  cascoMedio: '#2A3245',
  cascoSombra: '#121622',
  visor: '#0B0E16',
  oro: '#FFDB65',
  oroOscuro: '#D6A526',
  blanco: '#FFFFFF',
  linea: '#D2DAE8',
  metal: '#8A96AE',
  verde: '#16A34A',
};

const centro = { transformBox: 'fill-box', transformOrigin: 'center' };
const abajo = { transformBox: 'fill-box', transformOrigin: '50% 100%' };
const en = (x, y) => ({ transformBox: 'view-box', transformOrigin: `${x}px ${y}px` });
const conRetraso = (estilo, s, dura) => ({
  ...estilo,
  animationDelay: `${s}s`,
  ...(dura ? { animationDuration: `${dura}s` } : {}),
});

function escenasDeEstado(estado) {
  switch (String(estado || '').toLowerCase()) {
    case 'recibido':
    case 'pagado':
    case 'confirmado':
    case 'aceptado':
      return ['confirmado'];
    case 'en_cocina':
    case 'preparando':
      return ['preparando'];
    case 'listo':
      return ['listo'];
    case 'entregado':
      return ['entregado'];
    default:
      return ['confirmado'];
  }
}

const TEXTO_ESCENA = {
  confirmado: 'Pedido confirmado · Comanda recibida y ¡manos a la obra!',
  preparando: 'GestBot Chef preparando tu comida al fuego y bebidas frías a la vez...',
  listo: 'Empacado y listo en el mostrador.',
  entregado: 'Pedido entregado · ¡Buen provecho!',
};

export default function GestBotChefEscena({
  estado = 'confirmado',
  etiqueta = null,
  compacto = false,
  className = '',
}) {
  const escenas = escenasDeEstado(estado);
  const [vuelta, setVuelta] = useState(0);

  useEffect(() => { setVuelta(0); }, [estado]);
  useEffect(() => {
    if (escenas.length <= 1) return undefined;
    const t = setInterval(() => setVuelta((v) => v + 1), CADA_ESCENA_MS);
    return () => clearInterval(t);
  }, [escenas.length]);

  const escena = escenas[vuelta % escenas.length];
  const caption = etiqueta || TEXTO_ESCENA[escena];

  return (
    <figure className={`rounded-[22px] border border-border bg-surface/90 overflow-hidden shadow-sm ${className}`}>
      <div key={escena} className="gk-chef-aparecer bg-surface-2/35">
        <DibujoRobotChef escena={escena} compacto={compacto} />
      </div>
      <figcaption className="border-t border-border px-4 py-2.5 flex items-center justify-between gap-2 bg-surface-2/60">
        <span className="text-[13.5px] font-semibold text-text-1">{caption}</span>
      </figcaption>
    </figure>
  );
}

/* Escena completa en 360×195 con preserveAspectRatio="xMidYMid meet" para cero recortes */
function DibujoRobotChef({ escena, compacto }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  return (
    <svg
      viewBox="0 0 360 195"
      aria-hidden="true"
      className={`block w-full ${compacto ? 'h-[168px]' : 'h-[195px]'}`}
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <pattern id={`${uid}-grid`} width="22" height="22" patternUnits="userSpaceOnUse">
          <path d="M22 0H0V22" fill="none" stroke="currentColor" strokeOpacity="0.08" strokeWidth="1" />
        </pattern>
        <clipPath id={`${uid}-vaso`}>
          <path d="M286 105 L312 105 L309 144 L289 144 Z" />
        </clipPath>
      </defs>

      <rect width="360" height="195" fill={`url(#${uid}-grid)`} />

      {/* Utensilios colgados en cocina durante preparación */}
      {escena === 'preparando' && (
        <g opacity="0.75">
          <path d="M22 22 H102" stroke={C.metal} strokeWidth="2.8" strokeLinecap="round" />
          <path d="M40 23 V46" stroke={C.metal} strokeWidth="2" />
          <rect x="34" y="45" width="12" height="11" rx="2" fill={C.cascoMedio} />
          <path d="M62 23 V44" stroke={C.metal} strokeWidth="2" />
          <circle cx="62" cy="50" r="6" fill={C.cascoMedio} />
          <path d="M84 23 V31" stroke={C.metal} strokeWidth="2" />
          <path d="M84 31 C78 39 79 52 84 54 C89 52 90 39 84 31 Z" stroke={C.cascoMedio} strokeWidth="1.5" fill="none" />
        </g>
      )}

      {/* Robot compacto GestBot Chef estilo WALL-E sobre orugas */}
      <g className={escena === 'entregado' ? 'gk-chef-saltar' : 'gk-chef-flotar'}>
        <RobotWalleChef escena={escena} />
      </g>

      {/* Mostrador de cocina */}
      <rect y="144" width="360" height="51" fill="#B97A4B" />
      <rect y="141" width="360" height="7" rx="2" fill="#DC9A62" />
      <path d="M0 164 H360 M0 180 H360" stroke="#A46A3F" strokeWidth="2" opacity="0.5" />

      {/* Accesorios en el mostrador por estado */}
      {escena === 'confirmado' && <EscenaConfirmado />}
      {escena === 'preparando' && <EscenaPreparando uid={uid} />}
      {escena === 'listo' && <EscenaListo />}
      {escena === 'entregado' && <EscenaEntregado />}
    </svg>
  );
}

/* GestBot estilo WALL-E: compacto, metálico, sobre orugas, gorro toque inclinado y delantal mini */
function RobotWalleChef({ escena }) {
  const cx = escena === 'preparando' ? 148 : 112;
  const feliz = escena === 'confirmado' || escena === 'listo' || escena === 'entregado';

  return (
    <g transform={`translate(${cx} 0)`}>
      {/* Mini orugas robóticas (asomando sobre el piso detrás de la barra) */}
      <rect x="-32" y="132" width="22" height="13" rx="6" fill={C.cascoSombra} stroke={C.oroOscuro} strokeWidth="1.2" />
      <rect x="10" y="132" width="22" height="13" rx="6" fill={C.cascoSombra} stroke={C.oroOscuro} strokeWidth="1.2" />

      {/* Chasis cúbico redondeado estilo WALL-E */}
      <rect x="-26" y="88" width="52" height="46" rx="13" fill={C.casco} stroke={C.oroOscuro} strokeWidth="1.6" />
      {/* Mini delantal blanco de chef sujeto al chasis */}
      <path d="M-18 100 H18 L21 134 H-21 Z" fill={C.blanco} stroke={C.linea} strokeWidth="1" />
      {/* Botoncitos dorados + emblema en X en el pecho */}
      <g transform="translate(0 113)">
        <rect x="-7" y="-2.4" width="14" height="4.8" rx="2.4" transform="rotate(45)" fill="none" stroke={C.oroOscuro} strokeWidth="1.8" />
        <rect x="-7" y="-2.4" width="14" height="4.8" rx="2.4" transform="rotate(-45)" fill="none" stroke={C.oro} strokeWidth="1.6" />
      </g>
      {/* Pañoleta dorada al cuello */}
      <path d="M-12 87 Q0 95 12 87 L9 93 Q0 98 -9 93 Z" fill={C.oro} stroke={C.oroOscuro} strokeWidth="0.9" />

      {/* Cuello telescópico articulado */}
      <rect x="-5" y="75" width="10" height="13" rx="3" fill={C.cascoMedio} />
      <path d="M-5 80 H5 M-5 84 H5" stroke={C.oroOscuro} strokeWidth="1" />

      {/* Cabeza compacta con visor */}
      <g>
        {/* Gorro toque completo con espacio holgado arriba */}
        <g transform="rotate(-5 0 42)">
          <circle cx="-11" cy="24" r="8.5" fill={C.blanco} stroke={C.linea} strokeWidth="0.9" />
          <circle cx="11" cy="24" r="8.5" fill={C.blanco} stroke={C.linea} strokeWidth="0.9" />
          <circle cx="0" cy="18" r="10.5" fill={C.blanco} stroke={C.linea} strokeWidth="0.9" />
          <circle cx="-10" cy="25" r="7.8" fill={C.blanco} />
          <circle cx="10" cy="25" r="7.8" fill={C.blanco} />
          <circle cx="0" cy="19" r="9.6" fill={C.blanco} />
          <rect x="-18" y="28" width="36" height="9.5" rx="2.5" fill={C.blanco} stroke={C.linea} strokeWidth="0.9" />
          <rect x="-17" y="34.5" width="34" height="2.2" rx="1" fill={C.oro} />
        </g>

        {/* Orejas doradas */}
        <rect x="-28" y="49" width="5.5" height="14" rx="2.7" fill={C.oroOscuro} />
        <rect x="22.5" y="49" width="5.5" height="14" rx="2.7" fill={C.oroOscuro} />

        {/* Carcasa y visor */}
        <rect x="-23" y="39" width="46" height="37" rx="12" fill={C.casco} stroke={C.oroOscuro} strokeWidth="1.4" />
        <rect x="-18.5" y="43.5" width="37" height="28" rx="8.5" fill={C.visor} />

        {/* Ojos dorados expresivos */}
        <g style={centro} className="gk-chef-parpadeo">
          {feliz ? (
            <>
              <path d="M-11 56 Q-7.5 51.5 -4 56" stroke={C.oro} strokeWidth="2.6" fill="none" strokeLinecap="round" />
              <path d="M4 56 Q7.5 51.5 11 56" stroke={C.oro} strokeWidth="2.6" fill="none" strokeLinecap="round" />
            </>
          ) : (
            <>
              <circle cx="-7.5" cy="55.5" r="3.6" fill={C.oro} />
              <circle cx="7.5" cy="55.5" r="3.6" fill={C.oro} />
              <circle cx="-6.3" cy="54.2" r="1.1" fill="#FFFDF5" />
              <circle cx="8.7" cy="54.2" r="1.1" fill="#FFFDF5" />
            </>
          )}
        </g>
        <path d="M-6 63.5 Q0 67.5 6 63.5" stroke={C.oro} strokeWidth="2.1" fill="none" strokeLinecap="round" />
      </g>

      {/* Brazos mecánicos articulados según escena */}
      {escena === 'confirmado' && (
        <>
          <path d="M-26 102 Q-38 118 -24 134" stroke={C.cascoMedio} strokeWidth="7" strokeLinecap="round" fill="none" />
          <circle cx="-23" cy="135" r="4.5" fill={C.oro} />
          <g style={en(26, 102)} className="gk-chef-saludo">
            <path d="M26 102 Q48 96 50 74" stroke={C.cascoMedio} strokeWidth="7" strokeLinecap="round" fill="none" />
            <rect x="46.5" y="54" width="6.5" height="13" rx="3.2" fill={C.oro} />
            <circle cx="50" cy="70" r="6" fill={C.casco} stroke={C.oro} strokeWidth="1.6" />
          </g>
        </>
      )}

      {escena === 'preparando' && (
        <>
          {/* Brazo izquierdo robótico agitando la coctelera */}
          <g style={en(-26, 102)} className="gk-chef-agitar">
            <path d="M-26 102 Q-52 96 -54 70" stroke={C.cascoMedio} strokeWidth="7" strokeLinecap="round" fill="none" />
            <rect x="-63" y="34" width="17" height="31" rx="4" fill="#C9D3E6" stroke="#8FA0BE" strokeWidth="1" />
            <rect x="-60" y="27" width="11" height="8" rx="2" fill="#9FB0CC" />
            <circle cx="-54" cy="67" r="5" fill={C.casco} stroke={C.oro} strokeWidth="1.5" />
          </g>
          {/* Brazo derecho robótico sosteniendo la sartén al fuego */}
          <path d="M26 102 Q44 120 62 120" stroke={C.cascoMedio} strokeWidth="7" strokeLinecap="round" fill="none" />
          <circle cx="62" cy="120" r="5" fill={C.casco} stroke={C.oro} strokeWidth="1.5" />
        </>
      )}

      {escena === 'listo' && (
        <>
          <path d="M-26 102 Q-38 118 -24 134" stroke={C.cascoMedio} strokeWidth="7" strokeLinecap="round" fill="none" />
          <path d="M26 102 Q44 114 54 110" stroke={C.cascoMedio} strokeWidth="7" strokeLinecap="round" fill="none" />
          <BolsaGestek x={48} y={98} />
          <circle cx="54" cy="110" r="5" fill={C.casco} stroke={C.oro} strokeWidth="1.5" />
        </>
      )}

      {escena === 'entregado' && (
        <>
          <path d="M-26 102 Q-46 84 -42 62" stroke={C.cascoMedio} strokeWidth="7" strokeLinecap="round" fill="none" />
          <circle cx="-42" cy="60" r="5" fill={C.casco} stroke={C.oro} strokeWidth="1.5" />
          <path d="M26 102 Q46 84 42 62" stroke={C.cascoMedio} strokeWidth="7" strokeLinecap="round" fill="none" />
          <circle cx="42" cy="60" r="5" fill={C.casco} stroke={C.oro} strokeWidth="1.5" />
        </>
      )}
    </g>
  );
}

function EscenaConfirmado() {
  return (
    <g>
      {/* Impresora sacando comanda */}
      <g style={abajo} className="gk-chef-imprimir">
        <rect x="206" y="80" width="30" height="38" fill="#FFFFFF" stroke={C.linea} />
        <path d="M211 88 H226 M211 94 H231 M211 100 H228" stroke={C.metal} strokeWidth="2" strokeLinecap="round" />
      </g>
      <rect x="195" y="118" width="52" height="24" rx="4" fill="#3A4258" />
      <circle cx="238" cy="132" r="2.5" fill="#22C55E" />
      {/* Visto bueno animado */}
      <circle cx="294" cy="76" r="24" fill="none" stroke={C.verde} strokeWidth="2.8" style={centro} className="gk-chef-ondas" />
      <g style={centro} className="gk-chef-pop">
        <circle cx="294" cy="76" r="24" fill={C.verde} />
        <path d="M282 77 L290 85 L306 67" stroke="#FFFFFF" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <Estrella x={256} y={44} t={6} retraso={0} />
      <Estrella x={332} y={42} t={8} retraso={0.5} />
    </g>
  );
}

/* Todo a la vez: plancha con llamas/carne volteando + vaso de bebida llenándose */
function EscenaPreparando({ uid }) {
  const llamas = [224, 236, 248];
  return (
    <g>
      {/* Fogón y sartén */}
      <rect x="206" y="131" width="64" height="11" rx="3" fill="#2B3245" />
      {llamas.map((x, i) => (
        <g key={x} style={conRetraso(abajo, i * 0.12)} className="gk-chef-llama">
          <path d={`M${x - 4} 131 Q${x - 5} 124 ${x} 118 Q${x + 5} 124 ${x + 4} 131 Z`} fill="#FF8A3D" />
          <path d={`M${x - 2} 131 Q${x - 2.3} 126 ${x} 122.5 Q${x + 2.3} 126 ${x + 2} 131 Z`} fill={C.oro} />
        </g>
      ))}
      <g style={en(210, 120)} className="gk-chef-sarten">
        <path d="M210 120 L226 118" stroke="#3A2A22" strokeWidth="5" strokeLinecap="round" />
        <ellipse cx="238" cy="118" rx="26" ry="6.5" fill={C.cascoSombra} />
        <g style={centro} className="gk-chef-voltear">
          <ellipse cx="238" cy="112" rx="12" ry="4.2" fill="#7A4026" />
          <ellipse cx="238" cy="111" rx="9.5" ry="2.2" fill="#9A5634" />
        </g>
      </g>
      {llamas.map((x, i) => (
        <path key={x} d={`M${x} 102 q-3.5 -5 0 -10 q3.5 -5 0 -10`} stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.65" style={{ animationDelay: `${i * 0.7}s` }} className="gk-chef-vapor" />
      ))}

      {/* Vaso de bebida fría llenándose al lado */}
      <path d="M286 105 L312 105 L309 144 L289 144 Z" fill="#FFFFFF" opacity="0.14" />
      <g clipPath={`url(#${uid}-vaso)`}>
        <g style={abajo} className="gk-chef-llenar">
          <rect x="282" y="112" width="34" height="32" fill="#FF9F43" />
          <rect x="282" y="112" width="34" height="3" fill="#FFC078" />
        </g>
        {[[295, 138, 0], [302, 134, 0.5], [298, 140, 1]].map(([x, y, s]) => (
          <circle key={x} cx={x} cy={y} r="1.4" fill="#FFFFFF" style={{ animationDelay: `${s}s` }} className="gk-chef-burbuja" />
        ))}
      </g>
      <path d="M306 94 L300 132" stroke="#E5484D" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M286 105 L312 105 L309 144 L289 144 Z" fill="none" stroke="#D6ECFF" strokeWidth="1.6" />
      <circle cx="313" cy="106" r="6" fill="#FFE066" stroke={C.oroOscuro} strokeWidth="1.3" />
      <Estrella x={80} y={40} t={5} retraso={0.2} />
      <Estrella x={330} y={96} t={5} retraso={0.8} />
    </g>
  );
}

function EscenaListo() {
  return (
    <g>
      <Campana x={290} />
      <g style={centro} className="gk-chef-pop">
        <rect x="196" y="28" width="96" height="32" rx="16" fill="#FFFFFF" stroke={C.linea} />
        <path d="M206 56 L188 68 L218 58 Z" fill="#FFFFFF" />
        <text x="244" y="49" textAnchor="middle" fontSize="14.5" fontWeight="800" fill="#141417">
          ¡Listo!
        </text>
      </g>
    </g>
  );
}

function EscenaEntregado() {
  const colores = [C.oro, '#22C55E', '#FF5D73', '#38BDF8', '#B388FF'];
  const xs = [26, 56, 172, 200, 228, 256, 286, 316, 338, 86, 144, 272];
  const ys = [14, 30, 12, 26, 16, 32, 10, 28, 18, 22, 34, 14];
  return (
    <g>
      <BolsaGestek x={218} y={101} />
      <g style={centro} className="gk-chef-pop">
        <path d="M244 90 C232 80 228 72 234 66 C238 62 243 64 244 68 C245 64 250 62 254 66 C260 72 256 80 244 90 Z" fill="#FF5D73" />
      </g>
      <Estrella x={286} y={76} t={7} retraso={0.3} />
      {xs.map((x, i) => (
        <rect
          key={x}
          x={x}
          y={ys[i]}
          width="5"
          height="9"
          rx="1.2"
          fill={colores[i % colores.length]}
          style={conRetraso(centro, (i * 0.19) % 2.5, 2.3 + (i % 3) * 0.3)}
          className="gk-chef-confeti"
        />
      ))}
    </g>
  );
}

function BolsaGestek({ x, y }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M12 0 Q26 -15 40 0" stroke={C.oroOscuro} strokeWidth="3.8" fill="none" strokeLinecap="round" />
      <path d="M4 0 H48 L52 42 H0 Z" fill={C.casco} stroke={C.oroOscuro} strokeWidth="1" />
      <path d="M4 0 H48 L47.4 7 H4.6 Z" fill={C.oro} />
      <circle cx="26" cy="24" r="8" fill={C.oro} fillOpacity="0.2" stroke={C.oro} strokeWidth="1.5" />
      <path d="M22.5 24 L25 26.5 L30 21.5" stroke={C.oro} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

function Campana({ x }) {
  return (
    <g>
      <g style={en(x, 110)} className="gk-chef-ondas">
        <path d={`M${x - 15} 110 Q${x} 98 ${x + 15} 110`} stroke={C.oro} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      </g>
      <g style={en(x, 139)} className="gk-chef-campana">
        <circle cx={x} cy="119.5" r="3" fill={C.oroOscuro} />
        <path d={`M${x - 14} 139 Q${x - 14} 122 ${x} 122 Q${x + 14} 122 ${x + 14} 139 Z`} fill={C.oro} />
      </g>
      <rect x={x - 18} y="138" width="36" height="5" rx="2" fill={C.oroOscuro} />
    </g>
  );
}

function Estrella({ x, y, t, retraso }) {
  const d = `M${x} ${y - t} Q${x + t * 0.18} ${y - t * 0.18} ${x + t} ${y} Q${x + t * 0.18} ${y + t * 0.18} ${x} ${y + t} Q${x - t * 0.18} ${y + t * 0.18} ${x - t} ${y} Q${x - t * 0.18} ${y - t * 0.18} ${x} ${y - t} Z`;
  return <path d={d} fill={C.oro} style={conRetraso(centro, retraso)} className="gk-chef-brillo" />;
}
