import { HERO_EXPERIMENT_ENABLED, HERO_VARIANTS, type HeroVariant } from "@/config/site";

const KEY = "nomad_hero_variant_v1";

function isVariant(v: unknown): v is HeroVariant {
  return typeof v === "string" && (HERO_VARIANTS as string[]).includes(v);
}

/**
 * Resolve the visitor's hero variant (client only).
 * Priority: ?variant= override > stored assignment > random 50/50.
 */
export function resolveHeroVariant(): HeroVariant {
  if (typeof window === "undefined") return "a";
  if (!HERO_EXPERIMENT_ENABLED) return "a";
  try {
    const override = new URLSearchParams(window.location.search).get("variant");
    if (isVariant(override)) {
      localStorage.setItem(KEY, override);
      return override;
    }
    const stored = localStorage.getItem(KEY);
    if (isVariant(stored)) return stored;
    const assigned: HeroVariant = Math.random() < 0.5 ? "a" : "b";
    localStorage.setItem(KEY, assigned);
    return assigned;
  } catch {
    return "a";
  }
}
