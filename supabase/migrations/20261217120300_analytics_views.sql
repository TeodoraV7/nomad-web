-- Analytics views for the CSV export to BigQuery. Email never leaves Supabase.
-- Not applied yet. Apply manually in the Supabase SQL Editor, then replace this line with
-- "-- Applied manually in Supabase SQL Editor on YYYY-MM-DD".
--
-- Schema "analytics" is not in the API's exposed schemas, and anon / authenticated get no
-- access. security_invoker makes the views respect the RLS of the tables underneath, so even if
-- the schema were exposed by mistake, the API roles would read nothing.
-- Apply after 20261217120000, 20261217120100 and 20261217120200.

create schema if not exists analytics;
revoke all on schema analytics from public, anon, authenticated;

-- Every waitlist column except email, plus its attribution row.
-- is_duplicate_email is always false while waitlist_signups.email is UNIQUE (duplicates are
-- rejected at signup); it is kept so the export matches the analysis repo's contract.
create or replace view analytics.v_waitlist with (security_invoker = true) as
select
  s.id,
  s.country,
  s.child_age,
  s.main_use,
  s.first_accessory,
  s.language,
  s.status,
  s.confirmed_at,
  s.unsubscribed_at,
  s.created_at,
  a.utm_source,
  a.utm_medium,
  a.utm_campaign,
  a.utm_content,
  a.utm_term,
  a.referrer,
  a.landing_path,
  a.hero_variant,
  a.visitor_id,
  a.experiment_id,
  a.variant,
  a.consent_analytics,
  a.is_internal,
  a.ga_client_id,
  a.ga_session_id,
  row_number() over (partition by lower(trim(s.email::text)) order by s.created_at) > 1
    as is_duplicate_email
from public.waitlist_signups s
left join public.signup_attribution a on a.signup_id = s.id;

create or replace view analytics.v_exposures with (security_invoker = true) as
select * from public.ab_exposures;

create or replace view analytics.v_consent with (security_invoker = true) as
select * from public.cookie_consent_log;

revoke all on all tables in schema analytics from public, anon, authenticated;
