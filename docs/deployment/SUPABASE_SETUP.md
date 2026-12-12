# Supabase Setup — GLOBAL SCHOLARSHIPS

> Status: **live and connected** (verified 9–11 Dec 2026). The live
> Supabase project `global-scholarships-dev` (Mumbai, ap-south-1) has
> migrations 001–008 applied (001–006 on 9 Dec 2026; 007–008 on
> 10 Dec 2026) and serves the public website. The steps below remain the
> procedure for setting up a new environment from scratch.

## 1. Create the project (account owner action)
1. https://supabase.com → New project, in your own organisation.
2. Name it e.g. `global-scholarships`. Choose a region close to your users
   (e.g. Singapore for Pakistan). Set a strong database password and store
   it in a password manager — it is **not** used by this app and must never
   be committed.
3. Wait for provisioning, then note from **Project Settings → API**:
   Project URL and the **anon / publishable** key. Never copy the
   `service_role` / secret key into this project.

## 2. Apply migrations (in order — see DATABASE_MIGRATIONS.md)
SQL Editor → run each file in `supabase/migrations/` in filename order
— all eight migrations, in this exact order:
1. `202612090001_initial_schema.sql`
2. `202612090002_corrections.sql`
3. `202612090003_final_corrections.sql`
4. `202612090004_deadline_priority_fix.sql`
5. `202612090005_validation_hardening.sql`
6. `202612090006_api_grants.sql`
7. `202612100007_status_varies_by_program.sql`
8. `202612100008_contact_messages.sql`
Or with
the Supabase CLI (this repo includes `supabase/config.toml`, so no
`supabase init` is needed; if you ever start from a folder without it,
run `supabase init` first):
```bash
supabase link --project-ref <your-project-ref>
supabase db push
```

## 3. Verify the schema
In the SQL Editor:
```sql
-- tables + RLS enabled (rowsecurity must be true for every row)
select tablename, rowsecurity from pg_tables
where schemaname = 'public' order by tablename;
-- policies
select tablename, policyname, cmd from pg_policies
where schemaname = 'public' order by tablename, policyname;
-- RPCs exist
select proname from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' order by proname;
```
Then verify as an anonymous visitor (replace placeholders; anon key only):
```bash
curl "https://<ref>.supabase.co/rest/v1/scholarships?select=slug,published" \
  -H "apikey: <anon-key>" -H "Authorization: Bearer <anon-key>"
# Expect: only published rows (empty list before data entry).
```

## 4. Authentication configuration
Phase 1.2 ships the auth **foundation only** (session-refresh middleware,
`/auth/callback` code exchange, POST `/auth/signout`, server-side
`getCurrentUser()`/`requireAdmin()` helpers) — no login UI or dashboard yet.
Add `<site>/auth/callback` to the redirect allow-list. Until an auth phase ships:
- Authentication → Providers: leave Email enabled only if needed; consider
  disabling public sign-ups (Authentication → Settings) so strangers cannot
  create accounts on a site with no account features.
- Authentication → URL Configuration: set Site URL to your production URL
  once deployed; add redirect URLs `http://localhost:3000/**` (local) and
  `https://<your-domain>/**` (production) when auth pages exist. Do not add
  wildcard production redirects you do not control.

## 5. Admin authorization
Writes require an authenticated user with `app_metadata.role = 'admin'`
(`public.is_admin()`); user-editable `user_metadata` grants nothing.
To create an admin (account owner action):
1. Authentication → Users → Add user (your own email, strong password).
2. In the SQL Editor, set app metadata (replace the email):
```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
                        || '{"role":"admin"}'::jsonb
where email = 'you@example.com';
```
3. The user must sign out/in for the new claim to appear in their JWT.
Never let ordinary users modify their own `app_metadata`.

## 6. Storage
Not required in Phase 1 — no buckets, no uploads. Do not create public
buckets until a phase needs files, and then with explicit policies.

## 7. Environment variables
Local `.env.local` and Vercel (Production + Preview):
`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` (anon/publishable
only), `NEXT_PUBLIC_SITE_URL`,
(optional legacy `NEXT_PUBLIC_CONTACT_EMAIL` — not read by current code;
the contact form needs no email address),
`NEXT_PUBLIC_USE_SAMPLE_DATA=false`.

Verify a deployment with `GET /api/health`:
- `200 {"status":"ok",...,"database":"reachable"}` — connected
- `200 {"status":"not_configured",...}` — env vars not set yet
- `503 {"status":"unhealthy",...,"database":"unreachable"}` — configured
  but the database cannot be reached (check env vars / project status)
No secrets or database internals are exposed by this endpoint.

## 8. Live verification (Phase 1.3)
After applying migrations 001–008 and setting `.env.local`:
```bash
npm run verify:live
# optional authenticated checks with a non-admin test user:
GS_TEST_EMAIL=... GS_TEST_PASSWORD=... npm run verify:live
```
Exit 0 = all executed checks passed; 1 = a check failed; 2 = not
configured (nothing verified). The script uses only the anon key.
Health states: `ok` / `not_configured` (200), `unhealthy` /
`configuration_error` (503) — see `app/api/health/route.ts`.
