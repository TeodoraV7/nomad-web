-- Read-only login role for the automated export to BigQuery (job in the analysis repo)
-- NOT APPLIED YET. When applied, replace this line with:
-- Applied manually in Supabase SQL Editor on YYYY-MM-DD
--
-- analytics_exporter can read the views in schema "analytics" and nothing else. The role has no
-- password here, so it cannot log in until one is set by hand (docs/00_data_architecture.md §4).
-- Verify afterwards with supabase/checks/verify_analytics_exporter.sql.

do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'analytics_exporter') then
    create role analytics_exporter;
  end if;
end $$;

alter role analytics_exporter with login noinherit connection limit 3;

-- Defaults applied at login. A session can change them, so they guard against mistakes; the real
-- protection is that the role has no privileges beyond the grants below.
alter role analytics_exporter set default_transaction_read_only = on;
alter role analytics_exporter set statement_timeout = '30s';

-- Postgres 16+ does not let the creator of a role switch to it without this. Needed by the
-- verification script (set role); it gives analytics_exporter nothing.
grant analytics_exporter to postgres with set true, inherit false;

-- The views become security definer: they read the tables as their owner (postgres). With
-- security_invoker the exporter itself would need select on waitlist_signups.email, which
-- is_duplicate_email uses. The consequence: the views bypass RLS, so every column added to them is
-- readable by the exporter. Never add email or other personal data to a view in this schema.
alter view analytics.v_waitlist  set (security_invoker = false);
alter view analytics.v_exposures set (security_invoker = false);
alter view analytics.v_consent   set (security_invoker = false);

-- Views are granted by name, so a new view is not readable until its migration grants it.
grant usage on schema analytics to analytics_exporter;
grant select on analytics.v_waitlist, analytics.v_exposures, analytics.v_consent
  to analytics_exporter;

-- Unchanged, repeated on purpose now that the views no longer rely on RLS
revoke all on schema analytics from public, anon, authenticated;
revoke all on all tables in schema analytics from public, anon, authenticated;
