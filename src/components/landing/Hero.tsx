import { CtaLink } from "./CtaLink";
import { ProductImage } from "./ProductImage";
import { PrototypeNote } from "./PrototypeNote";
import { useLanding } from "./LandingContext";
import { useSectionView } from "./useSectionView";

/**
 * Phones: headline, photo, text, then the CTAs (DOM order). From `lg` up the photo sits in the
 * right column and the headline and text are centred beside it: the 1fr rows above and below
 * take up the free height equally.
 */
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
      <div className="container-nomad grid gap-8 pb-16 pt-10 lg:grid-cols-[1fr_1.2fr] lg:grid-rows-[1fr_auto_auto_1fr] lg:gap-x-12 lg:gap-y-0 lg:pb-24 lg:pt-16">
        <div className="animate-fade-up lg:col-start-1 lg:row-start-2">
          <p className="eyebrow mb-5">{t.hero.eyebrow}</p>
          <h1 className="display-xl text-foreground">{copy.headline}</h1>
        </div>

        <figure className="relative -mx-5 sm:mx-0 animate-fade-up [animation-delay:150ms] lg:col-start-2 lg:row-span-4 lg:row-start-1 lg:self-center">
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

        <div className="animate-fade-up [animation-delay:250ms] lg:col-start-1 lg:row-start-3 lg:mt-6 lg:[animation-delay:75ms]">
          <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">
            {copy.subheadline}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <CtaLink location="hero" label={t.hero.cta} size="lg" />
            <CtaLink
              location="hero"
              label={t.hero.secondary}
              variant="secondary"
              size="lg"
              href="#everyday"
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
      </div>
    </section>
  );
}
