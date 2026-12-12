# Database Migrations — GLOBAL SCHOLARSHIPS

Apply in filename order. Never edit an applied migration; add a new one.

| # | File | Contents | Depends on |
|---|---|---|---|
| 001 | `202612090001_initial_schema.sql` | countries, providers, universities, scholarships, sources, eligibility; constraints, indexes, RLS, admin policies | — |
| 002 | `202612090002_corrections.sql` | exact-deadline fields, awaiting/suspended statuses, publication guards (provider + official source), search/stats RPCs, verification queue, explicit grants | 001 |
| 003 | `202612090003_final_corrections.sql` | effective-deadline sorting, page-independent pagination totals, conservative missing-deadline status, admin-only verification queue, reference-table visibility | 002 |
| 004 | `202612090004_deadline_priority_fix.sql` | exact cutoff wins over date-only field in `effective_status()` | 003 |
| 005 | `202612090005_validation_hardening.sql` | write-time validation: IANA timezone, non-future `last_verified_at`, https official URL when published (reversible trigger) | 004 |
| 006 | `202612090006_api_grants.sql` | explicit Data API grants (anon read, authenticated RLS-gated, service_role full) — newer Supabase projects do not auto-grant SQL-Editor tables | 005 |
| 007 | `202612100007_status_varies_by_program.sql` | Erasmus Mundus status correction: `varies_by_program`/`annual` without a concrete deadline resolves to `awaiting_confirmation`, never `open` (mirrors `lib/status.ts`) | 006 |
| 008 | `202612100008_contact_messages.sql` | `contact_messages` table for the contact form; RLS: anon INSERT only (length/format checks), authenticated non-admin no access, admin full access, service_role full | 007 |

## Applying
- **SQL Editor:** paste each file in order, run, confirm success before the next.
- **Supabase CLI:** `supabase link --project-ref <ref>` then `supabase db push`
  (applies pending files in order; requires the owner's Supabase login).

## Verification
- Local (no Supabase needed): `supabase/tests/db-checks.mjs` — applies all
  migrations to a throwaway PostgreSQL with Supabase roles stubbed and runs
  RLS/RPC/security checks. See the header of that file for run instructions.
  Last executed 11 Dec 2026: all 8 migrations applied, **37/37 checks
  passed** (local embedded PostgreSQL — not live Supabase).
- Live: migrations 001–008 are applied to the live project
  `global-scholarships-dev` (001–006 on 9 Dec 2026, 007–008 on
  10 Dec 2026, verified by the owner-authorized operator). Verify a live
  project with `npm run verify:live` (anon key only) and the queries in
  SUPABASE_SETUP.md §3. `verify:live` last passed 5/5 against the live
  project (10 published records at that run; 12 published as of
  10 Dec 2026).

## If a migration fails
- Stop. Do not run later migrations on top of a failed one.
- Read the exact error; check whether earlier statements in the same file
  partially applied (the SQL Editor does not wrap a pasted file in a
  transaction unless the file itself uses `begin;`/`commit;`).
- Never edit an applied migration to fix it — add a new corrective
  migration. Never drop/reset a database containing real data without a
  backup and explicit owner approval.
- Re-test the corrective migration locally (`db-checks.mjs`) before
  applying it live, then re-run `npm run verify:live`.

## Rules
- Back up / enable Point-in-Time Recovery (paid plans) before production
  data entry; test new migrations locally first.
- Publication workflow is DB-enforced: insert unpublished → provider set →
  official source record → `last_verified_at` → `published = true`.
- Recheck published records at least every 90 days
  (`scholarship_verification_queue`, admin-only).

## Backup & rollback
- Before applying a migration to a hosted project: take a backup
  (Supabase Dashboard → Database → Backups; PITR on paid plans) and test
  the migration locally with `supabase/tests/db-checks.mjs` first.
- Rollback: migrations 004/005 include reversal notes in their headers
  (004: restore the previous function body; 005: drop trigger + function).
  Schema migrations 001–003 are additive; rolling them back means dropping
  objects and is only safe before real data entry — prefer a new corrective
  migration over destructive rollback once data exists.
- Application rollback is separate: redeploy the previous Vercel deployment.
