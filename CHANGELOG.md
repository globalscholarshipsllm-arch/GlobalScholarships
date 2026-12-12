# Changelog — GLOBAL SCHOLARSHIPS

## Phase 1.4.2 final audit corrections (v5.3.4) — 12 Dec 2026 — documentation/release hygiene only
- Setup instructions (SUPABASE-SETUP.md, docs/deployment/SUPABASE_SETUP.md,
  supabase/config.toml) now list all eight migrations (001–008) in
  filename order; environment docs corrected to the variables the code
  actually reads (legacy `NEXT_PUBLIC_CONTACT_EMAIL` not read; contact
  form is the contact mechanism).
- `types/database.ts` header now states it is an incomplete
  historical/manual snapshot (001–005 era, missing `contact_messages`)
  that must be regenerated from the authorized live schema before use.
  No table definitions invented.
- Generated `tsconfig.tsbuildinfo` removed from the release package
  (already covered by the `*.tsbuildinfo` .gitignore rule).
- No application, migration, RLS, auth or status-logic changes; no live
  Supabase, GitHub or Vercel changes.

## Phase 1.4.2 (v5.3.3) — 11 Dec 2026 — documentation correction only
- No application, migration, RLS or status-logic changes. Docs corrected
  to the verified live state: migrations 001–008 applied live (007–008 on
  10 Dec 2026), v5.3.2 deployed and contact form live-verified
  11 Dec 2026, 12 scholarships published, correct GitHub repository.
- Tests rerun: unit 58/58, lint, typecheck, build, local DB 37/37.

## Phase 1.4.1 (v5.3.2) — 10 Dec 2026 — contact form (deployed 10–11 Dec 2026)
- Owner chose a contact form over a public email address. Migration 008
  `contact_messages` (anon insert-only RLS, admin review), `POST /api/contact`
  with validation, honeypot, minimum fill time and best-effort per-IP rate
  limit; success only on actual insert. Privacy policy updated accordingly.
- Docs require migrations 001–008. Tests: unit 58/58, local DB 37/37.

## Phase 1.3 (v5.3.0) — 9 Dec 2026 — PREPARED, NOT LIVE VERIFIED
- `scripts/verify-live-supabase.mjs` (`npm run verify:live`) for live
  anon/authenticated RLS and RPC verification once a project exists.
- `/api/health` adds `configuration_error` (503) state.
- PHASE-1.3-IMPLEMENTATION-REPORT.md + AUTHENTICATION-REPORT.md added.
- No live connection/migration/push/deployment performed (no credentials).

## v5.2.1 — 9 Dec 2026
Documentation correction only (plus health-endpoint semantics).
- All migration instructions now explicitly require 001–005 in order.
- Added `supabase/config.toml` so CLI link/push instructions are executable.
- TESTING.md: latest Phase 1.2 results on top; historical records labelled.
- `/api/health`: configured-but-unreachable now returns 503 `unhealthy`
  (was unconditional 200 `ok`); not-configured returns 200 `not_configured`.

## Phase 1.2 (v5.2.0) — 9 Dec 2026
Supabase integration & deployment preparation. Code-complete, not deployed.
- Env validation (`lib/env.ts`); clients use validated configuration.
- Auth foundation: session middleware, `/auth/callback`, `/auth/signout`,
  server auth helpers (app_metadata admin only). No login UI yet.
- `types/database.ts` matching migrations 001–005; `/api/health` endpoint.
- ISR cache 1h → 15min. Root-level setup/security docs added.
- 51 unit tests. Migrations unchanged (001–005 baseline).

## v5.1.1 — 9 Dec 2026
Defect correction only; no redesign or architecture change.
- `validInstant()` now validates calendar date, time and UTC-offset
  components explicitly. Impossible timestamps (2027-02-30, 2027-04-31,
  non-leap Feb 29, hour 24, minute/second 60, offsets beyond ±14:00)
  return null instead of being silently normalized by `Date.parse()`.
- Regression tests added (48 unit tests total).
- `package.json` and `package-lock.json` versions synchronized to 5.1.1
  (lockfile root was still 0.1.0).

## Phase 1.1 (v5.1) — 9 Dec 2026
Incremental correction & quality pass. No redesign, no architecture change.
- **Deadline validation:** strict full-string `YYYY-MM-DD` (impossible dates
  like Feb 30 and trailing garbage rejected); strict ISO-8601 instants
  (explicit offset/Z required; loose strings rejected).
- **Timezone validation:** IANA identifiers validated in TypeScript
  (`isValidTimeZone`) and in the database (migration 005 trigger against
  `pg_timezone_names`). Invalid stored timezones are never displayed as
  authoritative; the label says the provider timezone is not confirmed.
- **Verification integrity:** malformed or future `last_verified_at` is
  treated as unverified/stale, never fresh (previously an invalid value
  produced NaN age and read as not-stale). DB rejects future timestamps.
- **Publication gate:** new `lib/validation.ts` re-checks every real DB
  record before public display (https official URL, provider identified,
  valid verification date, valid deadline/timezone, known funding type).
  Sample preview data is exempt by design (banner-labelled, dev only).
- **Migration 005** (`202612090005_validation_hardening.sql`, reversible):
  write-time trigger for timezone, verification-date and https rules.
- **Accessibility:** derived gold text shade darkened to #7C6535
  (4.98:1 on ivory, WCAG AA for small text); brand gold #C5A45D unchanged.
- **Tests:** 46 unit tests (new `tests/validation.test.ts`), 30 DB checks.
- Version bumped to 5.1.0.

## v5 — 9 Dec 2026
Environment/deployment preparation: env templates, deployment guides,
security headers, .gitignore hardening, .nvmrc.

## v4 — 9 Dec 2026
Migration 004: exact cutoff wins over date-only field in SQL status.

## v3 — 9 Dec 2026
Effective-deadline sorting, pagination totals, conservative status,
admin-only verification queue, reference-table visibility (migration 003).

## v2 — 9 Dec 2026
Deadline/status policy, search RPCs, publication guards, legal pages
(migration 002).

## v1 — 9 Dec 2026
Initial Phase 1 platform (migration 001).
