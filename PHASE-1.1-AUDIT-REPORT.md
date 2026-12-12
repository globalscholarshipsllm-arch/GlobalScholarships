# Phase 1.1 (v5.1) Audit Report — GLOBAL SCHOLARSHIPS

> Historical record of that phase. Statements about migrations,
> deployment and live status describe that time only and are superseded
> by README.md and PHASE-1.4.2-RELEASE-REPORT.md.
Date: 9 Dec 2026. Scope: full source, 4→5 migrations, status/deadline logic,
Supabase clients/queries, RLS/admin, search/filter/sort/pagination, types,
tests, env/docs. Live Supabase/Vercel do not exist yet and were NOT audited.

## Defects found in v5 and fixed in v5.1
1. **Invalid verification date read as fresh** — `verificationAgeDays`
   returned NaN for malformed input, so `isVerificationStale` was false.
   Fixed: malformed/future (>1 day) timestamps are unverified/stale.
2. **No timezone validation** — any string could be stored in
   `deadline_timezone` and was printed as authoritative (rendering fell
   back to UTC silently). Fixed in TS + DB trigger (migration 005);
   labels now state when the provider timezone is unconfirmed.
3. **Loose date parsing** — `validDateOnly` accepted trailing garbage
   (`2027-02-15xyz`, datetimes); instants accepted loose/offset-less
   strings. Both are now strict. (Feb 30 was already rejected.)
4. **No display-side publication re-check** — a malformed published row
   (http URL, missing provider, bad dates) would render. Added
   `lib/validation.ts` gate for real DB records; DB guards remain primary.
5. **Contrast** — gold-dark small text was 3.42:1 on ivory (below WCAG AA
   4.5:1). Darkened derived shade to #7C6535 (4.98:1); brand colours intact.

## Verified sound (no change needed)
- RLS: anon published-only reads, no anon writes, draft/reference hiding,
  admin via `app_metadata` only, verification queue admin-only (DB tests).
- Search across title/description/provider/university/fields; combined
  filters; effective-status filtering (closed never shown open); sorting
  fixed+rolling; pagination totals incl. out-of-range; stats from DB.
- Error contract: failures surfaced, never fake empty/zero; bounded fetch
  timeout; no credentials/SQL internals in user-facing messages.
- No service-role key anywhere; only `NEXT_PUBLIC_*` env vars.
- Labels on all form controls; focus rings; 44px touch targets; responsive.

## Known limitations
- Homepage/countries ISR cache up to 1 hour (error states/new listings).
- Display gate filters after RPC pagination: if invalid published rows
  existed (DB guards prevent this), a page could show fewer items than the
  total implies. Totals come from the database and stay truthful.
- ESLint 9 deprecated upstream; upgrade with next Next major.
- No auth/admin UI yet (Phase 2); disable public Supabase sign-ups meanwhile.
- Date-only deadlines use UTC purely as a neutral reference frame and are
  labelled as such; exact cutoffs need provider timezone data entry.

## Remaining deployment tasks (owner authorization required)
1. Create Supabase project; apply migrations 001–005 in order; create admin
   user; enter real verified data via the publication workflow.
2. Create GitHub repo; push; enable secret scanning/push protection.
3. Vercel preview deployment first (see VERCEL_DEPLOYMENT.md), verify,
   then production domain + `NEXT_PUBLIC_SITE_URL` + redeploy.
4. Re-run DB/RLS checks against live Supabase with the real anon key.

## v5.1.1 addendum (9 Dec 2026)
Independent audit found `validInstant()` still accepted impossible
calendar dates inside timestamps (Date.parse normalization). Fixed with
explicit component validation + regression tests; package versions
synchronized to 5.1.1. No other changes.
