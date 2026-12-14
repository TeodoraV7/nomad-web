import { useEffect, useState } from "react";
import { CtaLink } from "./CtaLink";
import { useLanding } from "./LandingContext";

/**
 * Waitlist CTA bar for phones (< 768px). It appears once the hero has scrolled out of view and
 * hides again while the waitlist section is on screen or has been passed (so it never covers the
 * form or the footer), and while the cookie banner is open.
 */
export function StickyCta() {
  const { t, cookieBannerOpen } = useLanding();
  const [pastHero, setPastHero] = useState(false);
  const [atWaitlist, setAtWaitlist] = useState(false);

  useEffect(() => {
    const hero = document.getElementById("hero");
    const waitlist = document.getElementById("waitlist");
    if (!hero || !waitlist || !("IntersectionObserver" in window)) return;
    const heroObserver = new IntersectionObserver(([entry]) => {
      if (entry) setPastHero(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    const waitlistObserver = new IntersectionObserver(([entry]) => {
      if (entry) setAtWaitlist(entry.isIntersecting || entry.boundingClientRect.top < 0);
    });
    heroObserver.observe(hero);
    waitlistObserver.observe(waitlist);
    return () => {
      heroObserver.disconnect();
      waitlistObserver.disconnect();
    };
  }, []);

  if (!pastHero || atWaitlist || cookieBannerOpen) return null;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-tan bg-background px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] shadow-lift animate-slide-up md:hidden">
      <CtaLink location="sticky_mobile" label={t.stickyCta.label} className="w-full" />
    </div>
  );
}
