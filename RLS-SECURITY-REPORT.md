# RLS Security Report — GLOBAL SCHOLARSHIPS (updated Phase 1.4.2)
Verified locally against embedded PostgreSQL with Supabase roles stubbed
(`supabase/tests/db-checks.mjs`, **37/37 checks**, migrations 001–008,
rerun 11 Dec 2026). Live Supabase additionally verified with
`npm run verify:live` (anon key): PASS 5/5 — published-only reads, anon
insert into scholarships denied, verification queue denied to anon.
Migrations 001–008 are applied to the live project (007–008 on
10 Dec 2026). Local DB results are not a substitute for live checks;
both are reported separately.

## Policy summary (migrations 001–008)
| Table | Anon | Authenticated (non-admin) | Admin (`app_metadata.role='admin'`) |
|---|---|---|---|
| scholarships | SELECT published only | SELECT published only; writes affect 0 rows | Full CRUD (publication guards still apply) |
| countries/providers/universities | SELECT only rows attached to a published scholarship | Same as anon | All rows + writes |
| scholarship_sources / eligibility | SELECT only for published scholarships | Same as anon | Full CRUD |
| scholarship_verification_queue (view) | Denied | 0 rows | All rows |
| contact_messages (008) | INSERT only, no read | No access | Full CRUD (review/delete) |

## Key properties (all DB-tested locally)
- RLS enabled on every table; explicit grants (no reliance on defaults).
- `is_admin()` reads `auth.jwt()->'app_metadata'` only; a user setting
  `user_metadata.role='admin'` gains nothing. Users cannot modify their
  own `app_metadata` via ordinary client requests.
- Publication guards: provider + official source + verification date
  required; last official source cannot be deleted from a published row;
  migration 005 adds IANA-timezone, non-future verification, https rules.
- No service-role key exists in the app, env templates, or git history.
  The browser/server clients use the anon key; RLS is the enforcement.
- No student-private tables exist yet; when added (Phase 2), each must
  have owner-scoped policies (`auth.uid() = user_id`) before any UI ships.

## Residual risks
- Live-project settings (sign-ups, redirect allow-list, backups) should
  be re-checked per SUPABASE-SETUP.md; public sign-ups should stay
  disabled until an auth phase ships.
- Homepage ISR cache 15 minutes: unpublishing can remain visible in cached
  homepage HTML for up to 15 minutes (detail/listing queries are live).
