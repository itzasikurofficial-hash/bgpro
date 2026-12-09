export type ActiveStudioMode = 'backdrop-studio' | 'christmas-snowfall';

export type StudioModuleId =
  | ActiveStudioMode
  | 'ribbons-contours'
  | 'procedural-textures';

export type BackdropEngineId =
  | 'seamless-studio-wash'
  | 'venetian-plaster-backdrop'
  | 'window-gobo-shadow'
  | 'editorial-paper-backdrop'
  | 'silk-drape-backdrop'
  | 'arch-niche-glow'
  | 'duotone-prisma-wash'
  | 'terrazzo-mineral-dust';

export type ChristmasEngineId =
  | 'festive-bokeh-snow'
  | 'evergreen-frost-snow'
  | 'holiday-ornament-glow'
  | 'aurora-winter-snow'
  | 'cozy-hearth-bokeh'
  | 'frosted-pine-canopy'
  | 'soft-frost-daylight'
  | 'heavy-blizzard-snow';

export type EngineId = BackdropEngineId | ChristmasEngineId;

export type NoiseModel =
  | 'simplex-fbm'
  | 'perlin-fbm'
  | 'worley-stone'
  | 'value-curl';

export type SnowLayerDistribution =
  | 'balanced'
  | 'foreground-heavy'
  | 'distant-drift';

export type ResolutionTierId = '2k' | '4k' | '5k' | '6k' | '8k' | '10k' | 'custom';

export type AspectRatioId =
  | '16:9'
  | '3:2'
  | '4:3'
  | '21:9'
  | '1:1'
  | '4:5'
  | '3:4'
  | '2:3'
  | '9:16';

export type HarmonyId =
  | 'warm-plaster-sand'
  | 'muted-sage-chalk'
  | 'terracotta-clay-wash'
  | 'nordic-stone-mist'
  | 'espresso-warm-taupe'
  | 'charcoal-pewter-velvet'
  | 'vintage-sage-olive'
  | 'soft-blush-porcelain'
  | 'obsidian-midnight-silk'
  | 'warm-honey-alabaster'
  | 'deep-evergreen'
  | 'nordic-crimson'
  | 'warm-champagne-gold'
  | 'winter-twilight'
  | 'soft-nordic-frost'
  | 'polar-aurora-teal'
  | 'silver-birch-frost'
  | 'mulled-berry-velvet'
  | 'glacier-daylight-mist'
  | 'midnight-pine-amber'
  | 'custom';

export interface BackdropSettings {
  surfacePlane: boolean; // Explicit optional surface fade — ALWAYS false (OFF) by default
  keyLightIntensity: number; // 20..100
  shadowSoftness: number; // 30..100
  falloffExponent: number; // 1.1..3.2
  contrastCurve: number; // 0.78..1.35
  octaveCount: number; // 2..6
}

export interface SnowfallSettings {
  density: number; // 15..100
  sizeMin: number; // 1..4
  sizeMax: number; // 5..16
  depthBlur: number; // 0..100 (DoF ratio for foreground & distant flakes)
  windTiltDeg: number; // -40..40
  ambientGlow: number; // 10..100
  turbulence: number; // 0..100 curl-noise turbulence drift
  layerDistribution: SnowLayerDistribution;
}

export interface EngineDefinition {
  id: EngineId;
  mode: ActiveStudioMode;
  name: string;
  shortName: string;
  description: string;
}

export interface HarmonyPalette {
  id: HarmonyId;
  mode: ActiveStudioMode;
  name: string;
  description: string;
  colors: [string, string, string, string]; // [base, mid1, mid2, highlight]
  moodKeywords: string[];
}

export interface BackgroundParams {
  mode: ActiveStudioMode;
  engineId: EngineId;
  noiseModel: NoiseModel;
  variationVariant: number; // 0..15 distinct structural composition topologies per style
  warpStrength: number; // 0..100 visual domain warp / flow distortion
  harmonyId: HarmonyId;
  colors: [string, string, string, string];
  angleDeg: number; // 0..359
  frequency: number; // 0.35..2.8
  focalX: number; // 0.15..0.85
  focalY: number; // 0.15..0.85
  grain: number; // 0..100
  complexity: number; // 15..100
  scale: number; // 20..100
  ditherPhase: number; // 0..65535
  backdrop: BackdropSettings;
  snowfall: SnowfallSettings;
  seed: number;
}

export interface ParameterFingerprint {
  id: string;
  createdAt: number;
  mode: ActiveStudioMode;
  engineId: EngineId;
  noiseModel: NoiseModel;
  variationVariant: number;
  warpStrength: number;
  harmonyId: HarmonyId;
  colors: [string, string, string, string];
  paletteLab: [number, number, number][];
  paletteOklch: [number, number, number][];
  dominantHueDeg: number;
  angleDeg: number;
  frequency: number;
  focalX: number;
  focalY: number;
  complexity: number;
  scale: number;
  grain: number;
  surfacePlane: boolean;
  falloffExponent: number;
  contrastCurve: number;
  octaveCount: number;
  snowfallDensity: number;
  snowfallWindTilt: number;
  snowfallTurbulence: number;
  snowfallDistribution: SnowLayerDistribution;
  featureVector: number[];
  vectorHash: string;
  seed: number;
}

export interface SimilarityReport {
  uniquenessPct: number;
  maxSimilarityPct: number;
  vectorDistance: number;
  totalSpaceLabel: string;
  nearestId: string | null;
  passedThreshold: boolean;
  consecutiveClean: boolean;
  mutationsApplied: number;
}

export interface ResolutionPreset {
  id: string;
  label: string;
  ratio: AspectRatioId;
  width: number;
  height: number;
}

export interface StockMetadata {
  title: string;
  keywords: string[];
  filename: string;
  category: string;
}

export interface RegistryEntry {
  fingerprint: ParameterFingerprint;
  params: BackgroundParams;
  uniquenessPct: number;
  title: string;
  thumbnailDataUrl?: string;
}

export interface BatchItem {
  id: string;
  params: BackgroundParams;
  fingerprint: ParameterFingerprint;
  report: SimilarityReport;
  metadata: StockMetadata;
  previewDataUrl: string;
}
