import { Link, useRouterState } from "@tanstack/react-router";
import { LOCALES, LOCALE_LABELS, LOCALE_NAMES, rememberLocale, type Locale } from "@/i18n";
import { track } from "@/lib/analytics";
import { cn } from "@/lib/utils";
import { CtaLink } from "./CtaLink";
import { useLanding } from "./LandingContext";

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={cn("font-display text-2xl font-semibold tracking-normal", className)}>
      NOMAD
    </span>
  );
}

export function LanguageSwitcher({ className }: { className?: string }) {
  const { locale, t } = useLanding();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  // Keep the sub-page (privacy, cookies, legal) when switching language.
  const rest = pathname.replace(/^\/(en|es|sr)/, "");

  return (
    <nav aria-label={t.nav.languageLabel} className={cn("flex items-center gap-1", className)}>
      {LOCALES.map((l: Locale) => (
        <Link
          key={l}
          to={`/${l}${rest}` as string}
          lang={l}
          hrefLang={l}
          aria-label={LOCALE_NAMES[l]}
          aria-current={l === locale ? "page" : undefined}
          onClick={() => {
            if (l !== locale) {
              rememberLocale(l);
              track("language_switch", { from_language: locale, to_language: l });
            }
          }}
          className={cn(
            "rounded-full px-2.5 py-1 font-display text-sm font-semibold tracking-normal transition-colors",
            l === locale
              ? "bg-butter text-foreground"
              : "text-muted-foreground hover:bg-sky hover:text-foreground",
          )}
        >
          {LOCALE_LABELS[l]}
        </Link>
      ))}
    </nav>
  );
}

export function Header() {
  const { locale, t } = useLanding();
  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/90 backdrop-blur-md">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-md focus:bg-foreground focus:px-3 focus:py-2 focus:text-background"
      >
        {t.nav.skipToContent}
      </a>
      <div className="container-nomad flex h-16 items-center justify-between gap-4">
        <Link to="/$lang" params={{ lang: locale }} aria-label="NOMAD home" className="shrink-0">
          <Wordmark />
        </Link>
        <div className="flex items-center gap-2 sm:gap-4">
          <LanguageSwitcher />
          <CtaLink location="header" label={t.nav.joinWaitlist} className="hidden sm:inline-flex" />
          <CtaLink
            location="header"
            label={t.nav.joinWaitlist}
            className="sm:hidden h-9 px-4 text-xs"
          />
        </div>
      </div>
    </header>
  );
}
