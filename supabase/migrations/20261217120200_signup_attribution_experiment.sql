-- Waitlist: experiment, consent and internal-traffic fields on each signup (no personal data)
-- Not applied yet. Apply manually in the Supabase SQL Editor, then replace this line with
-- "-- Applied manually in Supabase SQL Editor on YYYY-MM-DD".
--
-- visitor_id, experiment_id and variant are null when the visitor did not accept analytics
-- cookies. utm_*, referrer (domain only since this change) and landing_path already exist.

alter table public.signup_attribution
  add column if not exists visitor_id        uuid,
  add column if not exists experiment_id     text,
  add column if not exists variant           text,
  add column if not exists consent_analytics boolean,
  add column if not exists is_internal       boolean not null default false;

-- Same as 20261209120000_waitlist_first_accessory.sql, plus the five new columns
create or replace function public.join_waitlist(p jsonb)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare v_id uuid;
begin
  insert into waitlist_signups (email, country, child_age, main_use, first_accessory, language)
  values (p->>'email', p->>'country', p->>'child_age', p->>'main_use', p->>'first_accessory',
    p->>'language')
  returning id into v_id;

  insert into signup_attribution (signup_id, utm_source, utm_medium, utm_campaign,
    utm_content, utm_term, referrer, landing_path, hero_variant, ga_client_id, ga_session_id,
    visitor_id, experiment_id, variant, consent_analytics, is_internal)
  values (v_id, p->>'utm_source', p->>'utm_medium', p->>'utm_campaign',
    p->>'utm_content', p->>'utm_term', p->>'referrer', p->>'landing_path',
    p->>'hero_variant', p->>'ga_client_id', p->>'ga_session_id',
    (p->>'visitor_id')::uuid, p->>'experiment_id', p->>'variant',
    (p->>'consent_analytics')::boolean, coalesce((p->>'is_internal')::boolean, false));

  insert into consent_log (signup_id, consent_type, granted, policy_version)
  values (v_id, 'waitlist_email', true, coalesce(p->>'policy_version', 'v0'));

  return v_id;
end $$;

revoke execute on function public.join_waitlist(jsonb) from public, anon, authenticated;
grant  execute on function public.join_waitlist(jsonb) to service_role;
