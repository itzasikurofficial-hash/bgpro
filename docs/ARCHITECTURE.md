# System Architecture

## 1. Folder & Module Layout

```text
src/
├── engine/                     # Shared Core Studio Infrastructure
│   ├── types.ts                # Core domain, ResolutionTierId, AspectRatioId, 18D vector contracts
│   ├── prng.ts                 # splitmix32, 128-bit xorshift128+, FNV-1a vectorHash, 100K+/style spec
│   ├── noiseFields.ts          # Unified Simplex, Perlin, Worley Cellular, Value FBM & Curl Drift sampler
│   ├── webglShader.ts          # WebGL2 GLSL 300 es 8-mode shader + Blinn-Phong silk normals + GPU grain/TPDF dither
│   ├── palettes.ts             # culori OKLCH color theory engine (20 curated palettes) + CIELAB conversion
│   ├── antiDuplicate.ts        # 18D Normalized Feature Vector + mood-aware polarity & 260-step mutator
│   ├── metadata.ts             # 8K default / 2K-10K tiers / 9 aspect ratios / stock CSV metadata generator
│   ├── registry.ts             # localStorage v5 persistence & strict schema validation
│   ├── renderer.ts             # Core dispatcher + 512px strip-chunked 8K-10K TPDF dither + JPG exporter
│   └── *.test.ts               # Node test suite (PRNG/noise/18D vectors, 8K metadata, marching squares)
├── modules/                    # Self-Contained Generator Modules
│   ├── types.ts                # StudioModuleManifest interface
│   ├── registry.ts             # Active + Roadmap module registry (STUDIO_MODULES)
│   ├── backdrop/
│   │   ├── BackdropModule.ts   # Backdrop Studio manifest (8 styles, 10 palettes)
│   │   └── backdropRenderer.ts # WebGL2 8-mode shader first, automatic Canvas 2D Blinn-Phong/FBM fallback
│   └── christmas/
│       ├── ChristmasModule.ts  # Christmas Snow manifest (8 styles, 10 seasonal palettes)
│       └── christmasRenderer.ts# 8 seasonal renderers + 4-plane photographic snowfall + continuous aurora
└── components/                 # Calm Light-Neutral Studio UI Shell
    ├── StudioHeader.tsx        # Top navigation + Generate Unique CTA + Details toggle
    ├── ModuleRail.tsx          # Left modular switcher (Active + Coming Soon slots)
    ├── ControlsSidebar.tsx     # 18D uniqueness telemetry + Density/Flake/Blur/Wind/Variant sliders
    ├── CanvasStage.tsx         # Preview stage + 9 Aspect Ratio bar + side 2K-10K/Custom rail
    ├── DetailsDrawer.tsx       # Slide-over 2K-10K + Custom export, 18D vector telemetry & metadata
    ├── BatchGallery.tsx        # 5 / 10 unique batch synthesis + JSZip CSV export
    └── RegistryView.tsx        # Searchable localStorage fingerprint registry table
```

## 2. High-Capacity 8K–10K Rendering Pipeline

1. **Deterministic Seed & 128-Bit PRNG (`src/engine/prng.ts`):** `splitmix32` avalanches the 32-bit `seed` into 4 non-zero lanes for `createXorShift128Plus(seed)`.
2. **Multi-Basis Noise Engine (`src/engine/noiseFields.ts`):** Builds seeded Simplex 2D, Perlin Gradient 2D, Value 2D, and Worley Cellular (`F1` / `F2 - F1`) lookup tables, exposing `sampleFbm(model, x, y, octaves)` and divergence-free `sampleCurlDrift(x, y, model)`.
3. **WebGL2 Fragment Shader + GPU TPDF Dither (`src/engine/webglShader.ts`):** `backdropRenderer.ts` executes an 8-mode GLSL 300 es shader (`u_engineMode 0..7`, `u_variant 0..15`, `u_warp`) at full export resolution (`up to 10K`) with analytic finite-difference Blinn-Phong + Fresnel shading for `Silk & Satin Flow`, sunlit architectural arches (`Sculptural Halo Arch`), warm/cool gobo shafts, burnished plaster normals, GPU film grain, and GPU TPDF dithering directly in fragment shader.
4. **Strip-Chunked CPU Dithering (`src/engine/renderer.ts`):** When rendering via Canvas 2D (Christmas Snow or Canvas fallback), `applyAntiBandingDitherAndGrain` processes `512px`-tall horizontal strips instead of allocating an entire `33MP–58MP` `ImageData` buffer in RAM, keeping 8K and 10K exports fast and memory-safe.
5. **Christmas 8-Mood Photographic Renderer (`src/modules/christmas/christmasRenderer.ts`):** Supports `festive-bokeh-snow`, `night-pine-snow`, `warm-hearth-lights`, `aurora-winter-snow` (continuous `240×135` bilinear-upscaled pixel heightfield eliminating vertical bar banding), `frost-crystal-bokeh`, `ornament-glow-depth` (3D studio softbox spheres), `soft-frost-daylight` (bright Nordic winter frost), and `heavy-blizzard-snow` (dense wind-swept snow streaks). Uses a 4-plane DSLR snowfall pass (`180–1,040+` natural snow grains, far dust, wind-sheared streaks, foreground lens-defocus blobs), rimmed prime-lens bokeh discs, and out-of-focus foreground pine framing.

## 3. 100K+/Style & 18D Normalized Feature Vector Guard

- **18-Dimensional Normalized Feature Vector (`computeNormalizedFeatureVector`):** Tracks OKLCH lightness & chroma, circular cos/sin dominant hue, circular cos/sin light angle, focal origin (`focalX`, `focalY`), engine index (`ENGINE_INDEX / 15`), noise model index, **`variationVariant / 15`**, **`warpStrength / 100`**, frequency, complexity, scale, grain, and mode-specific axes.
- **Mood-Aware Color Polarity & Deterministic Vector Hash:** Night/bokeh/aurora Christmas moods anchor rich low-lightness night skies (`polarity = 0`), while `soft-frost-daylight` anchors high-key daylight frost (`L >= 0.68`, `polarity = 1`). `heavy-blizzard-snow` enforces high snowfall density (`72–98%`) and curl turbulence (`58–96%`). Quantizing the 18D vector through `fnv1aHash` produces the 8-character hex `vectorHash`.
- **Single-Style Locked Diversity:** Even with `Style Locked` active, `generateGuaranteedUniqueParams` cycles across 16 structural `variationVariant` topologies, `warpStrength` (`12–100%`), 4 noise basis models, and golden-angle OKLCH hues, maintaining `≤ 25%` similarity and `≥ 0.28` 18D distance.
