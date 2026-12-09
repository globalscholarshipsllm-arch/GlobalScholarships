-- GLOBAL SCHOLARSHIPS — validation hardening (run AFTER 202612090004)
-- Reversible: drop trigger scholarships_validate on public.scholarships;
--             drop function public.validate_scholarship();
--
-- Enforces at write time (all roles, including admin):
--  * deadline_timezone, when set, is a real IANA timezone name
--  * last_verified_at is never in the future (1 day clock-skew allowance)
--  * a published scholarship's official_url is https
-- Existing publication guards (provider, official source, verified date)
-- from migration 002 remain in force. No applied migration is modified.

create or replace function public.validate_scholarship()
returns trigger language plpgsql set search_path = '' as $$
begin
  if new.deadline_timezone is not null
     and not exists (select 1 from pg_catalog.pg_timezone_names
                     where name = new.deadline_timezone) then
    raise exception 'deadline_timezone % is not a valid IANA timezone', new.deadline_timezone;
  end if;
  if new.last_verified_at is not null
     and new.last_verified_at > now() + interval '1 day' then
    raise exception 'last_verified_at cannot be in the future';
  end if;
  if new.published and new.official_url !~ '^https://[^[:space:]]+\.[^[:space:]]+' then
    raise exception 'published scholarship official_url must be an https URL';
  end if;
  return new;
end $$;

drop trigger if exists scholarships_validate on public.scholarships;
create trigger scholarships_validate
  before insert or update on public.scholarships
  for each row execute function public.validate_scholarship();
