export interface ContourSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

function interp(v1: number, v2: number, threshold: number): number {
  const denom = v2 - v1;
  if (Math.abs(denom) < 1e-6) return 0.5;
  const t = (threshold - v1) / denom;
  return t < 0 ? 0 : t > 1 ? 1 : t;
}

/**
 * Pure Marching Squares isoline extractor over a 2D scalar field [cols][rows].
 * Returns normalized segment coordinates in [0, 1] x [0, 1].
 */
export function extractMarchingSquaresSegments(
  field: Float32Array,
  cols: number,
  rows: number,
  threshold: number
): ContourSegment[] {
  const segments: ContourSegment[] = [];
  const invX = 1 / Math.max(1, cols - 1);
  const invY = 1 / Math.max(1, rows - 1);

  for (let y = 0; y < rows - 1; y++) {
    const rowOff = y * cols;
    const nextRowOff = (y + 1) * cols;
    for (let x = 0; x < cols - 1; x++) {
      const v0 = field[rowOff + x]; // top-left
      const v1 = field[rowOff + x + 1]; // top-right
      const v2 = field[nextRowOff + x + 1]; // bottom-right
      const v3 = field[nextRowOff + x]; // bottom-left

      let state = 0;
      if (v0 >= threshold) state |= 8;
      if (v1 >= threshold) state |= 4;
      if (v2 >= threshold) state |= 2;
      if (v3 >= threshold) state |= 1;

      if (state === 0 || state === 15) continue;

      // Interpolated edge midpoints:
      // top: (x + t, y), right: (x + 1, y + t), bottom: (x + t, y + 1), left: (x, y + t)
      const topX = (x + interp(v0, v1, threshold)) * invX;
      const topY = y * invY;
      const rightX = (x + 1) * invX;
      const rightY = (y + interp(v1, v2, threshold)) * invY;
      const bottomX = (x + interp(v3, v2, threshold)) * invX;
      const bottomY = (y + 1) * invY;
      const leftX = x * invX;
      const leftY = (y + interp(v0, v3, threshold)) * invY;

      switch (state) {
        case 1:
        case 14:
          segments.push({ x1: leftX, y1: leftY, x2: bottomX, y2: bottomY });
          break;
        case 2:
        case 13:
          segments.push({ x1: bottomX, y1: bottomY, x2: rightX, y2: rightY });
          break;
        case 3:
        case 12:
          segments.push({ x1: leftX, y1: leftY, x2: rightX, y2: rightY });
          break;
        case 4:
        case 11:
          segments.push({ x1: topX, y1: topY, x2: rightX, y2: rightY });
          break;
        case 5: {
          // Saddle point disambiguation via center average
          const center = (v0 + v1 + v2 + v3) * 0.25;
          if (center >= threshold) {
            segments.push({ x1: leftX, y1: leftY, x2: topX, y2: topY });
            segments.push({ x1: bottomX, y1: bottomY, x2: rightX, y2: rightY });
          } else {
            segments.push({ x1: leftX, y1: leftY, x2: bottomX, y2: bottomY });
            segments.push({ x1: topX, y1: topY, x2: rightX, y2: rightY });
          }
          break;
        }
        case 6:
        case 9:
          segments.push({ x1: topX, y1: topY, x2: bottomX, y2: bottomY });
          break;
        case 7:
        case 8:
          segments.push({ x1: leftX, y1: leftY, x2: topX, y2: topY });
          break;
        case 10: {
          const center = (v0 + v1 + v2 + v3) * 0.25;
          if (center >= threshold) {
            segments.push({ x1: leftX, y1: leftY, x2: bottomX, y2: bottomY });
            segments.push({ x1: topX, y1: topY, x2: rightX, y2: rightY });
          } else {
            segments.push({ x1: leftX, y1: leftY, x2: topX, y2: topY });
            segments.push({ x1: bottomX, y1: bottomY, x2: rightX, y2: rightY });
          }
          break;
        }
      }
    }
  }

  return segments;
}
