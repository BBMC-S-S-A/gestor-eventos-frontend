/* src/lib/sesion.js
 * Sesión gestionada 100% por el backend propio de Gestek (cPanel + MySQL). */
import { authRedirect } from './supabase.js';
import { authPropia } from './authPropia.js';

export const AUTH_PROPIA = true;
export const auth = authPropia;
export const authConfigurado = true;

export { authRedirect };
