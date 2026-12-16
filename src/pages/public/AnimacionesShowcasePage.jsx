/* src/pages/public/AnimacionesShowcasePage.jsx
 * Galería dedicada en /animaciones para inspeccionar y probar todos los estados animados
 * construidos con los eslabones en X del logo Gestek, GestBot Chef y el brazo zigzag de GestBot. */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import GestekEstadoAnimado, { ESTADOS_GESTEK_CATALOGO } from '../../components/ui/GestekEstadoAnimado.jsx';
import GestBotChefEscena from '../../features/gastronomia/GestBotChefEscena.jsx';
import { useTheme } from '../../context/ThemeContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';

const TOAST_TIPO_POR_ESTADO = {
  cargando:   { tipo: 'info',    msg: 'Procesando solicitud en segundo plano...' },
  hecho:      { tipo: 'success', msg: 'Cambios guardados correctamente en tu evento.' },
  fallo:      { tipo: 'error',   msg: 'No se pudo completar la operación. Los eslabones se separaron.' },
  cancelado:  { tipo: 'info',    msg: 'Acción cancelada por el usuario sin cambios aplicados.' },
  enviado:    { tipo: 'success', msg: 'Mensaje y correo enviados a los destinatarios.' },
  pdf:        { tipo: 'success', msg: 'PDF procesado y archivado en Documentos.' },
  conectando: { tipo: 'info',    msg: 'Sincronizando lector QR y manillas NFC en vivo.' },
  alerta:     { tipo: 'warning', msg: 'El aforo superó el 90 por ciento en Arena Principal.' },
};

const ESTADOS_CHEF = [
  { id: 'confirmado', label: 'Pedido confirmado (Visto bueno y comanda)' },
  { id: 'en_cocina',  label: 'Pedido preparándose (Plancha y bebidas)' },
  { id: 'listo',      label: 'Listo en mostrador (Campana y bolsa)' },
  { id: 'entregado',  label: 'Pedido entregado (Salto y confeti)' },
];

export default function AnimacionesShowcasePage() {
  const { theme, toggle } = useTheme();
  const { toast } = useToast();
  const [replayKeys, setReplayKeys] = useState({});

  const repetir = (id) => {
    setReplayKeys((prev) => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
  };

  const repetirTodos = () => {
    const next = {};
    for (const item of ESTADOS_GESTEK_CATALOGO) {
      next[item.id] = (replayKeys[item.id] || 0) + 1;
    }
    setReplayKeys(next);
  };

  const probarToast = (estadoId) => {
    const cfg = TOAST_TIPO_POR_ESTADO[estadoId] || { tipo: 'info', msg: 'Aviso de prueba Gestek.' };
    toast(cfg.msg, cfg.tipo, 4600, { estado: estadoId });
  };

  return (
    <div className="min-h-screen bg-bg text-text-1 px-5 py-8 sm:px-8">
      <div className="max-w-6xl mx-auto space-y-10">
        {/* Cabecera */}
        <header className="gk-sheet p-6 flex items-center justify-between gap-4 flex-wrap">
          <div>
            <p className="gk-eyebrow">LABORATORIO DE MICRO-ANIMACIONES · GESTEK CRISTAL A</p>
            <h1 className="gk-h1 text-text-1 mt-1">Animaciones de marca y GestBot</h1>
            <p className="text-[15px] text-text-2 mt-1">
              Vista dedicada para revisar cada estado de los eslabones en X del logo, las escenas de GestBot Chef y el brazo en zigzag de GestBot.
            </p>
          </div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <button type="button" onClick={repetirTodos} className="gk-btn !min-h-[40px] !text-[13.5px]">
              Repetir todas
            </button>
            <button
              type="button"
              onClick={() => window.dispatchEvent(new CustomEvent('gestbot:abrir', { detail: { seccion: 'Laboratorio de animaciones' } }))}
              className="gk-btn gk-btn-gold !min-h-[40px] !text-[13.5px]"
            >
              Probar brazo de GestBot
            </button>
            <button type="button" onClick={toggle} className="gk-btn !min-h-[40px] !text-[13.5px]">
              {theme === 'dark' ? 'Cambiar a claro' : 'Cambiar a oscuro'}
            </button>
            <Link to="/inicio" className="gk-btn !min-h-[40px] !text-[13.5px]">
              Volver al panel
            </Link>
          </div>
        </header>

        {/* Bloque 1: Los 8 estados animados con los dos eslabones en X */}
        <section className="space-y-4">
          <div>
            <p className="gk-eyebrow">ESLABONES EN X DEL LOGO</p>
            <h2 className="gk-display text-[28px] text-text-1">Estados interactivos de la plataforma</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {ESTADOS_GESTEK_CATALOGO.map((item) => (
              <article key={item.id} className="gk-sheet p-5 flex flex-col justify-between gap-4 border border-border">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-bold uppercase tracking-wider text-text-3">
                    {item.id}
                  </span>
                  <span className="w-9 h-9 rounded-full bg-surface-2 border border-border flex items-center justify-center">
                    <GestekEstadoAnimado
                      key={`sm-${item.id}-${replayKeys[item.id] || 0}`}
                      estado={item.id}
                      size={26}
                    />
                  </span>
                </div>

                <div className="py-5 flex items-center justify-center rounded-2xl bg-surface-2/60 border border-border">
                  <GestekEstadoAnimado
                    key={`lg-${item.id}-${replayKeys[item.id] || 0}`}
                    estado={item.id}
                    size={84}
                  />
                </div>

                <div>
                  <h3 className="text-[16px] font-bold text-text-1">{item.label}</h3>
                  <p className="text-[13px] text-text-2 mt-0.5 leading-snug">{item.desc}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => repetir(item.id)}
                    className="gk-btn flex-1 !min-h-[36px] !text-[12.5px] !px-3"
                  >
                    Repetir
                  </button>
                  <button
                    type="button"
                    onClick={() => probarToast(item.id)}
                    className="gk-btn gk-btn-gold flex-1 !min-h-[36px] !text-[12.5px] !px-3"
                  >
                    Probar aviso
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Bloque 2: GestBot Chef (escenas de cocina POS) */}
        <section className="space-y-4">
          <div>
            <p className="gk-eyebrow">COCINA Y POS GASTRONÓMICO</p>
            <h2 className="gk-display text-[28px] text-text-1">GestBot Chef en cada estado del pedido</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {ESTADOS_CHEF.map((c) => (
              <div key={c.id} className="space-y-2">
                <p className="text-[13.5px] font-semibold text-text-2 px-1">{c.label}</p>
                <GestBotChefEscena estado={c.id} />
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
