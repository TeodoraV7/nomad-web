import { SITE_URL } from "@/config/site";
import { LOCALES, LOCALE_TAGS, getDictionary, type Locale } from "@/i18n";

/** Builds per-language head metadata with hreflang alternates. */
export function buildHead(
  locale: Locale,
  subpath = "",
  override?: { title?: string; description?: string },
) {
  const t = getDictionary(locale);
  const title = override?.title ?? t.meta.title;
  const description = override?.description ?? t.meta.description;
  const path = `/${locale}${subpath}`;
  const abs = (p: string) => (SITE_URL ? `${SITE_URL}${p}` : p);
  const ogImage = SITE_URL ? `${SITE_URL}/og-image-${locale}.jpg` : null;

  return {
    meta: [
      { title },
      { name: "description", content: description },
      { property: "og:title", content: override?.title ?? t.meta.ogTitle },
      { property: "og:description", content: override?.description ?? t.meta.ogDescription },
      { property: "og:type", content: "website" },
      { property: "og:url", content: abs(path) },
      { property: "og:locale", content: LOCALE_TAGS[locale].replace("-", "_") },
      { property: "og:site_name", content: "Hip NOMAD" },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: override?.title ?? t.meta.ogTitle },
      { name: "twitter:description", content: override?.description ?? t.meta.ogDescription },
      ...(ogImage
        ? [
            { property: "og:image", content: ogImage },
            { property: "og:image:width", content: "1200" },
            { property: "og:image:height", content: "630" },
            { name: "twitter:image", content: ogImage },
          ]
        : []),
    ],
    links: [
      { rel: "canonical", href: abs(path) },
      ...LOCALES.map((l) => ({
        rel: "alternate",
        hrefLang: LOCALE_TAGS[l],
        href: abs(`/${l}${subpath}`),
      })),
      { rel: "alternate", hrefLang: "x-default", href: abs(`/en${subpath}`) },
    ],
  };
}
