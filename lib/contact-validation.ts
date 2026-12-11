/**
 * Pure validation for the contact form, shared by the API route and unit
 * tests. Limits mirror the database checks in migration 008
 * (contact_messages) so invalid submissions are rejected before insert.
 */
export interface ContactInput {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export const CONTACT_LIMITS = {
  name: { min: 2, max: 100 },
  email: { max: 254 },
  subject: { min: 3, max: 150 },
  message: { min: 10, max: 5000 },
} as const;

/** Minimum time a human plausibly needs to fill the form. */
export const CONTACT_MIN_FILL_MS = 3000;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type ContactValidation =
  | { ok: true; value: ContactInput }
  | { ok: false; errors: Record<string, string> };

function str(v: unknown): string {
  return typeof v === "string" ? v.trim() : "";
}

export function validateContactInput(body: unknown): ContactValidation {
  const b = (body ?? {}) as Record<string, unknown>;
  const value: ContactInput = {
    name: str(b.name),
    email: str(b.email),
    subject: str(b.subject),
    message: str(b.message),
  };
  const errors: Record<string, string> = {};
  if (value.name.length < CONTACT_LIMITS.name.min)
    errors.name = "Please enter your name.";
  else if (value.name.length > CONTACT_LIMITS.name.max)
    errors.name = `Name must be ${CONTACT_LIMITS.name.max} characters or fewer.`;
  if (!value.email) errors.email = "Please enter your email address.";
  else if (value.email.length > CONTACT_LIMITS.email.max || !EMAIL_RE.test(value.email))
    errors.email = "Please enter a valid email address.";
  if (value.subject.length < CONTACT_LIMITS.subject.min)
    errors.subject = "Please enter a subject.";
  else if (value.subject.length > CONTACT_LIMITS.subject.max)
    errors.subject = `Subject must be ${CONTACT_LIMITS.subject.max} characters or fewer.`;
  if (value.message.length < CONTACT_LIMITS.message.min)
    errors.message = `Please write a message of at least ${CONTACT_LIMITS.message.min} characters.`;
  else if (value.message.length > CONTACT_LIMITS.message.max)
    errors.message = `Message must be ${CONTACT_LIMITS.message.max} characters or fewer.`;
  return Object.keys(errors).length ? { ok: false, errors } : { ok: true, value };
}

/** Honeypot: a field real visitors never see or fill. Filled = bot. */
export function isHoneypotFilled(body: unknown): boolean {
  const b = (body ?? {}) as Record<string, unknown>;
  return typeof b.website === "string" && b.website.trim().length > 0;
}

/**
 * Minimum-fill-time check. startedAt is the client timestamp (ms) when the
 * form was rendered. Missing/invalid/future timestamps or submissions
 * faster than a human could type are treated as automated.
 */
export function isTooFast(body: unknown, now: number = Date.now()): boolean {
  const b = (body ?? {}) as Record<string, unknown>;
  const startedAt = typeof b.startedAt === "number" ? b.startedAt : NaN;
  if (!Number.isFinite(startedAt)) return true;
  const elapsed = now - startedAt;
  return elapsed < CONTACT_MIN_FILL_MS;
}
