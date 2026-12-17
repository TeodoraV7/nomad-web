# 07 — Website inputs

Phase 2 of the validation (website + waitlist) is built on the survey results in
[`04_findings.md`](https://github.com/TeodoraV7/hip-sling-market-analysis/blob/main/docs/04_findings.md)
(analysis repo). This document records which findings feed the website copy, layout and design.

> Source: survey closed Nov 2026, n = 99 (child age 1–4). Segment results are
> **exploratory**: segments overlap and were not pre-registered. They are used here
> as hypotheses for phase 2, not as proof. None of these numbers appear on the site.

---

## 1. Starting point: the kill gate

| Metric                 | Result  | Threshold | Status                       |
| ---------------------- | ------- | --------- | ---------------------------- |
| QIR (primary)          | 7%      | ≥ 10%     | **Kill criterion triggered** |
| Launch opt-in          | 63.6%   | —         | Strong interest              |
| Willing to pay €50+    | 57.6%   | —         | Majority                     |
| Willing to pay €80–110 | 8 of 99 | —         | **Binding constraint**       |

The QIR attrition table shows the gate fails on **price**, not on interest: most
interested respondents sit in the €50–80 band, below the €79 entry price.

**Decision logged:** phase 2 continues as an explicit follow-up test, not as a
reversal of the kill result. The question for phase 2 is whether positioning and
entry price can lift qualified intent in real behaviour (waitlist sign-ups,
later pre-orders). The go threshold for the pre-order campaign is set by the
break-even point once manufacturer quotes are in.

---

## 2. Findings → design decisions

### Who to target (segment map)

| Finding (exploratory)                                                               | Website implication                                                                                |
| ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| Parents spending 2–3 h outdoors daily: 84% opt-in, 73% WTP €50+ (strongest segment) | Core audience. Imagery and copy show **everyday outdoor life**: city walks, errands, outdoor time. |
| Parents aged 31–35 and parents of two sit in the same high zone                     | Copy tone for experienced, busy parents: short, practical, no fluff.                               |
| Travelling families: 75% WTP €50+, but not more interested                          | **Premium niche**, not the launch message. Travel moves to the last use case.                      |
| Urban parents: 74% interested, only 54% WTP €50+                                    | Most interested but price-sensitive → price shown early, with what it includes.                    |
| Parents of 3–4-year-olds: lowest WTP (41%)                                          | Copy and imagery centre on toddlers **1–2 years**.                                                 |

### What to offer (importance vs satisfaction, carrier users, n = 63)

| Attribute      | Importance | Satisfaction | Gap      | Website implication                                             |
| -------------- | ---------- | ------------ | -------- | --------------------------------------------------------------- |
| Ease of use    | 4.67       | 4.11         | **0.56** | **Lead value proposition**: quick on/off, one-handed adjustment |
| Parent comfort | 4.49       | 4.16         | 0.33     | Second message: padded shoulder strap                           |
| Child comfort  | 4.70       | 4.33         | 0.37     | Third message: deep, secure seat                                |
| Material       | 4.51       | 4.43         | 0.08     | Trust detail (OEKO-TEX), not a headline                         |
| Compactness    | 3.92       | 4.10         | —        | Lowest importance → **demoted** from the hero                   |

**Order of benefits on the page:** ease of use → parent comfort → child comfort →
materials/safety → compactness.

### Competitive context

Reference list prices: Ergobaby Upsie €59.90, Wildride €79, Tushbaby Liftoff ~USD 92,
Mabe toddler sling. The shoulder-ergonomics claim is already used by Upsie and
Tushbaby, so **ease of use** is the clearer gap to own.

---

## 3. Page structure

Goal: the target parent recognises themselves and sees the core benefit in the first
screen, with a call to action visible at every step of the scroll.

As built on 2026-12-15:

| #   | Section                      | Change                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    | Driven by                                                                     |
| --- | ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| 1   | Hero                         | Copy unchanged: it is the control for the hero A/B test. Its photo and chips changed earlier (PR #4, 2026-12-11; "Packs small" removed from the chips); the brand name in its subheadline changed to Hip NOMAD on 2026-12-14. On phones the order is headline, photo, text, CTAs since 2026-12-15 (before: photo last)                                                                                                                                                                                                                                                    | —                                                                             |
| 2   | Everyday life with a toddler | One section in two parts. **Lifestyle pitch**: title "Built for the way you actually move.", subtitle "Toddlers want up and down. And up again.", a park photo (prototype), a paragraph on how it fits the up-and-down day (stays on, deep seat on the hip, one arm around the child, the padded strap shares the weight, nothing to buckle for a five-minute carry) and the everyday situations it makes easier: City walks → Outdoor time → Café & errands → Trips last. Replaces the problem cards and the Everyday moments cards. **How it works**: three steps + CTA | Segment map (busy parents, everyday outdoor life); ease of use, made concrete |
| 3   | Hip NOMAD steps in           | The four prototype photos with the features written on them as labels (no separate cards), in benefit order: in use (on and off in seconds, one-hand slider, close on your hip) → strap (padded along its full length) → seat (deep half-moon seat) → whole sling (folds flat, centimetre markings, textured cotton canvas)                                                                                                                                                                                                                                               | Importance vs satisfaction; ease of use, parent comfort                       |
| 4   | Pricing                      | From €79, one line on what sets the final price, no launch-price promise, CTA                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             | Price sensitivity; clean price signal                                         |
| 5   | Accessories                  | Kept: the vote measures accessory demand                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | Attach-rate model                                                             |
| 6   | Safety & standards           | Unchanged                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Regulatory status                                                             |
| 7   | FAQ                          | Age/weight (10–20 kg) and put-on time first, then price, launch, countries, data                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          | Purchase questions                                                            |
| 8   | Waitlist                     | New title and microcopy, no launch-price promise; fields unchanged                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        | —                                                                             |
| —   | Sticky mobile CTA            | Phones (< 768 px): appears after the hero, hides while the waitlist is on screen or has been passed, and while the cookie banner is open                                                                                                                                                                                                                                                                                                                                                                                                                                  | Mobile-first traffic                                                          |

**2026-12-15: five product sections merged into two**, to shorten the page, above all on phones.
Before, the page had Problem, Hip NOMAD steps in (five benefit cards, ease of use largest),
How it works, The details (four photo cards) and Everyday moments as separate sections. Now the
problem and the everyday moments are one descriptive lifestyle pitch with a photo (the pattern of
the Wildride product page), followed by the steps in the same section, and the benefit and detail
cards became labels on the photos (the pattern of the Wildride and Monarch product pages). The
benefit order is unchanged; the longer benefit and detail texts were shortened to the labels. On
phones (< 768 px), rows of cards are horizontal swipe rows (How it works, Accessories, Safety)
and the photos are a grid; Hero, FAQ and Waitlist keep their vertical layout.

Price is held at **€79** in phase 2 until a price test is run.

The measurement changes that come with this structure (new `section_view`, `cta_location` and
`faq_open` values) are recorded in [`00_data_architecture.md`](00_data_architecture.md) §5.

---

## 4. A/B testing

The hero A/B test and the later entry-price test are specified in a separate branch,
after the page structure above is merged. The test design is in
[`08_ab_test_plan.md`](https://github.com/TeodoraV7/hip-sling-market-analysis/blob/main/docs/08_ab_test_plan.md)
(analysis repo). Until the A/B test starts, the experiment is off
(`HERO_EXPERIMENT_ENABLED = false`) and every visitor sees hero variant `a`.
