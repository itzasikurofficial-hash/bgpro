import { EngineDefinition, HarmonyPalette } from '../../engine/types';
import { StudioModuleManifest } from '../types';

export const BACKDROP_ENGINES: EngineDefinition[] = [
  {
    id: 'seamless-studio-wash',
    mode: 'backdrop-studio',
    name: 'Seamless Studio Light Wash',
    shortName: 'Seamless Studio Wash',
    description:
      'Continuous full-frame studio cyclorama gradient with dual key-rim lighting and smooth falloff.',
  },
  {
    id: 'venetian-plaster-backdrop',
    mode: 'backdrop-studio',
    name: 'Venetian Limewash Plaster',
    shortName: 'Venetian Plaster',
    description:
      'Mineral limewash wall texture with multi-octave trowel clouds and directional studio light.',
  },
  {
    id: 'window-gobo-shadow',
    mode: 'backdrop-studio',
    name: 'Soft Window Gobo Light',
    shortName: 'Window Gobo Light',
    description:
      'Architectural daylight shadow slats, prism light beams, and feathered penumbra across matte wall.',
  },
  {
    id: 'editorial-paper-backdrop',
    mode: 'backdrop-studio',
    name: 'Editorial Matte Paper & Linen',
    shortName: 'Editorial Matte Paper',
    description:
      'Fine archival paper backdrop with subtle cotton fibers, tonal clouds, and zero horizon seams.',
  },
  {
    id: 'silk-drape-backdrop',
    mode: 'backdrop-studio',
    name: 'Fluid Silk & Satin Flow',
    shortName: 'Silk & Satin Flow',
    description:
      'Sculpted sinuous satin folds and pearlescent fabric sheen flowing cleanly edge-to-edge.',
  },
  {
    id: 'arch-niche-glow',
    mode: 'backdrop-studio',
    name: 'Sculptural Halo & Arch Glow',
    shortName: 'Sculptural Halo Arch',
    description:
      'Architectural curved light niche, concentric soft rings, and warm/cool rim ambiance.',
  },
  {
    id: 'duotone-prisma-wash',
    mode: 'backdrop-studio',
    name: 'Multi-Pole Gradient Mesh',
    shortName: 'Gradient Aura Mesh',
    description:
      'Organic four-pole OKLCH atmospheric color mesh with warped liquid light dispersion.',
  },
  {
    id: 'terrazzo-mineral-dust',
    mode: 'backdrop-studio',
    name: 'Sandstone & Mineral Dust',
    shortName: 'Sandstone Mineral',
    description:
      'Tactile architectural limestone, stratified sediment bands, and fine cellular mineral depth.',
  },
];

export const BACKDROP_HARMONIES: HarmonyPalette[] = [
  {
    id: 'warm-plaster-sand',
    mode: 'backdrop-studio',
    name: 'Warm Plaster & Sand',
    description: 'Alabaster sand, limestone cream, warm ochre clay, and soft umber.',
    colors: ['#F2ECE3', '#DFD2C0', '#BFA88E', '#6B5846'],
    moodKeywords: ['warm', 'plaster', 'sand', 'beige', 'neutral', 'studio', 'minimal'],
  },
  {
    id: 'muted-sage-chalk',
    mode: 'backdrop-studio',
    name: 'Muted Sage & Chalk',
    description: 'Chalk mist, pale lichen sage, olive stone, and quiet pine charcoal.',
    colors: ['#E8ECE6', '#CCD5C8', '#98A795', '#424E44'],
    moodKeywords: ['sage', 'chalk', 'organic', 'calm', 'studio', 'minimal'],
  },
  {
    id: 'terracotta-clay-wash',
    mode: 'backdrop-studio',
    name: 'Terracotta & Clay Wash',
    description: 'Soft linen blush, warm sandstone, muted terracotta, and roasted sienna.',
    colors: ['#F0E4DA', '#D6B8A5', '#A9785E', '#573A2E'],
    moodKeywords: ['terracotta', 'clay', 'earth', 'warm', 'editorial', 'vintage'],
  },
  {
    id: 'nordic-stone-mist',
    mode: 'backdrop-studio',
    name: 'Nordic Stone & Mist',
    description: 'Cool alabaster fog, weathered limestone, slate blue-gray, and harbor ink.',
    colors: ['#E7EBEF', '#C8D2DC', '#8C9DAB', '#394654'],
    moodKeywords: ['nordic', 'stone', 'mist', 'cool', 'architectural', 'clean'],
  },
  {
    id: 'espresso-warm-taupe',
    mode: 'backdrop-studio',
    name: 'Espresso & Warm Taupe',
    description: 'Deep roasted espresso, walnut umber, warm taupe, and parchment light.',
    colors: ['#28211C', '#4A3D34', '#867262', '#DDD1C3'],
    moodKeywords: ['espresso', 'taupe', 'dark', 'moody', 'portrait', 'studio'],
  },
  {
    id: 'charcoal-pewter-velvet',
    mode: 'backdrop-studio',
    name: 'Charcoal & Pewter Velvet',
    description: 'Matte slate charcoal, graphite, brushed pewter, and soft silver mist.',
    colors: ['#1D2025', '#343A43', '#67707D', '#D9DDE2'],
    moodKeywords: ['charcoal', 'pewter', 'matte', 'dark', 'clean', 'editorial'],
  },
  {
    id: 'vintage-sage-olive',
    mode: 'backdrop-studio',
    name: 'Vintage Olive & Linen',
    description: 'Antique parchment, faded laurel leaf, warm olive ochre, and bronze ink.',
    colors: ['#EDE7DA', '#C8C5AE', '#8A8B69', '#3F4231'],
    moodKeywords: ['vintage', 'olive', 'antique', 'botanical', 'matte', 'editorial'],
  },
  {
    id: 'soft-blush-porcelain',
    mode: 'backdrop-studio',
    name: 'Blush Rose & Porcelain',
    description: 'Warm porcelain, dusty shell blush, muted mauve rose, and deep cocoa plum.',
    colors: ['#F3EAE8', '#E2C9C7', '#B88D8D', '#583B3F'],
    moodKeywords: ['blush', 'rose', 'porcelain', 'cosmetic', 'soft', 'pastel'],
  },
  {
    id: 'obsidian-midnight-silk',
    mode: 'backdrop-studio',
    name: 'Midnight Ink & Slate',
    description: 'Deep obsidian navy, dark indigo dusk, steel teal, and pale horizon mist.',
    colors: ['#161B26', '#283347', '#4D617D', '#CED8E6'],
    moodKeywords: ['midnight', 'navy', 'dark', 'luxury', 'tech', 'studio'],
  },
  {
    id: 'warm-honey-alabaster',
    mode: 'backdrop-studio',
    name: 'Honey Amber & Cream',
    description: 'Sunlit cream, warm chamomile butter, muted amber honey, and toasted walnut.',
    colors: ['#F4EFE4', '#E5D3B3', '#C49A64', '#5A4126'],
    moodKeywords: ['amber', 'honey', 'cream', 'warm', 'sunlight', 'minimal'],
  },
];

export const BackdropStudioModule: StudioModuleManifest = {
  id: 'backdrop-studio',
  name: 'Backdrop Studio',
  shortName: 'Backdrop',
  tagline: '8 studio backdrop styles with 100k+ structural, lighting, and mineral variations per style.',
  phase: 'Phase 1',
  status: 'active',
  engines: BACKDROP_ENGINES,
  harmonies: BACKDROP_HARMONIES,
};
