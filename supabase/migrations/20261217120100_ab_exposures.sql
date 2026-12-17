-- Experiment exposures (soft launch A/A test, later hero A/B tests). No personal data.
-- Not applied yet. Apply manually in the Supabase SQL Editor, then replace this line with
-- "-- Applied manually in Supabase SQL Editor on YYYY-MM-DD".
--
-- One row per visitor per experiment; the logExposure server function (service_role) inserts
-- with ON CONFLICT DO NOTHING. RLS on, no policies.

create table if not exists public.ab_exposures (
  id              bigint generated always as identity primary key,
  visitor_id      uuid not null,
  experiment_id   text not null,
  variant         text not null,
  first_seen_at   timestamptz,                       -- client value
  exposed_at      timestamptz not null default now(), -- server value
  lang            text,
  landing_path    text,
  utm_source      text,
  utm_medium      text,
  utm_campaign    text,
  referrer_domain text,
  device_type     text,                              -- mobile (< 768 px viewport) · desktop
  is_internal     boolean not null default false,
  unique (visitor_id, experiment_id)
);

alter table public.ab_exposures enable row level security;

revoke all on table public.ab_exposures from public, anon, authenticated;
grant select, insert on table public.ab_exposures to service_role;
