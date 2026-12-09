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
SUPABASE_SETUP.md, set `NEXT_PUBLIC_USE_SAMPLE_DATA=false`, and fill in the
Supabase URL + anon key.

## Commands
| Command | Purpose |
|---|---|
| `npm run dev` | Development server |
| `npm test` | Unit tests (status/deadline, search/filter/pagination) |
| `npm run lint` | ESLint (flat config, Next core-web-vitals + TypeScript) |
| `npm run typecheck` | `tsc --noEmit` (strict) |
| `npm run build` | Production build |
| `npm start` | Serve the production build |

## Environment variables
See `.env.example` (annotated). Summary: all five variables are
`NEXT_PUBLIC_*` (browser-visible) and safe **only** because Supabase Row
Level Security protects the data. Phase 1 needs **no server-only secrets**.
Never add the Supabase `service_role`/secret key or the database password
to this app, Vercel, or GitHub.

## Configuration files
`package.json` (scripts + engines), `package-lock.json` (pinned deps —
commit it, install with `npm ci`), `tsconfig.json` (strict, `@/*` alias),
`eslint.config.mjs`, `next.config.ts` (no remote images allow-listed;
security headers), `tailwind.config.ts` (brand colours), `.nvmrc`.
