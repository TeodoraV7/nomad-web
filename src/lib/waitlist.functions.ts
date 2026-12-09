import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { CHILD_AGES, FIRST_ACCESSORIES, MAIN_USES } from "@/config/site";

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
  referrer: z.string().max(2000).nullable().optional(),
  landing_path: z.string().max(2000).nullable().optional(),
});

export type WaitlistInput = z.input<typeof waitlistInputSchema>;

export type WaitlistResult =
  | { ok: true }
  | { ok: false; error: "duplicate" | "invalid" | "server" };

export const joinWaitlist = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => waitlistInputSchema.parse(data))
  .handler(async ({ data }): Promise<WaitlistResult> => {
    // Honeypot filled => bot. Pretend success, store nothing.
    if (data.website && data.website.length > 0) {
      return { ok: true };
    }

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.rpc("join_waitlist", {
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
        policy_version: "2026-09-v0",
      },
    });

    if (error) {
      if (error.code === "23505") return { ok: false, error: "duplicate" };
      console.error("waitlist insert failed", error);
      return { ok: false, error: "server" };
    }
    return { ok: true };
  });
