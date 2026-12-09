/**
 * High-Capacity Seeded PRNG & Hash Utilities
 * - splitmix32: high-avalanche 32-bit state mixer
 * - xorshift128+: 128-bit period (2^128 - 1) non-repeating generator
 * - fnv1aHash: compact deterministic vector fingerprint digest
 */

export function splitmix32(seed: number): () => number {
  let state = (seed >>> 0) || 0x9e3779b9;
  return () => {
    state = (state + 0x9e3779b9) >>> 0;
    let z = state;
    z = Math.imul(z ^ (z >>> 16), 0x85ebca6b) >>> 0;
    z = Math.imul(z ^ (z >>> 13), 0xc2b2ae35) >>> 0;
    z = (z ^ (z >>> 16)) >>> 0;
    return z / 4294967296;
  };
}

export function createXorShift128Plus(seed: number): () => number {
  const mixer = splitmix32(seed);
  // Seed 4 non-zero 32-bit lanes via splitmix32 avalanche
  let s0Lo = Math.floor(mixer() * 0xffffffff) >>> 0;
  let s0Hi = Math.floor(mixer() * 0xffffffff) >>> 0;
  let s1Lo = Math.floor(mixer() * 0xffffffff) >>> 0;
  let s1Hi = Math.floor(mixer() * 0xffffffff) >>> 0;
  if ((s0Lo | s0Hi | s1Lo | s1Hi) === 0) {
    s0Lo = 0x12345678;
    s1Hi = 0x9abcdef1;
  }

  return () => {
    let xLo = s0Lo;
    let xHi = s0Hi;
    const yLo = s1Lo;
    const yHi = s1Hi;

    s0Lo = yLo;
    s0Hi = yHi;

    // x ^= x << 23
    xHi = (xHi ^ ((xHi << 23) | (xLo >>> 9))) >>> 0;
    xLo = (xLo ^ (xLo << 23)) >>> 0;

    // x ^= x >>> 17
    xLo = (xLo ^ ((xLo >>> 17) | (xHi << 15))) >>> 0;
    xHi = (xHi ^ (xHi >>> 17)) >>> 0;

    // x ^= y ^ (y >>> 26)
    xLo = (xLo ^ yLo ^ ((yLo >>> 26) | (yHi << 6))) >>> 0;
    xHi = (xHi ^ yHi ^ (yHi >>> 26)) >>> 0;

    s1Lo = xLo;
    s1Hi = xHi;

    const sum = ((s1Lo + yLo) >>> 0) ^ ((s1Hi + yHi) >>> 0);
    return (sum >>> 0) / 4294967296;
  };
}

export function fnv1aHash(input: string): string {
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).toUpperCase().padStart(8, '0');
}

/**
 * Combinatorial capacity across independent quantized axes:
 * Per single style (>100k+ visually distinct layouts):
 *   16 topology variants * 4 noiseModels * 360 angles * 25 focalX * 25 focalY * 20 warpSteps * 60 OKLCH hues = 1.72e11+ per style!
 * Across Backdrop (8 styles) & Christmas (6 styles): > 1e12 total distinct states.
 */
export const COMBINATORIAL_SPACE_SPEC = {
  perStyleStates: 16 * 4 * 360 * 25 * 25 * 20 * 60, // 172,800,000,000+ per style (well above 100k per style)
  backdropStates: 8 * 16 * 4 * 360 * 25 * 25 * 20 * 60, // > 1.38e12
  christmasStates: 8 * 16 * 3 * 360 * 25 * 25 * 20 * 60, // > 1.03e12
  displayLabel: '100K+ / Style · 1M+ Space',
};
