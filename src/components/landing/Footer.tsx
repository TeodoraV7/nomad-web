import { Link } from "@tanstack/react-router";
import { Instagram } from "lucide-react";
import { INSTAGRAM_URL } from "@/config/site";
import { CtaLink } from "./CtaLink";
import { Wordmark } from "./Header";
import { useLanding } from "./LandingContext";

export function Footer() {
  const { t, locale, openCookieSettings } = useLanding();
  const linkClass =
    "text-sm font-semibold text-foreground underline-offset-4 transition-colors hover:underline";

  return (
    <footer className="bg-sage text-foreground">
      <div className="container-nomad flex flex-col gap-10 py-14 md:flex-row md:items-start md:justify-between">
        <div>
          <Wordmark />
          <p className="mt-2 max-w-xs text-sm text-foreground">{t.footer.tagline}</p>
          <CtaLink location="footer" label={t.nav.joinWaitlist} className="mt-6" />
        </div>
        <nav aria-label="Legal" className="flex flex-col gap-3">
          <Link to="/$lang/privacy" params={{ lang: locale }} className={linkClass}>
            {t.footer.privacy}
          </Link>
          <Link to="/$lang/cookies" params={{ lang: locale }} className={linkClass}>
            {t.footer.cookies}
          </Link>
          <Link to="/$lang/legal" params={{ lang: locale }} className={linkClass}>
            {t.footer.legal}
          </Link>
          <button type="button" onClick={openCookieSettings} className={`${linkClass} text-left`}>
            {t.footer.cookieSettings}
          </button>
        </nav>
        <a
          href={INSTAGRAM_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 text-sm font-semibold text-foreground underline-offset-4 transition-colors hover:underline"
        >
          <Instagram className="h-4 w-4" aria-hidden />
          {t.footer.instagram}
        </a>
      </div>
      <div className="container-nomad border-t border-ink/20 py-5 text-xs text-foreground">
        © {new Date().getFullYear()} NOMAD. {t.footer.rights}
      </div>
    </footer>
  );
}
