/**
 * Attribution and internal (QA) traffic.
 *
 * The landing (UTMs, referrer domain, pathname without the query string) is read on every page
 * load and kept in memory. Only after analytics consent is the first touch persisted, once, in
 * `hn_first_touch`. Without consent nothing is stored.
 */

export interface Touch {
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  utm_content: string | null;
  utm_term: string | null;
  /** Domain of document.referrer; null for direct visits and same-site referrers. */
  referrer_domain: string | null;
  landing_path: string;
  lang: string;
  ts: string;
}

const FIRST_TOUCH_KEY = "hn_first_touch";
/** Set by `?qa=1`, removed by `?qa=0` (in the bootstrap script in __root.tsx). */
export const INTERNAL_STORAGE_KEY = "hn_internal";
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"] as const;

let landing: Touch | null = null;

function referrerDomain(): string | null {
  try {
    if (!document.referrer) return null;
    const host = new URL(document.referrer).hostname;
    return host && host !== window.location.hostname ? host.slice(0, 255) : null;
  } catch {
    return null;
  }
}

/** Read the landing of this page load (once; later calls keep the first value). */
export function captureLanding(lang: string): Touch | null {
  if (typeof window === "undefined") return null;
  if (landing) return landing;
  const params = new URLSearchParams(window.location.search);
  const utm = Object.fromEntries(
    UTM_KEYS.map((k) => [k, params.get(k)?.trim().slice(0, 200) || null]),
  ) as Record<(typeof UTM_KEYS)[number], string | null>;
  landing = {
    ...utm,
    referrer_domain: referrerDomain(),
    // Pathname only: the query can carry click IDs and debug parameters (UTMs are read above).
    landing_path: window.location.pathname.slice(0, 500),
    lang,
    ts: new Date().toISOString(),
  };
  return landing;
}

function readFirstTouch(): Touch | null {
  try {
    const raw = localStorage.getItem(FIRST_TOUCH_KEY);
    return raw ? (JSON.parse(raw) as Touch) : null;
  } catch {
    return null;
  }
}

/** Store the first touch once. Call only with analytics consent. */
export function persistFirstTouch() {
  if (typeof window === "undefined" || !landing) return;
  try {
    if (!localStorage.getItem(FIRST_TOUCH_KEY)) {
      localStorage.setItem(FIRST_TOUCH_KEY, JSON.stringify(landing));
    }
  } catch {
    /* storage unavailable */
  }
}

export function clearFirstTouch() {
  try {
    localStorage.removeItem(FIRST_TOUCH_KEY);
  } catch {
    /* storage unavailable */
  }
}

/** This page load's landing (null before captureLanding ran). */
export function getLanding(): Touch | null {
  return landing;
}

/** The stored first touch if there is one, else this page load's landing. */
export function getAttribution(): Touch | null {
  if (typeof window === "undefined") return null;
  return readFirstTouch() ?? landing;
}

export function isInternalTraffic(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(INTERNAL_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}
