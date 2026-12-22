/* src/pages/events/workspace/ConfiguracionConsolidadaSection.jsx
 * Zona 6 · Consolidación de General, Automatizaciones e Integraciones en una sola vista
 * con sub-navegación limpia dentro de Configuración. */
import { useState } from 'react';
import AutomatizacionesSection from './AutomatizacionesSection.jsx';
import IntegracionesSection from './IntegracionesSection.jsx';

export default function ConfiguracionConsolidadaSection({
  evento,
  vistaInicial = null,
  renderGeneral,
}) {
  const [vista, setVista] = useState(() => (
    ['automatizaciones', 'integraciones'].includes(vistaInicial) ? vistaInicial : 'general'
  ));

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-1 bg-surface-2 border border-border rounded-2xl p-1 w-fit max-w-full overflow-x-auto no-scrollbar">
        {[
          ['general', 'General'],
          ['automatizaciones', 'Automatizaciones'],
          ['integraciones', 'Integraciones y MCP'],
        ].map(([k, l]) => (
          <button
            key={k}
            type="button"
            onClick={() => setVista(k)}
            className={`shrink-0 px-3.5 py-1.5 rounded-xl text-[14px] font-medium transition-all ${
              vista === k ? 'bg-surface text-text-1 shadow-sm font-semibold' : 'text-text-2 hover:text-text-1'
            }`}
          >
            {l}
          </button>
        ))}
      </div>

      {vista === 'general' && renderGeneral?.()}
      {vista === 'automatizaciones' && <AutomatizacionesSection evento={evento} />}
      {vista === 'integraciones' && <IntegracionesSection />}
    </div>
  );
}
