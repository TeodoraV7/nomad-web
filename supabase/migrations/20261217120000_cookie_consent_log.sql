-- Cookie banner decisions (soft launch). Anonymous: no visitor ID, no signup link.
-- Not applied yet. Apply manually in the Supabase SQL Editor, then replace this line with
-- "-- Applied manually in Supabase SQL Editor on YYYY-MM-DD".
--
-- Kept apart from consent_log, which is the GDPR proof of waitlist consent (signup_id NOT NULL).
-- Written only by the logCookieConsent server function (service_role); RLS on, no policies.

create table if not exists public.cookie_consent_log (
  id           bigint generated always as identity primary key,
  decision     text not null check (decision in ('accept', 'reject')),
  lang         text,
  landing_path text,
  is_internal  boolean not null default false,
  created_at   timestamptz not null default now()
);

alter table public.cookie_consent_log enable row level security;

revoke all on table public.cookie_consent_log from public, anon, authenticated;
grant insert on table public.cookie_consent_log to service_role;
