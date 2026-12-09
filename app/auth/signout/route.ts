import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";

/** POST-only sign-out (foundation for the future auth UI). */
export async function POST(request: NextRequest) {
  if (isSupabaseConfigured()) {
    try {
      const supabase = await createClient();
      await supabase.auth.signOut();
    } catch { /* session already gone */ }
  }
  return NextResponse.redirect(new URL("/", request.url), { status: 303 });
}
