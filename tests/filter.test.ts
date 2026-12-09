import { test } from "node:test";
import assert from "node:assert/strict";
import { applyFilters, sanitizeSearch } from "../lib/filters.ts";
import { sampleScholarships } from "../lib/data/sample.ts";

test("unpublished records never appear", () => {
  const { data, total } = applyFilters(sampleScholarships, {});
  assert.equal(total, 5);
  assert.ok(data.every((s) => s.published));
  assert.ok(!data.some((s) => s.slug === "sample-unpublished"));
});
test("combined filters work together", () => {
  const { data } = applyFilters(sampleScholarships, { country: "united-kingdom", degree: "masters", funding: "fully_funded" });
  assert.deepEqual(data.map((s) => s.slug), ["sample-masters-uk"]);
});
test("search matches title/description case-insensitively", () => {
  assert.equal(applyFilters(sampleScholarships, { q: "PHD" }).total, 1);
});
test("field + status filters", () => {
  assert.equal(applyFilters(sampleScholarships, { field: "Engineering" }).total, 1);
  assert.equal(applyFilters(sampleScholarships, { status: "closed" }).total, 1);
});
test("pagination slices and reports total", () => {
  const p1 = applyFilters(sampleScholarships, { page: 1, pageSize: 2 });
  const p3 = applyFilters(sampleScholarships, { page: 3, pageSize: 2 });
  assert.equal(p1.data.length, 2); assert.equal(p1.total, 5); assert.equal(p3.data.length, 1);
});
test("deadline sort puts null deadlines last", () => {
  const { data } = applyFilters(sampleScholarships, {});
  assert.equal(data[data.length - 1].slug, "sample-exchange-japan");
});
test("sanitizeSearch strips PostgREST operators", () => {
  assert.equal(sanitizeSearch("a,b(c)%_"), "a b c");
});

test("search covers provider name, university name and fields of study", () => {
  assert.equal(applyFilters(sampleScholarships, { q: "global education trust" }).total, 5);
  assert.deepEqual(applyFilters(sampleScholarships, { q: "university of example" }).data.map((x) => x.slug), ["sample-masters-uk"]);
  assert.deepEqual(applyFilters(sampleScholarships, { q: "computer science" }).data.map((x) => x.slug), ["sample-masters-uk"]);
});
test("expired stored-open record never appears in Open results", () => {
  const now = new Date("2026-12-09T00:00:00Z");
  const rows = sampleScholarships.map((x) => x.slug === "sample-masters-uk"
    ? { ...x, application_deadline: "2026-12-08" } : x); // stored status stays "open"
  const open = applyFilters(rows, { status: "open" }, now);
  assert.ok(!open.data.some((x) => x.slug === "sample-masters-uk"));
  const closed = applyFilters(rows, { status: "closed" }, now);
  assert.ok(closed.data.some((x) => x.slug === "sample-masters-uk"));
});
test("deadline-day record is closing_soon, not closed", () => {
  const now = new Date("2027-03-15T18:00:00Z");
  const rows = sampleScholarships.filter((x) => x.slug === "sample-masters-uk");
  assert.equal(applyFilters(rows, { status: "closing_soon" }, now).total, 1);
  assert.equal(applyFilters(rows, { status: "closed" }, now).total, 0);
});
test("suspended and awaiting-confirmation filter by effective status", () => {
  const rows = sampleScholarships.slice(0, 2).map((x, i) => ({
    ...x, status: (i === 0 ? "suspended" : "awaiting_confirmation") as typeof x.status,
  }));
  assert.equal(applyFilters(rows, { status: "suspended" }).total, 1);
  assert.equal(applyFilters(rows, { status: "awaiting_confirmation" }).total, 1);
  assert.equal(applyFilters(rows, { status: "open" }).total, 0);
});

const NOW2 = new Date("2026-12-09T00:00:00Z");
const mkRow = (patch: Record<string, unknown>) => ({
  ...sampleScholarships[0], ...patch,
}) as typeof sampleScholarships[0];

test("effective deadline sorting mixes deadline fields: 2 days before 40 days", () => {
  const rows = [
    mkRow({ id: "a", slug: "forty-days-date", title: "Forty", application_deadline: "2027-01-18", application_deadline_at: null }),
    mkRow({ id: "b", slug: "two-days-exact", title: "Two", application_deadline: null, application_deadline_at: "2026-12-11T12:00:00Z" }),
    mkRow({ id: "c", slug: "no-deadline", title: "None", application_deadline: null, application_deadline_at: null, status: "rolling", deadline_type: "rolling" }),
  ];
  assert.deepEqual(applyFilters(rows, { sort: "deadline" }, NOW2).data.map((x) => x.slug),
    ["two-days-exact", "forty-days-date", "no-deadline"]);
  // descending: latest first, missing still last (never imminent)
  assert.deepEqual(applyFilters(rows, { sort: "deadline_desc" }, NOW2).data.map((x) => x.slug),
    ["forty-days-date", "two-days-exact", "no-deadline"]);
});
test("exact cutoff on the deadline date sorts before end-of-date records", () => {
  const rows = [
    mkRow({ id: "a", slug: "date-only", title: "A", application_deadline: "2026-12-20", application_deadline_at: null }),
    mkRow({ id: "b", slug: "exact-morning", title: "B", application_deadline: "2026-12-20", application_deadline_at: "2026-12-20T09:00:00Z" }),
    mkRow({ id: "c", slug: "invalid", title: "C", application_deadline: "bogus", application_deadline_at: "also-bogus" }),
  ];
  assert.deepEqual(applyFilters(rows, { sort: "deadline" }, NOW2).data.map((x) => x.slug),
    ["exact-morning", "date-only", "invalid"]);
});
test("pagination: first/middle/last/beyond/zero pages keep true totals", () => {
  const rows = Array.from({ length: 25 }, (_, i) => mkRow({
    id: `id-${String(i).padStart(2, "0")}`, slug: `row-${i}`, title: `Row ${String(i).padStart(2, "0")}`,
    application_deadline: null, application_deadline_at: null, status: "rolling", deadline_type: "rolling",
  }));
  const p1 = applyFilters(rows, { page: 1, pageSize: 10 }, NOW2);
  const p2 = applyFilters(rows, { page: 2, pageSize: 10 }, NOW2);
  const p3 = applyFilters(rows, { page: 3, pageSize: 10 }, NOW2);
  const beyond = applyFilters(rows, { page: 9, pageSize: 10 }, NOW2);
  assert.equal(p1.data.length, 10); assert.equal(p2.data.length, 10); assert.equal(p3.data.length, 5);
  assert.equal(beyond.data.length, 0);
  for (const p of [p1, p2, p3, beyond]) assert.equal(p.total, 25);
  const seen = [...p1.data, ...p2.data, ...p3.data].map((x) => x.slug);
  assert.equal(new Set(seen).size, 25); // no duplicates or gaps between pages
  const zero = applyFilters(rows, { q: "no-such-thing", page: 3, pageSize: 10 }, NOW2);
  assert.deepEqual([zero.data.length, zero.total], [0, 0]);
});
test("combined filters with pagination report filtered total on every page", () => {
  const rows = sampleScholarships; // 5 published
  const all = applyFilters(rows, { funding: "fully_funded", page: 1, pageSize: 1 }, NOW2);
  const beyond = applyFilters(rows, { funding: "fully_funded", page: 99, pageSize: 1 }, NOW2);
  assert.equal(all.total, 2);
  assert.deepEqual([beyond.data.length, beyond.total], [0, 2]);
});
test("page size is clamped to a reasonable maximum", () => {
  const rows = Array.from({ length: 60 }, (_, i) => mkRow({ id: `x${i}`, slug: `x-${i}`, title: `X${i}` }));
  assert.equal(applyFilters(rows, { page: 1, pageSize: 10000 }, NOW2).data.length, 48);
  assert.equal(applyFilters(rows, { page: 0, pageSize: 10 }, NOW2).data.length, 10);
});

test("status filter follows exact-cutoff priority when deadline fields conflict", () => {
  const rows = [
    mkRow({ id: "far", slug: "exact-far-date-near", title: "Exact Far",
      application_deadline: "2026-12-20", application_deadline_at: "2027-02-15T12:00:00Z", status: "open" }),
    mkRow({ id: "near", slug: "exact-near-date-far", title: "Exact Near",
      application_deadline: "2027-03-01", application_deadline_at: "2026-12-20T12:00:00Z", status: "open" }),
  ];
  assert.deepEqual(applyFilters(rows, { status: "open" }, NOW2).data.map((x) => x.slug), ["exact-far-date-near"]);
  assert.deepEqual(applyFilters(rows, { status: "closing_soon" }, NOW2).data.map((x) => x.slug), ["exact-near-date-far"]);
  // sorting also follows the exact cutoff: near-exact record closes first
  assert.deepEqual(applyFilters(rows, { sort: "deadline" }, NOW2).data.map((x) => x.slug),
    ["exact-near-date-far", "exact-far-date-near"]);
});
