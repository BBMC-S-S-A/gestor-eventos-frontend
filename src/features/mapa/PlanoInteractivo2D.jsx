/* src/features/mapa/PlanoInteractivo2D.jsx
 * Mapa 2D arquitectónico de navegación instantánea:
 * muestra con claridad cada zona, corredor, stand, local de comida, escenario y puerta
 * del evento SOFA 2026 para hacer clic directo y ver qué hay en cada lugar. */

import { ETIQUETA_CATEGORIA } from './catalogoRecintoDemo.js';

export default function PlanoInteractivo2D({
  lugares = [],
  seleccionado = null,
  origen = null,
  rutaSvg1000 = '',
  visitadasSet = new Set(),
  zoom = 1,
  temaMapa = null,
  esDemo = false,
  imagenPlanoUrl = '',
  onSeleccionar = null,
}) {
  const fondo = temaMapa?.fondo || '#0A0F1A';
  const piso = temaMapa?.piso || '#0F1728';
  const pasillos = temaMapa?.pasillos || '#1B2742';
  const paredes = temaMapa?.paredes || '#2D3C5C';
  const acento = temaMapa?.acento || '#FFDB65';
  const textoAcento = temaMapa?.textoBoton || '#141417';
  const usarImagenPropia = Boolean(imagenPlanoUrl && !String(imagenPlanoUrl).startsWith('data:image/svg'));

  return (
    <div className="relative overflow-auto rounded-2xl border" style={{ borderColor: paredes, backgroundColor: fondo }}>
      <div
        className="relative mx-auto aspect-[16/10] transition-all"
        style={{ width: `${zoom * 100}%`, minWidth: '100%' }}
      >
        {usarImagenPropia ? (
          <img
            src={imagenPlanoUrl}
            alt="Plano del recinto"
            className="block w-full h-full object-cover select-none"
          />
        ) : (
        <svg
          viewBox="0 0 1000 625"
          className="block w-full h-full select-none"
          aria-hidden="true"
        >
          <defs>
            <pattern id="gk-sofa-grid" width="28" height="28" patternUnits="userSpaceOnUse">
              <path d="M 28 0 L 0 0 0 28" fill="none" stroke={paredes} strokeWidth="1" opacity="0.4" />
            </pattern>
            <radialGradient id="gk-sofa-glow" cx="50%" cy="22%" r="46%">
              <stop offset="0%" stopColor={acento} stopOpacity="0.2" />
              <stop offset="100%" stopColor={acento} stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Base arquitectónica nocturna */}
          <rect width="1000" height="625" fill={fondo} />
          <rect width="1000" height="625" fill="url(#gk-sofa-grid)" />
          <rect width="1000" height="625" fill="url(#gk-sofa-glow)" />

          {/* Perímetro del recinto */}
          <rect x="28" y="24" width="944" height="576" rx="28" fill={piso} stroke={paredes} strokeWidth="2.5" />

          {/* Red de corredores peatonales iluminados */}
          <path
            d="M 105 535 L 895 535 M 500 220 L 500 535 M 200 130 L 200 535 M 800 130 L 800 535 M 200 350 L 800 350"
            fill="none"
            stroke={pasillos}
            strokeWidth="34"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M 105 535 L 895 535 M 500 220 L 500 535 M 200 130 L 200 535 M 800 130 L 800 535 M 200 350 L 800 350"
            fill="none"
            stroke={paredes}
            strokeWidth="1.5"
            strokeDasharray="8 8"
            strokeLinecap="round"
          />

          {/* ZONA 1: Escenario Principal y Arena Torneos (Norte Centro) */}
          <g>
            <rect x="342" y="48" width="316" height="252" rx="22" fill="#171E32" fillOpacity="0.65" stroke={acento} strokeWidth="2" strokeOpacity="0.65" />
            <rect x="392" y="64" width="216" height="42" rx="10" fill={acento} fillOpacity="0.18" stroke={acento} strokeWidth="1.5" />
            <text x="500" y="90" textAnchor="middle" fill={acento} fontSize="13" fontWeight="700" letterSpacing="1.5">
              ESCENARIO PRINCIPAL
            </text>
            <path d="M 382 138 Q 500 170 618 138" fill="none" stroke="#64748B" strokeWidth="2" strokeDasharray="5 5" />
            <path d="M 370 164 Q 500 198 630 164" fill="none" stroke="#475569" strokeWidth="2" strokeDasharray="5 5" />
            <rect x="385" y="216" width="230" height="66" rx="14" fill="#1E2740" stroke="#F59E0B" strokeOpacity="0.45" />
            <text x="500" y="253" textAnchor="middle" fill="#FDE68A" fontSize="11.5" fontWeight="700" letterSpacing="1.2">
              ARENA TORNEOS Y LLAVES
            </text>
          </g>

          {/* ZONA 2: Pabellón Cultura Geek y Expositores (Ala Oeste) */}
          <g>
            <rect x="54" y="54" width="266" height="352" rx="22" fill="#101D33" stroke="#38BDF8" strokeWidth="1.8" strokeOpacity="0.6" />
            <text x="187" y="84" textAnchor="middle" fill="#7DD3FC" fontSize="12.5" fontWeight="700" letterSpacing="1.4">
              {esDemo ? 'PABELLÓN CULTURA GEEK' : 'PABELLÓN DE EXPOSITORES'}
            </text>
            <rect x="74" y="106" width="102" height="72" rx="12" fill="#162846" stroke="#38BDF8" strokeOpacity="0.4" />
            <rect x="198" y="106" width="102" height="72" rx="12" fill="#162846" stroke="#38BDF8" strokeOpacity="0.4" />
            <rect x="74" y="196" width="102" height="72" rx="12" fill="#162846" stroke="#38BDF8" strokeOpacity="0.4" />
            <rect x="198" y="196" width="102" height="72" rx="12" fill="#162846" stroke="#38BDF8" strokeOpacity="0.4" />
            <rect x="116" y="286" width="142" height="74" rx="12" fill="#162846" stroke="#38BDF8" strokeOpacity="0.5" />
            <text x="187" y="388" textAnchor="middle" fill="#94A3B8" fontSize="11" fontWeight="600">
              {esDemo ? 'ARTIST ALLEY · MANGA · ROL · COSPLAY · RETRO' : 'STANDS · ACTIVACIONES · COMUNIDAD'}
            </text>
          </g>

          {/* ZONA 3: Plazoleta Gastronómica POS (Ala Este) */}
          <g>
            <rect x="680" y="54" width="266" height="352" rx="22" fill="#0D2224" stroke="#10B981" strokeWidth="1.8" strokeOpacity="0.6" />
            <text x="813" y="84" textAnchor="middle" fill="#6EE7B7" fontSize="12.5" fontWeight="700" letterSpacing="1.4">
              PLAZOLETA GASTRONÓMICA POS
            </text>
            <rect x="704" y="106" width="218" height="72" rx="12" fill="#113331" stroke="#10B981" strokeOpacity="0.45" />
            <rect x="704" y="196" width="218" height="72" rx="12" fill="#113331" stroke="#10B981" strokeOpacity="0.45" />
            <rect x="704" y="286" width="218" height="74" rx="12" fill="#113331" stroke="#10B981" strokeOpacity="0.4" />
            <text x="813" y="388" textAnchor="middle" fill="#94A3B8" fontSize="11" fontWeight="600">
              PEDIDOS DESDE TU CELULAR · RETIRO QR
            </text>
          </g>

          {/* ZONA 4: Lounge Rueda de Negocios (Centro Sur) */}
          <g>
            <ellipse cx="500" cy="412" rx="108" ry="54" fill="#201A3B" stroke="#A78BFA" strokeWidth="1.8" strokeOpacity="0.65" />
            <text x="500" y="452" textAnchor="middle" fill="#DDD6FE" fontSize="11" fontWeight="700" letterSpacing="1.1">
              RUEDA DE NEGOCIOS B2B
            </text>
          </g>

          {/* ZONA 5: Corredor Central y Puertas (Sur) */}
          <g>
            <rect x="96" y="498" width="808" height="74" rx="18" fill="#141C2E" stroke="#475569" strokeWidth="1.5" strokeDasharray="6 6" />
            <text x="500" y="562" textAnchor="middle" fill="#94A3B8" fontSize="11.5" fontWeight="700" letterSpacing="1.5">
              {esDemo
                ? 'CORREDOR CENTRAL · PUERTA NORTE CORFERIAS · INFORMACIÓN · REINGRESO'
                : 'CORREDOR CENTRAL · ACCESOS · INFORMACIÓN · REINGRESO'}
            </text>
          </g>

          {/* Ruta 2D trazada entre origen y destino */}
          {rutaSvg1000 && (
            <g>
              <polyline
                points={rutaSvg1000}
                fill="none"
                stroke={acento}
                strokeWidth="16"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity="0.22"
              />
              <polyline
                points={rutaSvg1000}
                fill="none"
                stroke={acento}
                strokeWidth="5.5"
                strokeDasharray="12 9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          )}
        </svg>
        )}

        {/* Capa de ruta sobre plano subido por el organizador */}
        {usarImagenPropia && rutaSvg1000 && (
          <svg viewBox="0 0 1000 625" className="pointer-events-none absolute inset-0 w-full h-full">
            <polyline points={rutaSvg1000} fill="none" stroke={acento} strokeWidth="16" strokeLinecap="round" strokeLinejoin="round" opacity="0.25" />
            <polyline points={rutaSvg1000} fill="none" stroke={acento} strokeWidth="5.5" strokeDasharray="12 9" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}

        {/* Pines compactos y limpios (nunca se superponen entre sí; el detalle completo abre a la derecha) */}
        {lugares.map((lugar) => {
          const activo = seleccionado?.id === lugar.id;
          const esOrigen = origen?.id === lugar.id;
          const visitada = visitadasSet.has(lugar.id);
          return (
            <button
              key={lugar.id}
              type="button"
              onClick={() => onSeleccionar?.(lugar)}
              style={{
                left: `${lugar.x}%`,
                top: `${lugar.y}%`,
                ...(activo ? { backgroundColor: acento, color: textoAcento, borderColor: fondo } : {}),
              }}
              className={`group -translate-x-1/2 -translate-y-1/2 absolute flex items-center gap-1.5 whitespace-nowrap rounded-full border-2 px-2.5 py-1 text-[11.5px] font-bold shadow-[0_6px_18px_rgba(0,0,0,0.65)] transition-all cursor-pointer ${
                activo
                  ? 'z-30 scale-115 ring-4 ring-white/20'
                  : visitada
                    ? 'z-20 border-emerald-400 bg-[#0B221B] text-emerald-300 hover:scale-110 hover:z-30'
                    : esOrigen
                      ? 'z-20 border-white bg-[#14644E] text-white hover:scale-110 hover:z-30'
                      : 'z-10 border-[#384664] bg-[#111827]/95 text-white hover:scale-110 hover:z-30'
              }`}
              title={`${lugar.nombre} (${ETIQUETA_CATEGORIA[lugar.tipo] || 'Punto'})`}
            >
              <span
                className="h-2 w-2 rounded-full shrink-0"
                style={{ backgroundColor: activo ? '#141417' : visitada ? '#10B981' : lugar.color }}
                aria-hidden="true"
              />
              <span>{lugar.codigo}</span>
              <span className="pointer-events-none hidden group-hover:block absolute -top-9 left-1/2 -translate-x-1/2 rounded-lg bg-[#0B101B] border border-[#FFDB65]/50 px-2.5 py-1 text-[11.5px] font-semibold text-white shadow-xl whitespace-nowrap">
                {lugar.nombre}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
