/**
 * The experiment that is running now. See docs/soft_launch_tracking_spec.md; methodology and
 * decision rules live in the analysis repo (hip-sling-market-analysis, 08_ab_test_plan.md).
 *
 * Changing anything here is an experiment change: record it in the analysis repo.
 * Phase 2 sets `id: "hero_message_v1"`, `variants: ["A", "B"]` and adds B to
 * HERO_CONTENT_BY_VARIANT.
 */
import type { HeroVariant } from "@/config/site";

export const ACTIVE_EXPERIMENT = {
  id: "soft_launch_aa_v1",
  variants: ["A1", "A2"], // A/A: both render the current hero
  split: 0.5, // share of visitors in variants[0]
} as const;

export type ExperimentVariant = (typeof ACTIVE_EXPERIMENT.variants)[number];

/** Hero copy (`hero.variants.<key>` in the i18n files) each variant renders. */
export const HERO_CONTENT_BY_VARIANT: Record<ExperimentVariant, HeroVariant> = {
  A1: "a",
  A2: "a",
};

/**
 * true (default): only visitors who accept analytics cookies get a visitor ID and a variant;
 * everyone else sees the control hero and nothing is stored. Open decision D1 for phase 2.
 */
export const REQUIRE_CONSENT_FOR_EXPERIMENT: boolean =
  (import.meta.env["VITE_REQUIRE_CONSENT_FOR_EXPERIMENT"] as string | undefined)?.trim() !==
  "false";
