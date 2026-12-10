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
   filename order (`202612090001` … `202612090004`)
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
   and anon cannot insert/update/delete anything.
5. Optional: set `NEXT_PUBLIC_CONTACT_EMAIL` to enable the Contact page.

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
   `NEXT_PUBLIC_SITE_URL=https://your-domain`, optional
   `NEXT_PUBLIC_CONTACT_EMAIL`. Do **not** set sample-data in production.
3. Deploy. Run migrations against the production Supabase project first.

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
