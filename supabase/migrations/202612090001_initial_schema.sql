-- GLOBAL SCHOLARSHIPS — Phase 1 initial schema
-- Run in Supabase SQL Editor, or: supabase db push
-- Security model: public (anon) can READ published scholarships + reference
-- data only. No public writes. Admin writes happen via authenticated users
-- with app_metadata.role = 'admin' (set server-side) or the service role
-- used only in trusted server/admin tooling — never in frontend code.

create extension if not exists pgcrypto;

-- ---------- Reference tables ----------
create table public.countries (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  iso_code text check (iso_code is null or iso_code ~ '^[A-Z]{2}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.providers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  website_url text check (website_url is null or website_url ~ '^https://'),
  country_id uuid references public.countries(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table public.universities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  website_url text check (website_url is null or website_url ~ '^https://'),
  country_id uuid references public.countries(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------- Scholarships ----------
create table public.scholarships (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 3 and 300),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text,
  country_id uuid references public.countries(id) on delete set null,
  provider_id uuid references public.providers(id) on delete set null,
  university_id uuid references public.universities(id) on delete set null,
  degree_levels text[] not null default '{}'
    check (degree_levels <@ array['bachelors','masters','phd','postdoctoral','diploma','certificate','exchange','fellowship']::text[]),
  fields_of_study text[] not null default '{}',
  funding_type text not null default 'not_specified'
    check (funding_type in ('fully_funded','partially_funded','tuition_only','stipend_only','varies','not_specified')),
  funding_details text,
  eligibility_summary text,
  application_open_date date,
  application_deadline date,
  deadline_type text not null default 'not_announced'
    check (deadline_type in ('fixed','rolling','annual','varies_by_program','not_announced')),
  status text not null default 'unknown'
    check (status in ('open','closing_soon','upcoming','closed','rolling','unknown')),
  official_url text not null check (official_url ~ '^https://'),
  featured boolean not null default false,
  published boolean not null default false,
  last_verified_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (application_deadline is null or application_open_date is null
         or application_deadline >= application_open_date),
  -- A published listing must have been verified against its official source.
  check (not published or last_verified_at is not null)
);
create index scholarships_published_deadline_idx on public.scholarships (published, application_deadline);
create index scholarships_country_idx on public.scholarships (country_id) where published;
create index scholarships_featured_idx on public.scholarships (featured) where published;
create index scholarships_funding_idx on public.scholarships (funding_type) where published;
create index scholarships_status_idx on public.scholarships (status) where published;
create index scholarships_degree_idx on public.scholarships using gin (degree_levels);
create index scholarships_fields_idx on public.scholarships using gin (fields_of_study);
create index scholarships_search_idx on public.scholarships
  using gin (to_tsvector('english', title || ' ' || coalesce(description, '')));

create table public.scholarship_sources (
  id uuid primary key default gen_random_uuid(),
  scholarship_id uuid not null references public.scholarships(id) on delete cascade,
  title text not null,
  url text not null check (url ~ '^https://'),
  source_type text not null default 'official'
    check (source_type in ('official','provider','university','government','other')),
  accessed_at date,
  notes text,
  created_at timestamptz not null default now(),
  unique (scholarship_id, url)
);
create table public.scholarship_eligibility (
  id uuid primary key default gen_random_uuid(),
  scholarship_id uuid not null references public.scholarships(id) on delete cascade,
  category text not null,           -- e.g. nationality, education, language, age
  requirement text not null,
  is_mandatory boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);
create index scholarship_sources_scholarship_idx on public.scholarship_sources (scholarship_id);
create index scholarship_eligibility_scholarship_idx on public.scholarship_eligibility (scholarship_id, sort_order);

-- ---------- updated_at trigger ----------
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
create trigger countries_updated before update on public.countries
  for each row execute function public.set_updated_at();
create trigger providers_updated before update on public.providers
  for each row execute function public.set_updated_at();
create trigger universities_updated before update on public.universities
  for each row execute function public.set_updated_at();
create trigger scholarships_updated before update on public.scholarships
  for each row execute function public.set_updated_at();

-- ---------- Row Level Security ----------
alter table public.countries enable row level security;
alter table public.providers enable row level security;
alter table public.universities enable row level security;
alter table public.scholarships enable row level security;
alter table public.scholarship_sources enable row level security;
alter table public.scholarship_eligibility enable row level security;

create or replace function public.is_admin() returns boolean
language sql stable as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)
$$;

-- Public read: reference data
create policy "public read countries" on public.countries for select using (true);
create policy "public read providers" on public.providers for select using (true);
create policy "public read universities" on public.universities for select using (true);
-- Public read: PUBLISHED scholarships only
create policy "public read published scholarships" on public.scholarships
  for select using (published = true);
create policy "public read sources of published" on public.scholarship_sources
  for select using (exists (select 1 from public.scholarships s
    where s.id = scholarship_id and s.published = true));
create policy "public read eligibility of published" on public.scholarship_eligibility
  for select using (exists (select 1 from public.scholarships s
    where s.id = scholarship_id and s.published = true));
-- Admin full access (authenticated + app_metadata.role='admin'); no public writes
create policy "admin all countries" on public.countries for all
  using (public.is_admin()) with check (public.is_admin());
create policy "admin all providers" on public.providers for all
  using (public.is_admin()) with check (public.is_admin());
create policy "admin all universities" on public.universities for all
  using (public.is_admin()) with check (public.is_admin());
create policy "admin all scholarships" on public.scholarships for all
  using (public.is_admin()) with check (public.is_admin());
create policy "admin all sources" on public.scholarship_sources for all
  using (public.is_admin()) with check (public.is_admin());
create policy "admin all eligibility" on public.scholarship_eligibility for all
  using (public.is_admin()) with check (public.is_admin());
