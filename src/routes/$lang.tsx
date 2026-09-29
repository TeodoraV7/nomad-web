import { Outlet, createFileRoute, notFound } from "@tanstack/react-router";
import { CookieBanner } from "@/components/landing/CookieBanner";
import { Footer } from "@/components/landing/Footer";
import { Header } from "@/components/landing/Header";
import { LandingProvider } from "@/components/landing/LandingContext";
import { isLocale, LOCALE_TAGS } from "@/i18n";

export const Route = createFileRoute("/$lang")({
  beforeLoad: ({ params }) => {
    if (!isLocale(params.lang)) throw notFound();
    return { locale: params.lang };
  },
  head: ({ params }) => ({
    meta: isLocale(params.lang) ? [{ name: "lang", content: LOCALE_TAGS[params.lang] }] : [],
  }),
  component: LangLayout,
});

function LangLayout() {
  const { lang } = Route.useParams();
  if (!isLocale(lang)) return null;
  return (
    <LandingProvider locale={lang}>
      <div lang={LOCALE_TAGS[lang]} className="flex min-h-screen flex-col">
        <Header />
        <main id="main" className="flex-1">
          <Outlet />
        </main>
        <Footer />
        <CookieBanner />
      </div>
    </LandingProvider>
  );
}
