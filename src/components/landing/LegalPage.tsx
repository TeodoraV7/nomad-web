import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useLanding } from "./LandingContext";

export function LegalPage({ page }: { page: "privacy" | "cookies" | "legal" }) {
  const { t, locale } = useLanding();
  const content = t.legalPages[page];
  return (
    <article className="container-nomad max-w-3xl py-16 lg:py-24">
      <Link
        to="/$lang"
        params={{ lang: locale }}
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        {t.legalPages.back}
      </Link>
      <h1 className="display-lg mt-6">{content.title}</h1>
      <p className="mt-6 rounded-xl bg-secondary px-4 py-3 text-sm text-muted-foreground">
        {t.legalPages.placeholder}
      </p>
      <p className="mt-6 text-lg leading-relaxed">{content.body}</p>
    </article>
  );
}
