import { test } from "node:test";
import assert from "node:assert/strict";
import {
  validateContactInput, isHoneypotFilled, isTooFast, CONTACT_MIN_FILL_MS,
} from "../lib/contact-validation.ts";

const valid = {
  name: "Ayesha Khan", email: "ayesha@example.com",
  subject: "Correction to a listing",
  message: "The deadline on the official page differs from the listing.",
};

test("valid input passes and is trimmed", () => {
  const r = validateContactInput({ ...valid, name: "  Ayesha Khan  " });
  assert.equal(r.ok, true);
  if (r.ok) assert.equal(r.value.name, "Ayesha Khan");
});
test("missing fields are rejected with per-field errors", () => {
  const r = validateContactInput({});
  assert.equal(r.ok, false);
  if (!r.ok) assert.deepEqual(Object.keys(r.errors).sort(),
    ["email", "message", "name", "subject"]);
});
test("non-string and null bodies are rejected, not crashed on", () => {
  assert.equal(validateContactInput(null).ok, false);
  assert.equal(validateContactInput({ name: 42, email: [], subject: {}, message: true }).ok, false);
});
test("invalid email formats are rejected", () => {
  for (const email of ["plain", "a@b", "a b@c.com", "@c.com", "a@.com", "a@c."])
    assert.equal(validateContactInput({ ...valid, email }).ok, false, email);
});
test("length limits mirror migration 008 checks", () => {
  assert.equal(validateContactInput({ ...valid, name: "A" }).ok, false);
  assert.equal(validateContactInput({ ...valid, name: "x".repeat(101) }).ok, false);
  assert.equal(validateContactInput({ ...valid, subject: "ab" }).ok, false);
  assert.equal(validateContactInput({ ...valid, subject: "x".repeat(151) }).ok, false);
  assert.equal(validateContactInput({ ...valid, message: "too short" }).ok, false);
  assert.equal(validateContactInput({ ...valid, message: "x".repeat(5001) }).ok, false);
  assert.equal(validateContactInput({ ...valid, message: "x".repeat(5000) }).ok, true);
});
test("honeypot detects filled hidden field only", () => {
  assert.equal(isHoneypotFilled({ website: "http://spam.example" }), true);
  assert.equal(isHoneypotFilled({ website: "" }), false);
  assert.equal(isHoneypotFilled({}), false);
});
test("minimum fill time rejects instant and forged submissions", () => {
  const now = 1_800_000_000_000;
  assert.equal(isTooFast({ startedAt: now - 100 }, now), true);
  assert.equal(isTooFast({ startedAt: now - CONTACT_MIN_FILL_MS }, now), false);
  assert.equal(isTooFast({ startedAt: now - 60_000 }, now), false);
  assert.equal(isTooFast({ startedAt: now + 60_000 }, now), true);
  assert.equal(isTooFast({}, now), true);
  assert.equal(isTooFast({ startedAt: "yesterday" }, now), true);
});
