/** Central site configuration. */

/** Google Tag Manager container ID. Empty => GTM is not loaded, dataLayer still works. */
export const GTM_ID: string = (import.meta.env["VITE_GTM_ID"] as string | undefined)?.trim() ?? "";

/** Absolute site origin used for canonical/og URLs (optional). */
export const SITE_URL: string =
  (import.meta.env["VITE_SITE_URL"] as string | undefined)?.replace(/\/$/, "") ?? "";

/**
 * Hero A/B experiment. When false everyone sees variant "a".
 * Off until the experiment is designed (hypothesis, metrics, sample size); see
 * docs/00_data_architecture.md §6.
 */
export const HERO_EXPERIMENT_ENABLED = false;

export type HeroVariant = "a" | "b";
export const HERO_VARIANTS: HeroVariant[] = ["a", "b"];

export const INSTAGRAM_URL = "https://instagram.com/";

/** ISO country codes shown in the waitlist dropdown. Priority countries first. */
export const PRIORITY_COUNTRIES = ["ES", "RS"] as const;
export const OTHER_COUNTRIES = [
  "AT", "BE", "BA", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR",
  "HU", "IE", "IT", "LV", "LT", "LU", "MT", "ME", "NL", "MK", "NO", "PL", "PT",
  "RO", "SK", "SI", "SE", "CH", "GB", "US", "CA", "AU", "OTHER",
] as const;

export const CHILD_AGES = ["under_1", "1_2", "2_3", "3_4", "4_plus"] as const;
export const MAIN_USES = ["city", "nature", "travel", "all"] as const;
/** Accessories shown as "coming soon"; the waitlist form asks which one to make first. */
export const ACCESSORIES = ["backpack", "bag", "strap_pouch", "toddler_hat"] as const;
export const FIRST_ACCESSORIES = [...ACCESSORIES, "other"] as const;

export type ChildAge = (typeof CHILD_AGES)[number];
export type MainUse = (typeof MAIN_USES)[number];
export type FirstAccessory = (typeof FIRST_ACCESSORIES)[number];
