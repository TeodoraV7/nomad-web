# Website Data Architecture

What data the Hip NOMAD website produces, where it lives, how it is protected, and how it is meant to
reach the analysis warehouse. The site is one of the sources described in
[`hip-sling-market-analysis/docs/00_data_architecture.md`](https://github.com/TeodoraV7/hip-sling-market-analysis/blob/main/docs/00_data_architecture.md),
and follows the same conventions and privacy rules. This document is the source of truth for the
website side: the operational database (Supabase) and the event contract (`dataLayer`).

**Status.** The waitlist and the `dataLayer` events are live. GTM/GA4 are not configured yet, and
nothing flows to BigQuery yet. The planned parts are recorded in §7 so they can be added without
redesigning what exists.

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

| Source                 | Where it lives                              | PII                | Status                                                        |
| ---------------------- | ------------------------------------------- | ------------------ | ------------------------------------------------------------- |
| Waitlist signups       | Supabase `public.waitlist_signups`          | **Yes** (email)    | live                                                          |
| Signup attribution     | Supabase `public.signup_attribution`        | No                 | live (`ga_*` columns always `null`)                           |
| Consent log (waitlist) | Supabase `public.consent_log`               | Linked to a signup | live                                                          |
| Behavioural events     | `window.dataLayer` → GTM → GA4              | No                 | `dataLayer` live; GTM not loaded while `VITE_GTM_ID` is empty |
| Cookie choice          | Browser `localStorage` (`nomad_consent_v1`) | No                 | live; not stored server-side                                  |

Browser storage keys: `nomad_lang_v1`, `nomad_consent_v1` and `nomad_hero_variant_v1`
(`localStorage`; the variant key is written only while the hero test is on, §6) and
`nomad_attribution_v1` (`sessionStorage`).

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

track()  (src/lib/analytics.ts) ──► window.dataLayer ──► GTM (if VITE_GTM_ID) ──► GA4 ──► BigQuery export (planned)
```

---

## 4. Supabase schema

Source of truth: [`supabase/migrations/`](../supabase/migrations), applied manually in the Supabase
SQL Editor until the CLI is linked:

| Migration                                     | Change                                                        | Applied    |
| --------------------------------------------- | ------------------------------------------------------------- | ---------- |
| `20260929_init_waitlist.sql`                  | Three tables, RLS, `join_waitlist`                            | 2026-09-29 |
| `20261209120000_waitlist_first_accessory.sql` | `waitlist_signups.first_accessory`, `join_waitlist` stores it | 2026-12-09 |

### Access

- **RLS is enabled on every table and there are no policies.** `anon` and `authenticated` have no
  access. The browser client cannot read or write waitlist data.
- The only write path is the `join_waitlist` function. `EXECUTE` is revoked from `public`, `anon`
  and `authenticated` and granted only to `service_role`.
- A duplicate email raises Postgres `23505`, which the server function maps to
  `{ ok: false, error: "duplicate" }` (a friendly message in the form).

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

| Column                                                                | Type                                                    | Notes                                                     |
| --------------------------------------------------------------------- | ------------------------------------------------------- | --------------------------------------------------------- |
| `signup_id`                                                           | `uuid` PK, FK → `waitlist_signups.id` ON DELETE CASCADE | 1:1 with a signup                                         |
| `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term` | `text`                                                  | First landing of the session, truncated to 200 characters |
| `referrer`                                                            | `text`                                                  | `document.referrer` on first landing                      |
| `landing_path`                                                        | `text`                                                  | Path and query string of the first landing                |
| `hero_variant`                                                        | `text`                                                  | `a` · `b`                                                 |
| `ga_client_id`, `ga_session_id`                                       | `text`                                                  | Always `null` until GA4 is live (§7)                      |
| `created_at`                                                          | `timestamptz` NOT NULL, default `now()`                 |                                                           |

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
`ga_session_id` and `policy_version` from `p`, writes all three tables in one transaction and
returns the new signup `id`.

### Schema rules

- Personal data (email, name, IP, phone…) goes **only** into `waitlist_signups`.
  `signup_attribution` stays free of it.
- Deleting a `waitlist_signups` row cascades to its attribution and consent rows (right to erasure).
- `country`, `child_age`, `main_use` and `first_accessory` have no CHECK constraint. Allowed values
  are defined in `src/config/site.ts` and enforced by the zod schema.
- Column names follow the analysis conventions: `snake_case`, timestamps end in `_at`, booleans
  read as predicates (`is_`, `has_`).

---

## 5. Event contract (`dataLayer`)

Every event goes through `track()` and carries `language` (`en` · `es` · `sr`) and `hero_variant`
(`a` · `b`). Event names and parameters are `snake_case`. Adding or renaming an event is a contract
change: update `AnalyticsEvent` in `src/lib/analytics.ts`, this table, and any GTM tags.

| Event                 | Parameters                                                                                                                                  | Fired when                                                                                                   |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `cta_click`           | `cta_location` (`header` · `hero` · `how_it_works` · `pricing` · `accessories` · `sticky_mobile` · `footer`), `cta_text`                    | A waitlist CTA is clicked                                                                                    |
| `section_view`        | `section_name` (`hero` · `problem` · `use_cases` · `how_it_works` · `solution` · `pricing` · `accessories` · `safety` · `faq` · `waitlist`) | Half of the section is visible (or, if taller than the screen, it fills half the screen), once per page view |
| `language_switch`     | `from_language`, `to_language`                                                                                                              | The language switcher is used                                                                                |
| `faq_open`            | `question_id` (`age` · `put_on` · `price` · `launch` · `shipping` · `data`)                                                                 | An FAQ item is opened                                                                                        |
| `waitlist_form_start` | —                                                                                                                                           | First interaction with the form                                                                              |
| `waitlist_signup`     | `country`, `child_age`, `main_use`, `first_accessory` (form value or `none`)                                                                | The server confirms the signup                                                                               |
| `waitlist_error`      | `error_type` (`validation_<field>` · `duplicate` · `invalid` · `server` · `network`)                                                        | Validation or submission fails                                                                               |
| `share_click`         | `channel` (`whatsapp` · `copy_link`)                                                                                                        | A share button on the success screen is used                                                                 |
| `consent_update`      | `consent_analytics`, `consent_marketing`                                                                                                    | The cookie choice is saved (pushed by `updateConsent()`, not `track()`)                                      |

The bootstrap script in `src/routes/__root.tsx` also pushes `gtm_not_configured` when no GTM ID is
set. A honeypot submission returns success without storing anything, so `waitlist_signup` can
slightly overcount real signups. Supabase is the authoritative count.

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
([`07_website_inputs.md`](07_website_inputs.md) §3). `problem`, `use_cases` and `how_it_works` are
now the three parts of one section ("Life with a toddler"), in that order, and each part still
fires its own `section_view`; the `how_it_works` CTA keeps `cta_location` `how_it_works`. `details`
no longer fires: its photos are part of `solution` ("Hip NOMAD steps in"), which carries the
features as labels on the photos. On phones, rows of cards became horizontal swipe rows, so the
sections are much shorter and later sections are reached sooner in the scroll. Compare section
reach across this date with care.

---

## 6. Attribution and hero A/B test

- **Attribution** (`src/lib/attribution.ts`) is captured once per browser session, on the first page
  load, and kept in `sessionStorage`. A signup later in the session carries the first landing's
  UTMs, referrer and path.
- **Hero variant** (`src/lib/experiment.ts`) priority: `?variant=a|b` override, then the stored
  assignment, then a random 50/50 split. While the experiment is on, the assignment is stored in
  `localStorage` (`nomad_hero_variant_v1`) and sent on every event and with every signup.
  `HERO_EXPERIMENT_ENABLED = false` in `src/config/site.ts` puts everyone on `a` and stores nothing.
- **Status: off.** `HERO_EXPERIMENT_ENABLED = false`, so everyone sees `a`, and every event and
  signup carries `hero_variant = a`. The `?variant=` override works only while the experiment is on.
  The experiment (hypothesis, metrics, sample size) is designed and recorded in the analysis repo
  before it is switched on.
- **Before switching it on:**
  - The server always renders `a` and the client switches after hydration, so `b` visitors briefly
    see `a`.
  - The assignment is written to `localStorage` before any cookie choice; check whether that needs
    consent.
  - Browsers of earlier visitors still hold assignments from before the test was turned off. Change
    the key in `src/lib/experiment.ts` (e.g. `nomad_hero_variant_v2`) so every visitor gets a fresh
    assignment and no one carries earlier exposure into the experiment.
- Hero copy for both variants lives in the i18n files. Changing variant copy mid-test changes the
  experiment, so record it in the analysis repo when it happens.

---

## 7. Path to the warehouse (planned)

The analysis warehouse is BigQuery project `nomad-503212`, layered
`staging` → `intermediate` → `marts` (ELT, raw data unmodified in staging). Ingestion and
transformation code for website data belongs in **the analysis repo**, not here. This repo owns
only the operational schema and the event contract.

| Source             | Proposed ingestion                                                                                                                        | Proposed `staging` table              |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- |
| GA4 events         | Native GA4 → BigQuery export                                                                                                              | GA4's own export dataset (`events_*`) |
| Waitlist signups   | Export of **non-personal columns only** (`id`, `country`, `child_age`, `main_use`, `first_accessory`, `language`, `status`, `created_at`) | `stg_waitlist_signups`                |
| Signup attribution | Full export                                                                                                                               | `stg_signup_attribution`              |

- **Email never leaves Supabase.** It is needed to send launch emails, not for analysis. This is
  stricter than the analysis rule (email stays in `staging`) and removes the question entirely.
- **Join key to GA4.** `signup_attribution.ga_client_id` / `ga_session_id` are meant to be filled
  from the GA4 cookie at signup, and only when analytics consent was granted. Until then the join
  to GA4 sessions is not possible, and analysis uses UTMs and `hero_variant` only.

---

## 8. Privacy

- Personal data is isolated in `waitlist_signups` and is never published, exported for analysis or
  committed to any repository.
- **Purpose limitation.** Emails are collected for launch notification (`consent_type =
'waitlist_email'`). Using them for anything else needs a new `consent_type`, a Privacy Policy
  update and a new `policy_version`.
- **Cookie consent.** Consent Mode v2 defaults are all `denied` and are set before GTM loads.
  Analytics and marketing storage are granted only by the visitor's choice in the cookie banner.
- **Legal pages are placeholders** (`/privacy`, `/cookies`, `/legal`) and must be written before
  paid traffic or launch.
- Analytics data is used in aggregate. No attempt is made to link a GA4 session to an identified
  person beyond the consented `ga_client_id` join.

---

## 9. Open items

| Item                                               | Notes                                                                           |
| -------------------------------------------------- | ------------------------------------------------------------------------------- |
| Regenerate `src/integrations/supabase/types.ts`    | Empty since the manual migration; `rpc("join_waitlist")` is untyped             |
| Configure GTM/GA4                                  | Set `VITE_GTM_ID`; fill `ga_client_id` / `ga_session_id` at signup with consent |
| Double opt-in and email tool sync (Brevo, Phase 6) | Uses the `status`, `confirmed_at`, `unsubscribed_at` columns                    |
| Hero test readiness                                | Fix the `a` flash, check consent and use a new storage key (§6)                 |
| Pre-order signal                                   | Not built; the site measures waitlist intent only                               |
| Supabase → BigQuery export                         | Design and code in the analysis repo (§7)                                       |
| Privacy Policy: hosting                            | Name Cloudflare (Workers host, Workers Logs on) when the placeholder is written |
