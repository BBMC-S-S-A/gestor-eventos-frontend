/* src/features/gastronomia/GestBotChefEscena.jsx
 * GestBot Chef de cocina POS — robot compacto estilo WALL-E con acabados metálicos,
 * luz cálida de cocina moderna, gorro toque sombreado, logo real Gestek en el pecho,
 * orugas robóticas y ambos brazos articulados trabajando a la vez sin recortes. */
import { useEffect, useId, useState } from 'react';
import { NUDO_PATH, NUDO_VIEWBOX, NUDO_TRANSFORM } from '../../components/layout/GestekMark.jsx';

const CADA_ESCENA_MS = 6000;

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
  confirmado: 'Pedido confirmado · Comanda recibida en cocina',
  preparando: 'GestBot Chef salteando al fuego y preparando tu bebida a la vez...',
  listo: 'Empacado y caliente en el mostrador · ¡Listo para retirar!',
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
      <div key={escena} className="gk-chef-aparecer">
        <DibujoRobotChef escena={escena} compacto={compacto} />
      </div>
      <figcaption className="border-t border-border px-4 py-2.5 flex items-center justify-between gap-2 bg-surface-2/60">
        <span className="text-[13.5px] font-semibold text-text-1">{caption}</span>
      </figcaption>
    </figure>
  );
}

function LogoPequeno({ x, y, size, fill = '#FFDB65' }) {
  return (
    <svg x={x} y={y} width={size} height={size} viewBox={NUDO_VIEWBOX}>
      <g transform={NUDO_TRANSFORM} fill={fill}>
        <path d={NUDO_PATH} />
      </g>
    </svg>
  );
}

/* Escena completa en 380×205 con atmósfera de cocina cálida, iluminación cenital y cero recortes */
function DibujoRobotChef({ escena, compacto }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');

  return (
    <svg
      viewBox="0 0 380 205"
      aria-hidden="true"
      className={`block w-full ${compacto ? 'h-[175px]' : 'h-[205px]'}`}
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        {/* Fondo cálido de cocina gastro moderna */}
        <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1B1F2C" />
          <stop offset="68%" stopColor="#23293A" />
          <stop offset="100%" stopColor="#181C27" />
        </linearGradient>
        <radialGradient id={`${uid}-lamp`} cx="50%" cy="0%" r="75%">
          <stop offset="0%" stopColor="#FFDB65" stopOpacity="0.22" />
          <stop offset="55%" stopColor="#FFDB65" stopOpacity="0.06" />
          <stop offset="100%" stopColor="#FFDB65" stopOpacity="0" />
        </radialGradient>
        {/* Chasis metálico GestBot */}
        <linearGradient id={`${uid}-metal`} x1="0" y1="0" x2="0.3" y2="1">
          <stop offset="0%" stopColor="#4A5468" />
          <stop offset="48%" stopColor="#2B3242" />
          <stop offset="100%" stopColor="#161A24" />
        </linearGradient>
        <linearGradient id={`${uid}-brass`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFF1BD" />
          <stop offset="55%" stopColor="#E0B12B" />
          <stop offset="100%" stopColor="#9C7114" />
        </linearGradient>
        <radialGradient id={`${uid}-visor`} cx="50%" cy="35%" r="75%">
          <stop offset="0%" stopColor="#322811" />
          <stop offset="65%" stopColor="#12100A" />
          <stop offset="100%" stopColor="#07090D" />
        </radialGradient>
        <linearGradient id={`${uid}-toque`} x1="0" y1="0" x2="0.2" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="75%" stopColor="#F1F4FA" />
          <stop offset="100%" stopColor="#D7DFEE" />
        </linearGradient>
        <linearGradient id={`${uid}-wood`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#C98A55" />
          <stop offset="14%" stopColor="#A96E3E" />
          <stop offset="100%" stopColor="#7C4D2A" />
        </linearGradient>
        <linearGradient id={`${uid}-shaker`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#9AA9C2" />
          <stop offset="40%" stopColor="#EDF2FA" />
          <stop offset="75%" stopColor="#B8C5DB" />
          <stop offset="100%" stopColor="#74839E" />
        </linearGradient>
        <pattern id={`${uid}-tile`} width="28" height="16" patternUnits="userSpaceOnUse">
          <rect width="28" height="16" fill="none" stroke="#FFFFFF" strokeOpacity="0.045" strokeWidth="1" />
          <path d="M14 0 V8 M0 8 H28" stroke="#FFFFFF" strokeOpacity="0.04" strokeWidth="1" />
        </pattern>
        <clipPath id={`${uid}-vaso`}>
          <path d="M306 112 L332 112 L329 152 L309 152 Z" />
        </clipPath>
      </defs>

      {/* Pared de cocina con azulejo sutil + cono de luz cálida */}
      <rect width="380" height="154" fill={`url(#${uid}-bg)`} />
      <rect width="380" height="154" fill={`url(#${uid}-tile)`} />
      <ellipse cx="190" cy="18" rx="185" ry="125" fill={`url(#${uid}-lamp)`} />

      {/* Lámparas colgantes de cocina */}
      <g opacity="0.85">
        <path d="M68 0 V12" stroke="#5A647A" strokeWidth="2" />
        <path d="M56 16 Q68 8 80 16 Z" fill={`url(#${uid}-brass)`} />
        <ellipse cx="68" cy="16.5" rx="9" ry="2.2" fill="#FFF3C4" opacity="0.85" />

        <path d="M312 0 V12" stroke="#5A647A" strokeWidth="2" />
        <path d="M300 16 Q312 8 324 16 Z" fill={`url(#${uid}-brass)`} />
        <ellipse cx="312" cy="16.5" rx="9" ry="2.2" fill="#FFF3C4" opacity="0.85" />
      </g>

      {/* Repisa de utensilios sutil cuando está preparando */}
      {escena === 'preparando' && (
        <g opacity="0.65">
          <rect x="20" y="34" width="66" height="3.5" rx="1.7" fill="#5D677D" />
          <path d="M34 37.5 V52" stroke="#7D88A1" strokeWidth="1.8" />
          <rect x="29" y="51" width="10" height="10" rx="2" fill="#3B4459" stroke="#7D88A1" strokeWidth="1" />
          <path d="M54 37.5 V50" stroke="#7D88A1" strokeWidth="1.8" />
          <circle cx="54" cy="56" r="5.5" fill="#3B4459" stroke="#7D88A1" strokeWidth="1" />
          <path d="M72 37.5 V47" stroke="#7D88A1" strokeWidth="1.8" />
          <ellipse cx="72" cy="54" rx="3.5" ry="7" fill="none" stroke="#7D88A1" strokeWidth="1.4" />
        </g>
      )}

      {/* Robot compacto GestBot Chef estilo WALL-E */}
      <g className={escena === 'entregado' ? 'gk-chef-saltar' : 'gk-chef-flotar'}>
        <RobotWalleChef escena={escena} uid={uid} />
      </g>

      {/* Mostrador de madera cálida con borde iluminado */}
      <rect y="152" width="380" height="53" fill={`url(#${uid}-wood)`} />
      <rect y="150" width="380" height="5" fill="#E3A56C" opacity="0.85" />
      <path d="M0 172 H380 M0 190 H380" stroke="#623B1F" strokeWidth="1.5" opacity="0.35" />

      {/* Escena del mostrador */}
      {escena === 'confirmado' && <EscenaConfirmado uid={uid} />}
      {escena === 'preparando' && <EscenaPreparando uid={uid} />}
      {escena === 'listo' && <EscenaListo uid={uid} />}
      {escena === 'entregado' && <EscenaEntregado uid={uid} />}
    </svg>
  );
}

/* GestBot Chef estilo WALL-E: chasis cúbico compacto, orugas visibles, cuello resorte,
 * cabeza visor expresiva con gorro toque sombreado y dos brazos robóticos articulados */
function RobotWalleChef({ escena, uid }) {
  const cx = escena === 'preparando' ? 156 : 114;
  const feliz = escena === 'confirmado' || escena === 'listo' || escena === 'entregado';

  return (
    <g transform={`translate(${cx} 0)`}>
      {/* Sombra suave detrás del mostrador */}
      <ellipse cx="0" cy="151" rx="38" ry="6" fill="#0B0D14" opacity="0.45" />

      {/* Mini orugas robóticas estilo WALL-E con ruedas doradas */}
      <g>
        <rect x="-35" y="135" width="24" height="16" rx="7.5" fill="#121620" stroke="#535E75" strokeWidth="1.5" />
        <circle cx="-28" cy="143" r="3.2" fill={`url(#${uid}-brass)`} />
        <circle cx="-18" cy="143" r="3.2" fill={`url(#${uid}-brass)`} />

        <rect x="11" y="135" width="24" height="16" rx="7.5" fill="#121620" stroke="#535E75" strokeWidth="1.5" />
        <circle cx="18" cy="143" r="3.2" fill={`url(#${uid}-brass)`} />
        <circle cx="28" cy="143" r="3.2" fill={`url(#${uid}-brass)`} />
      </g>

      {/* Chasis cúbico metálico compacto con bisel dorado */}
      <rect x="-27" y="92" width="54" height="47" rx="12" fill={`url(#${uid}-metal)`} stroke="#D6A526" strokeWidth="1.5" strokeOpacity="0.8" />
      {/* Mini delantal blanco de chef sujeto con tirantes al chasis */}
      <path d="M-19 103 H19 L22 138 H-22 Z" fill={`url(#${uid}-toque)`} stroke="#C6D0E3" strokeWidth="1" />
      <path d="M-15 95 V103 M15 95 V103" stroke="#E0B12B" strokeWidth="2.2" strokeLinecap="round" />
      {/* Logo oficial Gestek en el delantal */}
      <LogoPequeno x={-9} y={110} size={18} fill="#C7961C" />
      {/* Pañoleta dorada */}
      <path d="M-13 91 Q0 99 13 91 L9.5 97.5 Q0 102 -9.5 97.5 Z" fill={`url(#${uid}-brass)`} />

      {/* Cuello telescópico articulado */}
      <rect x="-5.5" y="79" width="11" height="13" rx="3" fill="#2A3142" stroke="#566178" strokeWidth="1" />
      <path d="M-5 83.5 H5 M-5 87.5 H5" stroke="#D6A526" strokeWidth="1.2" opacity="0.8" />

      {/* Cabeza con inclinación animada y gorro toque completo */}
      <g style={en(0, 78)} className="gk-chef-cabeza">
        {/* Gorro de chef esponjoso sombreado */}
        <g transform="rotate(-6 0 42)">
          <circle cx="-12" cy="26" r="9" fill={`url(#${uid}-toque)`} stroke="#C6D0E3" strokeWidth="0.9" />
          <circle cx="12" cy="26" r="9" fill={`url(#${uid}-toque)`} stroke="#C6D0E3" strokeWidth="0.9" />
          <circle cx="0" cy="20" r="11" fill={`url(#${uid}-toque)`} stroke="#C6D0E3" strokeWidth="0.9" />
          <circle cx="-11" cy="27" r="8" fill="#FFFFFF" />
          <circle cx="11" cy="27" r="8" fill="#FFFFFF" />
          <circle cx="0" cy="21" r="10" fill="#FFFFFF" />
          <rect x="-19" y="30" width="38" height="10" rx="3" fill={`url(#${uid}-toque)`} stroke="#C6D0E3" strokeWidth="0.9" />
          <rect x="-18" y="36.5" width="36" height="2.4" rx="1.2" fill={`url(#${uid}-brass)`} />
        </g>

        {/* Orejas de latón */}
        <rect x="-29" y="51" width="6" height="15" rx="3" fill={`url(#${uid}-brass)`} />
        <rect x="23" y="51" width="6" height="15" rx="3" fill={`url(#${uid}-brass)`} />

        {/* Carcasa y visor binocular redondeado */}
        <rect x="-24" y="42" width="48" height="38" rx="13" fill={`url(#${uid}-metal)`} stroke="#D6A526" strokeWidth="1.4" strokeOpacity="0.85" />
        <rect x="-19.5" y="46.5" width="39" height="29" rx="9.5" fill={`url(#${uid}-visor)`} stroke="#D6A526" strokeWidth="0.9" strokeOpacity="0.4" />
        {/* Brillo cristal en esquina superior del visor */}
        <path d="M-15 51 Q-10 48 -4 49" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" opacity="0.22" fill="none" />

        {/* Ojos expresivos brillantes */}
        <g style={centro} className="gk-chef-parpadeo">
          {feliz ? (
            <>
              <path d="M-11.5 59 Q-7.5 53.5 -3.5 59" stroke="#FFE694" strokeWidth="2.8" fill="none" strokeLinecap="round" />
              <path d="M3.5 59 Q7.5 53.5 11.5 59" stroke="#FFE694" strokeWidth="2.8" fill="none" strokeLinecap="round" />
            </>
          ) : (
            <>
              <ellipse cx="-7.8" cy="58.5" rx="3.9" ry="4.4" fill="#FFE694" />
              <ellipse cx="7.8" cy="58.5" rx="3.9" ry="4.4" fill="#FFE694" />
              <circle cx="-6.5" cy="56.8" r="1.3" fill="#FFFFFF" />
              <circle cx="9.1" cy="56.8" r="1.3" fill="#FFFFFF" />
            </>
          )}
        </g>
        <path
          d={feliz ? 'M-6.5 66 Q0 71 6.5 66' : 'M-5 67 Q0 70 5 67'}
          stroke="#FFE694"
          strokeWidth="2.1"
          fill="none"
          strokeLinecap="round"
        />
      </g>

      {/* Brazos mecánicos articulados (hombros con bisagra dorada + pinza robótica) */}
      {escena === 'confirmado' && (
        <>
          <circle cx="-27" cy="107" r="4.2" fill={`url(#${uid}-brass)`} />
          <path d="M-27 107 Q-40 122 -27 139" stroke="#363F54" strokeWidth="7" strokeLinecap="round" fill="none" />
          <circle cx="-26" cy="140" r="4.6" fill="#1A1F2C" stroke="#FFDB65" strokeWidth="1.5" />

          <circle cx="27" cy="107" r="4.2" fill={`url(#${uid}-brass)`} />
          <g style={en(27, 107)} className="gk-chef-saludo">
            <path d="M27 107 Q49 101 52 78" stroke="#363F54" strokeWidth="7" strokeLinecap="round" fill="none" />
            <circle cx="52" cy="75" r="5.5" fill="#1A1F2C" stroke="#FFDB65" strokeWidth="1.6" />
            <rect x="49" y="59" width="6" height="12" rx="3" fill={`url(#${uid}-brass)`} />
          </g>
        </>
      )}

      {escena === 'preparando' && (
        <>
          {/* Brazo izquierdo robótico agitando la coctelera cromada */}
          <circle cx="-27" cy="107" r="4.2" fill={`url(#${uid}-brass)`} />
          <g style={en(-27, 107)} className="gk-chef-agitar">
            <path d="M-27 107 Q-52 100 -54 74" stroke="#363F54" strokeWidth="7" strokeLinecap="round" fill="none" />
            <rect x="-63" y="37" width="18" height="33" rx="4.5" fill={`url(#${uid}-shaker)`} stroke="#6E7D99" strokeWidth="1" />
            <rect x="-60" y="29" width="12" height="9" rx="2.5" fill="#B5C3DA" stroke="#6E7D99" strokeWidth="0.9" />
            <circle cx="-54" cy="71" r="5.5" fill="#1A1F2C" stroke="#FFDB65" strokeWidth="1.6" />
          </g>

          {/* Brazo derecho robótico salteando la sartén al ritmo del fuego */}
          <circle cx="27" cy="107" r="4.2" fill={`url(#${uid}-brass)`} />
          <g style={en(27, 107)} className="gk-chef-brazo-der">
            <path d="M27 107 Q45 124 62 124" stroke="#363F54" strokeWidth="7" strokeLinecap="round" fill="none" />
            <circle cx="62" cy="124" r="5.5" fill="#1A1F2C" stroke="#FFDB65" strokeWidth="1.6" />
          </g>
        </>
      )}

      {escena === 'listo' && (
        <>
          <circle cx="-27" cy="107" r="4.2" fill={`url(#${uid}-brass)`} />
          <path d="M-27 107 Q-40 122 -27 139" stroke="#363F54" strokeWidth="7" strokeLinecap="round" fill="none" />

          <circle cx="27" cy="107" r="4.2" fill={`url(#${uid}-brass)`} />
          <path d="M27 107 Q44 118 56 114" stroke="#363F54" strokeWidth="7" strokeLinecap="round" fill="none" />
          <BolsaGestek x={50} y={102} />
          <circle cx="56" cy="114" r="5.5" fill="#1A1F2C" stroke="#FFDB65" strokeWidth="1.6" />
        </>
      )}

      {escena === 'entregado' && (
        <>
          <circle cx="-27" cy="107" r="4.2" fill={`url(#${uid}-brass)`} />
          <path d="M-27 107 Q-48 86 -43 63" stroke="#363F54" strokeWidth="7" strokeLinecap="round" fill="none" />
          <circle cx="-43" cy="60" r="5.5" fill="#1A1F2C" stroke="#FFDB65" strokeWidth="1.6" />

          <circle cx="27" cy="107" r="4.2" fill={`url(#${uid}-brass)`} />
          <path d="M27 107 Q48 86 43 63" stroke="#363F54" strokeWidth="7" strokeLinecap="round" fill="none" />
          <circle cx="43" cy="60" r="5.5" fill="#1A1F2C" stroke="#FFDB65" strokeWidth="1.6" />
        </>
      )}
    </g>
  );
}

function EscenaConfirmado({ uid }) {
  return (
    <g>
      {/* Impresora térmica POS sacando comanda */}
      <g style={abajo} className="gk-chef-imprimir">
        <rect x="214" y="88" width="32" height="38" rx="2" fill="#FFFFFF" stroke="#CFD8E8" />
        <path d="M220 96 H236 M220 102 H241 M220 108 H238" stroke="#7A869F" strokeWidth="2" strokeLinecap="round" />
      </g>
      <rect x="202" y="124" width="56" height="27" rx="5" fill={`url(#${uid}-metal)`} stroke="#556078" strokeWidth="1.2" />
      <rect x="210" y="128" width="40" height="3" rx="1.5" fill="#0F131C" />
      <circle cx="247" cy="139" r="3" fill="#22C55E" />

      {/* Visto bueno brillante con ondas */}
      <circle cx="312" cy="82" r="25" fill="none" stroke="#22C55E" strokeWidth="2.8" style={centro} className="gk-chef-ondas" />
      <g style={centro} className="gk-chef-pop">
        <circle cx="312" cy="82" r="24" fill="#16A34A" stroke="#FFDB65" strokeWidth="1.6" />
        <path d="M300 83 L308 91 L324 73" stroke="#FFFFFF" strokeWidth="5.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </g>
      <Estrella x={274} y={48} t={6} retraso={0} />
      <Estrella x={348} y={44} t={7} retraso={0.5} />
    </g>
  );
}

function EscenaPreparando({ uid }) {
  const llamas = [234, 246, 258];
  return (
    <g>
      {/* Estufa / parrilla metálica */}
      <rect x="216" y="139" width="66" height="12" rx="3.5" fill="#1F2534" stroke="#4D576E" strokeWidth="1.1" />
      <circle cx="228" cy="145" r="2.2" fill="#FF8A3D" />
      <circle cx="237" cy="145" r="2.2" fill="#FFDB65" />

      {/* Llamas vivas tricolor */}
      {llamas.map((x, i) => (
        <g key={x} style={conRetraso(abajo, i * 0.12)} className="gk-chef-llama">
          <path d={`M${x - 4.5} 139 Q${x - 5.5} 130 ${x} 123 Q${x + 5.5} 130 ${x + 4.5} 139 Z`} fill="#FF6B35" />
          <path d={`M${x - 2.4} 139 Q${x - 2.6} 133 ${x} 128 Q${x + 2.6} 133 ${x + 2.4} 139 Z`} fill="#FFDB65" />
        </g>
      ))}

      {/* Sartén salteando comida */}
      <g style={en(218, 124)} className="gk-chef-sarten">
        <path d="M218 124 L234 122" stroke="#4A3428" strokeWidth="5.5" strokeLinecap="round" />
        <ellipse cx="248" cy="123" rx="26" ry="6.8" fill="#141822" stroke="#4E5870" strokeWidth="1.2" />
        <g style={centro} className="gk-chef-voltear">
          <ellipse cx="248" cy="116" rx="12.5" ry="4.4" fill="#8C4828" />
          <ellipse cx="248" cy="115" rx="9.5" ry="2.2" fill="#B5653B" />
          <circle cx="244" cy="113" r="1.4" fill="#4ADE80" />
          <circle cx="252" cy="114" r="1.4" fill="#FFDB65" />
        </g>
      </g>

      {/* Vapor aromático */}
      {llamas.map((x, i) => (
        <path key={x} d={`M${x} 105 q-3.5 -5 0 -10 q3.5 -5 0 -10`} stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" fill="none" opacity="0.6" style={{ animationDelay: `${i * 0.7}s` }} className="gk-chef-vapor" />
      ))}

      {/* Vaso de bebida fría llenándose con burbujas */}
      <path d="M306 112 L332 112 L329 152 L309 152 Z" fill="#FFFFFF" opacity="0.14" />
      <g clipPath={`url(#${uid}-vaso)`}>
        <g style={abajo} className="gk-chef-llenar">
          <rect x="302" y="118" width="34" height="35" fill="#FF9F43" />
          <rect x="302" y="118" width="34" height="3.5" fill="#FFD194" />
        </g>
        {[[315, 146, 0], [322, 141, 0.5], [318, 148, 1]].map(([x, y, s]) => (
          <circle key={x} cx={x} cy={y} r="1.5" fill="#FFFFFF" style={{ animationDelay: `${s}s` }} className="gk-chef-burbuja" />
        ))}
      </g>
      <path d="M326 100 L320 139" stroke="#F87171" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M306 112 L332 112 L329 152 L309 152 Z" fill="none" stroke="#DCEBFF" strokeWidth="1.6" />
      <circle cx="333" cy="113" r="6" fill="#FFE066" stroke="#D6A526" strokeWidth="1.3" />

      <Estrella x={92} y={44} t={5} retraso={0.2} />
      <Estrella x={288} y={66} t={6} retraso={0.8} />
    </g>
  );
}

function EscenaListo({ uid }) {
  return (
    <g>
      {/* Globo ¡Listo! cómodo y totalmente visible dentro del encuadre */}
      <g style={centro} className="gk-chef-pop">
        <rect x="200" y="34" width="114" height="34" rx="17" fill="#141824" stroke="#FFDB65" strokeWidth="1.6" />
        <text x="257" y="56" textAnchor="middle" fontSize="14.5" fontWeight="800" fill="#FFDB65" fontFamily="system-ui, sans-serif">
          ¡Pedido listo!
        </text>
      </g>
      {/* Campana de servicio dorada sonando */}
      <g style={abajo} className="gk-chef-campana">
        <path d="M266 150 A22 22 0 0 1 310 150 Z" fill={`url(#${uid}-brass)`} />
        <rect x="262" y="148" width="52" height="5" rx="2.5" fill="#A67A16" />
        <circle cx="288" cy="126" r="3.6" fill="#FFF1BD" />
      </g>
      <path d="M270 116 Q288 106 306 116" fill="none" stroke="#FFDB65" strokeWidth="2.4" strokeLinecap="round" style={centro} className="gk-chef-ondas" />
      <Estrella x={338} y={84} t={6.5} retraso={0.3} />
    </g>
  );
}

function EscenaEntregado() {
  const confeti = [
    { x: 186, color: '#FFDB65', s: 0 },
    { x: 222, color: '#39D38C', s: 0.45 },
    { x: 256, color: '#60A5FA', s: 0.9 },
    { x: 292, color: '#F472B6', s: 1.35 },
    { x: 326, color: '#A78BFA', s: 1.8 },
    { x: 352, color: '#FF8A3D', s: 2.2 },
  ];
  return (
    <g>
      <BolsaGestek x={244} y={102} />
      <g style={centro} className="gk-chef-pop">
        <path d="M270 68 C270 60 256 60 256 70 C256 79 270 87 270 92 C270 87 284 79 284 70 C284 60 270 60 270 68 Z" fill="#FB7185" />
      </g>
      {confeti.map((c) => (
        <rect
          key={c.x}
          x={c.x}
          y="16"
          width="7.5"
          height="5"
          rx="1.5"
          fill={c.color}
          style={{ animationDelay: `${c.s}s` }}
          className="gk-chef-confeti"
        />
      ))}
      <Estrella x={208} y={64} t={7} retraso={0.2} />
      <Estrella x={324} y={76} t={6} retraso={0.7} />
    </g>
  );
}

function BolsaGestek({ x, y }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path d="M14 4 A12 12 0 0 1 38 4" fill="none" stroke="#E0B12B" strokeWidth="3.6" strokeLinecap="round" />
      <rect y="4" width="52" height="46" rx="7" fill="#181D2B" stroke="#E0B12B" strokeWidth="1.5" />
      <rect y="4" width="52" height="7" rx="3" fill="#2A3144" />
      <LogoPequeno x={14} y={18} size={24} fill="#FFDB65" />
    </g>
  );
}

function Estrella({ x, y, t, retraso }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <path
        d={`M0 ${-t} L${t * 0.28} ${-t * 0.28} L${t} 0 L${t * 0.28} ${t * 0.28} L0 ${t} L${-t * 0.28} ${t * 0.28} L${-t} 0 L${-t * 0.28} ${-t * 0.28} Z`}
        fill="#FFDB65"
        style={conRetraso(centro, retraso)}
        className="gk-chef-brillo"
      />
    </g>
  );
}
