/* src/lib/supabase.js
 * Stub ligero de compatibilidad sin dependencia de @supabase/supabase-js.
 * Gestek v2 opera 100% sobre autenticación y almacenamiento propio en cPanel + MySQL. */
import { authPropia } from './authPropia.js';

export const supabaseConfigured = false;

export const supabase = {
  auth: authPropia,
  storage: {
    from() {
      const noDisponible = () => Promise.resolve({
        data: null,
        error: { message: 'Almacenamiento gestionado por el servidor propio de Gestek (cPanel).' },
      });
      return {
        upload: noDisponible,
        remove: noDisponible,
        createSignedUrl: noDisponible,
        getPublicUrl: () => ({ data: { publicUrl: '' } }),
      };
    },
  },
};

/* Helper: redirect URL absoluta para flujos de email (confirmación, recovery) */
export function authRedirect(path) {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  return `${origin}${path}`;
}
