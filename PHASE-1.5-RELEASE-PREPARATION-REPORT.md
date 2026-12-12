# Phase 1.5 — Release Preparation Report (GLOBAL SCHOLARSHIPS v5.3.4)

Date: 12 Dec 2026. Inspection/preparation only: no push, tag, deploy, SQL,
or env changes made. Baseline: local v5.3.4 commit `cdb71f3`.

## 1. Executive summary
Local source is v5.3.4 (docs/release hygiene over v5.3.2). GitHub main is at
v5.3.2 (`50be90a`); the delta is 27 files, documentation/version/comment
only — no functional code change. Live site and Supabase verified read-only
healthy. Release = push those files to main (auto-deploys via Vercel,
functionally identical), optionally tag v5.3.4. Awaiting owner approval.

## 2. Source integrity — PASS
- package.json 5.3.4; package-lock root fields 5.3.4 (v5.3.4 report).
- Migrations 001–008 present, SHA-256 prefixes: 001 73e1baa7, 002 7a92616a,
  003 14eaf37f, 004 049ef174, 005 2e170556, 006 f5f334ff, 007 fd8aa8ab,
  008 2689efad. Byte-identical to v5.3.3 (git diff empty).
- Working tree clean except untracked `supabase/seed_real_2026-12-09.sql`.
- .gitignore covers node_modules/.next/*.tsbuildinfo/.env* (examples
  excepted)/*.pem/*.key/.vercel/.supabase.
- Env examples list 5 NEXT_PUBLIC_* names, no values; code reads 4
  (CONTACT_EMAIL legacy/unused).
- Secrets scan: no secret key values, JWTs, or private keys in source.
  "service_role" appears only as role names in migrations/docs.
- Seed file review: 49 lines, 45 inserts, the original 10 real scholarships
  as entered 2026-12-09; already on GitHub (commit 2b7f08d) but untracked
  locally. Recommendation: commit locally for provenance (owner decision);
  do not re-run against live DB (records exist; duplicates risk).

## 3. GitHub audit (public API, read-only)
- Repo globalscholarshipsllm-arch/GlobalScholarships, public, default
  branch main, head `50be90a` "Phase 1.4.1 v5.3.2: migrations 007-008 and
  tests", pushed 2026-12-11. No tags. No GitHub Actions workflows.
- package.json on GitHub: 5.3.2. Delta local v5.3.4 vs GitHub = the 27
  files changed in b7dfc72+cdb71f3 (docs, reports, version fields,
  comments in config.toml/verify script/types header). No app code diff.
- Push method constraint: snapshot push of text files via connector;
  package-lock.json (~220K) exceeds argument limits — propose pushing all
  except package-lock, or owner pushes via git. Lockfile diff is
  version-fields only, so omission is functionally harmless but leaves
  GitHub lockfile at 5.3.2 — flag for owner choice.
- Screenshots (PNG) cannot go via text push tool; remain local/ZIP only.

## 4. Supabase verification (anon read-only, 12 Dec 2026)
- Project global-scholarships-dev, ref vpzibuonzcausvmfeowa (Mumbai,
  operator-reported). Stats RPC: total 12, fully_funded 10, open_count 4,
  countries 9 — consistent with published records.
- Anon SELECT contact_messages: 401 denied. Anon INSERT scholarships:
  401 denied. RLS/grants behaving as designed.
- Migration history table, schema detail, admin mechanism: not readable
  anon — operator-verified 10–11 Dec (007+008 applied, contact form
  stored test message); independent dashboard verification pending owner.

## 5. Vercel audit (public checks)
- https://global-scholarships-globalscholarshipsllm-7560.vercel.app
  /, /scholarships, /contact: 200. /api/health: 200
  {status ok, sampleMode false, supabaseConfigured true, database reachable}.
- Env var names (from docs, values never printed): NEXT_PUBLIC_SUPABASE_URL,
  NEXT_PUBLIC_SUPABASE_ANON_KEY, NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_USE_SAMPLE_DATA. Dashboard-level settings (build config,
  deployment list) require owner/connector access — not changed.

## 6. Application testing (this session, actual)
- npm test: 58/58 PASS. Lint PASS. Typecheck PASS. Build PASS.
- Local DB checks: NOT RUN this session — embedded-postgres cannot run as
  root in current environment (no postgres user). Previously executed
  37/37 PASS on 12 Dec during v5.3.4 phase.
- npm ci: NOT RUN (node_modules present and healthy).
- Live site functional checks: parent agent runs separately.

## 7. Security findings
No secrets in source; anon access correctly restricted; contact messages
admin-only; no service-role key in code/env/git. Known limitations:
contact rate limit best-effort (serverless in-memory); types/database.ts
incomplete snapshot (labelled); no admin UI/notifications; public repo.

## 8. Outstanding issues
Seed SQL untracked locally; screenshots not on GitHub; package-lock push
constraint; DB types regeneration pending; domain decision pending;
first admin user not created; daily social auto-posting not connected.

## 9. Proposed release plan (needs owner approval)
1. Push 26 text files (27 minus package-lock.json) to main, message:
   "Phase 1.4.2 v5.3.4: documentation and release hygiene (no functional change)".
   Include this report. Decide package-lock handling + seed commit.
2. Vercel auto-deploys production from main; verify /, /contact,
   /api/health 200 and stats unchanged (12/10/4/9).
3. Tag v5.3.4 on the pushed commit (GitHub UI or API — separate approval).
4. No SQL, no env changes, no data changes.

## 10. Rollback plan
Docs-only change: revert the push commit on main (or Vercel instant
rollback to previous deployment). No DB rollback needed — no migrations
or data touched. Live functionality identical before/after.

## 11. Owner approvals required
A. Push v5.3.4 files to GitHub main (triggers production deploy).
B. package-lock.json: omit (lockfile stays 5.3.2 on GitHub) or owner git push.
C. Create tag v5.3.4 (and optional GitHub Release notes).
D. Commit seed_real_2026-12-09.sql locally / include in push or keep untracked.
