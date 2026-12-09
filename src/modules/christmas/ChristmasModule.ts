import { EngineDefinition, HarmonyPalette } from '../../engine/types';
import { StudioModuleManifest } from '../types';

export const CHRISTMAS_ENGINES: EngineDefinition[] = [
  {
    id: 'festive-bokeh-snow',
    mode: 'christmas-snowfall',
    name: 'Festive Fairy-Light Bokeh & Snowfall',
    shortName: 'Festive Bokeh Snow',
    description:
      '50mm f/1.4 optical bokeh discs, cascading fairy-light garlands, and multi-plane falling snow.',
  },
  {
    id: 'evergreen-frost-snow',
    mode: 'christmas-snowfall',
    name: 'Subtle Night Pine & Winter Mist',
    shortName: 'Night Pine & Snow',
    description:
      'Moody twilight spruce ridges, atmospheric valley mist, and calm subtle night snowfall.',
  },
  {
    id: 'holiday-ornament-glow',
    mode: 'christmas-snowfall',
    name: 'Luxury Glass Ornament & Starlight',
    shortName: 'Ornament & Starlight',
    description:
      '3D-shaded glass baubles with softbox specular sheen, optical star flares, and falling snow.',
  },
  {
    id: 'aurora-winter-snow',
    mode: 'christmas-snowfall',
    name: 'Polar Aurora & Starry Night Snow',
    shortName: 'Polar Aurora Snow',
    description:
      'Seamless glowing northern aurora curtains over starry arctic pine silhouettes and fine snow.',
  },
  {
    id: 'cozy-hearth-bokeh',
    mode: 'christmas-snowfall',
    name: 'Warm Golden Hour & Candle Bokeh',
    shortName: 'Golden Bokeh Snow',
    description:
      'Deep holiday shadow tones with warm champagne light halos, optical bokeh, and gentle snow.',
  },
  {
    id: 'frosted-pine-canopy',
    mode: 'christmas-snowfall',
    name: 'Crystalline Hex Bokeh & Pine Canopy',
    shortName: 'Crystal Hex Bokeh',
    description:
      'Soft hexagonal aperture bokeh orbs, blurred evergreen framing, and layered winter snow.',
  },
  {
    id: 'soft-frost-daylight',
    mode: 'christmas-snowfall',
    name: 'Soft Frost Daylight & Ice Shimmer',
    shortName: 'Soft Frost Daylight',
    description:
      'Bright Nordic winter daylight sky, corner frost haze, backlit diamond dust, and gentle snow.',
  },
  {
    id: 'heavy-blizzard-snow',
    mode: 'christmas-snowfall',
    name: 'Dense Blizzard & Wind-Swept Snow',
    shortName: 'Heavy Blizzard Drift',
    description:
      'High-density swirling snowstorm with wind-sheared motion streaks and turbulent foreground depth.',
  },
];

export const CHRISTMAS_HARMONIES: HarmonyPalette[] = [
  {
    id: 'deep-evergreen',
    mode: 'christmas-snowfall',
    name: 'Deep Evergreen & Pine',
    description: 'Midnight pine, spruce green, frosted sage, and crisp snowlight.',
    colors: ['#0A1C16', '#163A2B', '#4B7264', '#EDF2EE'],
    moodKeywords: ['evergreen', 'pine', 'forest', 'christmas', 'winter', 'green'],
  },
  {
    id: 'nordic-crimson',
    mode: 'christmas-snowfall',
    name: 'Nordic Crimson & Velvet',
    description: 'Deep burgundy, holiday crimson, warm berry glow, and ivory frost.',
    colors: ['#1E0A0E', '#5E1520', '#A63A43', '#F3E6DF'],
    moodKeywords: ['crimson', 'red', 'holiday', 'velvet', 'christmas', 'festive'],
  },
  {
    id: 'warm-champagne-gold',
    mode: 'christmas-snowfall',
    name: 'Warm Holiday Gold',
    description: 'Deep hearth umber, burnished brass, amber fairy light, and champagne snow.',
    colors: ['#16110C', '#4D381B', '#C29047', '#F6E9CB'],
    moodKeywords: ['gold', 'champagne', 'candlelight', 'warm', 'celebration', 'festive'],
  },
  {
    id: 'winter-twilight',
    mode: 'christmas-snowfall',
    name: 'Winter Twilight Blue',
    description: 'Arctic midnight indigo, fjord slate, icy cobalt, and crisp starlight.',
    colors: ['#0B1526', '#193152', '#4B6E94', '#E5EEF7'],
    moodKeywords: ['twilight', 'winter', 'blue', 'night', 'snowfall', 'arctic'],
  },
  {
    id: 'soft-nordic-frost',
    mode: 'christmas-snowfall',
    name: 'Soft Frost & Ice',
    description: 'Glacial daylight mist, pale silver frost, cool fjord blue, and pine slate.',
    colors: ['#DCE6F0', '#B8CBD9', '#7790A4', '#2C3D4B'],
    moodKeywords: ['frost', 'ice', 'daylight', 'winter', 'soft', 'nordic'],
  },
  {
    id: 'polar-aurora-teal',
    mode: 'christmas-snowfall',
    name: 'Polar Aurora Teal',
    description: 'Deep arctic night, glacial spruce, luminous aurora emerald, and starlight ice.',
    colors: ['#08151B', '#113A40', '#3E9A84', '#E4F5EE'],
    moodKeywords: ['aurora', 'teal', 'northern lights', 'winter', 'snow', 'night'],
  },
  {
    id: 'silver-birch-frost',
    mode: 'christmas-snowfall',
    name: 'Silver Birch & Pearl',
    description: 'Winter pearl daylight fog, silver birch mist, cool stone, and charcoal pine.',
    colors: ['#EAEEF2', '#CBD3DC', '#8C97A4', '#2F3945'],
    moodKeywords: ['silver', 'birch', 'daylight', 'minimal', 'winter', 'snowfall'],
  },
  {
    id: 'mulled-berry-velvet',
    mode: 'christmas-snowfall',
    name: 'Mulled Plum & Copper',
    description: 'Dark plum hearth, spiced wine berry, warm copper rose, and ivory frost.',
    colors: ['#1B0D19', '#4F1E3A', '#A85F6B', '#F2E3E4'],
    moodKeywords: ['plum', 'berry', 'copper', 'christmas', 'cozy', 'holiday'],
  },
  {
    id: 'glacier-daylight-mist',
    mode: 'christmas-snowfall',
    name: 'Glacier Daylight Mist',
    description: 'Airy sky porcelain, frosted ice powder, pale slate steel, and Nordic navy.',
    colors: ['#EBF1F6', '#CEDCE8', '#8FA6BA', '#35495C'],
    moodKeywords: ['glacier', 'daylight', 'bright', 'frost', 'blue', 'silver'],
  },
  {
    id: 'midnight-pine-amber',
    mode: 'christmas-snowfall',
    name: 'Midnight Pine & Fairy Gold',
    description: 'Deep shadow forest, dark cedar pine, glowing fairy-light amber, and warm ivory.',
    colors: ['#091310', '#162C24', '#C79246', '#F5EAD4'],
    moodKeywords: ['christmas', 'fairy lights', 'pine', 'amber', 'gold', 'dark'],
  },
];

export const ChristmasSnowModule: StudioModuleManifest = {
  id: 'christmas-snowfall',
  name: 'Christmas Snow',
  shortName: 'Christmas Snow',
  tagline: '8 winter snowfall & holiday light moods with multi-depth optical bokeh and 100k+ variations per style.',
  phase: 'Phase 1',
  status: 'active',
  engines: CHRISTMAS_ENGINES,
  harmonies: CHRISTMAS_HARMONIES,
};
