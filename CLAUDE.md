# CLAUDE.md — NOMAD web

Višejezični pre-launch landing sajt sa waitlistom za **NOMAD**, soft hip sling carrier za roditelje
dece od 1 do 4 godine. Sajt se razvija paralelno u **Lovable-u** (vizuelni editor, AI izmene) i
ovde (Claude Code). Podaci se čuvaju u **sopstvenom Supabase projektu** (ne u Lovable Cloud bazi).

- `README.md`: originalni spec/prompt sa kojim je sajt napravljen u Lovable-u (sekcije, i18n,
  waitlist, analitika, A/B). Delimično zastareo: šema baze i pozicioniranje proizvoda su se
  promenili, pa važi ono što piše ovde.
- `.lovable/plan.md`: poslednji Lovable plan (redizajn: boje, tipografija, copy).
- `AGENTS.md`: Lovable upravlja blokom između `LOVABLE:BEGIN/END`; ne menjaj ga ručno.

## Stack

| Sloj             | Tehnologija                                                                                         |
| ---------------- | --------------------------------------------------------------------------------------------------- |
| Framework        | **TanStack Start** (React 19, SSR, server funkcije) + TanStack Router (file-based)                  |
| Build            | Vite 8 preko `@lovable.dev/vite-tanstack-config`, Nitro (default target: Cloudflare)                |
| Jezik            | TypeScript, vrlo strog `tsconfig` (vidi Konvencije koda)                                            |
| Stil             | Tailwind CSS v4 (tokeni u `src/styles.css`, `@theme inline`), shadcn/ui (`new-york`), lucide ikone  |
| Forme/validacija | Ručna validacija na klijentu + **zod** na serveru                                                   |
| Podaci           | Supabase (Postgres) preko `@supabase/supabase-js`; upis isključivo kroz RPC sa service role ključem |
| Analitika        | `window.dataLayer` + GTM (opciono, `VITE_GTM_ID`), Google Consent Mode v2                           |
| Package manager  | **bun** (`bun.lock`, `bunfig.toml`). README pominje npm, ali lockfile je bun                        |

Nema test frameworka.

## Komande

```bash
bun install          # instalacija (bunfig: paketi mlađi od 24h se preskaču)
bun run dev          # dev server
bun run lint         # ESLint + Prettier (preko eslint-plugin-prettier)
bunx tsc --noEmit    # typecheck (Vite build NE proverava tipove)
bun run build        # produkcioni build
bun run format       # prettier --write .
```

Pre svakog commita koji ide ka `main`-u: `bun run lint`, `bunx tsc --noEmit` i `bun run build`
moraju da prođu.

## Struktura

```
src/
  routes/                  file-based rute (vidi src/routes/README.md)
    __root.tsx             HTML shell, fontovi, Consent Mode bootstrap skripta
    index.tsx              "/" → detekcija jezika → redirect na /en | /es | /sr
    $lang.tsx              layout: Header, Footer, CookieBanner, LandingProvider
    $lang.index.tsx        landing (Hero, Problem, Solution, UseCases, Pricing, Safety, Faq, WaitlistForm)
    $lang.{privacy,cookies,legal}.tsx   placeholder pravne stranice
  routeTree.gen.ts         AUTO-GENERISAN, ne menjati ručno
  components/landing/      komponente landing stranice + LandingContext (locale, t, heroVariant)
  components/ui/           shadcn/ui komponente
  config/site.ts           GTM_ID, SITE_URL, A/B flag, liste zemalja, CHILD_AGES, MAIN_USES
  i18n/{en,es,sr}.json     SAV tekst sajta; index.ts: LOCALES, detekcija, localStorage
  lib/
    waitlist.functions.ts  server funkcija joinWaitlist (zod + honeypot + RPC)
    locale.functions.ts    server funkcija za Accept-Language detekciju
    analytics.ts           jedini modul za tracking: track(), updateConsent(), bootstrap skripta
    attribution.ts         UTM + referrer u sessionStorage (prvo sletanje)
    consent.ts             cookie izbor u localStorage
    experiment.ts          hero A/B dodela (?variant= > localStorage > 50/50)
    seo.ts                 buildHead(): meta, OG, canonical, hreflang
  integrations/supabase/   AUTO-GENERISANO od Lovable-a (vidi Supabase)
  start.ts                 request middleware: error handler + CSRF zaštita server funkcija
  server.ts                SSR entry wrapper (lepa 500 stranica)
supabase/
  config.toml              project_id
  migrations/              SQL migracije (primenjuju se RUČNO, vidi dole)
```

## Konvencije koda

- **Server kod**: `*.functions.ts` = `createServerFn` (ulazi u client bundle kao RPC stub, pa
  bez top-level importa server-only modula). `*.server.ts` = samo server. `supabaseAdmin` se
  učitava dinamički unutar handlera:
  `const { supabaseAdmin } = await import("@/integrations/supabase/client.server");`
  Ne koristi Next.js paket `server-only` (ESLint ga blokira).
- **TS strogost**: `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`,
  `noPropertyAccessFromIndexSignature`. Zato `import.meta.env["VITE_X"]` i `process.env["X"]`
  sa uglastim zagradama.
- **Importi** preko aliasa `@/` (→ `src/`).
- **Prettier**: širina 100, dvostruki navodnici, `;`, trailing commas.
- **Rute**: TanStack konvencije (`$param`, `{-$opt}`, `$` splat). Nema `src/pages/` niti
  Next/Remix layouta.
- **i18n**: nema hardkodovanog teksta u komponentama. Svaki novi ključ se dodaje u **sva tri**
  fajla (`en`, `es`, `sr`). `Dictionary = typeof en`, pa je `en.json` izvor tipova. Srpski je
  **latinica** (`sr-Latn`). Sva tri fajla trenutno imaju iste ključeve i tako treba da ostane.
- **Analitika**: sve ide kroz `track()` iz `lib/analytics.ts`. Novi događaj prvo dodaj u
  `AnalyticsEvent` union. Imena su `snake_case`, a `language` i `hero_variant` se dodaju
  automatski.
- **Stil**: koristi semantičke tokene i postojeće utility klase (`container-nomad`, `display-lg`,
  `eyebrow`, `grain`, boje `moss`, `sand`, `terracotta`...) iz `src/styles.css`, ne hex vrednosti.
- **`vite.config.ts`**: ne dodaji pluginove koje Lovable config već uključuje (React, Tailwind,
  tsconfig paths, Nitro...), jer se app tada lomi zbog duplikata.

## Supabase

### Pristup i bezbednost

- **RLS je uključen na svim tabelama, a polisa nema.** `anon` i `authenticated` nemaju nikakav
  pristup. Browser klijent (`integrations/supabase/client.ts`) **ne može** da čita ni piše waitlist
  podatke, i tako treba da ostane.
- Jedini put upisa: `WaitlistForm` → server fn `joinWaitlist` (zod validacija, honeypot polje
  `website`) → `supabaseAdmin.rpc("join_waitlist", { p })` → `SECURITY DEFINER` funkcija upisuje
  sve tri tabele u jednoj transakciji. `EXECUTE` ima samo `service_role`.
- Duplikat email-a → Postgres `23505` → `{ ok: false, error: "duplicate" }` (prijateljska poruka).
- Novo čitanje (npr. admin pregled ili export) ide samo na serveru, preko `supabaseAdmin`. Ako
  nešto mora sa klijenta, dodaj eksplicitnu RLS polisu u migraciji, nikad ne gasi RLS.

### Šema (`public`), izvor: `supabase/migrations/20260929_init_waitlist.sql`

**`waitlist_signups`**: jedina tabela sa PII podacima.

| Kolona                            | Tip                                  | Napomena                                                                                      |
| --------------------------------- | ------------------------------------ | --------------------------------------------------------------------------------------------- |
| `id`                              | uuid PK                              | `gen_random_uuid()`                                                                           |
| `email`                           | citext NOT NULL UNIQUE               | case-insensitive (ekstenzija `citext`)                                                        |
| `country`                         | text NOT NULL                        | ISO-2 kod ili `OTHER` (`config/site.ts`)                                                      |
| `child_age`                       | text                                 | `under_1` · `1_2` · `2_3` · `3_4` · `4_plus`                                                  |
| `main_use`                        | text                                 | `city` · `nature` · `travel` · `all`                                                          |
| `language`                        | text NOT NULL                        | `en` · `es` · `sr`                                                                            |
| `status`                          | text NOT NULL default `pending`      | CHECK: `pending` · `confirmed` · `unsubscribed` (za budući double opt-in, sada se ne koristi) |
| `confirmed_at`, `unsubscribed_at` | timestamptz                          | rezervisano za double opt-in                                                                  |
| `created_at`                      | timestamptz NOT NULL default `now()` |                                                                                               |

**`signup_attribution`**: **bez PII**, može da se spaja sa GA4. 1:1 sa signup-om.

| Kolona                                                                | Tip                                                   | Napomena                                            |
| --------------------------------------------------------------------- | ----------------------------------------------------- | --------------------------------------------------- |
| `signup_id`                                                           | uuid PK, FK → `waitlist_signups.id` ON DELETE CASCADE |                                                     |
| `utm_source`, `utm_medium`, `utm_campaign`, `utm_content`, `utm_term` | text                                                  | iz `lib/attribution.ts`                             |
| `referrer`, `landing_path`                                            | text                                                  | prvo sletanje u sesiji                              |
| `hero_variant`                                                        | text                                                  | `a` · `b`                                           |
| `ga_client_id`, `ga_session_id`                                       | text                                                  | trenutno uvek `null` (popunjava se kad se doda GTM) |
| `created_at`                                                          | timestamptz NOT NULL default `now()`                  |                                                     |

**`consent_log`**: GDPR dokaz pristanka.

| Kolona           | Tip                                                         | Napomena                                                                              |
| ---------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `id`             | uuid PK                                                     |                                                                                       |
| `signup_id`      | uuid NOT NULL, FK → `waitlist_signups.id` ON DELETE CASCADE |                                                                                       |
| `consent_type`   | text NOT NULL                                               | trenutno `waitlist_email`                                                             |
| `granted`        | boolean NOT NULL                                            |                                                                                       |
| `policy_version` | text NOT NULL                                               | šalje ga `waitlist.functions.ts` (trenutno `2026-09-v0`), u funkciji je fallback `v0` |
| `created_at`     | timestamptz NOT NULL default `now()`                        |                                                                                       |

**Funkcija `join_waitlist(p jsonb) returns uuid`**: `SECURITY DEFINER`, `search_path = public`.
Čita ključeve iz `p` (email, country, child*age, main_use, language, utm*\*, referrer,
landing_path, hero_variant, ga_client_id, ga_session_id, policy_version) i vraća `id` novog
signup-a.

Pravila za šemu:

- PII (email, ime, IP, telefon...) ide **samo** u `waitlist_signups`. `signup_attribution` mora
  ostati bez PII.
- Brisanje reda iz `waitlist_signups` kaskadno briše atribuciju i consent log (pravo na brisanje).
- `child_age`, `main_use` i `country` nemaju CHECK u bazi. Dozvoljene vrednosti definišu
  `config/site.ts` i zod šema. Nova vrednost = izmena u `config/site.ts` i u sva tri i18n fajla.
- Kad se promeni Privacy Policy, podigni `policy_version` u `waitlist.functions.ts`.
- Novo polje u formi znači: migracija (kolona + izmena `join_waitlist`), zod šema, payload u
  `joinWaitlist`, forma i i18n. Sve to mora da ide zajedno.

### Migracije

- Migracije se trenutno **primenjuju ručno u Supabase SQL Editoru**. Fajl u `supabase/migrations/`
  je zapis onoga što je primenjeno. U zaglavlju napiši `-- Applied manually in Supabase SQL Editor on YYYY-MM-DD`.
- Nova migracija = **novi fajl** `YYYYMMDDHHMMSS_opis.sql` (Supabase CLI format). Nikad ne menjaj
  već primenjenu migraciju.
- Redosled: napiši migraciju → primeni je u Supabase-u → regeneriši tipove → tek onda na `main`
  pushuj kod koji je koristi (`main` se sinhronizuje sa Lovable-om i deploy-uje se).
- Pisati idempotentno gde može (`if not exists`, `create or replace`). Za nove funkcije uvek
  `revoke ... from public, anon, authenticated` plus eksplicitni `grant`.

### Generisani fajlovi i env

- `src/integrations/supabase/*` generiše Lovable (`client.ts`, `client.server.ts`,
  `auth-middleware.ts`, `previewAuthStorage.ts`). **Ne menjati ručno.** `auth-middleware.ts` se
  trenutno ne koristi (sajt nema login).
- `types.ts` se generiše iz baze (`supabase gen types typescript --project-id <id>` ili kroz
  Lovable). **Poznat problem:** trenutno je prazan (nema tabela ni funkcija) jer nije regenerisan
  posle ručne migracije, pa `rpc("join_waitlist")` nije tipiziran. Regeneriši ga posle svake
  promene šeme.
- Env promenljive:
  - `.env` (commitovan): `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_PROJECT_ID` i
    `VITE_` varijante. Publishable ključ je javan po dizajnu.
  - `SUPABASE_SERVICE_ROLE_KEY`: **samo server, nikad u repo.** Bez njega `joinWaitlist` puca.
    Postavlja se kao secret u Lovable-u / hostingu, a lokalno u `.env.local` (gitignored kroz `*.local`).
  - Opciono: `VITE_GTM_ID` (prazno = GTM se ne učitava, dataLayer i dalje radi) i
    `VITE_SITE_URL` (apsolutni canonical/OG URL-ovi).

## Lovable sinhronizacija

- GitHub repo `TeodoraV7/nomad-web` je povezan sa Lovable projektom. **`main` je povezana grana:**
  svaki commit na `main` se pojavljuje u Lovable editoru, a Lovable izmene stižu na `main` kao
  commitovi od `gpt-engineer-app[bot]` / `Lovable`.
- Lovable može da pushuje na `main` u bilo kom trenutku. Pre rada i pre merge-a uradi
  `git fetch origin main` i **merge** (ne rebase).

## Pravila za commitove

1. **Nikad ne prepisuj objavljenu istoriju**: bez `push --force`, bez rebase/amend/squash
   commitova koji su već pushovani. To lomi istoriju na Lovable strani i gubi se istorija projekta.
   Ispravka greške = novi commit (ili `git revert`).
2. **Ne pushuj direktno na `main`** bez izričite dozvole. Radi na posebnoj grani (Claude sesije:
   `claude/...`). U `main` se ulazi preko PR-a, a merge radi čovek, ne agent.
3. **`main` mora uvek da radi**: lint, typecheck i build prolaze, i nema koda koji zavisi od
   migracije koja još nije primenjena u Supabase-u.
4. **Format poruke** (prati postojeću istoriju):
   - na engleskom, u imperativu, prvo slovo veliko, bez tačke na kraju, do ~72 karaktera;
   - opcioni prefiks oblasti: `Waitlist:`, `DB:`, `i18n:`, `SEO:`, `Analytics:`, `UI:`;
   - telo (posle praznog reda) objašnjava **zašto**, ako to nije očigledno.
   - Primeri iz istorije: `Add waitlist schema migration`, `Waitlist: use join_waitlist RPC`,
     `Restore start.ts without Cloud auth middleware`.
5. **Jedan commit = jedna logička celina.** Izmena šeme ide u isti commit (ili isti PR) sa
   regenerisanim `types.ts` i kodom koji je koristi.
6. **Nikad ne commituj tajne**: service role ključ, `.env.local`, tokene. `.env` sme da sadrži
   samo javne (publishable) vrednosti.
7. **Lockfile**: `package.json` i `bun.lock` idu zajedno. Ne pravi `package-lock.json`. Ne dodaj
   izuzetke u `minimumReleaseAgeExcludes` (`bunfig.toml`) bez pitanja.
8. **Ne commituj ručne izmene generisanih fajlova** (`routeTree.gen.ts`,
   `src/integrations/supabase/*` osim regenerisanog `types.ts`).

## Pravila za sadržaj i brend

- Proizvod je **"hip sling carrier"** / **"carrier"**, a **nikad "baby carrier"**. Prema poslednjem
  Lovable planu to je **soft** sling: bez opisa tipa hip-seat, kruta platforma ili pojas oko struka.
- Bezbednost: NOMAD se **razvija tako da ispuni** EN 13209-2 i OEKO-TEX® Standard 100. **Nikad ne
  tvrdi da je već sertifikovan.**
- Cena: "From €79" / "Od €79". Nema checkout-a.
- Prvo se isporučuje u Španiju i Srbiju, zatim u ostatak EU.
- GDPR: consent checkbox je obavezan i podrazumevano neoznačen. Consent Mode v2 podrazumevano
  stavlja sve na `denied`, a GTM se učitava tek posle bootstrap skripte u `__root.tsx`.
- Mobile-first (većina saobraćaja dolazi sa Instagrama i WhatsApp-a), pristupačnost (semantički
  HTML, alt tekstovi, tastatura) i SEO po jeziku (hreflang, kroz `buildHead`).
