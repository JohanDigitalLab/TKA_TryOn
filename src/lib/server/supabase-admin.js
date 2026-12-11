import { createClient } from "@supabase/supabase-js";

/**
 * Client service-role (hanya server). Dipakai untuk membuat user auth secara
 * resmi lewat GoTrue Admin API sehingga login password selalu berfungsi
 * (identities & emails dibuat konsisten oleh GoTrue).
 */
export function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
