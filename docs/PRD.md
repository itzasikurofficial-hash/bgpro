# Product Requirements Document (PRD)

**Product:** Evergreen BG Studio Pro  
**Scope:** Phase 1+ — 100K+/Style Procedural Engine, 8 Backdrop Styles, 6 Christmas Snow Styles, 8K Default (`2K`–`10K` + `Custom`), and All 9 Commercial Aspect Ratios

---

## 1. User Goals

- Generate commercially clean, ultra-high-resolution JPG backgrounds (default **8K `7680×4320`** = `33.18 MP`, selectable from **`2K` to `10K` + `Custom`**, across all 9 aspect ratios) in one click or batches (`5` / `10`) with **zero AI generation** and **zero external third-party stock assets**.
- Eliminate manual Canva/editor assembly while offering 16 distinct procedural styles and granular manual controls over topology variant (`1–16`), warp/flow depth, noise basis, deterministic seed, OKLCH color harmony, falloff/contrast/octaves, snowfall curl turbulence/depth bias, and JPG quality.
- Guarantee mathematical and visual originality across **>100,000 distinct combinations per style** and **>1 trillion total states**, ensuring even repeated generations inside a single locked style remain visually diverse.

## 2. Quality & Originality Standards

1. **Zero AI / Zero External Assets:** 100% algorithmic pixel synthesis via WebGL2 GLSL 300 es, HTML5 Canvas 2D, `simplex-noise`, `perlin`/`worley`/`value-curl` noise fields, `culori` (`OKLCH`), and `chroma-js`.
2. **High-Capacity 100K+/Style & 1M+ Combinatorial Vector Space:**
   - Every single style spans `> 1.72 × 10^11` quantized combinations across 16 structural `variationVariant` topologies, continuous `warpStrength` (`0–100`), 4 noise basis models, multi-octave FBM, focal coordinates, angle, falloff, contrast, and 3-polarity OKLCH hues (`splitmix32` + `xorshift128+`).
   - Backdrop Studio spans `> 1.38 × 10^12` states across 8 styles; Christmas Snow spans `> 1.03 × 10^12` states across 8 moods.
3. **Anti-Generic Color Theory:**
   - Raw RGB randomness, oversaturated neon defaults, and harsh pure `#000000` / `#FFFFFF` extremes are banned.
   - Colors operate in perceptual OKLCH (`L ∈ [0.16, 0.94]`, `C ∈ [0.012, 0.145]`) via `culori`, preventing desaturated muddy midpoints during gradient interpolation.
4. **Seamless Studio Backdrop Standard:**
   - Backdrops render full-frame edge-to-edge with natural lighting falloff and zero horizontal floor/horizon seam or dark bottom blotch by default (`surfacePlane = false`).
5. **No Duplicate / No Similarity / No Copy / No Repetition:**
   - Every design emits an **18D Normalized Feature Vector**, `FNV-1a` `vectorHash`, and `ParameterFingerprint` persisted in `localStorage`.
   - Similarity against all tracked fingerprints must remain `≤ 25%` (`≥ 75%` uniqueness), 18D Euclidean vector distance must meet `≥ 0.28`, `vectorHash` collisions must be zero, and consecutive items vary `variationVariant`, sub-style (unless locked), hue (`≥ 26°`), and light angle (`≥ 32°`).
6. **Commercial 2K–10K JPG Standards:**
   - Default export is **8K (`7680×4320`, `16:9`)**.
   - Resolution selector spans `2K` (`2560px`), `4K` (`3840px`), `5K` (`5120px`), `6K` (`6144px`), `8K` (`7680px`), `10K` (`10240px`), and `Custom` across all 9 aspect ratios (`16:9`, `3:2`, `4:3`, `21:9`, `1:1`, `4:5`, `3:4`, `2:3`, `9:16`), with non-blocking advisory notice below `4.0 MP`.
   - GPU in-shader TPDF anti-banding dithering for WebGL2 Backdrop exports and 512px strip-chunked CPU TPDF dithering for high-res Canvas 2D exports.

## 3. Module Specifications (Active)

| Module | ID | Engines (16 Total) | Specific Controls |
| --- | --- | --- | --- |
| **Backdrop Studio** | `backdrop-studio` | `seamless-studio-wash`, `venetian-plaster-backdrop`, `window-gobo-shadow`, `editorial-paper-backdrop`, `silk-drape-backdrop`, `arch-niche-glow`, `duotone-prisma-wash`, `terrazzo-mineral-dust` | Topology Variant (`1–16`), Warp & Flow, Noise Basis Field, Key Light Intensity, Shadow Softness, Falloff Exponent, Contrast Curve, FBM Octaves, Optional Surface Fade (`false` default) |
| **Christmas Snow** | `christmas-snowfall` | `festive-bokeh-snow`, `evergreen-frost-snow`, `holiday-ornament-glow`, `aurora-winter-snow`, `cozy-hearth-bokeh`, `frosted-pine-canopy`, `soft-frost-daylight`, `heavy-blizzard-snow` | Topology Variant (`1–16`), Warp & Flow, Noise Basis Field, Snowfall Density, Min/Max Flake Size, DoF Bokeh Blur Ratio, Wind Drift Angle, Festive Bokeh Glow, Curl Drift Turbulence, Depth Layer Bias |
