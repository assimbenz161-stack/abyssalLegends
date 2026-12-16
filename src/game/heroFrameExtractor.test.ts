import { test } from 'node:test';
import assert from 'node:assert/strict';
import { extractHeroCircleFrameRgba } from './heroFrameExtractor';

function makeSyntheticFrameRgba(opts: {
  size: number;
  exterior: [number, number, number];
  ring: [number, number, number];
  center: [number, number, number];
  wing?: [number, number, number];
}): Uint8ClampedArray {
  const { size, exterior, ring, center, wing } = opts;
  const buf = new Uint8ClampedArray(size * size * 4);
  const cx = size * 0.5;
  const cy = size * 0.44;
  const outerR = size * 0.42;
  const innerR = size * 0.30;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const off = (y * size + x) * 4;

      let rgb: [number, number, number] = exterior;
      if (dist <= innerR) {
        rgb = center;
      } else if (dist <= outerR) {
        rgb = ring;
      }

      // Bottom stat wings
      if (wing && y >= size * 0.78 && y <= size * 0.91 && x >= size * 0.14 && x <= size * 0.86) {
        rgb = wing;
      }

      buf[off] = rgb[0];
      buf[off + 1] = rgb[1];
      buf[off + 2] = rgb[2];
      buf[off + 3] = 255;
    }
  }
  return buf;
}

test('extractHeroCircleFrameRgba clears light exterior and black center hole while preserving bronze bezel and wings', () => {
  const size = 120;
  const input = makeSyntheticFrameRgba({
    size,
    exterior: [255, 255, 255],
    ring: [184, 134, 62],
    center: [0, 0, 0],
    wing: [42, 46, 54],
  });

  const result = extractHeroCircleFrameRgba(input, size, size, {
    exteriorTolerance: 10,
    centerTolerance: 14,
    centerYRatio: 0.44,
  });

  assert.equal(result.exteriorKind, 'light');
  assert.ok(result.exteriorClearedPixels > 1000);
  assert.ok(result.centerClearedPixels > 1000);

  // Corner pixel is transparent
  assert.equal(result.rgba[3], 0);
  // Center hole pixel is transparent
  const centerIdx = (Math.round(size * 0.44) * size + Math.round(size * 0.5)) * 4;
  assert.equal(result.rgba[centerIdx + 3], 0);

  // Bronze bezel ring pixel (radius ~ 0.36 * size) remains opaque
  const ringIdx = (Math.round(size * 0.44) * size + Math.round(size * 0.86)) * 4;
  assert.equal(result.rgba[ringIdx + 3], 255);

  // Bottom stat wing remains opaque
  const wingIdx = (Math.round(size * 0.84) * size + Math.round(size * 0.25)) * 4;
  assert.equal(result.rgba[wingIdx + 3], 255);
});

test('extractHeroCircleFrameRgba preserves dark gunmetal shadows inside spiked iron ring while clearing pure black exterior & aperture', () => {
  const size = 120;
  const input = makeSyntheticFrameRgba({
    size,
    exterior: [0, 0, 0],
    ring: [26, 29, 34],
    center: [0, 0, 0],
    wing: [30, 34, 40],
  });

  const result = extractHeroCircleFrameRgba(input, size, size, {
    exteriorTolerance: 7,
    centerTolerance: 12,
    centerYRatio: 0.44,
  });

  assert.equal(result.exteriorKind, 'dark');
  assert.ok(result.exteriorClearedPixels > 1000);
  assert.ok(result.centerClearedPixels > 1000);

  // Pure black corner is cleared
  assert.equal(result.rgba[3], 0);
  // Pure black center aperture is cleared
  const centerIdx = (Math.round(size * 0.44) * size + Math.round(size * 0.5)) * 4;
  assert.equal(result.rgba[centerIdx + 3], 0);

  // Dark gunmetal ring rgb(26,29,34) stays intact (not eaten by exterior flood)
  const ringIdx = (Math.round(size * 0.44) * size + Math.round(size * 0.86)) * 4;
  assert.equal(result.rgba[ringIdx + 3], 255);
});
