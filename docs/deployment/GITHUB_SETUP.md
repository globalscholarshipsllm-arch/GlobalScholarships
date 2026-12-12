# GitHub Setup — GLOBAL SCHOLARSHIPS

> Current repository: https://github.com/globalscholarshipsllm-arch/GlobalScholarships
> (the older danyaltajori/Scholarships-Pakistan repo is a separate legacy
> site and is not this project's source). Do not overwrite the
> repository or delete branches; push only with the owner's explicit
> authorization, after inspecting what is already there (`git fetch` +
> compare histories first — if histories are unrelated, agree a merge
> strategy with the owner instead of force-pushing).

## Secret safety (already in place)
- `.gitignore` excludes `.env`, `.env.*` (except the two `.example`
  templates), key files (`*.pem`, `*.key`, `*.p12`), `.vercel/`, build output.
- Verify before every push: `git status` and
  `git ls-files | grep -E '^\.env'` should list only `.env.example` and
  `.env.local.example`.
- In the GitHub repo settings, enable **Secret scanning** and **Push
  protection** (Settings → Code security). Never commit the Supabase
  `service_role` key or database password — neither is needed by this app.

## Create and push (owner action)
```bash
# in the project folder (git is already initialised locally)
git add -A && git commit -m "GLOBAL SCHOLARSHIPS Phase 1"
# create an empty repo on github.com (no README), then:
git remote add origin https://github.com/globalscholarshipsllm-arch/GlobalScholarships.git
git branch -M main
git push -u origin main
```

## Repository structure
```
app/          routes (home, scholarships, countries, degrees, legal, …)
components/   header/footer/cards/search/filters
lib/          data layer, status/deadline logic, Supabase clients
types/        domain types
styles/       global styles
supabase/     migrations/ (apply in order), tests/, seed scripts (dev only)
tests/        unit tests
docs/         screenshots + deployment guides
```

## Branch strategy & commits
- `main` = deployable; protect it (require PR + passing checks).
- Short-lived branches: `feat/…`, `fix/…`, `docs/…`; merge via pull request.
- Before merging run: `npm ci && npm test && npm run lint && npm run typecheck && npm run build`.
- Commit messages: imperative summary, body explaining why; one logical
  change per commit; never commit `.env.local`, build output, or credentials.
