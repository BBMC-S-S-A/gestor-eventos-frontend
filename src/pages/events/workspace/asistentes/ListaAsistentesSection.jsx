/* src/pages/events/workspace/asistentes/ListaAsistentesSection.jsx
 * Zona 5 · Lista de asistentes simplificada, integrando Cortesías y lista de espera
 * (PreviosSection) como sub-vista discreta sin multiplicar pestañas en el menú. */
import { useState } from 'react';
import ClientesTab from '../../tabs/ClientesTab.jsx';
import PreviosSection from './PreviosSection.jsx';

export default function ListaAsistentesSection({ evento, soyOwner = false, permisos = [], puedeBorrar = false }) {
  const puede = (p) => soyOwner || permisos.includes('*') || permisos.includes(p);
  const puedeLista = puede('ver_clientes');
  const puedePrevios = puede('editar_evento') || puede('gestionar_clientes') || puede('gestionar_padron');

  const [vista, setVista] = useState(() => (puedeLista ? 'lista' : 'previos'));

  if (!puedeLista && !puedePrevios) return null;

  return (
    <div className="space-y-4">
      {puedeLista && puedePrevios && (
        <div className="flex items-center gap-1 bg-surface-2 border border-border rounded-2xl p-1 w-fit max-w-full overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setVista('lista')}
            className={`shrink-0 px-3.5 py-1.5 rounded-xl text-[14px] font-medium transition-all ${
              vista === 'lista' ? 'bg-surface text-text-1 shadow-sm font-semibold' : 'text-text-2 hover:text-text-1'
            }`}
          >
            Asistentes registrados
          </button>
          <button
            type="button"
            onClick={() => setVista('previos')}
            className={`shrink-0 px-3.5 py-1.5 rounded-xl text-[14px] font-medium transition-all ${
              vista === 'previos' ? 'bg-surface text-text-1 shadow-sm font-semibold' : 'text-text-2 hover:text-text-1'
            }`}
          >
            Cortesías y lista de espera
          </button>
        </div>
      )}

      {vista === 'lista' && puedeLista && <ClientesTab evento={evento} puedeBorrar={puedeBorrar} />}
      {vista === 'previos' && puedePrevios && (
        <PreviosSection evento={evento} soyOwner={soyOwner} permisos={permisos} />
      )}
    </div>
  );
}
