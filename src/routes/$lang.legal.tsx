import { createFileRoute } from "@tanstack/react-router";
import { LegalPage } from "@/components/landing/LegalPage";
import { getDictionary, isLocale } from "@/i18n";
import { buildHead } from "@/lib/seo";

export const Route = createFileRoute("/$lang/legal")({
  head: ({ params }) => {
    if (!isLocale(params.lang)) return {};
    const t = getDictionary(params.lang);
    return buildHead(params.lang, "/legal", {
      title: `${t.legalPages.legal.title} — Hip NOMAD`,
      description: t.legalPages.legal.body.slice(0, 155),
    });
  },
  component: () => <LegalPage page="legal" />,
});
