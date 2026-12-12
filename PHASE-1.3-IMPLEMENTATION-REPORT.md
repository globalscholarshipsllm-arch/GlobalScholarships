# Phase 1.3 Implementation Report — GLOBAL SCHOLARSHIPS

> Historical record of that phase. Statements about migrations,
> deployment and live status describe that time only and are superseded
> by README.md and PHASE-1.4.2-RELEASE-REPORT.md.
Baseline v5.2.1 → v5.3.0. **Status: PREPARED — NOT LIVE VERIFIED.**
No Supabase credentials were available in this environment; no live
connection, migration execution, GitHub push, or deployment occurred.

## What was completed offline
- Source/migration/RLS/auth inspection: no integration gaps requiring
  schema change; migrations 001–005 remain the baseline, unmodified.
- **Live verification script** `scripts/verify-live-supabase.mjs`
  (`npm run verify:live`): anon-key checks for connectivity, stats/search
  RPCs, published-only reads, anon write denial, verification-queue
  privacy; optional non-admin login/queue/write/logout checks via
  `GS_TEST_EMAIL`/`GS_TEST_PASSWORD`. Exit 2 = not configured (nothing
  verified), 1 = check failed, 0 = all executed checks passed.
  Executed here: no-config run → exit 2 (correct); bogus-URL run → FAIL,
  exit 1 (correct failure reporting). Live run: NOT RUN.
- **Health endpoint** now distinguishes five states: `ok` (200),
  `not_configured` (200), `unhealthy` (503, configured but unreachable),
  `configuration_error` (503, env vars present but invalid). No secrets
  or internals exposed.
- Auth/admin process documented (AUTHENTICATION-REPORT.md); no admin
  created, no public admin registration, no hardcoded credentials.

## Account-owner actions required (exact)
1. Create a Supabase project (SUPABASE-SETUP.md §1); store the DB password
   in a password manager — never share it or the service-role key.
2. Apply migrations 001–005 in filename order (SQL Editor or CLI:
   `supabase link --project-ref <ref>` then `supabase db push`). If the
   project already has data, back up first; never reset without approval.
   Check prior application: `select * from supabase_migrations.schema_migrations;`
   (CLI-managed) or run the verification queries in SUPABASE-SETUP.md §3.
3. Copy Project URL + anon/publishable key into `.env.local` (and later
   Vercel). These two values are safe to configure; still do not commit them.
4. Run `npm run verify:live`; optionally create a non-admin test user and
   re-run with GS_TEST_EMAIL/GS_TEST_PASSWORD.
5. Create the first admin per SUPABASE-SETUP.md §5 (explicit authorization).
6. Enter real verified scholarship data via the publication workflow.

## Exact next step toward deployment
Owner creates the Supabase project and applies migrations 001–005, then
either runs `npm run verify:live` or provides the URL + anon key through
a secure channel for live verification. Only then: GitHub push (with
authorization) and Vercel preview deployment.
