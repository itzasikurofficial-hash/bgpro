# Phased Engineering Roadmap

## Phase 1 — Modular Studio Shell, 100K+/Style Core, 8 Backdrop & 6 Christmas Styles (Active)
- [x] Establish modular `StudioModuleManifest` contract and central `STUDIO_MODULES` registry (`src/modules/registry.ts`).
- [x] Build clean left `ModuleRail` separating active modules from upcoming roadmap slots.
- [x] Upgrade mathematical core to **100K+ / Style · 1M+ Combinatorial Space** (`splitmix32` + `xorshift128+`, `culori` OKLCH harmonies, Perlin/Simplex/Worley/Curl noise basis fields, 16 `variationVariant` topologies per style, `warpStrength`, and WebGL2 GLSL 300 es 8-mode shader with GPU grain/TPDF dither).
- [x] Enforce **18D Normalized Feature Vector** (`vectorDistance >= 0.28`) + `FNV-1a` `vectorHash` + weighted similarity (`≤ 25%`) + consecutive anti-repetition guard persisted in `localStorage` (`v5`).
- [x] Expand **Backdrop Studio** to 8 styles (`seamless-studio-wash`, `venetian-plaster-backdrop`, `window-gobo-shadow`, `editorial-paper-backdrop`, `silk-drape-backdrop`, `arch-niche-glow`, `duotone-prisma-wash`, `terrazzo-mineral-dust`) + 10 palettes, keeping `surfacePlane = false` default.
- [x] Expand **Christmas Snow** to 6 styles (`festive-bokeh-snow`, `evergreen-frost-snow`, `holiday-ornament-glow`, `aurora-winter-snow`, `cozy-hearth-bokeh`, `frosted-pine-canopy`) + 8 seasonal palettes.
- [x] Default export to **8K (`7680×4320`, `16:9`)** with side **2K–10K + Custom** resolution rail, all **9 aspect ratios**, strip-chunked 8K/10K Canvas dithering, Batch 5/10 ZIP+CSV export, and enterprise documentation (`/README.md`, `/docs/*`).

## Phase 2 — Sculptural Ribbons & Topographic Contours (Planned)
- Wire `ribbons-contours` module into `STUDIO_MODULES` (`status: 'active'`).
- Expose `sculptural-ribbons`, `topographic-contours` (Marching Squares isolines via `src/engine/marchingSquares.ts`), `golden-flow`, and `editorial-line-grain` as an independent module without altering Backdrop or Christmas code.

## Phase 3 — Procedural Textures & Extended Batch Automation (Planned)
- Wire `procedural-textures` module (`status: 'active'`) for woven linen, mineral plaster macro textures, brushed anodized metal, and archival cotton paper.
- Evaluate Web Worker / OffscreenCanvas offloading for faster `8K–10K` 10-item batch ZIP generation.
