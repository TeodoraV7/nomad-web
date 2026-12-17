/** Cookie choice (analytics only; advertising storage always stays denied). */

export const CONSENT_STORAGE_KEY = "hn_consent";
export const CONSENT_VERSION = 1;

export type ConsentDecision = "granted" | "denied";

export interface StoredConsent {
  analytics: ConsentDecision;
  version: number;
  ts: string;
}

export function readConsent(): StoredConsent | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(CONSENT_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as Partial<StoredConsent>) : null;
    if (
      parsed?.version !== CONSENT_VERSION ||
      (parsed.analytics !== "granted" && parsed.analytics !== "denied")
    ) {
      return null; // missing, unreadable or an older version: ask again
    }
    return parsed as StoredConsent;
  } catch {
    return null;
  }
}

export function hasAnalyticsConsent(): boolean {
  return readConsent()?.analytics === "granted";
}

export function saveConsent(analytics: ConsentDecision): StoredConsent {
  const stored: StoredConsent = {
    analytics,
    version: CONSENT_VERSION,
    ts: new Date().toISOString(),
  };
  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(stored));
  } catch {
    /* storage unavailable */
  }
  return stored;
}

/** Remove Google Analytics cookies after consent is withdrawn (host and parent domains). */
export function deleteAnalyticsCookies() {
  if (typeof document === "undefined") return;
  const parts = window.location.hostname.split(".");
  const domains = [""];
  for (let i = 0; i < parts.length - 1; i++) domains.push(`; domain=.${parts.slice(i).join(".")}`);
  for (const cookie of document.cookie.split(";")) {
    const name = cookie.split("=")[0]?.trim();
    if (!name || !name.startsWith("_ga")) continue;
    for (const domain of domains) {
      document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${domain}`;
    }
  }
}

/** Storage keys from before the soft launch tracking; the site had no real visitors yet. */
export function clearLegacyStorage() {
  try {
    localStorage.removeItem("nomad_consent_v1");
    localStorage.removeItem("nomad_hero_variant_v1");
    sessionStorage.removeItem("nomad_attribution_v1");
  } catch {
    /* storage unavailable */
  }
}
