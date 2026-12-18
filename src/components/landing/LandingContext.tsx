import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { HeroVariant } from "@/config/site";
import {
  HERO_CONTENT_BY_VARIANT,
  REQUIRE_CONSENT_FOR_EXPERIMENT,
  type ExperimentVariant,
} from "@/experiments/config";
import { getDictionary, rememberLocale, type Dictionary, type Locale } from "@/i18n";
import { setAnalyticsContext, track, updateConsent } from "@/lib/analytics";
import {
  captureLanding,
  clearFirstTouch,
  getAttribution,
  getLanding,
  isInternalTraffic,
  persistFirstTouch,
} from "@/lib/attribution";
import {
  clearLegacyStorage,
  deleteAnalyticsCookies,
  hasAnalyticsConsent,
  readConsent,
  saveConsent,
  type ConsentDecision,
} from "@/lib/consent";
import { clearEnrolment, enrol, markExposureLogged } from "@/lib/experiment";
import { logCookieConsent, logExposure } from "@/lib/tracking.functions";

interface ExperimentState {
  visitorId: string;
  firstSeenAt: string;
  variant: ExperimentVariant;
}

interface LandingContextValue {
  locale: Locale;
  t: Dictionary;
  /** Hero copy to render: the control ("a") unless the visitor's variant maps to other copy. */
  heroVariant: HeroVariant;
  /** The visitor's enrolment in the active experiment; null when not enrolled. */
  experiment: ExperimentState | null;
  /** Save a cookie banner decision and apply it immediately. */
  applyConsent: (decision: ConsentDecision) => void;
  openCookieSettings: () => void;
  cookieSettingsOpen: boolean;
  setCookieSettingsOpen: (open: boolean) => void;
  /** True while the cookie banner is on screen (the sticky mobile CTA hides then). */
  cookieBannerOpen: boolean;
  setCookieBannerOpen: (open: boolean) => void;
}

const LandingContext = createContext<LandingContextValue | null>(null);

/** Page-load guards: the layout re-renders on a language switch, the page does not reload. */
let pageLoadStarted = false;
let exposurePushed = false;

export function LandingProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  const t = getDictionary(locale);
  const [experiment, setExperiment] = useState<ExperimentState | null>(null);
  const [cookieSettingsOpen, setCookieSettingsOpen] = useState(false);
  const [cookieBannerOpen, setCookieBannerOpen] = useState(false);

  /** Enrol the visitor (visitor ID, variant), store the exposure once, push ab_exposure. */
  const startExperiment = useCallback(() => {
    const e = enrol();
    if (!e) return;
    setExperiment({ visitorId: e.visitorId, firstSeenAt: e.firstSeenAt, variant: e.variant });
    setAnalyticsContext({ variant: e.variant });
    if (!e.logged) {
      const touch = getAttribution();
      logExposure({
        data: {
          visitor_id: e.visitorId,
          experiment_id: e.experimentId,
          variant: e.variant,
          first_seen_at: e.firstSeenAt,
          lang: locale,
          landing_path: touch?.landing_path ?? null,
          utm_source: touch?.utm_source ?? null,
          utm_medium: touch?.utm_medium ?? null,
          utm_campaign: touch?.utm_campaign ?? null,
          referrer_domain: touch?.referrer_domain ?? null,
          device_type: window.innerWidth < 768 ? "mobile" : "desktop",
          is_internal: isInternalTraffic(),
        },
      })
        .then((r) => r.ok && markExposureLogged(e))
        .catch(() => {
          /* retried on the next page load */
        });
    }
    if (!exposurePushed) {
      exposurePushed = true;
      track("ab_exposure", {});
    }
  }, [locale]);

  // Language: client only, on every locale change.
  useEffect(() => {
    rememberLocale(locale);
    setAnalyticsContext({ lang: locale, internal: isInternalTraffic() });
  }, [locale]);

  // Once per page load: read the landing, then enrol if analytics consent was given earlier.
  useEffect(() => {
    if (pageLoadStarted) return;
    pageLoadStarted = true;
    clearLegacyStorage();
    captureLanding(locale);
    const consented = hasAnalyticsConsent();
    if (consented) persistFirstTouch();
    if (consented || !REQUIRE_CONSENT_FOR_EXPERIMENT) startExperiment();
  }, [locale, startExperiment]);

  const applyConsent = useCallback(
    (decision: ConsentDecision) => {
      // Read before saving: accepting again from Cookie settings must not push consent_granted,
      // which would fire the GTM Google tag (and a page_view) a second time.
      const wasGranted = readConsent()?.analytics === "granted";
      saveConsent(decision);
      updateConsent(decision);
      logCookieConsent({
        data: {
          decision: decision === "granted" ? "accept" : "reject",
          lang: locale,
          landing_path: getLanding()?.landing_path ?? null,
          is_internal: isInternalTraffic(),
        },
      }).catch(() => {
        /* best effort */
      });

      if (decision === "granted") {
        if (!wasGranted) track("consent_granted", {});
        persistFirstTouch();
        startExperiment();
        return;
      }
      // Withdrawn: forget the first touch and analytics cookies; the visitor ID too, unless the
      // experiment runs without consent.
      clearFirstTouch();
      deleteAnalyticsCookies();
      if (REQUIRE_CONSENT_FOR_EXPERIMENT) {
        clearEnrolment();
        setExperiment(null);
        setAnalyticsContext({ variant: null });
      }
    },
    [locale, startExperiment],
  );

  const heroVariant: HeroVariant = experiment ? HERO_CONTENT_BY_VARIANT[experiment.variant] : "a";

  const value = useMemo<LandingContextValue>(
    () => ({
      locale,
      t,
      heroVariant,
      experiment,
      applyConsent,
      cookieSettingsOpen,
      setCookieSettingsOpen,
      openCookieSettings: () => setCookieSettingsOpen(true),
      cookieBannerOpen,
      setCookieBannerOpen,
    }),
    [locale, t, heroVariant, experiment, applyConsent, cookieSettingsOpen, cookieBannerOpen],
  );

  return <LandingContext.Provider value={value}>{children}</LandingContext.Provider>;
}

export function useLanding() {
  const ctx = useContext(LandingContext);
  if (!ctx) throw new Error("useLanding must be used within LandingProvider");
  return ctx;
}
