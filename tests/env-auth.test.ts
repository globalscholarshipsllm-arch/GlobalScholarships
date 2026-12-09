import { test } from "node:test";
import assert from "node:assert/strict";
import { validateSupabaseEnv } from "../lib/env.ts";
import { isAdminUser } from "../lib/auth-claims.ts";

test("env validation accepts a proper Supabase config", () => {
  const r = validateSupabaseEnv("https://abcdefgh.supabase.co/", "a".repeat(40));
  assert.equal(r.ok, true);
  if (r.ok) assert.equal(r.env.url, "https://abcdefgh.supabase.co");
});
test("env validation rejects missing/invalid config without throwing", () => {
  assert.equal(validateSupabaseEnv(undefined, undefined).ok, false);
  assert.equal(validateSupabaseEnv("not-a-url", "a".repeat(40)).ok, false);
  assert.equal(validateSupabaseEnv("http://abcdefgh.supabase.co", "a".repeat(40)).ok, false);
  assert.equal(validateSupabaseEnv("https://abcdefgh.supabase.co", "short").ok, false);
  assert.equal(validateSupabaseEnv("http://localhost:54321", "a".repeat(40)).ok, true); // local stack
});
test("admin claim: app_metadata only, user_metadata never grants", () => {
  assert.equal(isAdminUser({ app_metadata: { role: "admin" } }), true);
  assert.equal(isAdminUser({ user_metadata: { role: "admin" } }), false);
  assert.equal(isAdminUser({ app_metadata: {}, user_metadata: { role: "admin" } }), false);
  assert.equal(isAdminUser({ app_metadata: { role: "student" } }), false);
  assert.equal(isAdminUser(null), false);
  assert.equal(isAdminUser(undefined), false);
});
