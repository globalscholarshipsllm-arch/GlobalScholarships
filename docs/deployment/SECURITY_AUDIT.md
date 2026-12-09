# Security Audit — GLOBAL SCHOLARSHIPS (Phase 1, 9 Dec 2026)

Scope: source code, migrations, configuration. Live Supabase/Vercel were
**not** audited (neither exists yet).

## Findings — OK
- **RLS** enabled on all tables; anon reads published scholarships and
  reference rows attached to published scholarships only; anon has no
  write grants; authenticated writes gated by admin RLS policies.
- **Admin authorization:** `app_metadata.role = 'admin'` only;
  user-editable `user_metadata` grants nothing (DB-tested). Verification
  queue: anon denied, non-admin zero rows, admin full access (DB-tested).
- **Keys:** only the anon/publishable key is used; no `service_role` key,
  database password, or server-only secret exists in code, env templates,
  or git history (grep-verified). `.gitignore` excludes env/key files.
- **Input handling:** search/filter values whitelisted, clamped and
  parameterised (RPC arguments; LIKE wildcards escaped); slugs validated;
  JSON-LD escaped; no `dangerouslySetInnerHTML` besides that.
- **Unpublished visibility:** filtered in queries, RLS, sitemap and
  sample mode; unpublished detail URLs 404.
- **Error handling:** controlled error states; no stack traces or DB
  internals shown to visitors; bounded Supabase fetch timeout, retries off.
- **Headers/images:** nosniff, referrer-policy, frame-deny,
  permissions-policy; no wildcard remote-image allow-list.

## Residual risks / notes
- Homepage/countries use 1-hour ISR: a transient DB error state or new
  listings can be cached for up to an hour. Acceptable for Phase 1;
  revisit with on-demand revalidation when an admin UI exists.
- ESLint 9 is deprecated upstream but is the version compatible with
  Next 15's config; plan an upgrade with the next Next major.
- No auth pages yet: disable public sign-ups in Supabase until an auth
  phase ships (see SUPABASE_SETUP.md §4).
- Contact page uses `mailto:` (nothing stored server-side) — by design.
- Before launch: enable GitHub secret scanning/push protection, Supabase
  backups/PITR as budget allows, and re-run `supabase/tests/db-checks.mjs`
  equivalents against the live project with the real anon key.
