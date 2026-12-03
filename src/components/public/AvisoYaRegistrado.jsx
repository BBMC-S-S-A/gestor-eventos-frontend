import { MENSAJE_YA_ESTABA } from '../../lib/confirmacionReserva.js';

/* La confirmación de quien ya estaba registrado y no recibe aquí su código
 * (ver `lib/confirmacionReserva.js`). Sólo el mensaje del servidor y «Listo»:
 * sin tarjeta, QR, enlace, descarga ni sub-eventos, porque sin código todos
 * ellos serían de mentira. La boleta le llega al correo con el que se registró.
 *
 * Sin dependencias más allá de React: así se puede pintar en una prueba. */
export default function AvisoYaRegistrado({ mensaje, onClose }) {
  return (
    <div className="text-center py-6" data-aviso="ya-registrado">
      <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-success/15 border border-success/30 mb-5">
        <svg className="w-7 h-7 text-success" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5} aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l9 6 9-6M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
        </svg>
      </div>
      <h2 className="text-2xl font-bold font-display text-text-1 tracking-tight mb-2">
        Ya estabas registrado
      </h2>
      <p className="text-sm text-text-2 mb-6 leading-relaxed max-w-sm mx-auto">
        {mensaje?.trim() || MENSAJE_YA_ESTABA}
      </p>
      <button type="button" onClick={onClose} className="btn-marca px-6 py-3 rounded-full text-sm font-semibold transition-all">
        Listo
      </button>
    </div>
  );
}
