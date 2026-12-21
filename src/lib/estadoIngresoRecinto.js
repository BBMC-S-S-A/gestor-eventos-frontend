/* src/lib/estadoIngresoRecinto.js
 * Estado compartido de ingreso validado en puerta para un evento.
 *
 * Cuando el staff escanea la boleta QR en Puerta (CheckinTab) o el visitante abre
 * una boleta ya validada en puerta (MiTicketPage), se activa automáticamente:
 *   - Recorrido 3D con Avatar, Paradas coleccionables y Conexiones QR
 *   - Pedidos activos en la Plazoleta Gastronómica POS
 *
 * Sincroniza entre pestañas del navegador vía evento `storage` y dentro de la
 * misma pestaña vía `CustomEvent('gestek:ingreso-recinto')`. */

import { useEffect, useState } from 'react';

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
  } catch { /* entorno sin window */ }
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
