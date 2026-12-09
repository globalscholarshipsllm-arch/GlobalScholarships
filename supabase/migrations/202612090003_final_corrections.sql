-- GLOBAL SCHOLARSHIPS — Phase 1 final corrections (run AFTER 202612090002)
-- 1. Effective-deadline sorting (exact cutoff, else end of deadline date;
--    missing deadlines last in both directions).
-- 2. Pagination totals independent of the requested page.
-- 3. closing_soon/open without a valid deadline -> awaiting_confirmation.
-- 4. Verification queue restricted to administrators at the database level.
-- 5. Provider/university/country reference rows are public only when
--    attached to a published scholarship (they store no private fields —
--    name, slug, website, country — but draft-only references stay hidden).

-- ---------- 3. Effective status with deadline_type ----------
drop view if exists public.scholarship_verification_queue;
drop function if exists public.effective_status(text, date, date, timestamptz, timestamptz);
create or replace function public.effective_status(
  p_status text, p_open_date date, p_deadline date,
  p_deadline_at timestamptz, p_deadline_type text default null,
  p_now timestamptz default now()
) returns text language sql stable set search_path = '' as $$
  select case
    when p_status = 'suspended' then 'suspended'
    when p_status = 'closed' then 'closed'
    when (p_deadline_at is not null and p_deadline_at <= p_now)
      or (p_deadline_at is null and p_deadline is not null
          and p_deadline < (p_now at time zone 'utc')::date) then 'closed'
    when p_open_date is not null and p_open_date > (p_now at time zone 'utc')::date
         and p_status in ('open','closing_soon','rolling','upcoming') then 'upcoming'
    when p_status = 'awaiting_confirmation' then 'awaiting_confirmation'
    when p_status = 'unknown' then 'unknown'
    when p_status = 'rolling' then 'rolling'
    when p_status = 'upcoming' and p_open_date is null then 'upcoming'
    -- Missing deadline must never manufacture "open": closing_soon without
    -- a deadline is unsubstantiated; open is only trusted with no deadline
    -- when there genuinely is no single deadline date.
    when p_deadline is null and p_deadline_at is null then
      case when p_status <> 'closing_soon'
                and coalesce(p_deadline_type, '') in ('rolling','varies_by_program','annual')
           then 'open' else 'awaiting_confirmation' end
    when coalesce(p_deadline, (p_deadline_at at time zone 'utc')::date)
             - (p_now at time zone 'utc')::date <= 30 then 'closing_soon'
    else 'open'
  end
$$;

-- ---------- 4. Verification queue: administrators only ----------
-- security_invoker + an is_admin() row filter + no anon grant. Ordinary
-- authenticated users match zero rows; anon gets permission denied.
-- Admin = app_metadata.role = 'admin' (not user-editable user_metadata).
create view public.scholarship_verification_queue
with (security_invoker = true) as
select s.id, s.title, s.slug, s.published, s.status,
  public.effective_status(s.status, s.application_open_date, s.application_deadline,
                          s.application_deadline_at, s.deadline_type) as effective_status,
  s.last_verified_at,
  case when s.last_verified_at is null then null
       else floor(extract(epoch from now() - s.last_verified_at) / 86400)::int end as verification_age_days,
  (s.provider_id is null) as missing_provider,
  not exists (select 1 from public.scholarship_sources src where src.scholarship_id = s.id
              and src.source_type in ('official','provider','university','government')) as missing_official_source,
  (s.published and (s.last_verified_at is null
     or s.last_verified_at < now() - interval '90 days'
     or s.provider_id is null
     or not exists (select 1 from public.scholarship_sources src where src.scholarship_id = s.id
                    and src.source_type in ('official','provider','university','government')))) as needs_recheck
from public.scholarships s
where public.is_admin();

do $$
declare r text;
begin
  foreach r in array array['anon', 'authenticated', 'public'] loop
    if r = 'public' or exists (select 1 from pg_roles where rolname = r) then
      execute format('revoke all on public.scholarship_verification_queue from %I', r);
    end if;
  end loop;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    -- Grant is necessary for admins (who use the authenticated role);
    -- the view's is_admin() filter is what excludes everyone else.
    grant select on public.scholarship_verification_queue to authenticated;
    grant execute on function
      public.effective_status(text,date,date,timestamptz,text,timestamptz) to authenticated;
  end if;
  if exists (select 1 from pg_roles where rolname = 'anon') then
    grant execute on function
      public.effective_status(text,date,date,timestamptz,text,timestamptz) to anon;
  end if;
end $$;

-- ---------- 5. Reference-table visibility ----------
create index if not exists scholarships_provider_published_idx
  on public.scholarships (provider_id) where published;
create index if not exists scholarships_university_published_idx
  on public.scholarships (university_id) where published;

drop policy if exists "public read countries" on public.countries;
create policy "public read countries of published" on public.countries
  for select using (public.is_admin() or exists (
    select 1 from public.scholarships s where s.country_id = countries.id and s.published = true));
drop policy if exists "public read providers" on public.providers;
create policy "public read providers of published" on public.providers
  for select using (public.is_admin() or exists (
    select 1 from public.scholarships s where s.provider_id = providers.id and s.published = true));
drop policy if exists "public read universities" on public.universities;
create policy "public read universities of published" on public.universities
  for select using (public.is_admin() or exists (
    select 1 from public.scholarships s where s.university_id = universities.id and s.published = true));

-- ---------- 1+2. Search: effective-deadline sort, page-independent total ----------
create or replace function public.search_scholarships(
  p_q text default null, p_country_slug text default null, p_degree text default null,
  p_field text default null, p_funding text default null, p_status text default null,
  p_featured boolean default null, p_sort text default 'deadline',
  p_limit int default 12, p_offset int default 0
) returns table (data jsonb, total_count bigint)
language sql stable set search_path = '' as $$
  with params as (
    select case when nullif(trim(coalesce(p_q, '')), '') is null then null
      else '%' || replace(replace(replace(trim(p_q), '\', '\\'), '%', '\%'), '_', '\_') || '%'
    end as pattern
  ), filtered as (
    select s.*,
      -- Effective closing instant: exact cutoff, else end of deadline date.
      coalesce(s.application_deadline_at,
               (s.application_deadline + time '23:59:59.999') at time zone 'utc')
        as effective_deadline,
      jsonb_build_object('id', c.id, 'name', c.name, 'slug', c.slug, 'iso_code', c.iso_code) as country_json,
      jsonb_build_object('id', pr.id, 'name', pr.name, 'slug', pr.slug, 'website_url', pr.website_url) as provider_json,
      jsonb_build_object('id', u.id, 'name', u.name, 'slug', u.slug, 'website_url', u.website_url) as university_json
    from public.scholarships s
    left join public.countries c on c.id = s.country_id
    left join public.providers pr on pr.id = s.provider_id
    left join public.universities u on u.id = s.university_id
    cross join params
    where s.published = true
      and (params.pattern is null
        or s.title ilike params.pattern
        or coalesce(s.description, '') ilike params.pattern
        or coalesce(pr.name, '') ilike params.pattern
        or coalesce(u.name, '') ilike params.pattern
        or array_to_string(s.fields_of_study, ' ') ilike params.pattern)
      and (p_country_slug is null or c.slug = p_country_slug)
      and (p_degree is null or s.degree_levels @> array[p_degree])
      and (p_field is null or s.fields_of_study @> array[p_field])
      and (p_funding is null or s.funding_type = p_funding)
      and (p_featured is null or s.featured = p_featured)
      and (p_status is null or public.effective_status(
             s.status, s.application_open_date, s.application_deadline,
             s.application_deadline_at, s.deadline_type) = p_status)
  ), totals as (
    select count(*) as total from filtered
  ), page as (
    select f.* from filtered f
    order by
      case when p_sort = 'newest' then f.created_at end desc nulls last,
      -- Missing deadlines last in BOTH directions, never imminent.
      case when p_sort = 'deadline_desc' then f.effective_deadline end desc nulls last,
      case when p_sort not in ('newest', 'title', 'deadline_desc')
           then f.effective_deadline end asc nulls last,
      f.title asc, f.id asc
    limit least(greatest(coalesce(p_limit, 12), 1), 48)
    offset greatest(coalesce(p_offset, 0), 0)
  )
  -- Always >= 1 row: data is null for an out-of-range page (or zero
  -- matches) while total_count remains the true matching total.
  select case when p.id is null then null else
           (to_jsonb(p) - 'country_json' - 'provider_json' - 'university_json'
                        - 'effective_deadline')
           || jsonb_build_object(
                'country', case when p.country_id is null then null else p.country_json end,
                'provider', case when p.provider_id is null then null else p.provider_json end,
                'university', case when p.university_id is null then null else p.university_json end)
         end,
         t.total
  from totals t left join page p on true
$$;

-- Stats: same effective-status rules (incl. deadline_type).
create or replace function public.scholarship_stats()
returns table (total bigint, fully_funded bigint, open_count bigint, country_count bigint)
language sql stable set search_path = '' as $$
  select count(*),
    count(*) filter (where funding_type = 'fully_funded'),
    count(*) filter (where public.effective_status(status, application_open_date,
                       application_deadline, application_deadline_at, deadline_type)
                     in ('open', 'closing_soon', 'rolling')),
    count(distinct country_id)
  from public.scholarships where published = true
$$;
