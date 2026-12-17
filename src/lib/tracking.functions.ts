/**
 * Server functions for the anonymous tracking tables (soft launch): cookie banner decisions and
 * experiment exposures. Like joinWaitlist, they write with the service role key; the tables have
 * RLS on and no policies, so the browser cannot read or write them directly.
 */
import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { ACTIVE_EXPERIMENT } from "@/experiments/config";
import { activeVariantFor } from "./experiment";

const lang = z.enum(["en", "es", "sr"]);
const path = z.string().max(2000).nullable();
const utm = z.string().max(200).nullable();

// TODO: remove this cast once src/integrations/supabase/types.ts is regenerated after the
// 20261217* migrations are applied; then the generated client knows both tables.
async function db(): Promise<SupabaseClient> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as unknown as SupabaseClient;
}

export const logCookieConsent = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        decision: z.enum(["accept", "reject"]),
        lang,
        landing_path: path,
        is_internal: z.boolean(),
      })
      .parse(data),
  )
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    const { error } = await (await db()).from("cookie_consent_log").insert(data);
    if (error) console.error("cookie_consent_log insert failed", error.code, error.message);
    return { ok: !error };
  });

export const logExposure = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z
      .object({
        visitor_id: z.string().uuid(),
        experiment_id: z.literal(ACTIVE_EXPERIMENT.id),
        variant: z.enum(ACTIVE_EXPERIMENT.variants),
        first_seen_at: z.string().datetime().nullable(),
        lang,
        landing_path: path,
        utm_source: utm,
        utm_medium: utm,
        utm_campaign: utm,
        referrer_domain: z.string().max(255).nullable(),
        device_type: z.enum(["mobile", "desktop"]),
        is_internal: z.boolean(),
      })
      .refine((e) => e.variant === activeVariantFor(e.visitor_id), "variant does not match")
      .parse(data),
  )
  .handler(async ({ data }): Promise<{ ok: boolean }> => {
    const { error } = await (
      await db()
    )
      .from("ab_exposures")
      .upsert(data, { onConflict: "visitor_id,experiment_id", ignoreDuplicates: true });
    if (error) console.error("ab_exposures insert failed", error.code, error.message);
    return { ok: !error };
  });
