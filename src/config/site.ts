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

/** ISO country codes shown in the waitlist dropdown. Priority countries first. */
export const PRIORITY_COUNTRIES = ["ES", "RS"] as const;
export const OTHER_COUNTRIES = [
  "AT",
  "BE",
  "BA",
  "BG",
  "HR",
  "CY",
  "CZ",
  "DK",
  "EE",
  "FI",
  "FR",
  "DE",
  "GR",
  "HU",
  "IE",
  "IT",
  "LV",
  "LT",
  "LU",
  "MT",
  "ME",
  "NL",
  "MK",
  "NO",
  "PL",
  "PT",
  "RO",
  "SK",
  "SI",
  "SE",
  "CH",
  "GB",
  "US",
  "CA",
  "AU",
  "OTHER",
] as const;

export const CHILD_AGES = ["under_1", "1_2", "2_3", "3_4", "4_plus"] as const;
export const MAIN_USES = ["city", "nature", "travel", "all"] as const;
/** Accessories shown as "coming soon"; the waitlist form asks which one to make first. */
export const ACCESSORIES = ["backpack", "bag", "strap_pouch", "toddler_hat"] as const;
export const FIRST_ACCESSORIES = [...ACCESSORIES, "other"] as const;

export type ChildAge = (typeof CHILD_AGES)[number];
export type MainUse = (typeof MAIN_USES)[number];
export type FirstAccessory = (typeof FIRST_ACCESSORIES)[number];

/**
 * Product photos in public/images/: a WebP file plus a PNG fallback with the same name.
 * w and h are the real pixel sizes (used for width/height, so the layout does not jump).
 */
export const PRODUCT_IMAGES = {
  lifestyle_street: { file: "carrier-lifestyle-street", w: 587, h: 1008 },
  strap_markings: { file: "carrier-strap-markings", w: 342, h: 511 },
  seat_detail: { file: "carrier-seat-detail", w: 426, h: 458 },
  adjust_in_use: { file: "carrier-adjust-in-use", w: 342, h: 458 },
  flat_lay: { file: "carrier-flat-lay", w: 524, h: 511 },
} as const;

export type ProductImageKey = keyof typeof PRODUCT_IMAGES;

/** Detail cards, in benefit order: ease of use → parent comfort → child comfort. */
export const DETAIL_IMAGES = [
  "strap_markings",
  "adjust_in_use",
  "flat_lay",
  "seat_detail",
] as const satisfies readonly ProductImageKey[];

/** Use-case cards ("Where it goes"), text only. */
/** Everyday moments, in page order. Travel is a secondary use, so it comes last. */
export const USE_CASES = ["city", "outdoors", "errands", "travel"] as const;
export type UseCase = (typeof USE_CASES)[number];
