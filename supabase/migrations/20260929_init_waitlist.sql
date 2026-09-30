-- NOMAD waitlist schema
-- Applied manually in Supabase SQL Editor on 2026-09-29

create extension if not exists citext;

-- PII: only here
create table public.waitlist_signups (
  id              uuid primary key default gen_random_uuid(),
  email           citext not null unique,
  country         text not null,
  child_age       text,
  main_use        text,
  language        text not null,
  status          text not null default 'pending'
                  check (status in ('pending','confirmed','unsubscribed')),
  confirmed_at    timestamptz,
  unsubscribed_at timestamptz,
  created_at      timestamptz not null default now()
);

-- No PII: attribution, joinable with GA4
create table public.signup_attribution (
  signup_id     uuid primary key references public.waitlist_signups(id) on delete cascade,
  utm_source text, utm_medium text, utm_campaign text, utm_content text, utm_term text,
  referrer      text,
  landing_path  text,
  hero_variant  text,
  ga_client_id  text,
  ga_session_id text,
  created_at    timestamptz not null default now()
);

-- GDPR proof of consent
create table public.consent_log (
  id             uuid primary key default gen_random_uuid(),
  signup_id      uuid not null references public.waitlist_signups(id) on delete cascade,
  consent_type   text not null,
  granted        boolean not null,
  policy_version text not null,
  created_at     timestamptz not null default now()
);

-- RLS on, no policies: anon/authenticated have no access
alter table public.waitlist_signups   enable row level security;
alter table public.signup_attribution enable row level security;
alter table public.consent_log        enable row level security;

-- One function writes all three tables in a single transaction
create or replace function public.join_waitlist(p jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare v_id uuid;
begin
  insert into waitlist_signups (email, country, child_age, main_use, language)
  values (p->>'email', p->>'country', p->>'child_age', p->>'main_use', p->>'language')
  returning id into v_id;

  insert into signup_attribution (signup_id, utm_source, utm_medium, utm_campaign,
    utm_content, utm_term, referrer, landing_path, hero_variant, ga_client_id, ga_session_id)
  values (v_id, p->>'utm_source', p->>'utm_medium', p->>'utm_campaign',
    p->>'utm_content', p->>'utm_term', p->>'referrer', p->>'landing_path',
    p->>'hero_variant', p->>'ga_client_id', p->>'ga_session_id');

  insert into consent_log (signup_id, consent_type, granted, policy_version)
  values (v_id, 'waitlist_email', true, coalesce(p->>'policy_version', 'v0'));

  return v_id;
end $$;

revoke execute on function public.join_waitlist(jsonb) from public, anon, authenticated;
grant  execute on function public.join_waitlist(jsonb) to service_role;
