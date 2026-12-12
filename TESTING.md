# Testing Report — GLOBAL SCHOLARSHIPS

## Latest results — Phase 1.4.2 final audit corrections (v5.3.4), 12 Dec 2026
Documentation/release-hygiene-only release; application code unchanged
from v5.3.2 (comment-only header change in `types/database.ts` and
`scripts/verify-live-supabase.mjs`). Local checks rerun 12 Dec 2026:
unit 58/58, lint, typecheck, build, local DB 37/37 — all PASS. Live
checks below were NOT rerun in v5.3.4 (no live changes authorized).

## Phase 1.4.2 (v5.3.3), 11 Dec 2026
Documentation-only release; application code unchanged from v5.3.2.
Results are separated by environment — local results are never presented
as live verification.

| Environment | Check | Result |
|---|---|---|
| Local | `npm test` | PASS — **58/58** (rerun 11 Dec 2026) |
| Local | `npm run lint` | PASS — clean (rerun) |
| Local | `npm run typecheck` | PASS (rerun) |
| Local | `npm run build` | PASS (rerun) |
| Local DB | `supabase/tests/db-checks.mjs`, embedded PostgreSQL, migrations 001–008, Supabase roles stubbed | PASS — **37/37** (rerun 11 Dec 2026) |
| Live Supabase | `npm run verify:live` (anon key) | PASS 5/5 (last run by operator; total=10 at that run, 12 published since 10 Dec 2026). Not rerun in Phase 1.4.2 — this phase made no live changes. |
| Deployed site | Homepage, listing, detail, `/api/health`, contact form test submission | PASS — verified live 10–11 Dec 2026 by operator (health ok/reachable; contact submission stored). Not rerun in Phase 1.4.2. |

## Historical — Phase 1.3 (v5.3.0), 9 Dec 2026 — PREPARED, NOT LIVE VERIFIED (at that time)
Live Supabase migration/RLS/auth tests: **NOT RUN** (no credentials).
`npm run verify:live` executed offline only: no-config → exit 2;
bogus URL → FAIL/exit 1 (honest failure reporting). Local results below
(Phase 1.2) remain the latest executed suite; re-run in this pass and
recorded at the end of this file.

## Phase 1.2 results (v5.2.0), 9 Dec 2026
| Check | Result |
|---|---|
| npm ci | PASS — executed, 371 packages |
| npm test | PASS — executed, **51/51** unit tests |
| npm run lint | PASS — executed, clean |
| npm run typecheck | PASS — executed |
| npm run build | PASS — executed |
| Local PostgreSQL DB/RLS checks | PASS — executed, **30/30**, all five migrations 001–005 applied in order (Supabase roles stubbed) |
| Live Supabase | **NOT RUN** — no project connected |
| GitHub push | **NOT RUN** — not authorized yet |
| Vercel deployment | **NOT RUN** — not authorized yet |

Everything below is the historical record, labelled by pass/version.
Historical counts (36/39/46/48 tests, 22/26 DB checks, 4 migrations)
describe those earlier versions only — not the current code.

---

## Historical: final correction pass (v3/v4 era), 9 Dec 2026

### Mandatory test report (historical)

| Check | Result |
|---|---|
| npm ci | PASS — executed, 371 packages installed from lockfile |
| npm test | PASS — executed, 39/39 unit tests |
| npm run lint | PASS — executed, ESLint clean (0 errors, 0 warnings) |
| npm run typecheck | PASS — executed, `tsc --noEmit` clean |
| npm run build | PASS — executed, production build succeeds (all routes) |
| Supabase migration test | PASS (local PostgreSQL) — all 4 migrations applied in order to a throwaway embedded Postgres with Supabase roles/`auth.jwt()` stubbed; **live Supabase NOT RUN** (no credentials exist yet) |
| RLS authorization test | PASS (local PostgreSQL) — anon / authenticated non-admin / admin verified, incl. verification queue and reference-table visibility; **live Supabase NOT RUN** |
| Browser responsive test | PASS — executed in headless Chromium: desktop 1440, tablet 768, mobile 390 (home, listing, detail, terms), all 200, 0px horizontal overflow, 0 JS errors; screenshots in `docs/screenshots/` |

## Unit tests (`npm test`, 36)
Status/deadline (20): deadline today/yesterday/tomorrow/30-day boundary,
future opening, rolling, unknown, closed, suspended, awaiting confirmation,
exact cutoff instant, verification staleness, **closing_soon without
deadline → awaiting_confirmation**, open without deadline (fixed vs
varies/annual), invalid deadline values treated as missing, inconsistent
stored statuses.
Filter/search/pagination (16): unpublished hidden, combined filters,
provider/university/field search, expired excluded from Open,
**effective-deadline sorting across mixed fields (2 days via exact instant
before 40 days via date; descending with missing last)**, invalid deadlines
sort last, **pagination first/middle/last/beyond/zero with true totals and
no duplicates/gaps**, combined filters + pagination, page-size clamping.

## Database tests (`supabase/tests/db-checks.mjs`, 22 checks, local PG)
Migrations apply in order; SQL effective status (closing_soon/open without
deadline, varies, rolling); deadline sorting asc/desc across mixed fields
with missing last; pagination totals incl. beyond-last page (empty data,
true total) and zero matches; combined filters + pagination;
closing-no-deadline in awaiting filter, not open; anon sees only
providers/universities/countries attached to published scholarships;
anon denied verification queue and inserts; authenticated non-admin
(incl. `user_metadata` admin attempt) gets zero queue rows, cannot see
draft-only provider or update; `app_metadata` admin accesses queue and
all reference rows.

## Runtime checks executed
- Sample-data dev server: `sort=deadline_desc` order verified in page
  (latest → earliest, rolling/missing last); `page=99` shows "beyond the
  last result" with the true total (5), not an empty-filter message.
- Production server, no DB: `/`, `/scholarships`, `/privacy`, `/terms`,
  `/disclaimer`, `/sitemap.xml` → 200; invalid slug → 404; sitemap has
  9 static URLs and no invented scholarship URLs.

## Not run / remaining
- Live Supabase: apply all 3 migrations, set env vars, re-run
  `supabase/tests/db-checks.mjs` equivalents + anon-key checks against the
  real project, enter verified data.
- GitHub push, Vercel deployment, production domain/contact email.

## Deadline-priority fix (migration 004)
`effective_status()` closing-soon window corrected to
`coalesce((p_deadline_at at time zone 'utc')::date, p_deadline)` so the
exact cutoff always wins over the date-only field, matching TypeScript.
Regression-tested in unit tests (far-exact/near-date → open;
near-exact/far-date → closing_soon; status filter + sorting) and DB checks
(SQL function, status filter, sorting, homepage stats on conflicting
records). Applied migrations 001–003 were not modified.

## Environment & deployment preparation pass (9 Dec 2026)
npm ci PASS (371 packages), npm test PASS 39/39, lint PASS, typecheck PASS,
build PASS, DB checks PASS 26/26 on local PostgreSQL (4 migrations),
secret scan PASS (no JWT-like keys in git history; only .env.example
tracked), production smoke PASS (200 + security headers, sitemap, robots).
Live Supabase: NOT RUN. Vercel deployment: NOT RUN. GitHub push: NOT RUN.

## Phase 1.1 (v5.1) pass (9 Dec 2026)
npm ci PASS (371), npm test PASS 46/46, lint PASS, typecheck PASS,
build PASS, DB checks PASS 30/30 on local PostgreSQL (5 migrations).
Live Supabase / Vercel / GitHub: NOT RUN (no credentials/authorization).

## v5.1.1 defect correction (9 Dec 2026)
npm ci PASS (371, lockfile 5.1.1), npm test PASS 48/48, lint PASS,
typecheck PASS, build PASS. DB checks not re-run (no SQL changed).
Live Supabase / deployment: NOT RUN.

## Phase 1.2 (v5.2.0) pass (9 Dec 2026)
npm ci PASS (371), npm test PASS 51/51, lint PASS, typecheck PASS,
build PASS (middleware + /api/health + /auth routes), DB checks PASS
30/30 on local PostgreSQL, runtime smoke PASS (health not_configured,
callback error redirect, open-redirect blocked, signout 303).
Live Supabase / GitHub push / Vercel: NOT RUN (no credentials/authorization).

## Phase 1.3 executed results (9 Dec 2026)
npm ci PASS (371), npm test PASS 51/51, lint PASS (clean), typecheck PASS,
build PASS, local PostgreSQL DB/RLS checks PASS 30/30.
verify:live offline: no-config exit 2, bogus URL FAIL exit 1.
Live Supabase migration/RLS/auth, GitHub push, Vercel: NOT RUN.
