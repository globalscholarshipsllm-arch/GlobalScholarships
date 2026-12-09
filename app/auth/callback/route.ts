import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

/**
 * Auth callback (foundation): exchanges the email-confirmation / magic-link
 * code for a session cookie. Configure this URL in Supabase Auth redirect
 * allow-list: <site>/auth/callback. No login UI ships in Phase 1.2.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next");
  const safeNext = next && next.startsWith("/") && !next.startsWith("//") ? next : "/";
  if (code && isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) return NextResponse.redirect(`${origin}${safeNext}`);
    } catch { /* fall through to error redirect */ }
  }
  return NextResponse.redirect(`${origin}/?auth_error=1`);
}
