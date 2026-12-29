# Soft launch: tracking and experiment spec (Hip NOMAD website)

**Status:** v1, 2026-12-17 (implemented on branch `soft_launch_prep`; see "Implementation notes") · **Repo:** `nomad-web` · **Owner:** Teodora

This document covers only what the website must do. Methodology, metrics and decision rules live in
`hip-sling-market-analysis` → `08_ab_test_plan.md`.

---

## 1. Scope

**In scope (phase 1, soft launch)**

- Cookie consent banner with Google Consent Mode.
- Visitor ID, experiment assignment (A/A: `A1` / `A2`, identical content) and exposure logging to Supabase.
- UTM capture and an internal (QA) traffic flag.
- Waitlist rows enriched with experiment and attribution fields.
- `dataLayer` events for GA4 via GTM.
- Code structure ready for phase 2 (hero variants), without phase 2 content.

**Out of scope:** variant B copy, phase 2 rendering logic, price tests, Shopify, any change to page content.

## 2. Configuration

| Item                                  | Where                                                       | Value                               |
| ------------------------------------- | ----------------------------------------------------------- | ----------------------------------- |
| `VITE_GTM_ID`                         | `build:cloudflare` script (production build) + `.env.local` | `GTM-5GCZSMR9` (public)             |
| `VITE_REQUIRE_CONSENT_FOR_EXPERIMENT` | Cloudflare Workers build variable + `.env.local` (optional) | `true` (default when unset, see D1) |
| Experiment config                     | `src/experiments/config.ts`                                 | see below                           |

```ts
export const ACTIVE_EXPERIMENT = {
  id: "soft_launch_aa_v1",
  variants: ["A1", "A2"], // A/A: both render the current hero
  split: 0.5,
} as const;
```

Phase 2 will set `id: 'hero_message_v1'` and `variants: ['A', 'B']`.

## 3. Consent

- Banner on the first visit, in every site language. Two buttons of equal prominence: "Accept analytics" and "Reject".
  Link to a privacy policy page (placeholder text; Teodora supplies the final text).
- Store the decision in `localStorage` key `hn_consent` = `{ analytics: 'granted' | 'denied', version: 1, ts: <ISO> }`.
- A footer link "Cookie settings" reopens the banner; a change takes effect immediately.
- Consent Mode defaults run **before** GTM loads:

  ```js
  window.dataLayer = window.dataLayer || [];
  function gtag() {
    dataLayer.push(arguments);
  }
  gtag("consent", "default", {
    analytics_storage: storedChoice === "granted" ? "granted" : "denied",
    ad_storage: "denied",
    ad_user_data: "denied",
    ad_personalization: "denied",
  });
  ```

- On accept, in this order: `gtag('consent', 'update', { analytics_storage: 'granted' })` → push `{ event: 'consent_granted' }`
  → enrol the visitor (section 4) → push `ab_exposure`.
- Push `consent_granted` only when the previous stored choice was not granted, so accepting again from Cookie
  settings does not fire the Google tag (and a page_view) a second time.
- Log every decision anonymously to Supabase `cookie_consent_log` (no visitor ID). The existing `consent_log`
  is the GDPR proof of waitlist consent and is not used for cookie decisions.

## 4. Visitor ID and assignment

Assignment runs synchronously before the first render, so there is no flicker.

- **Enrolment only with analytics consent** (`VITE_REQUIRE_CONSENT_FOR_EXPERIMENT=true`): on page load if consent was
  stored earlier, or right after the visitor accepts.
- **On enrolment:**
  - `hn_visitor_id` = `crypto.randomUUID()`, created once.
  - `hn_first_seen_at` = ISO timestamp, created once.
  - Variant is deterministic, so the analysis can recompute it:
    `bucket = fnv1a32(`${experiment_id}:${visitor_id}`) % 10000`; `variant = bucket < 5000 ? variants[0] : variants[1]`.
    FNV-1a 32-bit over the UTF-8 string, offset basis `0x811c9dc5`, prime `0x01000193`.
  - Store `hn_exp_<experiment_id>` = variant.
  - Insert one row into `ab_exposures` (one row per visitor per experiment; ignore duplicates).
  - Safety net: `joinWaitlist` also upserts the exposure for enrolled visitors before it calls `join_waitlist`
    (ignore duplicates; the variant is checked with `activeVariantFor()` as in `logExposure`). If the upsert fails,
    it is logged and the signup still completes, so every signup with a `visitor_id` has an exposure row.
  - Push `ab_exposure` to `dataLayer`.
- **Visitors without consent** see the control (current hero), are not enrolled, and nothing is stored except `hn_consent`.

**Unit test vectors** (experiment `soft_launch_aa_v1`):

| visitor_id                             | fnv1a32   | bucket | variant |
| -------------------------------------- | --------- | ------ | ------- |
| `00000000-0000-4000-8000-000000000000` | 568656982 | 6982   | A2      |
| `11111111-1111-4111-8111-111111111111` | 48412224  | 2224   | A1      |
| `3f2a9c1e-5b7d-4e8a-9c21-7d4e5f6a8b90` | 485320662 | 662    | A1      |

Known reference values: `fnv1a32('a') = 0xe40c292c`, `fnv1a32('foobar') = 0xbf9cf968`.

## 5. Attribution and internal traffic

- **UTM:** read `utm_source`, `utm_medium`, `utm_campaign` from the landing URL on every page load and keep them in memory.
  After consent, persist the first touch once in `hn_first_touch` =
  `{ utm_source, utm_medium, utm_campaign, referrer_domain, landing_path, lang, ts }`.
- **`landing_path`** is the pathname only (e.g. `/en`), without the query string, in `ab_exposures`,
  `signup_attribution` and `cookie_consent_log`. The query can carry click IDs (`fbclid`, `gclid`) and debug
  parameters (`gtm_debug`, `qa`) that are not stored. UTMs are still read from the full URL. The server strips a query
  too, because a first touch stored before this rule can still hold one.
- Survey email traffic arrives with `?utm_source=survey&utm_medium=email`.
- **Internal traffic:** `?qa=1` sets `hn_internal=1` in `localStorage`; `?qa=0` removes it. While set, every Supabase row
  gets `is_internal = true` and every `dataLayer` push gets `traffic_type: 'internal'`.

## 6. Supabase changes (migration files)

In this repo the spec's "waitlist" table is `waitlist_signups` (personal data) plus `signup_attribution` (no
personal data). Add only the columns that are missing.

**`public.ab_exposures`**

| Column                                     | Type                         | Notes                                    |
| ------------------------------------------ | ---------------------------- | ---------------------------------------- |
| `id`                                       | bigint identity, PK          |                                          |
| `visitor_id`                               | uuid, not null               |                                          |
| `experiment_id`                            | text, not null               |                                          |
| `variant`                                  | text, not null               |                                          |
| `first_seen_at`                            | timestamptz                  | client value                             |
| `exposed_at`                               | timestamptz, default `now()` | server value                             |
| `lang`                                     | text                         |                                          |
| `landing_path`                             | text                         |                                          |
| `utm_source`, `utm_medium`, `utm_campaign` | text                         | first touch                              |
| `referrer_domain`                          | text                         | domain only                              |
| `device_type`                              | text                         | `mobile` (< 768 px viewport) / `desktop` |
| `is_internal`                              | boolean, default false       |                                          |
| unique (`visitor_id`, `experiment_id`)     |                              |                                          |

**`public.cookie_consent_log`:** `id`, `decision` (`accept` / `reject`), `lang`, `landing_path`, `is_internal`,
`created_at`. No visitor ID.

**Waitlist, new columns** (on `signup_attribution`): `visitor_id` uuid null, `experiment_id` text null, `variant`
text null, `consent_analytics` boolean, `is_internal` boolean default false. `utm_*` (first touch if stored, else the
current landing URL), `landing_path` and `referrer` (domain only) already exist there, and `language` exists on
`waitlist_signups`. Signups without consent keep visitor, experiment and variant null but still get UTM and language.

**Access:** RLS on, no policies, so `anon` and `authenticated` can neither read nor write. Exposures and cookie
decisions are inserted by server functions with the service role key (the same path as the waitlist), after zod
validation. Existing waitlist access stays as it is.

**Analytics views** (schema `analytics`, not exposed through the API):

- `analytics.v_waitlist`: every `waitlist_signups` column except email, joined with `signup_attribution`, plus
  `is_duplicate_email = row_number() over (partition by lower(trim(email)) order by created_at) > 1`.
- `analytics.v_exposures` and `analytics.v_consent`: plain selects.

These views are what gets exported (CSV) to BigQuery. Email never leaves Supabase.

## 7. dataLayer events

**Global params on every event:** `experiment_id`, `variant` (null when not enrolled), `lang`, `traffic_type` (only when
internal). Never email or other personal data.

| Event                 | When                                                      | Extra params                                                                                                         |
| --------------------- | --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `consent_granted`     | visitor accepts analytics                                 | –                                                                                                                    |
| `ab_exposure`         | after enrolment; once per page load for enrolled visitors | –                                                                                                                    |
| `cta_click`           | click on any waitlist CTA                                 | `cta_location` (`hero`, `how_it_works`, `pricing`, `sticky_mobile`, …)                                               |
| `section_view`        | section ≥ 50% visible, once per page load                 | `section_id` (`hero`, `everyday`, `how_it_works`, `solution`, `pricing`, `accessories`, `safety`, `faq`, `waitlist`) |
| `waitlist_form_start` | first focus on the email field                            | `form_location`                                                                                                      |
| `waitlist_submit`     | after a successful Supabase insert                        | `form_location`                                                                                                      |
| `waitlist_error`      | insert fails                                              | `error_type`                                                                                                         |

Load GTM after the consent defaults. Page views come from GA4 enhanced measurement (browser history changes on).

## 8. QA acceptance criteria

The browser-checkable ones are automated in [`scripts/tracking-smoke-test.ts`](../scripts/tracking-smoke-test.ts) (`bun run test:tracking`).

1. First visit, no decision: banner shows; no requests to Google Analytics; no `ab_exposures` row.
2. Reject: `hn_consent` = denied; one `cookie_consent_log` row; no GA4 requests; no exposure.
3. Accept: GA4 requests start; `hn_visitor_id` and variant stored; exactly one `ab_exposures` row; `ab_exposure` visible in GTM Preview.
4. Reload after accept: same visitor ID and variant; no new exposure row.
5. The hero looks identical for `A1` and `A2`.
6. `?utm_source=survey&utm_medium=email`: UTM saved on the exposure and waitlist rows.
7. `?qa=1`: `is_internal = true` in Supabase; `traffic_type = internal` visible in GA4 DebugView.
8. Signup with consent: waitlist row has visitor ID, variant and UTM; `waitlist_submit` carries no email.
9. Signup without consent: waitlist row with UTM and null variant.
10. A failed insert fires `waitlist_error`.
11. "Cookie settings" reopens the banner; switching to reject stops GA4.
12. Unit test passes for the FNV-1a test vectors.
13. Checked on mobile and desktop, in every site language.

## 9. Phase 2 readiness (do not build yet)

- Hero content sits behind a variant map (`{ A: current hero, B: TBD }`), so phase 2 only adds B copy and switches
  `ACTIVE_EXPERIMENT`.
- **Open decision D1 (before phase 2):** how visitors without consent are handled, and how a visitor who accepts
  mid-visit sees the assigned variant without flicker. The consent rate measured in the soft launch informs this.

---

## Appendix A. GTM setup (manual, Teodora)

**Variables (Data Layer Variable):** `variant`, `experiment_id`, `lang`, `traffic_type`, `cta_location`, `section_id`,
`form_location`, `error_type`. **Constant:** GA4 Measurement ID.

**Triggers (Custom Event):** `consent_granted`, `ab_exposure`, `cta_click`, `section_view`, `waitlist_form_start`,
`waitlist_submit`, `waitlist_error`.

**Tags:**

- **Google tag** with the Measurement ID. Triggers: Initialization – All Pages, and `consent_granted`.
  Configuration parameter `traffic_type` = `{{DLV - traffic_type}}`.
  Consent settings: Require additional consent for tag to fire → `analytics_storage`.
  Tag firing options: Once per event. With Once per page, GTM counts the consent-blocked attempt at Initialization
  and the tag never fires on `consent_granted` (found in Preview, 2026-12-18).
- **One GA4 Event tag per event** (all except `consent_granted`), same event name, with its params plus `variant`,
  `experiment_id`, `lang`. Same consent setting.

Test in Preview mode in a browser profile without ad blockers (e.g. Incognito): an ad blocker stops GA4 requests
silently, so DebugView stays empty even when every tag fires. Then publish with a version name.

**Status:** container `GTM-5GCZSMR9` published as version "v1 – soft launch" on 2026-12-21.

## Appendix B. GA4 setup (manual, Teodora)

- Property: time zone Europe/Madrid, currency EUR. Web stream for hipnomad.com; enhanced measurement on, including page
  changes based on browser history events.
- Data retention 14 months; Google signals off.
- Custom dimensions (event scope): `variant`, `experiment_id`, `lang`, `cta_location`, `section_id`, `form_location`.
- Key event: `waitlist_submit`.
- Data filter "Internal traffic" (`traffic_type = internal`): Testing first, then Active. **Active since 2026-12-21.**
- BigQuery link to `nomad-503212`, daily export, same location as the existing datasets.
- Optional: Cloudflare Web Analytics on the `nomad-web` Worker's site (cookieless total visits, used to estimate the
  consent rate).

---

## Appendix C. QA log

Issues found in QA on 2026-12-18 (GTM Preview, GA4 DebugView, Supabase) and how they were fixed.

| Issue                                                                            | Fix                                                                                                                                                                          |
| -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Google tag set to "Once per page" never fired on `consent_granted`               | Tag firing option "Once per event" (Appendix A)                                                                                                                              |
| `consent_granted` pushed again when a visitor accepted again                     | Pushed only when the previous choice was not `granted`                                                                                                                       |
| A signup without an `ab_exposures` row (the page's exposure insert never landed) | `joinWaitlist` upserts the visitor's exposure before the RPC                                                                                                                 |
| `landing_path` stored the query string                                           | Pathname only, in the browser and again on the server                                                                                                                        |
| Ad blockers silently block GA4, so DebugView stays empty                         | Test in a browser profile without extensions (Appendix A); not a site bug, and real visitors with an ad blocker are not counted in GA4 (Supabase is the authoritative count) |

---

## Implementation notes (nomad-web)

How the spec maps to this repo, and where it differs. The full contract is in
[`00_data_architecture.md`](00_data_architecture.md).

- **Hosting** is Cloudflare Workers (`wrangler.jsonc`, Worker settings), not Pages. `VITE_*` values are inlined at
  build time, so they are build variables: `VITE_GTM_ID` is set in the `build:cloudflare` script (like
  `VITE_SITE_URL`), so only the production Worker loads GTM; Lovable preview and local dev do not.
- **Code:** `src/experiments/config.ts` (`ACTIVE_EXPERIMENT`, `HERO_CONTENT_BY_VARIANT`), `src/lib/experiment.ts`
  (visitor ID, assignment), `src/lib/fnv1a.ts`, `src/lib/consent.ts`, `src/lib/attribution.ts` (first touch,
  `?qa=`), `src/lib/analytics.ts` (`track()`, bootstrap script), `src/lib/tracking.functions.ts` (server functions
  `logCookieConsent`, `logExposure`), `CookieBanner.tsx`, `LandingContext.tsx`. Unit test: `tests/experiment.test.ts`
  (`bun test`).
- **Flicker:** the page is server-rendered without access to `localStorage`, so assignment runs right after
  hydration. In the A/A test both variants render the control hero, so nothing changes on screen. Phase 2 must solve
  this (D1).
- **Exposure row:** inserted once per visitor and experiment (unique key, duplicates ignored). The browser
  remembers a stored row in `hn_exp_<experiment_id>` and retries on the next page load if the insert failed. The
  server recomputes the variant from the visitor ID and rejects a mismatch.
- **Reject after accept** removes `hn_visitor_id`, `hn_first_seen_at`, `hn_exp_*`, `hn_first_touch` and `_ga*`
  cookies. Accepting again creates a new visitor ID.
- **Events:** `waitlist_submit` also carries `country`, `child_age`, `main_use`, `first_accessory` (no personal data).
  `waitlist_form_start` fires on the first focus anywhere in the form (the email field is first). `cta_click` also
  carries `cta_text`. `language_switch`, `faq_open` and `share_click` are kept from before; add GTM tags for them if
  wanted. The old `consent_update` event is gone.
- **Ads:** the banner asks for analytics only; `ad_storage`, `ad_user_data` and `ad_personalization` stay denied.
  Measuring paid campaigns with ad cookies later needs a new consent version.
