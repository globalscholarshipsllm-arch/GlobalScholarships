import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { timeoutFetch } from "./timeout-fetch";
import { supabaseEnv } from "@/lib/env";
/** Server client (anon key + RLS). Auth-ready: session cookies are wired for
 *  future login/dashboard phases. Never use a service-role key here. */
export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    supabaseEnv()!.url,
    supabaseEnv()!.anonKey,
    { db: { retry: false }, global: { fetch: timeoutFetch }, cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (list) => { try { list.forEach(({ name, value, options }) => cookieStore.set(name, value, options)); } catch { /* read-only in Server Components */ } },
    } },
  );
}
