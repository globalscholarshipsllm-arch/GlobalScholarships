# Environment Setup — GLOBAL SCHOLARSHIPS

## Prerequisites
- **Node.js >= 22.6** (22 LTS recommended; 24 also works). `.nvmrc` pins 22:
  `nvm install && nvm use`
- **npm >= 10** (bundled with Node 22)
- Git
- A Supabase account (only for real data; UI preview works without it)
- A Vercel account (only for deployment)

## Local development
```bash
git clone <your-repo-url> global-scholarships
cd global-scholarships
npm ci                  # exact install from package-lock.json
cp .env.local.example .env.local
npm run dev             # http://localhost:3000
```
With the default `.env.local.example`, sample-data mode is on: the UI shows
clearly-labelled fictional records under a banner. To use real data, follow
SUPABASE-SETUP.md (apply all eight migrations, 001–008, in filename
order), set `NEXT_PUBLIC_USE_SAMPLE_DATA=false`, and fill in the
Supabase URL + anon key.

## Commands
| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm test` | Unit tests (status/deadline, search/filter/pagination, validation, env/auth, contact) |
| `npm run verify:live` | Verify a configured live Supabase project (anon key only) |
| `npm run lint` | ESLint (flat config, Next core-web-vitals + TypeScript) |
| `npm run typecheck` | `tsc --noEmit` (strict) |
| `npm run build` | Production build |
| `npm start` | Serve the production build |

## Environment variables
See `.env.example` (annotated). The application code reads exactly four
variables, all `NEXT_PUBLIC_*` (browser-visible) and safe **only** because
Supabase Row Level Security protects the data:

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL (public) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon/publishable key (public; never the `service_role` key) |
| `NEXT_PUBLIC_SITE_URL` | Public origin of this site, no trailing slash (canonical URLs, Open Graph, sitemap, robots) |
| `NEXT_PUBLIC_USE_SAMPLE_DATA` | Development-only sample-data preview; `false` in Production/Preview, ignored in production builds |

`.env.example` also lists `NEXT_PUBLIC_CONTACT_EMAIL` as an optional
legacy placeholder. Current code does **not** read it: the contact form
(migration 008, `POST /api/contact`) is the contact mechanism, messages
are stored in Supabase `contact_messages` for admin-only review, and no
public contact email is published. Leave it empty/unset.

The only other variables referenced anywhere are `GS_TEST_EMAIL` /
`GS_TEST_PASSWORD`, read solely by the optional authenticated checks in
`scripts/verify-live-supabase.mjs` (`npm run verify:live`) — never by the
running app. Phase 1 needs **no server-only secrets**. Never add the
Supabase `service_role`/secret key or the database password to this app,
Vercel, or GitHub.

Live state (verified 9–11 Dec 2026): the production deployment at
https://global-scholarships-globalscholarshipsllm-7560.vercel.app is
connected to the live Supabase project with migrations 001–008 applied,
`NEXT_PUBLIC_USE_SAMPLE_DATA=false`, and no contact-email variable set.

## Configuration files
`package.json` (scripts + engines), `package-lock.json` (pinned deps —
commit it, install with `npm ci`), `tsconfig.json` (strict, `@/*` alias),
`eslint.config.mjs`, `next.config.ts` (no remote images allow-listed;
security headers), `tailwind.config.ts` (brand colours), `.nvmrc`.
