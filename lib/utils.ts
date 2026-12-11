export const siteUrl = () => (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
export function formatDate(value: string | null | undefined): string | null {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}
export { effectiveStatus, deadlinePassed, daysUntilDeadline, isVerificationStale, isValidTimeZone, VERIFICATION_RECHECK_DAYS } from "./status";
import { isValidTimeZone, validDateOnly, validInstant } from "./status";
export const isSampleMode = () =>
  process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_USE_SAMPLE_DATA === "true";
export { isSupabaseConfigured } from "./env";

/** Human deadline label. Date-only deadlines are labelled as such — the
 *  provider's exact cutoff time/timezone must be verified officially. */
export function deadlineLabel(s: { application_deadline: string | null; application_deadline_at: string | null; deadline_timezone: string | null; deadline_type: string }): string {
  const exactMs = validInstant(s.application_deadline_at);
  if (exactMs != null) {
    const d = new Date(exactMs);
    const tzValid = isValidTimeZone(s.deadline_timezone);
    const tz = tzValid ? (s.deadline_timezone as string) : "UTC";
    const when = d.toLocaleString("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: tz, timeZoneName: "short" });
    // Never display an invalid stored timezone as if it were authoritative.
    return tzValid
      ? `Deadline: ${when} (${tz})`
      : `Deadline: ${when} — provider timezone not confirmed, verify the exact cutoff officially`;
  }
  const date = validDateOnly(s.application_deadline) ? formatDate(s.application_deadline) : null;
  if (date) return `Deadline date: ${date} — verify the provider's exact cutoff time and timezone`;
  if (s.deadline_type === "rolling") return "Rolling deadline — no fixed closing date announced";
  if (s.deadline_type === "varies_by_program") return "Deadline varies by programme — check the individual programme deadline on the official source";
  if (s.deadline_type === "annual") return "Annual application cycle — next deadline not confirmed, check the official source";
  if (s.deadline_type === "not_announced") return "Deadline not yet announced";
  return "Deadline not confirmed — check the official source";
}
