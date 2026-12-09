import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSampleMode } from "@/lib/utils";
import { isSupabaseConfigured, supabaseConfigState } from "@/lib/env";

export const dynamic = "force-dynamic";

/**
 * Deployment health check. Reports configuration/reachability only —
 * never keys, URLs with credentials, or database internals.
 * Semantics:
 *  - 200 {"status":"ok"}            configured and database reachable
 *  - 200 {"status":"not_configured"} no Supabase env vars (site still
 *                                     serves; intentional pre-launch state)
 *  - 503 {"status":"unhealthy"}     configured but database unreachable
 *  - 503 {"status":"configuration_error"} env vars present but invalid
 */
export async function GET() {
  const configured = isSupabaseConfigured();
  let database: "not_configured" | "reachable" | "unreachable" = "not_configured";
  if (configured) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.rpc("scholarship_stats");
      database = error ? "unreachable" : "reachable";
    } catch {
      database = "unreachable";
    }
  }
  const configState = supabaseConfigState();
  const status = configState === "invalid" ? "configuration_error"
    : !configured ? "not_configured"
    : database === "reachable" ? "ok" : "unhealthy";
  return NextResponse.json(
    { status, sampleMode: isSampleMode(), supabaseConfigured: configured, database },
    { status: status === "unhealthy" || status === "configuration_error" ? 503 : 200,
      headers: { "Cache-Control": "no-store" } },
  );
}
