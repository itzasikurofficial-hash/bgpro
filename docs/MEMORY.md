# Engineering Decision Log & Bug-Fix Memory

Use this log to prevent regressions across iterations.

---

## 1. Backdrop Floor/Horizon Seam & Dark Bottom Patch Fix (Phase 1)
- **Bug Observed:** Earlier full-frame gradients/surfaces created an unwanted horizontal seam around the lower third of the canvas and pooled dark/muddy shadows along the bottom edge.
- **Root Cause & Fix:**
  - Removed all default horizontal ground planes and dark multiply bottom vignettes in `src/modules/backdrop/backdropRenderer.ts` and `src/engine/webglShader.ts`.
  - All 8 Backdrop engines now interpolate continuously across `[0..w, 0..h]` with soft focal key light, configurable `falloffExponent`, `contrastCurve`, `variationVariant`, and `warpStrength`.
  - Any subtle ground sweep is strictly gated behind `params.backdrop.surfacePlane` (`false` by default) and uses a gentle feathered gradient (`alpha <= 0.095`) with zero hard cutoff lines.
- **Invariant:** `generateGuaranteedUniqueParams` and unit tests (`src/engine/antiDuplicate.test.ts`) assert `params.backdrop.surfacePlane === false` by default.

## 2. Mode-Aware Similarity & 100K+ Per-Style Variation
- **Lesson Learned (Phase 1):** Scoring unused mode fields inflated similarity percentages unfairly among neutral backdrops; fixed in `calculateSimilarity()` (`backdrop-studio` vs `christmas-snowfall`).
- **Lesson Learned (1M+ Upgrade):** Golden-angle hue exploration needed `(baseSeed >>> 0) % 36000 / 100` offset (`seedHueOffset`) + 260 max mutation attempts across 3 OKLCH lightness polarities.
- **Per-Style 100K+ Expansion:** Locking a single engine previously yielded visually similar layouts when only light angle/colors shifted. Adding `variationVariant` (`0..15` structural topologies inside every style), `warpStrength` (`0..100%`), and expanding the normalized feature vector from 16D to **18D** ensures even single-style locked batches stay visually distinct and under `25%` similarity.

## 3. Shutterstock Commercial Benchmark & Photographic Quality Upgrades
- **Visual Defects Diagnosed (vs. Shutterstock Best-Sellers):**
  1. **Christmas Stick-Figure Asterisks & Sparse Snow:** Drawing 6-arm `lineTo` snowflake icons looked clip-art flat; capped particle counts looked sparse. Replaced with **4-plane DSLR snowfall** (`180–1,040+` organic 2-lobe grains, far micro-dust, wind-sheared streaks, and creamy foreground lens-defocus blobs) plus optical 50mm f/1.4 rimmed bokeh discs (`drawOpticalBokehDisc`) and out-of-focus foreground evergreen branch framing.
  2. **Aurora Vertical Banding:** Drawing `48` discrete column `fillRect` bars in `aurora-winter-snow` created visible vertical stripe banding. Replaced with a continuous `240×135` pixel-evaluated FBM ribbon buffer bilinearly upscaled (`imageSmoothingQuality = 'high'`) for silky photographic aurora gradients.
  3. **Pale Washed Night Skies on Aurora/Bokeh Moods:** `generateGuaranteedUniqueParams` previously permitted bright pastel polarity (`polarity = 1`) on `aurora-winter-snow`, `festive-bokeh-snow`, and `starlight-night-snow`, washing out sky contrast. Enforced mood-aware polarity in `antiDuplicate.ts`: dark/bokeh/aurora moods always anchor a dark night base (`polarity = 0`), while `soft-frost-daylight` always anchors bright Nordic daylight (`L >= 0.68`, `polarity = 1`).
  4. **Heavy Blizzard & Soft Frost Daylight Coverage:** Added dedicated `soft-frost-daylight` (airy Nordic winter light, frozen ice shimmer) and `heavy-blizzard-snow` (dense wind-swept blizzard mist with enforced `density 72–98`, `turbulence 58–96`) expanding Christmas Snow to **8 moods** and **10 curated harmonies**.
  5. **Backdrop Flat Blobs & Radar Rings:** `Silk & Satin Flow` now computes finite-difference 3D drapery surface normals + Blinn-Phong + Fresnel softbox specular highlights in both GLSL 300 es and Canvas fallback; `Sculptural Halo Arch` replaces concentric radar rings with layered architectural cove arches; `Window Gobo Light` pairs warm sunlight shafts with cool ambient shadow contrast; `Venetian Plaster` adds directional trowel burnish sheen.

## 4. `culori` Achromatic Hue Guard
- **Lesson Learned:** Calling `converter('oklch')(hex)` on achromatic neutrals yields `h === undefined`. Always guard with `Number.isFinite(ok?.h)` before modular hue arithmetic.

## 5. 8K–10K Memory & WebGL2 Export Performance
- **Design Decision:** `src/engine/webglShader.ts` executes an 8-mode GLSL 300 es shader with GPU film grain and GPU TPDF dithering (`preserveDrawingBuffer: true`) directly on the WebGL2 framebuffer, returning `true` to `renderer.ts` so Backdrop exports at `8K` (`7680×4320`) or `10K` (`10240×5760`) skip slow multi-megapixel CPU `getImageData` passes.
- **Strip-Chunked Fallback:** For Canvas 2D (Christmas Snow or headless fallback), `applyAntiBandingDitherAndGrain` processes `512px` horizontal strips so `8K–10K` exports avoid peak `ImageData` allocation spikes.
- **2K–10K Validation:** `isResolutionValid` accepts `800px+` edges (`1 MP–150 MP`) so `2K` (`2560×1440`) exports freely, while `DetailsDrawer` displays a helpful non-blocking notice below `4.0 MP`.

## 6. React Chained State Updates (`paramsRef`)
- **Lesson Learned:** Rapid or paired control clicks in `App.tsx` previously closed over stale `params` state, causing the second edit to overwrite the first. `applyManualEdit` reads and updates `paramsRef.current` synchronously before `setParams(nextParams)`.

## 7. Schema Migration Safety (`localStorage`)
- **Decision:** Bumped `STORAGE_KEY` in `src/engine/registry.ts` to `evergreen_bg_studio_registry_v5` validating `variationVariant`, `warpStrength`, `vectorHash`, `featureVector`, `falloffExponent`, and `turbulence` cleanly on boot.

## 8. UI & Quality Guardrails
- Never reintroduce AI neon/purple glows, sparkle icons, or copy-space/safe-zone terminology.
- Always keep `willReadFrequently: true` on `canvas.getContext('2d', ...)` before calling `getImageData` for strip-chunked dithering.
- Keep **Christmas Snow** active alongside **Backdrop Studio** as a permanent core requirement.
