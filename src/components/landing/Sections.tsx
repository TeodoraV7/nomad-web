import {
  ArrowDownUp,
  Backpack,
  Building2,
  Feather,
  Gem,
  Handbag,
  Laptop,
  Mountain,
  Plane,
  ShieldCheck,
  Sun,
  Timer,
  WalletMinimal,
  Waves,
  type LucideIcon,
} from "lucide-react";
import { DETAIL_IMAGES, USE_CASES, type UseCase } from "@/config/site";
import { CtaLink } from "./CtaLink";
import { ProductImage } from "./ProductImage";
import { PrototypeNote } from "./PrototypeNote";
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
    <section ref={ref} id="problem" className="bg-blush text-foreground grain [--eyebrow-color:var(--ink)]">
      <div className="container-nomad py-20 lg:py-28">
        <p className="eyebrow mb-4">{t.problem.eyebrow}</p>
        <h2 className="display-lg max-w-4xl text-balance text-foreground">{t.problem.title}</h2>
        <ul className="mt-14 grid gap-8 md:grid-cols-3">
          {t.problem.items.map((item, i) => {
            const Icon = problemIcons[i] ?? Waves;
            return (
              <li key={item.title} className="rounded-lg bg-card p-6 shadow-soft">
                <Icon className="mb-4 h-7 w-7 text-olive" aria-hidden />
                <h3 className="text-2xl">{item.title}</h3>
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
/** Same order as solution.features: ease of use → parent comfort → child comfort → materials →
 * compactness. */
const featureIcons: LucideIcon[] = [Timer, ShieldCheck, Feather, Gem, Backpack];

export function Solution() {
  const { t } = useLanding();
  const ref = useSectionView<HTMLElement>("solution");
  return (
    <section ref={ref} id="solution" className="bg-sand">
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
                className="rounded-lg border border-tan bg-card p-6 shadow-soft transition-transform duration-300 hover:-translate-y-1 first:bg-mint first:sm:col-span-2"
              >
                <Icon className="mb-4 h-7 w-7 text-olive" aria-hidden />
                <h3 className="text-xl">{f.title}</h3>
                <p className="mt-2 leading-relaxed text-muted-foreground">{f.text}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/* ---------- Product details ---------- */
/** Detail cards cycle through the soft surface colours. */
const detailCardColors = ["bg-blush", "bg-mint", "bg-sand"] as const;

export function Details() {
  const { t } = useLanding();
  const ref = useSectionView<HTMLElement>("details");
  return (
    <section ref={ref} id="details" className="bg-background grain">
      <div className="container-nomad py-20 lg:py-28">
        <SectionHeading eyebrow={t.details.eyebrow} title={t.details.title} />
        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DETAIL_IMAGES.map((image, i) => {
            const item = t.details.items[image];
            return (
              <li
                key={image}
                className={`group flex flex-col overflow-hidden rounded-lg shadow-soft ${detailCardColors[i % detailCardColors.length]}`}
              >
                <div className="relative aspect-[4/5] overflow-hidden">
                  <ProductImage
                    image={image}
                    alt={item.alt}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <PrototypeNote />
                </div>
                <div className="p-5">
                  <h3 className="text-2xl">{item.title}</h3>
                  <p className="mt-2 leading-relaxed text-muted-foreground">{item.text}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/* ---------- Use cases (text only, no photos) ---------- */
const useCaseIcons: Record<UseCase, LucideIcon> = {
  city: Building2,
  trail: Mountain,
  travel: Plane,
  work: Laptop,
};

export function UseCases() {
  const { t } = useLanding();
  const ref = useSectionView<HTMLElement>("use_cases");
  return (
    <section
      ref={ref}
      id="use-cases"
      className="bg-mint text-foreground grain [--eyebrow-color:var(--ink)]"
    >
      <div className="container-nomad py-20 lg:py-28">
        <SectionHeading eyebrow={t.useCases.eyebrow} title={t.useCases.title} />
        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {USE_CASES.map((useCase) => {
            const item = t.useCases.items[useCase];
            const Icon = useCaseIcons[useCase];
            return (
              <li key={useCase} className="rounded-lg bg-card p-6 shadow-soft">
                <Icon className="mb-4 h-7 w-7 text-olive" aria-hidden />
                <h3 className="text-2xl">{item.title}</h3>
                <p className="mt-2 leading-relaxed text-muted-foreground">{item.text}</p>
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
    <section ref={ref} id="pricing" className="bg-sand">
      <div className="container-nomad py-20 lg:py-28">
        <div className="grid items-center gap-10 rounded-lg border border-tan bg-card p-8 shadow-soft md:grid-cols-[auto_1fr] md:p-12">
          <div>
            <p className="eyebrow mb-3">{t.pricing.eyebrow}</p>
            <p className="inline-flex items-center rounded-full bg-sunrise px-6 py-3 text-5xl font-extrabold leading-none tracking-[-0.02em] sm:text-6xl">
              {t.pricing.title}
            </p>
          </div>
          <div className="md:border-l md:border-tan md:pl-10">
            <p className="leading-relaxed">{t.pricing.text}</p>
            <p className="mt-3 text-sm text-muted-foreground">{t.pricing.note}</p>
            <CtaLink location="pricing" label={t.pricing.cta} className="mt-6" />
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Accessories (coming soon) ---------- */
const accessoryIcons: Record<string, LucideIcon> = {
  backpack: Backpack,
  bag: Handbag,
  strap_pouch: WalletMinimal,
  toddler_hat: Sun,
};

export function Accessories() {
  const { t } = useLanding();
  const ref = useSectionView<HTMLElement>("accessories");
  return (
    <section ref={ref} id="accessories" className="bg-background grain">
      <div className="container-nomad py-20 lg:py-28">
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <p className="eyebrow">{t.accessories.eyebrow}</p>
          <span className="rounded-full bg-sunrise px-3 py-1 text-xs font-bold text-foreground">
            {t.accessories.badge}
          </span>
        </div>
        <h2 className="display-lg max-w-3xl text-balance">{t.accessories.title}</h2>
        <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground">
          {t.accessories.text}
        </p>
        <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {t.accessories.items.map((item) => {
            const Icon = accessoryIcons[item.key] ?? Backpack;
            return (
              <li key={item.key} className="rounded-lg border border-tan bg-card p-6 shadow-soft">
                <Icon className="mb-4 h-7 w-7 text-olive" aria-hidden />
                <h3 className="text-xl">{item.title}</h3>
                <p className="mt-2 leading-relaxed text-muted-foreground">{item.text}</p>
              </li>
            );
          })}
        </ul>
        <CtaLink location="accessories" label={t.accessories.cta} className="mt-10" />
      </div>
    </section>
  );
}

/* ---------- Safety ---------- */
export function Safety() {
  const { t } = useLanding();
  const ref = useSectionView<HTMLElement>("safety");
  return (
    <section ref={ref} id="safety" className="bg-mint text-foreground grain [--eyebrow-color:var(--ink)]">
      <div className="container-nomad py-20 lg:py-28">
        <p className="eyebrow mb-4">{t.safety.eyebrow}</p>
        <h2 className="display-lg text-foreground">{t.safety.title}</h2>
        <ul className="mt-12 grid gap-6 md:grid-cols-2">
          {t.safety.items.map((item) => (
            <li key={item.title} className="rounded-lg border border-tan bg-card p-6">
              <ShieldCheck className="mb-4 h-7 w-7 text-olive" aria-hidden />
              <h3 className="text-2xl">{item.title}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{item.text}</p>
            </li>
          ))}
        </ul>
        <p className="mt-8 max-w-2xl text-sm leading-relaxed text-muted-foreground">{t.safety.disclaimer}</p>
      </div>
    </section>
  );
}
