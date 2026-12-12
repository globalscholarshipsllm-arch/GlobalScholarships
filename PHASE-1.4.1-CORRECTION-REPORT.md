# GLOBAL SCHOLARSHIPS — Phase 1.4.1 Correction Report

Date: 10 December 2026 · Version: 5.3.1 · Live site: https://global-scholarships-globalscholarshipsllm-7560.vercel.app
Status: **source corrected locally — NOT pushed, NOT deployed.** Deployment awaits owner authorization.
Live SQL was **not** run in this pass; migration 007 must be applied to Supabase when deployment is authorized.

## Defects corrected (source)

1. **Erasmus Mundus "Open" with unconfirmed deadline (high priority).**
   Root cause: `lib/status.ts` and SQL `effective_status()` treated a missing
   deadline with `deadline_type` `varies_by_program`/`annual` as proof of an
   active window. Fixed in both: only genuinely `rolling` admissions stay open
   without a concrete deadline; `varies_by_program`/`annual` without a deadline
   now resolve to `awaiting_confirmation` ("Awaiting confirmation").
   SQL mirror is new migration `202612100007_status_varies_by_program.sql`
   (applied migrations 001–006 untouched). Deadline label now reads
   "Deadline varies by programme — check the individual programme deadline on
   the official source" (annual likewise). Unit + DB checks updated.
   Official check 2026-12-10: Erasmus+ page says apply Oct–Jan in most cases,
   each master's has its own details/deadline — no programme-wide deadline,
   so a neutral status is correct; no deadline invented.
2. **Contact page exposed developer text.** Removed the
   `NEXT_PUBLIC_CONTACT_EMAIL` env-var instruction shown to visitors. Page now
   states plainly that no public contact email is available yet (no invented
   address, env var not set — owner decision pending) and adds useful guidance:
   applications/eligibility go via official provider links, how to report a
   correction (with official source), how to suggest a scholarship.
3. **Privacy policy inconsistency.** No longer implies a working contact
   route: states there is no submitting/storing contact form, email only if an
   address is published on /contact, retention limited to purpose, and the
   data-access/deletion route is unavailable until a contact email exists.
   Date updated to 10 December 2026. No new compliance claims.
4. **Docs/version:** version 5.3.1; migration instructions now 001–007.

## Homepage statistics consistency (verified)

Live RPC `scholarship_stats`: total 10, fully_funded 8, open_count 4,
country_count 8. `open_count` counts effective `open + closing_soon + rolling`
in both SQL RPC and the TS fallback, matching the "Currently open" label.
The 4 = Commonwealth (closing_soon), Chinese HEC (closing_soon — 2027-01-05
is within 30 days), Eiffel (closing_soon), Erasmus (open, the defect).
After migration 007 + deploy, Erasmus becomes awaiting_confirmation and
open_count becomes 3; homepage, listing and detail will agree.

## Published-record audit (live DB read 2026-12-10; sources verified 2026-12-09)

All 10 records: official https URL present, `last_verified_at`
2026-12-09T08:40Z, Pakistani eligibility verified at entry.
- Commonwealth Shared: closing_soon, exact cutoff 2026-12-10T16:00Z
  (Europe/London) — correct today; auto-closes after the instant.
- Chinese Government (HEC): open stored, deadline 2027-01-05T16:00+05:00
  Asia/Karachi — effective closing_soon (within 30 days), correct.
- France Eiffel: closing_soon, date-only 2027-01-06 — correct; exact cutoff
  not published, labelled deadline date.
- Erasmus Mundus: stored open/varies_by_program, no deadline — defect above.
  Recommended live correction when authorized (after migration 007 the
  effective status is already correct; this aligns the stored value):
  `update public.scholarships set status='awaiting_confirmation' where slug='erasmus-mundus-joint-masters';`
- Stipendium Hungaricum, Türkiye Burslari, Australia Awards: upcoming, no
  invented deadlines — correct. Fulbright, Chevening, MEXT: closed — correct.
- Gates Cambridge and MBZUAI: prepared previously, **not inserted** (not in
  scope of this pass).

## Search / filters / pagination (live site, 2026-12-10)

PASS: keyword search (Commonwealth → 1), country (UK → 2), degree (PhD → 6),
funding (partially_funded → 2), status closed → 3, status open → 1 (Erasmus
only; Chinese is effectively closing_soon), field (Engineering Sciences → 1),
combined masters+fully_funded+closing_soon → 2, sort deadline_desc → 10,
empty search → honest "No scholarships match your filters", page=2 → 200
with no cards (10 records fit page 1). No defects confirmed; no changes made.
Local build: status=awaiting_confirmation now returns Erasmus; status=open
no longer includes it.

## Responsive (local build screenshots)

`docs/screenshots/phase-1.4.1/`: home at 360/390/768/1440, contact 390,
Erasmus detail 390. Inspected 360 home + 390 contact: no overflow, nav/search/
cards/footer intact. No visual defects confirmed.

## Test results (actually executed)

- `npm test`: **PASS 51/51**
- `npm run lint`: **PASS** · `npm run typecheck`: **PASS**
- `npm run build` (live public env): **PASS**
- Local DB checks (embedded PostgreSQL, migrations 001–007): **PASS 32/32**
  (not live Supabase)
- Live reads (anon REST + stats RPC + page fetches): **PASS** as above
- Live deployment of these fixes: **NOT RUN** (awaiting authorization)
- Migration 007 on live Supabase: **NOT RUN** (awaiting authorization)

## Remaining issues / next steps

1. Owner: choose public contact email, then set `NEXT_PUBLIC_CONTACT_EMAIL`
   in Vercel (all targets) — page + privacy already handle both states.
2. On deployment authorization: apply migration 007 in Supabase SQL Editor,
   run the Erasmus stored-status update above, push, deploy, re-verify
   Erasmus detail + homepage open_count = 3.
3. Commonwealth record auto-closes 2026-12-10 16:00 GMT; no action needed.
4. Gates Cambridge + MBZUAI entry still pending a signed-in Supabase session.

---

## Addendum — Contact form (v5.3.2, 10 December 2026)

The owner chose a contact form instead of publishing a public email address.

**Implemented**
- Migration `202612100008_contact_messages.sql` (001–007 untouched):
  `public.contact_messages` (name/email/subject/message with length and
  email-format checks, `created_at`). RLS: anon INSERT only (no select/
  update/delete — submitters cannot read any messages), authenticated
  non-admin no access, admin (`app_metadata.role='admin'` via `is_admin()`)
  full access for review/deletion, service_role all. Grants: anon insert
  only.
- `POST /api/contact`: server-side validation (`lib/contact-validation.ts`,
  limits mirror migration 008), honeypot field + minimum fill time (3s)
  answered with silent fake success, per-IP rate limit (3/hour; in-memory,
  therefore **best-effort on serverless** — each instance counts separately;
  DB checks/RLS are the hard guarantees). Inserts via the anon Supabase
  client; success returned **only** if the insert succeeds; honest 400/429/
  502/503 errors otherwise (503 when Supabase is not configured). Message
  contents are never logged.
- `/contact`: accessible form (labels, per-field errors, submitting/
  success/error states, no fake success) in the existing design; guidance
  text retained. No public email address published.
- `/privacy`: now states form data (name/email/subject/message) is stored
  in Supabase for the owner to read/respond, kept until reviewed and
  deleted by the owner (no invented retention period), deletion requests
  via the form from the original email address.
- Docs now require migrations 001–008; version 5.3.2.

**Tests actually executed (v5.3.2)**
- `npm test`: **PASS 58/58** (7 new contact-validation tests).
- `npm run lint`: PASS. `npm run typecheck`: PASS. `npm run build`: PASS
  (`/api/contact` route present).
- Local DB checks (embedded PostgreSQL, migrations 001–008): **PASS 37/37**,
  including anon insert allowed, anon select denied, invalid-email insert
  rejected, non-admin cannot read, admin can read.
- Local runtime smoke (no Supabase configured): valid submission → honest
  503; invalid input → 400 with per-field errors; honeypot → silent 200,
  nothing stored; /contact renders the form (200).
- Live migration 008, push and deployment: **NOT RUN** — awaiting owner
  authorization. The form will only store messages once migration 008 is
  applied to the live Supabase project and this version is deployed; until
  then the live site still shows the v5.3.1 contact page.

## Postscript (11 Dec 2026)
Migration 007, migration 008 and the Erasmus status update were applied
live on 10 Dec 2026 with owner authorization; v5.3.2 was deployed and
the contact form live-verified with a test submission on 11 Dec 2026.
Statements above about "not pushed / not deployed" describe the state at
the time of writing only.
