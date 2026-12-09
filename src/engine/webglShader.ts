import chroma from 'chroma-js';
import { BackgroundParams } from './types';

function hexToVec3(hex: string): [number, number, number] {
  try {
    const [r, g, b] = chroma(hex).rgb();
    return [r / 255, g / 255, b / 255];
  } catch {
    return [0.85, 0.82, 0.78];
  }
}

const VERTEX_SHADER_SRC = `#version 300 es
in vec2 a_pos;
out vec2 v_uv;
void main() {
  v_uv = a_pos * 0.5 + 0.5;
  gl_Position = vec4(a_pos, 0.0, 1.0);
}
`;

const FRAGMENT_SHADER_SRC = `#version 300 es
precision highp float;

in vec2 v_uv;
out vec4 outColor;

uniform vec2 u_res;
uniform vec3 u_c0;
uniform vec3 u_c1;
uniform vec3 u_c2;
uniform vec3 u_c3;
uniform float u_angle;
uniform vec2 u_focal;
uniform float u_freq;
uniform float u_complexity;
uniform float u_scale;
uniform float u_keyLight;
uniform float u_softness;
uniform float u_falloff;
uniform float u_contrast;
uniform int u_octaves;
uniform int u_noiseModel; // 0: simplex, 1: perlin, 2: worley, 3: value-curl
uniform int u_engineMode; // 0..7 Backdrop styles
uniform int u_variant;    // 0..15 per-style structural variation
uniform float u_warp;     // 0..1 domain warp amplitude
uniform float u_grain;    // 0..1 GPU grain intensity
uniform float u_seed;
uniform float u_ditherPhase;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34 + u_seed * 0.017, 456.21 + u_seed * 0.031));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973) + u_seed * 0.0013);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y) * 2.0 - 1.0;
}

float gradNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);

  vec2 ga = normalize(hash22(i) * 2.0 - 1.0 + 0.001);
  vec2 gb = normalize(hash22(i + vec2(1.0, 0.0)) * 2.0 - 1.0 + 0.001);
  vec2 gc = normalize(hash22(i + vec2(0.0, 1.0)) * 2.0 - 1.0 + 0.001);
  vec2 gd = normalize(hash22(i + vec2(1.0, 1.0)) * 2.0 - 1.0 + 0.001);

  float va = dot(ga, f);
  float vb = dot(gb, f - vec2(1.0, 0.0));
  float vc = dot(gc, f - vec2(0.0, 1.0));
  float vd = dot(gd, f - vec2(1.0, 1.0));

  return mix(mix(va, vb, u.x), mix(vc, vd, u.x), u.y);
}

float worleyNoise(vec2 p) {
  vec2 n = floor(p);
  vec2 f = fract(p);
  float md = 4.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = hash22(n + g) * 0.85 + 0.075;
      vec2 r = g + o - f;
      float d = length(r);
      md = min(md, d);
    }
  }
  return clamp(md, 0.0, 1.2) * 2.0 - 1.0;
}

float fbm(vec2 p) {
  float sum = 0.0;
  float amp = 0.5;
  float norm = 0.0;
  for (int i = 0; i < 6; i++) {
    if (i >= u_octaves) break;
    float s = 0.0;
    if (u_noiseModel == 1) {
      s = gradNoise(p);
    } else if (u_noiseModel == 2) {
      s = mix(worleyNoise(p * 1.1), gradNoise(p), 0.35);
    } else if (u_noiseModel == 3) {
      float wx = valueNoise(p + vec2(3.1, -1.7));
      float wy = valueNoise(p + vec2(-5.4, 2.8));
      s = valueNoise(p + vec2(wx, wy) * 0.72);
    } else {
      s = gradNoise(p * 1.12 + vec2(2.7, -4.3));
    }
    sum += s * amp;
    norm += amp;
    p *= 2.03;
    amp *= 0.5;
  }
  return norm > 0.0 ? sum / norm : 0.0;
}

vec3 applyContrast(vec3 col, float k) {
  return clamp((col - 0.5) * k + 0.5, 0.04, 0.94);
}

float silkDraperyHeight(vec2 q, float freq, float phase, float warp) {
  float waveA = sin(q.x * (2.2 + freq * 1.7) + sin(q.y * 1.6 + phase) * (1.1 + warp * 1.6) + phase);
  float waveB = 0.58 * sin(q.x * 1.4 - q.y * (1.8 + freq * 0.9) + cos(q.x * 1.3 + phase * 0.7) * 1.2);
  float waveC = 0.28 * cos((q.x + q.y) * (3.1 + freq * 1.1) + phase * 1.3);
  return waveA + waveB + waveC;
}

void main() {
  vec2 uv = vec2(v_uv.x, 1.0 - v_uv.y);
  float aspect = u_res.x / max(1.0, u_res.y);
  vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

  float c = cos(u_angle);
  float s = sin(u_angle);
  vec2 rp = mat2(c, -s, s, c) * p;

  int subMode = u_variant % 4;
  float varPhase = float(u_variant) * 0.43;

  // Domain warp vector
  float wx = fbm(rp * (0.9 + u_freq * 0.75) + vec2(varPhase, 1.7));
  float wy = fbm(rp * (0.9 + u_freq * 0.75) + vec2(-3.2, varPhase));
  vec2 warpedP = rp + vec2(wx, wy) * (0.06 + u_warp * 0.28);

  // Axis gradient shaped by subMode topology
  float axisRaw = subMode == 0
    ? rp.x / max(0.8, aspect * 0.72)
    : subMode == 1
      ? (rp.x * 0.7 + rp.y * 0.7) / max(0.8, aspect * 0.65)
      : subMode == 2
        ? length(p - (u_focal - 0.5) * vec2(aspect, 1.0)) * 1.35 - 0.5
        : warpedP.x / max(0.8, aspect * 0.72);
  float axisT = clamp(axisRaw * 0.5 + 0.5, 0.0, 1.0);
  axisT = pow(axisT, clamp(u_falloff * 0.65, 0.55, 1.8));

  vec3 baseMix = mix(u_c0, mix(u_c0, u_c1, 0.62), smoothstep(0.0, 0.52, axisT));
  baseMix = mix(baseMix, mix(u_c1, u_c2, 0.56), smoothstep(0.32, 1.0, axisT));

  // Perceptual luminance-ordered stops so sun/highlights and architectural shadows never cancel to flat mud
  float lum0 = dot(u_c0, vec3(0.2126, 0.7152, 0.0722));
  float lum3 = dot(u_c3, vec3(0.2126, 0.7152, 0.0722));
  vec3 lightEnd = lum0 >= lum3 ? u_c0 : u_c3;
  vec3 darkEnd  = lum0 >= lum3 ? u_c3 : u_c0;
  vec3 midNearLight = lum0 >= lum3 ? u_c1 : u_c2;
  vec3 midNearDark  = lum0 >= lum3 ? u_c2 : u_c1;
  vec3 midLight = mix(lightEnd, midNearLight, 0.34);
  vec3 midShade = mix(midNearDark, darkEnd, 0.42);

  // Primary & secondary studio cyclorama softbox key-rim lighting
  float focalDist = length((uv - u_focal) * vec2(aspect, 1.0));
  float keyRadius = 0.62 + u_scale * 0.52 + u_softness * 0.25;
  float keyMask = pow(clamp(1.0 - focalDist / keyRadius, 0.0, 1.0), max(1.1, u_falloff));
  vec3 keyTint = mix(lightEnd, midLight, 0.28);
  vec3 col = mix(baseMix, keyTint, keyMask * (0.14 + u_keyLight * 0.28));

  if (subMode == 1 || subMode == 3) {
    vec2 rimOrigin = vec2(1.0 - u_focal.x, 1.0 - u_focal.y);
    float rimDist = length((uv - rimOrigin) * vec2(aspect, 1.0));
    float rimMask = pow(clamp(1.0 - rimDist / (keyRadius * 0.9), 0.0, 1.0), 1.6);
    col = mix(col, mix(midNearLight, midNearDark, 0.45), rimMask * (0.12 + u_keyLight * 0.16));
  }

  float nField = fbm(warpedP * (1.05 + u_freq * 1.35));

  if (u_engineMode == 1) {
    // Venetian Limewash Plaster with artisan trowel strokes & mineral burnish sheen
    float eps = 0.0055;
    float hC = fbm(warpedP * (1.55 + u_freq * 1.25));
    float hX = fbm((warpedP + vec2(eps, 0.0)) * (1.55 + u_freq * 1.25));
    float hY = fbm((warpedP + vec2(0.0, eps)) * (1.55 + u_freq * 1.25));
    vec3 N = normalize(vec3((hC - hX) * 28.0, (hC - hY) * 28.0, 1.0));
    vec3 L = normalize(vec3(cos(u_angle) * 0.62, sin(u_angle) * 0.62, 0.78));
    vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
    float burnish = pow(max(dot(N, H), 0.0), 9.0) * (0.12 + u_keyLight * 0.18);

    float ridgeN = abs(fbm(warpedP * (2.2 + u_freq * 1.45) + vec2(4.1, -2.2)));
    float cloud = clamp(hC * 0.56 + 0.5 + ridgeN * 0.18, 0.0, 1.0);
    vec3 plasterCol = mix(midShade, lightEnd, cloud * 0.85 + 0.12);
    col = mix(col, plasterCol, 0.72 + u_complexity * 0.22);
    col += mix(lightEnd, vec3(1.0), 0.25) * burnish;
  } else if (u_engineMode == 2) {
    // Architectural Window Gobo Shadows (warm sunlit shafts vs cool room shadow)
    float bands = 1.8 + u_complexity * 3.4;
    float feather = 0.0;
    float edgeSharpness = 0.7 + (1.0 - u_softness) * 1.75;
    float slatSoft = 0.08 + u_softness * 0.22;
    if (subMode == 0) {
      // Venetian window blinds with perspective angle
      float gobo = 0.5 + 0.5 * cos((rp.x * bands + nField * (0.04 + u_warp * 0.09)) * 6.2831853);
      feather = smoothstep(0.32 - slatSoft * 0.5, 0.68 + slatSoft * 0.5, pow(gobo, edgeSharpness)) * (0.45 + 0.55 * keyMask);
    } else if (subMode == 1) {
      // Divided studio window muntin panes
      float px = abs(sin((rp.x * (1.1 + u_complexity * 1.1) + nField * 0.03) * 3.14159));
      float py = abs(sin((rp.y * (1.0 + u_complexity * 0.95) + nField * 0.03) * 3.14159));
      float paneX = smoothstep(0.08, 0.24 + slatSoft * 0.4, px);
      float paneY = smoothstep(0.08, 0.24 + slatSoft * 0.4, py);
      feather = paneX * paneY * (0.42 + 0.58 * keyMask);
    } else if (subMode == 2) {
      // Botanical palm/foliage gobo silhouette over sunlit wall
      float leafA = fbm(rp * vec2(1.4 + u_freq * 0.7, 3.6 + u_freq * 1.2) + vec2(varPhase, 0.4));
      float leafB = fbm(rp * vec2(3.2, 1.3) + vec2(-1.4, varPhase));
      float canopy = clamp(leafA * 0.62 + leafB * 0.45 + 0.52, 0.0, 1.0);
      feather = smoothstep(0.36 - slatSoft * 0.3, 0.68 + slatSoft * 0.3, canopy) * (0.42 + 0.58 * keyMask);
    } else {
      // Angled architectural sunlit doorway beam
      float beam = smoothstep(0.42 + u_scale * 0.28, 0.04, abs(rp.x - nField * 0.08 * u_warp));
      feather = beam * (0.48 + 0.52 * keyMask);
    }
    vec3 warmSun = clamp(mix(lightEnd, midLight, 0.22) * vec3(1.04, 1.01, 0.95), 0.04, 0.96);
    vec3 coolShadow = clamp(mix(midShade, midNearDark, 0.45) * vec3(0.94, 0.96, 1.02), 0.04, 0.95);
    col = mix(coolShadow, warmSun, clamp(feather * (0.68 + u_keyLight * 0.32), 0.0, 1.0));
  } else if (u_engineMode == 3) {
    // Editorial Matte Paper with fine cotton/linen micro-weave shading
    float weaveX = sin(rp.x * 190.0) * sin(rp.y * 190.0) * 0.018;
    float paperField = fbm(warpedP * (2.2 + u_freq * 1.9));
    col = mix(col, mix(midNearLight, midNearDark, 0.38), clamp(paperField * 0.5 + 0.5 + weaveX, 0.0, 1.0) * (0.28 + u_warp * 0.16));
  } else if (u_engineMode == 4) {
    // Luxury Silk & Satin Flow via 3D Analytic Normal-Map Specular Shading
    float eps = 0.0045;
    vec2 silkUv = rp + vec2(wx, wy) * (u_warp * 0.14);
    float hC = silkDraperyHeight(silkUv, u_freq, varPhase, u_warp);
    float hX = silkDraperyHeight(silkUv + vec2(eps, 0.0), u_freq, varPhase, u_warp);
    float hY = silkDraperyHeight(silkUv + vec2(0.0, eps), u_freq, varPhase, u_warp);

    vec3 N = normalize(vec3((hC - hX) * 44.0, (hC - hY) * 44.0, 1.0));
    vec3 L = normalize(vec3(cos(u_angle) * 0.65, sin(u_angle) * 0.65, 0.72));
    vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));

    float wrapDiff = clamp(dot(N, L) * 0.55 + 0.48, 0.0, 1.0);
    float satinSpec = pow(max(dot(N, H), 0.0), 14.0 + (1.0 - u_softness * 0.55) * 24.0);
    float fresnelRim = pow(1.0 - max(N.z, 0.0), 2.4) * 0.32;
    float valley = smoothstep(-1.4, 1.4, hC);

    vec3 shadowFold = mix(midShade, midNearDark, 0.45);
    vec3 midFold = mix(midNearLight, lightEnd, 0.58);
    vec3 silkCol = mix(shadowFold, midFold, valley * 0.55 + wrapDiff * 0.45);
    vec3 highlightCol = mix(lightEnd, vec3(1.0), 0.35);
    col = mix(col, silkCol, 0.9) + highlightCol * (satinSpec * (0.3 + u_keyLight * 0.36) + fresnelRim * 0.24);
  } else if (u_engineMode == 5) {
    // Sculptural Architectural Wall Arch & Sunlit Light Cove (zero radar bullseye!)
    vec2 archP = p - (u_focal - 0.5) * vec2(aspect * 0.35, 0.24);
    float sdfArch = 0.0;
    if (subMode == 0) {
      // Classic rounded doorway arch projection
      float archW = 0.24 + u_scale * 0.18;
      float dCircle = length(vec2(archP.x, max(0.0, -archP.y))) - archW;
      float dBox = abs(archP.x) - archW;
      sdfArch = archP.y < 0.0 ? dCircle : max(dBox, archP.y - 0.52);
    } else if (subMode == 1) {
      // Curved plaster alcove corner
      float archW = 0.32 + u_scale * 0.22;
      sdfArch = (rp.x + 0.08) - (rp.y * rp.y * (0.55 + u_warp * 0.65) - archW * 0.4);
    } else if (subMode == 2) {
      // Sculpted architectural portal halo with diagonal light beam
      float archW = 0.28 + u_scale * 0.2;
      float dC = length(vec2(archP.x * 0.92, max(0.0, -archP.y - 0.04))) - archW;
      float dB = abs(archP.x * 0.92) - archW;
      sdfArch = (archP.y + 0.04) < 0.0 ? dC : max(dB, archP.y - 0.52);
    } else {
      // Stepped curved shadow wall plane with soft architectural cove
      sdfArch = rp.x * 0.92 + sin(rp.y * 2.1 + varPhase) * (0.08 + u_warp * 0.14);
    }
    float archMask = smoothstep(0.11 + u_softness * 0.16, -0.05, sdfArch);
    // Subtle plaster reveal crease along the arch silhouette edge
    float edgeCrease = exp(-pow(sdfArch / (0.045 + u_softness * 0.04), 2.0)) * 0.24;

    vec3 sunlitWall = mix(lightEnd, midLight, 0.22);
    vec3 shadowWall = mix(midShade, darkEnd, 0.28);
    vec3 plasterTex = mix(shadowWall, sunlitWall, archMask * (0.68 + u_keyLight * 0.32));
    col = plasterTex - edgeCrease * (sunlitWall - shadowWall) * 0.45;
    col = mix(col, mix(midLight, midShade, 0.5), clamp(nField * 0.14 + 0.04, 0.0, 0.16));
  } else if (u_engineMode == 6) {
    // High-Separation 4-Pole OKLCH Gradient Mesh
    vec2 hub0 = vec2(cos(u_angle + varPhase), sin(u_angle + varPhase)) * (0.46 + u_scale * 0.24);
    vec2 hub1 = vec2(cos(u_angle + varPhase + 2.05), sin(u_angle + varPhase + 2.05)) * 0.52;
    vec2 hub2 = (u_focal - 0.5) * vec2(aspect, 1.0);
    vec2 hub3 = -hub2 * 0.85 + vec2(0.24, -0.18);

    vec2 mp = p + vec2(wx, wy) * (0.12 + u_warp * 0.34);
    float sharpness = 2.4 + u_falloff * 1.1;
    float w0 = exp(-dot(mp - hub0, mp - hub0) * sharpness);
    float w1 = exp(-dot(mp - hub1, mp - hub1) * (sharpness * 0.92));
    float w2 = exp(-dot(mp - hub2, mp - hub2) * (sharpness * 0.85));
    float w3 = exp(-dot(mp - hub3, mp - hub3) * sharpness);
    w0 = pow(w0, 1.35);
    w1 = pow(w1, 1.35);
    w2 = pow(w2, 1.35);
    w3 = pow(w3, 1.35);
    float wSum = max(0.0001, w0 + w1 + w2 + w3);
    vec3 meshCol = (u_c0 * w0 + u_c1 * w1 + u_c2 * w2 + u_c3 * w3) / wSum;
    col = mix(col, meshCol, 0.88);
  } else if (u_engineMode == 7) {
    // Sandstone & Mineral Dust with micro-normal sediment strata & cellular pores
    float eps = 0.005;
    float sC = sin(warpedP.y * (3.2 + u_freq * 3.0) + nField * (1.5 + u_warp * 2.5));
    float sY = sin((warpedP.y + eps) * (3.2 + u_freq * 3.0) + nField * (1.5 + u_warp * 2.5));
    float relief = clamp((sC - sY) * 6.0, -0.25, 0.25);

    float strata = 0.5 + 0.5 * sC;
    float cell = worleyNoise(rp * (5.2 + u_freq * 5.8));
    float speckle = smoothstep(0.56, 0.96, cell) * (0.22 + u_complexity * 0.24);
    vec3 stoneCol = mix(lightEnd, mix(midLight, midShade, strata), 0.62 + u_complexity * 0.26);
    col = mix(col, stoneCol, 0.84) + relief * 0.075;
    col = mix(col, midShade, speckle * 0.45);
  } else {
    // Seamless Studio Wash subtle cyclorama depth
    float mist = clamp(nField * 0.5 + 0.5, 0.0, 1.0);
    col = mix(col, mix(midLight, midShade, 0.42), mist * (0.14 + u_warp * 0.14));
  }

  col = applyContrast(col, u_contrast);

  // GPU Film Grain + TPDF triangular dither (eliminates slow 8K/10K CPU pixel loops)
  float g1 = hash21(gl_FragCoord.xy + vec2(u_ditherPhase * 0.013, 1.7));
  float g2 = hash21(gl_FragCoord.xy + vec2(3.1, u_ditherPhase * 0.019));
  float grainAmp = (1.6 + u_grain * 24.0) / 255.0;
  col += (g1 - g2) * grainAmp;

  outColor = vec4(clamp(col, 0.03, 0.96), 1.0);
}
`;

let cachedGlCanvas: HTMLCanvasElement | null = null;
let cachedGl: WebGL2RenderingContext | null = null;
let cachedProgram: WebGLProgram | null = null;

function ensureWebGLPipeline(w: number, h: number): {
  gl: WebGL2RenderingContext;
  program: WebGLProgram;
  canvas: HTMLCanvasElement;
} | null {
  if (typeof document === 'undefined') return null;
  try {
    if (!cachedGlCanvas) {
      cachedGlCanvas = document.createElement('canvas');
    }
    if (cachedGlCanvas.width !== w) cachedGlCanvas.width = w;
    if (cachedGlCanvas.height !== h) cachedGlCanvas.height = h;

    if (cachedGl && cachedGl.isContextLost()) {
      cachedGl = null;
      cachedProgram = null;
    }

    if (!cachedGl) {
      cachedGl = cachedGlCanvas.getContext('webgl2', {
        alpha: false,
        antialias: false,
        preserveDrawingBuffer: true,
      });
    }
    const gl = cachedGl;
    if (!gl || gl.isContextLost()) return null;

    const maxDims = gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array | number[] | null;
    if (maxDims && (w > maxDims[0] || h > maxDims[1])) {
      return null;
    }

    if (!cachedProgram) {
      const vs = gl.createShader(gl.VERTEX_SHADER);
      const fs = gl.createShader(gl.FRAGMENT_SHADER);
      if (!vs || !fs) return null;

      gl.shaderSource(vs, VERTEX_SHADER_SRC);
      gl.compileShader(vs);
      if (!gl.getShaderParameter(vs, gl.COMPILE_STATUS)) return null;

      gl.shaderSource(fs, FRAGMENT_SHADER_SRC);
      gl.compileShader(fs);
      if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) return null;

      const prog = gl.createProgram();
      if (!prog) return null;
      gl.attachShader(prog, vs);
      gl.attachShader(prog, fs);
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;

      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
        gl.STATIC_DRAW
      );
      const loc = gl.getAttribLocation(prog, 'a_pos');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

      cachedProgram = prog;
    }

    return { gl, program: cachedProgram, canvas: cachedGlCanvas };
  } catch {
    return null;
  }
}

const BACKDROP_ENGINE_MAP: Record<string, number> = {
  'seamless-studio-wash': 0,
  'venetian-plaster-backdrop': 1,
  'window-gobo-shadow': 2,
  'editorial-paper-backdrop': 3,
  'silk-drape-backdrop': 4,
  'arch-niche-glow': 5,
  'duotone-prisma-wash': 6,
  'terrazzo-mineral-dust': 7,
};

export function tryRenderBackdropWithWebGL(
  targetCtx: CanvasRenderingContext2D,
  w: number,
  h: number,
  params: BackgroundParams
): boolean {
  const pipe = ensureWebGLPipeline(w, h);
  if (!pipe) return false;

  const { gl, program, canvas } = pipe;
  gl.viewport(0, 0, w, h);
  gl.useProgram(program);

  const c0 = hexToVec3(params.colors[0]);
  const c1 = hexToVec3(params.colors[1]);
  const c2 = hexToVec3(params.colors[2]);
  const c3 = hexToVec3(params.colors[3]);

  const noiseIdx =
    params.noiseModel === 'perlin-fbm'
      ? 1
      : params.noiseModel === 'worley-stone'
        ? 2
        : params.noiseModel === 'value-curl'
          ? 3
          : 0;

  const engineIdx = BACKDROP_ENGINE_MAP[params.engineId] ?? 0;

  gl.uniform2f(gl.getUniformLocation(program, 'u_res'), w, h);
  gl.uniform3f(gl.getUniformLocation(program, 'u_c0'), c0[0], c0[1], c0[2]);
  gl.uniform3f(gl.getUniformLocation(program, 'u_c1'), c1[0], c1[1], c1[2]);
  gl.uniform3f(gl.getUniformLocation(program, 'u_c2'), c2[0], c2[1], c2[2]);
  gl.uniform3f(gl.getUniformLocation(program, 'u_c3'), c3[0], c3[1], c3[2]);
  gl.uniform1f(gl.getUniformLocation(program, 'u_angle'), (params.angleDeg * Math.PI) / 180);
  gl.uniform2f(gl.getUniformLocation(program, 'u_focal'), params.focalX, params.focalY);
  gl.uniform1f(gl.getUniformLocation(program, 'u_freq'), params.frequency);
  gl.uniform1f(gl.getUniformLocation(program, 'u_complexity'), params.complexity / 100);
  gl.uniform1f(gl.getUniformLocation(program, 'u_scale'), params.scale / 100);
  gl.uniform1f(
    gl.getUniformLocation(program, 'u_keyLight'),
    params.backdrop.keyLightIntensity / 100
  );
  gl.uniform1f(
    gl.getUniformLocation(program, 'u_softness'),
    params.backdrop.shadowSoftness / 100
  );
  gl.uniform1f(gl.getUniformLocation(program, 'u_falloff'), params.backdrop.falloffExponent);
  gl.uniform1f(gl.getUniformLocation(program, 'u_contrast'), params.backdrop.contrastCurve);
  gl.uniform1i(gl.getUniformLocation(program, 'u_octaves'), params.backdrop.octaveCount);
  gl.uniform1i(gl.getUniformLocation(program, 'u_noiseModel'), noiseIdx);
  gl.uniform1i(gl.getUniformLocation(program, 'u_engineMode'), engineIdx);
  gl.uniform1i(gl.getUniformLocation(program, 'u_variant'), params.variationVariant);
  gl.uniform1f(gl.getUniformLocation(program, 'u_warp'), params.warpStrength / 100);
  gl.uniform1f(gl.getUniformLocation(program, 'u_grain'), params.grain / 100);
  gl.uniform1f(gl.getUniformLocation(program, 'u_seed'), (params.seed % 100000) / 100);
  gl.uniform1f(gl.getUniformLocation(program, 'u_ditherPhase'), params.ditherPhase);

  gl.drawArrays(gl.TRIANGLES, 0, 6);
  if (gl.getError() !== gl.NO_ERROR && gl.isContextLost()) {
    cachedGl = null;
    cachedProgram = null;
    return false;
  }
  targetCtx.drawImage(canvas, 0, 0, w, h);
  return true;
}
