import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ASPECT_RATIOS,
  buildMetadataCsv,
  calculateMegapixels,
  computeDimensionsForTierAndRatio,
  DEFAULT_ASPECT_RATIO,
  DEFAULT_RESOLUTION_TIER,
  generateStockMetadata,
  isResolutionValid,
  RESOLUTION_TIERS,
} from './metadata';
import { BackgroundParams } from './types';

const sampleBackdropParams: BackgroundParams = {
  mode: 'backdrop-studio',
  engineId: 'seamless-studio-wash',
  noiseModel: 'simplex-fbm',
  variationVariant: 2,
  warpStrength: 38,
  harmonyId: 'warm-plaster-sand',
  colors: ['#F2ECE3', '#DFD2C0', '#BFA88E', '#6B5846'],
  angleDeg: 38,
  frequency: 1.4,
  focalX: 0.5,
  focalY: 0.45,
  grain: 22,
  complexity: 65,
  scale: 60,
  ditherPhase: 4200,
  backdrop: {
    surfacePlane: false,
    keyLightIntensity: 72,
    shadowSoftness: 85,
    falloffExponent: 1.85,
    contrastCurve: 1.0,
    octaveCount: 4,
  },
  snowfall: {
    density: 72,
    sizeMin: 1.5,
    sizeMax: 11,
    depthBlur: 65,
    windTiltDeg: -14,
    ambientGlow: 75,
    turbulence: 48,
    layerDistribution: 'balanced',
  },
  seed: 424242,
};

test('8K 16:9 default and 2K-10K resolution tiers across all 9 aspect ratios validate cleanly', () => {
  assert.equal(DEFAULT_RESOLUTION_TIER, '8k');
  assert.equal(DEFAULT_ASPECT_RATIO, '16:9');

  const defaultDims = computeDimensionsForTierAndRatio(DEFAULT_RESOLUTION_TIER, DEFAULT_ASPECT_RATIO);
  assert.deepEqual(defaultDims, { width: 7680, height: 4320 });
  assert.equal(calculateMegapixels(7680, 4320), 33.18);

  assert.equal(RESOLUTION_TIERS.length, 6);
  assert.equal(ASPECT_RATIOS.length, 9);

  for (const tier of RESOLUTION_TIERS) {
    for (const ratio of ASPECT_RATIOS) {
      const dims = computeDimensionsForTierAndRatio(tier.id, ratio.id);
      assert.ok(
        isResolutionValid(dims.width, dims.height),
        `Expected valid resolution for ${tier.label} ${ratio.label}: ${dims.width}x${dims.height}`
      );
      assert.equal(dims.width % 2, 0);
      assert.equal(dims.height % 2, 0);
    }
  }

  assert.equal(isResolutionValid(640, 480), false);
});

test('metadata generator omits copy space terms and exports valid CSV for Backdrop and Christmas', () => {
  const backdropMeta = generateStockMetadata(sampleBackdropParams, 7680, 4320);
  assert.equal(backdropMeta.title.toLowerCase().includes('copy space'), false);
  assert.equal(backdropMeta.keywords.includes('copy space'), false);
  assert.ok(backdropMeta.keywords.includes('studio backdrop'));
  assert.ok(backdropMeta.filename.includes('7680x4320'));
  assert.ok(backdropMeta.filename.endsWith('.jpg'));

  const christmasMeta = generateStockMetadata(
    {
      ...sampleBackdropParams,
      mode: 'christmas-snowfall',
      engineId: 'aurora-winter-snow',
      harmonyId: 'polar-aurora-teal',
      colors: ['#0B1B22', '#124247', '#3C8D7E', '#E2F3EC'],
    },
    7680,
    4320
  );
  assert.ok(christmasMeta.keywords.includes('aurora'));
  assert.ok(christmasMeta.keywords.includes('snowfall'));

  const frostMeta = generateStockMetadata(
    {
      ...sampleBackdropParams,
      mode: 'christmas-snowfall',
      engineId: 'soft-frost-daylight',
      harmonyId: 'glacier-daylight-mist',
      colors: ['#F1F7FA', '#D3E5EE', '#91B8CA', '#4C7689'],
    },
    7680,
    4320
  );
  assert.ok(frostMeta.keywords.includes('frost'));

  const blizzardMeta = generateStockMetadata(
    {
      ...sampleBackdropParams,
      mode: 'christmas-snowfall',
      engineId: 'heavy-blizzard-snow',
      harmonyId: 'midnight-pine-amber',
      colors: ['#0B171D', '#193540', '#8FB4C2', '#F5BC62'],
    },
    7680,
    4320
  );
  assert.ok(blizzardMeta.keywords.includes('blizzard'));

  const csv = buildMetadataCsv([
    { metadata: backdropMeta },
    { metadata: christmasMeta },
    { metadata: frostMeta },
    { metadata: blizzardMeta },
  ]);
  assert.ok(csv.startsWith('Filename,Description,Keywords,Categories'));
  assert.ok(csv.includes(backdropMeta.filename));
  assert.ok(csv.includes(christmasMeta.filename));
  assert.ok(csv.includes(blizzardMeta.filename));
});
