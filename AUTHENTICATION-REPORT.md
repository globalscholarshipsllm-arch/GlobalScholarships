# Authentication Report — GLOBAL SCHOLARSHIPS (Phase 1.3)
Status: foundation implemented; **live auth NOT VERIFIED** (no project).

## Implemented
- Session-refresh middleware (validates/refreshes via Supabase Auth).
- `/auth/callback` code exchange with open-redirect protection.
- POST `/auth/signout`; server helpers `getCurrentUser()` (JWT-validating
  `getUser()`, expired/invalid session = signed out) and `requireAdmin()`.
- Admin = `app_metadata.role='admin'` only; `user_metadata` never grants
  (unit-tested + DB-tested locally). No hardcoded/fake admin accounts.
- `supabase/config.toml`: public sign-ups disabled until an auth UI phase;
  no public administrator registration path exists.
- Sessions live in httpOnly cookies via @supabase/ssr — no tokens in
  localStorage.

## Not yet present (by design, future phase)
Login/registration UI, student dashboard, protected student routes.
Registration/login/logout/session persistence against a real project,
expired-session and redirect behaviour live: **NOT RUN**.

## First administrator (owner action, explicit authorization)
1. Supabase Dashboard → Authentication → Users → Add user (owner email).
2. SQL Editor: set `raw_app_meta_data` role=admin (exact SQL in
   SUPABASE-SETUP.md §5). User signs out/in to refresh the JWT.
3. Verify: `npm run verify:live` plus a manual admin write test in the
   SQL Editor / future admin UI; confirm a non-admin cannot write.
