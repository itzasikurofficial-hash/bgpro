import chroma from 'chroma-js';
import { converter, formatHex } from 'culori';
import { BackdropStudioModule } from '../modules/backdrop/BackdropModule';
import { ChristmasSnowModule } from '../modules/christmas/ChristmasModule';
import {
  ActiveStudioMode,
  EngineDefinition,
  HarmonyId,
  HarmonyPalette,
  NoiseModel,
} from './types';

const toOklch = converter('oklch');

export const NOISE_MODEL_OPTIONS: Array<{ id: NoiseModel; label: string }> = [
  { id: 'simplex-fbm', label: 'Simplex FBM' },
  { id: 'perlin-fbm', label: 'Perlin Gradient' },
  { id: 'worley-stone', label: 'Worley Mineral' },
  { id: 'value-curl', label: 'Value Curl Drift' },
];

export const ENGINE_DEFINITIONS: EngineDefinition[] = [
  ...BackdropStudioModule.engines,
  ...ChristmasSnowModule.engines,
];

export const HARMONY_PALETTES: HarmonyPalette[] = [
  ...BackdropStudioModule.harmonies,
  ...ChristmasSnowModule.harmonies,
];

export function getEnginesForMode(mode: ActiveStudioMode): EngineDefinition[] {
  return ENGINE_DEFINITIONS.filter((e) => e.mode === mode);
}

export function getHarmoniesForMode(mode: ActiveStudioMode): HarmonyPalette[] {
  return HARMONY_PALETTES.filter((h) => h.mode === mode);
}

export function getHarmonyPalette(id: HarmonyId, mode?: ActiveStudioMode): HarmonyPalette {
  return (
    HARMONY_PALETTES.find((p) => p.id === id) ??
    HARMONY_PALETTES.find((p) => (mode ? p.mode === mode : true)) ??
    HARMONY_PALETTES[0]
  );
}

export function colorsToLab(colors: [string, string, string, string]): [number, number, number][] {
  return colors.map((hex) => {
    try {
      const lab = chroma(hex).lab();
      return [
        Number.isFinite(lab[0]) ? lab[0] : 50,
        Number.isFinite(lab[1]) ? lab[1] : 0,
        Number.isFinite(lab[2]) ? lab[2] : 0,
      ];
    } catch {
      return [50, 0, 0];
    }
  });
}

export function colorsToOklch(colors: [string, string, string, string]): [number, number, number][] {
  return colors.map((hex) => {
    try {
      const res = toOklch(hex);
      return [
        Number.isFinite(res?.l) ? Number(res!.l) : 0.5,
        Number.isFinite(res?.c) ? Number(res!.c) : 0.04,
        Number.isFinite(res?.h) ? Number(res!.h) : 0,
      ];
    } catch {
      return [0.5, 0.04, 0];
    }
  });
}

export function getDominantHue(colors: [string, string, string, string]): number {
  const weights = [0.18, 0.3, 0.32, 0.2];
  let sumX = 0;
  let sumY = 0;

  colors.forEach((hex, idx) => {
    try {
      const ok = toOklch(hex);
      const hue = Number.isFinite(ok?.h) ? Number(ok!.h) : 0;
      const chromaVal = Number.isFinite(ok?.c) ? Number(ok!.c) : 0;
      const rad = (hue * Math.PI) / 180;
      const w = weights[idx] * (0.04 + chromaVal);
      sumX += Math.cos(rad) * w;
      sumY += Math.sin(rad) * w;
    } catch {
      // Ignore invalid color
    }
  });

  if (Math.abs(sumX) < 1e-5 && Math.abs(sumY) < 1e-5) return 0;
  let deg = (Math.atan2(sumY, sumX) * 180) / Math.PI;
  if (deg < 0) deg += 360;
  return Math.round(deg * 10) / 10;
}

/**
 * Synthesizes a perceptually uniform OKLCH hex color clamped away from harsh pure #000/#fff or neon extremes.
 */
export function oklchToSafeHex(l: number, c: number, h: number): string {
  const safeL = Math.max(0.18, Math.min(0.94, l));
  const safeC = Math.max(0.012, Math.min(0.145, c));
  const safeH = ((h % 360) + 360) % 360;
  try {
    return formatHex({ mode: 'oklch', l: safeL, c: safeC, h: safeH });
  } catch {
    return chroma.lch(safeL * 100, safeC * 320, safeH).hex();
  }
}

/**
 * Generates perceptually uniform OKLCH variations via culori
 * clamped away from oversaturated raw RGB or harsh pure black/white.
 */
export function mutateHarmonyColors(
  baseColors: [string, string, string, string],
  hueShiftDeg: number,
  luminanceVariance: number,
  invertPolarity: boolean,
  chromaBoost = 0
): [string, string, string, string] {
  const lumDelta = luminanceVariance / 100;
  const transformed = baseColors.map((hex, i) => {
    const ok = toOklch(hex);
    const okL = Number.isFinite(ok?.l) ? Number(ok!.l) : 0.5;
    const okC = Number.isFinite(ok?.c) ? Number(ok!.c) : 0.04;
    const safeH = Number.isFinite(ok?.h) ? Number(ok!.h) : i * 38 + 28;
    const newHue = (((safeH + hueShiftDeg + i * 9) % 360) + 360) % 360;
    const baseL = invertPolarity ? 1.06 - okL : okL;
    const newL = Math.max(0.18, Math.min(0.94, baseL + lumDelta * (i % 2 === 0 ? 1 : -1)));
    const boostOklch = chromaBoost / 360;
    const baseC = okC < 0.025 && boostOklch > 0 ? okC + boostOklch : okC;
    const newC = Math.max(0.012, Math.min(0.145, baseC * (0.88 + ((i * 0.1) % 0.3)) + boostOklch * 0.4));
    return oklchToSafeHex(newL, newC, newHue);
  });

  if (invertPolarity) {
    return [transformed[3], transformed[2], transformed[1], transformed[0]];
  }
  return transformed as [string, string, string, string];
}
