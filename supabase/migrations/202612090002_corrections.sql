-- GLOBAL SCHOLARSHIPS — Phase 1 corrections (run AFTER 202612090001)
-- 1. Exact deadline instant + provider timezone; date-only deadlines stay
--    valid throughout the stated calendar date (see lib/status.ts policy).
-- 2. New statuses: awaiting_confirmation, suspended.
-- 3. Stronger publication rules (provider + official source required).
-- 4. DB-side search/stats/aggregation RPCs (effective-status aware).
-- 5. Explicit grants (defense in depth on top of RLS).

create extension if not exists pg_trgm;

alter table public.scholarships
  add column if not exists application_deadline_at timestamptz,
  add column if not exists deadline_timezone text
    check (deadline_timezone is null or char_length(deadline_timezone) between 1 and 64);

alter table public.scholarships drop constraint if exists scholarships_status_check;
alter table public.scholarships add constraint scholarships_status_check
  check (status in ('open','closing_soon','upcoming','closed','rolling',
                    'unknown','awaiting_confirmation','suspended'));

-- Published records must identify a provider. NOT VALID so pre-existing
-- rows do not break the migration; new/updated rows are enforced, and
-- violations are listed in scholarship_verification_queue for cleanup.
alter table public.scholarships drop constraint if exists scholarships_published_needs_provider;
alter table public.scholarships add constraint scholarships_published_needs_provider
  check (not published or provider_id is not null) not valid;
do $$ begin
  alter table public.scholarships validate constraint scholarships_published_needs_provider;
exception when others then
  raise notice 'Existing published rows without a provider exist; fix them (see scholarship_verification_queue), then VALIDATE the constraint.';
end $$;

-- ---------- Effective status (mirrors lib/status.ts exactly) ----------
create or replace function public.effective_status(
  p_status text, p_open_date date, p_deadline date,
  p_deadline_at timestamptz, p_now timestamptz default now()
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
    when coalesce(p_deadline, (p_deadline_at at time zone 'utc')::date) is not null
         and coalesce(p_deadline, (p_deadline_at at time zone 'utc')::date)
             - (p_now at time zone 'utc')::date <= 30 then 'closing_soon'
    else 'open'
  end
$$;

-- ---------- Publication requires an official source record ----------
-- Workflow: insert as unpublished -> add source(s) -> set published = true.
-- A URL alone never counts as verification.
create or replace function public.enforce_official_source() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.published and not exists (
    select 1 from public.scholarship_sources src
    where src.scholarship_id = new.id
      and src.source_type in ('official','provider','university','government')
  ) then
    raise exception 'Cannot publish scholarship %: add an official source record first', new.slug;
  end if;
  return new;
end $$;
drop trigger if exists scholarships_official_source on public.scholarships;
create trigger scholarships_official_source
  before insert or update on public.scholarships
  for each row execute function public.enforce_official_source();

create or replace function public.protect_last_official_source() returns trigger
language plpgsql set search_path = '' as $$
declare v_published boolean; v_remaining int;
begin
  select published into v_published from public.scholarships where id = old.scholarship_id;
  if coalesce(v_published, false)
     and old.source_type in ('official','provider','university','government') then
    select count(*) into v_remaining from public.scholarship_sources
    where scholarship_id = old.scholarship_id and id <> old.id
      and source_type in ('official','provider','university','government')
      and (tg_op = 'DELETE' or scholarship_id = new.scholarship_id);
    if v_remaining = 0 and (tg_op = 'DELETE'
        or new.scholarship_id <> old.scholarship_id
        or new.source_type not in ('official','provider','university','government')) then
      raise exception 'Cannot remove the last official source of a published scholarship';
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
drop trigger if exists sources_protect_last_official on public.scholarship_sources;
create trigger sources_protect_last_official
  before update or delete on public.scholarship_sources
  for each row execute function public.protect_last_official_source();

-- ---------- Verification queue (admin-facing) ----------
-- Policy: recheck every published record at least every 90 days.
create or replace view public.scholarship_verification_queue
with (security_invoker = true) as
select s.id, s.title, s.slug, s.published, s.status,
  public.effective_status(s.status, s.application_open_date, s.application_deadline, s.application_deadline_at) as effective_status,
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
from public.scholarships s;

-- ---------- Search / aggregation RPCs (security invoker: RLS applies) ----------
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
             s.application_deadline_at) = p_status)
  )
  select (to_jsonb(f) - 'country_json' - 'provider_json' - 'university_json')
           || jsonb_build_object(
                'country', case when f.country_id is null then null else f.country_json end,
                'provider', case when f.provider_id is null then null else f.provider_json end,
                'university', case when f.university_id is null then null else f.university_json end),
         count(*) over ()
  from filtered f
  order by
    case when p_sort = 'newest' then f.created_at end desc nulls last,
    case when p_sort not in ('newest', 'title') then f.application_deadline end asc nulls last,
    f.title asc
  limit least(greatest(coalesce(p_limit, 12), 1), 48)
  offset greatest(coalesce(p_offset, 0), 0)
$$;

create or replace function public.scholarship_stats()
returns table (total bigint, fully_funded bigint, open_count bigint, country_count bigint)
language sql stable set search_path = '' as $$
  select count(*),
    count(*) filter (where funding_type = 'fully_funded'),
    -- "Currently open" = accepting applications now, incl. closing soon / rolling
    count(*) filter (where public.effective_status(status, application_open_date,
                       application_deadline, application_deadline_at)
                     in ('open', 'closing_soon', 'rolling')),
    count(distinct country_id)
  from public.scholarships where published = true
$$;

create or replace function public.countries_with_counts()
returns table (id uuid, name text, slug text, iso_code text, scholarship_count bigint)
language sql stable set search_path = '' as $$
  select c.id, c.name, c.slug, c.iso_code, count(s.id)
  from public.countries c
  join public.scholarships s on s.country_id = c.id and s.published = true
  group by c.id, c.name, c.slug, c.iso_code
  order by count(s.id) desc, c.name asc
$$;

create or replace function public.distinct_fields()
returns table (field text)
language sql stable set search_path = '' as $$
  select distinct unnest(fields_of_study) from public.scholarships
  where published = true order by 1
$$;

-- Search indexes
create index if not exists scholarships_title_trgm on public.scholarships using gin (title gin_trgm_ops);
create index if not exists providers_name_trgm on public.providers using gin (name gin_trgm_ops);
create index if not exists universities_name_trgm on public.universities using gin (name gin_trgm_ops);

-- ---------- Harden admin check + explicit grants ----------
-- app_metadata only: user_metadata is user-editable and must never grant admin.
create or replace function public.is_admin() returns boolean
language sql stable set search_path = '' as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)
$$;

do $$
declare r text; t text;
begin
  foreach r in array array['anon', 'authenticated'] loop
    if exists (select 1 from pg_roles where rolname = r) then
      foreach t in array array['countries','providers','universities','scholarships',
                               'scholarship_sources','scholarship_eligibility'] loop
        execute format('revoke all on public.%I from %I', t, r);
        execute format('grant select on public.%I to %I', t, r);
      end loop;
      execute format('revoke all on public.scholarship_verification_queue from %I', r);
      execute format('grant execute on function public.search_scholarships(text,text,text,text,text,text,boolean,text,int,int),
                      public.scholarship_stats(), public.countries_with_counts(),
                      public.distinct_fields(),
                      public.effective_status(text,date,date,timestamptz,timestamptz) to %I', r);
    end if;
  end loop;
  if exists (select 1 from pg_roles where rolname = 'authenticated') then
    -- Writes: authenticated only, and RLS admin policies still gate every row.
    grant insert, update, delete on public.countries, public.providers,
      public.universities, public.scholarships, public.scholarship_sources,
      public.scholarship_eligibility to authenticated;
    grant select on public.scholarship_verification_queue to authenticated;
  end if;
end $$;
revoke execute on function public.search_scholarships(text,text,text,text,text,text,boolean,text,int,int),
  public.scholarship_stats(), public.countries_with_counts(), public.distinct_fields()
  from public;
