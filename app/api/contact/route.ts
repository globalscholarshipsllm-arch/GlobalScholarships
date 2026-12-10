import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/env";
import {
  validateContactInput, isHoneypotFilled, isTooFast,
} from "@/lib/contact-validation";

export const dynamic = "force-dynamic";

/**
 * Contact form submission. Inserts into public.contact_messages via the
 * anon client (RLS: anon INSERT only, migration 008). Success is returned
 * ONLY when the insert actually succeeds — never a fake confirmation.
 * Message contents are never logged.
 *
 * Spam protection: honeypot field + minimum fill time (both answered with
 * a silent fake success so bots learn nothing) and a per-IP rate limit.
 * The rate limit is in-memory and therefore best-effort on serverless
 * hosting (each instance has its own counter); the database checks and
 * RLS remain the hard guarantees.
 */
const RATE_LIMIT = 3; // submissions
const RATE_WINDOW_MS = 60 * 60 * 1000; // per hour per IP
const hits = new Map<string, number[]>();

function rateLimited(ip: string, now: number): boolean {
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW_MS);
  if (recent.length >= RATE_LIMIT) { hits.set(ip, recent); return true; }
  recent.push(now);
  hits.set(ip, recent);
  if (hits.size > 10000) hits.clear(); // bound memory on long-lived instances
  return false;
}

function json(body: unknown, status = 200) {
  return NextResponse.json(body, {
    status, headers: { "Cache-Control": "no-store" },
  });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ ok: false, error: "Invalid request." }, 400);
  }

  // Bots: pretend success, store nothing.
  if (isHoneypotFilled(body) || isTooFast(body)) return json({ ok: true });

  const validation = validateContactInput(body);
  if (!validation.ok)
    return json({ ok: false, error: "Please check the form and try again.",
      errors: validation.errors }, 400);

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim()
    || request.headers.get("x-real-ip") || "unknown";
  if (rateLimited(ip, Date.now()))
    return json({ ok: false,
      error: "Too many messages from this connection. Please try again later." }, 429);

  if (!isSupabaseConfigured())
    return json({ ok: false,
      error: "The contact form is not available right now. Please try again later." }, 503);

  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("contact_messages")
      .insert(validation.value);
    if (error)
      return json({ ok: false,
        error: "Your message could not be sent. Please try again later." }, 502);
  } catch {
    return json({ ok: false,
      error: "Your message could not be sent. Please try again later." }, 502);
  }
  return json({ ok: true });
}
