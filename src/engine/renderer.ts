import { renderBackdropEngine } from '../modules/backdrop/backdropRenderer';
import { renderChristmasEngine } from '../modules/christmas/christmasRenderer';
import { createMultiNoiseSampler } from './noiseFields';
import { createXorShift128Plus } from './prng';
import { BackgroundParams } from './types';

/**
 * Memory-safe strip-chunked 8-bit anti-banding triangular dither + tactile grain pass.
 * Processes horizontal strips (max 512 rows) so 8K/10K exports avoid 400MB ImageData spikes.
 */
function applyAntiBandingDitherAndGrain(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  grainAmount: number,
  ditherPhase: number
): void {
  const amplitude = 2.2 + (grainAmount / 100) * 24;
  let s = (ditherPhase ^ 0x9e3779b9) >>> 0 || 1337;
  const bandHeight = 512;

  for (let yStart = 0; yStart < h; yStart += bandHeight) {
    const bh = Math.min(bandHeight, h - yStart);
    const img = ctx.getImageData(0, yStart, w, bh);
    const data = img.data;
    const len = data.length;

    for (let i = 0; i < len; i += 4) {
      s ^= s << 13;
      s ^= s >>> 17;
      s ^= s << 5;
      const u1 = ((s >>> 0) & 0xffff) / 65536;
      const u2 = ((s >>> 16) & 0xffff) / 65536;
      const delta = (u1 - u2) * amplitude;

      const r = data[i] + delta;
      const g = data[i + 1] + delta;
      const b = data[i + 2] + delta;

      data[i] = r < 0 ? 0 : r > 255 ? 255 : r;
      data[i + 1] = g < 0 ? 0 : g > 255 ? 255 : g;
      data[i + 2] = b < 0 ? 0 : b > 255 ? 255 : b;
    }

    ctx.putImageData(img, 0, yStart);
  }
}

export function renderProceduralBackground(
  canvas: HTMLCanvasElement,
  params: BackgroundParams,
  targetWidth?: number,
  targetHeight?: number
): void {
  const w = targetWidth ?? canvas.width;
  const h = targetHeight ?? canvas.height;
  if (canvas.width !== w) canvas.width = w;
  if (canvas.height !== h) canvas.height = h;

  const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true });
  if (!ctx) return;

  const rng = createXorShift128Plus(params.seed);
  const noiseSampler = createMultiNoiseSampler(params.seed);

  ctx.save();
  ctx.clearRect(0, 0, w, h);

  let skipCpuDither = false;
  if (params.mode === 'christmas-snowfall') {
    renderChristmasEngine(ctx, w, h, params, rng, noiseSampler);
  } else {
    skipCpuDither = renderBackdropEngine(ctx, w, h, params, rng, noiseSampler);
  }

  ctx.restore();
  if (!skipCpuDither) {
    applyAntiBandingDitherAndGrain(ctx, w, h, params.grain, params.seed ^ params.ditherPhase);
  }
}

export async function exportHighResJpgBlob(
  params: BackgroundParams,
  width: number,
  height: number,
  quality = 0.97
): Promise<Blob> {
  const offscreen = document.createElement('canvas');
  offscreen.width = width;
  offscreen.height = height;
  renderProceduralBackground(offscreen, params, width, height);

  return new Promise((resolve, reject) => {
    offscreen.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Canvas JPG export failed'));
      },
      'image/jpeg',
      quality
    );
  });
}

export function renderThumbnailDataUrl(
  params: BackgroundParams,
  width = 360,
  height = 225
): string {
  const offscreen = document.createElement('canvas');
  offscreen.width = width;
  offscreen.height = height;
  renderProceduralBackground(offscreen, params, width, height);
  return offscreen.toDataURL('image/jpeg', 0.86);
}
