# GLOBAL SCHOLARSHIPS (GS)

**Opportunities Without Borders.** A scholarship discovery platform helping
Pakistani students find authentic, verified international scholarships.

Phase 1: public website (home, listings with search/filters, detail pages,
browse by country/degree, about, contact) backed by Supabase PostgreSQL with
Row Level Security. Auth, student/admin dashboards, eligibility checker and
application tracker are architected for (SSR Supabase client, admin RLS role)
but intentionally **not** built yet — there are no placeholder features.

## Prerequisites
Node.js **>= 22.6** (22 LTS or 24 recommended — the test script uses
`--experimental-strip-types`), npm, and a Supabase project for real data.

## Tech stack
Next.js 15 (App Router) · TypeScript · Tailwind CSS 3 · Supabase
(PostgreSQL + `@supabase/supabase-js` + `@supabase/ssr`) · Lucide icons ·
Vercel-compatible.

## Quick start (UI preview, no database)
```bash
npm install
cp .env.example .env.local
# in .env.local set: NEXT_PUBLIC_USE_SAMPLE_DATA=true
npm run dev        # http://localhost:3000
```
Sample mode shows clearly-labelled fictional records under a banner, in
development only. It is ignored in production builds.

## Connect Supabase (required for real data)
1. Create a project at https://supabase.com.
2. In the SQL Editor, run ALL EIGHT migrations (001–008) in `supabase/migrations/` in
   filename order (`202612090001` … `202612100008`)
   (or `supabase link` + `supabase db push` with the Supabase CLI).
   Later migrations add exact-deadline fields, the
   awaiting-confirmation/suspended statuses, publication guards, and the
   search/statistics RPCs the app queries — the app will show controlled
   error states (not fake data) if it has not been applied.
3. Project Settings → API: copy the **Project URL** and **anon public key**
   into `.env.local`:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   NEXT_PUBLIC_USE_SAMPLE_DATA=false
   ```
   Never put the `service_role` key in frontend/env-public variables.
4. Add data in the Table Editor: `countries` → `providers`/`universities` →
   `scholarships` (+ `scholarship_sources`, `scholarship_eligibility`).
   Publication workflow (enforced by constraints/triggers): insert the
   scholarship **unpublished** with a provider identified, add at least one
   official source record (`official`/`provider`/`university`/`government`),
   set `last_verified_at`, then set `published = true`. A URL alone never
   counts as verification. Public visitors can read **published** rows only
   (RLS + explicit grants); unpublished rows are invisible via the anon key,
   and anon cannot insert/update/delete scholarships (its only write
   grant is submitting the contact form, migration 008).
5. Contact page: the built-in contact form works once migration 008 is
   applied — no email address is needed or published. Messages are stored
   in `contact_messages` and readable only by an admin (see
   "Contact form" below).

Without Supabase credentials the site renders honestly: a "database not
connected" notice, empty states, and **no** invented listings or statistics.

## Admin access (future phases)
Writes require an authenticated user whose `app_metadata.role = 'admin'`
(set via Supabase dashboard / service-role tooling, never self-assigned).
See `public.is_admin()` in the migration.

## Scripts
| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / serve |
| `npm run typecheck` | TypeScript check |
| `npm run lint` | ESLint (Next.js core-web-vitals + TypeScript) |
| `npm test` | Unit tests (status/deadline, search/filter/pagination logic) |

## Project structure
```
app/            Routes: home, scholarships, scholarships/[slug], countries,
                degrees, about, contact, sitemap.ts, robots.ts
components/     Header, Footer, cards, search, filters, pagination, UI states
lib/data/       Supabase queries (separate from UI) + dev sample data
lib/supabase/   Server (SSR, auth-ready) and browser clients
lib/            Pure filter logic, formatting/status helpers
types/          Domain types and label maps
styles/         Global styles / design tokens usage
supabase/       SQL migrations + development-only sample seed
tests/          Unit tests
docs/           Screenshots (sample-data preview)
```

## Deployment (Vercel)
1. Push to GitHub, import the repo in Vercel (framework preset: Next.js).
2. Set env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
   `NEXT_PUBLIC_SITE_URL=https://your-domain`,
   `NEXT_PUBLIC_USE_SAMPLE_DATA=false`. (`NEXT_PUBLIC_CONTACT_EMAIL` is a
   legacy placeholder not read by current code — the contact form needs no
   email address; leave it unset.)
3. Deploy. Apply all eight migrations (001–008, filename order) to the
   production Supabase project first. (Already done for the live site.)

## Data accuracy rules (enforced in code + schema)
No invented scholarships/deadlines/funding/statistics; homepage stats are
live database counts (published only; "currently open" uses effective status
incl. closing-soon/rolling) and are hidden/replaced with an unavailable
notice on database errors — never shown as fake zeros. Unknown fields display
"Not confirmed — check the official source"; every detail page links to the
provider's official application page and shows its last-checked date.

### Deadline & status policy (`lib/status.ts`, mirrored in SQL)
- Exact cutoff known: store `application_deadline_at` + `deadline_timezone`;
  the scholarship closes at that instant.
- Date only: `application_deadline` stays valid throughout that calendar
  date and closes only after the date has fully passed (UTC used purely as
  a neutral reference frame — no provider timezone is assumed). The UI
  labels it a "deadline date" and tells applicants to verify the provider's
  exact cutoff time and timezone.
- No deadline is never invented: rolling stays rolling, unknown stays
  unknown, and awaiting-confirmation/suspended are never auto-opened.
- Status filtering uses effective (date-corrected) status in both sample
  mode and Supabase mode, so expired records never appear as open.

### Verification-age policy
Recheck every published record at least every **90 days**. Detail pages flag
records checked over 90 days ago, and the admin-only
`scholarship_verification_queue` view lists records needing recheck
(stale/missing verification, missing provider, missing official source).
It is enforced in the database: anon is denied, authenticated non-admins
match zero rows (`is_admin()` filter, `app_metadata` role only), admins
see all records. Reproducible checks: `supabase/tests/db-checks.mjs`.

### Reference-table visibility
`countries`, `providers` and `universities` store only public reference
fields (name, slug, website, country) — no private data. Even so, public
and ordinary authenticated users can read only rows attached to at least
one **published** scholarship; draft-only references stay hidden. Admins
see all rows. This is enforced by RLS, not by the frontend.

### Sorting & pagination
Deadline sorting uses the effective closing instant (exact cutoff, else
end of the deadline date); missing/invalid deadlines sort last in both
directions. Pagination totals are computed independently of the requested
page, so an out-of-range page reports the true total with no rows.

## Deployment guides
- [Environment setup](docs/deployment/ENVIRONMENT_SETUP.md)
- [Supabase setup](docs/deployment/SUPABASE_SETUP.md)
- [Database migrations](docs/deployment/DATABASE_MIGRATIONS.md)
- [Seed data](docs/deployment/SEED_DATA.md)
- [GitHub setup](docs/deployment/GITHUB_SETUP.md)
- [Vercel deployment](docs/deployment/VERCEL_DEPLOYMENT.md)
- [Security audit](docs/deployment/SECURITY_AUDIT.md)

## Contact form
`/contact` submits to `POST /api/contact`. The route validates input
server-side (name 2–100 chars, valid email ≤254, subject 3–150, message
10–5000; per-field 400 errors), silently drops honeypot-filled or
under-3-second submissions (fake success, nothing stored), and applies a
best-effort per-IP rate limit (3/hour, in-memory — on serverless hosting
this is per-instance and therefore not a hard guarantee). A message is
stored in Supabase `contact_messages` (migration 008) and success is
reported only when the insert actually succeeds (502 on insert failure,
503 when Supabase is not configured). Only an admin
(`app_metadata.role = 'admin'`) can read or delete messages in the
Supabase dashboard; submitters cannot read any messages. There is no
public contact email address and no email notification — messages are
reviewed manually by the owner, with no automatic reply and no promised
response time. Messages are kept until the owner reviews and deletes
them; no fixed retention period is claimed. A deletion request sent via
the form from the same email address does not by itself verify identity,
so the owner may ask for reasonable confirmation before deleting.

## Database types
`types/database.ts` is an incomplete historical/manual snapshot from
migrations 001–005 — it does not include `contact_messages` (migration
008) and must be regenerated from the authorized live schema
(`supabase gen types typescript --project-id <ref> > types/database.ts`)
before being relied on. See the header comment in that file.

## Release status
v5.3.4 (Phase 1.4.2 final audit corrections; documentation/release
hygiene only, no functional change from v5.3.2/v5.3.3). Live site:
https://global-scholarships-globalscholarshipsllm-7560.vercel.app —
migrations 001–008 applied live, contact form live-verified
11 Dec 2026, 12 scholarships published. Source repository:
https://github.com/globalscholarshipsllm-arch/GlobalScholarships
