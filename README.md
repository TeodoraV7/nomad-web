# Hip NOMAD — Pre-Launch Website

## 📋 Project Description

Multilingual (EN / ES / SR) pre-launch landing page with a waitlist for **Hip NOMAD**, a premium soft
hip sling carrier for parents of children aged 1–4, sold online in the EU. Spain and Serbia are the
first markets.

The website is the behavioural test in the
[**Hip Sling Carrier Market Validation**](https://github.com/TeodoraV7/hip-sling-market-analysis)
project. The survey there is a kill gate built on stated preference. This site is the next and
cheaper test: it measures what people actually do (waitlist signups, conversion by channel and
messaging variant, and cost per signup once paid traffic runs). It covers **Phase 5 (Landing Page
& Pre-Order Test)** and the infrastructure for **Phase 6 (A/B Testing & Email Campaign)**.

## 🗂️ Status

The site is a **first version**: it is live for the soft launch (2026-12-22), most areas are still in
progress and the design will change.

| Area                  | Description                                                                                         | Status         |
| --------------------- | --------------------------------------------------------------------------------------------------- | -------------- |
| Hosting               | Cloudflare Worker `nomad-web` on hipnomad.com and www.hipnomad.com                                  | 🟢 Done        |
| Landing page          | Single page in EN / ES / SR, language detection, SEO with hreflang                                  | 🟡 In Progress |
| Waitlist              | Form → server function → Supabase (`join_waitlist` RPC), honeypot, duplicate check                  | 🟡 In Progress |
| Attribution           | UTM parameters, referrer and landing path stored with every signup                                  | 🟡 In Progress |
| Experiments           | A/A test `soft_launch_aa_v1` (`A1` / `A2`, identical hero), visitors with analytics consent         | 🟡 In Progress |
| Consent               | Consent Mode v2, analytics-only cookie banner (`cookie_consent_log`); waitlist consent log          | 🟡 In Progress |
| Analytics             | `dataLayer` events; GTM `GTM-5GCZSMR9` v1 published; GA4 live, internal traffic filtered            | 🟡 In Progress |
| Legal pages           | Privacy, Cookie and Legal pages are placeholders                                                    | ⚪ Not Started |
| Double opt-in & email | Brevo domain authenticated; confirmation flow and email tool sync not built                         | 🟡 In Progress |
| Pre-order             | A pre-order or deposit signal; the site collects waitlist intent only                               | ⚪ Not Started |
| Warehouse export      | Read-only access and data checks ready in Supabase; the BigQuery load is built in the analysis repo | 🟡 In Progress |
| Tracking checks       | Data checks (`analytics.v_data_quality`) and a browser smoke test, run by hand                      | 🟢 Done        |

**Legend:** 🟢 Done · 🟡 In Progress · ⚪ Not Started

## 🛠️ Tools & Stack

- **App:** TanStack Start (React 19, SSR, server functions), TanStack Router, TypeScript
- **UI:** Tailwind CSS v4, shadcn/ui, lucide icons
- **Database:** Supabase (Postgres), own project, RLS on every table
- **Analytics:** `dataLayer` → Google Tag Manager → GA4 (Consent Mode v2)
- **Editing & preview:** [Lovable](https://lovable.dev/projects/411dd03c-1504-4249-bcdc-9e8da7a16f4f), synced with this repository
- **Hosting:** Cloudflare Workers (`nomad-web`), deployed from GitHub by Workers Builds, at
  [hipnomad.com](https://hipnomad.com) and [www.hipnomad.com](https://www.hipnomad.com)
- **Email:** Brevo (sending domain authenticated with DKIM and DMARC); Cloudflare Email Routing
- **Package manager:** bun

## 🚀 Development

Changes can be made in the Lovable editor or in code. Lovable commits straight to `main`, and
commits merged into `main` sync back into Lovable, so `main` must always build. Never force-push or
rewrite pushed history (see [`AGENTS.md`](AGENTS.md)).

```bash
bun install
bun run dev
```

Before merging into `main`:

```bash
bun run lint
bunx tsc --noEmit
bun run build
```

Environment: `.env` holds the public Supabase URL and publishable key. The server also needs
`SUPABASE_SERVICE_ROLE_KEY`, which is a secret and is never committed. Optional: `VITE_GTM_ID`,
`VITE_SITE_URL`.

Deployment: Cloudflare Workers Builds runs `bun run build:cloudflare` and `npx wrangler deploy`
(config in [`wrangler.jsonc`](wrangler.jsonc)). To run the production Worker locally, copy
`.dev.vars.example` to `.dev.vars`, add the service role key, then:

```bash
bun run build:cloudflare
bunx wrangler dev
```

Branch, commit and database workflow rules are in [`CLAUDE.md`](CLAUDE.md).

## ⚙️ Operations

- **Hosting:** Cloudflare Worker `nomad-web` with the custom domains `hipnomad.com` and
  `www.hipnomad.com` (since 2026-12-21), attached in the Cloudflare dashboard (Worker, Domains).
  The workers.dev URL is off (`workers_dev: false`).
- **Email:** sent through Brevo. The sending domain `hipnomad.com` is authenticated with DKIM and
  DMARC (DNS records in Cloudflare).
- **Replies:** mail to `hello@hipnomad.com` is forwarded by Cloudflare Email Routing. The forwarding
  address is set in the Cloudflare dashboard and is not recorded here.
- **Analytics:** GTM container `GTM-5GCZSMR9`, version "v1 – soft launch" published on 2026-12-21;
  GA4 internal-traffic filter active since the same day
  ([`docs/soft_launch_tracking_spec.md`](docs/soft_launch_tracking_spec.md), Appendices A and B).
- **Data export:** the job in the analysis repo reads Supabase as `analytics_exporter`, a login that
  can only read the views in schema `analytics` (no email). How to verify, change or block it:
  [`docs/00_data_architecture.md`](docs/00_data_architecture.md) §4.
- **Secrets** (Supabase service role key, Brevo API keys) live only in the Cloudflare and Brevo
  dashboards, never in this repository. The exporter's password is the GitHub Actions secret
  `SUPABASE_EXPORTER_PASSWORD` in the analysis repo.

## 📁 Repository Structure

| Path                                                                     | Contents                                                                                 |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| [`docs/00_data_architecture.md`](docs/00_data_architecture.md)           | Supabase schema, event contract, attribution and A/B, path to BigQuery, privacy          |
| [`docs/soft_launch_tracking_spec.md`](docs/soft_launch_tracking_spec.md) | Soft launch tracking spec, GTM / GA4 setup, QA log                                       |
| [`docs/gtm/`](docs/gtm/README.md)                                        | Exports of every published GTM container version                                         |
| [`docs/lovable_build_spec.md`](docs/lovable_build_spec.md)               | Original Lovable build prompt, with notes on what has changed since                      |
| [`CLAUDE.md`](CLAUDE.md)                                                 | Working rules: stack, conventions, database workflow, branches and commits, copy rules   |
| [`.lovable/plan.md`](.lovable/plan.md)                                   | Latest Lovable plan (visual and copy refresh)                                            |
| [`src/routes/`](src/routes)                                              | Pages: `/` redirects to `/en`, `/es` or `/sr`; landing page and legal pages per language |
| [`src/components/landing/`](src/components/landing)                      | Landing page sections, waitlist form, cookie banner                                      |
| [`src/i18n/`](src/i18n)                                                  | All site copy, one JSON file per language                                                |
| [`src/lib/`](src/lib)                                                    | Waitlist server function, analytics, attribution, consent, A/B assignment, SEO           |
| [`src/config/site.ts`](src/config/site.ts)                               | GTM ID, country list, form options                                                       |
| [`src/experiments/config.ts`](src/experiments/config.ts)                 | The active experiment and the hero copy each variant renders                             |
| [`supabase/migrations/`](supabase/migrations)                            | Database schema as SQL migrations                                                        |
| [`supabase/checks/`](supabase/checks)                                    | SQL to verify the exporter role, and tests of the data checks (scratch database only)    |
| [`scripts/`](scripts)                                                    | Tracking smoke test; SQL generator for the exporter password                             |

## 📊 Analytics & experiments

The soft launch measures behaviour with an A/A test (`soft_launch_aa_v1`): visitors who accept
analytics cookies get a visitor ID and a deterministic variant (`A1` / `A2`, both the current
hero), logged once in Supabase `ab_exposures` and sent with every `dataLayer` event and signup.
`?qa=1` marks your own browser as internal traffic (`?qa=0` clears it). What the site does is in
[`docs/soft_launch_tracking_spec.md`](docs/soft_launch_tracking_spec.md); the event contract and
schema are in [`docs/00_data_architecture.md`](docs/00_data_architecture.md); methodology and
decision rules live in the analysis repo (`08_ab_test_plan.md`).

Two checks show whether the data can be trusted:

- **Data checks:** `select * from analytics.v_data_quality;` in the Supabase SQL Editor. One row per
  check; `status` must be `pass`. It reports faulty rows only, never results.
- **Smoke test:** `bun run test:tracking -- --base-url=https://hipnomad.com` walks through the site in
  a real browser. Run it by hand after a deploy that touches tracking and before a new variant goes
  live. Every run writes internal rows to the database.

## 🔐 Data & Privacy

Email addresses live only in Supabase table `waitlist_signups`, are used only for launch
notification, and are not exported for analysis. Attribution data is stored without
personal data so it can be joined with GA4. Details in
[`docs/00_data_architecture.md`](docs/00_data_architecture.md).
