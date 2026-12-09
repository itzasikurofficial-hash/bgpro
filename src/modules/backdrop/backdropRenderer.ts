import chroma from 'chroma-js';
import { MultiNoiseSampler } from '../../engine/noiseFields';
import { BackgroundParams, BackdropEngineId } from '../../engine/types';
import { tryRenderBackdropWithWebGL } from '../../engine/webglShader';

function hexToRgb(hex: string): [number, number, number] {
  try {
    const [r, g, b] = chroma(hex).rgb();
    return [r, g, b];
  } catch {
    return [220, 214, 206];
  }
}

function hexToRgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

function mixLab(hexA: string, hexB: string, t: number): string {
  try {
    return chroma.mix(hexA, hexB, Math.max(0, Math.min(1, t)), 'lab').hex();
  } catch {
    return hexA;
  }
}

function renderOptionalFeatheredSurface(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  params: BackgroundParams
): void {
  if (!params.backdrop.surfacePlane) return;

  const [c0, c1, c2] = params.colors;
  const isLight = chroma(c0).luminance() > 0.35;
  const tint = isLight ? mixLab(c1, c2, 0.3) : mixLab(c0, c1, 0.45);

  const sweep = ctx.createLinearGradient(0, h * 0.62, 0, h);
  sweep.addColorStop(0, hexToRgba(tint, 0));
  sweep.addColorStop(0.55, hexToRgba(tint, 0.045));
  sweep.addColorStop(1, hexToRgba(tint, 0.09));

  ctx.save();
  ctx.fillStyle = sweep;
  ctx.fillRect(0, h * 0.62, w, h * 0.38);
  ctx.restore();
}

function renderBackdropCanvasFallback(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  params: BackgroundParams,
  noiseSampler: MultiNoiseSampler
): void {
  const [c0, c1, c2, c3] = params.colors;
  const diag = Math.hypot(w, h);
  const rad = (params.angleDeg * Math.PI) / 180;
  const keyPower = params.backdrop.keyLightIntensity / 100;
  const softness = params.backdrop.shadowSoftness / 100;
  const warpAmp = (params.warpStrength / 100) * 0.35;
  const engineId = params.engineId as BackdropEngineId;

  const dx = Math.cos(rad) * w * 0.55;
  const dy = Math.sin(rad) * h * 0.55;
  const baseGrad = ctx.createLinearGradient(
    w * 0.5 - dx,
    h * 0.5 - dy,
    w * 0.5 + dx,
    h * 0.5 + dy
  );
  baseGrad.addColorStop(0, c0);
  baseGrad.addColorStop(0.38, mixLab(c0, c1, 0.55));
  baseGrad.addColorStop(0.76, mixLab(c1, c2, 0.45));
  baseGrad.addColorStop(1, mixLab(c1, c2, 0.7));
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  const gw = Math.min(360, Math.max(160, Math.round(w / 6)));
  const gh = Math.max(120, Math.round((gw * h) / w));
  const off = document.createElement('canvas');
  off.width = gw;
  off.height = gh;
  const octx = off.getContext('2d')!;
  const img = octx.createImageData(gw, gh);
  const data = img.data;

  const lum0 = chroma(c0).luminance();
  const lum3 = chroma(c3).luminance();
  const lightEndHex = lum0 >= lum3 ? c0 : c3;
  const darkEndHex = lum0 >= lum3 ? c3 : c0;
  const midNearLight = lum0 >= lum3 ? c1 : c2;
  const midNearDark = lum0 >= lum3 ? c2 : c1;

  const rgb0 = hexToRgb(lightEndHex);
  const rgb1 = hexToRgb(mixLab(midNearDark, darkEndHex, 0.42));
  const rgb2 = hexToRgb(midNearDark);
  const rgbLight = hexToRgb(mixLab(lightEndHex, midNearLight, 0.28));

  const cosA = Math.cos(rad);
  const sinA = Math.sin(rad);
  const freq = 0.9 + params.frequency * 1.2;
  const octaves = params.backdrop.octaveCount;
  const bands = 1.6 + (params.complexity / 100) * 3.2;

  for (let y = 0; y < gh; y++) {
    const ny = y / gh - 0.5;
    for (let x = 0; x < gw; x++) {
      const nx = x / gw - 0.5;
      const u0 = nx * cosA - ny * sinA;
      const v0 = nx * sinA + ny * cosA;
      const wx = noiseSampler.sampleFbm(params.noiseModel, u0 * freq + 1.3, v0 * freq, 2);
      const u = u0 + wx * warpAmp;
      const v = v0 + wx * warpAmp * 0.7;

      const nVal = noiseSampler.sampleFbm(params.noiseModel, u * freq, v * freq, octaves);
      const t = Math.max(0, Math.min(1, nVal * 0.5 + 0.5));

      const distF = Math.hypot(x / gw - params.focalX, y / gh - params.focalY);
      const falloff = Math.pow(
        Math.max(0, 1 - distF / (0.82 + (params.scale / 100) * 0.4)),
        params.backdrop.falloffExponent
      );

      let mixR = rgb0[0] + (rgb1[0] - rgb0[0]) * t;
      let mixG = rgb0[1] + (rgb1[1] - rgb0[1]) * t;
      let mixB = rgb0[2] + (rgb1[2] - rgb0[2]) * t;
      let alpha = 52;

      if (engineId === 'venetian-plaster-backdrop') {
        alpha = Math.round(145 + (params.complexity / 100) * 60);
      } else if (engineId === 'window-gobo-shadow') {
        const wave = 0.5 + 0.5 * Math.cos((u * bands + nVal * 0.1) * Math.PI * 2);
        const lit = Math.pow(wave, 0.75 + softness * 0.95) * (0.45 + 0.55 * falloff);
        mixR = rgb1[0] + (rgbLight[0] - rgb1[0]) * lit;
        mixG = rgb1[1] + (rgbLight[1] - rgb1[1]) * lit;
        mixB = rgb1[2] + (rgbLight[2] - rgb1[2]) * lit;
        alpha = Math.round(140 + keyPower * 80);
      } else if (engineId === 'silk-drape-backdrop') {
        const foldH = (qx: number, qy: number) =>
          Math.sin(qx * (2.2 + freq * 1.1) + Math.sin(qy * 2.2) * (1.1 + warpAmp * 2)) +
          0.55 * Math.sin(qx * 1.4 - qy * 2.1);
        const hC = foldH(u, v);
        const hX = foldH(u + 0.01, v);
        const spec = Math.pow(Math.max(0, 0.5 + (hC - hX) * 16), 3.0) * (0.28 + keyPower * 0.42);
        const valley = Math.max(0, Math.min(1, hC * 0.35 + 0.5));
        mixR = Math.min(255, rgb1[0] + (rgb0[0] - rgb1[0]) * valley + rgbLight[0] * spec * 0.42);
        mixG = Math.min(255, rgb1[1] + (rgb0[1] - rgb1[1]) * valley + rgbLight[1] * spec * 0.42);
        mixB = Math.min(255, rgb1[2] + (rgb0[2] - rgb1[2]) * valley + rgbLight[2] * spec * 0.42);
        alpha = 195;
      } else if (engineId === 'arch-niche-glow') {
        const ax = x / gw - params.focalX;
        const ay = y / gh - params.focalY;
        const archW = 0.24 + (params.scale / 100) * 0.2;
        const dCircle = Math.hypot(ax, Math.max(0, -ay)) - archW;
        const sdf = ay < 0 ? dCircle : Math.max(Math.abs(ax) - archW, ay - 0.52);
        const archLit = Math.max(0, Math.min(1, 1 - (sdf + 0.06) / (0.18 + softness * 0.16)));
        mixR = rgb1[0] + (rgbLight[0] - rgb1[0]) * archLit;
        mixG = rgb1[1] + (rgbLight[1] - rgb1[1]) * archLit;
        mixB = rgb1[2] + (rgbLight[2] - rgb1[2]) * archLit;
        alpha = Math.round(130 + archLit * 95);
      } else if (engineId === 'duotone-prisma-wash') {
        alpha = 165;
      } else if (engineId === 'terrazzo-mineral-dust') {
        const strata = 0.5 + 0.5 * Math.sin(v * 9 + nVal * 3);
        mixR = rgb0[0] + (rgb2[0] - rgb0[0]) * strata;
        mixG = rgb0[1] + (rgb2[1] - rgb0[1]) * strata;
        mixB = rgb0[2] + (rgb2[2] - rgb0[2]) * strata;
        alpha = 165;
      } else if (engineId === 'editorial-paper-backdrop') {
        alpha = 72;
      }

      const idx = (y * gw + x) * 4;
      data[idx] = Math.round(mixR);
      data[idx + 1] = Math.round(mixG);
      data[idx + 2] = Math.round(mixB);
      data[idx + 3] = alpha;
    }
  }
  octx.putImageData(img, 0, 0);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(off, 0, 0, w, h);

  const keyRadius = diag * (0.5 + (params.scale / 100) * 0.34 + softness * 0.16);
  const keyGrad = ctx.createRadialGradient(
    params.focalX * w,
    params.focalY * h,
    0,
    params.focalX * w,
    params.focalY * h,
    keyRadius
  );
  keyGrad.addColorStop(0, hexToRgba(mixLab(c0, c3, 0.25), 0.16 + keyPower * 0.24));
  keyGrad.addColorStop(1, hexToRgba(c1, 0));
  ctx.fillStyle = keyGrad;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

function renderPaperFiberMicroDetail(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  params: BackgroundParams,
  rng: () => number,
  noiseSampler: MultiNoiseSampler
): void {
  if (params.engineId !== 'editorial-paper-backdrop') return;
  const [, , c2, c3] = params.colors;
  const diag = Math.hypot(w, h);
  const rad = (params.angleDeg * Math.PI) / 180;
  const fiberCount = 420 + Math.floor(((params.complexity + params.grain) / 200) * 950);

  ctx.save();
  ctx.lineWidth = Math.max(0.6, diag * 0.00045);
  for (let i = 0; i < fiberCount; i++) {
    const fx = rng() * w;
    const fy = rng() * h;
    const len = diag * (0.004 + rng() * 0.011);
    const nAng = rad + noiseSampler.simplex((fx / w) * 3, (fy / h) * 3) * 0.35;
    const ang = i % 3 === 0 ? nAng + Math.PI * 0.5 : nAng;
    ctx.strokeStyle = i % 2 === 0 ? hexToRgba(c2, 0.042) : hexToRgba(c3, 0.036);
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + Math.cos(ang) * len, fy + Math.sin(ang) * len);
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Returns true if GPU shader handled film grain + TPDF dithering directly.
 */
export function renderBackdropEngine(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  params: BackgroundParams,
  rng: () => number,
  noiseSampler: MultiNoiseSampler
): boolean {
  const renderedViaGl = tryRenderBackdropWithWebGL(ctx, w, h, params);
  if (!renderedViaGl) {
    renderBackdropCanvasFallback(ctx, w, h, params, noiseSampler);
  }

  renderPaperFiberMicroDetail(ctx, w, h, params, rng, noiseSampler);
  renderOptionalFeatheredSurface(ctx, w, h, params);
  return renderedViaGl;
}
