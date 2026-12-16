/* src/features/gastronomia/GestBotChefEscena.jsx
 * Escenas animadas de GestBot Chef en cocina POS (adaptadas de Lázaro Domicilios / Tu Ordenas):
 *   - confirmado / recibido : GestBot Chef con bata blanca y gorro levanta pulgar con visto bueno
 *                             y se turna con la impresora sacando la comanda + campana.
 *   - en_cocina / preparando: Voltea la comida en la sartén con llamas y vapor, y cada 6 s se
 *                             turna con la coctelera agitando bebidas mientras el vaso se llena.
 *   - listo                 : Sostiene la bolsa Gestek con la campana del mostrador sonando.
 *   - entregado             : Salta feliz celebrando entre confeti. */
import { useEffect, useId, useState } from 'react';

const CADA_ESCENA_MS = 6000;

const C = {
  casco: '#1B2030',
  cascoSombra: '#121622',
  visor: '#0B0E16',
  oro: '#FFDB65',
  oroOscuro: '#D6A526',
  bata: '#FFFFFF',
  bataSombra: '#E8ECF4',
  bataLinea: '#D2DAE8',
  metal: '#8A96AE',
  metalOscuro: '#2A3144',
  rin: '#5A657D',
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
      return ['manos', 'comanda'];
    case 'en_cocina':
    case 'preparando':
      return ['plancha', 'bebidas'];
    case 'listo':
      return ['listo'];
    case 'entregado':
      return ['entregado'];
    default:
      return ['manos'];
  }
}

const TEXTO_ESCENA = {
  manos: 'Pedido confirmado · ¡Manos a la obra en cocina!',
  comanda: 'Comanda recibida en barra · preparando orden.',
  plancha: 'Preparando tu pedido al fuego...',
  bebidas: 'Y lo frío, bien frío y recién servido.',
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
  const varias = escenas.length > 1;
  const [vuelta, setVuelta] = useState(0);

  useEffect(() => {
    setVuelta(0);
  }, [estado]);

  useEffect(() => {
    if (!varias) return undefined;
    const reducido = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reducido) return undefined;
    const t = setInterval(() => setVuelta((v) => v + 1), CADA_ESCENA_MS);
    return () => clearInterval(t);
  }, [varias]);

  const escena = escenas[vuelta % escenas.length];
  const caption = etiqueta || TEXTO_ESCENA[escena];

  return (
    <figure className={`rounded-[22px] border border-border bg-surface/90 overflow-hidden shadow-sm ${className}`}>
      <div key={escena} className="gk-chef-aparecer">
        <DibujoGestBotChef escena={escena} compacto={compacto} />
      </div>
      <figcaption className="border-t border-border px-4 py-2.5 flex items-center justify-between gap-2 flex-wrap bg-surface-2/60">
        <span className="text-[13.5px] font-semibold text-text-1">{caption}</span>
        {varias && (
          <button
            type="button"
            onClick={() => setVuelta((v) => v + 1)}
            className="text-[12px] font-medium text-text-2 hover:text-text-1 underline-offset-2 hover:underline"
          >
            Siguiente escena
          </button>
        )}
      </figcaption>
    </figure>
  );
}

function DibujoGestBotChef({ escena, compacto }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const cuerpoCls = escena === 'entregado'
    ? 'gk-chef-saltar'
    : (escena === 'comanda' || escena === 'listo' ? 'gk-chef-flotar' : '');

  return (
    <svg
      viewBox="0 0 320 190"
      aria-hidden="true"
      className={`block w-full ${compacto ? 'max-h-[168px]' : 'max-h-[215px]'} h-auto`}
      preserveAspectRatio="xMidYMid slice"
    >
      <defs>
        <pattern id={`${uid}-azulejos`} width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0V20" fill="none" stroke="currentColor" strokeOpacity="0.09" strokeWidth="1" />
        </pattern>
        <clipPath id={`${uid}-vaso`}>
          <path d="M198 96 L228 96 L224 138 L202 138 Z" />
        </clipPath>
      </defs>

      {/* Pared de azulejos de la cocina */}
      <rect width="320" height="190" fill="currentColor" fillOpacity="0.03" />
      <rect width="320" height="140" fill={`url(#${uid}-azulejos)`} />
      {(escena === 'plancha' || escena === 'bebidas') && <Utensilios />}

      {/* GestBot Chef detrás del mostrador */}
      <g className={cuerpoCls}>
        <TorsoChef />
        <CabezaGestBotChef feliz={escena === 'entregado' || escena === 'manos' || escena === 'listo'} />
        <ManosChef escena={escena} />
      </g>

      {/* Mostrador de madera cálida */}
      <rect y="138" width="320" height="52" fill="#B97A4B" />
      <rect y="135" width="320" height="7" rx="2" fill="#DC9A62" />
      <path d="M0 160 H320 M0 177 H320" stroke="#A46A3F" strokeWidth="2" opacity="0.55" />

      {escena === 'comanda' && <Comanda />}
      {escena === 'manos' && <VistoBueno />}
      {escena === 'plancha' && <Plancha />}
      {escena === 'bebidas' && <Bebidas uid={uid} />}
      {escena === 'listo' && <Listo />}
      {escena === 'entregado' && <Entregado />}
    </svg>
  );
}

function Utensilios() {
  return (
    <g opacity="0.85">
      <path d="M236 20 H308" stroke={C.metal} strokeWidth="3" strokeLinecap="round" />
      <path d="M252 21 V50" stroke={C.metal} strokeWidth="2.4" />
      <rect x="245" y="49" width="14" height="13" rx="2" fill={C.rin} />
      <path d="M274 21 V48" stroke={C.metal} strokeWidth="2.4" />
      <circle cx="274" cy="55" r="7.5" fill={C.rin} />
      <path d="M296 21 V30" stroke={C.metal} strokeWidth="2.4" />
      <path d="M296 30 C288 40 290 58 296 60 C302 58 304 40 296 30 Z M296 30 V60" stroke={C.rin} strokeWidth="1.6" fill="none" />
    </g>
  );
}

/* Bata blanca de chef de doble botonadura dorada + pañoleta dorada Gestek */
function TorsoChef() {
  return (
    <g>
      {/* Cuello metálico de GestBot */}
      <rect x="104" y="74" width="12" height="10" rx="2" fill={C.metalOscuro} />
      {/* Bata blanca de chef */}
      <path
        d="M78 96 C78 86 84 82 94 82 L126 82 C136 82 142 86 142 96 L146 190 L74 190 Z"
        fill={C.bata}
        stroke={C.bataLinea}
        strokeWidth="1.2"
      />
      {/* Solapa cruzada de chef */}
      <path d="M96 82 L117 104 L117 142 L94 142 Z" fill={C.bataSombra} opacity="0.65" />
      <path d="M117 86 V142" stroke={C.bataLinea} strokeWidth="1.2" />
      {/* Doble botonadura dorada */}
      {[99, 111, 123].map((y) => (
        <g key={y}>
          <circle cx="104" cy={y} r="2.2" fill={C.oroOscuro} />
          <circle cx="114" cy={y} r="2.2" fill={C.oroOscuro} />
        </g>
      ))}
      {/* Pañoleta dorada de chef */}
      <path d="M98 81 Q110 92 122 81 L119 88 Q110 95 101 88 Z" fill={C.oro} stroke={C.oroOscuro} strokeWidth="0.9" />
      <path d="M107 88 L113 88 L115 99 L110 103 L105 99 Z" fill={C.oroOscuro} />
      {/* Delantal frontal */}
      <path d="M91 124 L129 124 L132 190 L88 190 Z" fill="#F8FAFC" stroke={C.bataLinea} strokeWidth="1" />
    </g>
  );
}

/* Cabeza de GestBot con visor oscuro, ojitos dorados expresivos y gorro toque de chef */
function CabezaGestBotChef({ feliz }) {
  return (
    <g transform="translate(110 53) scale(1.42) translate(-54 -24)">
      {/* Gorro toque blanco de chef */}
      <g>
        <circle cx="43.5" cy="1.5" r="7.6" fill={C.bata} stroke={C.bataLinea} strokeWidth="0.8" />
        <circle cx="64.5" cy="1.5" r="7.6" fill={C.bata} stroke={C.bataLinea} strokeWidth="0.8" />
        <circle cx="54" cy="-3.2" r="9.4" fill={C.bata} stroke={C.bataLinea} strokeWidth="0.8" />
        <circle cx="44" cy="2" r="7" fill={C.bata} />
        <circle cx="64" cy="2" r="7" fill={C.bata} />
        <circle cx="54" cy="-2.8" r="8.6" fill={C.bata} />
        <rect x="37.5" y="4.5" width="33" height="8.5" rx="2.4" fill={C.bata} stroke={C.bataLinea} strokeWidth="0.9" />
        <path d="M45 6 V11.5 M54 6 V11.5 M63 6 V11.5" stroke={C.bataSombra} strokeWidth="1.2" />
        {/* Franja dorada en el gorro */}
        <rect x="38" y="10.8" width="32" height="2" rx="1" fill={C.oro} />
      </g>

      {/* Audífonos / orejas doradas de GestBot */}
      <rect x="33.5" y="18.5" width="4.8" height="12.5" rx="2.4" fill={C.oroOscuro} />
      <rect x="34.5" y="19.5" width="2.4" height="10.5" rx="1.2" fill={C.oro} />
      <rect x="69.7" y="18.5" width="4.8" height="12.5" rx="2.4" fill={C.oroOscuro} />
      <rect x="71" y="19.5" width="2.4" height="10.5" rx="1.2" fill={C.oro} />

      {/* Carcasa metálica de GestBot */}
      <rect x="37" y="11.5" width="34" height="27.5" rx="9" fill={C.casco} stroke="#36415C" strokeWidth="1.2" />
      {/* Visor oscuro interior */}
      <rect x="40.2" y="14.5" width="27.6" height="21.5" rx="6.5" fill={C.visor} />
      {/* Reflejo cristal en visor */}
      <path d="M43 17.5 Q50 15.5 58 17" stroke="#FFFFFF" strokeOpacity="0.16" strokeWidth="1.3" fill="none" strokeLinecap="round" />

      {/* Ojos dorados con parpadeo */}
      <g style={centro} className="gk-chef-parpadeo">
        {feliz ? (
          <>
            <path d="M45.5 24.5 Q48.2 21 51 24.5" stroke={C.oro} strokeWidth="2.4" fill="none" strokeLinecap="round" />
            <path d="M57 24.5 Q59.8 21 62.5 24.5" stroke={C.oro} strokeWidth="2.4" fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="48.2" cy="24" r="3" fill={C.oro} />
            <circle cx="59.8" cy="24" r="3" fill={C.oro} />
            <circle cx="49.1" cy="22.9" r="0.9" fill="#FFFDF5" />
            <circle cx="60.7" cy="22.9" r="0.9" fill="#FFFDF5" />
          </>
        )}
      </g>

      {/* Sonrisa dorada */}
      <path d="M48.5 30.2 Q54 34 59.5 30.2" stroke={C.oro} strokeWidth="2" fill="none" strokeLinecap="round" />
    </g>
  );
}

function BrazoChef({ d, mano }) {
  return (
    <g>
      <path d={d} stroke={C.bata} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <path d={d} stroke={C.bataLinea} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" fill="none" opacity="0.25" />
      <circle cx={mano[0]} cy={mano[1]} r="5.5" fill={C.casco} stroke={C.oro} strokeWidth="1.4" />
    </g>
  );
}

function ManosChef({ escena }) {
  const apoyada = <BrazoChef d="M84 94 Q74 116 88 132" mano={[90, 133]} />;
  switch (escena) {
    case 'comanda':
      return (
        <g>
          <path d="M84 94 Q80 112 94 116 M136 94 Q140 112 126 116" stroke={C.bata} strokeWidth="10" strokeLinecap="round" fill="none" />
          <rect x="92" y="98" width="36" height="34" rx="2.5" fill={C.bata} stroke={C.bataLinea} />
          <path d="M97 105 H113 M97 111 H123 M97 117 H117 M97 123 H121" stroke={C.metal} strokeWidth="2" strokeLinecap="round" />
          <circle cx="96" cy="117" r="5.5" fill={C.casco} stroke={C.oro} strokeWidth="1.4" />
          <circle cx="124" cy="117" r="5.5" fill={C.casco} stroke={C.oro} strokeWidth="1.4" />
        </g>
      );
    case 'manos':
      return (
        <g>
          {apoyada}
          <g style={en(136, 94)} className="gk-chef-saludo">
            <path d="M136 94 Q158 92 158 70" stroke={C.bata} strokeWidth="10" strokeLinecap="round" fill="none" />
            <rect x="154.6" y="48" width="6.4" height="13" rx="3.2" fill={C.oro} />
            <circle cx="158" cy="65" r="6.5" fill={C.casco} stroke={C.oro} strokeWidth="1.5" />
          </g>
        </g>
      );
    case 'plancha':
      return (
        <g>
          {apoyada}
          <path d="M136 94 Q152 120 168 118" stroke={C.bata} strokeWidth="10" strokeLinecap="round" fill="none" />
        </g>
      );
    case 'bebidas':
      return (
        <g>
          {apoyada}
          <g style={en(136, 94)} className="gk-chef-agitar">
            <path d="M136 94 Q160 92 160 64" stroke={C.bata} strokeWidth="10" strokeLinecap="round" fill="none" />
            <rect x="151" y="24" width="18" height="34" rx="4" fill="#C9D3E6" />
            <rect x="151" y="38" width="18" height="5" fill="#AAB6CF" />
            <rect x="153.5" y="16" width="13" height="9" rx="2.5" fill="#9FB0CC" />
            <path d="M155.5 28 V54" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" opacity="0.6" />
            <circle cx="160" cy="60" r="5.5" fill={C.casco} stroke={C.oro} strokeWidth="1.4" />
          </g>
          {[[176, 30, 0], [144, 22, 0.5], [178, 50, 1]].map(([x, y, s]) => (
            <circle key={x} cx={x} cy={y} r="2.2" fill="#7FD3FF" style={conRetraso(centro, s)} className="gk-chef-brillo" />
          ))}
        </g>
      );
    case 'listo':
      return (
        <g>
          {apoyada}
          <path d="M136 94 Q150 108 156 104" stroke={C.bata} strokeWidth="10" strokeLinecap="round" fill="none" />
          <BolsaGestek x={152} y={92} />
          <circle cx="158" cy="104" r="5.5" fill={C.casco} stroke={C.oro} strokeWidth="1.4" />
        </g>
      );
    default:
      return (
        <g>
          <BrazoChef d="M84 94 Q68 76 70 56" mano={[70, 53]} />
          <BrazoChef d="M136 94 Q152 76 150 56" mano={[150, 53]} />
        </g>
      );
  }
}

function BolsaGestek({ x, y }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M12 0 Q26 -16 40 0" stroke={C.oroOscuro} strokeWidth="4" fill="none" strokeLinecap="round" />
      <path d="M4 0 H48 L52 42 H0 Z" fill={C.casco} stroke={C.oroOscuro} strokeWidth="1" />
      <path d="M4 0 H48 L47.4 7 H4.6 Z" fill={C.oro} />
      <circle cx="26" cy="24" r="8" fill={C.oro} fillOpacity="0.2" stroke={C.oro} strokeWidth="1.6" />
      <path d="M22.5 24 L25 26.5 L30 21.5" stroke={C.oro} strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

function Campana({ x }) {
  return (
    <g>
      <g style={en(x, 104)} className="gk-chef-ondas">
        <path d={`M${x - 15} 104 Q${x} 92 ${x + 15} 104`} stroke={C.oro} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      </g>
      <g style={conRetraso(en(x, 104), 0.5)} className="gk-chef-ondas">
        <path d={`M${x - 22} 100 Q${x} 84 ${x + 22} 100`} stroke={C.oro} strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.7" />
      </g>
      <g style={en(x, 133)} className="gk-chef-campana">
        <circle cx={x} cy="113.5" r="3" fill={C.oroOscuro} />
        <path d={`M${x - 14} 133 Q${x - 14} 116 ${x} 116 Q${x + 14} 116 ${x + 14} 133 Z`} fill={C.oro} />
        <path d={`M${x - 8} 124 Q${x - 7} 119 ${x - 2} 118`} stroke="#FFFFFF" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.65" />
      </g>
      <rect x={x - 18} y="132" width="36" height="5" rx="2" fill={C.oroOscuro} />
    </g>
  );
}

function Estrella({ x, y, t, retraso }) {
  const d = `M${x} ${y - t} Q${x + t * 0.18} ${y - t * 0.18} ${x + t} ${y} Q${x + t * 0.18} ${y + t * 0.18} ${x} ${y + t} Q${x - t * 0.18} ${y + t * 0.18} ${x - t} ${y} Q${x - t * 0.18} ${y - t * 0.18} ${x} ${y - t} Z`;
  return <path d={d} fill={C.oro} style={conRetraso(centro, retraso)} className="gk-chef-brillo" />;
}

function Comanda() {
  return (
    <g>
      <g style={abajo} className="gk-chef-imprimir">
        <rect x="208" y="72" width="32" height="42" fill="#FFFFFF" stroke={C.bataLinea} />
        <path d="M213 80 H229 M213 87 H235 M213 94 H231 M213 101 H235" stroke={C.metal} strokeWidth="2" strokeLinecap="round" />
      </g>
      <rect x="196" y="112" width="56" height="25" rx="4" fill="#3A4258" />
      <rect x="204" y="109" width="40" height="6" rx="2" fill={C.cascoSombra} />
      <circle cx="243" cy="127" r="2.6" fill="#22C55E" />
      <Campana x={284} />
    </g>
  );
}

function VistoBueno() {
  return (
    <g>
      <circle cx="236" cy="76" r="28" fill="none" stroke={C.verde} strokeWidth="3" style={centro} className="gk-chef-ondas" />
      <g style={centro} className="gk-chef-pop">
        <circle cx="236" cy="76" r="28" fill={C.verde} />
        <path d="M222 77 L231 86 L250 65" stroke="#FFFFFF" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <Estrella x={192} y={40} t={7} retraso={0} />
      <Estrella x={282} y={36} t={9} retraso={0.6} />
      <Estrella x={286} y={112} t={6} retraso={1.1} />
      <Estrella x={196} y={112} t={5} retraso={0.3} />
    </g>
  );
}

function Plancha() {
  const llamas = [214, 226, 238];
  return (
    <g>
      <rect x="190" y="126" width="74" height="12" rx="3" fill="#2B3245" />
      <circle cx="199" cy="132" r="2.4" fill={C.metal} />
      <circle cx="255" cy="132" r="2.4" fill={C.metal} />
      {llamas.map((x, i) => (
        <g key={x} style={conRetraso(abajo, i * 0.12)} className="gk-chef-llama">
          <path d={`M${x - 4.5} 126 Q${x - 5.5} 119 ${x} 113 Q${x + 5.5} 119 ${x + 4.5} 126 Z`} fill="#FF8A3D" />
          <path d={`M${x - 2.2} 126 Q${x - 2.6} 121 ${x} 117.5 Q${x + 2.6} 121 ${x + 2.2} 126 Z`} fill={C.oro} />
        </g>
      ))}
      <g style={en(168, 118)} className="gk-chef-sarten">
        <path d="M168 118 L199 115" stroke="#3A2A22" strokeWidth="5.5" strokeLinecap="round" />
        <ellipse cx="226" cy="114" rx="30" ry="7.5" fill={C.cascoSombra} />
        <ellipse cx="226" cy="112.5" rx="25.5" ry="5" fill="#2F3850" />
        <g style={centro} className="gk-chef-voltear">
          <ellipse cx="226" cy="108" rx="13" ry="4.6" fill="#7A4026" />
          <ellipse cx="226" cy="106.8" rx="10.5" ry="2.4" fill="#9A5634" />
          <path d="M219 107.6 l4 -2 M225 108 l4 -2 M231 107.6 l3 -1.6" stroke="#5A2E1A" strokeWidth="1.2" strokeLinecap="round" />
        </g>
      </g>
      <circle cx="168" cy="118" r="5.5" fill={C.casco} stroke={C.oro} strokeWidth="1.4" />
      {llamas.map((x, i) => (
        <path
          key={x}
          d={`M${x} 98 q-4 -6 0 -12 q4 -6 0 -12`}
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
          fill="none"
          opacity="0.65"
          style={{ animationDelay: `${i * 0.8}s` }}
          className="gk-chef-vapor"
        />
      ))}
    </g>
  );
}

function Bebidas({ uid }) {
  return (
    <g>
      <path d="M198 96 L228 96 L224 138 L202 138 Z" fill="#FFFFFF" opacity="0.14" />
      <g clipPath={`url(#${uid}-vaso)`}>
        <g style={abajo} className="gk-chef-llenar">
          <rect x="194" y="104" width="38" height="34" fill="#FF9F43" />
          <rect x="194" y="104" width="38" height="3" fill="#FFC078" />
        </g>
        <g className="gk-chef-flotar">
          <rect x="204" y="109" width="8" height="8" rx="1.6" fill="#FFFFFF" opacity="0.75" transform="rotate(12 208 113)" />
          <rect x="214" y="113" width="7" height="7" rx="1.4" fill="#FFFFFF" opacity="0.6" transform="rotate(-10 217.5 116.5)" />
        </g>
        {[[208, 133, 0], [216, 130, 0.5], [212, 135, 1]].map(([x, y, s]) => (
          <circle key={x} cx={x} cy={y} r="1.5" fill="#FFFFFF" style={{ animationDelay: `${s}s` }} className="gk-chef-burbuja" />
        ))}
      </g>
      <path d="M221 84 L214 126" stroke="#E5484D" strokeWidth="3" strokeLinecap="round" />
      <path d="M198 96 L228 96 L224 138 L202 138 Z" fill="none" stroke="#D6ECFF" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="229" cy="97" r="7" fill="#FFE066" stroke={C.oroOscuro} strokeWidth="1.5" />
      <path d="M229 90.5 V103.5 M222.5 97 H235.5" stroke={C.oroOscuro} strokeWidth="1" />

      <rect x="246" y="108" width="20" height="30" rx="3" fill="#E5484D" />
      <rect x="247" y="105" width="18" height="5" rx="2" fill="#C9D3E6" />
      <path d="M246 121 Q256 116 266 121" stroke="#FFFFFF" strokeWidth="2.4" fill="none" />
      <Estrella x={272} y={104} t={5} retraso={0.2} />
      <Estrella x={242} y={118} t={4} retraso={0.9} />
    </g>
  );
}

function Listo() {
  return (
    <g>
      <Campana x={262} />
      <g style={centro} className="gk-chef-pop">
        <rect x="160" y="12" width="96" height="30" rx="15" fill="#FFFFFF" stroke={C.bataLinea} />
        <path d="M168 38 L150 50 L180 40 Z" fill="#FFFFFF" />
        <text x="208" y="32" textAnchor="middle" fontSize="14.5" fontWeight="800" fill="#141417">
          ¡Listo!
        </text>
      </g>
    </g>
  );
}

function Entregado() {
  const colores = [C.oro, '#22C55E', '#FF5D73', '#38BDF8', '#B388FF'];
  const ys = [8, 28, 16, 4, 36, 20, 10, 30, 14, 26, 6, 40, 22, 12, 34, 18];
  const xs = [18, 40, 62, 150, 174, 196, 216, 238, 258, 280, 302, 28, 88, 128, 268, 312];
  return (
    <g>
      <BolsaGestek x={196} y={95} />
      <g style={centro} className="gk-chef-pop">
        <path d="M222 86 C210 76 206 68 212 62 C216 58 221 60 222 64 C223 60 228 58 232 62 C238 68 234 76 222 86 Z" fill="#FF5D73" />
      </g>
      <Estrella x={262} y={70} t={7} retraso={0.4} />
      <Estrella x={182} y={64} t={5} retraso={1} />
      {xs.map((x, i) => (
        <rect
          key={x}
          x={x}
          y={ys[i]}
          width="5"
          height="9"
          rx="1.2"
          fill={colores[i % colores.length]}
          style={conRetraso(centro, (i * 0.17) % 2.6, 2.4 + (i % 4) * 0.25)}
          className="gk-chef-confeti"
        />
      ))}
    </g>
  );
}
