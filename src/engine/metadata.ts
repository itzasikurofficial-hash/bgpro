import chroma from 'chroma-js';
import { ENGINE_DEFINITIONS, getHarmonyPalette } from './palettes';
import {
  AspectRatioId,
  BackgroundParams,
  ResolutionPreset,
  ResolutionTierId,
  StockMetadata,
} from './types';

export interface ResolutionTierSpec {
  id: Exclude<ResolutionTierId, 'custom'>;
  label: string;
  longEdge: number;
}

export interface AspectRatioSpec {
  id: AspectRatioId;
  label: string;
  wRatio: number;
  hRatio: number;
}

export const RESOLUTION_TIERS: ResolutionTierSpec[] = [
  { id: '2k', label: '2K', longEdge: 2560 },
  { id: '4k', label: '4K', longEdge: 3840 },
  { id: '5k', label: '5K', longEdge: 5120 },
  { id: '6k', label: '6K', longEdge: 6144 },
  { id: '8k', label: '8K', longEdge: 7680 },
  { id: '10k', label: '10K', longEdge: 10240 },
];

export const ASPECT_RATIOS: AspectRatioSpec[] = [
  { id: '16:9', label: '16:9', wRatio: 16, hRatio: 9 },
  { id: '3:2', label: '3:2', wRatio: 3, hRatio: 2 },
  { id: '4:3', label: '4:3', wRatio: 4, hRatio: 3 },
  { id: '21:9', label: '21:9', wRatio: 21, hRatio: 9 },
  { id: '1:1', label: '1:1', wRatio: 1, hRatio: 1 },
  { id: '4:5', label: '4:5', wRatio: 4, hRatio: 5 },
  { id: '3:4', label: '3:4', wRatio: 3, hRatio: 4 },
  { id: '2:3', label: '2:3', wRatio: 2, hRatio: 3 },
  { id: '9:16', label: '9:16', wRatio: 9, hRatio: 16 },
];

export const DEFAULT_RESOLUTION_TIER: Exclude<ResolutionTierId, 'custom'> = '8k';
export const DEFAULT_ASPECT_RATIO: AspectRatioId = '16:9';

export function computeDimensionsForTierAndRatio(
  tier: Exclude<ResolutionTierId, 'custom'>,
  ratio: AspectRatioId
): { width: number; height: number } {
  const tierSpec = RESOLUTION_TIERS.find((t) => t.id === tier) ?? RESOLUTION_TIERS[4];
  const ratioSpec = ASPECT_RATIOS.find((r) => r.id === ratio) ?? ASPECT_RATIOS[0];
  const longEdge = tierSpec.longEdge;

  if (ratioSpec.wRatio >= ratioSpec.hRatio) {
    const w = longEdge;
    const h = Math.round(((longEdge * ratioSpec.hRatio) / ratioSpec.wRatio) / 2) * 2;
    return { width: w, height: h };
  }
  const h = longEdge;
  const w = Math.round(((longEdge * ratioSpec.wRatio) / ratioSpec.hRatio) / 2) * 2;
  return { width: w, height: h };
}

export const RESOLUTION_PRESETS: ResolutionPreset[] = ASPECT_RATIOS.map((r) => {
  const dims = computeDimensionsForTierAndRatio(DEFAULT_RESOLUTION_TIER, r.id);
  return {
    id: r.id,
    label: `8K ${r.label}`,
    ratio: r.id,
    width: dims.width,
    height: dims.height,
  };
});

export const MIN_HIGHRES_MEGAPIXELS = 4.0;

export function calculateMegapixels(width: number, height: number): number {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return 0;
  }
  return Math.round(((width * height) / 1_000_000) * 100) / 100;
}

export function isResolutionValid(width: number, height: number): boolean {
  return (
    Number.isFinite(width) &&
    Number.isFinite(height) &&
    width >= 800 &&
    height >= 800 &&
    width * height >= 1_000_000 &&
    width * height <= 150_000_000
  );
}

function describeDominantColor(hex: string): { colorName: string; toneTags: string[] } {
  try {
    const [h, s, l] = chroma(hex).hsl();
    const safeH = Number.isFinite(h) ? h : 0;
    const safeS = Number.isFinite(s) ? s : 0;
    const safeL = Number.isFinite(l) ? l : 0.5;

    if (safeS < 0.12) {
      if (safeL < 0.22) return { colorName: 'deep charcoal', toneTags: ['charcoal', 'dark', 'monochrome'] };
      if (safeL > 0.8) return { colorName: 'soft alabaster', toneTags: ['cream', 'ivory', 'light'] };
      return { colorName: 'warm stone gray', toneTags: ['stone', 'neutral', 'gray'] };
    }
    if (safeH < 20 || safeH >= 340) return { colorName: 'nordic crimson', toneTags: ['crimson', 'red', 'warm'] };
    if (safeH < 48) return { colorName: 'warm amber ochre', toneTags: ['amber', 'ochre', 'sand', 'taupe'] };
    if (safeH < 72) return { colorName: 'champagne gold', toneTags: ['gold', 'champagne', 'warm'] };
    if (safeH < 160) return { colorName: 'muted evergreen sage', toneTags: ['green', 'evergreen', 'sage', 'pine'] };
    if (safeH < 210) return { colorName: 'frosted slate blue', toneTags: ['frost', 'ice', 'blue', 'winter'] };
    if (safeH < 258) return { colorName: 'winter twilight blue', toneTags: ['blue', 'twilight', 'slate'] };
    return { colorName: 'muted plum rose', toneTags: ['burgundy', 'rose', 'plum'] };
  } catch {
    return { colorName: 'balanced neutral', toneTags: ['neutral', 'abstract'] };
  }
}

const ENGINE_TITLE_PHRASES: Record<BackgroundParams['engineId'], string> = {
  'seamless-studio-wash': 'Seamless studio cyclorama backdrop with soft diffused lighting',
  'venetian-plaster-backdrop': 'Venetian limewash plaster wall backdrop with smooth tonal clouds',
  'window-gobo-shadow': 'Minimalist architectural daylight gobo shadow backdrop on matte wall',
  'editorial-paper-backdrop': 'Editorial matte archival paper backdrop with gentle directional sheen',
  'silk-drape-backdrop': 'Fluid sculpted satin drape backdrop with smooth pearlescent folds',
  'arch-niche-glow': 'Minimalist architectural curved halo wall niche backdrop with ambient glow',
  'duotone-prisma-wash': 'Organic multi-pole atmospheric gradient mesh backdrop with smooth light dispersion',
  'terrazzo-mineral-dust': 'Tactile architectural sandstone mineral wall backdrop with soft sediment depth',
  'festive-bokeh-snow': 'Christmas festive bokeh lights background with layered falling snow',
  'evergreen-frost-snow': 'Winter evergreen holiday backdrop with frosted mist and snowfall',
  'holiday-ornament-glow': 'Christmas ornamental holiday glow background with drifting snowfall',
  'aurora-winter-snow': 'Northern aurora winter night sky background with starry snowfall',
  'cozy-hearth-bokeh': 'Golden holiday candlelight bokeh background with gentle drifting snow',
  'frosted-pine-canopy': 'Crystalline hexagonal ice bokeh winter backdrop with pine canopy and snowfall',
  'soft-frost-daylight': 'Soft Nordic daylight winter frost backdrop with backlit falling snow',
  'heavy-blizzard-snow': 'Dense wind-swept winter blizzard snowfall background with dynamic motion streaks',
};

const ENGINE_KEYWORDS: Record<BackgroundParams['engineId'], string[]> = {
  'seamless-studio-wash': ['studio backdrop', 'seamless', 'soft light', 'gradient', 'clean', 'smooth'],
  'venetian-plaster-backdrop': ['plaster', 'limewash', 'wall texture', 'stucco', 'minimalist', 'architectural'],
  'window-gobo-shadow': ['window shadow', 'sunlight', 'gobo', 'wall backdrop', 'daylight', 'minimal'],
  'editorial-paper-backdrop': ['paper texture', 'matte backdrop', 'editorial', 'linen', 'archival', 'subtle'],
  'silk-drape-backdrop': ['silk', 'satin', 'fabric fold', 'wave', 'drape', 'elegant', 'smooth'],
  'arch-niche-glow': ['arch', 'halo', 'architectural', 'minimalist', 'niche', 'glow', 'studio'],
  'duotone-prisma-wash': ['gradient mesh', 'aura', 'smooth gradient', 'modern', 'minimal', 'vibrant'],
  'terrazzo-mineral-dust': ['sandstone', 'mineral', 'limestone', 'matte wall', 'organic', 'grain'],
  'festive-bokeh-snow': ['christmas', 'snowfall', 'snowflakes', 'bokeh', 'holiday lights', 'winter', 'festive'],
  'evergreen-frost-snow': ['christmas', 'evergreen', 'pine', 'frost', 'snowfall', 'winter', 'holiday'],
  'holiday-ornament-glow': ['christmas', 'holiday', 'ornament', 'snow', 'snowfall', 'festive', 'glow'],
  'aurora-winter-snow': ['aurora', 'northern lights', 'winter', 'starry night', 'snowfall', 'christmas'],
  'cozy-hearth-bokeh': ['candlelight', 'golden bokeh', 'warm holiday', 'christmas', 'winter', 'cozy'],
  'frosted-pine-canopy': ['ice crystal', 'hexagonal bokeh', 'pine silhouette', 'winter', 'christmas', 'snowflakes'],
  'soft-frost-daylight': ['daylight snow', 'frost', 'ice blue', 'silver winter', 'soft bokeh', 'christmas'],
  'heavy-blizzard-snow': ['blizzard', 'heavy snow', 'snowstorm', 'wind', 'snow streaks', 'winter backdrop'],
};

export function generateStockMetadata(
  params: BackgroundParams,
  width: number,
  height: number
): StockMetadata {
  const engine = ENGINE_DEFINITIONS.find((e) => e.id === params.engineId) ?? ENGINE_DEFINITIONS[0];
  const harmony = getHarmonyPalette(params.harmonyId, params.mode);
  const accentColorInfo = describeDominantColor(params.colors[2]);
  const baseColorInfo = describeDominantColor(params.colors[0]);

  const textureNote =
    params.grain >= 28 ? 'and fine tactile grain' : 'and smooth tonal shading';

  const title = `${ENGINE_TITLE_PHRASES[params.engineId]} in ${accentColorInfo.colorName} tones ${textureNote}.`;

  const modeTags =
    params.mode === 'christmas-snowfall'
      ? ['christmas background', 'falling snow', 'winter backdrop', 'seasonal', 'december', 'snowy']
      : ['studio backdrop', 'seamless background', 'smooth gradient', 'editorial', 'portrait backdrop'];

  const rawKeywords = [
    'background',
    'backdrop',
    'wallpaper',
    'texture',
    'commercial',
    'banner',
    'card',
    'cover',
    ...modeTags,
    ...ENGINE_KEYWORDS[params.engineId],
    ...harmony.moodKeywords,
    ...accentColorInfo.toneTags,
    ...baseColorInfo.toneTags,
    width > height ? 'horizontal' : width === height ? 'square' : 'vertical',
  ];

  const uniqueKeywords = Array.from(
    new Set(rawKeywords.map((k) => k.trim().toLowerCase()).filter(Boolean))
  ).slice(0, 40);

  const seedTag = params.seed.toString(36).padStart(6, '0').slice(-6);
  const filename = `evergreen-${params.engineId}-${params.harmonyId}-${width}x${height}-${seedTag}.jpg`;

  return {
    title,
    keywords: uniqueKeywords,
    filename,
    category:
      params.mode === 'christmas-snowfall'
        ? `Holiday & Seasonal / ${engine.shortName}`
        : `Studio Backdrops / ${engine.shortName}`,
  };
}

export function buildMetadataCsv(
  items: Array<{ metadata: StockMetadata }>
): string {
  const escape = (v: string) => `"${v.replace(/"/g, '""')}"`;
  const header = ['Filename', 'Description', 'Keywords', 'Categories'].join(',');
  const rows = items.map(({ metadata }) =>
    [
      escape(metadata.filename),
      escape(metadata.title),
      escape(metadata.keywords.join(', ')),
      escape(metadata.category),
    ].join(',')
  );
  return [header, ...rows].join('\n');
}
