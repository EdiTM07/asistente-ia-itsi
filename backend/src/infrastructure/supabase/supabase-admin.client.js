import { createClient } from '@supabase/supabase-js';

const SERVER_AUTH_OPTIONS = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
};

/**
 * Creates server-only Supabase clients:
 * - `admin`: uses the secret key (service role) for admin Auth and private Storage.
 * - `auth`: uses the publishable key for user sign-in and session refresh mediated by the backend.
 * @param {{ supabaseUrl: string, supabasePublishableKey: string, supabaseSecretKey: string }} config
 * @returns {{ admin: import('@supabase/supabase-js').SupabaseClient, auth: import('@supabase/supabase-js').SupabaseClient }}
 */
export function createSupabaseClients({ supabaseUrl, supabasePublishableKey, supabaseSecretKey }) {
  const admin = createClient(supabaseUrl, supabaseSecretKey, SERVER_AUTH_OPTIONS);
  const auth = createClient(supabaseUrl, supabasePublishableKey, SERVER_AUTH_OPTIONS);
  return { admin, auth };
}
