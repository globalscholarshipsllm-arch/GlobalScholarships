/**
 * Environment configuration validation.
 * Only NEXT_PUBLIC_* variables exist in this app (anon key + RLS); there is
 * no server-only secret in Phase 1.2. Invalid configuration is reported as
 * "not configured" with a clear server-side log, never a crash or a leak.
 */
export interface SupabaseEnv { url: string; anonKey: string; }

export function validateSupabaseEnv(
  url: string | undefined, anonKey: string | undefined,
): { ok: true; env: SupabaseEnv } | { ok: false; reason: string; missing: boolean } {
  if (!url || !anonKey) return { ok: false, missing: true, reason: "NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY not set" };
  let parsed: URL;
  try { parsed = new URL(url); } catch { return { ok: false, missing: false, reason: "NEXT_PUBLIC_SUPABASE_URL is not a valid URL" }; }
  if (parsed.protocol !== "https:" && parsed.hostname !== "localhost" && parsed.hostname !== "127.0.0.1")
    return { ok: false, missing: false, reason: "NEXT_PUBLIC_SUPABASE_URL must be https (except local development)" };
  if (anonKey.length < 20) return { ok: false, missing: false, reason: "NEXT_PUBLIC_SUPABASE_ANON_KEY looks too short to be a real key" };
  return { ok: true, env: { url: url.replace(/\/$/, ""), anonKey } };
}

let warned = false;
export function supabaseEnv(): SupabaseEnv | null {
  const r = validateSupabaseEnv(
    process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  if (!r.ok) {
    if (!warned && typeof window === "undefined") {
      console.warn(`[global-scholarships] Supabase not configured: ${r.reason}`);
      warned = true;
    }
    return null;
  }
  return r.env;
}
export const isSupabaseConfigured = () => supabaseEnv() != null;

/** "configured" | "missing" (no vars) | "invalid" (vars present but wrong). */
export function supabaseConfigState(): "configured" | "missing" | "invalid" {
  const r = validateSupabaseEnv(
    process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
  return r.ok ? "configured" : r.missing ? "missing" : "invalid";
}
