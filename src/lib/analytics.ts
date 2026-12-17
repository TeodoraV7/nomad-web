/**
 * Single analytics module. All tracking goes through `track()`.
 * Pushes to window.dataLayer regardless of whether GTM is loaded. Never put email or other
 * personal data in a push.
 */
import { ACTIVE_EXPERIMENT } from "@/experiments/config";
import type { ConsentDecision } from "./consent";

export type CtaLocation =
  "header" | "hero" | "how_it_works" | "pricing" | "accessories" | "sticky_mobile" | "footer";

/** The landing page has one waitlist form. */
export type FormLocation = "waitlist";

export type AnalyticsEvent =
  | { name: "consent_granted"; params: Record<string, never> }
  | { name: "ab_exposure"; params: Record<string, never> }
  | { name: "cta_click"; params: { cta_location: CtaLocation; cta_text: string } }
  | { name: "section_view"; params: { section_id: string } }
  | { name: "language_switch"; params: { from_language: string; to_language: string } }
  | { name: "faq_open"; params: { question_id: string } }
  | { name: "waitlist_form_start"; params: { form_location: FormLocation } }
  | {
      name: "waitlist_submit";
      params: {
        form_location: FormLocation;
        country: string;
        child_age: string;
        main_use: string;
        first_accessory: string;
      };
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

/** Global parameters added to every event. `variant` is null while the visitor is not enrolled. */
const context: { lang: string; variant: string | null; internal: boolean } = {
  lang: "en",
  variant: null,
  internal: false,
};

export function setAnalyticsContext(next: Partial<typeof context>) {
  Object.assign(context, next);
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
  const item = {
    event: name,
    experiment_id: ACTIVE_EXPERIMENT.id,
    variant: context.variant,
    lang: context.lang,
    ...(context.internal ? { traffic_type: "internal" } : {}),
    ...params,
  };
  dl.push(item);
  if (import.meta.env.DEV) {
    console.debug("[analytics]", item);
  }
}

/** Consent Mode v2 update. Advertising storage is never granted. */
export function updateConsent(analytics: ConsentDecision) {
  ensureDataLayer();
  window.gtag?.("consent", "update", { analytics_storage: analytics });
}

/**
 * Inline bootstrap injected in <head> BEFORE GTM: handles `?qa=1|0`, sets the Consent Mode v2
 * defaults from the stored choice (everything denied without one), then loads GTM if an ID is
 * configured.
 */
export function consentBootstrapScript(opts: {
  gtmId: string;
  consentKey: string;
  consentVersion: number;
  internalKey: string;
}): string {
  const { gtmId, consentKey, consentVersion, internalKey } = opts;
  return `
window.dataLayer=window.dataLayer||[];
function gtag(){dataLayer.push(arguments);}
window.gtag=gtag;
(function(){var a='denied',i=false;
try{var c=JSON.parse(localStorage.getItem(${JSON.stringify(consentKey)})||'null');
if(c&&c.version===${consentVersion}&&c.analytics==='granted')a='granted';}catch(e){}
try{var q=new URLSearchParams(location.search).get('qa');
if(q==='1')localStorage.setItem(${JSON.stringify(internalKey)},'1');
else if(q==='0')localStorage.removeItem(${JSON.stringify(internalKey)});
i=localStorage.getItem(${JSON.stringify(internalKey)})==='1';}catch(e){}
gtag('consent','default',{analytics_storage:a,ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'});
if(i)dataLayer.push({traffic_type:'internal'});})();
${
  gtmId
    ? `(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer',${JSON.stringify(gtmId)});`
    : "window.dataLayer.push({event:'gtm_not_configured'});"
}`.trim();
}
