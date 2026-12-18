import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { CHILD_AGES, FIRST_ACCESSORIES, MAIN_USES } from "@/config/site";
import { ACTIVE_EXPERIMENT, REQUIRE_CONSENT_FOR_EXPERIMENT } from "@/experiments/config";
import { activeVariantFor } from "./experiment";
import { landingPathSchema } from "./landing-path";
import { retryOnJwtClockSkew } from "./supabase-retry";

const optionalText = z.string().max(300).nullable().optional();

export const waitlistInputSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254),
  country: z.string().min(2).max(10),
  child_age: z.enum(CHILD_AGES),
  main_use: z.enum(MAIN_USES),
  first_accessory: z.enum(FIRST_ACCESSORIES).nullable().optional(),
  consent: z.literal(true),
  language: z.enum(["en", "es", "sr"]),
  hero_variant: z.enum(["a", "b"]),
  // honeypot — must stay empty
  website: z.string().max(200).optional().default(""),
  utm_source: optionalText,
  utm_medium: optionalText,
  utm_campaign: optionalText,
  utm_content: optionalText,
  utm_term: optionalText,
  /** Referrer domain only. */
  referrer: z.string().max(255).nullable().optional(),
  /** Pathname only; a query string is stripped. */
  landing_path: landingPathSchema.optional(),
  // Experiment enrolment: null when the visitor did not accept analytics cookies.
  visitor_id: z.string().uuid().nullable().optional(),
  experiment_id: z.string().max(64).nullable().optional(),
  variant: z.string().max(16).nullable().optional(),
  // Exposure safety net: the same values logExposure receives.
  first_seen_at: z.string().datetime().nullable().optional(),
  device_type: z.enum(["mobile", "desktop"]).nullable().optional(),
  consent_analytics: z.boolean().optional().default(false),
  is_internal: z.boolean().optional().default(false),
});

export type WaitlistInput = z.input<typeof waitlistInputSchema>;

export type WaitlistResult =
  { ok: true } | { ok: false; error: "duplicate" | "invalid" | "server" };

export const joinWaitlist = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => waitlistInputSchema.parse(data))
  .handler(async ({ data }): Promise<WaitlistResult> => {
    // Honeypot filled => bot. Pretend success, store nothing.
    if (data.website && data.website.length > 0) {
      return { ok: true };
    }

    // Without analytics consent the visitor is not enrolled, whatever the client sent. A visitor ID
    // is kept only with a valid enrolment in the active experiment (same check as logExposure), so
    // every signup with a visitor_id can have a matching ab_exposures row.
    const visitorId = data.visitor_id ?? null;
    let enrolled =
      (data.consent_analytics || !REQUIRE_CONSENT_FOR_EXPERIMENT) && visitorId !== null;
    if (
      enrolled &&
      visitorId !== null &&
      (data.experiment_id !== ACTIVE_EXPERIMENT.id || data.variant !== activeVariantFor(visitorId))
    ) {
      console.warn("waitlist: enrolment does not match the active experiment, not stored");
      enrolled = false;
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Safety net: the exposure insert from the page (logExposure) can fail or never run. Upsert it
    // here before the signup; an existing row is left alone. A failure must not block the signup.
    if (enrolled && visitorId !== null) {
      const { error: exposureError } = await retryOnJwtClockSkew("ab_exposures", () =>
        supabaseAdmin.from("ab_exposures").upsert(
          {
            visitor_id: visitorId,
            experiment_id: ACTIVE_EXPERIMENT.id,
            variant: activeVariantFor(visitorId),
            first_seen_at: data.first_seen_at ?? null,
            lang: data.language,
            landing_path: data.landing_path ?? null,
            utm_source: data.utm_source?.slice(0, 200) ?? null,
            utm_medium: data.utm_medium?.slice(0, 200) ?? null,
            utm_campaign: data.utm_campaign?.slice(0, 200) ?? null,
            referrer_domain: data.referrer ?? null,
            device_type: data.device_type ?? null,
            is_internal: data.is_internal,
          },
          { onConflict: "visitor_id,experiment_id", ignoreDuplicates: true },
        ),
      );
      if (exposureError) {
        console.error(
          "waitlist: ab_exposures upsert failed",
          exposureError.code,
          exposureError.message,
        );
      }
    }

    const { error } = await retryOnJwtClockSkew("join_waitlist", () =>
      supabaseAdmin.rpc("join_waitlist", {
        p: {
          email: data.email,
          country: data.country,
          child_age: data.child_age,
          main_use: data.main_use,
          first_accessory: data.first_accessory ?? null,
          language: data.language,
          hero_variant: data.hero_variant,
          utm_source: data.utm_source ?? null,
          utm_medium: data.utm_medium ?? null,
          utm_campaign: data.utm_campaign ?? null,
          utm_content: data.utm_content ?? null,
          utm_term: data.utm_term ?? null,
          referrer: data.referrer ?? null,
          landing_path: data.landing_path ?? null,
          ga_client_id: null, // filled once GTM is added
          ga_session_id: null,
          visitor_id: enrolled ? visitorId : null,
          experiment_id: enrolled ? (data.experiment_id ?? null) : null,
          variant: enrolled ? (data.variant ?? null) : null,
          consent_analytics: data.consent_analytics,
          is_internal: data.is_internal,
          policy_version: "2026-09-v0",
        },
      }),
    );

    if (error) {
      if (error.code === "23505") return { ok: false, error: "duplicate" };
      console.error("waitlist insert failed", error.code, error.message);
      return { ok: false, error: "server" };
    }
    return { ok: true };
  });
