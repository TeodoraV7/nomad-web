import { createFileRoute, redirect } from "@tanstack/react-router";
import { pickLocale, readRememberedLocale, type Locale } from "@/i18n";
import { detectLocaleFromRequest } from "@/lib/locale.functions";

/**
 * "/" detects the visitor's language and redirects to /en, /es or /sr.
 * Client: remembered choice > browser languages. Server: Accept-Language header.
 * Query string (utm_*, variant) is preserved.
 */
export const Route = createFileRoute("/")({
  beforeLoad: async ({ location }) => {
    let locale: Locale;
    if (typeof window !== "undefined") {
      locale = readRememberedLocale() ?? pickLocale(navigator.languages ?? [navigator.language]);
    } else {
      locale = await detectLocaleFromRequest();
    }
    throw redirect({
      to: "/$lang",
      params: { lang: locale },
      search: location.search,
      replace: true,
    });
  },
  component: () => null,
});
