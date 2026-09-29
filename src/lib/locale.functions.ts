import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { pickLocale, type Locale } from "@/i18n";

/** Server-side language detection from the Accept-Language header (used on first visit SSR). */
export const detectLocaleFromRequest = createServerFn({ method: "GET" }).handler(
  async (): Promise<Locale> => {
    const header = getRequestHeader("accept-language") ?? "";
    const candidates = header
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean);
    return pickLocale(candidates);
  },
);
