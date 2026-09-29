import en from "./en.json";
import es from "./es.json";
import sr from "./sr.json";

export const LOCALES = ["en", "es", "sr"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

export type Dictionary = typeof en;

const dictionaries: Record<Locale, Dictionary> = { en, es: es as Dictionary, sr: sr as Dictionary };

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

export const LOCALE_LABELS: Record<Locale, string> = { en: "EN", es: "ES", sr: "SR" };
export const LOCALE_NAMES: Record<Locale, string> = { en: "English", es: "Español", sr: "Srpski" };
/** BCP-47 tags used for hreflang / html lang. */
export const LOCALE_TAGS: Record<Locale, string> = { en: "en", es: "es", sr: "sr-Latn" };

export const LANGUAGE_STORAGE_KEY = "nomad_lang_v1";

/** Pick the best locale from an Accept-Language-style list. */
export function pickLocale(candidates: readonly string[]): Locale {
  for (const c of candidates) {
    const base = c.toLowerCase().split(/[-_;]/)[0];
    if (base === "sr" || base === "hr" || base === "bs") return "sr";
    if (isLocale(base)) return base;
  }
  return DEFAULT_LOCALE;
}

export function rememberLocale(locale: Locale) {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, locale);
  } catch {
    /* ignore */
  }
}

export function readRememberedLocale(): Locale | null {
  try {
    const v = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    return isLocale(v) ? v : null;
  } catch {
    return null;
  }
}
