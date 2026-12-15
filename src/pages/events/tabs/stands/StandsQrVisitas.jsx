/* src/pages/events/tabs/stands/StandsQrVisitas.jsx
 * QR descargable por Stand + conteo en vivo de visitas QR y personas presentes (CONTRATOS_V2.md). */
import { useEffect, useState, useCallback } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { networkingApi } from '../../../../api/networking.js';
import { trazabilidadApi } from '../../../../api/trazabilidad.js';
import { useSondeo } from '../../../../hooks/useSondeo.js';
import { useToast } from '../../../../context/ToastContext.jsx';
import GLoader from '../../../../components/ui/GLoader.jsx';

export default function StandsQrVisitas({ evento }) {
  const { success, error: toastErr } = useToast();
  const [stands, setStands] = useState(null);
  const [visitasMap, setVisitasMap] = useState({});
  const [zonaFuego, setZonaFuego] = useState(null);

  const cargar = useCallback(async () => {
    try {
      const [expRes, visRes] = await Promise.all([
        networkingApi.list(evento.id).catch(() => ({ expositores: [] })),
        trazabilidadApi.visitasStandsAdmin(evento.id).catch(() => null),
      ]);
      const lista = expRes?.expositores || expRes?.stands || [];
      const porStand = {};
      for (const s of (visRes?.stands || [])) {
        porStand[String(s.stand_id)] = s;
      }
      setVisitasMap(porStand);
      setZonaFuego(visRes?.zona_mas_concurrida || null);
      if (lista.length > 0) {
        setStands(lista);
      } else if (Array.isArray(visRes?.stands) && visRes.stands.length > 0) {
        setStands(visRes.stands.map((s) => ({ id: s.stand_id, nombre: s.nombre, stand: s.stand_numero, zona_id: s.zona_id })));
      } else {
        setStands([]);
      }
    } catch {
      setStands((prev) => prev ?? []);
    }
  }, [evento.id]);

  useEffect(() => { cargar(); }, [cargar]);
  useSondeo(cargar, 15000);

  const urlDeStand = (standId) => {
    const origen = typeof window !== 'undefined' ? window.location.origin : 'https://gestek.co';
    return `${origen}/explorar/${evento.slug}/mapa?stand=${encodeURIComponent(standId)}`;
  };

  const copiarEnlace = async (standId) => {
    try {
      await navigator.clipboard.writeText(urlDeStand(standId));
      success('Enlace QR del stand copiado.');
    } catch {
      toastErr('No se pudo copiar el enlace.');
    }
  };

  const descargarPng = (standId, nombreStand) => {
    const svgEl = document.getElementById(`qr-stand-svg-${standId}`);
    if (!svgEl) return;
    const xml = new window.XMLSerializer().serializeToString(svgEl);
    const svgBlob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 480;
      canvas.height = 560;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 60, 48, 360, 360);
      ctx.fillStyle = '#141417';
      ctx.font = '700 22px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(String(nombreStand || 'Stand').slice(0, 32), 240, 456);
      ctx.fillStyle = '#6B7280';
      ctx.font = '500 15px system-ui, sans-serif';
      ctx.fillText('Escanea para ver ficha y registrar tu visita', 240, 490);
      URL.revokeObjectURL(url);
      const a = document.createElement('a');
      a.download = `qr-stand-${String(standId).toLowerCase()}.png`;
      a.href = canvas.toDataURL('image/png');
      a.click();
      success(`QR descargado para ${nombreStand}.`);
    };
    img.src = url;
  };

  if (stands === null) return <GLoader message="Cargando códigos QR de stands..." />;

  return (
    <div className="space-y-4">
      {zonaFuego && (
        <div className="gk-sheet p-4 border border-[#F59E0B]/40 bg-[#FFF8E1]/60 dark:bg-[#F59E0B]/10 flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-full bg-gradient-to-tr from-[#EF4444] via-[#F59E0B] to-[#FDE047] flex items-center justify-center text-white shadow-sm animate-pulse" aria-hidden="true">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 24 24"><path d="M13.5 2.2c.3 3.2-1.8 5.2-3.4 6.9-1.5 1.6-2.6 3.1-2.6 5.4a5.5 5.5 0 0011 0c0-3.4-2.2-5.9-3.6-8.1-.5-.8-1-2.4-1.4-4.2z" /></svg>
            </span>
            <div>
              <p className="text-[12px] font-bold uppercase tracking-wider text-[#B45309] dark:text-[#FCD34D]">
                Zona más concurrida en vivo
              </p>
              <p className="text-[15px] font-semibold text-text-1">
                {zonaFuego.nombre} · {Number(zonaFuego.personas_en_vivo || 0)} personas ahora
              </p>
            </div>
          </div>
          <a
            href={`/explorar/${evento.slug}/mapa`}
            target="_blank"
            rel="noreferrer"
            className="gk-btn !min-h-[38px] !text-[13px]"
          >
            Ver mapa en vivo
          </a>
        </div>
      )}

      {stands.length === 0 ? (
        <div className="rounded-3xl border border-border bg-surface/40 px-6 py-12 text-center text-text-2 text-sm">
          Aún no hay stands creados. Agrega el primer stand para generar su código QR descargable.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {stands.map((s) => {
            const sid = s.id || s.stand_id;
            const stats = visitasMap[String(sid)] || {};
            const url = urlDeStand(sid);
            return (
              <div key={sid} className="gk-sheet p-5 flex flex-col justify-between gap-4 border border-border">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-[16px] font-bold text-text-1 truncate">{s.nombre}</p>
                    <p className="text-xs text-text-3 mt-0.5">
                      {s.stand ? `Stand ${s.stand}` : 'Stand registrado'}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="inline-block text-[12px] font-bold px-2.5 py-0.5 rounded-full bg-[#14644E]/15 text-[#14644E] dark:text-[#7CEAC0] tabular-nums">
                      {Number(stats.personas_en_vivo || 0)} en vivo
                    </span>
                    <p className="text-[11px] text-text-3 mt-0.5 tabular-nums">
                      {Number(stats.visitas_total || 0)} visitas QR
                    </p>
                  </div>
                </div>

                <div className="flex justify-center py-2">
                  <div className="bg-white p-3 rounded-2xl border border-black/10 shadow-sm">
                    <QRCodeSVG
                      id={`qr-stand-svg-${sid}`}
                      value={url}
                      size={148}
                      fgColor="#141417"
                      bgColor="#FFFFFF"
                      level="M"
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => descargarPng(sid, s.nombre)}
                    className="gk-btn gk-btn-gold flex-1 !min-h-[38px] !text-[13px]"
                  >
                    Descargar PNG
                  </button>
                  <button
                    type="button"
                    onClick={() => copiarEnlace(sid)}
                    className="gk-btn !min-h-[38px] !text-[13px]"
                  >
                    Copiar enlace
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
