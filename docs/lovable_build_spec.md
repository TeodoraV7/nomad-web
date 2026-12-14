# Lovable build spec (original)

The prompt the site was first built from in Lovable, kept verbatim as a record of the original
requirements. **It is not the current source of truth.** Where it disagrees with the code,
[`../CLAUDE.md`](../CLAUDE.md) or [`00_data_architecture.md`](00_data_architecture.md), those win.

Known differences from the current site:

| Spec says                                                                            | Current state                                                                                                                                                                                                   |
| ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Brand: NOMAD                                                                         | Hip NOMAD (renamed on 2026-12-14).                                                                                                                                                                              |
| "hip seat carrier", "hip seat that takes the weight off your arm"                    | Hip NOMAD is a **soft hip sling** (single shoulder strap, fabric seat). No hip-seat, rigid-platform or waist-belt language (see `.lovable/plan.md`).                                                            |
| Earthy palette (sand, stone, olive, charcoal, terracotta), bold condensed headings   | Redesigned: Open Sans throughout; vanilla and sand backgrounds, sage brand colour, copper calls to action (see `src/styles.css` and the Styling rules in `../CLAUDE.md`).                                       |
| One table `waitlist_signups` in Lovable Cloud with UTM fields and `consent_given_at` | Own Supabase project, three tables (`waitlist_signups`, `signup_attribution`, `consent_log`) written by the `join_waitlist` RPC (see [`00_data_architecture.md`](00_data_architecture.md)).                     |
| Use cases: 3–4 cards — City, Trail, Travel, Work & explore                           | "Everyday moments": City walks, Outdoor time, Café & errands, Trips (last); text cards without photos, after a How it works section and a product details section. Page order: see `docs/07_website_inputs.md`. |

---

## Original prompt

Build a multilingual pre-launch landing page with waitlist for NOMAD — a premium hip sling carrier (hip seat carrier) for parents of children aged 1–4. Always call the product a "carrier" / "hip carrier", never "baby carrier".

### Brand & design direction

- Brand: NOMAD. Audience: modern parents who live on the move with their kids — city life, nature adventures, travel, digital nomads working and exploring with children.
- Feel: premium but cool. Think outdoor/travel lifestyle brand meets urban design: confident typography (bold condensed or geometric sans for headings, clean sans for body), earthy palette (sand, stone, olive/moss, charcoal, one warm accent like terracotta or burnt orange), generous whitespace, subtle texture/grain, large lifestyle imagery.
- Imagery: generate lifestyle images — parent carrying toddler on hip in a city street, on a mountain trail, at an airport/train station, in a café with laptop. No identifiable real people or brands.
- Fully responsive, mobile-first (most traffic will come from Instagram/WhatsApp on phones).

### Page sections (single page)

1. Header: NOMAD logo (wordmark), language switcher (EN / ES / SR), "Join the waitlist" CTA button.
2. Hero: headline + subheadline around freedom of movement with a toddler (city, trail, travel), primary CTA "Join the waitlist", secondary "Learn more". Small price anchor: "From €79".
3. The problem: toddlers 1–4 want up-and-down constantly; carrying on one arm strains shoulders/back; full carriers are bulky for quick carries.
4. The solution / key features: hip seat that takes the weight off your arm, improved shoulder ergonomics, packs small for travel, quick on/off, premium durable materials.
5. Use cases: 3–4 cards — City, Trail, Travel, Work & explore.
6. Pricing teaser: "From €79" with explanation that final price depends on model, materials and accessories (accessories line coming). No checkout.
7. Safety & standards: state that NOMAD is being developed to meet EU safety standard EN 13209-2 and to use OEKO-TEX Standard 100 materials. Do NOT claim it is already certified.
8. FAQ (accordion): when does it launch, what age/weight range, price, which countries ship first (Spain and Serbia first, then wider EU), how is my data used.
9. Waitlist form section (also anchor target for all CTAs).
10. Footer: links to Privacy Policy, Cookie Policy, Legal notice (placeholder pages), Instagram placeholder link.

### Internationalization

- Languages: English (default), Spanish, Serbian (Latin script). Routes /en, /es, /sr; detect browser language on first visit, remember choice.
- All copy in translation files (one JSON per language), no hardcoded strings. Write natural, native-sounding copy for each language.

### Waitlist

- Fields: email (required), country (dropdown, Spain and Serbia on top), child age range (under 1 / 1–2 / 2–3 / 3–4 / 4+), main use (City / Nature & hiking / Travel / All of these), GDPR consent checkbox (required, unchecked by default) linking to Privacy Policy.
- Store submissions in a Lovable Cloud database table `waitlist_signups` with: email, country, child_age, main_use, language, utm_source, utm_medium, utm_campaign, utm_content, utm_term, referrer, landing_path, hero_variant, consent_given_at, created_at. Unique on email (friendly message if already signed up). Validate email; add basic spam protection (honeypot field).
- Capture UTM params and document.referrer on first landing and persist them for the session so they're attached to the signup.
- Success state: thank-you message + "Share with a friend" (WhatsApp share link and copy link).

### Analytics (Google Tag Manager, ready but not yet active)

- Read GTM container ID from a single config constant/env var `VITE_GTM_ID`. If empty, don't load GTM, but still push events to window.dataLayer so tracking can be verified.
- Google Consent Mode v2: set defaults BEFORE GTM loads — ad_storage, ad_user_data, ad_personalization, analytics_storage all 'denied'. Cookie banner (on-brand, bottom) with Accept all / Reject all / Customize (Analytics, Marketing toggles). On choice push gtag('consent','update', …), store choice, allow reopening via "Cookie settings" link in footer.
- dataLayer events (snake_case, with `language` and `hero_variant` on every event):
  - `cta_click` {cta_location: header|hero|pricing|footer, cta_text}
  - `section_view` {section_name} — fire once per section when 50% visible
  - `language_switch` {from_language, to_language}
  - `faq_open` {question_id}
  - `waitlist_form_start` {} — first interaction with the form
  - `waitlist_signup` {country, child_age, main_use}
  - `waitlist_error` {error_type}
  - `share_click` {channel: whatsapp|copy_link}
- Put all tracking in one small analytics module (track(eventName, params)) so it's easy to audit.

### A/B test readiness

- Hero headline/subheadline defined as variants in a config (variant "a" and "b", both translated). Assign each visitor to a variant 50/50 on first visit, persist it, allow override via ?variant=a|b URL param, expose as `hero_variant` on all events and in the waitlist record. Include a config flag to disable the experiment (everyone gets "a").

### Quality

- Fast, accessible (semantic HTML, alt text, keyboard-accessible accordion and form), good SEO meta tags per language with hreflang, Open Graph image.
