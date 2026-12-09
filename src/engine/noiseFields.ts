import { createNoise2D } from 'simplex-noise';
import { createXorShift128Plus } from './prng';
import { NoiseModel } from './types';

function fade(t: number): number {
  return t * t * t * (t * (t * 6 - 15) + 10);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

const GRAD_DIRS: ReadonlyArray<[number, number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [0.70710678, 0.70710678],
  [-0.70710678, 0.70710678],
  [0.70710678, -0.70710678],
  [-0.70710678, -0.70710678],
];

export interface MultiNoiseSampler {
  simplex: (x: number, y: number) => number;
  perlin: (x: number, y: number) => number;
  value: (x: number, y: number) => number;
  worley: (x: number, y: number) => { f1: number; f2MinusF1: number };
  sampleFbm: (model: NoiseModel, x: number, y: number, octaves: number) => number;
  sampleCurlDrift: (x: number, y: number, model?: NoiseModel) => [number, number];
}

/**
 * Deterministic multi-algorithm procedural noise generator:
 * - Simplex 2D (via open-source simplex-noise)
 * - Classic Perlin 2D Gradient Noise (quintic smoothstep)
 * - Lattice Value Noise 2D
 * - Worley / Cellular Voronoi 2D (F1 + F2-F1)
 * - Multi-octave FBM & divergence-free curl turbulence
 */
export function createMultiNoiseSampler(seed: number): MultiNoiseSampler {
  const rng = createXorShift128Plus(seed);
  const simplexRaw = createNoise2D(rng);

  // Build deterministic 512-entry permutation & lattice tables
  const perm = new Uint8Array(512);
  const valTable = new Float32Array(256);
  const base = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = base[i];
    base[i] = base[j];
    base[j] = tmp;
  }
  for (let i = 0; i < 256; i++) {
    perm[i] = base[i];
    perm[i + 256] = base[i];
    valTable[i] = rng() * 2 - 1;
  }

  const perlin = (x: number, y: number): number => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    const X = xi & 255;
    const Y = yi & 255;

    const u = fade(xf);
    const v = fade(yf);

    const g00 = GRAD_DIRS[perm[perm[X] + Y] & 7];
    const g10 = GRAD_DIRS[perm[perm[X + 1] + Y] & 7];
    const g01 = GRAD_DIRS[perm[perm[X] + Y + 1] & 7];
    const g11 = GRAD_DIRS[perm[perm[X + 1] + Y + 1] & 7];

    const n00 = g00[0] * xf + g00[1] * yf;
    const n10 = g10[0] * (xf - 1) + g10[1] * yf;
    const n01 = g01[0] * xf + g01[1] * (yf - 1);
    const n11 = g11[0] * (xf - 1) + g11[1] * (yf - 1);

    return lerp(lerp(n00, n10, u), lerp(n01, n11, u), v);
  };

  const value = (x: number, y: number): number => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const xf = x - xi;
    const yf = y - yi;
    const X = xi & 255;
    const Y = yi & 255;

    const u = fade(xf);
    const v = fade(yf);

    const v00 = valTable[perm[perm[X] + Y]];
    const v10 = valTable[perm[perm[X + 1] + Y]];
    const v01 = valTable[perm[perm[X] + Y + 1]];
    const v11 = valTable[perm[perm[X + 1] + Y + 1]];

    return lerp(lerp(v00, v10, u), lerp(v01, v11, u), v);
  };

  const worley = (x: number, y: number): { f1: number; f2MinusF1: number } => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    let d1 = 9;
    let d2 = 9;

    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const cx = (xi + dx) & 255;
        const cy = (yi + dy) & 255;
        const h1 = perm[perm[cx] + cy];
        const h2 = perm[perm[(cx + 73) & 255] + ((cy + 151) & 255)];
        const px = xi + dx + (h1 / 255) * 0.85 + 0.075;
        const py = yi + dy + (h2 / 255) * 0.85 + 0.075;
        const dist = Math.hypot(px - x, py - y);
        if (dist < d1) {
          d2 = d1;
          d1 = dist;
        } else if (dist < d2) {
          d2 = dist;
        }
      }
    }

    return {
      f1: Math.min(1.4, d1) * 2 - 1,
      f2MinusF1: Math.min(1, Math.max(0, d2 - d1)) * 2 - 1,
    };
  };

  const sampleFbm = (model: NoiseModel, x: number, y: number, octaves: number): number => {
    const count = Math.max(1, Math.min(6, Math.round(octaves)));
    let total = 0;
    let amp = 0.5;
    let freq = 1;
    let norm = 0;

    for (let o = 0; o < count; o++) {
      let sample = 0;
      if (model === 'perlin-fbm') {
        sample = perlin(x * freq, y * freq);
      } else if (model === 'worley-stone') {
        const w = worley(x * freq * 1.15, y * freq * 1.15);
        sample = o === 0 ? w.f1 * 0.65 + simplexRaw(x, y) * 0.35 : w.f2MinusF1 * 0.55;
      } else if (model === 'value-curl') {
        const cx = value(x * freq + 4.2, y * freq - 1.9);
        const cy = value(x * freq - 7.1, y * freq + 3.4);
        sample = value(x * freq + cx * 0.65, y * freq + cy * 0.65);
      } else {
        sample = simplexRaw(x * freq, y * freq);
      }
      total += sample * amp;
      norm += amp;
      freq *= 2.04;
      amp *= 0.5;
    }

    return norm > 0 ? total / norm : 0;
  };

  const sampleCurlDrift = (
    x: number,
    y: number,
    model: NoiseModel = 'simplex-fbm'
  ): [number, number] => {
    const eps = 0.015;
    const sampleScalar = (sx: number, sy: number): number => {
      if (model === 'perlin-fbm') return perlin(sx, sy);
      if (model === 'worley-stone') return worley(sx, sy).f1;
      if (model === 'value-curl') return value(sx, sy);
      return simplexRaw(sx, sy);
    };
    const n1 = sampleScalar(x, y + eps);
    const n2 = sampleScalar(x, y - eps);
    const n3 = sampleScalar(x + eps, y);
    const n4 = sampleScalar(x - eps, y);
    const dNdy = (n1 - n2) / (2 * eps);
    const dNdx = (n3 - n4) / (2 * eps);
    return [dNdy, -dNdx];
  };

  return {
    simplex: simplexRaw,
    perlin,
    value,
    worley,
    sampleFbm,
    sampleCurlDrift,
  };
}
