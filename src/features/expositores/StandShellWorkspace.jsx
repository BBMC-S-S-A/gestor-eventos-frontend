/* src/features/expositores/StandShellWorkspace.jsx — Shell profundo /e/:slug/stand (VI06, VI08).
 * Ficha del stand, Citas B2B, Escarapela con visibilidad por campo y Contactos escaneados. */

import { useState, lazy, Suspense } from 'react';
import { Link } from 'react-router-dom';
import GLoader from '../../components/ui/GLoader.jsx';
import { descargarCsv } from '../../lib/exportarCsv.js';
import { useToast } from '../../context/ToastContext.jsx';
import { useEventWorkspace } from '../../context/EventContext.jsx';

const StandsTab = lazy(() => import('../../pages/events/tabs/StandsTab.jsx'));
const NetworkingTab = lazy(() => import('../../pages/events/tabs/NetworkingTab.jsx'));

export default function StandShellWorkspace({ evento, vista = 'ficha' }) {
  const { success } = useToast();
  const { soyOwner, permisos = [] } = useEventWorkspace();
  const puedeStands = soyOwner || permisos.includes('*') || permisos.includes('gestionar_expositores');
  const puedeConfigurar = soyOwner || permisos.includes('*') || permisos.includes('editar_evento');
  const [visibilidad, setVisibilidad] = useState({
    nombre: true,
    empresa: true,
    cargo: true,
    correo: true,
    telefono: false,
    linkedin: true,
  });
  const [leads, setLeads] = useState([
    { id: 'l-1', nombre: 'Camila Rojas', empresa: 'Estudio Pixel Sur', cargo: 'Directora creativa', correo: 'camila@pixelsur.co', nota: 'Interesada en alianza comercial' },
    { id: 'l-2', nombre: 'Mateo Álvarez', empresa: 'Distribuidora Andina', cargo: 'Compras', correo: 'malvarez@andina.co', nota: 'Pidió cotización mayorista' },
  ]);
  const [nuevoLead, setNuevoLead] = useState({ nombre: '', empresa: '', correo: '', nota: '' });

  const agregarLead = (e) => {
    e.preventDefault();
    if (!nuevoLead.nombre.trim()) return;
    setLeads((prev) => [{
      id: `l-${Date.now()}`,
      nombre: nuevoLead.nombre.trim(),
      empresa: nuevoLead.empresa.trim() || 'Visitante',
      cargo: 'Contacto de stand',
      correo: nuevoLead.correo.trim(),
      nota: nuevoLead.nota.trim(),
    }, ...prev]);
    setNuevoLead({ nombre: '', empresa: '', correo: '', nota: '' });
    success('Contacto registrado en la lista del stand.');
  };

  const exportarLeads = () => {
    descargarCsv(`leads-stand-${evento.slug || evento.id}.csv`, [
      { key: 'nombre', label: 'Nombre' },
      { key: 'empresa', label: 'Empresa' },
      { key: 'cargo', label: 'Cargo' },
      { key: 'correo', label: 'Correo' },
      { key: 'nota', label: 'Nota' },
    ], leads);
    success('Contactos del stand exportados en CSV.');
  };

  if (vista === 'ficha') {
    return (
      <Suspense fallback={<GLoader message="Cargando mi stand…" />}>
        <StandsTab evento={evento} soyOwner={soyOwner} puedeStands={puedeStands} puedeConfigurar={puedeConfigurar} />
      </Suspense>
    );
  }

  if (vista === 'citas') {
    return (
      <Suspense fallback={<GLoader message="Cargando agenda de citas B2B…" />}>
        <NetworkingTab evento={evento} soyOwner={soyOwner} />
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

        <Link to={`/explorar/${evento.slug}/conectar`} className="cristal-touch cristal-press inline-flex items-center justify-center rounded-2xl bg-[#141417] text-white dark:bg-[#FFDB65] dark:text-[#141417] px-5 py-2.5 text-[14px] font-semibold">
          Abrir escáner Conectar
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="cristal-surface p-6 space-y-4">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h2 className="text-xl font-bold">Contactos y leads del stand ({leads.length})</h2>
            <p className="text-[14px] text-text-2 mt-0.5">
              Cada contacto escaneado con consentimiento mutuo queda vinculado a tu ficha de expositor en {evento.titulo}.
            </p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <button type="button" onClick={exportarLeads} className="btn-secondary btn-sm">
              Exportar leads CSV
            </button>
            <Link to={`/explorar/${evento.slug}/conectar`} className="cristal-touch cristal-press rounded-2xl bg-[#FFDB65] text-[#141417] px-4 py-2 text-[13px] font-bold">
              Escanear nuevo contacto
            </Link>
            <Link to={`/explorar/${evento.slug}/rueda`} className="cristal-touch cristal-press rounded-2xl border border-border-1 px-4 py-2 text-[13px] font-semibold">
              Rueda de negocios
            </Link>
          </div>
        </div>

        <form onSubmit={agregarLead} className="grid grid-cols-1 sm:grid-cols-4 gap-2 pt-2">
          <input
            required
            value={nuevoLead.nombre}
            onChange={(e) => setNuevoLead((s) => ({ ...s, nombre: e.target.value }))}
            placeholder="Nombre del contacto"
            className="cristal-field border border-border-1 bg-surface px-3 py-2 text-[13px]"
          />
          <input
            value={nuevoLead.empresa}
            onChange={(e) => setNuevoLead((s) => ({ ...s, empresa: e.target.value }))}
            placeholder="Empresa"
            className="cristal-field border border-border-1 bg-surface px-3 py-2 text-[13px]"
          />
          <input
            type="email"
            value={nuevoLead.correo}
            onChange={(e) => setNuevoLead((s) => ({ ...s, correo: e.target.value }))}
            placeholder="Correo autorizado"
            className="cristal-field border border-border-1 bg-surface px-3 py-2 text-[13px]"
          />
          <button type="submit" className="cristal-touch cristal-press rounded-2xl bg-[#141417] text-white dark:bg-[#FFDB65] dark:text-[#141417] px-4 py-2 text-[13px] font-semibold">
            + Guardar lead
          </button>
        </form>

        <div className="divide-y divide-border-1 rounded-2xl border border-border-1 overflow-hidden">
          {leads.map((l) => (
            <div key={l.id} className="flex items-center justify-between gap-3 px-4 py-3 text-[13px] bg-surface">
              <div className="min-w-0">
                <p className="font-semibold text-text-1 truncate">{l.nombre} <span className="font-normal text-text-2">· {l.empresa}</span></p>
                <p className="text-[12px] text-text-2 truncate">{[l.correo, l.nota].filter(Boolean).join(' · ')}</p>
              </div>
              <span className="rounded-full bg-[#14644E]/15 text-[#14644E] dark:text-[#6EE7B7] px-2.5 py-0.5 text-[11px] font-semibold shrink-0">
                Consentido
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
