import axios from 'axios';
import { auth } from '../lib/sesion.js';
import { API } from '../lib/apiUrl.js';

/* Una sola respuesta a «¿dónde está la API?». Ver `lib/apiUrl.js`: esto se
   leía en cinco archivos con cuatro planes B distintos. */
const BASE_URL = API;

const client = axios.create({
  baseURL: BASE_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

/* Adjunta el JWT de Supabase Auth en cada request. Se anota en la config
   si de verdad se mandó token, porque de eso depende cómo interpretar un
   401 más abajo. */
client.interceptors.request.use(async (config) => {
  /* getSession() refresca solo si el token está por caducar, así que aquí no
     hay que preocuparse de eso: siempre devuelve uno utilizable o ninguno. */
  const sesion = 'sesionFijada' in config ? config.sesionFijada : (await auth.getSession()).data.session;
  delete config.sesionFijada;
  const token = sesion?.access_token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
    config.__conSesion = true;
  }
  return config;
});

/* Un 401 con sesión no siempre es una sesión muerta: un token que caducó
   entre leerlo y usarlo, un reloj desfasado o un fallo momentáneo al
   validarlo daban el mismo 401, y se echaba a la persona a /login varias
   veces al día. Primero se renueva el token y se reintenta UNA vez; sólo si
   la renovación falla o el reintento vuelve a dar 401 se cierra la sesión.
   Varias peticiones a la vez comparten la misma renovación. */
let renovando = null;
async function renovarSesion() {
  if (typeof auth.refreshSession !== 'function') return null;
  if (!renovando) {
    renovando = auth.refreshSession()
      .then(({ data, error }) => (error ? null : data?.session || null))
      .catch(() => null)
      .finally(() => { setTimeout(() => { renovando = null; }, 0); });
  }
  return renovando;
}

client.interceptors.response.use(
  (res) => res,
  async (err) => {
    const status0 = err.response?.status;
    if (status0 === 401 && err.config?.__conSesion && !err.config.__reintento) {
      const nueva = await renovarSesion();
      if (nueva?.access_token) {
        const cfg = { ...err.config, __reintento: true, sesionFijada: nueva };
        try { return await client.request(cfg); } catch (e2) { return Promise.reject(e2); }
      }
    }
    const msg = err.response?.data?.error || err.response?.data?.message || err.message || 'Error desconocido';
    const status = err.response?.status;

    /* Un 401 solo significa "tu sesión murió" si la petición LLEVABA sesión.
       Sin token es simplemente una ruta que exige cuenta, y quien la llamó
       sabrá qué hacer — típicamente ofrecer registrarse. Antes se echaba a
       /login a cualquiera, incluido un visitante anónimo mirando una página
       pública, que es justo lo contrario de lo que uno quiere ahí. */
    if (status === 401 && err.config?.__conSesion && (err.config.__reintento || typeof auth.refreshSession !== 'function' || !(await renovarSesion())?.access_token)) {
      auth.signOut().finally(() => {
        if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
          window.location.href = '/login';
        }
      });
    }

    /* Se conserva el status en el error. Envolverlo en un Error pelado
       obligaba a adivinar la causa a partir del texto del mensaje. */
    const error = new Error(msg);
    error.status = status;
    error.response = err.response;
    return Promise.reject(error);
  }
);

export default client;
