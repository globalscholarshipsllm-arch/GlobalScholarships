import { isValidTimeZone, validDateOnly, validInstant, verificationAgeDays } from "./status.ts";
import { FUNDING_TYPES, type Scholarship } from "../types/scholarship.ts";

/**
 * Publication/verification validation (defence in depth).
 * The database enforces these rules with constraints/triggers/RLS; this
 * layer re-checks records before public display so a malformed row can
 * never be presented as verified. It never fabricates missing values.
 */
export function isValidOfficialUrl(v: string | null | undefined): boolean {
  if (!v) return false;
  try {
    const u = new URL(v);
    return u.protocol === "https:" && u.hostname.includes(".");
  } catch {
    return false;
  }
}

export interface PublicationCheck { ok: boolean; issues: string[]; }

export function checkPublication(
  s: Pick<Scholarship, "title" | "slug" | "published" | "official_url" | "provider_id"
    | "provider" | "last_verified_at" | "application_deadline" | "application_deadline_at"
    | "deadline_timezone" | "deadline_type" | "funding_type">,
  now = new Date(),
): PublicationCheck {
  const issues: string[] = [];
  if (!s.title?.trim()) issues.push("missing title");
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(s.slug ?? "")) issues.push("invalid slug");
  if (!isValidOfficialUrl(s.official_url)) issues.push("official URL missing or not https");
  if (!s.provider_id && !s.provider) issues.push("provider not identified");
  if (verificationAgeDays(s.last_verified_at, now) == null)
    issues.push("last_verified_at missing, malformed, or in the future");
  if (s.application_deadline != null && validDateOnly(s.application_deadline) == null)
    issues.push("application_deadline is not a valid YYYY-MM-DD date");
  if (s.application_deadline_at != null && validInstant(s.application_deadline_at) == null)
    issues.push("application_deadline_at is not a valid ISO instant");
  if (s.deadline_timezone != null && !isValidTimeZone(s.deadline_timezone))
    issues.push("deadline_timezone is not a valid IANA timezone");
  if (s.deadline_type === "fixed" && !s.application_deadline && !s.application_deadline_at)
    issues.push("fixed deadline type without a deadline");
  if (!(FUNDING_TYPES as readonly string[]).includes(s.funding_type))
    issues.push("unknown funding type");
  return { ok: issues.length === 0, issues };
}

/** Public display gate: published AND passing every verification check. */
export const isPubliclyDisplayable = (s: Scholarship, now = new Date()) =>
  s.published === true && checkPublication(s, now).ok;
