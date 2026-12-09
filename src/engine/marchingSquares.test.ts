import test from 'node:test';
import assert from 'node:assert/strict';
import { extractMarchingSquaresSegments } from './marchingSquares';

test('Marching Squares extracts continuous segments around a radial elevation peak', () => {
  const cols = 16;
  const rows = 16;
  const field = new Float32Array(cols * rows);

  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      const dx = (x - 7.5) / 7.5;
      const dy = (y - 7.5) / 7.5;
      field[y * cols + x] = 1 - Math.hypot(dx, dy);
    }
  }

  const segments = extractMarchingSquaresSegments(field, cols, rows, 0.45);
  assert.ok(segments.length >= 24, `Expected ring contour segments, got ${segments.length}`);

  for (const s of segments) {
    assert.ok(s.x1 >= 0 && s.x1 <= 1);
    assert.ok(s.y1 >= 0 && s.y1 <= 1);
    assert.ok(s.x2 >= 0 && s.x2 <= 1);
    assert.ok(s.y2 >= 0 && s.y2 <= 1);
  }
});
