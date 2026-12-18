export interface HeroFrameCutoutOptions {
  /** Tolerance (0-100) for exterior background flood-fill. Default 12 (tight & safe). */
  exteriorTolerance?: number;
  /** Tolerance (0-100) for inner circular portrait aperture flood-fill. Default 15. */
  centerTolerance?: number;
  /** Vertical ratio (0-1) of the circular portrait center inside the image. Default 0.44. */
  centerYRatio?: number;
  /** Soft edge feathering & background color decontamination. Default true. */
  decontaminateEdges?: boolean;
}

export interface HeroFrameExtractionResult {
  rgba: Uint8ClampedArray;
  width: number;
  height: number;
  exteriorKind: 'dark' | 'light' | 'custom';
  centerClearedPixels: number;
  exteriorClearedPixels: number;
}

function colorDist(
  r1: number,
  g1: number,
  b1: number,
  r2: number,
  g2: number,
  b2: number
): number {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt(dr * dr + dg * dg + db * db);
}

/**
 * Extracts an isolated hollow Hero Circle Frame from an RGBA buffer by:
 * 1. Auto-detecting exterior backdrop color (pure black, pure white, or chroma) and
 *    flood-filling from all perimeter pixels + lower-wing exterior pockets without
 *    bleeding into metal specular highlights or dark iron shadows.
 * 2. Flood-filling the hollow center portrait aperture from (0.5*w, centerYRatio*h)
 *    so the frame sits seamlessly over any live Hero character portrait.
 * 3. Applying 1px edge color decontamination & alpha feathering so no halo remains.
 */
export function extractHeroCircleFrameRgba(
  inputRgba: Uint8ClampedArray,
  width: number,
  height: number,
  options: HeroFrameCutoutOptions = {}
): HeroFrameExtractionResult {
  const out = new Uint8ClampedArray(inputRgba);
  const total = width * height;
  if (total === 0) {
    return {
      rgba: out,
      width,
      height,
      exteriorKind: 'dark',
      centerClearedPixels: 0,
      exteriorClearedPixels: 0,
    };
  }

  const extTol = Math.max(4, Math.min(80, options.exteriorTolerance ?? 12));
  const cenTol = Math.max(4, Math.min(80, options.centerTolerance ?? 15));
  const centerYRatio = Math.max(0.25, Math.min(0.65, options.centerYRatio ?? 0.44));
  const decontaminateEdges = options.decontaminateEdges ?? true;

  // Sample average corner color
  const corners = [
    0,
    (width - 1) * 4,
    (height - 1) * width * 4,
    ((height - 1) * width + (width - 1)) * 4,
  ];
  let extR = 0;
  let extG = 0;
  let extB = 0;
  for (const off of corners) {
    extR += out[off];
    extG += out[off + 1];
    extB += out[off + 2];
  }
  extR = Math.round(extR / corners.length);
  extG = Math.round(extG / corners.length);
  extB = Math.round(extB / corners.length);

  const extBrightness = (extR + extG + extB) / 3;
  const exteriorKind: 'dark' | 'light' | 'custom' =
    extBrightness <= 35 ? 'dark' : extBrightness >= 220 ? 'light' : 'custom';

  const extMaxDist = exteriorKind === 'dark' ? extTol * 1.45 : extTol * 2.4;
  const extFeatherDist = extMaxDist + 24;

  // 1. Exterior flood-fill from image border + small wing pockets that match exterior color
  const visitedExt = new Uint8Array(total);
  const queue = new Int32Array(total);
  let qHead = 0;
  let qTail = 0;

  const pushExtSeed = (x: number, y: number) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    const idx = y * width + x;
    if (visitedExt[idx]) return;
    const off = idx * 4;
    if (colorDist(out[off], out[off + 1], out[off + 2], extR, extG, extB) <= extMaxDist) {
      visitedExt[idx] = 1;
      queue[qTail++] = idx;
    }
  };

  for (let x = 0; x < width; x++) {
    pushExtSeed(x, 0);
    pushExtSeed(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    pushExtSeed(0, y);
    pushExtSeed(width - 1, y);
  }

  // Also check pockets trapped between the circular ring and bottom stat wings
  const pocketCoords: Array<[number, number]> = [
    [0.41, 0.89],
    [0.59, 0.89],
    [0.43, 0.86],
    [0.57, 0.86],
    [0.14, 0.56],
    [0.86, 0.56],
    [0.12, 0.62],
    [0.88, 0.62],
    [0.08, 0.55],
    [0.92, 0.55],
  ];
  for (const [rx, ry] of pocketCoords) {
    pushExtSeed(Math.round(width * rx), Math.round(height * ry));
  }

  let exteriorClearedPixels = 0;
  while (qHead < qTail) {
    const idx = queue[qHead++];
    const off = idx * 4;
    out[off + 3] = 0;
    exteriorClearedPixels++;

    const x = idx % width;
    const y = (idx - x) / width;
    const neighbors = [
      x > 0 ? idx - 1 : -1,
      x + 1 < width ? idx + 1 : -1,
      y > 0 ? idx - width : -1,
      y + 1 < height ? idx + width : -1,
    ];
    for (const nIdx of neighbors) {
      if (nIdx < 0 || visitedExt[nIdx]) continue;
      const nOff = nIdx * 4;
      const dist = colorDist(out[nOff], out[nOff + 1], out[nOff + 2], extR, extG, extB);
      if (dist <= extMaxDist) {
        visitedExt[nIdx] = 1;
        queue[qTail++] = nIdx;
      } else if (dist < extFeatherDist) {
        visitedExt[nIdx] = 2; // Fringe pixel for smooth alpha ramp
        const t = (dist - extMaxDist) / (extFeatherDist - extMaxDist);
        const targetAlpha = Math.round(255 * Math.pow(t, 1.35));
        if (targetAlpha < out[nOff + 3]) {
          out[nOff + 3] = targetAlpha;
          if (decontaminateEdges && exteriorKind === 'light' && t > 0.08) {
            // Remove bright white halo fringe by un-premultiplying against white
            out[nOff] = Math.max(0, Math.min(255, Math.round((out[nOff] - 255 * (1 - t)) / t)));
            out[nOff + 1] = Math.max(0, Math.min(255, Math.round((out[nOff + 1] - 255 * (1 - t)) / t)));
            out[nOff + 2] = Math.max(0, Math.min(255, Math.round((out[nOff + 2] - 255 * (1 - t)) / t)));
          }
        }
      }
    }
  }

  // 2. Center Portrait Aperture flood-fill from center point inside the ring
  const cx = Math.round(width * 0.5);
  const cy = Math.round(height * centerYRatio);
  const centerIdx = cy * width + cx;
  const cOff = centerIdx * 4;
  const cenR = out[cOff];
  const cenG = out[cOff + 1];
  const cenB = out[cOff + 2];
  const cenBrightness = (cenR + cenG + cenB) / 3;

  // Use a slightly deeper reach + crisp narrow feather so dark interior rim shadow doesn't haze the portrait
  const cenMaxDist = cenTol * 2.1;
  const cenFeatherDist = cenMaxDist + 8;

  const visitedCen = new Uint8Array(total);
  qHead = 0;
  qTail = 0;

  // Guard radius so center flood-fill stays strictly inside the ring opening (~41.5% of size)
  const maxHoleRadiusSq = Math.pow(Math.min(width, height) * 0.415, 2);

  if (out[cOff + 3] > 0) {
    visitedCen[centerIdx] = 1;
    queue[qTail++] = centerIdx;
  }

  let centerClearedPixels = 0;
  while (qHead < qTail) {
    const idx = queue[qHead++];
    const off = idx * 4;
    out[off + 3] = 0;
    centerClearedPixels++;

    const x = idx % width;
    const y = (idx - x) / width;
    const neighbors = [
      x > 0 ? idx - 1 : -1,
      x + 1 < width ? idx + 1 : -1,
      y > 0 ? idx - width : -1,
      y + 1 < height ? idx + width : -1,
    ];
    for (const nIdx of neighbors) {
      if (nIdx < 0 || visitedCen[nIdx] || visitedExt[nIdx] === 1) continue;
      const nx = nIdx % width;
      const ny = (nIdx - nx) / width;
      const dx = nx - cx;
      const dy = ny - cy;
      if (dx * dx + dy * dy > maxHoleRadiusSq) continue;

      const nOff = nIdx * 4;
      const dist = colorDist(out[nOff], out[nOff + 1], out[nOff + 2], cenR, cenG, cenB);
      if (dist <= cenMaxDist) {
        visitedCen[nIdx] = 1;
        queue[qTail++] = nIdx;
      } else if (dist < cenFeatherDist) {
        visitedCen[nIdx] = 2;
        const pixBright = (out[nOff] + out[nOff + 1] + out[nOff + 2]) / 3;
        // Strip residual dark compression halo pixels bordering a black center hole
        if (cenBrightness <= 25 && pixBright <= 24) {
          out[nOff + 3] = 0;
        } else {
          const t = (dist - cenMaxDist) / (cenFeatherDist - cenMaxDist);
          const targetAlpha = Math.round(255 * Math.pow(t, 1.15));
          if (targetAlpha < out[nOff + 3]) {
            out[nOff + 3] = targetAlpha;
          }
        }
      }
    }
  }

  // 3. Tiny stray white/dark pixel cleanup bordering cleared pixels (1 pass erosion-safe smooth)
  if (decontaminateEdges && exteriorKind === 'light') {
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        const idx = y * width + x;
        const off = idx * 4;
        if (out[off + 3] === 0) continue;
        // Count transparent 4-neighbors
        let tCount = 0;
        if (out[(idx - 1) * 4 + 3] === 0) tCount++;
        if (out[(idx + 1) * 4 + 3] === 0) tCount++;
        if (out[(idx - width) * 4 + 3] === 0) tCount++;
        if (out[(idx + width) * 4 + 3] === 0) tCount++;
        if (tCount >= 3) {
          out[off + 3] = 0;
        } else if (tCount >= 1) {
          const d = colorDist(out[off], out[off + 1], out[off + 2], extR, extG, extB);
          if (d < extFeatherDist + 35) {
            out[off + 3] = Math.min(out[off + 3], 130);
            out[off] = Math.round(out[off] * 0.72);
            out[off + 1] = Math.round(out[off + 1] * 0.72);
            out[off + 2] = Math.round(out[off + 2] * 0.72);
          }
        }
      }
    }
  }

  return {
    rgba: out,
    width,
    height,
    exteriorKind,
    centerClearedPixels,
    exteriorClearedPixels,
  };
}

export const HERO_FRAME_SOLID_BACKDROP_PROMPT = [
  'Empty dark-fantasy circular Hero medallion bezel frame ONLY, centered 1:1 square icon.',
  'Hammered antique bronze or spiked iron ring etched with arcane runes, cardinal diamond clasps, and two empty dark slate wing stat plaques along the bottom edge flanking a center gem clasp.',
  'STRICT CUTOUT RULE: Totally HOLLOW empty center inside the ring (pure solid #000000 black) and pure flat solid #FFFFFF white (for bronze/gold rings) or #000000 black (for bright steel) outside the outer rim.',
  'NO character portrait, NO face, NO numbers, NO floating stat icons baked inside—leave sockets and wing plaques blank so live Hero portraits and stats stay dynamic.',
].join(' ');

export interface BrowserHeroFrameCutoutOutput {
  dataUrl: string;
  width: number;
  height: number;
  exteriorKind: 'dark' | 'light' | 'custom';
  centerClearedPixels: number;
  exteriorClearedPixels: number;
}

/**
 * Browser-side Extract Auto helper: loads any uploaded image or URL into an offscreen
 * HTML5 canvas (normalized <= 512px), carves exterior backdrop + center portrait hole
 * into genuine alpha transparency, and returns a clean PNG data URL.
 */
export async function extractHeroCircleFrameFromImageUrl(
  imageSrc: string,
  options: HeroFrameCutoutOptions & { maxDimension?: number } = {}
): Promise<BrowserHeroFrameCutoutOutput> {
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    throw new Error('Browser canvas API is required for extractHeroCircleFrameFromImageUrl.');
  }

  const maxDimension = Math.max(128, Math.min(1024, options.maxDimension ?? 512));

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode Hero frame image source.'));
    el.src = imageSrc;
  });

  const srcW = img.naturalWidth || img.width || 512;
  const srcH = img.naturalHeight || img.height || 512;
  const scale = Math.min(1, maxDimension / Math.max(srcW, srcH));
  const targetW = Math.max(64, Math.round(srcW * scale));
  const targetH = Math.max(64, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context.');
  }

  ctx.clearRect(0, 0, targetW, targetH);
  ctx.drawImage(img, 0, 0, targetW, targetH);
  const imageData = ctx.getImageData(0, 0, targetW, targetH);

  const extracted = extractHeroCircleFrameRgba(
    imageData.data,
    targetW,
    targetH,
    options
  );

  const outData = new ImageData(
    new Uint8ClampedArray(extracted.rgba),
    targetW,
    targetH
  );
  ctx.putImageData(outData, 0, 0);

  return {
    dataUrl: canvas.toDataURL('image/png'),
    width: targetW,
    height: targetH,
    exteriorKind: extracted.exteriorKind,
    centerClearedPixels: extracted.centerClearedPixels,
    exteriorClearedPixels: extracted.exteriorClearedPixels,
  };
}

/**
 * General Extract Auto (exterior solid backdrop -> transparent PNG) for medallions,
 * runes, emblems, banners, or custom styles WITHOUT punching out the center subject.
 */
export function extractAutoSolidBackdropRgba(
  inputRgba: Uint8ClampedArray,
  width: number,
  height: number,
  options: { exteriorTolerance?: number; decontaminateEdges?: boolean } = {}
): {
  rgba: Uint8ClampedArray;
  width: number;
  height: number;
  exteriorKind: 'dark' | 'light' | 'custom';
  exteriorClearedPixels: number;
} {
  const out = new Uint8ClampedArray(inputRgba);
  const total = width * height;
  if (total === 0) {
    return { rgba: out, width, height, exteriorKind: 'dark', exteriorClearedPixels: 0 };
  }

  const extTol = Math.max(4, Math.min(80, options.exteriorTolerance ?? 16));
  const decontaminateEdges = options.decontaminateEdges ?? true;

  const corners = [
    0,
    (width - 1) * 4,
    (height - 1) * width * 4,
    ((height - 1) * width + (width - 1)) * 4,
  ];
  let extR = 0;
  let extG = 0;
  let extB = 0;
  for (const off of corners) {
    extR += out[off];
    extG += out[off + 1];
    extB += out[off + 2];
  }
  extR = Math.round(extR / corners.length);
  extG = Math.round(extG / corners.length);
  extB = Math.round(extB / corners.length);

  const extBrightness = (extR + extG + extB) / 3;
  const exteriorKind: 'dark' | 'light' | 'custom' =
    extBrightness <= 38 ? 'dark' : extBrightness >= 218 ? 'light' : 'custom';

  const extMaxDist = exteriorKind === 'dark' ? extTol * 1.45 : extTol * 2.25;
  const extFeatherDist = extMaxDist + 22;

  const visitedExt = new Uint8Array(total);
  const queue = new Int32Array(total);
  let qHead = 0;
  let qTail = 0;

  const pushExtSeed = (x: number, y: number) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return;
    const idx = y * width + x;
    if (visitedExt[idx]) return;
    const off = idx * 4;
    if (colorDist(out[off], out[off + 1], out[off + 2], extR, extG, extB) <= extMaxDist) {
      visitedExt[idx] = 1;
      queue[qTail++] = idx;
    }
  };

  for (let x = 0; x < width; x++) {
    pushExtSeed(x, 0);
    pushExtSeed(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    pushExtSeed(0, y);
    pushExtSeed(width - 1, y);
  }

  let exteriorClearedPixels = 0;
  while (qHead < qTail) {
    const idx = queue[qHead++];
    const off = idx * 4;
    out[off + 3] = 0;
    exteriorClearedPixels++;

    const x = idx % width;
    const y = (idx - x) / width;
    const neighbors = [
      x > 0 ? idx - 1 : -1,
      x + 1 < width ? idx + 1 : -1,
      y > 0 ? idx - width : -1,
      y + 1 < height ? idx + width : -1,
    ];
    for (const nIdx of neighbors) {
      if (nIdx < 0 || visitedExt[nIdx]) continue;
      const nOff = nIdx * 4;
      const dist = colorDist(out[nOff], out[nOff + 1], out[nOff + 2], extR, extG, extB);
      if (dist <= extMaxDist) {
        visitedExt[nIdx] = 1;
        queue[qTail++] = nIdx;
      } else if (dist < extFeatherDist) {
        visitedExt[nIdx] = 2;
        const t = (dist - extMaxDist) / (extFeatherDist - extMaxDist);
        const targetAlpha = Math.round(255 * Math.pow(t, 1.35));
        if (targetAlpha < out[nOff + 3]) {
          out[nOff + 3] = targetAlpha;
          if (decontaminateEdges && exteriorKind === 'light' && t > 0.08) {
            out[nOff] = Math.max(0, Math.min(255, Math.round((out[nOff] - 255 * (1 - t)) / t)));
            out[nOff + 1] = Math.max(0, Math.min(255, Math.round((out[nOff + 1] - 255 * (1 - t)) / t)));
            out[nOff + 2] = Math.max(0, Math.min(255, Math.round((out[nOff + 2] - 255 * (1 - t)) / t)));
          }
        }
      }
    }
  }

  return {
    rgba: out,
    width,
    height,
    exteriorKind,
    exteriorClearedPixels,
  };
}

export async function extractAutoSolidBackdropFromImageUrl(
  imageSrc: string,
  options: { exteriorTolerance?: number; decontaminateEdges?: boolean; maxDimension?: number } = {}
): Promise<{
  dataUrl: string;
  width: number;
  height: number;
  exteriorKind: 'dark' | 'light' | 'custom';
  exteriorClearedPixels: number;
}> {
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    throw new Error('Browser canvas API is required for extractAutoSolidBackdropFromImageUrl.');
  }

  const maxDimension = Math.max(128, Math.min(1024, options.maxDimension ?? 768));

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode image source for Extract Auto.'));
    el.src = imageSrc;
  });

  const srcW = img.naturalWidth || img.width || 512;
  const srcH = img.naturalHeight || img.height || 512;
  const scale = Math.min(1, maxDimension / Math.max(srcW, srcH));
  const targetW = Math.max(64, Math.round(srcW * scale));
  const targetH = Math.max(64, Math.round(srcH * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetW;
  canvas.height = targetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Could not acquire 2D canvas context.');
  }

  ctx.clearRect(0, 0, targetW, targetH);
  ctx.drawImage(img, 0, 0, targetW, targetH);
  const imageData = ctx.getImageData(0, 0, targetW, targetH);

  const extracted = extractAutoSolidBackdropRgba(
    imageData.data,
    targetW,
    targetH,
    options
  );

  const outData = new ImageData(
    new Uint8ClampedArray(extracted.rgba),
    targetW,
    targetH
  );
  ctx.putImageData(outData, 0, 0);

  return {
    dataUrl: canvas.toDataURL('image/png'),
    width: targetW,
    height: targetH,
    exteriorKind: extracted.exteriorKind,
    exteriorClearedPixels: extracted.exteriorClearedPixels,
  };
}

export const ACIDIC_CORROSION_SOURCE_URL = '/assets/aistudio/image_47df81f1.png';
export const ACIDIC_CORROSION_FRAME_URL = '/assets/vfx/extract_y/acidic_corrosion_frame.webp';

export const CARD_BORDER_LAYER_PROMPT = [
  'General reusable Acidic Corrosion card-border VFX layer (1:1 transparent RGBA overlay frame).',
  'Extract glowing lime-chartreuse (#a3e635 / #bef264) and deep emerald (#15803d) acid veins, bubbling drips, and toxic corrosion wisps wrapping all 4 outer card edges & corners.',
  'Clear 100% of exterior backdrop, card metal frame, corner stat orbs, and central character portrait to pure alpha=0 so the glowing green layer wraps cleanly onto ANY card.',
].join(' ');

export interface CardBorderCutoutOptions {
  /** Sensitivity (0-100) for green/chartreuse/emerald corrosion retention. Default 56. */
  chromaSensitivity?: number;
  /** Width of the perimeter border band (0.06-0.22 of card size) kept around edges. Default 0.125. */
  borderBandRatio?: number;
  /** Auto-crop outer slate/text margin to the detected card frame bounds. Default true. */
  cropToCardBounds?: boolean;
  /** Mirror top-left acid wisps softly across empty top-right badge gap. Default true. */
  bridgeTopRightCorner?: boolean;
}

export interface CardBorderExtractionResult {
  rgba: Uint8ClampedArray;
  width: number;
  height: number;
  keptBorderPixels: number;
  clearedInteriorPixels: number;
  bounds: { x: number; y: number; width: number; height: number };
}

function rgbToHueDeg(r: number, g: number, b: number): { hue: number; sat: number; val: number } {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const sat = max === 0 ? 0 : d / max;
  const val = max / 255;
  let hue = 0;
  if (d > 0) {
    if (max === r) {
      hue = ((g - b) / d) % 6;
    } else if (max === g) {
      hue = (b - r) / d + 2;
    } else {
      hue = (r - g) / d + 4;
    }
    hue *= 60;
    if (hue < 0) hue += 360;
  }
  return { hue, sat, val };
}

/**
 * Extracts a general, card-agnostic glowing green corrosion / elemental border overlay
 * from a card screenshot or frame sheet:
 * 1. Detects the outer chromatic border bounds (ignoring caption headers above the card).
 * 2. Preserves vivid lime, chartreuse, and emerald corrosion tendrils/aura around the perimeter.
 * 3. Strips slate exterior backdrop, neutral/gold card metalwork, stats, and center portrait to alpha=0.
 * 4. Optionally mirrors sparse top-right badge cutouts from the upper-left corner so all 4 corners glow evenly.
 */
export function extractCardBorderLayerRgba(
  inputRgba: Uint8ClampedArray,
  width: number,
  height: number,
  options: CardBorderCutoutOptions = {}
): CardBorderExtractionResult {
  if (width <= 0 || height <= 0 || inputRgba.length === 0) {
    return {
      rgba: new Uint8ClampedArray(0),
      width: 0,
      height: 0,
      keptBorderPixels: 0,
      clearedInteriorPixels: 0,
      bounds: { x: 0, y: 0, width: 0, height: 0 },
    };
  }

  const sensitivity = Math.max(10, Math.min(100, options.chromaSensitivity ?? 56));
  const bandRatio = Math.max(0.06, Math.min(0.24, options.borderBandRatio ?? 0.125));
  const cropToBounds = options.cropToCardBounds ?? true;
  const bridgeTopRight = options.bridgeTopRightCorner ?? true;

  // 1. Auto-detect card border bounding box via strong green-chroma rim pixels
  let minX = width;
  let maxX = -1;
  let minY = height;
  let maxY = -1;
  const startScanY = cropToBounds ? Math.floor(height * 0.08) : 0;

  if (cropToBounds) {
    for (let y = startScanY; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const off = (y * width + x) * 4;
        const a = inputRgba[off + 3];
        if (a < 25) continue;
        const r = inputRgba[off];
        const g = inputRgba[off + 1];
        const b = inputRgba[off + 2];
        if (g > b + 20 && g >= r * 0.84 && g >= 52) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
  }

  const hasValidCrop =
    cropToBounds &&
    maxX > minX + width * 0.35 &&
    maxY > minY + height * 0.35;

  const pad = hasValidCrop ? Math.max(4, Math.round(Math.min(width, height) * 0.014)) : 0;
  const bx = hasValidCrop ? Math.max(0, minX - pad) : 0;
  const by = hasValidCrop ? Math.max(0, minY - pad) : 0;
  const bx2 = hasValidCrop ? Math.min(width - 1, maxX + pad) : width - 1;
  const by2 = hasValidCrop ? Math.min(height - 1, maxY + pad) : height - 1;
  const cw = bx2 - bx + 1;
  const ch = by2 - by + 1;

  const out = new Uint8ClampedArray(cw * ch * 4);
  const sensScale = 0.65 + (sensitivity / 100) * 0.75; // ~1.07 at default 56

  let keptBorderPixels = 0;
  let clearedInteriorPixels = 0;

  for (let y = 0; y < ch; y++) {
    const srcY = by + y;
    const ny = ch > 1 ? y / (ch - 1) : 0.5;
    const edgeDistY = Math.min(ny, 1 - ny);

    for (let x = 0; x < cw; x++) {
      const srcX = bx + x;
      const srcOff = (srcY * width + srcX) * 4;
      const dstOff = (y * cw + x) * 4;

      const origAlpha = inputRgba[srcOff + 3];
      if (origAlpha < 12) continue;

      const r = inputRgba[srcOff];
      const g = inputRgba[srcOff + 1];
      const b = inputRgba[srcOff + 2];

      const nx = cw > 1 ? x / (cw - 1) : 0.5;
      const edgeDistX = Math.min(nx, 1 - nx);
      const edgeMin = Math.min(edgeDistX, edgeDistY);
      // Smooth continuous boost toward corners so there is zero rectangular seam
      const cornerDiag = Math.sqrt(edgeDistX * edgeDistX + edgeDistY * edgeDistY);
      const cornerBoost = 1 + 0.42 * Math.max(0, Math.min(1, 1 - cornerDiag / 0.28));

      const effectiveBand = bandRatio * cornerBoost;
      if (edgeMin > effectiveBand + 0.03) {
        clearedInteriorPixels++;
        continue;
      }

      const { hue, sat } = rgbToHueDeg(r, g, b);
      // Vivid green / chartreuse / emerald corrosion range (~60°-156°); strip grey-green slate mist (sat < 0.25)
      if (hue < 60 || hue > 158 || sat < 0.25) {
        clearedInteriorPixels++;
        continue;
      }

      // Compute green dominance relative to red & blue channels
      const greenVsBlue = g - b;
      const greenVsRed = g - r * 0.78;
      const greenSignal = (greenVsBlue * 1.1 + greenVsRed * 0.95) * sensScale;
      if (greenSignal < 36 || g < b + 18) {
        clearedInteriorPixels++;
        continue;
      }

      // Smooth falloff as pixels step further inward from card rim toward portrait center
      const rimFalloff =
        edgeMin <= effectiveBand * 0.68
          ? 1
          : Math.max(
              0,
              Math.min(1, 1 - (edgeMin - effectiveBand * 0.68) / (effectiveBand * 0.32 + 0.03))
            );

      // Hue confidence peaks in 72°-136° (chartreuse/toxic lime) and tapers cleanly at edges
      const hueConfidence =
        hue < 70
          ? Math.max(0, (hue - 60) / 10)
          : hue > 142
            ? Math.max(0, (158 - hue) / 16)
            : 1;

      const chromaStrength = Math.min(1, (greenSignal - 32) / 118);
      const rawAlpha = Math.round(
        255 * Math.pow(chromaStrength, 0.78) * rimFalloff * hueConfidence * (origAlpha / 255)
      );

      if (rawAlpha <= 14) {
        clearedInteriorPixels++;
        continue;
      }

      // Boost saturated toxic-lime / emerald pigment on semi-transparent fringes so no grey slate halo remains
      const glowLift = rawAlpha < 210 ? 1 + (1 - rawAlpha / 210) * 0.45 : 1;
      out[dstOff] = Math.min(255, Math.round(r * (glowLift * 0.86)));
      out[dstOff + 1] = Math.min(255, Math.round(Math.max(g * glowLift + 14, 96)));
      out[dstOff + 2] = Math.min(255, Math.round(b * 0.55));
      out[dstOff + 3] = Math.min(255, rawAlpha);
      keptBorderPixels++;
    }
  }

  // 2. Smoothly mirror upper-left & top-center corrosion tendrils across empty top-right badge pocket
  if (bridgeTopRight && cw > 32 && ch > 32) {
    const blendStartX = Math.floor(cw * 0.66);
    const fullStartX = Math.floor(cw * 0.76);
    const trEndY = Math.floor(ch * 0.24);
    for (let y = 0; y < trEndY; y++) {
      const yFade = y < trEndY * 0.7 ? 1 : Math.max(0, 1 - (y - trEndY * 0.7) / (trEndY * 0.3));
      for (let x = blendStartX; x < cw; x++) {
        const dstOff = (y * cw + x) * 4;
        const xFade = x >= fullStartX ? 1 : (x - blendStartX) / Math.max(1, fullStartX - blendStartX);
        const mirrorX = cw - 1 - x;
        const srcOff = (y * cw + mirrorX) * 4;
        const srcA = Math.round(out[srcOff + 3] * 0.82 * xFade * yFade);
        if (srcA > out[dstOff + 3] && srcA > 18) {
          out[dstOff] = out[srcOff];
          out[dstOff + 1] = out[srcOff + 1];
          out[dstOff + 2] = out[srcOff + 2];
          out[dstOff + 3] = srcA;
          keptBorderPixels++;
        }
      }
    }
  }

  return {
    rgba: out,
    width: cw,
    height: ch,
    keptBorderPixels,
    clearedInteriorPixels,
    bounds: { x: bx, y: by, width: cw, height: ch },
  };
}

/**
 * Browser-side Extract Auto helper for General Card-Border VFX layers:
 * loads any screenshot or asset into Canvas, carves the glowing green corrosion rim
 * cleanly into a transparent PNG data URL without keeping background or interior card art.
 */
export async function extractCardBorderLayerFromImageUrl(
  imageSrc: string,
  options: CardBorderCutoutOptions & { maxDimension?: number } = {}
): Promise<BrowserHeroFrameCutoutOutput> {
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    throw new Error('Browser canvas API is required for extractCardBorderLayerFromImageUrl.');
  }

  const maxDimension = Math.max(128, Math.min(1024, options.maxDimension ?? 640));

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = 'anonymous';
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not decode card border image source.'));
    el.src = imageSrc;
  });

  const srcW = img.naturalWidth || img.width || 512;
  const srcH = img.naturalHeight || img.height || 620;
  const scale = Math.min(1, maxDimension / Math.max(srcW, srcH));
  const drawW = Math.max(64, Math.round(srcW * scale));
  const drawH = Math.max(64, Math.round(srcH * scale));

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = drawW;
  srcCanvas.height = drawH;
  const srcCtx = srcCanvas.getContext('2d');
  if (!srcCtx) {
    throw new Error('Could not acquire 2D canvas context.');
  }

  srcCtx.clearRect(0, 0, drawW, drawH);
  srcCtx.drawImage(img, 0, 0, drawW, drawH);
  const imageData = srcCtx.getImageData(0, 0, drawW, drawH);

  const extracted = extractCardBorderLayerRgba(imageData.data, drawW, drawH, options);

  const outCanvas = document.createElement('canvas');
  outCanvas.width = Math.max(1, extracted.width);
  outCanvas.height = Math.max(1, extracted.height);
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) {
    throw new Error('Could not acquire output 2D canvas context.');
  }

  if (extracted.width > 0 && extracted.height > 0) {
    const outData = new ImageData(
      new Uint8ClampedArray(extracted.rgba),
      extracted.width,
      extracted.height
    );
    outCtx.putImageData(outData, 0, 0);
  }

  return {
    dataUrl: outCanvas.toDataURL('image/png'),
    width: extracted.width,
    height: extracted.height,
    exteriorKind: 'dark',
    centerClearedPixels: extracted.clearedInteriorPixels,
    exteriorClearedPixels: extracted.keptBorderPixels,
  };
}



