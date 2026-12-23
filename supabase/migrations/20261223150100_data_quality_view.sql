-- Data quality checks on the collected data: select * from analytics.v_data_quality;
-- NOT APPLIED YET. When applied, replace this line with:
-- Applied manually in Supabase SQL Editor on YYYY-MM-DD
--
-- One row per check, for the SQL Editor and for the export job in the analysis repo, which fails
-- on any critical fail. The view counts faulty rows only. It never reports outcomes (signups or
-- signup rates, overall or per variant), so it can be read during a test.
--
-- Covers rows from the start of the soft launch on, internal ones included (they go through the
-- same code), except in the freshness check. Every threshold is in "params".
-- Apply after 20261223150000_analytics_exporter_role.sql.

create or replace view analytics.v_data_quality with (security_invoker = false) as
with params as (
  select
    timestamptz '2026-12-22 10:00 Europe/Madrid' as since, -- soft launch start
    interval '24 hours' as max_exposure_gap,
    interval '1 hour' as max_clock_skew
),
-- Add a row per variant here when a new experiment starts (src/experiments/config.ts)
allowed (experiment_id, variant) as (
  values
    ('soft_launch_aa_v1', 'A1'),
    ('soft_launch_aa_v1', 'A2'),
    ('hero_message_v1', 'A'),
    ('hero_message_v1', 'B')
),
signups as (
  select w.id, w.visitor_id, w.experiment_id, w.variant, w.consent_analytics, w.landing_path
  from analytics.v_waitlist w, params
  where w.created_at >= params.since
),
exposures as (
  select e.*
  from analytics.v_exposures e, params
  where e.exposed_at >= params.since
),
fault_counts (n, check_name, severity, faults, note) as (
  select 1, 'variant_not_allowed', 'critical',
    (select count(*)
     from (select experiment_id, variant from exposures
           union all
           select experiment_id, variant from signups
           where experiment_id is not null or variant is not null) r
     where not exists (
       select 1 from allowed a
       where a.experiment_id = r.experiment_id and a.variant = r.variant)),
    'Exposures and signups whose variant is not allowed for their experiment. A new experiment must be added to this view.'

  union all
  -- All exposures, not only those since the start: a visitor enrolled earlier can sign up later
  select 2, 'signup_without_exposure', 'critical',
    (select count(*) from signups s
     where s.visitor_id is not null
       and not exists (
         select 1 from analytics.v_exposures e
         where e.visitor_id = s.visitor_id and e.experiment_id = s.experiment_id)),
    'Signups with a visitor ID and no exposure in the same experiment.'

  union all
  select 3, 'signup_variant_differs_from_exposure', 'critical',
    (select count(*) from signups s
     where exists (
       select 1 from analytics.v_exposures e
       where e.visitor_id = s.visitor_id and e.experiment_id = s.experiment_id
         and e.variant is distinct from s.variant)),
    'Signups whose variant is not the one the same visitor was exposed to.'

  union all
  select 4, 'visitor_id_without_consent', 'critical',
    (select count(*) from signups s
     where s.visitor_id is not null and s.consent_analytics is distinct from true),
    'Signups that store a visitor ID without analytics consent (privacy).'

  union all
  select 5, 'duplicate_exposure', 'critical',
    (select count(*) from (
       select 1 from exposures group by visitor_id, experiment_id having count(*) > 1) d),
    'Visitors with more than one exposure in an experiment. The unique constraint should prevent this.'

  union all
  select 6, 'consent_without_visitor_id', 'warning',
    (select count(*) from signups s
     where s.consent_analytics and s.visitor_id is null),
    'Signups with analytics consent and no visitor ID. A few are expected after an experiment switch: a tab opened before it still sends the old experiment, which the server drops.'

  union all
  select 7, 'landing_path_with_query', 'warning',
    (select count(*)
     from (select landing_path from exposures
           union all
           select landing_path from signups
           union all
           select c.landing_path from analytics.v_consent c, params
           where c.created_at >= params.since) r
     where r.landing_path like '%?%'),
    'Rows whose landing_path has a query string. Only the pathname should be stored.'

  union all
  select 8, 'exposure_missing_lang_or_device', 'warning',
    (select count(*) from exposures where lang is null or device_type is null),
    'Exposures without lang or device_type.'

  union all
  select 9, 'first_seen_after_exposure', 'warning',
    (select count(*) from exposures e, params
     where e.first_seen_at > e.exposed_at + params.max_clock_skew),
    'Exposures first seen more than 1 h after they were stored: the visitor''s clock is wrong.'
),
-- External traffic only, so a QA run does not hide a gap
freshness as (
  select max(e.exposed_at) filter (where not e.is_internal) as last_exposed_at from exposures e
)
select check_name, severity, status, observed, expected, note
from (
  select n, check_name, severity,
    case when faults = 0 then 'pass' else 'fail' end as status,
    faults::text as observed,
    '0' as expected,
    note
  from fault_counts

  union all
  select 10, 'no_recent_exposure', 'warning',
    case when f.last_exposed_at >= now() - p.max_exposure_gap then 'pass' else 'fail' end,
    coalesce(
      round(extract(epoch from now() - f.last_exposed_at) / 3600, 1) || ' h since the last one',
      'none since the start'),
    '<= ' || round(extract(epoch from p.max_exposure_gap) / 3600) || ' h',
    'No external exposure recently: a tracking fault, or simply no consenting visitors.'
  from freshness f, params p
) checks
order by n;

revoke all on analytics.v_data_quality from public, anon, authenticated;
grant select on analytics.v_data_quality to analytics_exporter;
