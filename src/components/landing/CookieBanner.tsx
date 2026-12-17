import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { readConsent, type ConsentDecision } from "@/lib/consent";
import { useLanding } from "./LandingContext";

/** Analytics consent: two buttons of equal prominence. Reopened from "Cookie settings". */
export function CookieBanner() {
  const {
    t,
    locale,
    applyConsent,
    cookieSettingsOpen,
    setCookieSettingsOpen,
    setCookieBannerOpen,
  } = useLanding();
  const [visible, setVisible] = useState(false);

  // Let the sticky mobile CTA know when the banner covers the bottom of the screen.
  useEffect(() => {
    setCookieBannerOpen(visible);
  }, [visible, setCookieBannerOpen]);

  // Show on first visit (client only) when no stored choice exists.
  useEffect(() => {
    if (!readConsent()) setVisible(true);
  }, []);

  // Reopen from the footer link.
  useEffect(() => {
    if (cookieSettingsOpen) setVisible(true);
  }, [cookieSettingsOpen]);

  const choose = (decision: ConsentDecision) => {
    applyConsent(decision);
    setVisible(false);
    setCookieSettingsOpen(false);
  };

  if (!visible) return null;

  const btn =
    "inline-flex h-11 flex-1 items-center justify-center rounded-full border-[1.5px] border-ink px-5 text-sm font-bold transition hover:bg-vanilla focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex-none";

  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="cookie-title"
      className="fixed inset-x-0 bottom-0 z-50 p-3 sm:p-5 animate-slide-up"
    >
      <div className="mx-auto max-w-3xl rounded-lg border border-tan bg-sand p-5 text-foreground shadow-lift sm:p-6">
        <h2 id="cookie-title" className="text-2xl">
          {t.cookie.title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {t.cookie.text}{" "}
          <Link
            to="/$lang/privacy"
            params={{ lang: locale }}
            className="font-semibold text-sage-deep underline underline-offset-4"
          >
            {t.cookie.policyLink}
          </Link>
        </p>
        <div className="mt-5 flex gap-2">
          <button type="button" onClick={() => choose("granted")} className={btn}>
            {t.cookie.accept}
          </button>
          <button type="button" onClick={() => choose("denied")} className={btn}>
            {t.cookie.reject}
          </button>
        </div>
      </div>
    </div>
  );
}
