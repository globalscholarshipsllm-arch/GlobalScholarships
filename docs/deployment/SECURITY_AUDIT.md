# Security Audit — GLOBAL SCHOLARSHIPS (Phase 1, 9 Dec 2026)

Scope: source code, migrations, configuration (9 Dec 2026). Live
Supabase/Vercel have since been provisioned and verified separately
(see PHASE-1.4.2-RELEASE-REPORT.md); this audit's source findings stand.

## Findings — OK
- **RLS** enabled on all tables; anon reads published scholarships and
  reference rows attached to published scholarships only; anon's only
  write grant is INSERT on `contact_messages` (migration 008, no read);
  authenticated writes gated by admin RLS policies.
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
- Contact page form (v5.3.2, migration 008): submissions are validated
  server-side (honeypot, minimum fill time, best-effort per-IP rate
  limit) and stored in `contact_messages`; only an admin can read them.
  No public email address and no email notifications exist.
- Before launch: enable GitHub secret scanning/push protection, Supabase
  backups/PITR as budget allows, and re-run `supabase/tests/db-checks.mjs`
  equivalents against the live project with the real anon key.
