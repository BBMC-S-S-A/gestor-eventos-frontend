/* src/pages/cadena/MiCadenaPage.jsx — Pantalla dedicada "Mi cadena" (VI03 / VI04). */

import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import client from '../../api/client.js';
import MiCadena3D from '../../components/cristal/MiCadena3D.jsx';
import ForjaUnionModal from '../../components/cristal/ForjaUnionModal.jsx';

export default function MiCadenaPage() {
  const navigate = useNavigate();
  const [boleta, setBoleta] = useState(null);
  const [modalUnion, setModalUnion] = useState(false);

  useEffect(() => {
    let vivo = true;
    client.get('/me/boletas')
      .then((r) => {
        if (!vivo) return;
        const lista = r.data?.boletas || [];
        setBoleta(lista[0] || null);
      })
      // Si el usuario no tiene boletas cargadas o falla la red, MiCadena3D muestra el pase de demostración interactivo
      .catch(() => {});
    return () => { vivo = false; };
  }, []);

  return (
    <div className="space-y-6 py-2">
      <div className="flex items-end justify-between gap-4 flex-wrap">
        <div>
          <p className="gk-kicker">
            Mis boletas · {boleta?.evento?.titulo?.split('—')[0]?.trim() || 'Tu evento'}
          </p>
          <h1 className="gk-h1 text-text-1 mt-1">Mi cadena</h1>
        </div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <button type="button" onClick={() => setModalUnion(true)} className="gk-btn">
            Ver unión 3D
          </button>
          <Link to="/mis-boletas" className="gk-btn">
            Mis boletas
          </Link>
        </div>
      </div>

      <MiCadena3D
        codigo={boleta?.codigo || ''}
        qrValue={boleta?.qr_token || boleta?.codigo || ''}
        titular={boleta?.guest_nombre || ''}
        tipoPase={boleta?.tipo?.nombre || ''}
        eventoNombre={boleta?.evento?.titulo?.split('—')[0]?.trim() || ''}
        mostrarComparador
        altura={420}
        onProbarPuerta={() => {
          if (boleta?.evento?.slug) {
            navigate(`/e/${boleta.evento.slug}/puerta`);
          } else {
            navigate('/mis-boletas');
          }
        }}
      />

      <ForjaUnionModal abierto={modalUnion} onClose={() => setModalUnion(false)} />
    </div>
  );
}
