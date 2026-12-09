# Evergreen BG Studio Pro

A 100% procedural, non-AI background generation studio designed for producing original, high-resolution (`2K`–`10K`, default `8K` `7680×4320`) commercial JPG assets without external stock assets, scraping, or generative AI imagery.

## Core Design Principles

- **100K+ / Style · 1M+ Combinatorial & 18D Vector Space:** Powered by `splitmix32` avalanche seeding, 128-bit `xorshift128+` PRNG streams, `culori` **OKLCH** perceptual color harmony (`chroma-js` CIELAB interpolation), multi-basis procedural noise (`Simplex FBM`, `Perlin Gradient`, `Worley Mineral`, `Value Curl Drift`), 16 structural `variationVariant` topologies per style, domain-warp flow distortion, and a **WebGL2 GLSL 300 es** studio shader pipeline with automatic Canvas 2D fallback.
- **Zero AI / Zero External Assets:** Every pixel is mathematically synthesized client-side using open-source procedural algorithms.
- **8K Default + Full `2K`–`10K` & All Aspect Ratios:** Defaults to `8K` (`7680×4320`, `33.18 MP`) at `16:9` with quick switching across `2K`, `4K`, `5K`, `6K`, `8K`, `10K`, and `Custom` dimensions, paired with all 9 commercial aspect ratios (`16:9`, `3:2`, `4:3`, `21:9`, `1:1`, `4:5`, `3:4`, `2:3`, `9:16`).
- **Strict Anti-Duplicate, Anti-Similarity, Anti-Copy & Anti-Repetition Guard:** Every generated asset produces an **18-dimensional Normalized Feature Vector** + deterministic `FNV-1a` `vectorHash` stored in `localStorage` (`v5`). Candidates are rejected and mutated unless registry similarity stays `≤ 25%` (`≥ 75%` uniqueness), Euclidean 18D vector distance reaches `≥ 0.28`, hash collisions are zero, and consecutive outputs vary topology variant, sub-style, hue, and light angle.
- **Calm, Focused Studio Workspace:** Light stone/paper neutral surfaces with collapsible controls, prominent distraction-free canvas stage, side resolution rail, aspect ratio switcher, sidebar uniqueness telemetry, and secondary export metadata neatly housed in a slide-in drawer.

## Active Studio Modules (Phase 1+ · 16 Styles)

1. **Backdrop Studio (`src/modules/backdrop/` — 8 Styles, 10 OKLCH Palettes)**
   - `Seamless Studio Wash`: Full-frame studio cyclorama gradient with dual key-rim lighting and zero horizon seam.
   - `Venetian Plaster`: Multi-octave mineral limewash clouds with trowel-burnished specular normals.
   - `Window Gobo Light`: Architectural daylight shadow bands, prism rays, and warm/cool penumbra across matte walls.
   - `Editorial Matte Paper`: Archival linen/cotton paper backdrop with subtle tonal clouds and micro-fibers.
   - `Silk & Satin Flow`: 3D normal-mapped sinuous satin drapery folds with Blinn-Phong softbox sheen.
   - `Sculptural Halo Arch`: Sunlit architectural doorway arch, plaster wall coves, and studio rim ambiance.
   - `Gradient Aura Mesh`: Multi-pole atmospheric OKLCH color mesh with high hue separation and domain warp.
   - `Sandstone Mineral`: Stratified architectural limestone sediment bands and cellular Worley mineral grain.
   - Granular controls: Topology Variant (`1–16`), Warp & Flow (`0–100%`), Key Light Intensity, Shadow Softness, Falloff Exponent, Contrast Curve, FBM Octaves, Noise Basis Field, and **Optional Surface Fade** (`false` / OFF by default).
2. **Christmas Snow (`src/modules/christmas/` — 8 Moods, 10 Seasonal Palettes)**
   - `Festive Bokeh Snow`: 50mm f/1.4 optical bokeh discs, catenary fairy-light garlands, pine framing, and 4-plane falling snow.
   - `Night Pine & Snow`: Atmospheric winter spruce ridges, valley mist, twinkling stars, and calm subtle night snowfall.
   - `Ornament & Starlight`: 3D-shaded glass baubles with softbox specular sheen, optical star flares, and falling snow.
   - `Polar Aurora Snow`: Seamless continuous northern aurora curtains over starry arctic pine silhouettes and fine snow.
   - `Golden Bokeh Snow`: Deep holiday shadow tones with warm champagne light halos, optical bokeh, and gentle snow.
   - `Crystal Hex Bokeh`: Soft hexagonal aperture lens bokeh orbs, blurred pine framing, and layered winter snow.
   - `Soft Frost Daylight`: Bright Nordic winter daylight sky, corner frost haze, backlit diamond dust, and gentle snow.
   - `Heavy Blizzard Drift`: High-density swirling snowstorm with wind-sheared motion streaks and turbulent foreground depth.
   - Granular controls: Topology Variant (`1–16`), Warp & Flow, Snowfall Density, Min/Max Flake Size, DoF Bokeh Blur Ratio, Wind Drift Angle, Festive Bokeh Glow, Curl Drift Turbulence, and Depth Layer Bias (`Balanced`, `Fore Heavy`, `Far Drift`).

## Documentation

- [`docs/PRD.md`](docs/PRD.md) — Product Requirements & Quality Rules
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — System Architecture, WebGL2 & 100K+/Style Pipeline
- [`docs/ROADMAP.md`](docs/ROADMAP.md) — Phased Engineering Rollout
- [`docs/MEMORY.md`](docs/MEMORY.md) — Engineering Decision Log & Bug-Fix History

## Scripts & Verification

```bash
npm run dev       # Start Express + Vite dev server on port 3000
npm run lint      # TypeScript type-checking (tsc --noEmit)
npm run build     # Production Vite build
npx tsx --test src/engine/*.test.ts  # Engine, 18D uniqueness & 8K metadata unit tests
```
