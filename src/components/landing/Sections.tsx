import {
  Backpack,
  Building2,
  Coffee,
  Handbag,
  Plane,
  ShieldCheck,
  Sun,
  Trees,
  WalletMinimal,
  type LucideIcon,
} from "lucide-react";
import { FEATURE_IMAGES, USE_CASES, type FeatureImageKey, type UseCase } from "@/config/site";
import { AnnotatedPhoto } from "./AnnotatedPhoto";
import { CtaLink } from "./CtaLink";
import { ProductImage } from "./ProductImage";
import { PrototypeNote } from "./PrototypeNote";
import { useLanding } from "./LandingContext";
import { useSectionView } from "./useSectionView";

function SectionHeading({
  eyebrow,
  title,
  className,
}: {
  eyebrow: string;
  title: string;
  className?: string;
}) {
  return (
    <div className={className}>
      <p className="eyebrow mb-4">{eyebrow}</p>
      <h2 className="display-lg max-w-3xl text-balance">{title}</h2>
    </div>
  );
}

/** Smaller heading for a part of a section (eyebrow + h3). */
function SubHeading({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div>
      <p className="eyebrow mb-3">{eyebrow}</p>
      <h3 className="max-w-xl text-3xl text-balance md:text-4xl">{title}</h3>
    </div>
  );
}

/* ---------- Everyday life with a toddler: lifestyle pitch, then how it works ---------- */
/** One section in two parts, each with its own `section_view` name and anchor id: the lifestyle
 * pitch (`everyday`: title, subtitle, photo, text and the everyday situations) and the steps
 * (`how_it_works`). Phones: heading, photo, text, situations, as in the hero; the steps swipe
 * sideways. From `lg` up the photo sits in the left column with the heading and text centred
 * beside it (the 1fr rows above and below take up the free height equally), and the situations
 * run in one row of four underneath. */
const momentIcons: Record<UseCase, LucideIcon> = {
  city: Building2,
  outdoors: Trees,
  errands: Coffee,
  travel: Plane,
};

export function EverydayLife() {
  const { t } = useLanding();
  const pitchRef = useSectionView<HTMLDivElement>("everyday");
  const howRef = useSectionView<HTMLDivElement>("how_it_works");
  return (
    <section
      id="everyday"
      className="scroll-mt-20 bg-blush text-foreground grain [--eyebrow-color:var(--ink)]"
    >
      <div className="container-nomad py-20 lg:py-28">
        <div
          ref={pitchRef}
          className="grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:grid-rows-[1fr_auto_auto_1fr_auto] lg:gap-x-16 lg:gap-y-0"
        >
          <div className="lg:col-start-2 lg:row-start-2">
            <SectionHeading eyebrow={t.everyday.eyebrow} title={t.everyday.title} />
            <p className="mt-4 text-xl font-bold leading-snug text-balance md:text-2xl">
              {t.everyday.subtitle}
            </p>
          </div>

          <figure className="relative overflow-hidden rounded-lg shadow-lift lg:col-start-1 lg:row-span-4 lg:row-start-1 lg:self-center">
            <ProductImage
              image="lifestyle_park"
              alt={t.everyday.imageAlt}
              className="aspect-[4/3] w-full object-cover object-[55%_center] lg:aspect-square"
            />
            <PrototypeNote />
          </figure>

          <p className="text-lg leading-relaxed text-muted-foreground lg:col-start-2 lg:row-start-3 lg:mt-6">
            {t.everyday.text}
          </p>

          <ul className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:col-span-2 lg:row-start-5 lg:mt-14 lg:grid-cols-4">
            {USE_CASES.map((moment) => {
              const item = t.everyday.moments[moment];
              const Icon = momentIcons[moment];
              return (
                <li key={moment} className="flex gap-3">
                  <Icon className="mt-0.5 h-6 w-6 shrink-0 text-olive" aria-hidden />
                  <div>
                    <h3 className="text-lg">{item.title}</h3>
                    <p className="mt-1 leading-relaxed text-muted-foreground">{item.text}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>

        <div
          ref={howRef}
          id="how-it-works"
          className="mt-16 scroll-mt-20 border-t border-tan pt-12 lg:mt-20 lg:grid lg:grid-cols-[1fr_2fr] lg:gap-12 lg:pt-16"
        >
          <div>
            <SubHeading eyebrow={t.howItWorks.eyebrow} title={t.howItWorks.title} />
            <CtaLink
              location="how_it_works"
              label={t.howItWorks.cta}
              className="mt-8 hidden lg:inline-flex"
            />
          </div>
          <ol className="swipe-row mt-8 gap-4 md:grid md:grid-cols-3 lg:mt-0">
            {t.howItWorks.steps.map((step, i) => (
              <li key={step.title} className="rounded-lg bg-card p-6 shadow-soft">
                <span
                  aria-hidden
                  className="block text-5xl font-extrabold leading-none tracking-[-0.02em] text-foreground"
                >
                  {i + 1}
                </span>
                <h4 className="mt-4 text-xl">{step.title}</h4>
                <p className="mt-2 leading-relaxed text-muted-foreground">{step.text}</p>
              </li>
            ))}
          </ol>
          <CtaLink location="how_it_works" label={t.howItWorks.cta} className="mt-10 lg:hidden" />
        </div>
      </div>
    </section>
  );
}

/* ---------- Hip NOMAD steps in: features written on the product photos ---------- */
/** Tile layout per photo. Phones: a two-column grid, wide / small, small / wide. From `sm` up:
 * 2 × 2, the top row portrait (4:5), the bottom row square; beside the heading from `xl` up.
 * `--ta` is the tile's aspect ratio. The photos are small (~340–520 px wide), so the grid is
 * capped at 48rem: tiles stay near their real size. */
const featureTiles: Record<FeatureImageKey, string> = {
  adjust_in_use: "col-span-2 sm:col-span-1 [--ta:0.8]",
  strap_markings: "[--ta:0.75] sm:[--ta:0.8]",
  seat_detail: "[--ta:0.75] sm:[--ta:1]",
  flat_lay: "col-span-2 sm:col-span-1 [--ta:1]",
};

export function Solution() {
  const { t } = useLanding();
  const ref = useSectionView<HTMLElement>("solution");
  return (
    <section ref={ref} id="solution" className="bg-background grain">
      <div className="container-nomad grid gap-10 py-20 lg:py-28 xl:grid-cols-[1fr_1.3fr] xl:gap-16">
        <div className="xl:sticky xl:top-28 xl:self-start">
          <SectionHeading eyebrow={t.solution.eyebrow} title={t.solution.title} />
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted-foreground xl:max-w-md">
            {t.solution.intro}
          </p>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted-foreground xl:max-w-md">
            {t.solution.prototypeNote}
          </p>
        </div>
        <ul className="grid grid-cols-2 gap-3 sm:max-w-3xl sm:gap-4 xl:max-w-none">
          {FEATURE_IMAGES.map(({ image, callouts }) => (
            <li key={image} className={featureTiles[image]}>
              <AnnotatedPhoto image={image} callouts={callouts} />
            </li>
          ))}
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
        <ul className="swipe-row mt-12 gap-4 md:grid md:grid-cols-2 lg:grid-cols-4">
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
    <section
      ref={ref}
      id="safety"
      className="bg-mint text-foreground grain [--eyebrow-color:var(--ink)]"
    >
      <div className="container-nomad py-20 lg:py-28">
        <p className="eyebrow mb-4">{t.safety.eyebrow}</p>
        <h2 className="display-lg text-foreground">{t.safety.title}</h2>
        <ul className="mt-10 grid gap-6 rounded-lg border border-tan bg-card p-5 sm:p-6 md:mt-12 md:grid-cols-2 md:gap-10 md:p-8">
          {t.safety.items.map((item) => (
            <li key={item.title} className="flex gap-4">
              <ShieldCheck className="h-6 w-6 shrink-0 text-olive md:h-7 md:w-7" aria-hidden />
              <div className="min-w-0">
                <h3 className="text-lg md:text-2xl">{item.title}</h3>
                <p className="mt-1 text-[0.9375rem] leading-relaxed text-muted-foreground md:mt-2 md:text-base">
                  {item.text}
                </p>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-8 max-w-2xl text-sm leading-relaxed text-muted-foreground">
          {t.safety.disclaimer}
        </p>
      </div>
    </section>
  );
}
