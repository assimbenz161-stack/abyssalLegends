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


