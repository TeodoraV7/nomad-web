import { z } from "zod";

/**
 * Pathname only: the query string can carry click IDs (fbclid, gclid) and debug parameters
 * (gtm_debug, qa) that are not stored. UTM parameters are read separately from the full URL.
 */
export function pathOnly(path: string): string {
  return path.split(/[?#]/, 1)[0] ?? "";
}

/**
 * landing_path as the server functions accept it. Also strips the query on the server, because a
 * first touch stored in the browser before this rule can still hold one.
 */
export const landingPathSchema = z
  .string()
  .max(2000)
  .transform((p) => pathOnly(p).slice(0, 500) || null)
  .nullable();
