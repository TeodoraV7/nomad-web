import {
  ArrowDownUp,
  Backpack,
  Feather,
  Gem,
  ShieldCheck,
  Timer,
  Waves,
  type LucideIcon,
} from "lucide-react";
import trailImg from "@/assets/use-trail.jpg";
import travelImg from "@/assets/use-travel.jpg";
import workImg from "@/assets/use-work.jpg";
import cityImg from "@/assets/hero-city.jpg";
import { CtaLink } from "./CtaLink";
import { useLanding } from "./LandingContext";
import { useSectionView } from "./useSectionView";

function SectionHeading({ eyebrow, title, className }: { eyebrow: string; title: string; className?: string }) {
  return (
    <div className={className}>
      <p className="eyebrow mb-4">{eyebrow}</p>
      <h2 className="display-lg max-w-3xl text-balance">{title}</h2>
    </div>
  );
}

/* ---------- Problem ---------- */
const problemIcons: LucideIcon[] = [ArrowDownUp, Waves, Backpack];

export function Problem() {
  const { t } = useLanding();
  const ref = useSectionView<HTMLElement>("problem");
  return (
    <section ref={ref} id="problem" className="relative overflow-hidden bg-blush text-foreground grain">
      <div aria-hidden className="absolute right-8 top-8 h-20 w-20 rounded-full border-4 border-accent/30" />
      <div className="container-nomad py-20 lg:py-28">
        <p className="eyebrow mb-4">{t.problem.eyebrow}</p>
        <h2 className="display-lg max-w-4xl text-balance text-foreground">{t.problem.title}</h2>
        <ul className="mt-14 grid gap-8 md:grid-cols-3">
          {t.problem.items.map((item, i) => {
            const Icon = problemIcons[i] ?? Waves;
            return (
              <li key={item.title} className="rounded-3xl bg-card/65 p-6 shadow-soft">
                <Icon className="mb-4 h-7 w-7 text-accent" aria-hidden />
                <h3 className="font-display text-2xl font-semibold leading-tight">
                  {item.title}
                </h3>
                <p className="mt-3 leading-relaxed text-muted-foreground">{item.text}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/* ---------- Solution / Features ---------- */
const featureIcons: LucideIcon[] = [Feather, ShieldCheck, Backpack, Timer, Gem];

export function Solution() {
  const { t } = useLanding();
  const ref = useSectionView<HTMLElement>("solution");
  return (
    <section ref={ref} id="solution" className="bg-background">
      <div className="container-nomad grid gap-12 py-20 lg:grid-cols-[1fr_1.2fr] lg:gap-20 lg:py-28">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SectionHeading eyebrow={t.solution.eyebrow} title={t.solution.title} />
          <p className="mt-6 max-w-md text-lg leading-relaxed text-muted-foreground">{t.solution.intro}</p>
        </div>
        <ul className="grid gap-4 sm:grid-cols-2">
          {t.solution.features.map((f, i) => {
            const Icon = featureIcons[i] ?? Gem;
            return (
              <li
                key={f.title}
                className="organic-card border border-border bg-card p-6 shadow-soft transition-transform duration-300 hover:-translate-y-1 first:bg-butter first:sm:col-span-2"
              >
                <span className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-full bg-sky text-moss-deep">
                  <Icon className="h-5 w-5" aria-hidden />
                </span>
                <h3 className="font-display text-xl font-semibold">{f.title}</h3>
                <p className="mt-2 leading-relaxed text-muted-foreground">{f.text}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/* ---------- Use cases ---------- */
const useCaseImages: Record<string, { src: string; w: number; h: number }> = {
  city: { src: cityImg, w: 1536, h: 1152 },
  trail: { src: trailImg, w: 1024, h: 1280 },
  travel: { src: travelImg, w: 1024, h: 1280 },
  work: { src: workImg, w: 1024, h: 1280 },
};

export function UseCases() {
  const { t } = useLanding();
  const ref = useSectionView<HTMLElement>("use_cases");
  return (
    <section ref={ref} id="use-cases" className="bg-sky grain">
      <div className="container-nomad py-20 lg:py-28">
        <SectionHeading eyebrow={t.useCases.eyebrow} title={t.useCases.title} />
        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {t.useCases.items.map((item) => {
            const img = useCaseImages[item.key] ?? { src: cityImg, w: 1536, h: 1152 };
            return (
              <li
                key={item.key}
                className="group relative aspect-[3/4] overflow-hidden rounded-[2rem] bg-moss-deep shadow-soft"
              >
                <img
                  src={img.src}
                  alt={item.alt}
                  width={img.w}
                  height={img.h}
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-foreground/85 via-foreground/15 to-transparent" />
                <div className="absolute inset-x-0 bottom-0 p-5 text-primary-foreground">
                  <h3 className="font-display text-3xl font-semibold leading-none">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-primary-foreground/85">{item.text}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/* ---------- Pricing ---------- */
export function Pricing() {
  const { t } = useLanding();
  const ref = useSectionView<HTMLElement>("pricing");
  return (
    <section ref={ref} id="pricing" className="bg-background">
      <div className="container-nomad py-20 lg:py-28">
        <div className="grid items-center gap-10 rounded-[2rem] border border-border bg-butter p-8 shadow-soft md:grid-cols-[auto_1fr] md:p-12">
          <div>
            <p className="eyebrow mb-3">{t.pricing.eyebrow}</p>
            <p className="font-display text-6xl font-semibold leading-none sm:text-7xl">
              {t.pricing.title}
            </p>
          </div>
          <div className="md:border-l md:border-border md:pl-10">
            <p className="text-lg leading-relaxed">{t.pricing.text}</p>
            <p className="mt-3 text-sm text-muted-foreground">{t.pricing.note}</p>
            <CtaLink location="pricing" label={t.pricing.cta} variant="accent" className="mt-6" />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Safety ---------- */
export function Safety() {
  const { t } = useLanding();
  const ref = useSectionView<HTMLElement>("safety");
  return (
    <section ref={ref} id="safety" className="bg-butter text-foreground grain">
      <div className="container-nomad py-20 lg:py-28">
        <p className="eyebrow mb-4">{t.safety.eyebrow}</p>
        <h2 className="display-lg text-foreground">{t.safety.title}</h2>
        <ul className="mt-12 grid gap-6 md:grid-cols-2">
          {t.safety.items.map((item) => (
            <li key={item.title} className="rounded-3xl border border-moss/20 bg-card/70 p-6">
              <ShieldCheck className="mb-4 h-7 w-7 text-moss-deep" aria-hidden />
              <h3 className="font-display text-2xl font-semibold">{item.title}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{item.text}</p>
            </li>
          ))}
        </ul>
        <p className="mt-8 max-w-2xl text-sm leading-relaxed text-muted-foreground">{t.safety.disclaimer}</p>
      </div>
    </section>
  );
}
