import { createBrowserClient } from "@supabase/ssr";
import { timeoutFetch } from "./timeout-fetch";
import { supabaseEnv } from "@/lib/env";
/** Browser client — anon key only, protected by Row Level Security. */
export function createClient() {
  return createBrowserClient(
    supabaseEnv()!.url,
    supabaseEnv()!.anonKey,
    { db: { retry: false }, global: { fetch: timeoutFetch } },
  );
}
