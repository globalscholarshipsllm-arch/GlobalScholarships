-- GLOBAL SCHOLARSHIPS — Data API grants (run AFTER 202612090005)
--
-- Newer Supabase projects do not automatically grant table privileges to
-- the anon/authenticated roles for tables created in the SQL Editor.
-- RLS policies (migrations 001-003) still decide which rows each role can
-- see or change; these grants only allow the roles to reach the tables.
-- anon: read-only. authenticated: read/write subject to RLS (non-admins
-- affect zero rows; admins via app_metadata.role='admin').
-- service_role: full access for trusted server tooling only.

grant select on public.countries, public.providers, public.universities,
  public.scholarships, public.scholarship_sources,
  public.scholarship_eligibility to anon;
grant select, insert, update, delete on public.countries, public.providers,
  public.universities, public.scholarships, public.scholarship_sources,
  public.scholarship_eligibility to authenticated;
grant all on public.countries, public.providers, public.universities,
  public.scholarships, public.scholarship_sources,
  public.scholarship_eligibility to service_role;
