/**
 * Single analytics module. All tracking goes through `track()`.
 * Pushes to window.dataLayer regardless of whether GTM is loaded.
 */
import type { HeroVariant } from "@/config/site";

export type CtaLocation =
  "header" | "hero" | "how_it_works" | "pricing" | "accessories" | "sticky_mobile" | "footer";

export type AnalyticsEvent =
  | { name: "cta_click"; params: { cta_location: CtaLocation; cta_text: string } }
  | { name: "section_view"; params: { section_name: string } }
  | { name: "language_switch"; params: { from_language: string; to_language: string } }
  | { name: "faq_open"; params: { question_id: string } }
  | { name: "waitlist_form_start"; params: Record<string, never> }
  | {
      name: "waitlist_signup";
      params: { country: string; child_age: string; main_use: string; first_accessory: string };
    }
  | { name: "waitlist_error"; params: { error_type: string } }
  | { name: "share_click"; params: { channel: "whatsapp" | "copy_link" } };

type DataLayerItem = Record<string, unknown> | IArguments;

declare global {
  interface Window {
    dataLayer: DataLayerItem[];
    gtag?: (...args: unknown[]) => void;
  }
}

const context: { language: string; hero_variant: HeroVariant } = {
  language: "en",
  hero_variant: "a",
};

export function setAnalyticsContext(next: Partial<typeof context>) {
  Object.assign(context, next);
}

export function getAnalyticsContext() {
  return { ...context };
}

function ensureDataLayer(): DataLayerItem[] | null {
  if (typeof window === "undefined") return null;
  window.dataLayer = window.dataLayer || [];
  if (!window.gtag) {
    window.gtag = function gtag() {
      // eslint-disable-next-line prefer-rest-params
      window.dataLayer.push(arguments);
    };
  }
  return window.dataLayer;
}

export function track<E extends AnalyticsEvent>(name: E["name"], params: E["params"]) {
  const dl = ensureDataLayer();
  if (!dl) return;
  dl.push({
    event: name,
    language: context.language,
    hero_variant: context.hero_variant,
    ...params,
  });
  if (import.meta.env.DEV) {
    console.debug("[analytics]", name, { ...context, ...params });
  }
}

/** Consent Mode v2 update. */
export function updateConsent(choice: { analytics: boolean; marketing: boolean }) {
  ensureDataLayer();
  const granted = (v: boolean) => (v ? "granted" : "denied");
  window.gtag?.("consent", "update", {
    analytics_storage: granted(choice.analytics),
    ad_storage: granted(choice.marketing),
    ad_user_data: granted(choice.marketing),
    ad_personalization: granted(choice.marketing),
  });
  window.dataLayer.push({
    event: "consent_update",
    consent_analytics: choice.analytics,
    consent_marketing: choice.marketing,
  });
}

/**
 * Inline bootstrap injected in <head> BEFORE GTM: sets Consent Mode v2 defaults to
 * denied, applies a previously stored choice, then loads GTM if an ID is configured.
 */
export function consentBootstrapScript(gtmId: string, storageKey: string): string {
  return `
window.dataLayer=window.dataLayer||[];
function gtag(){dataLayer.push(arguments);}
window.gtag=gtag;
gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',wait_for_update:500});
try{var c=JSON.parse(localStorage.getItem(${JSON.stringify(storageKey)})||'null');
if(c){gtag('consent','update',{analytics_storage:c.analytics?'granted':'denied',ad_storage:c.marketing?'granted':'denied',ad_user_data:c.marketing?'granted':'denied',ad_personalization:c.marketing?'granted':'denied'});}}catch(e){}
${
  gtmId
    ? `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer',${JSON.stringify(gtmId)});`
    : "window.dataLayer.push({event:'gtm_not_configured'});"
}`.trim();
}
