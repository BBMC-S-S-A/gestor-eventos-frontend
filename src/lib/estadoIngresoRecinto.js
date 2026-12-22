/* src/lib/estadoIngresoRecinto.js
 * Estado compartido de ingreso validado en puerta para un evento.
 *
 * Cuando el staff escanea la boleta QR en Puerta (CheckinTab) o el visitante abre
 * una boleta ya validada en puerta (MiTicketPage), se activa automáticamente:
 *   - Recorrido 3D con Avatar, Paradas coleccionables y Conexiones QR
 *   - Pedidos activos en la Plazoleta Gastronómica POS
 *
 * Sincroniza entre pestañas del navegador vía evento `storage`, dentro de la
 * misma pestaña vía `CustomEvent('gestek:ingreso-recinto')`, y entre dos
 * dispositivos distintos consultando el estado real de la boleta en el servidor. */

import { useEffect, useState } from 'react';
import { eventosApi } from '../api/eventos.js';
import { codigoDeBoletaConocida } from '../components/public/BoletaConocida.jsx';

const EVENTO_DOM = 'gestek:ingreso-recinto';
const claveDe = (slug) => `gestek-ingreso-recinto-v1:${slug || 'default'}`;

export function leerIngresoRecinto(slug) {
  if (!slug) return { validado: false, codigo: '', nombre: '', fecha: '' };
  try {
    const raw = localStorage.getItem(claveDe(slug));
    if (!raw) return { validado: false, codigo: '', nombre: '', fecha: '' };
    const parsed = JSON.parse(raw);
    return {
      validado: Boolean(parsed?.validado),
      codigo: String(parsed?.codigo || ''),
      nombre: String(parsed?.nombre || ''),
      fecha: String(parsed?.fecha || ''),
    };
  } catch {
    return { validado: false, codigo: '', nombre: '', fecha: '' };
  }
}

export function activarIngresoRecinto(slug, { codigo = '', nombre = '' } = {}) {
  if (!slug) return;
  const payload = {
    validado: true,
    codigo: String(codigo || '').toUpperCase(),
    nombre: String(nombre || ''),
    fecha: new Date().toISOString(),
  };
  try {
    localStorage.setItem(claveDe(slug), JSON.stringify(payload));
  } catch { /* modo privado sin almacenamiento */ }
  try {
    window.dispatchEvent(new CustomEvent(EVENTO_DOM, { detail: { slug, ...payload } }));
  } catch { /* entorno sin window (tests node) */ }
}

export function revocarIngresoRecinto(slug) {
  if (!slug) return;
  try {
    localStorage.removeItem(claveDe(slug));
  } catch { /* modo privado sin almacenamiento */ }
  try {
    window.dispatchEvent(new CustomEvent(EVENTO_DOM, { detail: { slug, validado: false } }));
  } catch { /* entorno sin window (tests node) */ }
}

export function useIngresoRecinto(slug) {
  const [estado, setEstado] = useState(() => leerIngresoRecinto(slug));

  useEffect(() => {
    setEstado(leerIngresoRecinto(slug));
    const onLocal = (e) => {
      if (!e?.detail?.slug || e.detail.slug === slug) {
        setEstado(leerIngresoRecinto(slug));
      }
    };
    const onStorage = (e) => {
      if (!e.key || e.key === claveDe(slug)) {
        setEstado(leerIngresoRecinto(slug));
      }
    };
    window.addEventListener(EVENTO_DOM, onLocal);
    window.addEventListener('storage', onStorage);
    return () => {
      window.removeEventListener(EVENTO_DOM, onLocal);
      window.removeEventListener('storage', onStorage);
    };
  }, [slug]);

  return estado;
}

/* Sincroniza en segundo plano entre dos celulares distintos: si el navegador
 * conoce la boleta del visitante y todavía no se ha activado el ingreso, consulta
 * el servidor cada 8 s hasta que puerta valide el QR (usado_puerta / usado). */
export function useSincronizarIngresoServidor(slug) {
  const estado = useIngresoRecinto(slug);

  useEffect(() => {
    if (!slug || estado.validado) return undefined;
    let vivo = true;

    const comprobar = () => {
      if (!vivo) return;
      if (typeof document !== 'undefined' && document.hidden) return;
      const cod = codigoDeBoletaConocida(slug);
      if (!cod) return;

      eventosApi.ticketByCode(cod)
        .then((d) => {
          if (!vivo) return;
          const tk = d?.ticket;
          if (!tk) return;
          if (tk.evento?.slug && tk.evento.slug !== slug) return;
          const yaEntro = Boolean(tk.usado_puerta || tk.estado === 'usado' || tk.checked_in_at);
          if (yaEntro) {
            activarIngresoRecinto(slug, {
              codigo: tk.codigo || cod,
              nombre: tk.guest_nombre || '',
            });
          }
        })
        // Error de red o 404 temporal al verificar estado de ingreso en segundo plano
        .catch(() => {});
    };

    comprobar();
    const timer = window.setInterval(comprobar, 8000);
    return () => {
      vivo = false;
      window.clearInterval(timer);
    };
  }, [slug, estado.validado]);

  return estado;
}
