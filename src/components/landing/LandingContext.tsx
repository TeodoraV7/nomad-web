import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { HeroVariant } from "@/config/site";
import { getDictionary, rememberLocale, type Dictionary, type Locale } from "@/i18n";
import { setAnalyticsContext } from "@/lib/analytics";
import { captureAttribution } from "@/lib/attribution";
import { resolveHeroVariant } from "@/lib/experiment";

interface LandingContextValue {
  locale: Locale;
  t: Dictionary;
  heroVariant: HeroVariant;
  openCookieSettings: () => void;
  cookieSettingsOpen: boolean;
  setCookieSettingsOpen: (open: boolean) => void;
  /** True while the cookie banner is on screen (the sticky mobile CTA hides then). */
  cookieBannerOpen: boolean;
  setCookieBannerOpen: (open: boolean) => void;
}

const LandingContext = createContext<LandingContextValue | null>(null);

export function LandingProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const t = getDictionary(locale);
  const [heroVariant, setHeroVariant] = useState<HeroVariant>("a");
  const [cookieSettingsOpen, setCookieSettingsOpen] = useState(false);
  const [cookieBannerOpen, setCookieBannerOpen] = useState(false);

  // Client-only bootstrap: remember language, capture attribution, assign experiment.
  useEffect(() => {
    rememberLocale(locale);
    captureAttribution();
    const variant = resolveHeroVariant();
    setHeroVariant(variant);
    setAnalyticsContext({ language: locale, hero_variant: variant });
  }, [locale]);

  const value = useMemo<LandingContextValue>(
    () => ({
      locale,
      t,
      heroVariant,
      cookieSettingsOpen,
      setCookieSettingsOpen,
      openCookieSettings: () => setCookieSettingsOpen(true),
      cookieBannerOpen,
      setCookieBannerOpen,
    }),
    [locale, t, heroVariant, cookieSettingsOpen, cookieBannerOpen],
  );

  return <LandingContext.Provider value={value}>{children}</LandingContext.Provider>;
}

export function useLanding() {
  const ctx = useContext(LandingContext);
  if (!ctx) throw new Error("useLanding must be used within LandingProvider");
  return ctx;
}
