/* La paleta de la escarapela de un tipo de boleta, para la página pública.
 *
 * Pedido el 1 de diciembre de 2026: la página del evento salía con los colores
 * de plataforma —tarjeta dorada, botones genéricos— aunque el organizador ya
 * había diseñado sus escarapelas con papel, banda y letras propias. Se veía
 * como dos eventos distintos. Esto toma esos colores (Acreditación →
 * escarapela) para la tarjeta de cada boleta, el aviso de invitación y el
 * formulario de registro.
 *
 * `null` si la escarapela no se tocó (papel blanco y sin color por tipo): un
 * evento que no diseñó nada no cambia de aspecto.
 *
 * El texto del BOTÓN no sale de «texto sobre la banda»: ese lo elige el
 * organizador para papel impreso y puede no leerse en pantalla (crema sobre
 * naranja da 2,5:1). `botonDeMarca` elige claro u oscuro y ajusta el fondo
 * hasta que se lea. */
import { impresionConfig, WALLET_DEFECTO } from './wallet.js';
import { botonDeMarca } from './esquemaAnfitrion.js';

const BLANCO = '#FFFFFF';

export function paletaEscarapela(pageJson, tipoNombre) {
  if (!pageJson) return null;
  const c = impresionConfig(pageJson, { publico: 'asistentes', tipo: tipoNombre });
  const banda = (tipoNombre && c.colores?.[tipoNombre]) || null;
  const papel = (tipoNombre && c.fondos?.[tipoNombre]) || c.fondo || BLANCO;
  if (!banda && String(papel).toUpperCase() === BLANCO) return null;
  const acento = banda || papel;
  const boton = botonDeMarca(acento);
  return {
    papel,
    banda: acento,
    texto: c.texto || '#0F172A',
    boton: boton.fondo || acento,
    botonTexto: boton.texto,
  };
}

/* Las variables que ya leen `.btn-marca`, el foco de los campos y la barra de
   pasos (index.css, `.brand-scope`). */
export function varsDeMarca(p) {
  if (!p) return undefined;
  return {
    '--brand-primary': p.banda,
    '--brand-glow': `${p.banda}30`,
    '--brand-boton': p.boton,
    '--brand-boton-texto': p.botonTexto,
  };
}

/* La tarjeta digital con los colores de la escarapela, SÓLO si el organizador
   no le puso los suyos: si sigue con el dorado de fábrica, hereda la
   escarapela; si eligió colores, se respetan. */
export function disenoConEscarapela(diseno, paleta) {
  if (!paleta) return diseno;
  const deFabrica = (diseno.estilo || 'gradiente') === 'gradiente'
    && diseno.color1 === WALLET_DEFECTO.color1 && diseno.color2 === WALLET_DEFECTO.color2;
  if (!deFabrica) return diseno;
  return { ...diseno, estilo: 'escarapela', papel: paleta.papel, banda: paleta.banda, texto: paleta.texto };
}
