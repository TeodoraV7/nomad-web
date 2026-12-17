/**
 * FNV-1a 32-bit hash over the UTF-8 bytes of a string (offset basis 0x811c9dc5, prime
 * 0x01000193). Used for deterministic experiment assignment, so the analysis can recompute any
 * visitor's variant from `experiment_id` and `visitor_id`. Runs in the browser and on the server.
 */
export function fnv1a32(input: string): number {
  let hash = 0x811c9dc5;
  for (const byte of new TextEncoder().encode(input)) {
    hash ^= byte;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}
