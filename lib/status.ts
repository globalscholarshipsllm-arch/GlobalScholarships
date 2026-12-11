import type { ScholarshipStatus } from "../types/scholarship";

/**
 * Deadline & status policy (mirrored in SQL: public.effective_status()).
 *
 * - Exact cutoff known: `application_deadline_at` (timestamptz) is compared
 *   as an instant, and `deadline_timezone` records the provider's timezone
 *   for display. The scholarship closes at that instant.
 * - Date only known: `application_deadline` is a calendar date with NO
 *   assumed provider timezone (it is not claimed to be PKT or UTC). It
 *   remains valid throughout that calendar date and is treated as closed
 *   only once the date has fully passed in UTC, which is used purely as a
 *   neutral reference frame for "the date is over". Because a provider in
 *   an earlier timezone may close sooner, the UI always labels it a
 *   "deadline date" and tells applicants to verify the provider's exact
 *   cutoff time and timezone.
 * - No deadline: never invented. Rolling stays rolling; unknown stays
 *   unknown — a scholarship is never classified open merely because its
 *   deadline is unknown.
 * - Inconsistent records are conservative: `closing_soon` (or `open` with a
 *   fixed/unknown deadline type) without a valid deadline becomes
 *   `awaiting_confirmation`, never `open`. Invalid deadline values count
 *   as missing.
 * - Stored `closed`, `suspended` and `awaiting_confirmation` are editorial
 *   states and are never auto-converted to open by dates. (A passed deadline
 *   still closes an awaiting-confirmation record.)
 */
export interface StatusInput {
  status: ScholarshipStatus;
  application_open_date: string | null;
  application_deadline: string | null;        // YYYY-MM-DD, date only
  application_deadline_at?: string | null;    // ISO instant, exact cutoff
  deadline_type?: string | null;
}
const DAY = 86_400_000;
/** UTC calendar date (YYYY-MM-DD) of an instant — reference frame only. */
export const utcDate = (d: Date) => d.toISOString().slice(0, 10);
/**
 * Strict YYYY-MM-DD calendar-date validation (full-string match, real
 * calendar dates only — 2027-02-30 is rejected). Anything else, including
 * datetimes and trailing garbage, is treated as missing.
 */
export function validDateOnly(v: string | null | undefined): string | null {
  if (!v || !/^\d{4}-\d{2}-\d{2}$/.test(v)) return null;
  const parsed = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && utcDate(parsed) === v ? v : null;
}
/**
 * Strict ISO-8601 instant: full date, "T", time, and an explicit offset or
 * "Z". Loose strings ("March 5 2027", date-only, offset-less) are rejected
 * so an exact cutoff is never guessed from ambiguous input.
 */
const ISO_INSTANT =
  /^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.\d{1,6})?)?(Z|[+-]\d{2}:?\d{2})$/;
export function validInstant(v: string | null | undefined): number | null {
  if (!v) return null;
  const m = ISO_INSTANT.exec(v);
  if (!m) return null;
  const [, date, hh, mm, ss, offset] = m;
  // Validate components explicitly: Date.parse() silently normalizes
  // impossible dates (2027-02-30 -> 2027-03-02), so it cannot be trusted
  // as the only check.
  if (validDateOnly(date) == null) return null;      // real calendar date
  if (+hh > 23 || +mm > 59 || (ss !== undefined && +ss > 59)) return null;
  if (offset !== "Z") {
    const digits = offset.slice(1).replace(":", "");
    const oh = +digits.slice(0, 2), om = +digits.slice(2, 4);
    if (om > 59 || oh > 14 || (oh === 14 && om > 0)) return null; // max ±14:00
  }
  const ms = new Date(v).getTime();
  return Number.isNaN(ms) ? null : ms;
}
/** IANA timezone validation (e.g. "Europe/London", "Asia/Karachi", "UTC"). */
export function isValidTimeZone(v: string | null | undefined): boolean {
  if (!v || typeof v !== "string") return false;
  try {
    new Intl.DateTimeFormat("en-GB", { timeZone: v });
    return true;
  } catch {
    return false;
  }
}
/**
 * Effective closing instant (ms) used for status and sorting:
 * exact cutoff if valid, else end of the deadline date (UTC reference
 * frame), else null. Invalid deadline values are treated as missing —
 * never as imminent, and never invented.
 */
export function effectiveDeadlineMs(s: StatusInput): number | null {
  const exact = validInstant(s.application_deadline_at);
  if (exact != null) return exact;
  const date = validDateOnly(s.application_deadline);
  return date ? Date.parse(`${date}T23:59:59.999Z`) : null;
}
export function deadlinePassed(s: StatusInput, now = new Date()): boolean {
  const exact = validInstant(s.application_deadline_at);
  if (exact != null) return exact <= now.getTime();
  const date = validDateOnly(s.application_deadline);
  return date != null && date < utcDate(now);
}
/** Whole days from today's UTC date to the deadline date; null if none valid. */
export function daysUntilDeadline(s: StatusInput, now = new Date()): number | null {
  const exact = validInstant(s.application_deadline_at);
  const raw = exact != null ? utcDate(new Date(exact)) : validDateOnly(s.application_deadline);
  if (!raw) return null;
  return Math.round((Date.parse(`${raw}T00:00:00Z`) - Date.parse(`${utcDate(now)}T00:00:00Z`)) / DAY);
}

export function effectiveStatus(s: StatusInput, now = new Date()): ScholarshipStatus {
  if (s.status === "suspended") return "suspended";
  if (s.status === "closed") return "closed";
  if (deadlinePassed(s, now)) return "closed";
  const openDate = validDateOnly(s.application_open_date);
  const opensInFuture = openDate != null && openDate > utcDate(now);
  if (opensInFuture && ["open", "closing_soon", "rolling", "upcoming"].includes(s.status)) return "upcoming";
  if (s.status === "awaiting_confirmation") return "awaiting_confirmation";
  if (s.status === "unknown") return "unknown";
  if (s.status === "rolling") return "rolling";
  if (s.status === "upcoming" && (!openDate || opensInFuture)) return "upcoming";
  // open / closing_soon / (upcoming whose opening date has arrived).
  // A missing/invalid deadline must never manufacture "open":
  // - closing_soon without a valid deadline is unsubstantiated;
  // - open without a deadline is only trusted for genuinely rolling
  //   admissions. "Varies by programme" and "annual" say nothing about
  //   whether an application window is active right now, so without a
  //   concrete deadline they are awaiting confirmation, never "Open"
  //   (Phase 1.4.1: Erasmus Mundus showed Open + deadline not confirmed).
  // Anything else needs confirmation.
  const days = daysUntilDeadline(s, now);
  if (days == null) {
    const noSingleDeadline = s.deadline_type === "rolling";
    return s.status !== "closing_soon" && noSingleDeadline ? "open" : "awaiting_confirmation";
  }
  if (days <= 30) return "closing_soon";
  return "open";
}

/** Verification-age policy: recheck published records at least every 90 days. */
export const VERIFICATION_RECHECK_DAYS = 90;
/**
 * Age in days, or null when there is no usable verification timestamp.
 * Malformed values and implausible future timestamps (>1 day ahead, beyond
 * clock skew) return null — they must never read as "freshly verified".
 */
export function verificationAgeDays(lastVerifiedAt: string | null, now = new Date()): number | null {
  const ms = validInstant(lastVerifiedAt)
    ?? (validDateOnly(lastVerifiedAt) ? Date.parse(`${lastVerifiedAt}T00:00:00Z`) : null);
  if (ms == null) return null;
  const age = Math.floor((now.getTime() - ms) / DAY);
  return age < -1 ? null : Math.max(age, 0);
}
/** Missing/invalid verification is stale (needs checking), never fresh. */
export const isVerificationStale = (lastVerifiedAt: string | null, now = new Date()) => {
  const age = verificationAgeDays(lastVerifiedAt, now);
  return age == null || age > VERIFICATION_RECHECK_DAYS;
};
