import { useState } from 'react';
import CredencialesSection from './CredencialesSection.jsx';
import TarjetaSection from './TarjetaSection.jsx';
import EtiquetadoraSection from './EtiquetadoraSection.jsx';
import AcreditadosTab from '../../tabs/AcreditadosTab.jsx';
import ManillasNfcPanel from './ManillasNfcPanel.jsx';

/* Asistentes · Acreditación — lo que el asistente lleva encima.
 *
 * Eran dos pestañas separadas —«Credenciales» (la escarapela imprimible) y
 * «Tarjeta» (el carné digital)— que contestan la misma pregunta y no se
 * hablaban. Quien diseña una casi siempre acaba mirando la otra.
 *
 * ── Los permisos, que es la parte delicada de fusionar ────────────────────
 *
 * No son el mismo: la escarapela la imprime quien está en la puerta
 * (`checkin`) y el carné lo diseña quien lleva los clientes (`ver_clientes`).
 * Fusionar sin mirar habría dado a cada uno lo del otro, en silencio. Por eso
 * la pestaña se ve con CUALQUIERA de los dos y cada vista comprueba el suyo:
 * quien sólo escanea sigue viendo escarapelas y no el carné.
 *
 * ── Las vistas dicen QUÉ SE HACE, no dónde acaba ─────────────────────────
 *
 * Se llamaban «Escarapela impresa» y «Carné digital» —dos soportes— y no
 * contestaban lo que la persona viene a hacer, que es diseñar o imprimir.
 * Ahora son tres verbos: diseñar la escarapela, diseñar el carné, e imprimir en
 * la etiquetadora. La tercera es nueva: la escarapela térmica llevaba
 * construida desde el Frente H y no colgaba de ninguna pantalla.
 *
 * Imprimir va con `checkin` y no con `ver_clientes`: quien imprime es quien
 * está en la puerta. */
export default function AcreditacionSection({ evento, soyOwner, permisos = [] }) {
  const puede = (p) => soyOwner || permisos.includes('*') || permisos.includes(p);
  /* «Diseñar» no es mirar: las dos pantallas de diseño guardan en `page_json`
     con `eventosApi.update`. Se ofrecían con `ver_clientes` —que tienen
     Puerta, Atención, VIP host y Finanzas—, así que esa gente entraba, elegía
     colores, pulsaba «Guardar diseño» y recibía un 403 con el trabajo hecho.
     Lo que se pierde ahí no es un clic: es el rato que alguien pasó ajustando
     algo que nunca se iba a guardar.

     `gestionar_acreditacion` va con `editar_evento`, y no es un añadido
     cosmético: la migración 0124 partió la llave maestra JUSTO para esto — que
     diseñar una escarapela no obligue a entregar el evento entero. El servidor
     ya lo acepta (`LLAVES_ESTRECHAS` en `lib/quePuedeEditar.js` le abre
     `wallet`, `puntos` y `credenciales`), y pidiendo aquí sólo `editar_evento`
     el permiso se podía conceder, se veía marcado en el panel, y las dos
     pantallas que abre no aparecían. El catálogo lo llama «Diseñar escarapelas
     y carnés»: quien lo marca viene a hacer exactamente esto.

     Imprimir sigue con `checkin`, que no guarda nada: es de quien está en la
     puerta. */
  const disena = puede('editar_evento') || puede('gestionar_acreditacion');
  const operaPuerta = puede('checkin') || disena;
  const vistas = [
    ...(disena           ? [['escarapela',  'Diseñar escarapela']]       : []),
    ...(disena           ? [['carne',       'Tarjeta QR y carné']]       : []),
    ...(operaPuerta      ? [['nfc',         'Manillas NFC']]             : []),
    ...(operaPuerta      ? [['acreditados', 'Quién entra']]              : []),
    ...(puede('checkin') ? [['etiquetas',   'Imprimir en etiquetadora']] : []),
  ];
  const [vista, setVista] = useState(() => vistas[0]?.[0] || 'escarapela');

  if (vistas.length === 0) return null;

  return (
    <div className="space-y-4">
      {/* Qué es esto, en una línea.
          El título de la pestaña dice el trabajo —acreditar— y aquí van las
          piezas por su nombre: es lo que alguien busca cuando piensa «¿dónde
          se diseña la escarapela?». */}
      <p className="text-sm text-text-2 leading-relaxed">
        Lo que el asistente lleva encima: <strong className="text-text-1">escarapelas</strong>,{' '}
        <strong className="text-text-1">carnés</strong> y <strong className="text-text-1">manillas</strong>.
        Se diseñan aquí y se imprimen desde aquí.
      </p>
      {vistas.length > 1 && (
        <div className="flex items-center gap-1 bg-surface-2 border border-border rounded-xl p-1 max-w-full overflow-x-auto no-scrollbar sm:w-fit">
          {vistas.map(([k, l]) => (
            <button key={k} onClick={() => setVista(k)}
              className={`shrink-0 whitespace-nowrap px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${vista === k ? 'bg-surface-3 text-text-1' : 'text-text-3 hover:text-text-2'}`}>
              {l}
            </button>
          ))}
        </div>
      )}
      {vista === 'carne'       && <TarjetaSection evento={evento} />}
      {vista === 'nfc'         && <ManillasNfcPanel evento={evento} />}
      {vista === 'acreditados' && <AcreditadosTab evento={evento} />}
      {vista === 'etiquetas'   && <EtiquetadoraSection evento={evento} />}
      {vista === 'escarapela'  && <CredencialesSection evento={evento} />}
    </div>
  );
}
