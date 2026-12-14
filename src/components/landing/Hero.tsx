import { CtaLink } from "./CtaLink";
import { ProductImage } from "./ProductImage";
import { PrototypeNote } from "./PrototypeNote";
import { useLanding } from "./LandingContext";
import { useSectionView } from "./useSectionView";

export function Hero() {
  const { t, heroVariant } = useLanding();
  const ref = useSectionView<HTMLElement>("hero");
  const copy = t.hero.variants[heroVariant];

  return (
    <section
      ref={ref}
      id="hero"
      className="relative overflow-hidden bg-background grain"
      data-variant={heroVariant}
    >
      <div className="container-nomad grid gap-10 pb-16 pt-10 lg:grid-cols-[1fr_1.2fr] lg:items-center lg:gap-12 lg:pb-24 lg:pt-16">
        <div className="animate-fade-up">
          <p className="eyebrow mb-5">{t.hero.eyebrow}</p>
          <h1 className="display-xl text-foreground">{copy.headline}</h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
            {copy.subheadline}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <CtaLink location="hero" label={t.hero.cta} size="lg" />
            <CtaLink
              location="hero"
              label={t.hero.secondary}
              variant="secondary"
              size="lg"
              href="#problem"
            />
          </div>
          <p className="mt-6 inline-flex items-center rounded-full bg-sunrise px-5 py-2 text-xl font-extrabold tracking-[-0.01em] text-foreground">
            {t.hero.price}
          </p>
          <ul className="mt-6 flex flex-wrap gap-2" aria-label="Highlights">
            {t.hero.badges.map((b) => (
              <li
                key={b}
                className="rounded-full border border-tan bg-sand px-3 py-1 text-sm font-semibold text-muted-foreground"
              >
                {b}
              </li>
            ))}
          </ul>
        </div>

        <figure className="relative -mx-5 sm:mx-0 animate-fade-up [animation-delay:150ms]">
          <div className="relative overflow-hidden rounded-lg border-8 border-card shadow-lift">
            <ProductImage
              image="lifestyle_street"
              alt={t.hero.imageAlt}
              priority
              className="aspect-[4/5] w-full object-cover object-[center_20%] sm:aspect-[4/3] lg:aspect-[4/5]"
            />
            <PrototypeNote />
          </div>
        </figure>
      </div>
    </section>
  );
}
