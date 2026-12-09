-- DEVELOPMENT SAMPLE SEED — fictional records, clearly labelled, UNPUBLISHED.
-- Do NOT run in production. They exist only to verify schema/RLS behaviour
-- (unpublished rows must never appear via the anon key).
insert into public.countries (name, slug, iso_code) values ('[Sample] United Kingdom','sample-united-kingdom','GB')
on conflict (slug) do nothing;
insert into public.scholarships (title, slug, description, degree_levels, fields_of_study,
  funding_type, status, deadline_type, official_url, published)
values ('[Sample] Development-only scholarship','sample-dev-only',
  'Fictional sample for development. Not a real scholarship.',
  array['masters'], array['Engineering'], 'fully_funded', 'unknown', 'not_announced',
  'https://example.org/', false)
on conflict (slug) do nothing;
