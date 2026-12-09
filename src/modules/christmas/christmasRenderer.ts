import chroma from 'chroma-js';
import { MultiNoiseSampler } from '../../engine/noiseFields';
import { BackgroundParams, ChristmasEngineId } from '../../engine/types';

function hexToRgb(hex: string): [number, number, number] {
  try {
    const [r, g, b] = chroma(hex).rgb();
    return [r, g, b];
  } catch {
    return [24, 34, 42];
  }
}

function hexToRgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${Math.max(0, Math.min(1, alpha)).toFixed(3)})`;
}

function mixColors(hexA: string, hexB: string, t: number): string {
  try {
    return chroma.mix(hexA, hexB, Math.max(0, Math.min(1, t)), 'lab').hex();
  } catch {
    return hexA;
  }
}

function getLuminance(hex: string): number {
  try {
    return chroma(hex).luminance();
  } catch {
    return 0.2;
  }
}

/**
 * 50mm f/1.4 Optical Bokeh Disc:
 * Smooth bright spherical aberration rim + soft Gaussian core + airy outer feather.
 */
function drawOpticalBokehDisc(
  ctx: CanvasRenderingContext2D,
  bx: number,
  by: number,
  r: number,
  color: string,
  highlightColor: string,
  alpha: number,
  isHexagonal = false
): void {
  const grad = ctx.createRadialGradient(
    bx - r * 0.14,
    by - r * 0.14,
    r * 0.05,
    bx,
    by,
    r
  );
  grad.addColorStop(0, hexToRgba(highlightColor, alpha * 0.65));
  grad.addColorStop(0.52, hexToRgba(color, alpha * 0.42));
  grad.addColorStop(0.78, hexToRgba(color, alpha * 0.72));
  grad.addColorStop(0.9, hexToRgba(highlightColor, alpha * 1.15));
  grad.addColorStop(0.97, hexToRgba(color, alpha * 0.28));
  grad.addColorStop(1, hexToRgba(color, 0));

  ctx.save();
  ctx.fillStyle = grad;
  if (isHexagonal) {
    ctx.translate(bx, by);
    ctx.beginPath();
    for (let s = 0; s < 6; s++) {
      const a = (s * Math.PI) / 3;
      const vx = Math.cos(a) * r;
      const vy = Math.sin(a) * r;
      if (s === 0) ctx.moveTo(vx, vy);
      else ctx.lineTo(vx, vy);
    }
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(bx, by, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Renders an authentic jagged arctic conifer/spruce forest treeline silhouette
 * (irregular clustered pine spires of varied heights—never a regular sine sawtooth).
 */
function renderOrganicConiferTreeline(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  baseYRatio: number,
  col: string,
  rng: () => number,
  noiseSampler: MultiNoiseSampler,
  treeCount = 46,
  heightFactor = 1.0
): void {
  ctx.save();
  ctx.fillStyle = col;

  // Gentle underlying hill base
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let s = 0; s <= 100; s++) {
    const u = s / 100;
    const hill = noiseSampler.simplex(u * 2.8, baseYRatio * 7.1) * h * 0.022;
    ctx.lineTo(u * w, h * (baseYRatio + 0.02) + hill);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  ctx.fill();

  // Overlapping organic spruce/pine silhouettes
  for (let i = 0; i < treeCount; i++) {
    const u = (i + rng() * 0.82) / treeCount;
    const tx = u * w;
    const hill = noiseSampler.simplex(u * 2.8, baseYRatio * 7.1) * h * 0.022;
    const groundY = h * (baseYRatio + 0.028) + hill;
    const th = h * (0.048 + Math.pow(rng(), 1.35) * 0.075) * heightFactor;
    const tw = th * (0.28 + rng() * 0.16);
    const tipY = groundY - th;

    ctx.beginPath();
    ctx.moveTo(tx, tipY);
    const tiers = 4;
    for (let t = 1; t <= tiers; t++) {
      const f = t / tiers;
      const tierY = tipY + th * f;
      const spread = tw * (0.35 + f * 0.72) * (0.85 + rng() * 0.3);
      ctx.lineTo(tx + spread * 0.78, tierY - th * 0.07);
      ctx.lineTo(tx + spread, tierY);
      if (t < tiers) {
        ctx.lineTo(tx + spread * 0.45, tierY + th * 0.02);
      }
    }
    ctx.lineTo(tx + tw * 0.85, h);
    ctx.lineTo(tx - tw * 0.85, h);
    for (let t = tiers; t >= 1; t--) {
      const f = t / tiers;
      const tierY = tipY + th * f;
      const spread = tw * (0.35 + f * 0.72) * (0.85 + rng() * 0.3);
      if (t < tiers) {
        ctx.lineTo(tx - spread * 0.45, tierY + th * 0.02);
      }
      ctx.lineTo(tx - spread, tierY);
      ctx.lineTo(tx - spread * 0.78, tierY - th * 0.07);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/**
 * Soft out-of-focus foreground evergreen pine needle framing silhouette (Rule of Thirds anchor).
 */
function drawOutOfFocusPineFraming(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  baseColor: string,
  tipColor: string,
  rng: () => number,
  variant: number
): void {
  const clusterSide = variant % 3; // 0: bottom-left & right corner, 1: upper-corner drape, 2: subtle lower frame
  const diag = Math.hypot(w, h);
  const boughCount = clusterSide === 2 ? 3 : 4;

  ctx.save();
  for (let b = 0; b < boughCount; b++) {
    const fromRight = clusterSide === 0 ? b % 2 === 1 : clusterSide === 1 && b % 2 === 1;
    const originX = fromRight ? w * (0.86 + rng() * 0.18) : w * (-0.04 + rng() * 0.18);
    const originY = clusterSide === 1 ? h * (0.04 + rng() * 0.22) : h * (0.82 + rng() * 0.2);
    const dirAngle = fromRight
      ? clusterSide === 1
        ? Math.PI * 0.78 + rng() * 0.22
        : -Math.PI * 0.78 - rng() * 0.2
      : clusterSide === 1
        ? Math.PI * 0.22 - rng() * 0.2
        : -Math.PI * 0.22 + rng() * 0.2;
    const len = diag * (0.22 + rng() * 0.14);
    const endX = originX + Math.cos(dirAngle) * len;
    const endY = originY + Math.sin(dirAngle) * len;

    const stemGrad = ctx.createLinearGradient(originX, originY, endX, endY);
    stemGrad.addColorStop(0, hexToRgba(baseColor, 0.72));
    stemGrad.addColorStop(1, hexToRgba(tipColor, 0.22));
    ctx.strokeStyle = stemGrad;
    ctx.lineWidth = Math.max(2, diag * 0.0045);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.lineTo(endX, endY);
    ctx.stroke();

    const needles = 32;
    for (let n = 0; n < needles; n++) {
      const t = n / needles;
      const sx = originX + (endX - originX) * t;
      const sy = originY + (endY - originY) * t;
      const nLen = diag * (0.032 + (1 - t * 0.55) * 0.036);
      const side = n % 2 === 0 ? 1 : -1;
      const na = dirAngle + side * (0.58 + rng() * 0.24);
      const nx = sx + Math.cos(na) * nLen;
      const ny = sy + Math.sin(na) * nLen;
      ctx.strokeStyle = hexToRgba(t > 0.68 ? tipColor : baseColor, 0.16 + (1 - t) * 0.22);
      ctx.lineWidth = Math.max(1.4, diag * 0.0038);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(nx, ny);
      ctx.stroke();
    }
  }
  ctx.restore();
}

/**
 * 4-Plane Photographic Snowfall Renderer:
 *   Plane 0: Fine atmospheric distant snow dust
 *   Plane 1: Organic multi-lobe snow grains (zero geometric stick-figure stars)
 *   Plane 2: Wind-sheared motion-blurred falling snow streaks
 *   Plane 3: Creamy foreground lens-defocus snow blobs
 */
function renderLayeredSnowfall(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  params: BackgroundParams,
  rng: () => number,
  noiseSampler: MultiNoiseSampler,
  densityBoost = 1.0
): void {
  const diag = Math.hypot(w, h);
  const snow = params.snowfall;
  const effectiveDensity = Math.min(100, snow.density * densityBoost);
  const totalFlakes = Math.round(180 + (effectiveDensity / 100) * 860);

  const isBrightBg = getLuminance(params.colors[0]) > 0.52;
  const snowCore = isBrightBg ? '#FFFFFF' : (getLuminance(params.colors[3]) > 0.48 ? params.colors[3] : '#F4F7FA');
  const coolRim = mixColors(snowCore, '#DCEAF8', 0.35);

  const windRad = (snow.windTiltDeg * Math.PI) / 180;
  const minR = (snow.sizeMin / 1000) * diag;
  const maxR = (snow.sizeMax / 1000) * diag;
  const blurFactor = snow.depthBlur / 100;
  const turbStrength = snow.turbulence / 100;
  const streakScale =
    params.engineId === 'heavy-blizzard-snow'
      ? 2.4 + Math.abs(snow.windTiltDeg) * 0.04
      : 1.15 + Math.abs(snow.windTiltDeg) * 0.025;

  const flakes = Array.from({ length: totalFlakes }, () => {
    const rawZ = rng();
    const z =
      snow.layerDistribution === 'foreground-heavy'
        ? Math.pow(rawZ, 0.7)
        : snow.layerDistribution === 'distant-drift'
          ? Math.pow(rawZ, 1.48)
          : rawZ;
    return {
      x: rng() * w,
      y: rng() * h,
      z,
      jitter: rng(),
      lobeJitter: rng(),
    };
  }).sort((a, b) => a.z - b.z);

  for (const flake of flakes) {
    const [curlX, curlY] = noiseSampler.sampleCurlDrift(
      (flake.x / w) * 2.3 * params.frequency,
      (flake.y / h) * 2.3 * params.frequency,
      params.noiseModel
    );
    const px = flake.x + curlX * w * 0.032 * turbStrength;
    const py = flake.y + curlY * h * 0.024 * turbStrength;
    const localCurlTilt = curlX * 0.55 * turbStrength;

    // Far micro-dust specs
    if (flake.z < 0.32) {
      const dustR = Math.max(0.65, minR * (0.42 + flake.z * 1.15));
      const dustAlpha = (0.14 + flake.z * 0.65) * (isBrightBg ? 0.85 : 0.72);
      ctx.fillStyle = hexToRgba(coolRim, dustAlpha);
      ctx.beginPath();
      ctx.arc(px, py, dustR, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }

    const r = minR + Math.pow(flake.z, 1.48) * (maxR - minR);
    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(windRad * (0.55 + flake.z * 0.65) + localCurlTilt);

    if (flake.z > 0.84 && blurFactor > 0.12) {
      // Plane 3: Creamy Foreground Lens-Defocus Snow Blobs
      const defocusR = r * (1.7 + blurFactor * 1.6);
      const alpha = (0.06 + (1 - flake.z) * 0.75) * (0.45 + flake.jitter * 0.45);
      const grad = ctx.createRadialGradient(0, 0, defocusR * 0.12, 0, 0, defocusR);
      grad.addColorStop(0, hexToRgba(snowCore, alpha * 0.8));
      grad.addColorStop(0.62, hexToRgba(coolRim, alpha * 0.42));
      grad.addColorStop(1, hexToRgba(snowCore, 0));
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.ellipse(0, 0, defocusR * 0.88, defocusR * (1 + Math.abs(snow.windTiltDeg) * 0.008), 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (flake.jitter > 0.74 && (Math.abs(snow.windTiltDeg) > 10 || params.engineId === 'heavy-blizzard-snow')) {
      // Plane 2: Wind-Sheared Photographic Motion Streaks
      const lenY = r * streakScale * (0.9 + flake.lobeJitter * 0.8);
      const lenX = Math.max(0.7, r * 0.48);
      const alpha = 0.28 + flake.lobeJitter * 0.42;
      const streakGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, Math.max(lenX, lenY));
      streakGrad.addColorStop(0, hexToRgba(snowCore, alpha));
      streakGrad.addColorStop(0.55, hexToRgba(coolRim, alpha * 0.55));
      streakGrad.addColorStop(1, hexToRgba(snowCore, 0));
      ctx.fillStyle = streakGrad;
      ctx.beginPath();
      ctx.ellipse(0, 0, lenX, lenY, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Plane 1: Natural Clumped Midground Snow Grain (2 soft asymmetric micro-puffs)
      const alpha = 0.42 + flake.jitter * 0.46;
      const lobes = flake.lobeJitter > 0.45 ? 2 : 1;
      for (let l = 0; l < lobes; l++) {
        const ox = l === 0 ? 0 : (flake.lobeJitter - 0.5) * r * 0.7;
        const oy = l === 0 ? 0 : (flake.jitter - 0.5) * r * 0.6;
        const lr = l === 0 ? r : r * 0.72;
        const g = ctx.createRadialGradient(ox, oy, 0, ox, oy, lr);
        g.addColorStop(0, hexToRgba(snowCore, alpha));
        g.addColorStop(0.65, hexToRgba(coolRim, alpha * 0.65));
        g.addColorStop(1, hexToRgba(snowCore, 0));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(ox, oy, lr * 0.94, lr * (1 + Math.abs(snow.windTiltDeg) * 0.004), 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }
}

function renderAtmosphericNoiseMist(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  params: BackgroundParams,
  noiseSampler: MultiNoiseSampler,
  strength = 1.0
): void {
  const gw = Math.min(220, Math.max(100, Math.round(w / 10)));
  const gh = Math.max(72, Math.round((gw * h) / w));
  const off = document.createElement('canvas');
  off.width = gw;
  off.height = gh;
  const octx = off.getContext('2d');
  if (!octx) return;

  const img = octx.createImageData(gw, gh);
  const data = img.data;
  const [r, g, b] = hexToRgb(mixColors(params.colors[1], params.colors[2], 0.45));
  const freq = 1.0 + params.frequency * 1.1;
  const warpAmp = (params.warpStrength / 100) * 0.45;
  const maxAlpha = Math.round((26 + (params.complexity / 100) * 34) * strength);

  for (let y = 0; y < gh; y++) {
    const ny = y / gh - 0.5;
    for (let x = 0; x < gw; x++) {
      const nx = x / gw - 0.5;
      const wOff = noiseSampler.simplex(nx * 1.8, ny * 1.8) * warpAmp;
      const n = noiseSampler.sampleFbm(params.noiseModel, nx * freq + wOff, ny * freq - wOff, 3);
      const v = Math.max(0, Math.min(1, n * 0.5 + 0.5));
      const idx = (y * gw + x) * 4;
      data[idx] = r;
      data[idx + 1] = g;
      data[idx + 2] = b;
      data[idx + 3] = Math.round(v * maxAlpha);
    }
  }
  octx.putImageData(img, 0, 0);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(off, 0, 0, w, h);
  ctx.restore();
}

function renderFestiveBokehSnow(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  params: BackgroundParams,
  rng: () => number,
  noiseSampler: MultiNoiseSampler
): void {
  const [c0, c1, c2, c3] = params.colors;
  const diag = Math.hypot(w, h);
  const rad = (params.angleDeg * Math.PI) / 180;
  const sub = params.variationVariant % 4;

  // Deep dramatic DSLR low-light background gradient
  const deepBase = getLuminance(c0) > 0.25 ? mixColors(c0, '#0C1418', 0.65) : c0;
  const deepMid = getLuminance(c1) > 0.35 ? mixColors(c1, '#142228', 0.5) : c1;
  const warmAccent = mixColors(c2, '#E6B25E', 0.42);
  const brightWarm = mixColors(c3, '#FFF0CA', 0.45);

  const bg = ctx.createLinearGradient(
    w * 0.5 - Math.cos(rad) * w * 0.5,
    0,
    w * 0.5 + Math.cos(rad) * w * 0.5,
    h
  );
  bg.addColorStop(0, deepBase);
  bg.addColorStop(0.55, mixColors(deepBase, deepMid, 0.7));
  bg.addColorStop(1, deepMid);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  renderAtmosphericNoiseMist(ctx, w, h, params, noiseSampler, 0.85);

  // Primary & secondary shallow DoF warm bloom
  const glowIntensity = params.snowfall.ambientGlow / 100;
  for (let i = 0; i < 3; i++) {
    const gx = (i === 0 ? params.focalX : rng()) * w;
    const gy = (i === 0 ? params.focalY : rng()) * h;
    const gr = diag * (0.28 + rng() * 0.25);
    const glow = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
    const gCol = i % 2 === 0 ? warmAccent : c2;
    glow.addColorStop(0, hexToRgba(gCol, 0.24 * glowIntensity));
    glow.addColorStop(1, hexToRgba(gCol, 0));
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  // Soft blurred pine framing corner for depth when variant triggers
  if (sub === 0 || sub === 3) {
    drawOutOfFocusPineFraming(ctx, w, h, deepBase, deepMid, rng, params.variationVariant);
  }

  // Cascading catenary fairy-light garlands + 50mm f/1.4 optical bokeh discs
  const orbCount = 26 + Math.floor((params.complexity / 100) * 48 * (0.45 + glowIntensity * 0.65));
  const bokehPalette = [warmAccent, brightWarm, c2, mixColors(c2, '#E07A5F', 0.35)];

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < orbCount; i++) {
    let bx = rng() * w;
    let by = rng() * h;
    const t = i / orbCount;
    if (sub === 1) {
      // Sweeping garland catenary arcs
      bx = t * w + (rng() - 0.5) * w * 0.14;
      by = h * (0.16 + 0.56 * Math.pow(t, 1.15)) + Math.sin(t * Math.PI * 2 + rad) * h * 0.16 + (rng() - 0.5) * h * 0.12;
    } else if (sub === 2) {
      // Cluster cascade around focal center leaving clean edges
      const a = rng() * Math.PI * 2;
      const dist = Math.pow(rng(), 0.72) * diag * 0.42;
      bx = params.focalX * w + Math.cos(a) * dist;
      by = params.focalY * h + Math.sin(a) * dist;
    }

    const r = diag * (0.012 + Math.pow(rng(), 1.65) * (0.048 + (params.scale / 100) * 0.055));
    const col = bokehPalette[Math.floor(rng() * bokehPalette.length)];
    const alpha = (0.07 + rng() * 0.22) * (0.35 + glowIntensity * 0.75);
    drawOpticalBokehDisc(ctx, bx, by, r, col, brightWarm, alpha, false);
  }
  ctx.restore();

  renderLayeredSnowfall(ctx, w, h, params, rng, noiseSampler, 1.0);
}

function renderEvergreenFrostSnow(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  params: BackgroundParams,
  rng: () => number,
  noiseSampler: MultiNoiseSampler
): void {
  const [c0, c1, c2, c3] = params.colors;
  const diag = Math.hypot(w, h);
  const glowIntensity = params.snowfall.ambientGlow / 100;

  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, c0);
  sky.addColorStop(0.55, mixColors(c0, c1, 0.7));
  sky.addColorStop(1, mixColors(c1, c2, 0.35));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Soft moonlit atmospheric sky halo
  const moonGlow = ctx.createRadialGradient(
    params.focalX * w,
    params.focalY * h * 0.58,
    0,
    params.focalX * w,
    params.focalY * h * 0.58,
    diag * 0.58
  );
  moonGlow.addColorStop(0, hexToRgba(c3, 0.28 * glowIntensity));
  moonGlow.addColorStop(0.5, hexToRgba(c2, 0.16 * glowIntensity));
  moonGlow.addColorStop(1, hexToRgba(c0, 0));
  ctx.fillStyle = moonGlow;
  ctx.fillRect(0, 0, w, h);

  // Subtle twinkling night sky stars in upper 55%
  const starCount = 24 + Math.floor((params.complexity / 100) * 42);
  for (let i = 0; i < starCount; i++) {
    const sx = rng() * w;
    const sy = rng() * h * 0.55;
    const sr = Math.max(0.6, diag * (0.0005 + rng() * 0.001));
    ctx.fillStyle = hexToRgba(c3, 0.2 + rng() * 0.45);
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Layered misty mountain ridges with atmospheric valley fog + foreground conifer skyline
  const ridgeLayers = 3 + (params.variationVariant % 2);
  for (let r = 0; r < ridgeLayers; r++) {
    const depthFrac = r / (ridgeLayers - 1);
    const baseRatio = 0.62 + depthFrac * 0.19;
    const ridgeBaseCol = mixColors(c2, c0, 0.3 + depthFrac * 0.62);

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(0, h);
    const steps = 180;
    for (let s = 0; s <= steps; s++) {
      const u = s / steps;
      const x = u * w;
      const macro =
        noiseSampler.sampleFbm(params.noiseModel, u * (1.7 + params.frequency * 0.55) + r * 4.3, r * 2.1, 3) *
        h *
        (0.055 + (params.warpStrength / 100) * 0.035);
      const crag = noiseSampler.simplex(u * (9 + r * 4), r * 3.1) * h * 0.012;
      const y = h * baseRatio + macro + crag;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();

    const ridgeFill = ctx.createLinearGradient(0, h * (baseRatio - 0.1), 0, h);
    ridgeFill.addColorStop(0, hexToRgba(mixColors(ridgeBaseCol, c3, (1 - depthFrac) * 0.25), 0.55 + depthFrac * 0.35));
    ridgeFill.addColorStop(0.55, hexToRgba(ridgeBaseCol, 0.72 + depthFrac * 0.22));
    ridgeFill.addColorStop(1, hexToRgba(c0, 0.88));
    ctx.fillStyle = ridgeFill;
    ctx.fill();
    ctx.restore();

    if (r === ridgeLayers - 1) {
      renderOrganicConiferTreeline(
        ctx,
        w,
        h,
        baseRatio + 0.03,
        hexToRgba(c0, 0.94),
        rng,
        noiseSampler,
        38,
        0.72
      );
    }

    // Soft atmospheric valley mist between ridges
    const valleyFog = ctx.createLinearGradient(0, h * (baseRatio - 0.05), 0, h * (baseRatio + 0.14));
    valleyFog.addColorStop(0, hexToRgba(c3, 0));
    valleyFog.addColorStop(0.5, hexToRgba(mixColors(c2, c3, 0.45), 0.14 * (1 - depthFrac * 0.45)));
    valleyFog.addColorStop(1, hexToRgba(c0, 0));
    ctx.fillStyle = valleyFog;
    ctx.fillRect(0, h * (baseRatio - 0.05), w, h * 0.2);
  }

  // Gentle frosted corner glow
  const frostCorner = ctx.createRadialGradient(w * 0.5, h * 0.5, diag * 0.32, w * 0.5, h * 0.5, diag * 0.72);
  frostCorner.addColorStop(0, hexToRgba(c3, 0));
  frostCorner.addColorStop(1, hexToRgba(c3, 0.14 * (0.4 + glowIntensity * 0.6)));
  ctx.fillStyle = frostCorner;
  ctx.fillRect(0, 0, w, h);

  // Subtle calm night snowfall
  renderLayeredSnowfall(ctx, w, h, params, rng, noiseSampler, 0.78);
}

function renderHolidayOrnamentGlow(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  params: BackgroundParams,
  rng: () => number,
  noiseSampler: MultiNoiseSampler
): void {
  const [c0, c1, c2, c3] = params.colors;
  const diag = Math.hypot(w, h);
  const rad = (params.angleDeg * Math.PI) / 180;
  const glowIntensity = params.snowfall.ambientGlow / 100;

  const deepBase = getLuminance(c0) > 0.28 ? mixColors(c0, '#10141A', 0.6) : c0;
  const bg = ctx.createLinearGradient(
    w * 0.5 - Math.cos(rad) * w * 0.45,
    0,
    w * 0.5 + Math.cos(rad) * w * 0.45,
    h
  );
  bg.addColorStop(0, deepBase);
  bg.addColorStop(0.55, mixColors(deepBase, c1, 0.65));
  bg.addColorStop(1, mixColors(c1, c2, 0.25));
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  renderAtmosphericNoiseMist(ctx, w, h, params, noiseSampler, 0.8);

  const aura = ctx.createRadialGradient(
    params.focalX * w,
    params.focalY * h,
    0,
    params.focalX * w,
    params.focalY * h,
    diag * 0.62
  );
  aura.addColorStop(0, hexToRgba(c2, 0.32 * glowIntensity));
  aura.addColorStop(0.6, hexToRgba(c1, 0.14 * glowIntensity));
  aura.addColorStop(1, hexToRgba(deepBase, 0));
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, w, h);

  // Soft optical background bokeh behind hanging ornaments
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let b = 0; b < 18; b++) {
    const bx = rng() * w;
    const by = rng() * h;
    const br = diag * (0.018 + rng() * 0.042);
    drawOpticalBokehDisc(ctx, bx, by, br, c2, c3, (0.06 + rng() * 0.12) * glowIntensity, false);
  }
  ctx.restore();

  // 3D-shaded satin/glass hanging baubles with specular softbox reflection & gold cap
  const ornamentCount = 3 + Math.floor((params.complexity / 100) * 4);
  const archDrop = params.variationVariant % 2 === 0;
  for (let i = 0; i < ornamentCount; i++) {
    const frac = (i + 0.5) / ornamentCount;
    const ox = (0.12 + frac * 0.76 + (rng() - 0.5) * 0.08) * w;
    const oy = archDrop
      ? (0.22 + Math.sin(frac * Math.PI) * 0.26 + rng() * 0.08) * h
      : (0.2 + rng() * 0.4) * h;
    const r = diag * (0.03 + rng() * 0.032 * (0.65 + (params.scale / 100) * 0.55));
    const ornamentCol = i % 2 === 0 ? c2 : mixColors(c1, c2, 0.55);

    // Fine metallic hanging cord
    ctx.strokeStyle = hexToRgba(c3, 0.32);
    ctx.lineWidth = Math.max(0.8, diag * 0.00075);
    ctx.beginPath();
    ctx.moveTo(ox, 0);
    ctx.lineTo(ox, oy - r * 1.05);
    ctx.stroke();

    // Brushed gold/brass cap
    const capW = r * 0.34;
    const capH = r * 0.22;
    const capGrad = ctx.createLinearGradient(ox - capW * 0.5, oy - r - capH * 0.5, ox + capW * 0.5, oy - r);
    capGrad.addColorStop(0, mixColors(c2, '#D9B670', 0.65));
    capGrad.addColorStop(0.5, '#F6E7BE');
    capGrad.addColorStop(1, mixColors(c0, '#6E5229', 0.6));
    ctx.fillStyle = capGrad;
    ctx.fillRect(ox - capW * 0.5, oy - r - capH * 0.65, capW, capH);

    // 3D shaded sphere body
    const ballGrad = ctx.createRadialGradient(ox - r * 0.34, oy - r * 0.34, r * 0.06, ox, oy, r);
    ballGrad.addColorStop(0, hexToRgba(mixColors(ornamentCol, c3, 0.62), 0.92));
    ballGrad.addColorStop(0.35, hexToRgba(ornamentCol, 0.85));
    ballGrad.addColorStop(0.78, hexToRgba(mixColors(ornamentCol, deepBase, 0.65), 0.92));
    ballGrad.addColorStop(1, hexToRgba(c3, 0.38 * (0.5 + glowIntensity * 0.5)));
    ctx.fillStyle = ballGrad;
    ctx.beginPath();
    ctx.arc(ox, oy, r, 0, Math.PI * 2);
    ctx.fill();

    // Soft curved studio softbox specular reflection
    ctx.save();
    ctx.translate(ox - r * 0.32, oy - r * 0.34);
    ctx.rotate(-0.62);
    const specGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, r * 0.32);
    specGrad.addColorStop(0, hexToRgba('#FFFFFF', 0.62 * (0.4 + glowIntensity * 0.6)));
    specGrad.addColorStop(0.55, hexToRgba(c3, 0.22));
    specGrad.addColorStop(1, hexToRgba(c3, 0));
    ctx.fillStyle = specGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 0.32, r * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Feathered optical 4-ray diffraction star glints (zero hard lines)
  const glintCount = 6 + Math.floor((params.complexity / 100) * 10);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let g = 0; g < glintCount; g++) {
    const sx = rng() * w;
    const sy = rng() * h * 0.78;
    const sr = diag * (0.01 + rng() * 0.018);
    const core = ctx.createRadialGradient(sx, sy, 0, sx, sy, sr * 0.35);
    core.addColorStop(0, hexToRgba('#FFFFFF', 0.65 * glowIntensity));
    core.addColorStop(1, hexToRgba(c3, 0));
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(sx, sy, sr * 0.35, 0, Math.PI * 2);
    ctx.fill();

    const rayH = ctx.createLinearGradient(sx - sr, sy, sx + sr, sy);
    rayH.addColorStop(0, hexToRgba(c3, 0));
    rayH.addColorStop(0.5, hexToRgba('#FFFFFF', 0.45 * glowIntensity));
    rayH.addColorStop(1, hexToRgba(c3, 0));
    ctx.fillStyle = rayH;
    ctx.fillRect(sx - sr, sy - Math.max(0.5, diag * 0.0005), sr * 2, Math.max(1, diag * 0.001));

    const rayV = ctx.createLinearGradient(sx, sy - sr, sx, sy + sr);
    rayV.addColorStop(0, hexToRgba(c3, 0));
    rayV.addColorStop(0.5, hexToRgba('#FFFFFF', 0.45 * glowIntensity));
    rayV.addColorStop(1, hexToRgba(c3, 0));
    ctx.fillStyle = rayV;
    ctx.fillRect(sx - Math.max(0.5, diag * 0.0005), sy - sr, Math.max(1, diag * 0.001), sr * 2);
  }
  ctx.restore();

  renderLayeredSnowfall(ctx, w, h, params, rng, noiseSampler, 0.9);
}

function renderAuroraWinterSnow(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  params: BackgroundParams,
  rng: () => number,
  noiseSampler: MultiNoiseSampler
): void {
  const [c0, c1, c2, c3] = params.colors;
  const diag = Math.hypot(w, h);
  const glowIntensity = params.snowfall.ambientGlow / 100;

  // Deep arctic night gradient (never pale washed sky)
  const nightSky = getLuminance(c0) > 0.25 ? mixColors(c0, '#07141C', 0.72) : c0;
  const horizonSky = getLuminance(c1) > 0.32 ? mixColors(c1, '#0E2D35', 0.58) : c1;
  // Keep aurora vibrant emerald/cyan/violet without muddying when red/warm swatches are active
  const [okH] = (() => {
    try {
      const ok = chroma(c2).oklch();
      return [Number.isFinite(ok[2]) ? ok[2] : 160];
    } catch {
      return [160];
    }
  })();
  const isWarmHue = okH < 95 || okH > 320;
  const auroraColA = isWarmHue ? '#37D49A' : mixColors(c2, '#3FE0A5', 0.52);
  const auroraColB = isWarmHue ? '#88F2D6' : mixColors(c3, '#8CF5DC', 0.45);

  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, nightSky);
  sky.addColorStop(0.68, mixColors(nightSky, horizonSky, 0.72));
  sky.addColorStop(1, horizonSky);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Continuous pixel-evaluated offscreen Aurora Curtain (sweeping curved polar ribbon, zero bar banding)
  const aw = 240;
  const ah = 135;
  const off = document.createElement('canvas');
  off.width = aw;
  off.height = ah;
  const octx = off.getContext('2d');
  if (octx) {
    const img = octx.createImageData(aw, ah);
    const data = img.data;
    const rgbA = hexToRgb(auroraColA);
    const rgbB = hexToRgb(auroraColB);
    const ribbonCount = 2 + (params.variationVariant % 2);
    const warpAmp = 0.09 + (params.warpStrength / 100) * 0.16;
    const varShift = (params.variationVariant % 8) * 0.75;
    const arcTilt = Math.cos((params.angleDeg * Math.PI) / 180) * 0.16;

    for (let y = 0; y < ah; y++) {
      const v = y / ah;
      for (let x = 0; x < aw; x++) {
        const u = x / aw;
        let energyA = 0;
        let energyB = 0;

        for (let r = 0; r < ribbonCount; r++) {
          const arcCurve = Math.sin(u * Math.PI + r * 0.65) * -0.14 + (u - 0.5) * arcTilt;
          const baseCenter = 0.34 + r * 0.16 + arcCurve;
          const wave = noiseSampler.sampleFbm(
            params.noiseModel,
            u * (1.7 + params.frequency * 0.85) + varShift + r * 3.1,
            r * 2.4 + 0.5,
            3
          );
          const ribbonY = baseCenter + wave * warpAmp;
          const distFromCurtain = v - ribbonY;

          // Asymmetric upward ray fade (luminous lower curtain edge + tall feathered rays above)
          const verticalProfile =
            distFromCurtain > 0
              ? Math.exp(-Math.pow(distFromCurtain / 0.035, 2))
              : Math.exp(-Math.pow(distFromCurtain / (0.18 + (params.scale / 100) * 0.14), 2));

          const rayShimmers =
            0.52 +
            0.48 *
              noiseSampler.simplex(
                u * (10 + params.complexity * 0.12) + r * 5.2,
                v * 1.2 + wave * 1.6
              );
          const edgeTaper = Math.sin(Math.min(1, Math.max(0, u)) * Math.PI);
          const intensity = verticalProfile * rayShimmers * (0.45 + 0.55 * edgeTaper);

          if (r % 2 === 0) energyA += intensity;
          else energyB += intensity;
        }

        const tot = Math.min(1, (energyA + energyB) * (0.5 + glowIntensity * 0.65));
        const mixRatio = energyA + energyB > 0.001 ? energyB / (energyA + energyB) : 0;
        const idx = (y * aw + x) * 4;
        data[idx] = Math.round(rgbA[0] + (rgbB[0] - rgbA[0]) * mixRatio);
        data[idx + 1] = Math.round(rgbA[1] + (rgbB[1] - rgbA[1]) * mixRatio);
        data[idx + 2] = Math.round(rgbA[2] + (rgbB[2] - rgbA[2]) * mixRatio);
        data[idx + 3] = Math.round(tot * 225);
      }
    }
    octx.putImageData(img, 0, 0);

    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(off, 0, 0, w, h);
    ctx.restore();
  }

  // Crisp subtle winter starlight dots
  const starCount = 45 + Math.floor((params.complexity / 100) * 70);
  for (let i = 0; i < starCount; i++) {
    const sx = rng() * w;
    const sy = rng() * h * 0.72;
    const sr = Math.max(0.55, diag * (0.0005 + rng() * 0.0011));
    ctx.fillStyle = hexToRgba(c3, 0.25 + rng() * 0.55);
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Authentic variable-height conifer pine forest silhouette anchoring the bottom 14%
  renderOrganicConiferTreeline(ctx, w, h, 0.87, hexToRgba(nightSky, 0.96), rng, noiseSampler, 48, 1.0);

  renderLayeredSnowfall(ctx, w, h, params, rng, noiseSampler, 0.85);
}

function renderCozyHearthBokeh(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  params: BackgroundParams,
  rng: () => number,
  noiseSampler: MultiNoiseSampler
): void {
  const [c0, c1, c2, c3] = params.colors;
  const diag = Math.hypot(w, h);
  const glowIntensity = params.snowfall.ambientGlow / 100;

  const deepEdge = getLuminance(c0) > 0.26 ? mixColors(c0, '#18100A', 0.62) : c0;
  const warmHeart = mixColors(c1, c2, 0.42);
  const goldLight = mixColors(c2, '#E5B262', 0.45);
  const ivoryCore = mixColors(c3, '#FFF2D6', 0.4);

  const baseGrad = ctx.createRadialGradient(
    params.focalX * w,
    params.focalY * h,
    0,
    params.focalX * w,
    params.focalY * h,
    diag * 0.82
  );
  baseGrad.addColorStop(0, warmHeart);
  baseGrad.addColorStop(0.5, c1);
  baseGrad.addColorStop(1, deepEdge);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  renderAtmosphericNoiseMist(ctx, w, h, params, noiseSampler, 0.75);

  // Overlapping optical candle bokeh spheres + glowing golden dust
  const ringCount = 18 + Math.floor((params.complexity / 100) * 32);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < ringCount; i++) {
    const rx = rng() * w;
    const ry = rng() * h;
    const r = diag * (0.02 + Math.pow(rng(), 1.4) * 0.08 * (0.5 + (params.scale / 100) * 0.55));
    const col = i % 2 === 0 ? goldLight : c2;
    const alpha = (0.07 + rng() * 0.18) * (0.4 + glowIntensity * 0.65);
    drawOpticalBokehDisc(ctx, rx, ry, r, col, ivoryCore, alpha, false);
  }
  ctx.restore();

  renderLayeredSnowfall(ctx, w, h, params, rng, noiseSampler, 0.9);
}

function renderFrostedPineCanopy(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  params: BackgroundParams,
  rng: () => number,
  noiseSampler: MultiNoiseSampler
): void {
  const [c0, c1, c2, c3] = params.colors;
  const diag = Math.hypot(w, h);
  const rad = (params.angleDeg * Math.PI) / 180;
  const glowIntensity = params.snowfall.ambientGlow / 100;

  const grad = ctx.createLinearGradient(
    w * 0.5 - Math.cos(rad) * w * 0.5,
    0,
    w * 0.5 + Math.cos(rad) * w * 0.5,
    h
  );
  grad.addColorStop(0, c0);
  grad.addColorStop(0.55, mixColors(c0, c1, 0.72));
  grad.addColorStop(1, mixColors(c1, c2, 0.35));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  renderAtmosphericNoiseMist(ctx, w, h, params, noiseSampler, 0.85);

  // Subtle out-of-focus frosted pine framing
  drawOutOfFocusPineFraming(ctx, w, h, c0, c2, rng, params.variationVariant);

  // Soft Optical 6-Blade Hexagonal Aperture Bokeh (zero harsh wireframe outlines)
  const hexCount = 16 + Math.floor((params.complexity / 100) * 32);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < hexCount; i++) {
    const hx = rng() * w;
    const hy = rng() * h;
    const r = diag * (0.016 + Math.pow(rng(), 1.5) * 0.055 * (0.5 + (params.scale / 100) * 0.55));
    const col = i % 3 === 0 ? c3 : c2;
    const alpha = (0.06 + rng() * 0.16) * (0.35 + glowIntensity * 0.7);

    ctx.save();
    ctx.translate(hx, hy);
    ctx.rotate((params.angleDeg * Math.PI) / 180 + rng() * 0.4);
    drawOpticalBokehDisc(ctx, 0, 0, r, col, c3, alpha, true);
    ctx.restore();
  }
  ctx.restore();

  renderLayeredSnowfall(ctx, w, h, params, rng, noiseSampler, 1.0);
}

function renderSoftFrostDaylight(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  params: BackgroundParams,
  rng: () => number,
  noiseSampler: MultiNoiseSampler
): void {
  const [c0, c1, c2, c3] = params.colors;
  const diag = Math.hypot(w, h);
  const glowIntensity = params.snowfall.ambientGlow / 100;

  // Ensure airy luminous Nordic daylight sky tones
  const skyLight = getLuminance(c0) < 0.65 ? mixColors(c0, '#EBF1F6', 0.72) : c0;
  const skyMid = getLuminance(c1) < 0.45 ? mixColors(c1, '#CBD9E6', 0.62) : c1;
  const frostTint = mixColors(c2, '#8CA4B8', 0.45);

  const sky = ctx.createLinearGradient(0, 0, w * 0.15, h);
  sky.addColorStop(0, skyLight);
  sky.addColorStop(0.55, skyMid);
  sky.addColorStop(1, mixColors(skyMid, frostTint, 0.35));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Diffused backlit winter sun haze
  const sunGlow = ctx.createRadialGradient(
    params.focalX * w,
    params.focalY * h * 0.72,
    0,
    params.focalX * w,
    params.focalY * h * 0.72,
    diag * 0.65
  );
  sunGlow.addColorStop(0, hexToRgba('#FFFFFF', 0.42 * (0.4 + glowIntensity * 0.6)));
  sunGlow.addColorStop(0.55, hexToRgba(skyLight, 0.22));
  sunGlow.addColorStop(1, hexToRgba(skyMid, 0));
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, w, h);

  // Soft frosted perimeter vignette + silver daylight bokeh discs
  renderAtmosphericNoiseMist(ctx, w, h, params, noiseSampler, 0.55);

  ctx.save();
  ctx.globalCompositeOperation = 'screen';
  for (let i = 0; i < 20; i++) {
    const bx = rng() * w;
    const by = rng() * h;
    const br = diag * (0.014 + Math.pow(rng(), 1.6) * 0.052);
    drawOpticalBokehDisc(ctx, bx, by, br, '#FFFFFF', skyLight, 0.08 + rng() * 0.14, false);
  }
  ctx.restore();

  // Subtle corner frost haze
  const cornerFrost = ctx.createRadialGradient(w * 0.5, h * 0.5, diag * 0.32, w * 0.5, h * 0.5, diag * 0.74);
  cornerFrost.addColorStop(0, hexToRgba('#FFFFFF', 0));
  cornerFrost.addColorStop(1, hexToRgba(c3, 0.12));
  ctx.fillStyle = cornerFrost;
  ctx.fillRect(0, 0, w, h);

  renderLayeredSnowfall(ctx, w, h, params, rng, noiseSampler, 0.95);
}

function renderHeavyBlizzardSnow(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  params: BackgroundParams,
  rng: () => number,
  noiseSampler: MultiNoiseSampler
): void {
  const [c0, c1, c2, c3] = params.colors;
  const diag = Math.hypot(w, h);
  const rad = (params.angleDeg * Math.PI) / 180;

  const sky = ctx.createLinearGradient(
    w * 0.5 - Math.cos(rad) * w * 0.5,
    0,
    w * 0.5 + Math.cos(rad) * w * 0.5,
    h
  );
  sky.addColorStop(0, c0);
  sky.addColorStop(0.55, mixColors(c0, c1, 0.75));
  sky.addColorStop(1, mixColors(c1, c2, 0.45));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Turbulent wind-driven storm clouds
  renderAtmosphericNoiseMist(ctx, w, h, params, noiseSampler, 1.35);

  // Swirling volumetric storm light shafts
  const stormShaft = ctx.createRadialGradient(
    params.focalX * w,
    params.focalY * h,
    0,
    params.focalX * w,
    params.focalY * h,
    diag * 0.68
  );
  stormShaft.addColorStop(0, hexToRgba(c3, 0.24));
  stormShaft.addColorStop(0.6, hexToRgba(c2, 0.12));
  stormShaft.addColorStop(1, hexToRgba(c0, 0));
  ctx.fillStyle = stormShaft;
  ctx.fillRect(0, 0, w, h);

  // High-density multi-plane blizzard snowfall + strong wind motion streaks
  renderLayeredSnowfall(ctx, w, h, params, rng, noiseSampler, 1.45);
}

export function renderChristmasEngine(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  params: BackgroundParams,
  rng: () => number,
  noiseSampler: MultiNoiseSampler
): void {
  const engineId = params.engineId as ChristmasEngineId;

  switch (engineId) {
    case 'festive-bokeh-snow':
      renderFestiveBokehSnow(ctx, w, h, params, rng, noiseSampler);
      break;
    case 'evergreen-frost-snow':
      renderEvergreenFrostSnow(ctx, w, h, params, rng, noiseSampler);
      break;
    case 'holiday-ornament-glow':
      renderHolidayOrnamentGlow(ctx, w, h, params, rng, noiseSampler);
      break;
    case 'aurora-winter-snow':
      renderAuroraWinterSnow(ctx, w, h, params, rng, noiseSampler);
      break;
    case 'cozy-hearth-bokeh':
      renderCozyHearthBokeh(ctx, w, h, params, rng, noiseSampler);
      break;
    case 'frosted-pine-canopy':
      renderFrostedPineCanopy(ctx, w, h, params, rng, noiseSampler);
      break;
    case 'soft-frost-daylight':
      renderSoftFrostDaylight(ctx, w, h, params, rng, noiseSampler);
      break;
    case 'heavy-blizzard-snow':
    default:
      renderHeavyBlizzardSnow(ctx, w, h, params, rng, noiseSampler);
      break;
  }
}
