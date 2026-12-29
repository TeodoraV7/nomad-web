# CLAUDE.md — Hip NOMAD website

Multilingual (EN / ES / SR) pre-launch landing page with a waitlist for **Hip NOMAD**, a premium soft
hip sling carrier for children aged 1–4. The site is developed in parallel in **Lovable** (visual
editor, AI edits) and here in Claude Code. Data is stored in the **owner's own Supabase project**,
not in a Lovable Cloud database.

Documentation map:

- [`docs/00_data_architecture.md`](docs/00_data_architecture.md): Supabase schema, event contract,
  attribution and A/B, path to BigQuery, privacy. Source of truth for data; imported below.
- [`README.md`](README.md): project overview and status.
- [`docs/07_website_inputs.md`](docs/07_website_inputs.md): survey findings behind the copy, benefit
  order and page structure (Phase 2 website inputs from the analysis repo).
- [`docs/lovable_build_spec.md`](docs/lovable_build_spec.md): the original Lovable prompt. Outdated
  where its header says so.
- [`.lovable/plan.md`](.lovable/plan.md): latest Lovable plan (visual and copy refresh).
- [`AGENTS.md`](AGENTS.md): Lovable manages the block between `LOVABLE:BEGIN/END`. Do not edit it.

## Market validation context

The site is the behavioural test (Phase 5, plus infrastructure for Phase 6) of
[`TeodoraV7/hip-sling-market-analysis`](https://github.com/TeodoraV7/hip-sling-market-analysis),
a separate repo with the survey, BigQuery pipeline and go / no-go analysis. Relevant docs there:
`docs/00_data_architecture.md` (warehouse, privacy rules), `docs/01_hypotheses.md` (kill criteria,
unit economics floor), `docs/05_competitive_pricing.md` (competitors, category taxonomy, prices).

What this means for work here:

- The site exists to **measure behaviour**: signups, conversion by channel and hero variant, and
  later cost per signup. Changes to event names or parameters, UTM capture, hero variants, form
  fields or the price anchor are **experiment changes**. Keep `docs/00_data_architecture.md` in
  sync and tell the user, so the change can be recorded in the analysis repo.
- Ingestion and transformation of website data into BigQuery belong in the analysis repo, not here.
- Survey findings are not final. Do not put survey statistics on the site.

## Stack

| Layer              | Technology                                                                                            |
| ------------------ | ----------------------------------------------------------------------------------------------------- |
| Framework          | **TanStack Start** (React 19, SSR, server functions) + TanStack Router (file-based)                   |
| Build              | Vite 8 via `@lovable.dev/vite-tanstack-config`, Nitro (default target: Cloudflare)                    |
| Language           | TypeScript with a very strict `tsconfig` (see Code conventions)                                       |
| Styling            | Tailwind CSS v4 (tokens in `src/styles.css`, `@theme inline`), shadcn/ui (`new-york`), lucide icons   |
| Forms / validation | Hand-written client validation + **zod** on the server                                                |
| Data               | Supabase (Postgres) via `@supabase/supabase-js`; writes only through an RPC with the service role key |
| Analytics          | `window.dataLayer` + GTM (optional, `VITE_GTM_ID`), Google Consent Mode v2                            |
| Package manager    | **bun** (`bun.lock`, `bunfig.toml`)                                                                   |
| Hosting            | **Cloudflare Workers** (`nomad-web`, Workers Builds from GitHub) at hipnomad.com; Lovable preview     |

Unit tests use bun's built-in runner (`bun test`, files in `tests/`); there are only a few.

## Commands

```bash
bun install          # install (bunfig skips package versions younger than 24h)
bun run dev          # dev server
bun run lint         # ESLint + Prettier (via eslint-plugin-prettier)
bunx tsc --noEmit    # typecheck (the Vite build does NOT check types)
bun run build        # production build
bun test             # unit tests (tests/*.test.ts)
bun run format       # prettier --write .
bun run test:tracking -- --base-url=https://hipnomad.com  # tracking smoke test, by hand only: writes internal rows
bun run build:cloudflare  # production build for hipnomad.com (sets VITE_SITE_URL, VITE_GTM_ID)
bunx wrangler dev    # run the built Worker locally (after a build; secrets from .dev.vars)
bun run deploy       # build:cloudflare + wrangler deploy (normally Workers Builds does this)
```

Before anything is merged into `main`: `bun run lint`, `bunx tsc --noEmit`, `bun test` and
`bun run build` must pass.

## Structure

```
src/
  routes/                  file-based routes (see src/routes/README.md)
    __root.tsx             HTML shell, fonts, Consent Mode bootstrap script
    index.tsx              "/" → language detection → redirect to /en | /es | /sr
    $lang.tsx              layout: Header, Footer, CookieBanner, LandingProvider
    $lang.index.tsx        landing (Hero, EverydayLife, Solution, Pricing, Accessories, Safety, Faq, WaitlistForm, StickyCta)
    $lang.{privacy,cookies,legal}.tsx   placeholder legal pages
  routeTree.gen.ts         AUTO-GENERATED, never edit by hand
  components/landing/      landing page components + LandingContext (locale, t, heroVariant)
  components/ui/           shadcn/ui components
  config/site.ts           GTM_ID, SITE_URL, HeroVariant (copy keys), country lists, CHILD_AGES, MAIN_USES, ACCESSORIES, PRODUCT_IMAGES, FEATURE_IMAGES, USE_CASES
  i18n/{en,es,sr}.json     ALL site copy; index.ts: LOCALES, detection, localStorage
  lib/
    waitlist.functions.ts  server function joinWaitlist (zod + honeypot + RPC)
    locale.functions.ts    server function for Accept-Language detection
    tracking.functions.ts  server functions logCookieConsent, logExposure (zod + service role insert)
    analytics.ts           the only tracking module: track(), updateConsent(), bootstrap script (?qa=, Consent Mode, GTM)
    attribution.ts         landing in memory; first touch in localStorage after consent; internal-traffic flag
    consent.ts             cookie choice (hn_consent, analytics only) in localStorage
    experiment.ts          visitor ID + deterministic assignment (FNV-1a, fnv1a.ts)
    seo.ts                 buildHead(): meta, OG, canonical, hreflang
  experiments/config.ts    ACTIVE_EXPERIMENT, HERO_CONTENT_BY_VARIANT, REQUIRE_CONSENT_FOR_EXPERIMENT
  integrations/supabase/   AUTO-GENERATED by Lovable (see Supabase)
  start.ts                 request middleware: error handler + CSRF protection for server functions
  server.ts                SSR entry wrapper (friendly 500 page)
supabase/
  config.toml              project_id
  migrations/              SQL migrations (see Supabase workflow)
  checks/                  SQL: verify the exporter role, test the data checks (scratch database only)
scripts/                   tracking smoke test (Playwright), SQL generator for the exporter password
docs/                      data architecture, tracking spec, GTM exports (gtm/), original build spec
wrangler.jsonc             Cloudflare Worker config (see Deployment)
.dev.vars.example          template for the gitignored .dev.vars (local Worker secrets)
.env.example               template for the gitignored .env.local (bun run dev)
tests/                     unit tests (bun test)
```

## Code conventions

- **Server code**: `*.functions.ts` = `createServerFn`. These ship to the client bundle as RPC
  stubs, so no top-level imports of server-only modules. `*.server.ts` = server only. Load
  `supabaseAdmin` dynamically inside the handler:
  `const { supabaseAdmin } = await import("@/integrations/supabase/client.server");`
  Do not use the Next.js `server-only` package (ESLint blocks it).
- **Strict TS**: `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`,
  `noPropertyAccessFromIndexSignature`. Hence `import.meta.env["VITE_X"]` and `process.env["X"]`
  with brackets.
- **Imports** use the `@/` alias (→ `src/`).
- **Prettier**: width 100, double quotes, semicolons, trailing commas.
- **Routes**: TanStack conventions (`$param`, `{-$opt}`, `$` splat). No `src/pages/` and no
  Next/Remix layouts.
- **i18n**: no hardcoded copy in components. Every new key goes into **all three** files (`en`,
  `es`, `sr`). `Dictionary = typeof en`, so `en.json` defines the types. Serbian uses **Latin
  script** (`sr-Latn`). All three files currently have identical keys; keep it that way.
- **Analytics**: everything goes through `track()` in `lib/analytics.ts`. Add a new event to the
  `AnalyticsEvent` union first, and to the event contract in `docs/00_data_architecture.md`. Names
  are `snake_case`; `experiment_id`, `variant`, `lang` and (internal traffic) `traffic_type` are
  added automatically. Never email or other personal data in a push or a log.
- **Experiments**: the running experiment is `ACTIVE_EXPERIMENT` in `src/experiments/config.ts`.
  Changing it, its variants or the hero copy a variant renders is an experiment change (record it
  in the analysis repo). Visitors are enrolled only with analytics consent.
- **Styling**: use the tokens and utility classes from `src/styles.css` (`container-nomad`,
  `display-xl`, `display-lg`, `eyebrow`, `grain`, `swipe-row`), never hex values. Design system:
  - Font: **Open Sans** only (400, 600, 700, 800 loaded in `__root.tsx`; other weights fall back).
    Headings 800 with -0.02em tracking, body 400 at 17–18px / 1.6, eyebrows 700 uppercase,
    buttons 700 without uppercase.
  - Palette: `ink` (text), `ink-soft` (secondary text), `vanilla` (page), `sand` (alternating
    sections, chips), `blush` / `mint` (soft sections and cards), `sunrise` (small accents only:
    price, badges, active language), `sage` (brand: large surfaces, footer, hero shape),
    `sage-deep` (eyebrows, links, focus ring), `olive` (icons), `copper` (primary CTA) with
    `terracotta` on hover, `tan` (borders, inputs), `dusk` (decorative only, never text).
  - Primary CTAs are copper pills with white text; secondary buttons are transparent with a 1.5px
    `ink` border. Cards and images use `rounded-lg` (1.25rem). Inputs are white with a `tan`
    border and a 2px `sage-deep` focus ring. No pure black and no pure white page background.
  - Phones (< 768 px): a row of cards is one horizontal swipe row (`swipe-row`), not a vertical
    stack; a set of photos is a grid. Hero, FAQ and the waitlist form stay vertical. The hero
    order on phones is headline, photo, text, CTAs.
  - Every text must pass WCAG AA. Never white or light text on sage, mint, blush, sunrise or tan;
    on `sage` use `ink` only. Sections with a blush, mint or sage background set
    `[--eyebrow-color:var(--ink)]` so eyebrows stay readable.
- **`vite.config.ts`**: do not add plugins the Lovable config already includes (React, Tailwind,
  tsconfig paths, Nitro…). Duplicates break the app.

## Supabase

### Rules

- **RLS is on for every table and there are no policies.** The browser client
  (`integrations/supabase/client.ts`) cannot read or write waitlist data, and must not be given
  access. Never disable RLS.
- Writes go only through server functions with `supabaseAdmin`: `WaitlistForm` → `joinWaitlist` →
  `rpc("join_waitlist")`, and `logCookieConsent` / `logExposure` (`tracking.functions.ts`) →
  `cookie_consent_log` / `ab_exposures`. New reads (admin view, export) run on the server with `supabaseAdmin`. If something truly must run
  from the browser, add an explicit RLS policy in a migration.
- Personal data goes **only** into `waitlist_signups`. `signup_attribution` stays free of it.
- `country`, `child_age`, `main_use` and `first_accessory` have no CHECK constraint. Allowed values
  live in `src/config/site.ts` and the zod schema. A new value means updating `config/site.ts` and
  all three i18n files.
- When the Privacy Policy changes, bump `policy_version` in `waitlist.functions.ts`.
- A new form field means, together: migration (column + updated `join_waitlist`), zod schema,
  payload in `joinWaitlist`, form, i18n, and `docs/00_data_architecture.md`.

### Export access and data checks

- The export job in the analysis repo logs in as `analytics_exporter`, which can read only the views
  in schema `analytics`. Those views bypass RLS: never add email or other personal data to one. A new
  view needs its own grant. After any change there, the user runs
  `supabase/checks/verify_analytics_exporter.sql` in the SQL Editor.
- `analytics.v_data_quality` holds the data checks, one row per check. A new experiment or variant
  must be added to its `allowed` list (a migration) **before** it goes live.
- After a change to tracking, consent or the experiment, run the smoke test
  (`bun run test:tracking`) against the deployed site, or against `wrangler dev` for a variant that is
  not live. It writes internal rows, so never put it in CI or on a schedule.
- Every published GTM version is exported to `docs/gtm/` (see its README).

### Migration workflow

- Every schema change is a **new file** in `supabase/migrations/`, named `YYYYMMDDHHMMSS_name.sql`
  (Supabase CLI format). Never edit a migration that has already been applied.
- The first migration (`20260929_init_waitlist.sql`) was applied manually in the Supabase SQL
  Editor. Until the Supabase CLI is linked to the project, keep doing that and add
  `-- Applied manually in Supabase SQL Editor on YYYY-MM-DD` to the file header. Once linked,
  apply with `supabase db push`.
- Lovable can also change the schema when Supabase is connected. Use one path per change, and make
  sure the migration file always lands in `supabase/migrations/`.
- Order: write the migration → apply it in Supabase → regenerate `types.ts` → only then merge code
  that depends on it into `main` (`main` syncs with Lovable and is deployed).
- Write migrations idempotently where possible (`if not exists`, `create or replace`). For new
  functions always `revoke ... from public, anon, authenticated` plus an explicit `grant`.

### Generated files and environment

- `src/integrations/supabase/*` is generated by Lovable (`client.ts`, `client.server.ts`,
  `auth-middleware.ts`, `previewAuthStorage.ts`). **Do not edit by hand.** `auth-middleware.ts` is
  currently unused (the site has no login). The folder is excluded from ESLint and Prettier
  (`eslint.config.js`, `.prettierignore`), so lint and `bun run format` never touch it.
- `types.ts` is generated from the database
  (`supabase gen types typescript --project-id <id> > src/integrations/supabase/types.ts`, or via
  Lovable, or the Management API). Last regenerated on 2026-12-17 from the live database, after the
  soft launch migrations.
  Regenerate after every schema change, or `rpc("join_waitlist")` and table types go stale.
- Environment variables:
  - `.env` (committed): `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_PROJECT_ID` and their
    `VITE_` variants. The publishable key is public by design.
  - `SUPABASE_SERVICE_ROLE_KEY`: **server only, never in the repo.** `joinWaitlist` fails without
    it. Set it as a secret in Lovable and in Cloudflare (Worker settings, Variables and Secrets).
    Locally: `.env.local` for `bun run dev`, `.dev.vars` for `wrangler dev` (both gitignored).
  - Optional: `VITE_GTM_ID` (empty = GTM not loaded, `dataLayer` still works) and `VITE_SITE_URL`
    (absolute canonical / OG URLs). Both are inlined at build time. `build:cloudflare` sets
    `VITE_SITE_URL=https://hipnomad.com`; the plain `build` leaves it empty.

## Deployment (Cloudflare Workers)

- Production is the Worker `nomad-web`, built and deployed by **Workers Builds** from GitHub
  (`main`), with the custom domains **hipnomad.com** and **www.hipnomad.com** (attached in the
  dashboard, Worker, Domains, since 2026-12-21). Canonical and OG URLs use `https://hipnomad.com`
  (`VITE_SITE_URL`). Lovable keeps its own preview and hosting.
- The workers.dev URL used for peer review before launch is off (`workers_dev: false`), and
  `preview_urls` is `false`.
- Build command `bun run build:cloudflare`, deploy command `npx wrangler deploy`. Nitro (in the
  Lovable config) builds `.output/server/index.mjs` + `.output/public`, merges `wrangler.jsonc`
  into `.output/server/wrangler.json` and writes `.wrangler/deploy/config.json`, which redirects
  Wrangler to that generated file. Nitro always sets `main` and `assets` itself, so its "overridden"
  warnings for those two keys are expected.
- Do **not** add `@cloudflare/vite-plugin` or any plugin the Lovable config already includes.
- `wrangler.jsonc` holds only public values (`vars`: `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`).
  With `nodejs_compat`, vars and secrets are also available as `process.env`, which is what
  `client.server.ts` reads. The service role key is a dashboard secret.
- Lovable's build reads `wrangler.jsonc` too, so keep routes, custom domains and secrets out of it.
  The custom domains are attached in the Cloudflare dashboard; `wrangler deploy` leaves domains it
  is not told about alone.
- Local check of the production Worker: `bun run build:cloudflare`, put the key in `.dev.vars`
  (copy `.dev.vars.example`), then `bunx wrangler dev` (http://localhost:8787). With `.dev.vars`
  present, Wrangler does not read `.env`. Remove the test signup from Supabase afterwards.

### Schema and event contract

@docs/00_data_architecture.md

## Lovable sync

- The GitHub repo `TeodoraV7/nomad-web` is connected to the Lovable project. **`main` is the
  connected branch**: every commit on `main` shows up in the Lovable editor, and Lovable edits
  arrive on `main` as commits from `gpt-engineer-app[bot]` / `Lovable`.
- Lovable can push to `main` at any time. Before starting work and before merging, run
  `git fetch origin main` and **merge** it (never rebase).

## Git: branches and commits

1. **Never rewrite published history**: no `push --force`, no rebase / amend / squash of commits
   that are already pushed. It breaks history on the Lovable side and the project history is lost.
   Fix mistakes with a new commit (or `git revert`).
2. **Branch names are descriptive `snake_case`** that say what the work is, e.g.
   `website_project_update`, `waitlist_double_opt_in`, `ga4_tracking`. No `claude/…` prefixes and
   no random or generated suffixes. If a session starts on such a branch, create a descriptive one
   before the first commit.
3. **Do not push directly to `main`** without explicit permission. Work goes into `main` through a
   pull request, and a human merges it.
4. **`main` must always work**: lint, typecheck and build pass, and no code depends on a migration
   that has not been applied in Supabase yet.
5. **Commit message format** (follows the existing history):
   - English, imperative mood, capitalised, no trailing period, about 72 characters max;
   - optional area prefix: `Waitlist:`, `DB:`, `i18n:`, `SEO:`, `Analytics:`, `UI:`, `Docs:`;
   - a body after a blank line explains **why**, when it is not obvious;
   - examples from history: `Add waitlist schema migration`, `Waitlist: use join_waitlist RPC`,
     `Restore start.ts without Cloud auth middleware`.
6. **One commit = one logical change.** A schema change goes in the same commit (or the same PR) as
   the regenerated `types.ts` and the code that uses it.
7. **Never commit secrets**: service role key, `.env.local`, tokens. `.env` may hold only public
   (publishable) values.
8. **Lockfile**: `package.json` and `bun.lock` change together. Never create `package-lock.json`.
   Do not add entries to `minimumReleaseAgeExcludes` (`bunfig.toml`) without asking. Every entry
   must resolve from `registry.npmjs.org`: Lovable sometimes writes tarball URLs from its private
   cache (`europe-west4-npm.pkg.dev/lovable-core-prod/...`), which builds outside Lovable
   (Cloudflare) cannot rely on. Point them back to npmjs; the integrity hash stays the same.
9. **Do not commit hand edits to generated files** (`routeTree.gen.ts`,
   `src/integrations/supabase/*` except a regenerated `types.ts`).

## Product and copy rules

- The brand name is **Hip NOMAD** (renamed from "NOMAD" on 2026-12-14) in all copy, titles,
  metadata, share images and docs. Technical identifiers keep their names: the repo and the
  Cloudflare Worker `nomad-web`, the `nomad_lang_v1` storage key (the soft launch keys
  are `hn_*`), the `container-nomad` class and the Supabase schema. Applied migrations and
  Lovable's `.lovable/plan.md` are records and still say "NOMAD".
- The product is a **"hip sling carrier"** / **"carrier"**, **never a "baby carrier"**.
- Category (from the analysis repo's taxonomy): **hip sling / carry assist**. Single shoulder
  strap, deep fabric seat, unstructured, packs flat. It is an assisted carry: one arm stays around
  the child. It is **not** a hip seat (waist belt with a rigid or foam shelf) and **not** a soft
  structured carrier (two straps + belt, hands-free). No hip-seat, rigid-platform, waist-belt or
  hands-free language. "Carry assist" is an emerging trade term worth using for SEO beside "hip
  sling".
- **Safety**: Hip NOMAD is **being developed to meet** EN 13209-2 and to use OEKO-TEX® Standard 100
  materials. **Never claim it is certified.** The applicable standard for slings is not confirmed
  yet (EN 13209-2 vs. CEN/TR 16512), so the safety copy may change. If it does, change all three
  i18n files together.
- **No uniqueness claims on shoulder comfort.** Ergobaby Upsie and Tushbaby Liftoff already market
  padded shoulder straps. Avoid "the only", "the first" or "unlike any other"; describe concrete
  features instead.
- **Price**: "From €79" is the price anchor. For context (list prices, July 2026): Ergobaby Upsie
  €59.90 (category entry price), Wildride from €79, Nest For Rest €79–89. The target price is not
  set yet (the unit economics floor is pending in the analysis repo). Do not change the anchor
  without the user; it is an experiment variable. No checkout.
- **Markets**: Spain and Serbia first, then the wider EU.
- **GDPR**: the consent checkbox is required and unchecked by default. Emails are for launch
  notification only. Consent Mode v2 defaults everything to `denied`, and GTM loads only after the
  bootstrap script in `__root.tsx`.
- **Product photos show a prototype**, not the final carrier design. Product photos carry the
  `PrototypeNote` label (`images.prototypeNote` in the i18n files) until final product photos exist,
  except the feature photos in "Hip NOMAD steps in", where the note sits under the intro
  (`solution.prototypeNote`).
  Photos live in `public/images/` as WebP plus a PNG fallback with the same name, are listed in
  `PRODUCT_IMAGES` (`src/config/site.ts`) and are rendered with `ProductImage`. The feature photos in
  "Hip NOMAD steps in" carry their features as labels on the photo (`AnnotatedPhoto`; labels and
  the spots they point to in `FEATURE_IMAGES`, copy in `solution.callouts`). Link previews use
  `public/og-image-{en,es,sr}.jpg` (1200×630: the street photo with the label in each language);
  regenerate them when the hero photo or the label changes.
- Mobile-first (most traffic comes from Instagram and WhatsApp), accessible (semantic HTML, alt
  text, keyboard support), and SEO per language (hreflang via `buildHead`).
