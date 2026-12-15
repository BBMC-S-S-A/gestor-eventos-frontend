import { useEffect, useState } from 'react';
import { experienciaApi, leerUnaManillaWebNfc, soportaWebNfc } from '../../api/experiencia.js';

/* Panel operativo de Manillas Web NFC y Rankings de Trazabilidad en vivo (Fase D). */

export default function PanelNfcYTrazabilidad({ eventoId }) {
  const [codigoBoleta, setCodigoBoleta] = useState('');
  const [nfcUid, setNfcUid] = useState('');
  const [ndefPayload, setNdefPayload] = useState('');
  const [escaneandoNfc, setEscaneandoNfc] = useState(false);
  const [lecturaActual, setLecturaActual] = useState(null);
  const [rankings, setRankings] = useState(null);
  const [pestanaRanking, setPestanaRanking] = useState('staff');
  const [aviso, setAviso] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const cargarRankings = async () => {
    if (!eventoId) return;
    try {
      const data = await experienciaApi.rankingsTrazabilidad(eventoId);
      setRankings(data);
    } catch (e) {
      setErrorMsg(e.message || 'No se pudieron cargar los rankings.');
    }
  };

  useEffect(() => {
    cargarRankings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventoId]);

  const escanearConWebNfc = async () => {
    setErrorMsg('');
    setAviso('');
    setEscaneandoNfc(true);
    try {
      const leido = await leerUnaManillaWebNfc();
      if (leido.nfc_uid) setNfcUid(leido.nfc_uid);
      if (leido.ndef_payload) setNdefPayload(leido.ndef_payload);
      setAviso(`Manilla detectada: ${leido.nfc_uid || leido.ndef_payload}`);
    } catch (e) {
      setErrorMsg(e.message || 'No se pudo leer la manilla.');
    } finally {
      setEscaneandoNfc(false);
    }
  };

  const vincular = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setAviso('');
    try {
      const res = await experienciaApi.vincularTagNfc(eventoId, {
        codigo: codigoBoleta.trim().toUpperCase(),
        nfc_uid: nfcUid.trim(),
        ndef_payload: ndefPayload.trim() || undefined,
      });
      setAviso(`Manilla ${res.tag.nfc_uid} vinculada a la boleta ${res.ticket.codigo}.`);
      setCodigoBoleta('');
      cargarRankings();
    } catch (err) {
      setErrorMsg(err.message || 'No se pudo vincular la manilla NFC.');
    }
  };

  const leerYValidar = async (registrarMovimiento = false) => {
    setErrorMsg('');
    setAviso('');
    try {
      const res = await experienciaApi.leerTagNfc(eventoId, {
        nfc_uid: nfcUid.trim() || undefined,
        ndef_payload: ndefPayload.trim() || undefined,
        registrar_movimiento: registrarMovimiento,
        tipo: 'entrada',
      });
      setLecturaActual(res);
      setAviso(registrarMovimiento ? `Ingreso registrado para ${res.ticket.codigo}.` : `Boleta resuelta: ${res.ticket.codigo}.`);
      if (registrarMovimiento) cargarRankings();
    } catch (err) {
      setLecturaActual(null);
      setErrorMsg(err.message || 'Manilla no vinculada en este evento.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Bloque Web NFC */}
      <section className="rounded-3xl border border-border bg-surface p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-text-1">Manillas NFC y Tarjeta QR</h3>
            <p className="text-xs text-text-2 mt-0.5">
              Empareja una manilla por toque Web NFC o UID manual y consulta la boleta al instante.
            </p>
          </div>
          <button
            type="button"
            onClick={escanearConWebNfc}
            disabled={escaneandoNfc || !soportaWebNfc()}
            className="btn-secondary btn-sm"
          >
            {escaneandoNfc ? 'Acerca la manilla...' : soportaWebNfc() ? 'Leer por Web NFC' : 'Web NFC no disponible'}
          </button>
        </div>

        <form onSubmit={vincular} className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-text-2 mb-1">UID de manilla NFC</label>
            <input
              type="text"
              value={nfcUid}
              onChange={(e) => setNfcUid(e.target.value)}
              placeholder="04A12B3C"
              className="input w-full text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-2 mb-1">Código de boleta</label>
            <input
              type="text"
              value={codigoBoleta}
              onChange={(e) => setCodigoBoleta(e.target.value)}
              placeholder="MESA-04"
              className="input w-full text-sm uppercase"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-text-2 mb-1">NDEF opcional</label>
            <input
              type="text"
              value={ndefPayload}
              onChange={(e) => setNdefPayload(e.target.value)}
              placeholder="gestek://tk/MESA-04"
              className="input w-full text-sm"
            />
          </div>
          <div className="md:col-span-3 flex flex-wrap gap-2">
            <button type="submit" className="btn-gradient btn-sm">Vincular manilla</button>
            <button type="button" onClick={() => leerYValidar(false)} className="btn-secondary btn-sm">
              Consultar manilla
            </button>
            <button type="button" onClick={() => leerYValidar(true)} className="btn-secondary btn-sm">
              Leer y registrar entrada
            </button>
          </div>
        </form>

        {errorMsg && <p className="text-xs text-danger font-medium">{errorMsg}</p>}
        {aviso && <p className="text-xs text-success font-medium">{aviso}</p>}

        {lecturaActual?.ticket && (
          <div className="rounded-2xl border border-primary/40 bg-surface-2 p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-xs font-semibold uppercase tracking-wide text-primary">
                Boleta validada por NFC
              </span>
              <h4 className="text-base font-bold text-text-1">
                {lecturaActual.perfil_qr?.nombre_publico || lecturaActual.ticket.guest_nombre || lecturaActual.ticket.codigo}
              </h4>
              <p className="text-xs text-text-2">
                Código {lecturaActual.ticket.codigo} · Estado {lecturaActual.ticket.estado}
                {lecturaActual.perfil_qr?.empresa ? ` · ${lecturaActual.perfil_qr.empresa}` : ''}
              </p>
            </div>
            {lecturaActual.perfil_qr?.cargo && (
              <span className="px-3 py-1 rounded-full text-xs font-medium bg-surface border border-border text-text-1">
                {lecturaActual.perfil_qr.cargo}
              </span>
            )}
          </div>
        )}
      </section>

      {/* Bloque Rankings en vivo de trazabilidad */}
      <section className="rounded-3xl border border-border bg-surface p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold text-text-1">Ranking en vivo y trazabilidad</h3>
            <p className="text-xs text-text-2 mt-0.5">
              Actividad real registrada por operador de equipo y por stand del recinto.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1 bg-surface-2 border border-border rounded-xl p-1">
              <button
                type="button"
                onClick={() => setPestanaRanking('staff')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium ${pestanaRanking === 'staff' ? 'bg-surface-3 text-text-1' : 'text-text-3'}`}
              >
                Equipo y Staff
              </button>
              <button
                type="button"
                onClick={() => setPestanaRanking('stands')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium ${pestanaRanking === 'stands' ? 'bg-surface-3 text-text-1' : 'text-text-3'}`}
              >
                Stands más visitados
              </button>
            </div>
            <button type="button" onClick={cargarRankings} className="btn-secondary btn-sm">
              Actualizar
            </button>
          </div>
        </div>

        {rankings?.resumen && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-border bg-surface-2 p-3">
              <p className="text-xs text-text-3">Escaneos</p>
              <p className="text-xl font-bold text-text-1">{rankings.resumen.total_escaneos}</p>
            </div>
            <div className="rounded-2xl border border-border bg-surface-2 p-3">
              <p className="text-xs text-text-3">Reingresos</p>
              <p className="text-xl font-bold text-text-1">{rankings.resumen.total_reingresos}</p>
            </div>
            <div className="rounded-2xl border border-border bg-surface-2 p-3">
              <p className="text-xs text-text-3">Visitas QR stands</p>
              <p className="text-xl font-bold text-text-1">{rankings.resumen.total_visitas_qr}</p>
            </div>
            <div className="rounded-2xl border border-border bg-surface-2 p-3">
              <p className="text-xs text-text-3">Entregas nominales</p>
              <p className="text-xl font-bold text-text-1">{rankings.resumen.total_entregas}</p>
            </div>
          </div>
        )}

        {pestanaRanking === 'staff' ? (
          <div className="space-y-2">
            {(rankings?.ranking_staff || []).length === 0 ? (
              <p className="text-sm text-text-3">Aún no hay acciones registradas por operadores.</p>
            ) : (
              (rankings?.ranking_staff || []).map((op, idx) => (
                <div key={op.operador_id} className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface-2 px-4 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 h-7 rounded-full bg-surface border border-border flex items-center justify-center text-xs font-bold text-text-1">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-text-1 truncate">{op.nombre || op.operador_id}</p>
                      <p className="text-xs text-text-2">
                        {op.escaneos} escaneos · {op.reingresos} reingresos · {op.entregas} entregas
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-primary shrink-0">{op.total_acciones} acciones</span>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="space-y-2">
            {(rankings?.ranking_stands || []).length === 0 ? (
              <p className="text-sm text-text-3">Aún no hay visitas QR registradas en stands.</p>
            ) : (
              (rankings?.ranking_stands || []).map((st, idx) => (
                <div key={st.stand_id} className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-surface-2 px-4 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 h-7 rounded-full bg-surface border border-border flex items-center justify-center text-xs font-bold text-text-1">
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-text-1 truncate">{st.nombre}</p>
                      <p className="text-xs text-text-2">
                        {st.personas_en_vivo} en vivo · {st.puntos_otorgados} puntos otorgados
                      </p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-primary shrink-0">{st.visitas_qr} visitas QR</span>
                </div>
              ))
            )}
          </div>
        )}
      </section>
    </div>
  );
}
