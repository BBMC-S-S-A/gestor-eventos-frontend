/* src/components/cristal/ForjaCadenaQR.jsx — Wrapper compatible hacia el motor real `MiCadena3D`. */

import MiCadena3D from './MiCadena3D.jsx';

export default function ForjaCadenaQR({
  codigo = '',
  qrValue = '',
  titular = '',
  tipoPase = '',
  eventoNombre = '',
  modoRapidoInicial = false,
  mostrarComparador = false,
  altura3D = 320,
}) {
  return (
    <MiCadena3D
      codigo={codigo}
      qrValue={qrValue || codigo}
      titular={titular}
      tipoPase={tipoPase}
      eventoNombre={eventoNombre}
      modoRapidoInicial={modoRapidoInicial}
      mostrarComparador={mostrarComparador}
      altura={altura3D}
    />
  );
}
