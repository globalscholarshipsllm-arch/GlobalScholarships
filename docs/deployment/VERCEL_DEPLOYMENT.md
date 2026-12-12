# Vercel Deployment — GLOBAL SCHOLARSHIPS

> Status: **deployed and public** at
> https://global-scholarships-globalscholarshipsllm-7560.vercel.app
> (Vercel project `global-scholarships`, linked to GitHub repo
> globalscholarshipsllm-arch/GlobalScholarships; pushes to `main` deploy
> to production). The steps below document how it was set up and how to
> reproduce it.

## Compatibility (verified locally)
Next.js 15 App Router, no custom server, no required server-only secrets,
no remote images. `npm run build` passes; routes are static or
server-rendered; `sitemap.xml`/`robots.txt` are generated routes; errors
render controlled states (error boundary + per-section notices) without
leaking internals. Security headers are set in `next.config.ts`.

## Safe preview-first process
1. Deploy a **Preview** first (any non-production branch, or Vercel's
   preview URL from the first import). Point Preview env vars at a
   separate Supabase project (or none) — never production data.
2. Verify the post-deploy checks below on the preview URL, including
   `NEXT_PUBLIC_USE_SAMPLE_DATA=false` and no sample banner.
3. Only then promote to Production / attach the domain. Production
   deployment, DNS changes and live-database changes require the owner's
   explicit authorization.

## Deploy (owner action)
1. Push the repo to GitHub (see GITHUB_SETUP.md) and apply the Supabase
   migrations first (SUPABASE_SETUP.md) if launching with real data.
2. vercel.com → Add New → Project → import the repository.
   Framework preset: **Next.js** (auto-detected). Root directory: `./`.
   Build command / output: defaults (`next build`). Do not override.
3. Settings → General → **Node.js Version: 22.x** (project requires >= 22.6).
4. Settings → Environment Variables — add for **Production** (and Preview
   if wanted, pointing at a separate Supabase project ideally):
   | Variable | Production value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://<ref>.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon/publishable key only |
   | `NEXT_PUBLIC_SITE_URL` | `https://<your-domain>` (no trailing slash) |
   | `NEXT_PUBLIC_CONTACT_EMAIL` | optional |
   | `NEXT_PUBLIC_USE_SAMPLE_DATA` | `false` |
   Never add the `service_role` key or database password.
5. Deploy. Then attach the production domain (Settings → Domains), set
   `NEXT_PUBLIC_SITE_URL` to that exact origin, and **redeploy** (public
   env vars are inlined at build time).
6. In Supabase Auth URL Configuration, set Site URL to the production
   origin (and redirect URLs when auth pages exist).

## Post-deploy checks
- `/`, `/scholarships`, a scholarship detail, `/privacy`, `/terms`,
  `/disclaimer` load; invalid slug returns 404.
- `/sitemap.xml` lists the production domain and published scholarships;
  `/robots.txt` references it.
- No sample banner, no fictional records, statistics match the database.
- Search/filters/sorting/pagination work against live data.
- Rollback: Vercel → Deployments → previous deployment → Promote.
