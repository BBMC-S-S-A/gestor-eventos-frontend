/* Marcos de dispositivo (solo CSS) para las capturas reales de public/producto.
   Las capturas las saca scripts/capturas-producto.mjs; las medidas de abajo son
   las de esas imágenes (en px CSS) para reservar el espacio y evitar saltos. */

// Medidas (ancho x alto) de cada WebP generado
export const MEDIDAS = {
  'boleteria-pc': [1016, 740], 'boleteria-cel': [390, 786],
  'dinero-pc': [1016, 740],
  'pagina-pc': [1280, 800], 'pagina-cel': [390, 844],
  'editor-pc': [1016, 740],
  'puerta-pc': [1016, 740], 'puerta-cel': [390, 786],
  'agenda-pc': [1016, 740], 'agenda-cel': [390, 615],
  'equipo-pc': [1016, 740], 'equipo-cel': [390, 786],
  'marca-pc': [1016, 740], 'marca-cel': [390, 786],
};

function Captura({ nombre, alt, className = '', prioridad = false }) {
  const [w, h] = MEDIDAS[nombre];
  return (
    <img
      src={`/producto/${nombre}.webp`}
      alt={alt}
      width={w}
      height={h}
      loading={prioridad ? 'eager' : 'lazy'}
      decoding="async"
      className={`block w-full h-auto ${className}`}
    />
  );
}

/* Computador portátil: pantalla con borde y base */
export function Laptop({ nombre, alt, className = '' }) {
  return (
    <figure className={`relative ${className}`}>
      <div className="rounded-t-2xl border border-border-2 bg-[#15171C] p-1.5 sm:p-2 shadow-card">
        <div className="rounded-lg overflow-hidden bg-bg">
          <Captura nombre={nombre} alt={alt} />
        </div>
      </div>
      <div className="mx-auto h-2.5 sm:h-3 w-[104%] -ml-[2%] rounded-b-2xl border border-t-0 border-border-2
                      bg-gradient-to-b from-surface-2 to-surface" />
    </figure>
  );
}

/* Teléfono: marco redondeado con muesca */
export function Telefono({ nombre, alt, className = '' }) {
  return (
    <figure className={`relative mx-auto ${className}`}>
      <div className="rounded-[2rem] border border-border-2 bg-[#15171C] p-2 shadow-card">
        <div className="relative rounded-[1.5rem] overflow-hidden bg-bg">
          <Captura nombre={nombre} alt={alt} />
          <span aria-hidden="true"
                className="absolute top-1.5 left-1/2 -translate-x-1/2 h-1 w-14 rounded-full bg-black/40" />
        </div>
      </div>
    </figure>
  );
}

/* Par pc + cel: en teléfono primero el celular y el portátil debajo;
   en pantallas grandes el portátil ocupa el ancho y el celular se solapa a un lado. */
export default function ParDispositivos({ pc, cel, altPc, altCel }) {
  return (
    <div className="relative">
      <div className="absolute -inset-4 bg-primary/8 blur-3xl rounded-full pointer-events-none" />
      <div className="relative flex flex-col gap-8 lg:block">
        {cel && (
          <div className="order-1 lg:order-none lg:absolute lg:-bottom-6 lg:right-0 lg:w-[25%] z-10">
            <Telefono nombre={cel} alt={altCel} className="max-w-[260px] lg:max-w-none" />
          </div>
        )}
        <div className={`order-2 lg:order-none ${cel ? 'lg:w-[86%]' : ''}`}>
          <Laptop nombre={pc} alt={altPc} />
        </div>
      </div>
    </div>
  );
}
