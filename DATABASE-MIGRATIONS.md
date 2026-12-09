# Database Migrations — GLOBAL SCHOLARSHIPS

Apply in filename order. Never edit an applied migration; add a new one.

| # | File | Contents | Depends on |
|---|---|---|---|
| 001 | `202612090001_initial_schema.sql` | countries, providers, universities, scholarships, sources, eligibility; constraints, indexes, RLS, admin policies | — |
| 002 | `202612090002_corrections.sql` | exact-deadline fields, awaiting/suspended statuses, publication guards (provider + official source), search/stats RPCs, verification queue, explicit grants | 001 |
| 003 | `202612090003_final_corrections.sql` | effective-deadline sorting, page-independent pagination totals, conservative missing-deadline status, admin-only verification queue, reference-table visibility | 002 |
| 004 | `202612090004_deadline_priority_fix.sql` | exact cutoff wins over date-only field in `effective_status()` | 003 |
| 005 | `202612090005_validation_hardening.sql` | write-time validation: IANA timezone, non-future `last_verified_at`, https official URL when published (reversible trigger) | 004 |

## Applying
- **SQL Editor:** paste each file in order, run, confirm success before the next.
- **Supabase CLI:** `supabase link --project-ref <ref>` then `supabase db push`
  (applies pending files in order; requires the owner's Supabase login).

## Verification
- Local (no Supabase needed): `supabase/tests/db-checks.mjs` — applies all
  migrations to a throwaway PostgreSQL with Supabase roles stubbed and runs
  RLS/RPC/security checks. See the header of that file for run instructions.
  Last executed: all 5 migrations applied, 30/30 checks passed (local PG).
- Live: run the verification queries in SUPABASE_SETUP.md §3 after applying.
  **Not yet done — no live project exists.**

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
