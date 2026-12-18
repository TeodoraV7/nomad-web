import { useMemo, useRef, useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Check, Copy, MessageCircle } from "lucide-react";
import {
  CHILD_AGES,
  FIRST_ACCESSORIES,
  MAIN_USES,
  OTHER_COUNTRIES,
  PRIORITY_COUNTRIES,
  type ChildAge,
  type FirstAccessory,
  type MainUse,
} from "@/config/site";
import { ACTIVE_EXPERIMENT } from "@/experiments/config";
import { LOCALE_TAGS } from "@/i18n";
import { track } from "@/lib/analytics";
import { getAttribution, isInternalTraffic } from "@/lib/attribution";
import { hasAnalyticsConsent } from "@/lib/consent";
import { cn } from "@/lib/utils";
import { joinWaitlist } from "@/lib/waitlist.functions";
import { useLanding } from "./LandingContext";
import { useSectionView } from "./useSectionView";

type FieldErrors = Partial<
  Record<"email" | "country" | "childAge" | "mainUse" | "consent", string>
>;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const fieldClass =
  "h-12 w-full rounded-lg border border-tan bg-white px-4 text-base text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sage-deep aria-[invalid=true]:border-destructive";
const labelClass = "mb-1.5 block text-sm font-semibold";

function useCountryNames(locale: string) {
  return useMemo(() => {
    try {
      const dn = new Intl.DisplayNames(
        [LOCALE_TAGS[locale as keyof typeof LOCALE_TAGS] ?? locale],
        {
          type: "region",
        },
      );
      return (code: string) => dn.of(code) ?? code;
    } catch {
      return (code: string) => code;
    }
  }, [locale]);
}

export function WaitlistForm() {
  const { t, locale, heroVariant, experiment } = useLanding();
  const ref = useSectionView<HTMLElement>("waitlist");
  const submit = useServerFn(joinWaitlist);
  const countryName = useCountryNames(locale);

  const [email, setEmail] = useState("");
  const [country, setCountry] = useState("");
  const [childAge, setChildAge] = useState<ChildAge | "">("");
  const [mainUse, setMainUse] = useState<MainUse | "">("");
  const [firstAccessory, setFirstAccessory] = useState<FirstAccessory | "">("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState(""); // honeypot
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [status, setStatus] = useState<"idle" | "submitting" | "success">("idle");
  const [copied, setCopied] = useState(false);
  const started = useRef(false);

  const onStart = () => {
    if (!started.current) {
      started.current = true;
      track("waitlist_form_start", { form_location: "waitlist" });
    }
  };

  const validate = (): FieldErrors => {
    const e: FieldErrors = {};
    if (!EMAIL_RE.test(email.trim())) e.email = t.waitlist.errors.email;
    if (!country) e.country = t.waitlist.errors.country;
    if (!childAge) e.childAge = t.waitlist.errors.childAge;
    if (!mainUse) e.mainUse = t.waitlist.errors.mainUse;
    if (!consent) e.consent = t.waitlist.errors.consent;
    return e;
  };

  const onSubmit = async (ev: FormEvent) => {
    ev.preventDefault();
    setFormError(null);
    const e = validate();
    setErrors(e);
    const firstError = Object.keys(e)[0];
    if (firstError) {
      track("waitlist_error", { error_type: `validation_${firstError}` });
      document.getElementById(`wl-${firstError}`)?.focus();
      return;
    }
    setStatus("submitting");
    try {
      const touch = getAttribution();
      const result = await submit({
        data: {
          email: email.trim(),
          country,
          child_age: childAge as ChildAge,
          main_use: mainUse as MainUse,
          first_accessory: firstAccessory || null,
          consent: true,
          language: locale,
          hero_variant: heroVariant,
          website,
          visitor_id: experiment?.visitorId ?? null,
          experiment_id: experiment ? ACTIVE_EXPERIMENT.id : null,
          variant: experiment?.variant ?? null,
          // For the exposure safety net in joinWaitlist.
          first_seen_at: experiment?.firstSeenAt ?? null,
          device_type: window.innerWidth < 768 ? "mobile" : "desktop",
          consent_analytics: hasAnalyticsConsent(),
          is_internal: isInternalTraffic(),
          utm_source: touch?.utm_source ?? null,
          utm_medium: touch?.utm_medium ?? null,
          utm_campaign: touch?.utm_campaign ?? null,
          utm_content: touch?.utm_content ?? null,
          utm_term: touch?.utm_term ?? null,
          referrer: touch?.referrer_domain ?? null,
          landing_path: touch?.landing_path ?? null,
        },
      });
      if (result.ok) {
        track("waitlist_submit", {
          form_location: "waitlist",
          country,
          child_age: childAge,
          main_use: mainUse,
          first_accessory: firstAccessory || "none",
        });
        setStatus("success");
      } else {
        track("waitlist_error", { error_type: result.error });
        setFormError(
          result.error === "duplicate" ? t.waitlist.errors.duplicate : t.waitlist.errors.generic,
        );
        setStatus("idle");
      }
    } catch {
      track("waitlist_error", { error_type: "network" });
      setFormError(t.waitlist.errors.generic);
      setStatus("idle");
    }
  };

  const shareUrl =
    typeof window !== "undefined" ? `${window.location.origin}/${locale}` : `/${locale}`;
  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(`${t.waitlist.success.shareText} ${shareUrl}`)}`;

  const copyLink = async () => {
    track("share_click", { channel: "copy_link" });
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      /* clipboard unavailable */
    }
  };

  return (
    <section
      ref={ref}
      id="waitlist"
      className="bg-blush text-foreground grain scroll-mt-20 [--eyebrow-color:var(--ink)]"
    >
      <div className="container-nomad grid gap-10 py-20 lg:grid-cols-[1fr_1.2fr] lg:gap-16 lg:py-28">
        <div>
          <p className="eyebrow mb-4">{t.waitlist.eyebrow}</p>
          <h2 className="display-lg text-foreground">{t.waitlist.title}</h2>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-muted-foreground">
            {t.waitlist.text}
          </p>
        </div>

        <div className="rounded-lg bg-card p-6 text-card-foreground shadow-lift sm:p-8">
          {status === "success" ? (
            <div role="status" aria-live="polite" className="animate-fade-up">
              <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-sage-deep text-white">
                <Check className="h-6 w-6" aria-hidden />
              </span>
              <h3 className="mt-5 text-4xl">{t.waitlist.success.title}</h3>
              <p className="mt-3 leading-relaxed text-muted-foreground">
                {t.waitlist.success.text}
              </p>
              <p className="mt-8 text-sm font-semibold text-muted-foreground">
                {t.waitlist.success.share}
              </p>
              <div className="mt-3 flex flex-col gap-3 sm:flex-row">
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => track("share_click", { channel: "whatsapp" })}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-copper px-6 font-bold text-white transition hover:bg-terracotta"
                >
                  <MessageCircle className="h-5 w-5" aria-hidden />
                  {t.waitlist.success.whatsapp}
                </a>
                <button
                  type="button"
                  onClick={copyLink}
                  className="inline-flex h-12 items-center justify-center gap-2 rounded-full border-[1.5px] border-ink px-6 font-bold transition hover:bg-sand"
                >
                  {copied ? (
                    <Check className="h-5 w-5" aria-hidden />
                  ) : (
                    <Copy className="h-5 w-5" aria-hidden />
                  )}
                  {copied ? t.waitlist.success.copied : t.waitlist.success.copy}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={onSubmit} onFocusCapture={onStart} noValidate className="space-y-5">
              <div>
                <label htmlFor="wl-email" className={labelClass}>
                  {t.waitlist.fields.email} *
                </label>
                <input
                  id="wl-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.waitlist.fields.emailPlaceholder}
                  aria-invalid={!!errors.email}
                  aria-describedby={errors.email ? "wl-email-err" : undefined}
                  className={fieldClass}
                />
                {errors.email && (
                  <p id="wl-email-err" className="mt-1.5 text-sm text-destructive">
                    {errors.email}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="wl-country" className={labelClass}>
                  {t.waitlist.fields.country} *
                </label>
                <select
                  id="wl-country"
                  name="country"
                  required
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  aria-invalid={!!errors.country}
                  aria-describedby={errors.country ? "wl-country-err" : undefined}
                  className={cn(fieldClass, !country && "text-muted-foreground")}
                >
                  <option value="" disabled>
                    {t.waitlist.fields.countryPlaceholder}
                  </option>
                  {PRIORITY_COUNTRIES.map((c) => (
                    <option key={c} value={c}>
                      {countryName(c)}
                    </option>
                  ))}
                  <option disabled>──────────</option>
                  {OTHER_COUNTRIES.map((c) => (
                    <option key={c} value={c}>
                      {c === "OTHER" ? t.waitlist.countries.OTHER : countryName(c)}
                    </option>
                  ))}
                </select>
                {errors.country && (
                  <p id="wl-country-err" className="mt-1.5 text-sm text-destructive">
                    {errors.country}
                  </p>
                )}
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="wl-childAge" className={labelClass}>
                    {t.waitlist.fields.childAge} *
                  </label>
                  <select
                    id="wl-childAge"
                    name="child_age"
                    required
                    value={childAge}
                    onChange={(e) => setChildAge(e.target.value as ChildAge)}
                    aria-invalid={!!errors.childAge}
                    aria-describedby={errors.childAge ? "wl-childAge-err" : undefined}
                    className={cn(fieldClass, !childAge && "text-muted-foreground")}
                  >
                    <option value="" disabled>
                      —
                    </option>
                    {CHILD_AGES.map((a) => (
                      <option key={a} value={a}>
                        {t.waitlist.childAges[a]}
                      </option>
                    ))}
                  </select>
                  {errors.childAge && (
                    <p id="wl-childAge-err" className="mt-1.5 text-sm text-destructive">
                      {errors.childAge}
                    </p>
                  )}
                </div>
                <div>
                  <label htmlFor="wl-mainUse" className={labelClass}>
                    {t.waitlist.fields.mainUse} *
                  </label>
                  <select
                    id="wl-mainUse"
                    name="main_use"
                    required
                    value={mainUse}
                    onChange={(e) => setMainUse(e.target.value as MainUse)}
                    aria-invalid={!!errors.mainUse}
                    aria-describedby={errors.mainUse ? "wl-mainUse-err" : undefined}
                    className={cn(fieldClass, !mainUse && "text-muted-foreground")}
                  >
                    <option value="" disabled>
                      —
                    </option>
                    {MAIN_USES.map((u) => (
                      <option key={u} value={u}>
                        {t.waitlist.mainUses[u]}
                      </option>
                    ))}
                  </select>
                  {errors.mainUse && (
                    <p id="wl-mainUse-err" className="mt-1.5 text-sm text-destructive">
                      {errors.mainUse}
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label htmlFor="wl-firstAccessory" className={labelClass}>
                  {t.waitlist.fields.firstAccessory}
                </label>
                <select
                  id="wl-firstAccessory"
                  name="first_accessory"
                  value={firstAccessory}
                  onChange={(e) => setFirstAccessory(e.target.value as FirstAccessory | "")}
                  className={cn(fieldClass, !firstAccessory && "text-muted-foreground")}
                >
                  <option value="">{t.waitlist.fields.firstAccessoryPlaceholder}</option>
                  {FIRST_ACCESSORIES.map((a) => (
                    <option key={a} value={a}>
                      {t.waitlist.firstAccessories[a]}
                    </option>
                  ))}
                </select>
              </div>

              {/* Honeypot — hidden from humans, tempting for bots */}
              <div
                className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden"
                aria-hidden="true"
              >
                <label htmlFor="wl-website">{t.waitlist.fields.website}</label>
                <input
                  id="wl-website"
                  name="website"
                  type="text"
                  tabIndex={-1}
                  autoComplete="off"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                />
              </div>

              <div>
                <label className="flex cursor-pointer items-start gap-3 text-sm leading-relaxed">
                  <input
                    id="wl-consent"
                    name="consent"
                    type="checkbox"
                    required
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    aria-invalid={!!errors.consent}
                    aria-describedby={errors.consent ? "wl-consent-err" : undefined}
                    className="mt-1 h-4 w-4 shrink-0 accent-sage-deep"
                  />
                  <span>
                    {t.waitlist.fields.consentBefore}
                    <Link
                      to="/$lang/privacy"
                      params={{ lang: locale }}
                      className="font-semibold text-sage-deep underline underline-offset-2 hover:text-foreground"
                    >
                      {t.waitlist.fields.consentLink}
                    </Link>
                    {t.waitlist.fields.consentAfter}
                  </span>
                </label>
                {errors.consent && (
                  <p id="wl-consent-err" className="mt-1.5 text-sm text-destructive">
                    {errors.consent}
                  </p>
                )}
              </div>

              {formError && (
                <p role="alert" className="rounded-lg bg-sand px-4 py-3 text-sm">
                  {formError}
                </p>
              )}

              <button
                type="submit"
                disabled={status === "submitting"}
                className="inline-flex h-14 w-full items-center justify-center rounded-full bg-copper text-base font-bold text-white shadow-soft transition hover:bg-terracotta active:bg-terracotta disabled:opacity-60"
              >
                {status === "submitting" ? t.waitlist.submitting : t.waitlist.submit}
              </button>
              <p className="text-center text-sm text-muted-foreground">{t.waitlist.microcopy}</p>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
