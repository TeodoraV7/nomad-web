import { createFileRoute } from "@tanstack/react-router";
import { Faq } from "@/components/landing/Faq";
import { Hero } from "@/components/landing/Hero";
import {
  Accessories,
  EverydayLife,
  Pricing,
  Safety,
  Solution,
} from "@/components/landing/Sections";
import { StickyCta } from "@/components/landing/StickyCta";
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
      <EverydayLife />
      <Solution />
      <Pricing />
      <Accessories />
      <Safety />
      <Faq />
      <WaitlistForm />
      <StickyCta />
    </>
  );
}
