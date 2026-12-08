/** Small deterministic PRNG. Store its state to resume the exact simulation. */
export function normalizeSeed(seed) {
  if (Number.isFinite(seed)) return (Math.trunc(seed) >>> 0) || 0x6d2b79f5;
  let hash = 2166136261;
  for (const char of String(seed ?? 'gods-rise')) {
    hash ^= char.charCodeAt(0);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0 || 0x6d2b79f5;
}

export function nextRandom(state) {
  let t = (state + 0x6D2B79F5) >>> 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return { value: ((t ^ (t >>> 14)) >>> 0) / 4294967296, state: (state + 0x6D2B79F5) >>> 0 };
}
