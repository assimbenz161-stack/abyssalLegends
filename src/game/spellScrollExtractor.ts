import { BUNDLED_ART_URLS } from '../data/artRegistry';

export const DEFAULT_SPELL_SCROLL_FRAME_URL = BUNDLED_ART_URLS.spellScrollFrameClean;
export const DEFAULT_EXTRACT_S_PLUS_FRAME_URL = BUNDLED_ART_URLS.spellScrollFrameSPlus;
export const DEFAULT_SPELL_SCROLL_PARCHMENT_URL = BUNDLED_ART_URLS.spellScrollParchmentClean;
export const DEFAULT_EXTRACT_S_SHEET_URL = BUNDLED_ART_URLS.spellExtractSSheet;
export const DEFAULT_EXTRACT_S_CLEAN_SHEET_URL = BUNDLED_ART_URLS.spellExtractSCleanSheet;

export const EXTRACT_S_FRAME_PROMPT =
  'Isolated single dark fantasy chained scroll card FRAME ONLY on flat solid pure black (#000000) background with zero glow outside and completely empty solid pure black (#000000) inside the rectangular portrait window: top horizontal rolled aged parchment roller with round bronze end caps, top center dark metal spiked crown shield badge (blank), horizontal rectangular black nameplate with thin double gold borders below it (blank), heavy hanging iron chains on both sides with bronze padlocks (left at 1/3, right at 1/2) and diagonal draping chains from center top, slender bronze rectangular frame, and sharp gothic fleur-de-lis finial centered at the bottom.';

export const EXTRACT_S_SHEET_PROMPT =
  '6-frame (3x2 grid) Extract S Chained Parchment Spell Scroll animation sheet on solid flat pure black (#000000) background: Frame 1 scroll rolled shut exposing full transparent portrait window; Frame 2 parchment unrolling 35% downward from top roller; Frame 3 parchment unrolling 65% downward; Frame 4 parchment 100% unrolled to bottom bar; Frame 5 parchment rolling back upward toward top bar; Frame 6 scroll rolled shut again. Keep chains, padlocks, spools, top gem orb, and ribbon identical across all 6 frames with zero text inside.';

export interface ExtractSpellScrollCutoutOptions {
  /** Exterior black tolerance (0..60). */
  exteriorTolerance?: number;
  /** Interior portrait black/dark-slate tolerance (0..70). */
  interiorTolerance?: number;
  /** Normalized portrait window center Y (0..1, default 0.56). */
  portraitCenterY?: number;
  /** Whether source image is a 3x2 6-frame sheet rather than a single scroll frame. */
  isSixFrameSheet?: boolean;
}

export interface BrowserSpellScrollCutoutOutput {
  dataUrl: string;
  width: number;
  height: number;
  exteriorPixelsCleared: number;
  interiorPixelsCleared: number;
  portraitAperturePct: {
    left: number;
    top: number;
    width: number;
    height: number;
  };
}

function floodClearBox(
  data: Uint8ClampedArray,
  w: number,
  h: number,
  bx0: number,
  by0: number,
  bx1: number,
  by1: number,
  seeds: Array<[number, number]>,
  matches: (r: number, g: number, b: number) => boolean
): number {
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;
  let cleared = 0;

  for (const [sx, sy] of seeds) {
    if (sx < bx0 || sx >= bx1 || sy < by0 || sy >= by1) continue;
    const idx = sy * w + sx;
    const off = idx * 4;
    if (!visited[idx] && matches(data[off], data[off + 1], data[off + 2])) {
      visited[idx] = 1;
      queue[tail++] = idx;
    }
  }

  while (head < tail) {
    const idx = queue[head++];
    const off = idx * 4;
    if (data[off + 3] !== 0) {
      data[off] = 0;
      data[off + 1] = 0;
      data[off + 2] = 0;
      data[off + 3] = 0;
      cleared++;
    }
    const x = idx % w;
    const y = (idx - x) / w;
    if (x > bx0) {
      const n = idx - 1;
      const no = n * 4;
      if (!visited[n] && matches(data[no], data[no + 1], data[no + 2])) {
        visited[n] = 1;
        queue[tail++] = n;
      }
    }
    if (x + 1 < bx1) {
      const n = idx + 1;
      const no = n * 4;
      if (!visited[n] && matches(data[no], data[no + 1], data[no + 2])) {
        visited[n] = 1;
        queue[tail++] = n;
      }
    }
    if (y > by0) {
      const n = idx - w;
      const no = n * 4;
      if (!visited[n] && matches(data[no], data[no + 1], data[no + 2])) {
        visited[n] = 1;
        queue[tail++] = n;
      }
    }
    if (y + 1 < by1) {
      const n = idx + w;
      const no = n * 4;
      if (!visited[n] && matches(data[no], data[no + 1], data[no + 2])) {
        visited[n] = 1;
        queue[tail++] = n;
      }
    }
  }

  return cleared;
}

/**
 * Extract S Client-Side Extractor:
 * Flood-clears BOTH the exterior background AND the entire inner portrait rectangle
 * to 100% full transparency (alpha = 0, never semi-transparent), with clean 1px halo cleanup.
 */
export async function extractSpellScrollFrameFromImageUrl(
  imageUrl: string,
  options: ExtractSpellScrollCutoutOptions = {}
): Promise<BrowserSpellScrollCutoutOutput> {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error('Failed to load Extract S image source'));
    img.src = imageUrl;
  });

  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.drawImage(img, 0, 0, w, h);

  const imageData = ctx.getImageData(0, 0, w, h);
  const data = imageData.data;

  const extTol = Math.max(4, Math.min(60, options.exteriorTolerance ?? 16));
  const intTol = Math.max(8, Math.min(72, options.interiorTolerance ?? 38));
  const cyNorm = Math.max(0.35, Math.min(0.8, options.portraitCenterY ?? 0.56));
  const isSheet = Boolean(options.isSixFrameSheet || w / Math.max(1, h) > 1.35);

  let exteriorPixelsCleared = 0;
  let interiorPixelsCleared = 0;

  if (isSheet) {
    const cw = Math.floor(w / 3);
    const ch = Math.floor(h / 2);
    for (let r = 0; r < 2; r++) {
      for (let c = 0; c < 3; c++) {
        const bx0 = c * cw;
        const by0 = r * ch;
        const bx1 = c === 2 ? w : (c + 1) * cw;
        const by1 = r === 1 ? h : (r + 1) * ch;
        const frameW = bx1 - bx0;
        const frameH = by1 - by0;

        exteriorPixelsCleared += floodClearBox(
          data,
          w,
          h,
          bx0,
          by0,
          bx1,
          by1,
          [
            [bx0 + 4, by0 + Math.round(frameH * 0.1)],
            [bx1 - 5, by0 + Math.round(frameH * 0.1)],
            [bx0 + 4, by1 - 5],
            [bx1 - 5, by1 - 5],
          ],
          (R, G, B) => R <= extTol && G <= extTol && B <= extTol
        );

        const ix0 = bx0 + Math.round(frameW * 0.24);
        const ix1 = bx0 + Math.round(frameW * 0.76);
        const iy0 = by0 + Math.round(frameH * 0.26);
        const iy1 = by0 + Math.round(frameH * 0.9);
        const seedX = bx0 + Math.round(frameW * 0.5);
        const seedY = by0 + Math.round(frameH * 0.76);
        interiorPixelsCleared += floodClearBox(
          data,
          w,
          h,
          ix0,
          iy0,
          ix1,
          iy1,
          [
            [seedX, seedY],
            [seedX - 18, seedY],
            [seedX + 18, seedY],
          ],
          (R, G, B) => R <= intTol && G <= intTol + 8 && B <= intTol + 16
        );
      }
    }
  } else {
    exteriorPixelsCleared = floodClearBox(
      data,
      w,
      h,
      0,
      0,
      w,
      h,
      [
        [0, 0],
        [w - 1, 0],
        [0, h - 1],
        [w - 1, h - 1],
        [w >> 1, 0],
      ],
      (R, G, B) => R <= extTol && G <= extTol && B <= extTol
    );

    const cx = w >> 1;
    const cy = Math.round(h * cyNorm);
    const ix0 = Math.round(w * 0.18);
    const ix1 = Math.round(w * 0.82);
    const iy0 = Math.round(h * 0.21);
    const iy1 = Math.round(h * 0.86);
    interiorPixelsCleared = floodClearBox(
      data,
      w,
      h,
      ix0,
      iy0,
      ix1,
      iy1,
      [
        [cx, cy],
        [cx, Math.round(h * 0.42)],
        [cx, Math.round(h * 0.72)],
      ],
      (R, G, B) => R <= intTol && G <= intTol + 6 && B <= intTol + 12
    );
  }

  // Clean 1px near-black fringe adjacent to transparent pixels
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      const off = idx * 4;
      if (data[off + 3] === 0) continue;
      const lum = Math.max(data[off], data[off + 1], data[off + 2]);
      if (lum <= extTol + 4) {
        if (
          data[(idx - 1) * 4 + 3] === 0 ||
          data[(idx + 1) * 4 + 3] === 0 ||
          data[(idx - w) * 4 + 3] === 0 ||
          data[(idx + w) * 4 + 3] === 0
        ) {
          data[off] = 0;
          data[off + 1] = 0;
          data[off + 2] = 0;
          data[off + 3] = 0;
        }
      }
    }
  }

  // Measure inner transparent portrait opening (for single-frame results)
  let minX = w;
  let maxX = 0;
  let minY = h;
  let maxY = 0;
  if (!isSheet) {
    for (let y = Math.round(h * 0.22); y < Math.round(h * 0.86); y++) {
      for (let x = Math.round(w * 0.18); x < Math.round(w * 0.82); x++) {
        if (data[(y * w + x) * 4 + 3] === 0) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
  }

  ctx.putImageData(imageData, 0, 0);
  const portraitAperturePct =
    !isSheet && maxX > minX && maxY > minY
      ? {
          left: Math.round((minX / w) * 1000) / 10,
          top: Math.round((minY / h) * 1000) / 10,
          width: Math.round(((maxX - minX) / w) * 1000) / 10,
          height: Math.round(((maxY - minY) / h) * 1000) / 10,
        }
      : { left: 21.5, top: 22.0, width: 55.7, height: 60.2 };

  return {
    dataUrl: canvas.toDataURL('image/png'),
    width: w,
    height: h,
    exteriorPixelsCleared,
    interiorPixelsCleared,
    portraitAperturePct,
  };
}
