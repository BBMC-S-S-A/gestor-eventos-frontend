/* src/pages/events/workspace/asistentes/ManillasNfcPanel.jsx
 * Vinculación, lectura y revocación de manillas y tags NFC (UID / NDEF) con Web NFC
 * nativo y respaldo manual/QR para cualquier navegador. */
import { useEffect, useRef, useState } from 'react';
import { trazabilidadApi } from '../../../../api/trazabilidad.js';
import { escribirTagNfc, iniciarLecturaNfc, normalizarUidNfc, soportaWebNfc } from '../../../../lib/webNfc.js';
import { useToast } from '../../../../context/ToastContext.jsx';
import GestekEstadoAnimado from '../../../../components/ui/GestekEstadoAnimado.jsx';

export default function ManillasNfcPanel({ evento }) {
  const { success, error: toastErr } = useToast();
  const [codigo, setCodigo] = useState('');
  const [nfcUid, setNfcUid] = useState('');
  const [escuchando, setEscuchando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [recientes, setRecientes] = useState([]);
  const detenerRef = useRef(null);
  const tieneNfc = soportaWebNfc();

  useEffect(() => () => {
    detenerRef.current?.();
  }, []);

  const leerConTelefono = async () => {
    if (escuchando) {
      detenerRef.current?.();
      detenerRef.current = null;
      setEscuchando(false);
      return;
    }
    try {
      setEscuchando(true);
      const detener = await iniciarLecturaNfc({
        onLectura: ({ nfcUid: uidLeido }) => {
          if (uidLeido) {
            setNfcUid(uidLeido);
            success(`Manilla detectada: ${uidLeido}`);
          }
          detener();
          detenerRef.current = null;
          setEscuchando(false);
        },
        onError: (err) => {
          toastErr(err?.message || 'No se pudo leer la manilla NFC.');
          setEscuchando(false);
        },
      });
      detenerRef.current = detener;
    } catch (err) {
      setEscuchando(false);
      toastErr(err?.message || 'Activa NFC en tu dispositivo o ingresa el UID manualmente.');
    }
  };

  const vincular = async (e) => {
    e.preventDefault();
    const uidLimpio = normalizarUidNfc(nfcUid);
    const codLimpio = String(codigo || '').trim().toUpperCase();
    if (!uidLimpio || !codLimpio) {
      toastErr('Ingresa el código de boleta y el UID de la manilla NFC.');
      return;
    }
    setGuardando(true);
    try {
      const ndefPayload = `gestek://tk/${codLimpio}`;
      const resp = await trazabilidadApi.vincularNfc(evento.id, {
        nfc_uid: uidLimpio,
        codigo: codLimpio,
        ndef_payload: ndefPayload,
      });
      if (tieneNfc) {
        try {
          await escribirTagNfc(ndefPayload);
        } catch {
          /* tag solo lectura; el UID ya quedó vinculado en el servidor */
        }
      }
      setRecientes((prev) => [{
        nfc_uid: uidLimpio,
        codigo: codLimpio,
        nombre: resp?.ticket?.nombre || 'Asistente',
        hora: new Date().toLocaleTimeString('es-CO', { hour: '2-digit', minute: '2-digit' }),
      }, ...prev.filter((r) => r.nfc_uid !== uidLimpio).slice(0, 14)]);
      setCodigo('');
      setNfcUid('');
      success(`Manilla ${uidLimpio} vinculada a la boleta ${codLimpio}.`);
    } catch (err) {
      toastErr(err?.response?.data?.error || 'No se pudo vincular esa manilla NFC.');
    } finally {
      setGuardando(false);
    }
  };

  const revocar = async (uid) => {
    try {
      await trazabilidadApi.revocarNfc(evento.id, uid);
      setRecientes((prev) => prev.filter((r) => r.nfc_uid !== uid));
      success(`Manilla ${uid} revocada.`);
    } catch (err) {
      toastErr(err?.response?.data?.error || 'No se pudo revocar la manilla.');
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-[24px] border border-border bg-surface/90 p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="text-[17px] font-bold text-text-1">Manillas y tags NFC</h3>
            <p className="text-[13.5px] text-text-2 mt-0.5">
              Vincula una manilla NFC con cualquier boleta para validar entradas, reingresos y Tarjeta QR con un solo toque.
            </p>
          </div>
          <span className={`rounded-full border px-3 py-1 text-[12px] font-semibold ${
            tieneNfc
              ? 'border-success/40 bg-success/10 text-success'
              : 'border-border bg-surface-2 text-text-2'
          }`}>
            {tieneNfc ? 'Web NFC disponible' : 'Modo respaldo manual y QR'}
          </span>
        </div>

        <form onSubmit={vincular} className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-3 items-end">
          <label className="block space-y-1">
            <span className="text-[12.5px] font-semibold text-text-2">Código de boleta</span>
            <input
              value={codigo}
              onChange={(e) => setCodigo(e.target.value)}
              placeholder="Ej. MESA-04 o GTK100"
              className="input w-full"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-[12.5px] font-semibold text-text-2">UID de la manilla NFC</span>
            <div className="flex gap-2">
              <input
                value={nfcUid}
                onChange={(e) => setNfcUid(e.target.value)}
                placeholder="Ej. 04:A1:2B:3C"
                className="input w-full font-mono"
              />
              {tieneNfc && (
                <button
                  type="button"
                  onClick={leerConTelefono}
                  className={`shrink-0 rounded-2xl border px-3.5 text-[13px] font-semibold transition-all ${
                    escuchando
                      ? 'border-[#D6A526] bg-[#FFDB65] text-[#141417]'
                      : 'border-border bg-surface-2 text-text-1 hover:bg-surface-3'
                  }`}
                >
                  {escuchando ? 'Acerca...' : 'Leer NFC'}
                </button>
              )}
            </div>
          </label>

          <button
            type="submit"
            disabled={guardando}
            className="btn-primary rounded-2xl px-5 py-2.5 text-[14px] font-semibold"
          >
            {guardando ? 'Vinculando...' : 'Vincular manilla'}
          </button>
        </form>

        {escuchando && (
          <div className="rounded-2xl border border-[#D6A526]/45 bg-[#FFDB65]/10 px-4 py-3 flex items-center gap-3 text-[13.5px] text-text-1">
            <GestekEstadoAnimado estado="conectando" size={32} />
            <span>Esperando manilla NFC. Acércala a la parte trasera del teléfono...</span>
          </div>
        )}
      </div>

      {recientes.length > 0 && (
        <div className="rounded-[24px] border border-border bg-surface/90 p-5 space-y-3">
          <h4 className="text-[15px] font-bold text-text-1">Manillas vinculadas en esta sesión ({recientes.length})</h4>
          <div className="divide-y divide-border/70">
            {recientes.map((item) => (
              <div key={item.nfc_uid} className="py-2.5 flex items-center justify-between gap-3 flex-wrap text-[13.5px]">
                <div>
                  <span className="font-mono font-bold text-text-1">{item.nfc_uid}</span>
                  <span className="mx-2 text-text-3">·</span>
                  <span className="font-semibold text-text-1">{item.codigo}</span>
                  <span className="ml-2 text-text-2">({item.nombre})</span>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-[12px] text-text-3">{item.hora}</span>
                  <button
                    type="button"
                    onClick={() => revocar(item.nfc_uid)}
                    className="rounded-full border border-danger/35 bg-danger/10 px-3 py-1 text-[12px] font-semibold text-danger hover:bg-danger/20"
                  >
                    Revocar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
