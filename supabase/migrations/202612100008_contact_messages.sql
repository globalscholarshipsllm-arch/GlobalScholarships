-- GLOBAL SCHOLARSHIPS — contact form messages (run AFTER 202612100007)
--
-- The owner chose a contact form instead of a public email address.
-- Messages submitted through /contact are stored here for the owner to
-- review in the Supabase dashboard. Privacy model:
--   * anon (public website visitors): INSERT only, subject to the length /
--     format checks below. No select/update/delete — submitters can never
--     read anyone's messages, including their own.
--   * authenticated non-admin: no access at all.
--   * admin (app_metadata.role = 'admin', via public.is_admin()): full
--     access to review and delete messages.
--   * service_role: full access for trusted server tooling only.
-- The API route additionally validates input, applies a honeypot +
-- minimum-fill-time check and a best-effort per-IP rate limit; these
-- database checks are the last line of defence, not the only one.

create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 100),
  email text not null check (
    char_length(email) <= 254
    and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  ),
  subject text not null check (char_length(btrim(subject)) between 3 and 150),
  message text not null check (char_length(btrim(message)) between 10 and 5000),
  created_at timestamptz not null default now()
);
create index contact_messages_created_idx
  on public.contact_messages (created_at desc);

alter table public.contact_messages enable row level security;

-- Public visitors may submit a message, nothing more.
create policy "anon insert contact messages" on public.contact_messages
  for insert to anon
  with check (
    char_length(btrim(name)) between 2 and 100
    and char_length(email) <= 254
    and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
    and char_length(btrim(subject)) between 3 and 150
    and char_length(btrim(message)) between 10 and 5000
  );

-- Owner/admin review and deletion.
create policy "admin all contact messages" on public.contact_messages
  for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Grants (see migration 006: SQL-Editor-created tables need explicit
-- grants for the Data API roles; RLS above decides row access).
grant insert on public.contact_messages to anon;
grant select, insert, update, delete on public.contact_messages to authenticated;
grant all on public.contact_messages to service_role;
