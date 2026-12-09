import { test } from "node:test";
import assert from "node:assert/strict";
import { validDateOnly, validInstant, isValidTimeZone, isVerificationStale, verificationAgeDays, effectiveStatus } from "../lib/status.ts";
import { checkPublication, isPubliclyDisplayable, isValidOfficialUrl } from "../lib/validation.ts";
import type { Scholarship } from "../types/scholarship.ts";

const NOW = new Date("2026-12-09T02:45:00Z");

test("strict date-only validation", () => {
  assert.equal(validDateOnly("2027-02-15"), "2027-02-15");
  assert.equal(validDateOnly("2027-02-30"), null);          // impossible date
  assert.equal(validDateOnly("2027-13-01"), null);
  assert.equal(validDateOnly("15-02-2027"), null);
  assert.equal(validDateOnly("2027-02-15T00:00:00Z"), null); // datetime is not date-only
  assert.equal(validDateOnly("2027-02-15xyz"), null);
  assert.equal(validDateOnly(null), null);
});
test("strict ISO instant validation", () => {
  assert.ok(validInstant("2027-02-15T23:59:00Z") != null);
  assert.ok(validInstant("2027-02-15T23:59:00+05:00") != null);
  assert.equal(validInstant("2027-02-15"), null);            // date-only is not an instant
  assert.equal(validInstant("2027-02-15T23:59:00"), null);   // no offset: ambiguous
  assert.equal(validInstant("March 5 2027"), null);
  assert.equal(validInstant("garbage"), null);
});
test("IANA timezone validation", () => {
  assert.equal(isValidTimeZone("Asia/Karachi"), true);
  assert.equal(isValidTimeZone("Europe/London"), true);
  assert.equal(isValidTimeZone("UTC"), true);
  assert.equal(isValidTimeZone("Mars/Olympus"), false);
  assert.equal(isValidTimeZone("PKT"), false);
  assert.equal(isValidTimeZone(""), false);
  assert.equal(isValidTimeZone(null), false);
});
test("invalid verification timestamps never read as verified", () => {
  assert.equal(verificationAgeDays("not-a-date", NOW), null);
  assert.equal(verificationAgeDays("2027-06-01T00:00:00Z", NOW), null); // future
  assert.equal(isVerificationStale("not-a-date", NOW), true);
  assert.equal(isVerificationStale(null, NOW), true);
  assert.equal(isVerificationStale("2026-12-01T00:00:00Z", NOW), false);
});
test("malformed deadline never becomes open", () => {
  const s = effectiveStatus({ status: "open", application_open_date: null,
    application_deadline: "2027-02-30", application_deadline_at: "garbage",
    deadline_type: "fixed" }, NOW);
  assert.equal(s, "awaiting_confirmation");
});

const good = {
  title: "Real Award", slug: "real-award", published: true,
  official_url: "https://provider.example.org/apply", provider_id: "p1",
  provider: null, last_verified_at: "2026-12-01T00:00:00Z",
  application_deadline: "2027-03-15", application_deadline_at: null,
  deadline_timezone: null, deadline_type: "fixed", funding_type: "fully_funded",
} as unknown as Scholarship;

test("publication check passes a valid record", () => {
  assert.deepEqual(checkPublication(good, NOW), { ok: true, issues: [] });
  assert.equal(isPubliclyDisplayable(good, NOW), true);
});
test("publication check rejects invalid records", () => {
  const cases: [string, Partial<Scholarship>][] = [
    ["http official url", { official_url: "http://provider.example.org/apply" }],
    ["missing provider", { provider_id: null, provider: null }],
    ["invalid verified date", { last_verified_at: "yesterday" }],
    ["future verified date", { last_verified_at: "2027-06-01T00:00:00Z" }],
    ["impossible deadline", { application_deadline: "2027-02-30" }],
    ["invalid timezone", { deadline_timezone: "Mars/Olympus" }],
    ["fixed without deadline", { application_deadline: null }],
    ["unknown funding", { funding_type: "free_money" as Scholarship["funding_type"] }],
  ];
  for (const [name, patch] of cases) {
    const rec = { ...good, ...patch } as Scholarship;
    assert.equal(checkPublication(rec, NOW).ok, false, name);
    assert.equal(isPubliclyDisplayable(rec, NOW), false, name);
  }
  assert.equal(isPubliclyDisplayable({ ...good, published: false }, NOW), false);
  assert.equal(isValidOfficialUrl("https://example.org"), true);
  assert.equal(isValidOfficialUrl("javascript:alert(1)"), false);
});

test("strict ISO instant: impossible calendar dates rejected, never normalized", () => {
  assert.ok(validInstant("2028-02-29T12:00:00Z") != null);   // leap year
  assert.equal(validInstant("2027-02-29T12:00:00Z"), null);  // non-leap year
  assert.equal(validInstant("2027-02-30T12:00:00Z"), null);  // February 30
  assert.equal(validInstant("2027-04-31T12:00:00Z"), null);  // April 31
  assert.equal(validInstant("2027-13-01T12:00:00Z"), null);  // invalid month
  assert.equal(validInstant("2027-00-10T12:00:00Z"), null);
  assert.equal(validInstant("2027-01-00T12:00:00Z"), null);  // invalid day
});
test("strict ISO instant: time and offset components validated", () => {
  assert.equal(validInstant("2027-01-15T24:00:00Z"), null);  // invalid hour
  assert.equal(validInstant("2027-01-15T12:60:00Z"), null);  // invalid minute
  assert.equal(validInstant("2027-01-15T12:00:60Z"), null);  // invalid second
  assert.equal(validInstant("2027-01-15T12:00:00+15:00"), null); // offset too large
  assert.equal(validInstant("2027-01-15T12:00:00+14:01"), null);
  assert.equal(validInstant("2027-01-15T12:00:00+05:60"), null); // offset minutes
  assert.ok(validInstant("2027-01-15T12:00:00Z") != null);
  assert.ok(validInstant("2027-01-15T12:00:00+05:00") != null);
  assert.ok(validInstant("2027-01-15T12:00:00-05:30") != null);
  assert.ok(validInstant("2027-01-15T12:00:00+14:00") != null);
  // Exact cutoff value preserved, not shifted
  assert.equal(validInstant("2027-01-15T12:00:00+05:00"), Date.parse("2027-01-15T07:00:00Z"));
});
