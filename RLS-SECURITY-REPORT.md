# RLS Security Report — GLOBAL SCHOLARSHIPS (Phase 1.2)
Verified locally against PostgreSQL with Supabase roles stubbed
(`supabase/tests/db-checks.mjs`, 30 checks). **Live Supabase: NOT VERIFIED** (Phase 1.3: run `npm run verify:live` against the real project)
(no project connected yet) — re-run equivalents with the real anon key.

## Policy summary (migrations 001–005)
| Table | Anon | Authenticated (non-admin) | Admin (`app_metadata.role='admin'`) |
|---|---|---|---|
| scholarships | SELECT published only | SELECT published only; writes affect 0 rows | Full CRUD (publication guards still apply) |
| countries/providers/universities | SELECT only rows attached to a published scholarship | Same as anon | All rows + writes |
| scholarship_sources / eligibility | SELECT only for published scholarships | Same as anon | Full CRUD |
| scholarship_verification_queue (view) | Denied | 0 rows | All rows |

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
- Live-project settings (sign-ups enabled, redirect allow-list, backups)
  must be configured per SUPABASE-SETUP.md when the project is created.
- Homepage ISR cache 15 minutes: unpublishing can remain visible in cached
  homepage HTML for up to 15 minutes (detail/listing queries are live).
