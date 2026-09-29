import { useEffect, useState } from "react";
import { Switch } from "@/components/ui/switch";
import { readConsent, saveConsent } from "@/lib/consent";
import { useLanding } from "./LandingContext";

export function CookieBanner() {
  const { t, cookieSettingsOpen, setCookieSettingsOpen } = useLanding();
  const [visible, setVisible] = useState(false);
  const [customize, setCustomize] = useState(false);
  const [analytics, setAnalytics] = useState(false);
  const [marketing, setMarketing] = useState(false);

  // Show on first visit (client only) when no stored choice exists.
  useEffect(() => {
    const stored = readConsent();
    if (!stored) setVisible(true);
    else {
      setAnalytics(stored.analytics);
      setMarketing(stored.marketing);
    }
  }, []);

  // Reopen from footer link.
  useEffect(() => {
    if (cookieSettingsOpen) {
      const stored = readConsent();
      setAnalytics(stored?.analytics ?? false);
      setMarketing(stored?.marketing ?? false);
      setCustomize(true);
      setVisible(true);
    }
  }, [cookieSettingsOpen]);

  const close = () => {
    setVisible(false);
    setCustomize(false);
    setCookieSettingsOpen(false);
  };
  const choose = (a: boolean, m: boolean) => {
    saveConsent({ analytics: a, marketing: m });
    close();
  };

  if (!visible) return null;

  const btn =
    "inline-flex h-11 items-center justify-center rounded-full px-5 font-display text-sm font-semibold tracking-normal transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="cookie-title"
      className="fixed inset-x-0 bottom-0 z-50 p-3 sm:p-5 animate-slide-up"
    >
      <div className="mx-auto max-w-3xl rounded-3xl border border-moss/20 bg-butter p-5 text-card-foreground shadow-lift sm:p-6">
        <h2 id="cookie-title" className="font-display text-2xl font-semibold leading-none">
          {t.cookie.title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t.cookie.text}</p>

        {customize && (
          <ul className="mt-5 divide-y divide-border rounded-2xl border border-border bg-card/60">
            <li className="flex items-center justify-between gap-4 p-4">
              <div>
                <p className="font-medium">{t.cookie.necessary}</p>
                <p className="text-sm text-muted-foreground">{t.cookie.necessaryDesc}</p>
              </div>
              <Switch checked disabled aria-label={t.cookie.necessary} />
            </li>
            <li className="flex items-center justify-between gap-4 p-4">
              <div>
                <label htmlFor="consent-analytics" className="font-medium">
                  {t.cookie.analytics}
                </label>
                <p className="text-sm text-muted-foreground">{t.cookie.analyticsDesc}</p>
              </div>
              <Switch id="consent-analytics" checked={analytics} onCheckedChange={setAnalytics} />
            </li>
            <li className="flex items-center justify-between gap-4 p-4">
              <div>
                <label htmlFor="consent-marketing" className="font-medium">
                  {t.cookie.marketing}
                </label>
                <p className="text-sm text-muted-foreground">{t.cookie.marketingDesc}</p>
              </div>
              <Switch id="consent-marketing" checked={marketing} onCheckedChange={setMarketing} />
            </li>
          </ul>
        )}

        <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          <button type="button" onClick={() => choose(true, true)} className={`${btn} bg-primary text-primary-foreground hover:bg-moss`}>
            {t.cookie.acceptAll}
          </button>
          <button type="button" onClick={() => choose(false, false)} className={`${btn} border border-foreground/30 hover:bg-foreground/5`}>
            {t.cookie.rejectAll}
          </button>
          {customize ? (
            <button type="button" onClick={() => choose(analytics, marketing)} className={`${btn} bg-sky hover:bg-blush`}>
              {t.cookie.save}
            </button>
          ) : (
            <button type="button" onClick={() => setCustomize(true)} className={`${btn} text-muted-foreground hover:text-foreground`}>
              {t.cookie.customize}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
