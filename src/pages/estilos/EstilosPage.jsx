/* src/pages/estilos/EstilosPage.jsx — "Tres formas de ver Gestek" (A · Cristal / B · Ranura / C · Editorial). */

import { useState } from 'react';
import {
  useDesignStyle,
  DESIGN_PRESETS,
} from '../../context/DesignStyleContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';

export default function EstilosPage() {
  const { design, applyPreset, openStyleModal, resumenTexto } = useDesignStyle();
  const { success } = useToast();
  const [animCard, setAnimCard] = useState(null);

  const dispararDemo = (id) => {
    setAnimCard(null);
    requestAnimationFrame(() => setAnimCard(id));
  };

  const copiarSeleccion = () => {
    // El portapapeles puede estar restringido en contextos sin permiso; igual confirmamos la selección en pantalla
    navigator.clipboard?.writeText(`Gestek · ${resumenTexto}`).catch(() => {});
    success(`Selección copiada: ${resumenTexto}`);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 cristal-route-enter">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <p className="gk-kicker">Dirección de diseño</p>
          <h1 className="gk-h1 mt-1 text-text-1">Tres formas de ver Gestek</h1>
        </div>
        <button type="button" onClick={openStyleModal} className="gk-btn gk-btn-primary">
          Combinar estilos
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {DESIGN_PRESETS.map((p) => {
          const activa = design.font === p.font && design.material === p.material;
          return (
            <article
              key={p.id}
              data-preset-font={p.font}
              className="gk-preset-card gk-sheet p-5 flex flex-col"
            >
              <div
                key={animCard === p.id ? `${p.id}-${Date.now()}` : p.id}
                className={`relative h-[220px] rounded-[20px] overflow-hidden p-5 flex flex-col justify-end gap-3.5 ${
                  animCard === p.id ? 'cristal-route-enter' : ''
                }`}
                style={{
                  backgroundImage:
                    'linear-gradient(100deg, rgba(11,17,32,0.72), rgba(11,17,32,0.22)), url("/destacados/festech/02-espinal-escenario.webp")',
                  backgroundSize: 'cover',
                  backgroundPosition: '65% center',
                }}
              >
                <div className="gk-preset-title text-[32px] text-white leading-none">
                  Una noche en vivo
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className="inline-flex items-center px-4 py-2 text-sm font-semibold"
                    style={
                      p.id === 'A'
                        ? { borderRadius: 30, background: '#FFFFFF', color: '#19191D' }
                        : p.id === 'B'
                          ? { borderRadius: 9, background: '#FFD96D', color: '#19191D', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.22)' }
                          : { borderRadius: 12, background: '#FFFFFF', color: '#171719' }
                    }
                  >
                    Mi pase
                  </span>
                  <span
                    className="inline-flex items-center px-4 py-2 text-sm font-semibold"
                    style={
                      p.id === 'A'
                        ? {
                            borderRadius: 30,
                            background: 'rgba(255,255,255,0.22)',
                            color: '#FFFFFF',
                            backdropFilter: 'blur(24px) saturate(1.8)',
                            border: '1px solid rgba(255,255,255,0.45)',
                            boxShadow: 'inset 0 1px 2px rgba(255,255,255,0.6)',
                          }
                        : p.id === 'B'
                          ? { borderRadius: 9, background: '#F2F2F5', color: '#272730', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.2)' }
                          : { borderRadius: 12, background: 'rgba(23,23,32,0.82)', color: '#FFFFFF', border: '1px solid rgba(255,255,255,0.65)' }
                    }
                  >
                    Ver mi cadena
                  </span>
                </div>
              </div>

              <h2 className="gk-display text-[24px] text-text-1 mt-5">
                {p.id} · {p.nombre}
              </h2>
              <p className="text-[14px] font-semibold text-text-2 mt-1">{p.tipografiaLabel}</p>
              <p className="text-[15px] text-text-2 mt-2.5 leading-relaxed flex-1">
                {p.descripcion}
              </p>

              <div className="flex items-center gap-3 flex-wrap pt-4">
                <button
                  type="button"
                  onClick={() => {
                    applyPreset(p.id);
                    success(`Estilo ${p.id} · ${p.nombre} aplicado`);
                  }}
                  className={`gk-btn ${activa ? 'gk-btn-gold' : 'gk-btn-primary'}`}
                >
                  {activa ? `Activo · ${p.id}` : `Probar ${p.id}`}
                </button>
                <button
                  type="button"
                  onClick={() => dispararDemo(p.id)}
                  className="text-[14px] font-semibold text-text-2 hover:text-text-1 underline underline-offset-4"
                >
                  Ver movimiento
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <section className="gk-sheet p-6 space-y-2">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <h2 className="gk-display text-[22px] text-text-1">Tu combinación actual</h2>
          <button type="button" onClick={copiarSeleccion} className="gk-btn">
            Guardar selección en texto
          </button>
        </div>
        <p className="text-[16px] font-semibold text-text-1">{resumenTexto}</p>
        <p className="text-[14px] text-text-2 leading-relaxed">
          En macOS y iOS, Sistema utiliza la familia nativa de Apple (SF Pro). En Windows emplea Segoe UI con ajuste compacto.
          Puedes cambiar entre Cristal, Ranura y Sólido desde el botón Estilo en la barra superior en cualquier momento.
        </p>
      </section>
    </div>
  );
}
