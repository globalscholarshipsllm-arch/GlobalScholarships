import { test } from "node:test";
import assert from "node:assert/strict";
import { effectiveStatus, deadlinePassed, daysUntilDeadline, isVerificationStale, type StatusInput } from "../lib/status.ts";

const NOW = new Date("2026-12-09T02:45:00Z"); // a Wednesday morning UTC
const base: StatusInput = { status: "open", application_open_date: null, application_deadline: null, application_deadline_at: null };
const s = (patch: Partial<StatusInput>) => ({ ...base, ...patch });

test("deadline today: still valid throughout the deadline date (closing soon)", () => {
  assert.equal(effectiveStatus(s({ application_deadline: "2026-12-09" }), NOW), "closing_soon");
  assert.equal(effectiveStatus(s({ application_deadline: "2026-12-09" }), new Date("2026-12-09T23:59:59Z")), "closing_soon");
  assert.equal(deadlinePassed(s({ application_deadline: "2026-12-09" }), NOW), false);
});
test("deadline yesterday: closed, even if stored status is open", () => {
  assert.equal(effectiveStatus(s({ application_deadline: "2026-12-08" }), NOW), "closed");
});
test("deadline tomorrow: closing soon", () => {
  assert.equal(effectiveStatus(s({ application_deadline: "2026-12-10" }), NOW), "closing_soon");
});
test("deadline within 30 days: closing soon; exactly 30 counts", () => {
  assert.equal(effectiveStatus(s({ application_deadline: "2027-01-08" }), NOW), "closing_soon");
});
test("deadline more than 30 days away: open", () => {
  assert.equal(effectiveStatus(s({ application_deadline: "2027-01-09" }), NOW), "open");
  assert.equal(effectiveStatus(s({ application_deadline: "2027-06-01" }), NOW), "open");
});
test("application opening date in the future: upcoming", () => {
  assert.equal(effectiveStatus(s({ application_open_date: "2027-01-01", application_deadline: "2027-03-01" }), NOW), "upcoming");
});
test("upcoming with opening date arrived and distant deadline: open", () => {
  assert.equal(effectiveStatus(s({ status: "upcoming", application_open_date: "2026-12-01", application_deadline: "2027-06-01" }), NOW), "open");
});
test("upcoming without a known opening date stays upcoming", () => {
  assert.equal(effectiveStatus(s({ status: "upcoming", application_deadline: "2027-06-01" }), NOW), "upcoming");
});
test("rolling with no deadline: rolling, no artificial deadline", () => {
  assert.equal(effectiveStatus(s({ status: "rolling" }), NOW), "rolling");
});
test("unknown deadline / unknown status is never auto-open", () => {
  assert.equal(effectiveStatus(s({ status: "unknown" }), NOW), "unknown");
  assert.equal(effectiveStatus(s({ status: "unknown", application_deadline: "2027-06-01" }), NOW), "unknown");
});
test("closed stays closed even with a future deadline", () => {
  assert.equal(effectiveStatus(s({ status: "closed", application_deadline: "2027-06-01" }), NOW), "closed");
});
test("suspended stays suspended regardless of dates", () => {
  assert.equal(effectiveStatus(s({ status: "suspended", application_deadline: "2027-06-01" }), NOW), "suspended");
  assert.equal(effectiveStatus(s({ status: "suspended", application_deadline: "2026-01-01" }), NOW), "suspended");
});
test("awaiting confirmation is never auto-open; passed deadline closes it", () => {
  assert.equal(effectiveStatus(s({ status: "awaiting_confirmation", application_deadline: "2027-06-01" }), NOW), "awaiting_confirmation");
  assert.equal(effectiveStatus(s({ status: "awaiting_confirmation", application_deadline: "2026-12-01" }), NOW), "closed");
});
test("exact cutoff instant is honoured to the minute", () => {
  const exact = s({ application_deadline: "2026-12-09", application_deadline_at: "2026-12-09T12:00:00Z" });
  assert.equal(effectiveStatus(exact, new Date("2026-12-09T11:59:00Z")), "closing_soon");
  assert.equal(effectiveStatus(exact, new Date("2026-12-09T12:00:01Z")), "closed");
});
test("verification staleness: >90 days flagged, missing date not stale-flagged", () => {
  assert.equal(isVerificationStale("2026-12-01T00:00:00Z", NOW), false);
  assert.equal(isVerificationStale("2026-08-01T00:00:00Z", NOW), true);
  assert.equal(isVerificationStale(null, NOW), true); // missing verification is never "fresh"
});

test("closing_soon without a deadline is awaiting confirmation, never open", () => {
  assert.equal(effectiveStatus(s({ status: "closing_soon" }), NOW), "awaiting_confirmation");
  assert.equal(effectiveStatus(s({ status: "closing_soon", deadline_type: "rolling" }), NOW), "awaiting_confirmation");
});
test("open without a deadline: fixed/unknown type needs confirmation", () => {
  assert.equal(effectiveStatus(s({ status: "open", deadline_type: "fixed" }), NOW), "awaiting_confirmation");
  assert.equal(effectiveStatus(s({ status: "open", deadline_type: "not_announced" }), NOW), "awaiting_confirmation");
  assert.equal(effectiveStatus(s({ status: "open" }), NOW), "awaiting_confirmation");
});
test("open with varies/annual deadline type but no deadline needs confirmation; rolling preserved", () => {
  // Phase 1.4.1: varies_by_program/annual do not prove an active window.
  assert.equal(effectiveStatus(s({ status: "open", deadline_type: "varies_by_program" }), NOW), "awaiting_confirmation");
  assert.equal(effectiveStatus(s({ status: "open", deadline_type: "annual" }), NOW), "awaiting_confirmation");
  assert.equal(effectiveStatus(s({ status: "open", deadline_type: "rolling" }), NOW), "open");
  assert.equal(effectiveStatus(s({ status: "rolling", deadline_type: "rolling" }), NOW), "rolling");
});
test("invalid deadline values are treated as missing, not imminent or open", () => {
  assert.equal(effectiveStatus(s({ status: "closing_soon", application_deadline: "not-a-date" }), NOW), "awaiting_confirmation");
  assert.equal(effectiveStatus(s({ status: "open", application_deadline: "2027-02-30" }), NOW), "awaiting_confirmation");
  assert.equal(effectiveStatus(s({ status: "open", application_deadline_at: "garbage", deadline_type: "fixed" }), NOW), "awaiting_confirmation");
  // invalid exact cutoff falls back to a valid deadline date
  assert.equal(effectiveStatus(s({ status: "open", application_deadline_at: "garbage", application_deadline: "2027-06-01" }), NOW), "open");
});
test("inconsistent stored statuses resolve conservatively", () => {
  // stored closing_soon but deadline far away -> open (date evidence wins)
  assert.equal(effectiveStatus(s({ status: "closing_soon", application_deadline: "2027-06-01" }), NOW), "open");
  // stored open but deadline passed -> closed
  assert.equal(effectiveStatus(s({ status: "open", application_deadline: "2026-01-01" }), NOW), "closed");
  // upcoming that arrived but has no deadline evidence -> awaiting confirmation
  assert.equal(effectiveStatus(s({ status: "upcoming", application_open_date: "2026-12-01" }), NOW), "awaiting_confirmation");
});

test("exact cutoff wins over conflicting date-only deadline (far exact, near date)", () => {
  // Exact cutoff >30 days away, date-only field within 30 days -> open.
  const rec = s({ status: "open", application_deadline: "2026-12-20",
                  application_deadline_at: "2027-02-15T12:00:00Z" });
  assert.equal(effectiveStatus(rec, NOW), "open");
  assert.equal(daysUntilDeadline(rec, NOW), 68);
});
test("exact cutoff wins over conflicting date-only deadline (near exact, far date)", () => {
  // Exact cutoff within 30 days, date-only field >30 days away -> closing soon.
  const rec = s({ status: "open", application_deadline: "2027-03-01",
                  application_deadline_at: "2026-12-20T12:00:00Z" });
  assert.equal(effectiveStatus(rec, NOW), "closing_soon");
  assert.equal(daysUntilDeadline(rec, NOW), 11);
});
