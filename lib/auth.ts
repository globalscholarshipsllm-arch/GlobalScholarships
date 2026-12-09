import { createClient } from "@/lib/supabase/server";
import { isAdminUser } from "@/lib/auth-claims";
import { isSupabaseConfigured } from "@/lib/env";

/**
 * Server-side auth helpers (foundation for a future login/dashboard phase;
 * no auth UI ships in Phase 1.2). Always verify with getUser() — it
 * validates the JWT with Supabase Auth — never trust cookie contents alone.
 * Database RLS remains the enforcement layer; these helpers only gate UI
 * and server actions.
 */
export async function getCurrentUser() {
  if (!isSupabaseConfigured()) return null;
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.getUser();
    return error ? null : data.user;
  } catch {
    return null; // expired/invalid session reads as signed out
  }
}
export async function requireAdmin() {
  const user = await getCurrentUser();
  return user && isAdminUser(user) ? user : null;
}
export { isAdminUser };
