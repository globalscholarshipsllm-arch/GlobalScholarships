-- GLOBAL SCHOLARSHIPS — deadline priority fix (run AFTER 202612090003)
--
-- Bug: public.effective_status() computed the closing-soon window from
--   coalesce(p_deadline, (p_deadline_at at time zone 'utc')::date)
-- which gives the date-only field priority over the exact cutoff,
-- contradicting lib/status.ts (effectiveDeadlineMs / daysUntilDeadline),
-- where application_deadline_at always wins when present.
--
-- Fix: coalesce((p_deadline_at at time zone 'utc')::date, p_deadline).
-- Deadline sorting already used the correct priority
-- (coalesce(application_deadline_at, end-of-date)); search filters and
-- homepage statistics call effective_status(), so they are corrected
-- transitively by this replacement. Same signature: existing grants,
-- the verification-queue view, and RPC callers are unaffected.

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
                and coalesce(p_deadline_type, '') in ('rolling','varies_by_program','annual')
           then 'open' else 'awaiting_confirmation' end
    -- Exact cutoff takes priority over the date-only field (matches TS).
    when coalesce((p_deadline_at at time zone 'utc')::date, p_deadline)
             - (p_now at time zone 'utc')::date <= 30 then 'closing_soon'
    else 'open'
  end
$$;
