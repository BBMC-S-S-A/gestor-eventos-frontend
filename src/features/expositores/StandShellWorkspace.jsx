/* src/features/expositores/StandShellWorkspace.jsx — Shell profundo /e/:slug/stand (VI06, VI08).
 * Ficha del stand, Citas B2B, Escarapela con visibilidad por campo y Contactos escaneados. */

import { useState, lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import GLoader from '../../components/ui/GLoader.jsx';

const StandsTab = lazy(() => import('../../pages/events/tabs/StandsTab.jsx'));
const NetworkingTab = lazy(() => import('../../pages/events/tabs/NetworkingTab.jsx'));

export default function StandShellWorkspace({ evento, vista = 'ficha' }) {
  const [visibilidad, setVisibilidad] = useState({
    nombre: true,
    empresa: true,
    cargo: true,
    correo: true,
    telefono: false,
    linkedin: true,
  });

  if (vista === 'ficha') {
    return (
      <Suspense fallback={<GLoader message="Cargando mi stand…" />}>
        <StandsTab evento={evento} />
      </Suspense>
    );
  }

  if (vista === 'citas') {
    return (
      <Suspense fallback={<GLoader message="Cargando agenda de citas B2B…" />}>
        <NetworkingTab evento={evento} />
      </Suspense>
    );
  }

  if (vista === 'escarapela') {
    return (
      <div className="cristal-surface p-6 space-y-5 max-w-xl">
        <div>
          <h2 className="text-xl font-bold">Mi escarapela de networking (visibilidad por campo)</h2>
          <p className="text-[13px] text-text-2 mt-1">
            Controla exactamente qué campos se muestran cuando alguien escanea tu escarapela (el QR de networking nunca expone tu pase de acceso).
          </p>
        </div>

        <div className="space-y-2.5">
          {Object.entries(visibilidad).map(([campo, activo]) => (
            <label key={campo} className="flex items-center justify-between rounded-2xl border border-border-1 px-4 py-3 cursor-pointer">
              <span className="capitalize text-[14px] font-medium">{campo}</span>
              <input
                type="checkbox"
                checked={activo}
                onChange={() => setVisibilidad((v) => ({ ...v, [campo]: !v[campo] }))}
                className="h-5 w-5 accent-[#141417]"
              />
            </label>
          ))}
        </div>

        <Link to={`/explorar/${evento.slug}/conectar`} className="cristal-touch cristal-press inline-flex items-center justify-center rounded-2xl bg-[#141417] text-white px-5 py-2.5 text-[14px] font-semibold">
          Abrir escáner «Conectar» ↗
        </Link>
      </div>
    );
  }

  return (
    <div className="cristal-surface p-6 space-y-4">
      <h2 className="text-xl font-bold">Contactos y leads del stand</h2>
      <p className="text-[14px] text-text-2">
        Cada contacto escaneado con consentimiento mutuo queda vinculado a tu ficha de expositor en {evento.titulo}.
      </p>
      <div className="flex gap-2.5 flex-wrap">
        <Link to={`/explorar/${evento.slug}/conectar`} className="cristal-touch cristal-press rounded-2xl bg-[#FFDB65] text-[#141417] px-5 py-2.5 text-[14px] font-bold">
          Escanear nuevo contacto
        </Link>
        <Link to={`/explorar/${evento.slug}/rueda`} className="cristal-touch cristal-press rounded-2xl border border-border-1 px-5 py-2.5 text-[14px] font-semibold">
          Ver rueda de negocios
        </Link>
      </div>
    </div>
  );
}
