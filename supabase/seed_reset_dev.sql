-- LOCAL DEVELOPMENT ONLY — removes ONLY the fictional sample seed rows
-- created by seed_sample_dev.sql (matched by their sample slugs).
-- Never run against production. It does not touch real records, but if you
-- renamed a real record to a sample slug, it would match — check first:
--   select slug, title from public.scholarships where slug like 'sample-%';
begin;
delete from public.scholarships where slug = 'sample-dev-only';
delete from public.countries where slug = 'sample-united-kingdom';
commit;
