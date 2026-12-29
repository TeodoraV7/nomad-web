# Website Data Architecture

What data the Hip NOMAD website produces, where it lives, how it is protected, and how it is meant to
reach the analysis warehouse. The site is one of the sources described in
[`hip-sling-market-analysis/docs/00_data_architecture.md`](https://github.com/TeodoraV7/hip-sling-market-analysis/blob/main/docs/00_data_architecture.md),
and follows the same conventions and privacy rules. This document is the source of truth for the
website side: the operational database (Supabase) and the event contract (`dataLayer`).

**Status.** The waitlist and the `dataLayer` events are live. The soft launch tracking (December
2026, [`soft_launch_tracking_spec.md`](soft_launch_tracking_spec.md)) adds an analytics-only cookie
banner, a visitor ID and the A/A test `soft_launch_aa_v1`, exposures and cookie decisions in
Supabase, and GTM `GTM-5GCZSMR9` in the production build. Its migrations (`20261217*`) were applied
on 2026-12-17. GTM version "v1 – soft launch" was published and the GA4 internal-traffic filter
activated on 2026-12-21. Since 2026-12-21 the site is served on hipnomad.com and www.hipnomad.com;
the soft launch started on 2026-12-22 at 10:00 Europe/Madrid. The read-only access for the export
(`analytics_exporter`) and the data checks (`analytics.v_data_quality`) are live since 2026-12-23
(§4); the load into BigQuery itself is not running yet (§7). Rows from before the soft
launch include QA and peer review traffic, not all of it marked `is_internal`, so the analysis
should also filter by date.

---

## 1. Role in the validation project

The market-analysis survey is a **kill gate**: it can say stop, but not go. If it passes, the next
and cheaper test is this landing page, which measures **behaviour instead of stated preference**:

| Signal                                                 | Produced by                                  | Used for                                                                                                                                                                                    |
| ------------------------------------------------------ | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Waitlist signup (email opt-in at a small real cost)    | `waitlist_signups` + `consent_log`           | Revealed interest, by country, child age and main use                                                                                                                                       |
| Visit → signup conversion, by channel and hero variant | `signup_attribution` + GA4 events            | Channel quality, messaging test (Phase 6)                                                                                                                                                   |
| Cost per signup / CAC, once paid traffic runs          | UTM parameters + ad spend (outside the site) | Post-test kill criterion: median WTP below the full floor including CAC ([`01_hypotheses.md`](https://github.com/TeodoraV7/hip-sling-market-analysis/blob/main/docs/01_hypotheses.md) §4–5) |

It maps to **Phase 5 (Landing Page & Pre-Order Test)** and the infrastructure for **Phase 6 (A/B
Testing & Email Campaign)** in the analysis README. The site currently collects waitlist signups
only. There is **no pre-order or payment signal yet**.

---

## 2. Sources

| Source                 | Where it lives                        | PII                | Status                                                      |
| ---------------------- | ------------------------------------- | ------------------ | ----------------------------------------------------------- |
| Waitlist signups       | Supabase `public.waitlist_signups`    | **Yes** (email)    | live                                                        |
| Signup attribution     | Supabase `public.signup_attribution`  | No                 | live (`ga_*` columns always `null`)                         |
| Consent log (waitlist) | Supabase `public.consent_log`         | Linked to a signup | live                                                        |
| Behavioural events     | `window.dataLayer` → GTM → GA4        | No                 | live (GTM only in the production build, `build:cloudflare`) |
| Experiment exposures   | Supabase `public.ab_exposures`        | No (visitor ID)    | live (since 2026-12-17)                                     |
| Cookie decisions       | Supabase `public.cookie_consent_log`  | No                 | live (since 2026-12-17)                                     |
| Cookie choice          | Browser `localStorage` (`hn_consent`) | No                 | live                                                        |

Browser storage keys (`localStorage`):

| Key                      | Written                                     | Value                                                                     |
| ------------------------ | ------------------------------------------- | ------------------------------------------------------------------------- |
| `nomad_lang_v1`          | Always                                      | Last language                                                             |
| `hn_consent`             | On a cookie banner decision                 | `{ analytics: "granted" \| "denied", version: 1, ts }`                    |
| `hn_internal`            | `?qa=1` (removed by `?qa=0`)                | `"1"`: internal (QA) traffic                                              |
| `hn_visitor_id`          | Analytics consent (enrolment)               | `crypto.randomUUID()`, created once                                       |
| `hn_first_seen_at`       | Analytics consent (enrolment)               | ISO timestamp, created once                                               |
| `hn_exp_<experiment_id>` | Once the exposure row is stored in Supabase | The variant                                                               |
| `hn_first_touch`         | Analytics consent, once                     | `{ utm_*, referrer_domain, landing_path, lang, ts }` of the first landing |

Without analytics consent only `nomad_lang_v1`, `hn_consent` and (for QA) `hn_internal` are
written. Rejecting after accepting removes `hn_visitor_id`, `hn_first_seen_at`, `hn_exp_*`,
`hn_first_touch` and the `_ga*` cookies. The keys used before the soft launch (`nomad_consent_v1`,
`nomad_hero_variant_v1`, `nomad_attribution_v1` in `sessionStorage`) are removed on load.

---

## 3. Flow

```
WaitlistForm (browser)
  │  client validation, honeypot field "website"
  ▼
joinWaitlist  (src/lib/waitlist.functions.ts, TanStack server function, CSRF-protected)
  │  zod validation; honeypot filled → fake success, nothing stored
  ▼
supabaseAdmin.rpc("join_waitlist", { p })      service_role key, server only
  ▼
join_waitlist(p jsonb)  SECURITY DEFINER, one transaction
  ├─► waitlist_signups      (PII)
  ├─► signup_attribution    (no PII)
  └─► consent_log           (proof of consent)

CookieBanner ──► applyConsent (LandingContext)
  ├─► hn_consent + Consent Mode update
  ├─► logCookieConsent  (src/lib/tracking.functions.ts) ──► cookie_consent_log
  └─► accept: enrol (src/lib/experiment.ts) ──► logExposure ──► ab_exposures (once per visitor)

track()  (src/lib/analytics.ts) ──► window.dataLayer ──► GTM (production build) ──► GA4 ──► BigQuery export (planned)
```

`logCookieConsent` and `logExposure` are server functions like `joinWaitlist`: zod validation,
then an insert with the service role key. The browser never talks to these tables directly.

---

## 4. Supabase schema

Source of truth: [`supabase/migrations/`](../supabase/migrations), applied manually in the Supabase
SQL Editor until the CLI is linked:

| Migration                                          | Change                                                                                     | Applied    |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------ | ---------- |
| `20260929_init_waitlist.sql`                       | Three tables, RLS, `join_waitlist`                                                         | 2026-09-29 |
| `20261209120000_waitlist_first_accessory.sql`      | `waitlist_signups.first_accessory`, `join_waitlist` stores it                              | 2026-12-09 |
| `20261217120000_cookie_consent_log.sql`            | `cookie_consent_log` (cookie banner decisions)                                             | 2026-12-17 |
| `20261217120100_ab_exposures.sql`                  | `ab_exposures` (experiment exposures)                                                      | 2026-12-17 |
| `20261217120200_signup_attribution_experiment.sql` | Experiment, consent and internal flag on `signup_attribution`; `join_waitlist` stores them | 2026-12-17 |
| `20261217120300_analytics_views.sql`               | Schema `analytics`: `v_waitlist`, `v_exposures`, `v_consent`                               | 2026-12-17 |
| `20261223150000_analytics_exporter_role.sql`       | Role `analytics_exporter`; `analytics` views become security definer                       | 2026-12-23 |
| `20261223150100_data_quality_view.sql`             | `analytics.v_data_quality`                                                                 | 2026-12-23 |

### Access

- **RLS is enabled on every table and there are no policies.** `anon` and `authenticated` have no
  access. The browser client cannot read or write waitlist data.
- The only write paths are server functions using the service role key: `join_waitlist` (RPC;
  `EXECUTE` is revoked from `public`, `anon` and `authenticated` and granted only to
  `service_role`), and inserts into `ab_exposures` and `cookie_consent_log` (table privileges
  revoked from `anon` and `authenticated`).
- All three writes retry up to three times on PostgREST `PGRST303` ("JWT issued at future": clock
  skew between the Supabase gateway and PostgREST with `sb_secret_` keys; nothing is written, so a
  retry is safe). Seen in production on 2026-12-17; each retry logs a warning in Workers Logs.
- A duplicate email raises Postgres `23505`, which the server function maps to
  `{ ok: false, error: "duplicate" }` (a friendly message in the form).

### Exporter role (`analytics_exporter`)

A login role for the automated export job in the analysis repo. It can read the views in schema
`analytics` and nothing else: no table in `public`, no writes, no email. Read-only transactions, a
30 s statement timeout and a limit of 3 connections are set on the role; the first two are only
defaults that a session can change, so the protection is the missing privileges.

- **The views bypass RLS.** They are security definer (they read the tables as `postgres`), because
  with `security_invoker` the exporter would need `select` on `waitlist_signups.email`. Every column
  added to a view is therefore readable by the exporter: never add email or other personal data.
  Each new view needs its own `grant select` to the role.
- **Verify** after applying the migration and after every change to the schema: run
  [`verify_analytics_exporter.sql`](../supabase/checks/verify_analytics_exporter.sql) in the SQL
  Editor. Every row must say `pass`.
- **Password.** Set on 2026-12-28. It lives only in the owner's password manager and in the GitHub
  Actions secret `SUPABASE_EXPORTER_PASSWORD` of the analysis repo. To change it, generate a long
  random one, then either run
  [`scram_password_sql.py`](../scripts/scram_password_sql.py) and paste its SQL into the SQL Editor,
  or use `\password analytics_exporter` in `psql`, connected as `postgres`. Never write the plain
  password in `alter role … password`: DDL is logged, so it would stay in the Postgres logs.
- **Connection.** GitHub-hosted runners use IPv4, so the job connects through the Supavisor pooler
  in session mode: host from the dashboard (Connect → Session pooler), port `5432`, database
  `postgres`, user `analytics_exporter.<project_ref>`, `sslmode=require` or stricter.
- **Checked with that login** on 2026-12-28: `show default_transaction_read_only` returns `on`,
  `show statement_timeout` returns `30s`, the views are readable and `waitlist_signups` is not. Repeat
  it if the role changes (`set role` in the SQL Editor does not apply the two settings).
- **If the password may have leaked,** block the role and end its open sessions, then set a new
  password and allow login again:

  ```sql
  alter role analytics_exporter nologin;
  select pg_terminate_backend(pid) from pg_stat_activity where usename = 'analytics_exporter';
  -- after setting a new password:
  alter role analytics_exporter login;
  ```

### `waitlist_signups` — the only table with personal data

| Column            | Type                                    | Notes                                                                                                  |
| ----------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| `id`              | `uuid` PK                               | `gen_random_uuid()`                                                                                    |
| `email`           | `citext` NOT NULL UNIQUE                | Case-insensitive (`citext` extension)                                                                  |
| `country`         | `text` NOT NULL                         | ISO 3166-1 alpha-2 code or `OTHER` (`src/config/site.ts`)                                              |
| `child_age`       | `text`                                  | `under_1` · `1_2` · `2_3` · `3_4` · `4_plus`                                                           |
| `main_use`        | `text`                                  | `city` · `nature` · `travel` · `all`                                                                   |
| `first_accessory` | `text`                                  | Optional: `backpack` · `bag` · `strap_pouch` · `toddler_hat` · `other`; `null` = no answer             |
| `language`        | `text` NOT NULL                         | `en` · `es` · `sr`                                                                                     |
| `status`          | `text` NOT NULL, default `pending`      | CHECK `pending` · `confirmed` · `unsubscribed`. Reserved for double opt-in; currently always `pending` |
| `confirmed_at`    | `timestamptz`                           | Reserved for double opt-in                                                                             |
| `unsubscribed_at` | `timestamptz`                           | Reserved for double opt-in                                                                             |
| `created_at`      | `timestamptz` NOT NULL, default `now()` |                                                                                                        |

### `signup_attribution` — no personal data, joinable with GA4

| Column                                                                | Type                                                    | Notes                                                                 |
| --------------------------------------------------------------------- | ------------------------------------------------------- | --------------------------------------------------------------------- |
| `signup_id`                                                           | `uuid` PK, FK → `waitlist_signups.id` ON DELETE CASCADE | 1:1 with a signup                                                     |
| `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term` | `text`                                                  | First landing of the session, truncated to 200 characters             |
| `referrer`                                                            | `text`                                                  | Referrer **domain** of the first landing (full URL before 2026-12-17) |
| `landing_path`                                                        | `text`                                                  | Pathname of the first landing, no query string (since 2026-12-18)     |
| `hero_variant`                                                        | `text`                                                  | Hero copy shown: `a` (control) · `b`                                  |
| `visitor_id`                                                          | `uuid`                                                  | `hn_visitor_id`; `null` without analytics consent                     |
| `experiment_id`, `variant`                                            | `text`                                                  | e.g. `soft_launch_aa_v1` / `A1`; `null` without consent               |
| `consent_analytics`                                                   | `boolean`                                               | Analytics cookies accepted at signup                                  |
| `is_internal`                                                         | `boolean` NOT NULL, default `false`                     | `?qa=1` browser                                                       |
| `ga_client_id`, `ga_session_id`                                       | `text`                                                  | Always `null`: not filled from the GA4 cookie yet (§7, §9)            |
| `created_at`                                                          | `timestamptz` NOT NULL, default `now()`                 |                                                                       |

### `consent_log` — GDPR proof of consent

| Column           | Type                                                          | Notes                                                                                     |
| ---------------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `id`             | `uuid` PK                                                     | `gen_random_uuid()`                                                                       |
| `signup_id`      | `uuid` NOT NULL, FK → `waitlist_signups.id` ON DELETE CASCADE |                                                                                           |
| `consent_type`   | `text` NOT NULL                                               | Currently always `waitlist_email`                                                         |
| `granted`        | `boolean` NOT NULL                                            |                                                                                           |
| `policy_version` | `text` NOT NULL                                               | Sent by `waitlist.functions.ts` (currently `2026-09-v0`); the function falls back to `v0` |
| `created_at`     | `timestamptz` NOT NULL, default `now()`                       |                                                                                           |

### `join_waitlist(p jsonb) returns uuid`

`SECURITY DEFINER`, `search_path = public`. Reads `email`, `country`, `child_age`, `main_use`,
`first_accessory`, `language`, `utm_*`, `referrer`, `landing_path`, `hero_variant`, `ga_client_id`,
`ga_session_id`, `visitor_id`, `experiment_id`, `variant`, `consent_analytics`, `is_internal` and
`policy_version` from `p`, writes all three tables in one transaction and returns the new signup
`id`. Without analytics consent the server sends `visitor_id`, `experiment_id` and `variant` as
`null`, whatever the browser sent. It does the same when the enrolment does not match the active
experiment (another `experiment_id`, or a variant that `activeVariantFor()` does not give).

Before the RPC, `joinWaitlist` upserts the visitor's `ab_exposures` row for enrolled visitors (ON
CONFLICT (`visitor_id`, `experiment_id`) DO NOTHING), so every signup with a `visitor_id` has an
exposure even when the page's own exposure insert never landed. A failed upsert is logged and the
signup still completes.

### `ab_exposures` — one row per visitor per experiment, no personal data

| Column                                     | Type                                    | Notes                                    |
| ------------------------------------------ | --------------------------------------- | ---------------------------------------- |
| `id`                                       | `bigint` identity PK                    |                                          |
| `visitor_id`                               | `uuid` NOT NULL                         | `hn_visitor_id`                          |
| `experiment_id`, `variant`                 | `text` NOT NULL                         | Unique together with `visitor_id`        |
| `first_seen_at`                            | `timestamptz`                           | Client value                             |
| `exposed_at`                               | `timestamptz` NOT NULL, default `now()` | Server value                             |
| `lang`, `landing_path`                     | `text`                                  | `landing_path`: pathname only            |
| `utm_source`, `utm_medium`, `utm_campaign` | `text`                                  | First touch                              |
| `referrer_domain`                          | `text`                                  | Domain only                              |
| `device_type`                              | `text`                                  | `mobile` (viewport < 768 px) · `desktop` |
| `is_internal`                              | `boolean` NOT NULL, default `false`     |                                          |

The server recomputes the variant from `visitor_id` and rejects a mismatch, and inserts with ON
CONFLICT DO NOTHING. Written by `logExposure` after enrolment and, as a safety net, by
`joinWaitlist` at signup.

### `cookie_consent_log` — cookie banner decisions, anonymous

`id` (`bigint` identity), `decision` (`accept` · `reject`, CHECK), `lang`, `landing_path` (this page
load, pathname only), `is_internal`, `created_at`. One row per decision, including changes made
later in Cookie settings. No visitor ID, so the consent rate is decisions, not people. Not to be confused with
`consent_log`, the proof of waitlist consent.

### Schema `analytics` — export views

`v_waitlist` (every `waitlist_signups` column except `email`, joined with `signup_attribution`,
plus `is_duplicate_email`, always `false` while `email` is unique), `v_exposures` and `v_consent`
(plain selects). Security definer views (see Exporter role); the schema is not exposed through the API and `anon` /
`authenticated` have no access. These views are what gets loaded into BigQuery (§7).

### `analytics.v_data_quality` — checks on the collected data

`select * from analytics.v_data_quality;` returns one row per check: `check_name`, `severity`
(`critical` · `warning`), `status` (`pass` · `fail`), `observed`, `expected`, `note`. The export job
in the analysis repo reads the same view: it should load the data first and then fail on any
critical `fail`, because a faulty row stays in the table and would otherwise block every later load.

- Covers rows from the soft launch start, 2026-12-22 10:00 Europe/Madrid, internal ones included
  (except in `no_recent_exposure`). The start, the thresholds and the allowed variants are defined
  once, at the top of the view.
- It counts faulty rows and never reports outcomes (signups or signup rates), so it is safe to read
  during a test.
- **A new experiment** needs its variants in the view's `allowed` list (a new migration) before it
  goes live, or `variant_not_allowed` fails. `hero_message_v1` (`A` / `B`) is already there.
- `visitor_id_without_consent` assumes enrolment needs consent. Revisit it if decision D1 changes
  that.
- `consent_without_visitor_id` is a warning: `joinWaitlist` drops the visitor ID on purpose when a
  tab opened before an experiment switch sends the old experiment.
- Tests: [`test_data_quality.sql`](../supabase/checks/test_data_quality.sql), on a scratch database
  only.

### Schema rules

- Personal data (email, name, IP, phone…) goes **only** into `waitlist_signups`.
  `signup_attribution` stays free of it.
- Deleting a `waitlist_signups` row cascades to its attribution and consent rows (right to erasure).
- `country`, `child_age`, `main_use`, `first_accessory`, `variant` and `device_type` have no CHECK constraint. Allowed values
  are defined in `src/config/site.ts` and enforced by the zod schema.
- Column names follow the analysis conventions: `snake_case`, timestamps end in `_at`, booleans
  read as predicates (`is_`, `has_`).

---

## 5. Event contract (`dataLayer`)

Every event goes through `track()` and carries `experiment_id` (the active experiment),
`variant` (`null` while the visitor is not enrolled), `lang` (`en` · `es` · `sr`) and, for internal
traffic only, `traffic_type: "internal"`. Event names and parameters are `snake_case`. Never email
or other personal data. Adding or renaming an event is a contract change: update `AnalyticsEvent`
in `src/lib/analytics.ts`, this table, and the GTM tags.

| Event                 | Parameters                                                                                                                   | Fired when                                                                                                   |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `consent_granted`     | —                                                                                                                            | The visitor accepts analytics cookies                                                                        |
| `ab_exposure`         | —                                                                                                                            | After enrolment; once per page load for enrolled visitors                                                    |
| `cta_click`           | `cta_location` (`header` · `hero` · `how_it_works` · `pricing` · `accessories` · `sticky_mobile` · `footer`), `cta_text`     | A waitlist CTA is clicked                                                                                    |
| `section_view`        | `section_id` (`hero` · `everyday` · `how_it_works` · `solution` · `pricing` · `accessories` · `safety` · `faq` · `waitlist`) | Half of the section is visible (or, if taller than the screen, it fills half the screen), once per page view |
| `language_switch`     | `from_language`, `to_language`                                                                                               | The language switcher is used                                                                                |
| `faq_open`            | `question_id` (`age` · `put_on` · `price` · `launch` · `shipping` · `data`)                                                  | An FAQ item is opened                                                                                        |
| `waitlist_form_start` | `form_location` (`waitlist`)                                                                                                 | First interaction with the form                                                                              |
| `waitlist_submit`     | `form_location`, `country`, `child_age`, `main_use`, `first_accessory` (form value or `none`)                                | The server confirms the signup                                                                               |
| `waitlist_error`      | `error_type` (`validation_<field>` · `duplicate` · `invalid` · `server` · `network`)                                         | Validation or submission fails                                                                               |
| `share_click`         | `channel` (`whatsapp` · `copy_link`)                                                                                         | A share button on the success screen is used                                                                 |

The bootstrap script in `src/routes/__root.tsx` sets the Consent Mode defaults from `hn_consent`
(advertising storage always denied), pushes `{ traffic_type: "internal" }` for internal browsers
before GTM loads, and pushes `gtm_not_configured` when no GTM ID is set. A honeypot submission
returns success without storing anything, so `waitlist_submit` can slightly overcount real
signups. Supabase is the authoritative count.

On 2026-12-17 (soft launch tracking) the global parameters `language` and `hero_variant` became
`lang`, `experiment_id`, `variant` and `traffic_type`; `section_view` sends `section_id` instead of
`section_name`; `waitlist_signup` became `waitlist_submit` (plus `form_location`);
`waitlist_form_start` got `form_location`; `consent_update` was replaced by `consent_granted`; and
`ab_exposure` is new. GTM was not live before, so no GA4 history breaks.

`details` (the product details section with four detail photos) was added on 2026-12-11.
`use_cases` is still the use-case section, now as text cards without photos. Since the same day,
a section taller than the screen counts as viewed once it fills half the screen; before, tall
sections (`solution`, `details`) never fired on phones.

The survey-based page structure (December 2026, [`07_website_inputs.md`](07_website_inputs.md))
added these values: `section_view` `how_it_works` (new "How it works" section), `cta_location`
`how_it_works` (its CTA) and `sticky_mobile` (the CTA bar shown on phones below 768 px after the
hero), and `faq_open` `put_on` (new question "How fast is it to put on?"). The FAQ order changed
(age first), and the use-case section is now titled "Everyday moments" but still sends
`use_cases`. The `cta_text` of the pricing CTA changed from "Reserve my spot" to "Join the
waitlist".

On 2026-12-15 the five product sections were merged into two
([`07_website_inputs.md`](07_website_inputs.md) §3). "Everyday life with a toddler" replaces the
problem cards and the Everyday moments cards with one lifestyle pitch, which fires the new
`section_view` `everyday`; `problem` and `use_cases` no longer fire. How it works is the second
part of the same section and still fires `how_it_works`; its CTA keeps `cta_location`
`how_it_works`. `details` no longer fires: its photos are part of `solution` ("Hip NOMAD steps
in"), which carries the features as labels on the photos. On phones, rows of cards became horizontal swipe rows, so the
sections are much shorter and later sections are reached sooner in the scroll. Compare section
reach across this date with care.

**Checking it.** The tracking smoke test
([`scripts/tracking-smoke-test.ts`](../scripts/tracking-smoke-test.ts), `bun run test:tracking`)
checks consent, enrolment, the exposure and these events in a real browser. Run it by hand after any
deploy that touches tracking and before a new variant goes live; each run writes internal rows. The
published GTM container is versioned in [`gtm/`](gtm/README.md).

---

## 6. Attribution and experiments

- **Attribution** (`src/lib/attribution.ts`): the landing (UTMs, referrer domain, path without the
  query string) is read on every page load and kept in memory. With analytics consent the first
  touch is stored once in `hn_first_touch`. A signup carries the stored first touch, or this page
  load's landing without consent. Survey email traffic arrives with `?utm_source=survey&utm_medium=email`.
- **Internal traffic:** `?qa=1` sets `hn_internal`, `?qa=0` removes it. While set, every Supabase
  row gets `is_internal = true` and every `dataLayer` push gets `traffic_type: "internal"`.
- **Experiment** (`src/experiments/config.ts`, `src/lib/experiment.ts`): `ACTIVE_EXPERIMENT` is
  `soft_launch_aa_v1` with `A1` / `A2`, both rendering the current hero (`HERO_CONTENT_BY_VARIANT`).
  Only visitors with analytics consent are enrolled (`VITE_REQUIRE_CONSENT_FOR_EXPERIMENT`, default
  `true`); everyone else sees the control and nothing is stored. Assignment is deterministic:
  `bucket = fnv1a32("<experiment_id>:<visitor_id>") % 10000`, `variants[0]` when
  `bucket < split × 10000`. The analysis can recompute any visitor's variant. Test vectors:
  `tests/experiment.test.ts` (`bun test`).
- **Flicker:** the server renders the control and the client enrols after hydration. Invisible in
  the A/A test; phase 2 (hero variants) must solve it together with decision D1 (visitors without
  consent).
- Methodology, metrics and decision rules live in the analysis repo (`08_ab_test_plan.md`).
  Changing `ACTIVE_EXPERIMENT` or variant copy mid-test changes the experiment, so record it there.

---

## 7. Path to the warehouse

The analysis warehouse is BigQuery project `nomad-503212`, layered
`staging` → `intermediate` → `marts` (ELT, raw data unmodified in staging). Ingestion and
transformation code for website data belongs in **the analysis repo**, not here. This repo owns
only the operational schema, the export views and the event contract.

**Status:** the access is ready on this side. The load job belongs to the analysis repo and is not running
yet. The design:

1. A GitHub Actions job in
   [`hip-sling-market-analysis`](https://github.com/TeodoraV7/hip-sling-market-analysis) runs daily
   and can also be started by hand.
2. It logs in as `analytics_exporter` through the session pooler (§4) and reads the views in schema
   `analytics`.
3. It reloads each `staging` table in full, so a row erased in Supabase (right to erasure) also
   disappears from the current BigQuery table.
4. It reads `analytics.v_data_quality` after the load and fails on any critical `fail`.

| Source           | Proposed ingestion                                                     | Proposed `staging` table              |
| ---------------- | ---------------------------------------------------------------------- | ------------------------------------- |
| GA4 events       | Native GA4 → BigQuery export                                           | GA4's own export dataset (`events_*`) |
| Waitlist signups | Daily load of `analytics.v_waitlist` (signups + attribution, no email) | `stg_waitlist_signups`                |
| Exposures        | Daily load of `analytics.v_exposures`                                  | `stg_ab_exposures`                    |
| Cookie decisions | Daily load of `analytics.v_consent`                                    | `stg_cookie_consent`                  |

- **Email never leaves Supabase.** It is needed to send launch emails, not for analysis. This is
  stricter than the analysis rule (email stays in `staging`) and removes the question entirely.
- **Join key to GA4.** `signup_attribution.ga_client_id` / `ga_session_id` are meant to be filled
  from the GA4 cookie at signup, and only when analytics consent was granted. Until then the join
  to GA4 sessions is not possible. `visitor_id` joins signups (`signup_attribution`) to exposures,
  and GA4 events carry `experiment_id` and `variant`.

---

## 8. Privacy

- Personal data is isolated in `waitlist_signups` and is never published, exported for analysis or
  committed to any repository.
- **Purpose limitation.** Emails are collected for launch notification (`consent_type =
'waitlist_email'`). Using them for anything else needs a new `consent_type`, a Privacy Policy
  update and a new `policy_version`.
- **Cookie consent.** Consent Mode v2 defaults are set before GTM loads: `analytics_storage` from
  the stored choice (`denied` without one), advertising storage always `denied`. The banner asks
  for analytics only, with Accept and Reject of equal weight; Cookie settings in the footer reopens
  it, and a change applies at once.
- **Visitor ID** is pseudonymous, created only with analytics consent, and removed when consent is
  withdrawn. It is stored with a signup in `signup_attribution`, never with the email.
- **Legal pages are placeholders** (`/privacy`, `/cookies`, `/legal`), still on 2026-12-21. They
  must be written before paid traffic or the public launch.
- **Processors** to name in the Privacy Policy: Supabase (database), Cloudflare (Workers hosting,
  Workers Logs, Email Routing for replies to the contact address), Google (GTM, GA4, with analytics
  consent only), and Brevo once launch emails are sent (§9).
- Analytics data is used in aggregate. No attempt is made to link a GA4 session to an identified
  person beyond the consented `ga_client_id` join.

---

## 9. Open items

| Item                                               | Notes                                                                                                                                                  |
| -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Configure GTM/GA4                                  | GTM v1 published and GA4 internal filter active (2026-12-21); later fill `ga_client_id` / `ga_session_id`                                              |
| Double opt-in and email tool sync (Brevo, Phase 6) | Uses the `status`, `confirmed_at`, `unsubscribed_at` columns                                                                                           |
| Phase 2 hero test (D1)                             | Visitors without consent and flicker-free variants (§6)                                                                                                |
| Pre-order signal                                   | Not built; the site measures waitlist intent only                                                                                                      |
| Supabase → BigQuery load                           | Access ready (2026-12-28); the load job is in the analysis repo's scope (§7)                                                                           |
| Google tag: user-provided data                     | Automatic detection is on in GTM v1 but has no effect while it is off in GA4; switch it off in the next GTM version ([`gtm/README.md`](gtm/README.md)) |
| Privacy Policy: hosting                            | Name Cloudflare (Workers host, Workers Logs on) when the placeholder is written                                                                        |
| Privacy Policy: analytics                          | Describe GA4, the visitor ID and the experiment; the banner links to it                                                                                |
| Privacy Policy: email                              | Name Brevo (launch emails) and Cloudflare Email Routing (replies) as processors (§8)                                                                   |
| Legacy Supabase anon key, by 2027-01-31            | `SUPABASE_PUBLISHABLE_KEY` (`.env`, `wrangler.jsonc`) is still the legacy JWT anon key; switch to an `sb_publishable_` key                             |
