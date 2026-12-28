-- Shows that every check in analytics.v_data_quality can fail, with synthetic rows.
-- SCRATCH DATABASE ONLY (local Supabase or Postgres with all migrations applied), never
-- production: it drops constraints. It stops if the tables hold any row, and rolls back at the end.
--   psql "$SCRATCH_DATABASE_URL" -f supabase/checks/test_data_quality.sql
\set ON_ERROR_STOP on
begin;

do $$
begin
  if exists (select 1 from public.waitlist_signups) or exists (select 1 from public.ab_exposures)
    or exists (select 1 from public.cookie_consent_log) then
    raise exception 'The tables are not empty. Run this on a scratch database only.';
  end if;
end $$;

alter table public.ab_exposures drop constraint ab_exposures_visitor_id_experiment_id_key;

create function pg_temp.signup(p jsonb, at timestamptz default now()) returns void
language plpgsql as $$
declare v_id uuid;
begin
  v_id := public.join_waitlist(
    jsonb_build_object('email', gen_random_uuid() || '@example.com', 'country', 'ES', 'language', 'en') || p);
  update public.waitlist_signups set created_at = at where id = v_id;
end $$;

create function pg_temp.expose(visitor text, variant text, at timestamptz default now(),
  first_seen timestamptz default null, device text default 'mobile', path text default '/en',
  internal boolean default false, experiment text default 'soft_launch_aa_v1') returns void
language sql as $$
  insert into public.ab_exposures
    (visitor_id, experiment_id, variant, exposed_at, first_seen_at, lang, device_type, landing_path, is_internal)
  values (visitor::uuid, experiment, variant, at, coalesce(first_seen, at), 'en', device, path, internal)
$$;

-- Compares the checks that fail with the expected ones, then clears the rows
create function pg_temp.expect_fails(scenario text, expected text[]) returns text
language plpgsql as $$
declare actual text[];
begin
  if (select count(*) <> 10 or count(distinct check_name) <> 10 from analytics.v_data_quality) then
    raise exception '%: expected one row for each of the 10 checks', scenario;
  end if;
  select coalesce(array_agg(check_name order by check_name), '{}') into actual
  from analytics.v_data_quality where status = 'fail';
  if actual is distinct from (select coalesce(array_agg(x order by x), '{}') from unnest(expected) x) then
    raise exception '%: expected %, got %', scenario, expected, actual;
  end if;
  delete from public.waitlist_signups;
  delete from public.ab_exposures;
  delete from public.cookie_consent_log;
  return 'ok: ' || scenario;
end $$;

\set v1 '''11111111-1111-4111-8111-111111111111'''
\set v2 '''00000000-0000-4000-8000-000000000000'''
\set enrolled '''{"visitor_id":"11111111-1111-4111-8111-111111111111","experiment_id":"soft_launch_aa_v1","variant":"A1","consent_analytics":true}'''

-- No false alarms
select pg_temp.expose(:v1, 'A1'), pg_temp.expose(:v2, 'B', experiment => 'hero_message_v1'),
  pg_temp.signup(:enrolled), pg_temp.signup('{"consent_analytics":false}') \g /dev/null
select pg_temp.expect_fails('clean data', '{}');

select pg_temp.expose(:v2, 'A2'), pg_temp.signup(:enrolled),
  pg_temp.expose(:v1, 'A1', at => '2026-12-20 12:00+01') \g /dev/null
select pg_temp.expect_fails('enrolled before the start, signed up after', '{}');

select pg_temp.expose(:v2, 'A2'), pg_temp.expose(:v1, 'zz', at => '2026-12-22 09:59:59 Europe/Madrid'),
  pg_temp.signup(:enrolled, '2026-12-22 09:59:59 Europe/Madrid') \g /dev/null
select pg_temp.expect_fails('faults before the start are ignored', '{}');

-- Each check fails on its own fault
select pg_temp.expose(:v1, 'B') \g /dev/null
select pg_temp.expect_fails('variant of another experiment', '{variant_not_allowed}');

select pg_temp.expose(:v1, 'A1', at => '2026-12-22 10:00 Europe/Madrid', experiment => 'unknown'),
  pg_temp.expose(:v2, 'A2') \g /dev/null
select pg_temp.expect_fails('unknown experiment, exactly at the start', '{variant_not_allowed}');

select pg_temp.expose(:v2, 'A2'), pg_temp.signup(:enrolled) \g /dev/null
select pg_temp.expect_fails('signup without exposure', '{signup_without_exposure}');

select pg_temp.expose(:v1, 'A2'), pg_temp.signup(:enrolled) \g /dev/null
select pg_temp.expect_fails('variant differs', '{signup_variant_differs_from_exposure}');

select pg_temp.expose(:v1, 'A1'),
  pg_temp.signup(:enrolled::jsonb || '{"consent_analytics":false}') \g /dev/null
select pg_temp.expect_fails('visitor ID without consent', '{visitor_id_without_consent}');

select pg_temp.expose(:v1, 'A1'), pg_temp.expose(:v1, 'A1') \g /dev/null
select pg_temp.expect_fails('duplicate exposure', '{duplicate_exposure}');

select pg_temp.expose(:v1, 'A1'), pg_temp.signup('{"consent_analytics":true}') \g /dev/null
select pg_temp.expect_fails('consent without visitor ID', '{consent_without_visitor_id}');

select pg_temp.expose(:v1, 'A1', path => '/en?qa=1') \g /dev/null
select pg_temp.expect_fails('query string in landing_path', '{landing_path_with_query}');

select pg_temp.expose(:v1, 'A1', device => null) \g /dev/null
select pg_temp.expect_fails('missing device', '{exposure_missing_lang_or_device}');

select pg_temp.expose(:v1, 'A1', first_seen => now() + interval '61 minutes') \g /dev/null
select pg_temp.expect_fails('client clock ahead', '{first_seen_after_exposure}');

select pg_temp.expose(:v1, 'A1', internal => true) \g /dev/null
select pg_temp.expect_fails('only internal exposures', '{no_recent_exposure}');

select pg_temp.expect_fails('no data at all', '{no_recent_exposure}');

rollback;
