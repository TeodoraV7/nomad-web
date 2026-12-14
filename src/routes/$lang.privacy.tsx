import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/landing/LegalPage";
import { getDictionary, isLocale } from "@/i18n";
import { buildHead } from "@/lib/seo";

export const Route = createFileRoute("/$lang/privacy")({
  head: ({ params }) => {
    if (!isLocale(params.lang)) return {};
    const t = getDictionary(params.lang);
    return buildHead(params.lang, "/privacy", {
      title: `${t.legalPages.privacy.title} — Hip NOMAD`,
      description: t.legalPages.privacy.body.slice(0, 155),
    });
  },
  component: () => <LegalPage page="privacy" />,
});
