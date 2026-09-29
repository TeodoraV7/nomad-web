import heroImg from "@/assets/hero-city.jpg";
import { CtaLink } from "./CtaLink";
import { useLanding } from "./LandingContext";
import { useSectionView } from "./useSectionView";

export function Hero() {
  const { t, heroVariant } = useLanding();
  const ref = useSectionView<HTMLElement>("hero");
  const copy = t.hero.variants[heroVariant];

  return (
    <section ref={ref} id="hero" className="relative overflow-hidden bg-background grain" data-variant={heroVariant}>
      <div aria-hidden className="absolute -right-20 top-8 h-56 w-56 rounded-full bg-butter/70" />
      <div aria-hidden className="absolute -left-24 bottom-2 h-48 w-72 rounded-[50%] bg-sky/60" />
      <div className="container-nomad grid gap-10 pb-16 pt-10 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-14 lg:pb-28 lg:pt-20">
        <div className="animate-fade-up">
          <p className="eyebrow mb-5">{t.hero.eyebrow}</p>
          <h1 className="display-xl text-foreground">{copy.headline}</h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground sm:text-xl">
            {copy.subheadline}
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <CtaLink location="hero" label={t.hero.cta} variant="accent" size="lg" />
            <CtaLink location="hero" label={t.hero.secondary} variant="ghost" size="lg" href="#problem" />
          </div>
          <p className="mt-6 font-display text-2xl font-semibold text-foreground">
            {t.hero.price}
          </p>
          <ul className="mt-6 flex flex-wrap gap-2" aria-label="Highlights">
            {t.hero.badges.map((b) => (
              <li
                key={b}
                className="rounded-full border border-border bg-card/80 px-3 py-1 text-xs font-medium tracking-normal text-muted-foreground"
              >
                {b}
              </li>
            ))}
          </ul>
        </div>

        <figure className="relative -mx-5 sm:mx-0 animate-fade-up [animation-delay:150ms]">
          <div className="organic-card overflow-hidden border-8 border-card shadow-lift">
            <img
              src={heroImg}
              alt={t.hero.imageAlt}
              width={1536}
              height={1152}
              fetchPriority="high"
              className="aspect-[4/3] w-full object-cover lg:aspect-[5/6]"
            />
          </div>
          <div aria-hidden className="absolute -bottom-6 -left-3 hidden h-20 w-20 rotate-[-8deg] rounded-full border-4 border-card bg-blush shadow-soft sm:block" />
        </figure>
      </div>
    </section>
  );
}
