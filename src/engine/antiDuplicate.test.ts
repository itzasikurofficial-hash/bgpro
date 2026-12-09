import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateSimilarity,
  calculateVectorDistance,
  computeFingerprint,
  generateGuaranteedUniqueParams,
  hasConsecutiveRepetition,
  MAX_ALLOWED_SIMILARITY_PCT,
  MIN_VECTOR_DISTANCE,
} from './antiDuplicate';
import { createMultiNoiseSampler } from './noiseFields';
import { COMBINATORIAL_SPACE_SPEC, createXorShift128Plus } from './prng';
import { BackgroundParams, ParameterFingerprint } from './types';

const sampleBackdropParams: BackgroundParams = {
  mode: 'backdrop-studio',
  engineId: 'seamless-studio-wash',
  noiseModel: 'simplex-fbm',
  variationVariant: 3,
  warpStrength: 42,
  harmonyId: 'warm-plaster-sand',
  colors: ['#F2ECE3', '#DFD2C0', '#BFA88E', '#6B5846'],
  angleDeg: 45,
  frequency: 1.2,
  focalX: 0.52,
  focalY: 0.48,
  grain: 24,
  complexity: 60,
  scale: 65,
  ditherPhase: 1200,
  backdrop: {
    surfacePlane: false,
    keyLightIntensity: 68,
    shadowSoftness: 82,
    falloffExponent: 1.85,
    contrastCurve: 1.02,
    octaveCount: 4,
  },
  snowfall: {
    density: 55,
    sizeMin: 1.5,
    sizeMax: 9,
    depthBlur: 60,
    windTiltDeg: 12,
    ambientGlow: 65,
    turbulence: 45,
    layerDistribution: 'balanced',
  },
  seed: 10101,
};

test('combinatorial parameter space exceeds 1,000,000 distinct combinations in both modules', () => {
  assert.ok(COMBINATORIAL_SPACE_SPEC.backdropStates > 1_000_000);
  assert.ok(COMBINATORIAL_SPACE_SPEC.christmasStates > 1_000_000);

  const rngA = createXorShift128Plus(123456);
  const rngB = createXorShift128Plus(123456);
  const seqA = [rngA(), rngA(), rngA()];
  const seqB = [rngB(), rngB(), rngB()];
  assert.deepEqual(seqA, seqB);
});

test('multi-noise sampler produces bounded deterministic Perlin, Value, Worley, and Curl outputs', () => {
  const sampler = createMultiNoiseSampler(777);
  const curlResults = new Set<string>();
  for (const model of ['simplex-fbm', 'perlin-fbm', 'worley-stone', 'value-curl'] as const) {
    const val = sampler.sampleFbm(model, 1.35, -0.82, 4);
    assert.ok(Number.isFinite(val) && val >= -1.6 && val <= 1.6, `Out-of-range noise for ${model}: ${val}`);
    const [cx, cy] = sampler.sampleCurlDrift(0.4, 0.7, model);
    assert.ok(Number.isFinite(cx) && Number.isFinite(cy));
    curlResults.add(`${cx.toFixed(4)}:${cy.toFixed(4)}`);
  }
  assert.equal(curlResults.size, 4, 'Expected distinct curl drift derivatives per noise model');
});

test('identical fingerprints yield 100% similarity, 0 vector distance, and near-identical exceed threshold', () => {
  const fpA = computeFingerprint(sampleBackdropParams, 'fp-a', 1000);
  const fpB = computeFingerprint(
    { ...sampleBackdropParams, seed: 10102, angleDeg: 48 },
    'fp-b',
    2000
  );

  assert.equal(fpA.featureVector.length, 18);
  assert.equal(calculateSimilarity(fpA, fpA), 100);
  assert.equal(calculateVectorDistance(fpA.featureVector, fpA.featureVector), 0);
  const nearSim = calculateSimilarity(fpA, fpB);
  assert.ok(nearSim > MAX_ALLOWED_SIMILARITY_PCT, `Expected > 25% similarity, got ${nearSim}`);
});

test('consecutive repetition detector catches repeated engine, hue, or angle', () => {
  const fpA = computeFingerprint(sampleBackdropParams, 'fp-a', 1000);
  const fpSameEngine = computeFingerprint(
    {
      ...sampleBackdropParams,
      angleDeg: 190,
      colors: ['#E7EBEF', '#C8D2DC', '#8C9DAB', '#394654'],
    },
    'fp-b',
    2000
  );
  const fpSameAngle = computeFingerprint(
    {
      ...sampleBackdropParams,
      engineId: 'venetian-plaster-backdrop',
      angleDeg: 52,
      colors: ['#E7EBEF', '#C8D2DC', '#8C9DAB', '#394654'],
    },
    'fp-c',
    3000
  );

  assert.equal(hasConsecutiveRepetition(fpSameEngine, fpA, false), true);
  assert.equal(hasConsecutiveRepetition(fpSameAngle, fpA, false), true);
});

test('Backdrop Studio defaults surfacePlane to false and enforces 15 distinct non-repeating vector hashes', () => {
  const registry: ParameterFingerprint[] = [];
  const hashes = new Set<string>();

  for (let i = 0; i < 15; i++) {
    const result = generateGuaranteedUniqueParams({
      mode: 'backdrop-studio',
      registry,
      previous: registry[0] ?? null,
      baseSeed: 5000 + i * 97,
    });

    assert.equal(result.params.mode, 'backdrop-studio');
    assert.equal(result.params.backdrop.surfacePlane, false);
    assert.equal(
      result.report.passedThreshold,
      true,
      `Backdrop #${i} failed threshold: sim=${result.report.maxSimilarityPct}% vecDist=${result.report.vectorDistance}`
    );
    if (i > 0) {
      assert.ok(
        result.report.vectorDistance >= MIN_VECTOR_DISTANCE,
        `Backdrop #${i} vector distance too small: ${result.report.vectorDistance}`
      );
    }
    assert.equal(result.report.consecutiveClean, true);
    assert.equal(hashes.has(result.fingerprint.vectorHash), false);
    hashes.add(result.fingerprint.vectorHash);
    registry.unshift(result.fingerprint);
  }
});

test('Christmas Snow module enforces 15 distinct non-repeating vector hashes under 25% similarity', () => {
  const registry: ParameterFingerprint[] = [];
  const hashes = new Set<string>();

  for (let i = 0; i < 15; i++) {
    const result = generateGuaranteedUniqueParams({
      mode: 'christmas-snowfall',
      registry,
      previous: registry[0] ?? null,
      baseSeed: 8000 + i * 113,
    });

    assert.equal(result.params.mode, 'christmas-snowfall');
    assert.equal(
      result.report.passedThreshold,
      true,
      `Christmas #${i} failed threshold: sim=${result.report.maxSimilarityPct}% vecDist=${result.report.vectorDistance}`
    );
    if (i > 0) {
      assert.ok(
        result.report.vectorDistance >= MIN_VECTOR_DISTANCE,
        `Christmas #${i} vector distance too small: ${result.report.vectorDistance}`
      );
    }
    assert.equal(result.report.consecutiveClean, true);
    assert.equal(hashes.has(result.fingerprint.vectorHash), false);
    hashes.add(result.fingerprint.vectorHash);
    registry.unshift(result.fingerprint);
  }
});

test('Locking a single style still generates 15 distinct structural compositions with varying topology variants', () => {
  assert.ok(COMBINATORIAL_SPACE_SPEC.perStyleStates >= 100_000);
  const registry: ParameterFingerprint[] = [];
  const hashes = new Set<string>();
  const variantsSeen = new Set<number>();

  for (let i = 0; i < 15; i++) {
    const result = generateGuaranteedUniqueParams({
      mode: 'backdrop-studio',
      registry,
      previous: registry[0] ?? null,
      lockedEngineId: 'silk-drape-backdrop',
      baseSeed: 9100 + i * 131,
    });

    assert.equal(result.params.engineId, 'silk-drape-backdrop');
    assert.equal(hashes.has(result.fingerprint.vectorHash), false);
    hashes.add(result.fingerprint.vectorHash);
    variantsSeen.add(result.params.variationVariant);
    registry.unshift(result.fingerprint);
  }

  assert.ok(
    variantsSeen.size >= 5,
    `Expected strong structural variation inside locked style, got ${variantsSeen.size} unique variants`
  );
});

test('Christmas Snow mood-aware generation keeps Soft Frost Daylight bright and Heavy Blizzard high-density', () => {
  const daylight = generateGuaranteedUniqueParams({
    mode: 'christmas-snowfall',
    registry: [],
    previous: null,
    lockedEngineId: 'soft-frost-daylight',
    baseSeed: 40404,
  });
  assert.equal(daylight.params.engineId, 'soft-frost-daylight');
  assert.ok(
    daylight.fingerprint.paletteOklch[0][0] >= 0.68,
    `Expected bright daylight base L >= 0.68, got ${daylight.fingerprint.paletteOklch[0][0]}`
  );

  const blizzard = generateGuaranteedUniqueParams({
    mode: 'christmas-snowfall',
    registry: [daylight.fingerprint],
    previous: daylight.fingerprint,
    lockedEngineId: 'heavy-blizzard-snow',
    baseSeed: 50505,
  });
  assert.equal(blizzard.params.engineId, 'heavy-blizzard-snow');
  assert.ok(
    blizzard.params.snowfall.density >= 70,
    `Expected blizzard density >= 70, got ${blizzard.params.snowfall.density}`
  );
});


