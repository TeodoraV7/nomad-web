/**
 * Visitor ID and deterministic experiment assignment (client), plus the pure assignment rule
 * shared with the server.
 *
 * bucket = fnv1a32(`${experiment_id}:${visitor_id}`) % 10000; variants[0] below split × 10000.
 */
import { ACTIVE_EXPERIMENT, type ExperimentVariant } from "@/experiments/config";
import { fnv1a32 } from "./fnv1a";

export const VISITOR_ID_KEY = "hn_visitor_id";
export const FIRST_SEEN_KEY = "hn_first_seen_at";
const exposureKey = (experimentId: string) => `hn_exp_${experimentId}`;

export function assignVariant<V extends string>(
  experimentId: string,
  visitorId: string,
  variants: readonly [V, V],
  split = 0.5,
): V {
  const bucket = fnv1a32(`${experimentId}:${visitorId}`) % 10000;
  return bucket < Math.round(split * 10000) ? variants[0] : variants[1];
}

export function activeVariantFor(visitorId: string): ExperimentVariant {
  return assignVariant(
    ACTIVE_EXPERIMENT.id,
    visitorId,
    ACTIVE_EXPERIMENT.variants,
    ACTIVE_EXPERIMENT.split,
  );
}

export interface Enrolment {
  visitorId: string;
  firstSeenAt: string;
  experimentId: string;
  variant: ExperimentVariant;
  /** True once the exposure row was stored in Supabase (`hn_exp_<id>` is set). */
  logged: boolean;
}

/** Create the visitor ID once, assign the variant. Call only when enrolment is allowed. */
export function enrol(): Enrolment | null {
  if (typeof window === "undefined") return null;
  try {
    let visitorId = localStorage.getItem(VISITOR_ID_KEY);
    if (!visitorId) {
      visitorId = crypto.randomUUID();
      localStorage.setItem(VISITOR_ID_KEY, visitorId);
    }
    let firstSeenAt = localStorage.getItem(FIRST_SEEN_KEY);
    if (!firstSeenAt) {
      firstSeenAt = new Date().toISOString();
      localStorage.setItem(FIRST_SEEN_KEY, firstSeenAt);
    }
    const variant = activeVariantFor(visitorId);
    return {
      visitorId,
      firstSeenAt,
      experimentId: ACTIVE_EXPERIMENT.id,
      variant,
      logged: localStorage.getItem(exposureKey(ACTIVE_EXPERIMENT.id)) === variant,
    };
  } catch {
    return null; // storage unavailable: treat as not enrolled
  }
}

/** Remember that the exposure row exists, so later page loads do not send it again. */
export function markExposureLogged(e: Enrolment) {
  try {
    localStorage.setItem(exposureKey(e.experimentId), e.variant);
  } catch {
    /* storage unavailable */
  }
}

/** Forget the visitor (analytics consent withdrawn). */
export function clearEnrolment() {
  try {
    localStorage.removeItem(VISITOR_ID_KEY);
    localStorage.removeItem(FIRST_SEEN_KEY);
    for (const key of Object.keys(localStorage)) {
      if (key.startsWith("hn_exp_")) localStorage.removeItem(key);
    }
  } catch {
    /* storage unavailable */
  }
}
