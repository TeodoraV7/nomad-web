-- Verifies the analytics_exporter role. Run as postgres in the Supabase SQL Editor after applying
-- 20261223150000_analytics_exporter_role.sql, and after any later change to schema "analytics".
-- Every row must say pass. It changes no data.
--
-- "set role" does not apply the role's login settings, so default_transaction_read_only and
-- statement_timeout are read from the catalog here. Check them once with a real login.

drop table if exists pg_temp.exporter_checks;
create temp table exporter_checks (n int generated always as identity, check_name text, ok boolean, detail text);

do $$
declare
  r record;
  got bigint;
  want bigint;
  unreadable text := '';
begin
  -- 1. Each view returns every row of the table under it
  for r in
    select * from (values
      ('v_waitlist', 'waitlist_signups'),
      ('v_exposures', 'ab_exposures'),
      ('v_consent', 'cookie_consent_log')) as v (view_name, table_name)
  loop
    execute format('select count(*) from public.%I', r.table_name) into want;
    begin
      set local role analytics_exporter;
      execute format('select count(*) from analytics.%I', r.view_name) into got;
      reset role;
    exception when others then
      got := null;
    end;
    insert into exporter_checks (check_name, ok, detail)
    values (r.view_name || ' row count matches ' || r.table_name, got is not distinct from want,
      format('view %s, table %s', coalesce(got::text, 'not readable'), want));
  end loop;

  -- 2. Every other view in the schema is readable too
  for r in
    select c.relname from pg_class c
    where c.relnamespace = 'analytics'::regnamespace and c.relkind in ('v', 'm')
  loop
    begin
      set local role analytics_exporter;
      execute format('select 1 from analytics.%I limit 1', r.relname);
      reset role;
    exception when others then
      unreadable := unreadable || r.relname || ' ';
    end;
  end loop;
  insert into exporter_checks (check_name, ok, detail)
  values ('all analytics views are readable', unreadable = '', nullif(unreadable, ''));

  -- 3. No other privilege on any table or view, whole tables and single columns. Read from the
  --    catalog: trying statements can miss a grant (an update without select fails anyway).
  insert into exporter_checks (check_name, ok, detail)
  select 'no other select, insert, update or delete', count(*) = 0,
    string_agg(p.priv || ' on ' || n.nspname || '.' || c.relname, ', ')
  from pg_class c
  join pg_namespace n on n.oid = c.relnamespace
  cross join unnest(array['select', 'insert', 'update', 'delete', 'truncate']) as p (priv)
  where c.relkind in ('r', 'p', 'v', 'm', 'f')
    and n.nspname not in ('pg_catalog', 'information_schema') and n.nspname not like 'pg\_%'
    and has_schema_privilege('analytics_exporter', n.oid, 'usage')
    and (has_table_privilege('analytics_exporter', c.oid, p.priv)
      or (p.priv in ('select', 'insert', 'update')
        and has_any_column_privilege('analytics_exporter', c.oid, p.priv)))
    and not (n.nspname = 'analytics' and p.priv = 'select');

  -- 4. No view has an email column, and no value in a view looks like an email
  --    (for example an address pasted into a utm parameter)
  insert into exporter_checks (check_name, ok, detail)
  select 'no email column in schema analytics', count(*) = 0,
    string_agg(c.relname || '.' || a.attname, ', ')
  from pg_class c join pg_attribute a on a.attrelid = c.oid and a.attnum > 0
  where c.relnamespace = 'analytics'::regnamespace
    and (a.attname ilike '%email%' or a.atttypid::regtype::text ilike '%citext')
    and not (a.attname = 'is_duplicate_email' and a.atttypid = 'boolean'::regtype);

  for r in
    select c.relname from pg_class c
    where c.relnamespace = 'analytics'::regnamespace and c.relkind in ('v', 'm')
  loop
    execute format('select count(*) from analytics.%I v where v::text like %L', r.relname, '%@%')
      into got;
    insert into exporter_checks (check_name, ok, detail)
    values ('no "@" in any value of ' || r.relname, got = 0, got || ' rows');
  end loop;
end $$;

-- 5. Role attributes and settings
insert into exporter_checks (check_name, ok, detail)
select 'role has no special attributes',
  not (rolsuper or rolbypassrls or rolcreaterole or rolcreatedb or rolreplication), null
from pg_roles where rolname = 'analytics_exporter';

insert into exporter_checks (check_name, ok, detail)
select 'role is a member of no other role', count(*) = 0, string_agg(roleid::regrole::text, ', ')
from pg_auth_members where member = 'analytics_exporter'::regrole;

insert into exporter_checks (check_name, ok, detail)
select 'read-only, 30 s timeout, 3 connections',
  coalesce(rolconfig @> array['default_transaction_read_only=on', 'statement_timeout=30s'], false)
    and rolconnlimit = 3,
  array_to_string(rolconfig, ', ') || ', connections ' || rolconnlimit
from pg_roles where rolname = 'analytics_exporter';

-- 6. The API roles still have no access to the schema or its views
insert into exporter_checks (check_name, ok, detail)
select 'no access to analytics for ' || api.rolname,
  not has_schema_privilege(api.oid, 'analytics', 'usage')
    and not exists (
      select 1 from pg_class c
      where c.relnamespace = 'analytics'::regnamespace
        and has_table_privilege(api.oid, c.oid, 'select, insert, update, delete')),
  null
from pg_roles api where api.rolname in ('anon', 'authenticated');

select check_name, case when ok then 'pass' else 'FAIL' end as result, detail
from exporter_checks order by ok, n;
