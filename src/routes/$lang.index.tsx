import { createFileRoute } from "@tanstack/react-router";
import { Faq } from "@/components/landing/Faq";
import { Hero } from "@/components/landing/Hero";
import {
  Accessories,
  Details,
  Pricing,
  Problem,
  Safety,
  Solution,
  UseCases,
} from "@/components/landing/Sections";
import { WaitlistForm } from "@/components/landing/WaitlistForm";
import { isLocale } from "@/i18n";
import { buildHead } from "@/lib/seo";

export const Route = createFileRoute("/$lang/")({
  head: ({ params }) => (isLocale(params.lang) ? buildHead(params.lang) : {}),
  component: LandingPage,
});

function LandingPage() {
  return (
    <>
      <Hero />
      <Problem />
      <Solution />
      <Details />
      <UseCases />
      <Pricing />
      <Accessories />
      <Safety />
      <Faq />
      <WaitlistForm />
    </>
  );
}
