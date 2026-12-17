/**
 * Retry a Supabase call that failed with PGRST303 ("JWT issued at future"). With the new
 * `sb_secret_` keys, the Supabase gateway mints a short-lived JWT per request; when PostgREST's
 * clock is slightly behind the gateway's, it rejects that token. Nothing was written, so a retry
 * after a short wait is safe. Seen in production on 2026-12-17.
 */
export async function retryOnJwtClockSkew<T extends { error: { code?: string } | null }>(
  label: string,
  run: () => PromiseLike<T>,
  attempts = 3,
): Promise<T> {
  let result = await run();
  for (let i = 1; i < attempts && result.error?.code === "PGRST303"; i++) {
    console.warn(`${label}: PGRST303, retry ${i}`);
    await new Promise((resolve) => setTimeout(resolve, 400 * i));
    result = await run();
  }
  return result;
}
