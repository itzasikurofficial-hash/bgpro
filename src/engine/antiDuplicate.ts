import {
  colorsToLab,
  colorsToOklch,
  getDominantHue,
  getEnginesForMode,
  getHarmoniesForMode,
  mutateHarmonyColors,
  NOISE_MODEL_OPTIONS,
  oklchToSafeHex,
} from './palettes';
import {
  COMBINATORIAL_SPACE_SPEC,
  createXorShift128Plus,
  fnv1aHash,
} from './prng';
import {
  ActiveStudioMode,
  BackdropSettings,
  BackgroundParams,
  EngineId,
  HarmonyId,
  NoiseModel,
  ParameterFingerprint,
  SimilarityReport,
  SnowfallSettings,
  SnowLayerDistribution,
} from './types';

export const MAX_ALLOWED_SIMILARITY_PCT = 25;
export const MIN_VECTOR_DISTANCE = 0.28;

export function createSeededRng(seed: number): () => number {
  return createXorShift128Plus(seed);
}

const NOISE_INDEX: Record<NoiseModel, number> = {
  'simplex-fbm': 0,
  'perlin-fbm': 1,
  'worley-stone': 2,
  'value-curl': 3,
};

const ENGINE_INDEX: Record<EngineId, number> = {
  'seamless-studio-wash': 0,
  'venetian-plaster-backdrop': 1,
  'window-gobo-shadow': 2,
  'editorial-paper-backdrop': 3,
  'silk-drape-backdrop': 4,
  'arch-niche-glow': 5,
  'duotone-prisma-wash': 6,
  'terrazzo-mineral-dust': 7,
  'festive-bokeh-snow': 8,
  'evergreen-frost-snow': 9,
  'holiday-ornament-glow': 10,
  'aurora-winter-snow': 11,
  'cozy-hearth-bokeh': 12,
  'frosted-pine-canopy': 13,
  'soft-frost-daylight': 14,
  'heavy-blizzard-snow': 15,
};

const SNOW_DISTRIBUTIONS: SnowLayerDistribution[] = [
  'balanced',
  'foreground-heavy',
  'distant-drift',
];

export function computeNormalizedFeatureVector(
  params: BackgroundParams,
  oklchPalette: [number, number, number][],
  dominantHueDeg: number
): number[] {
  const avgL =
    oklchPalette.reduce((sum, c) => sum + c[0], 0) / Math.max(1, oklchPalette.length);
  const avgC =
    oklchPalette.reduce((sum, c) => sum + c[1], 0) / Math.max(1, oklchPalette.length);
  const hueRad = (dominantHueDeg * Math.PI) / 180;
  const angleRad = (((params.angleDeg % 360) + 360) % 360 * Math.PI) / 180;

  const vec = [
    Math.max(0, Math.min(1, avgL)),
    Math.max(0, Math.min(1, avgC / 0.16)),
    Math.cos(hueRad) * 0.5 + 0.5,
    Math.sin(hueRad) * 0.5 + 0.5,
    Math.cos(angleRad) * 0.5 + 0.5,
    Math.sin(angleRad) * 0.5 + 0.5,
    Math.max(0, Math.min(1, params.focalX)),
    Math.max(0, Math.min(1, params.focalY)),
    (ENGINE_INDEX[params.engineId] ?? 0) / 15,
    (NOISE_INDEX[params.noiseModel] ?? 0) / 3,
    Math.max(0, Math.min(1, params.variationVariant / 15)),
    Math.max(0, Math.min(1, params.warpStrength / 100)),
    Math.max(0, Math.min(1, (params.frequency - 0.35) / 2.45)),
    Math.max(0, Math.min(1, (params.complexity - 15) / 85)),
    Math.max(0, Math.min(1, (params.scale - 20) / 80)),
    Math.max(0, Math.min(1, params.grain / 100)),
    params.mode === 'backdrop-studio'
      ? Math.max(0, Math.min(1, (params.backdrop.falloffExponent - 1.1) / 2.1))
      : Math.max(0, Math.min(1, params.snowfall.density / 100)),
    params.mode === 'backdrop-studio'
      ? Math.max(0, Math.min(1, (params.backdrop.contrastCurve - 0.78) / 0.57))
      : Math.max(0, Math.min(1, params.snowfall.turbulence / 100)),
  ];

  return vec.map((v) => Math.round(v * 1000) / 1000);
}

export function computeVectorHash(
  featureVector: number[],
  mode: ActiveStudioMode,
  engineId: EngineId,
  noiseModel: NoiseModel,
  variationVariant: number
): string {
  const quantized = featureVector.map((v) => Math.round(v * 99)).join(':');
  return fnv1aHash(`${mode}|${engineId}|${noiseModel}|v${variationVariant}|${quantized}`);
}

export function calculateVectorDistance(vA: number[], vB: number[]): number {
  const len = Math.min(vA.length, vB.length);
  if (len === 0) return 0;
  let sumSq = 0;
  for (let i = 0; i < len; i++) {
    const d = vA[i] - vB[i];
    sumSq += d * d;
  }
  return Math.round(Math.sqrt(sumSq) * 1000) / 1000;
}

export function computeFingerprint(
  params: BackgroundParams,
  id?: string,
  createdAt = Date.now()
): ParameterFingerprint {
  const paletteOklch = colorsToOklch(params.colors);
  const dominantHueDeg = getDominantHue(params.colors);
  const featureVector = computeNormalizedFeatureVector(params, paletteOklch, dominantHueDeg);
  const vectorHash = computeVectorHash(
    featureVector,
    params.mode,
    params.engineId,
    params.noiseModel,
    params.variationVariant
  );

  return {
    id: id ?? `fp_${params.seed.toString(36)}_${vectorHash.toLowerCase()}`,
    createdAt,
    mode: params.mode,
    engineId: params.engineId,
    noiseModel: params.noiseModel,
    variationVariant: params.variationVariant,
    warpStrength: params.warpStrength,
    harmonyId: params.harmonyId,
    colors: [...params.colors] as [string, string, string, string],
    paletteLab: colorsToLab(params.colors),
    paletteOklch,
    dominantHueDeg,
    angleDeg: ((params.angleDeg % 360) + 360) % 360,
    frequency: Math.round(params.frequency * 100) / 100,
    focalX: Math.round(params.focalX * 1000) / 1000,
    focalY: Math.round(params.focalY * 1000) / 1000,
    complexity: params.complexity,
    scale: params.scale,
    grain: params.grain,
    surfacePlane: params.backdrop.surfacePlane,
    falloffExponent: params.backdrop.falloffExponent,
    contrastCurve: params.backdrop.contrastCurve,
    octaveCount: params.backdrop.octaveCount,
    snowfallDensity: params.snowfall.density,
    snowfallWindTilt: params.snowfall.windTiltDeg,
    snowfallTurbulence: params.snowfall.turbulence,
    snowfallDistribution: params.snowfall.layerDistribution,
    featureVector,
    vectorHash,
    seed: params.seed,
  };
}

function circularAngleDiff(a: number, b: number): number {
  return Math.abs(((a - b) % 360 + 540) % 360 - 180);
}

function labDeltaE(c1: [number, number, number], c2: [number, number, number]): number {
  const dL = c1[0] - c2[0];
  const dA = c1[1] - c2[1];
  const dB = c1[2] - c2[2];
  return Math.sqrt(dL * dL + dA * dA + dB * dB);
}

export function calculateSimilarity(a: ParameterFingerprint, b: ParameterFingerprint): number {
  let totalMinDelta = 0;
  for (const labA of a.paletteLab) {
    let minD = Infinity;
    for (const labB of b.paletteLab) {
      const d = labDeltaE(labA, labB);
      if (d < minD) minD = d;
    }
    totalMinDelta += minD;
  }
  for (const labB of b.paletteLab) {
    let minD = Infinity;
    for (const labA of a.paletteLab) {
      const d = labDeltaE(labA, labB);
      if (d < minD) minD = d;
    }
    totalMinDelta += minD;
  }
  const avgDeltaE = totalMinDelta / (a.paletteLab.length + b.paletteLab.length);
  const labDivisor = a.mode === 'backdrop-studio' && b.mode === 'backdrop-studio' ? 22 : 26;
  const labProximity = Math.max(0, 1 - avgDeltaE / labDivisor);
  const hueDiff = circularAngleDiff(a.dominantHueDeg, b.dominantHueDeg);
  const hueProximity = Math.max(0, 1 - hueDiff / 42);
  const paletteScore = (0.72 * labProximity + 0.28 * hueProximity) * 40;

  const angleProximity = Math.max(0, 1 - circularAngleDiff(a.angleDeg, b.angleDeg) / 40);
  const focalDist = Math.hypot(a.focalX - b.focalX, a.focalY - b.focalY) / Math.SQRT2;
  const focalProximity = Math.max(0, 1 - focalDist / 0.26);
  const useSnow = a.mode === 'christmas-snowfall' && b.mode === 'christmas-snowfall';
  const windProximity = useSnow
    ? Math.max(0, 1 - Math.abs(a.snowfallWindTilt - b.snowfallWindTilt) / 24)
    : Math.max(0, 1 - Math.abs(a.falloffExponent - b.falloffExponent) / 0.9);
  const layoutScore =
    (0.45 * angleProximity + 0.35 * focalProximity + 0.2 * windProximity) * 24;

  const compProximity = Math.max(0, 1 - Math.abs(a.complexity - b.complexity) / 24);
  const freqProximity = Math.max(0, 1 - Math.abs(a.frequency - b.frequency) / 0.65);
  const scaleProximity = Math.max(0, 1 - Math.abs(a.scale - b.scale) / 24);
  const warpProximity = Math.max(0, 1 - Math.abs(a.warpStrength - b.warpStrength) / 30);
  const extraProx = useSnow
    ? Math.max(0, 1 - Math.abs(a.snowfallDensity - b.snowfallDensity) / 26)
    : Math.max(0, 1 - Math.abs(a.contrastCurve - b.contrastCurve) / 0.3);
  const densityScore =
    (0.26 * compProximity + 0.24 * freqProximity + 0.18 * scaleProximity + 0.16 * warpProximity + 0.16 * extraProx) * 20;

  const engineMatch = a.engineId === b.engineId ? 5.5 : 0;
  const variantMatch = a.variationVariant === b.variationVariant ? 3.5 : 0;
  const noiseMatch = a.noiseModel === b.noiseModel ? 3.0 : 0;
  const engineScore = engineMatch + variantMatch + noiseMatch;

  const seedMatch = a.seed === b.seed ? 3 : 0;
  const grainProximity = Math.max(0, 1 - Math.abs(a.grain - b.grain) / 32) * 1;
  const microScore = seedMatch + grainProximity;

  const total = paletteScore + layoutScore + densityScore + engineScore + microScore;
  return Math.round(Math.min(100, Math.max(0, total)) * 10) / 10;
}

export function evaluateAgainstRegistry(
  candidate: ParameterFingerprint,
  registry: ParameterFingerprint[]
): {
  maxSimilarityPct: number;
  uniquenessPct: number;
  minVectorDistance: number;
  nearestId: string | null;
  hashCollision: boolean;
} {
  if (registry.length === 0) {
    return {
      maxSimilarityPct: 0,
      uniquenessPct: 100,
      minVectorDistance: 2.0,
      nearestId: null,
      hashCollision: false,
    };
  }

  let maxSim = 0;
  let minVecDist = Infinity;
  let nearestId: string | null = null;
  let hashCollision = false;

  for (const entry of registry) {
    if (entry.vectorHash === candidate.vectorHash || entry.seed === candidate.seed) {
      hashCollision = true;
    }
    const sim = calculateSimilarity(candidate, entry);
    const vecDist = calculateVectorDistance(candidate.featureVector, entry.featureVector);
    if (vecDist < minVecDist) {
      minVecDist = vecDist;
    }
    if (sim > maxSim) {
      maxSim = sim;
      nearestId = entry.id;
    }
  }

  const maxSimilarityPct = Math.round(maxSim * 10) / 10;
  const uniquenessPct = Math.round((100 - maxSimilarityPct) * 10) / 10;
  return {
    maxSimilarityPct,
    uniquenessPct,
    minVectorDistance: Number.isFinite(minVecDist) ? Math.round(minVecDist * 1000) / 1000 : 2.0,
    nearestId,
    hashCollision,
  };
}

export function hasConsecutiveRepetition(
  candidate: ParameterFingerprint,
  previous: ParameterFingerprint | null,
  allowSameEngine = false
): boolean {
  if (!previous) return false;
  if (!allowSameEngine && candidate.engineId === previous.engineId) return true;
  if (allowSameEngine && candidate.variationVariant === previous.variationVariant) return true;
  if (circularAngleDiff(candidate.dominantHueDeg, previous.dominantHueDeg) < 26) return true;
  if (circularAngleDiff(candidate.angleDeg, previous.angleDeg) < 32) return true;
  return false;
}

export interface GenerateUniqueOptions {
  mode: ActiveStudioMode;
  registry: ParameterFingerprint[];
  previous?: ParameterFingerprint | null;
  lockedEngineId?: EngineId | null;
  lockedNoiseModel?: NoiseModel | null;
  lockedHarmonyId?: HarmonyId | null;
  customColors?: [string, string, string, string];
  baseSeed?: number;
  backdropOverride?: Partial<BackdropSettings>;
  snowfallOverride?: Partial<SnowfallSettings>;
}

export function generateGuaranteedUniqueParams(options: GenerateUniqueOptions): {
  params: BackgroundParams;
  fingerprint: ParameterFingerprint;
  report: SimilarityReport;
} {
  const {
    mode,
    registry,
    previous = registry[0] ?? null,
    lockedEngineId = null,
    lockedNoiseModel = null,
    lockedHarmonyId = null,
    customColors,
    baseSeed = Math.floor(Math.random() * 0xfffffffe) + 1,
    backdropOverride,
    snowfallOverride,
  } = options;

  const modeEngines = getEnginesForMode(mode);
  const engineIds = modeEngines.map((e) => e.id);
  const noiseIds = NOISE_MODEL_OPTIONS.map((n) => n.id);
  const harmonyPresets = getHarmoniesForMode(mode);

  const engineCounts = new Map<EngineId, number>();
  engineIds.forEach((e) => engineCounts.set(e, 0));
  registry.slice(0, 32).forEach((fp) => {
    if (engineCounts.has(fp.engineId)) {
      engineCounts.set(fp.engineId, (engineCounts.get(fp.engineId) ?? 0) + 1);
    }
  });

  let bestCandidate: {
    params: BackgroundParams;
    fingerprint: ParameterFingerprint;
    maxSim: number;
    uniquenessPct: number;
    vectorDistance: number;
    nearestId: string | null;
    consecutiveClean: boolean;
    hashCollision: boolean;
  } | null = null;

  const maxAttempts = 260;
  const seedHueOffset = ((baseSeed >>> 0) % 36000) / 100;
  let mutationsApplied = 0;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const attemptSeed = (baseSeed + attempt * 2654435761) >>> 0 || attempt + 17;
    const rng = createXorShift128Plus(attemptSeed);

    let engineId: EngineId;
    if (lockedEngineId && engineIds.includes(lockedEngineId)) {
      engineId = lockedEngineId;
    } else {
      const candidates =
        previous && engineIds.length > 1
          ? engineIds.filter((e) => e !== previous.engineId)
          : engineIds;
      const minCount = Math.min(...candidates.map((e) => engineCounts.get(e) ?? 0));
      const leastUsed = candidates.filter(
        (e) => (engineCounts.get(e) ?? 0) <= minCount + (attempt > 10 ? 1 : 0)
      );
      engineId = leastUsed[Math.floor(rng() * leastUsed.length)] ?? candidates[0];
    }

    const noisePool =
      previous && noiseIds.length > 1
        ? noiseIds.filter((n) => n !== previous.noiseModel)
        : noiseIds;
    const noiseModel: NoiseModel =
      lockedNoiseModel ?? noisePool[Math.floor(rng() * noisePool.length)] ?? 'simplex-fbm';

    const rawVariant = Math.floor(rng() * 16);
    const variationVariant =
      previous && rawVariant === previous.variationVariant ? (rawVariant + 5) % 16 : rawVariant;
    const warpStrength = Math.round(12 + rng() * 88);

    const focalX = Math.round((0.15 + rng() * 0.7) * 1000) / 1000;
    const focalY = Math.round((0.15 + rng() * 0.7) * 1000) / 1000;

    let harmonyId: HarmonyId;
    let colors: [string, string, string, string];

    if (lockedHarmonyId === 'custom' && customColors) {
      harmonyId = 'custom';
      const shift = attempt === 0 ? 0 : (seedHueOffset + attempt * 137.508 + rng() * 24) % 360;
      colors =
        attempt === 0
          ? customColors
          : mutateHarmonyColors(
              customColors,
              shift,
              (rng() - 0.5) * 24,
              attempt % 2 === 1,
              attempt > 3 ? 18 : 0
            );
    } else if (attempt >= 8 && !lockedHarmonyId) {
      const chosen = harmonyPresets[attempt % harmonyPresets.length];
      harmonyId = chosen.id;
      const isDaylightFrost = mode === 'christmas-snowfall' && engineId === 'soft-frost-daylight';
      const isDarkChristmasMood =
        mode === 'christmas-snowfall' &&
        (engineId === 'festive-bokeh-snow' ||
          engineId === 'aurora-winter-snow' ||
          engineId === 'holiday-ornament-glow' ||
          engineId === 'cozy-hearth-bokeh');

      const baseHue =
        mode === 'christmas-snowfall' && attempt < 22
          ? (attempt % 2 === 0
              ? 135 + ((seedHueOffset + attempt * 43) % 135)
              : (325 + ((seedHueOffset + attempt * 37) % 92)) % 360)
          : (seedHueOffset + attempt * 137.508 + rng() * 28) % 360;
      const polarity = isDaylightFrost
        ? 1
        : isDarkChristmasMood
          ? 0
          : (attempt + Math.floor(rng() * 3)) % 3;
      const baseL =
        polarity === 0 ? 0.16 + rng() * 0.12 : polarity === 1 ? 0.8 + rng() * 0.12 : 0.44 + rng() * 0.16;
      const mid1L =
        polarity === 0 ? 0.3 + rng() * 0.14 : polarity === 1 ? 0.64 + rng() * 0.12 : 0.6 + rng() * 0.14;
      const mid2L =
        polarity === 0 ? 0.52 + rng() * 0.16 : polarity === 1 ? 0.44 + rng() * 0.12 : 0.3 + rng() * 0.14;
      const accentL =
        polarity === 0 ? 0.8 + rng() * 0.12 : polarity === 1 ? 0.24 + rng() * 0.12 : 0.85 + rng() * 0.08;
      const chromaBase = mode === 'christmas-snowfall' ? 0.036 + rng() * 0.1 : 0.02 + rng() * 0.095;
      const accentOffset = attempt % 4 === 0 ? 152 : attempt % 3 === 0 ? 85 : 40;

      colors = [
        oklchToSafeHex(baseL, chromaBase * 0.48, baseHue),
        oklchToSafeHex(mid1L, chromaBase * 0.84, baseHue + 22),
        oklchToSafeHex(mid2L, chromaBase, baseHue + accentOffset),
        oklchToSafeHex(accentL, chromaBase * 0.55, baseHue + 16),
      ];
    } else {
      const isDaylightFrost = mode === 'christmas-snowfall' && engineId === 'soft-frost-daylight';
      const isDarkChristmasMood =
        mode === 'christmas-snowfall' &&
        (engineId === 'festive-bokeh-snow' ||
          engineId === 'aurora-winter-snow' ||
          engineId === 'holiday-ornament-glow' ||
          engineId === 'cozy-hearth-bokeh');

      const filteredPool = isDaylightFrost
        ? harmonyPresets.filter(
            (h) =>
              h.id === 'soft-nordic-frost' ||
              h.id === 'silver-birch-frost' ||
              h.id === 'glacier-daylight-mist'
          )
        : isDarkChristmasMood
          ? harmonyPresets.filter(
              (h) =>
                h.id !== 'soft-nordic-frost' &&
                h.id !== 'silver-birch-frost' &&
                h.id !== 'glacier-daylight-mist'
            )
          : harmonyPresets;
      const pool = filteredPool.length > 0 ? filteredPool : harmonyPresets;

      const availableHarmonies = lockedHarmonyId
        ? harmonyPresets.filter((h) => h.id === lockedHarmonyId)
        : previous
          ? pool.filter((h) => h.id !== previous.harmonyId)
          : pool;
      const chosen =
        availableHarmonies[Math.floor(rng() * availableHarmonies.length)] ?? pool[0];
      harmonyId = chosen.id;

      const hueShift =
        attempt === 0 && !lockedHarmonyId
          ? (rng() - 0.5) * 22
          : (seedHueOffset + attempt * 137.508 + (rng() - 0.5) * 32) % 360;
      const lumVariance = (rng() - 0.5) * 20;
      const invertPolarity = mode === 'backdrop-studio' && attempt >= 1 && rng() > 0.45;
      const chromaBoost = attempt >= 4 ? 18 : 8;
      colors = mutateHarmonyColors(
        chosen.colors,
        hueShift,
        lumVariance,
        invertPolarity,
        chromaBoost
      );
    }

    const rawAngle = Math.floor(rng() * 360);
    const angleDeg =
      previous && circularAngleDiff(rawAngle, previous.angleDeg) < 48
        ? (rawAngle + 110 + Math.floor(rng() * 60)) % 360
        : rawAngle;

    const frequency = Math.round((0.45 + rng() * 2.15) * 100) / 100;
    const complexity = Math.round(20 + rng() * 76);
    const scale = Math.round(24 + rng() * 72);
    const grain = Math.round(12 + rng() * 38);
    const ditherPhase = Math.floor(rng() * 65535);

    const backdrop: BackdropSettings = {
      surfacePlane: backdropOverride?.surfacePlane ?? false,
      keyLightIntensity: backdropOverride?.keyLightIntensity ?? Math.round(35 + rng() * 60),
      shadowSoftness: backdropOverride?.shadowSoftness ?? Math.round(45 + rng() * 52),
      falloffExponent:
        backdropOverride?.falloffExponent ?? Math.round((1.15 + rng() * 1.95) * 100) / 100,
      contrastCurve:
        backdropOverride?.contrastCurve ?? Math.round((0.84 + rng() * 0.44) * 100) / 100,
      octaveCount: backdropOverride?.octaveCount ?? 2 + Math.floor(rng() * 5),
    };

    const isBlizzard = mode === 'christmas-snowfall' && engineId === 'heavy-blizzard-snow';
    const isSubtleNight = mode === 'christmas-snowfall' && engineId === 'evergreen-frost-snow';

    const snowfall: SnowfallSettings = {
      density:
        snowfallOverride?.density ??
        (isBlizzard
          ? Math.round(72 + rng() * 26)
          : isSubtleNight
            ? Math.round(20 + rng() * 42)
            : Math.round(32 + rng() * 60)),
      sizeMin: snowfallOverride?.sizeMin ?? Math.round((1.1 + rng() * 1.5) * 10) / 10,
      sizeMax: snowfallOverride?.sizeMax ?? Math.round((6.5 + rng() * 7.5) * 10) / 10,
      depthBlur: snowfallOverride?.depthBlur ?? Math.round(35 + rng() * 60),
      windTiltDeg:
        snowfallOverride?.windTiltDeg ??
        (isBlizzard
          ? Math.round((rng() > 0.5 ? 1 : -1) * (16 + rng() * 20))
          : Math.round(-26 + rng() * 52)),
      ambientGlow: snowfallOverride?.ambientGlow ?? Math.round(42 + rng() * 52),
      turbulence:
        snowfallOverride?.turbulence ??
        (isBlizzard ? Math.round(58 + rng() * 38) : Math.round(18 + rng() * 72)),
      layerDistribution:
        snowfallOverride?.layerDistribution ??
        SNOW_DISTRIBUTIONS[Math.floor(rng() * SNOW_DISTRIBUTIONS.length)],
    };

    const params: BackgroundParams = {
      mode,
      engineId,
      noiseModel,
      variationVariant,
      warpStrength,
      harmonyId,
      colors,
      angleDeg,
      frequency,
      focalX,
      focalY,
      grain,
      complexity,
      scale,
      ditherPhase,
      backdrop,
      snowfall,
      seed: attemptSeed,
    };

    const fingerprint = computeFingerprint(params);
    const evalRes = evaluateAgainstRegistry(fingerprint, registry);
    const consecutiveBad = hasConsecutiveRepetition(
      fingerprint,
      previous,
      Boolean(lockedEngineId)
    );

    if (
      !bestCandidate ||
      (!consecutiveBad && bestCandidate.consecutiveClean === false) ||
      (consecutiveBad === !bestCandidate.consecutiveClean &&
        evalRes.maxSimilarityPct < bestCandidate.maxSim)
    ) {
      bestCandidate = {
        params,
        fingerprint,
        maxSim: evalRes.maxSimilarityPct,
        uniquenessPct: evalRes.uniquenessPct,
        vectorDistance: evalRes.minVectorDistance,
        nearestId: evalRes.nearestId,
        consecutiveClean: !consecutiveBad,
        hashCollision: evalRes.hashCollision,
      };
    }

    const passesVectorDist =
      registry.length === 0 || evalRes.minVectorDistance >= MIN_VECTOR_DISTANCE;

    if (
      !evalRes.hashCollision &&
      evalRes.maxSimilarityPct <= MAX_ALLOWED_SIMILARITY_PCT &&
      passesVectorDist &&
      !consecutiveBad
    ) {
      mutationsApplied = attempt;
      return {
        params,
        fingerprint,
        report: {
          uniquenessPct: evalRes.uniquenessPct,
          maxSimilarityPct: evalRes.maxSimilarityPct,
          vectorDistance: evalRes.minVectorDistance,
          totalSpaceLabel: COMBINATORIAL_SPACE_SPEC.displayLabel,
          nearestId: evalRes.nearestId,
          passedThreshold: true,
          consecutiveClean: true,
          mutationsApplied,
        },
      };
    }

    mutationsApplied = attempt + 1;
  }

  const fallback = bestCandidate!;
  return {
    params: fallback.params,
    fingerprint: fallback.fingerprint,
    report: {
      uniquenessPct: fallback.uniquenessPct,
      maxSimilarityPct: fallback.maxSim,
      vectorDistance: fallback.vectorDistance,
      totalSpaceLabel: COMBINATORIAL_SPACE_SPEC.displayLabel,
      nearestId: fallback.nearestId,
      passedThreshold:
        !fallback.hashCollision &&
        fallback.maxSim <= MAX_ALLOWED_SIMILARITY_PCT &&
        (registry.length === 0 || fallback.vectorDistance >= MIN_VECTOR_DISTANCE),
      consecutiveClean: fallback.consecutiveClean,
      mutationsApplied,
    },
  };
}
