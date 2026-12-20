/**
 * Small seeded PRNG (mulberry32).
 *
 * Every visual detail in this project — textures, initial orbital angles — is
 * generated procedurally, so it must be deterministic: the same seed has to
 * produce the same scene on every reload and in every test run.
 */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
