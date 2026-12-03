# NOMAD — Pre-Launch Website

## 📋 Project Description

Multilingual (EN / ES / SR) pre-launch landing page with a waitlist for **NOMAD**, a premium soft
hip sling carrier for parents of children aged 1–4, sold online in the EU. Spain and Serbia are the
first markets.

The website is the behavioural test in the
[**Hip Sling Carrier Market Validation**](https://github.com/TeodoraV7/hip-sling-market-analysis)
project. The survey there is a kill gate built on stated preference. This site is the next and
cheaper test: it measures what people actually do (waitlist signups, conversion by channel and
messaging variant, and cost per signup once paid traffic runs). It covers **Phase 5 (Landing Page
& Pre-Order Test)** and the infrastructure for **Phase 6 (A/B Testing & Email Campaign)**.

## 🗂️ Status

The site is a **first version**: every area is still in progress and the design will change.

| Area                  | Description                                                                                 | Status         |
| --------------------- | ------------------------------------------------------------------------------------------- | -------------- |
| Landing page          | Single page in EN / ES / SR, language detection, SEO with hreflang                          | 🟡 In Progress |
| Waitlist              | Form → server function → Supabase (`join_waitlist` RPC), honeypot, duplicate check          | 🟡 In Progress |
| Attribution           | UTM parameters, referrer and landing path stored with every signup                          | 🟡 In Progress |
| Hero A/B test         | Variants `a` / `b`, 50/50 split, `?variant=` override, on every event and signup            | 🟡 In Progress |
| Consent               | Consent Mode v2 (default denied), cookie banner; waitlist consent recorded in `consent_log` | 🟡 In Progress |
| Analytics             | `dataLayer` events are live; GTM / GA4 container not configured yet                         | 🟡 In Progress |
| Legal pages           | Privacy, Cookie and Legal pages are placeholders                                            | 🟡 In Progress |
| Double opt-in & email | Confirmation flow and email tool sync (Brevo)                                               | 🟡 In Progress |
| Pre-order             | A pre-order or deposit signal; the site collects waitlist intent only                       | 🟡 In Progress |
| Warehouse export      | Website data into BigQuery (built in the analysis repo)                                     | 🟡 In Progress |

**Legend:** 🟢 Done · 🟡 In Progress · ⚪ Not Started

## 🛠️ Tools & Stack

- **App:** TanStack Start (React 19, SSR, server functions), TanStack Router, TypeScript
- **UI:** Tailwind CSS v4, shadcn/ui, lucide icons
- **Database:** Supabase (Postgres), own project, RLS on every table
- **Analytics:** `dataLayer` → Google Tag Manager → GA4 (Consent Mode v2)
- **Editing & hosting:** [Lovable](https://lovable.dev/projects/411dd03c-1504-4249-bcdc-9e8da7a16f4f), synced with this repository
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

Branch, commit and database workflow rules are in [`CLAUDE.md`](CLAUDE.md).

## 📁 Repository Structure

| Path                                                           | Contents                                                                                 |
| -------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| [`docs/00_data_architecture.md`](docs/00_data_architecture.md) | Supabase schema, event contract, attribution and A/B, path to BigQuery, privacy          |
| [`docs/lovable_build_spec.md`](docs/lovable_build_spec.md)     | Original Lovable build prompt, with notes on what has changed since                      |
| [`CLAUDE.md`](CLAUDE.md)                                       | Working rules: stack, conventions, database workflow, branches and commits, copy rules   |
| [`.lovable/plan.md`](.lovable/plan.md)                         | Latest Lovable plan (visual and copy refresh)                                            |
| [`src/routes/`](src/routes)                                    | Pages: `/` redirects to `/en`, `/es` or `/sr`; landing page and legal pages per language |
| [`src/components/landing/`](src/components/landing)            | Landing page sections, waitlist form, cookie banner                                      |
| [`src/i18n/`](src/i18n)                                        | All site copy, one JSON file per language                                                |
| [`src/lib/`](src/lib)                                          | Waitlist server function, analytics, attribution, consent, A/B assignment, SEO           |
| [`src/config/site.ts`](src/config/site.ts)                     | GTM ID, A/B switch, country list, form options                                           |
| [`supabase/migrations/`](supabase/migrations)                  | Database schema as SQL migrations                                                        |

## 🔐 Data & Privacy

Email addresses live only in Supabase table `waitlist_signups`, are used only for launch
notification, and are not exported for analysis. Attribution data is stored without
personal data so it can be joined with GA4. Details in
[`docs/00_data_architecture.md`](docs/00_data_architecture.md).
