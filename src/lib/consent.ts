import { updateConsent } from "./analytics";

export const CONSENT_STORAGE_KEY = "nomad_consent_v1";

export interface ConsentChoice {
  analytics: boolean;
  marketing: boolean;
  updatedAt: string;
}

export function readConsent(): ConsentChoice | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(CONSENT_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ConsentChoice) : null;
  } catch {
    return null;
  }
}

export function saveConsent(choice: { analytics: boolean; marketing: boolean }) {
  const stored: ConsentChoice = { ...choice, updatedAt: new Date().toISOString() };
  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(stored));
  } catch {
    /* storage unavailable */
  }
  updateConsent(choice);
  return stored;
}
