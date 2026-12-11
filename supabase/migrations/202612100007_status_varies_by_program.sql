-- GLOBAL SCHOLARSHIPS — status correction (run AFTER 202612090006)
--
-- Phase 1.4.1 defect: Erasmus Mundus Joint Masters displayed "Open" while
-- its deadline was "not confirmed". public.effective_status() treated a
-- missing deadline with deadline_type 'varies_by_program' (or 'annual') as
-- proof of an active application window. It is not: those types only say
-- there is no single programme-wide date. Mirroring lib/status.ts, only
-- genuinely rolling admissions stay open without a concrete deadline;
-- varies_by_program/annual without a deadline now resolve to
-- 'awaiting_confirmation'. Same signature: grants, the verification-queue
-- view, search and stats RPCs are corrected transitively. No applied
-- migration is modified.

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
    when p_deadline is null and p_deadline_at is null then
      case when p_status <> 'closing_soon'
                and coalesce(p_deadline_type, '') = 'rolling'
           then 'open' else 'awaiting_confirmation' end
    -- Exact cutoff takes priority over the date-only field (matches TS).
    when coalesce((p_deadline_at at time zone 'utc')::date, p_deadline)
             - (p_now at time zone 'utc')::date <= 30 then 'closing_soon'
    else 'open'
  end
$$;
