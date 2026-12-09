-- Waitlist: which accessory the person wants us to make first (optional form field)
-- NOT APPLIED YET. Run it in the Supabase SQL Editor before merging the code that sends
-- first_accessory, then replace this line with:
-- Applied manually in Supabase SQL Editor on YYYY-MM-DD
--
-- Allowed values (no CHECK, like child_age and main_use) live in src/config/site.ts:
-- backpack · bag · strap_pouch · toddler_hat · other. null = no answer.

alter table public.waitlist_signups add column if not exists first_accessory text;

-- Same as 20260929_init_waitlist.sql, plus first_accessory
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
