/* src/pages/events/workspace/MensajesUnificadosSection.jsx
 * Zona 6 · Fusión de Chats internos + Anuncios generales en una sola pantalla operativa
 * (manteniendo Emails y campañas como segunda pestaña de Mensajes). */
import { useState } from 'react';
import ChatTab from '../tabs/ChatTab.jsx';
import AnunciosSection from './AnunciosSection.jsx';

export default function MensajesUnificadosSection({
  evento,
  onAnuncio,
  recargarAnuncios = 0,
  puedeAnuncios = false,
  vistaInicial = null,
}) {
  const [vista, setVista] = useState(() => (
    vistaInicial === 'anuncios' && puedeAnuncios ? 'anuncios' : 'chat'
  ));

  return (
    <div className="space-y-4">
      {puedeAnuncios && (
        <div className="flex items-center gap-1 bg-surface-2 border border-border rounded-2xl p-1 w-fit max-w-full overflow-x-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setVista('chat')}
            className={`shrink-0 px-3.5 py-1.5 rounded-xl text-[14px] font-medium transition-all ${
              vista === 'chat' ? 'bg-surface text-text-1 shadow-sm font-semibold' : 'text-text-2 hover:text-text-1'
            }`}
          >
            Chats y novedades
          </button>
          <button
            type="button"
            onClick={() => setVista('anuncios')}
            className={`shrink-0 px-3.5 py-1.5 rounded-xl text-[14px] font-medium transition-all ${
              vista === 'anuncios' ? 'bg-surface text-text-1 shadow-sm font-semibold' : 'text-text-2 hover:text-text-1'
            }`}
          >
            Anuncios generales
          </button>
        </div>
      )}

      {vista === 'anuncios' && puedeAnuncios ? (
        <AnunciosSection evento={evento} onAnuncio={onAnuncio} recargar={recargarAnuncios} />
      ) : (
        <ChatTab evento={evento} />
      )}
    </div>
  );
}
