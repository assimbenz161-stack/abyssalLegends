export const SUPER_POWER_SHEET_URL = '/assets/aistudio/image_953d8d59.png';
export const EXTRACT_Z3_HERO_URL =
  '/src/assets/images/terrabane_lvl6_z3_hero_final_1797424992020.jpg';

export interface ExtractZ3HeroSprite {
  canvas: HTMLCanvasElement;
  /** Normalized X of the hero's body centerline inside `canvas`. */
  centerXPct: number;
  /** Normalized X of the hero's outstretched glowing palm inside `canvas`. */
  handXPct: number;
  /** Normalized Y of the hero's outstretched glowing palm inside `canvas`. */
  handYPct: number;
}

export interface ExtractZ3RockSprite {
  canvas: HTMLCanvasElement;
  /** Normalized X of the leading boulder head inside `canvas`. */
  headXPct: number;
  /** Normalized Y of the leading boulder head inside `canvas`. */
  headYPct: number;
  /** Natural travel angle (radians) of this rock in the source sheet. */
  naturalAngleRad: number;
}

export interface ExtractZ3SuperAssets {
  /** 6 full panel canvases `[0..5]` with dark smoke & rectangular borders feathered away for pure screen blending. */
  frames: HTMLCanvasElement[];
  /** Whole upright armored Hero with both curved helmet horns, both hands, twin flame wings, and outstretched casting palm. */
  hero: ExtractZ3HeroSprite;
  /** Tier 1 blazing rock stream from Panel 1 with smoke & box edges dissolved. */
  tier1Stream: HTMLCanvasElement;
  /** 7 real painted molten rock+tail sprites cropped cleanly with transparent edges. */
  rockSprites: ExtractZ3RockSprite[];
}

let cachedAssets: ExtractZ3SuperAssets | null = null;
let loadPromise: Promise<ExtractZ3SuperAssets | null> | null = null;

// Exact normalized panel coordinates inside image_953d8d59.png (1344x756) excluding white grid lines.
const PANEL_COLS: ReadonlyArray<[number, number]> = [
  [27 / 1344, 444 / 1344],
  [463 / 1344, 880 / 1344],
  [900 / 1344, 1316 / 1344],
];
const PANEL_ROWS: ReadonlyArray<[number, number]> = [
  [26 / 756, 368 / 756],
  [388 / 756, 730 / 756],
];

// Full-body upright Terrabane LVL 6 Extract Z3 Hero coordinates (1024x1024)
const DEDICATED_HERO_METRICS = {
  centerXPct: 518 / 1024,
  handXPct: 827 / 1024,
  handYPct: 396 / 1024,
};

// Legacy Panel 0 fallback crop if dedicated hero fails to load
const HERO_RIGHT_NORM = {
  x0: 27 / 1344,
  y0: 27 / 756,
  x1: 184 / 1344,
  y1: 368 / 756,
  leftMirrorWidthPx: 96,
  /** True vertical anatomical centerline offset from x0 (34 - 27 = 7px at 1344px width). */
  centerOffsetPx: 7,
  /** Center of outstretched glowing palm in image_953d8d59.png: (154, 166) */
  palmSrcX: 154,
  palmSrcY: 166,
};

const TIER1_STREAM_NORM = {
  x0: 562 / 1344,
  y0: 27 / 756,
  x1: 880 / 1344,
  y1: 368 / 756,
};

const ROCK_SPRITE_CROPS: ReadonlyArray<{
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  headXPct: number;
  headYPct: number;
  naturalAngleRad: number;
}> = [
  // Panel 1 isolated rocks (0..3)
  {
    x0: 685 / 1344,
    y0: 148 / 756,
    x1: 872 / 1344,
    y1: 252 / 756,
    headXPct: 0.84,
    headYPct: 0.48,
    naturalAngleRad: 0.02,
  },
  {
    x0: 640 / 1344,
    y0: 66 / 756,
    x1: 812 / 1344,
    y1: 146 / 756,
    headXPct: 0.8,
    headYPct: 0.48,
    naturalAngleRad: -0.26,
  },
  {
    x0: 642 / 1344,
    y0: 254 / 756,
    x1: 795 / 1344,
    y1: 336 / 756,
    headXPct: 0.78,
    headYPct: 0.5,
    naturalAngleRad: 0.3,
  },
  {
    x0: 578 / 1344,
    y0: 84 / 756,
    x1: 645 / 1344,
    y1: 128 / 756,
    headXPct: 0.74,
    headYPct: 0.52,
    naturalAngleRad: -0.22,
  },
  // Panel 2 giant upgraded volcanic meteors (4..6)
  {
    x0: 1095 / 1344,
    y0: 42 / 756,
    x1: 1236 / 1344,
    y1: 138 / 756,
    headXPct: 0.78,
    headYPct: 0.48,
    naturalAngleRad: -0.24,
  },
  {
    x0: 1120 / 1344,
    y0: 148 / 756,
    x1: 1312 / 1344,
    y1: 256 / 756,
    headXPct: 0.83,
    headYPct: 0.49,
    naturalAngleRad: 0.02,
  },
  {
    x0: 1105 / 1344,
    y0: 266 / 756,
    x1: 1245 / 1344,
    y1: 350 / 756,
    headXPct: 0.78,
    headYPct: 0.5,
    naturalAngleRad: 0.28,
  },
];

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / Math.max(1e-5, edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Flood-fills ONLY pure black backdrop pixels (`maxC <= 13, sat <= 8`) and outer white border pixels
 * from the crop perimeter so the Hero's dark obsidian armor and dark volcanic rock cores remain 100% solid.
 */
function cutPureBlackBackdrop(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  blackMaxC = 14
): void {
  const total = width * height;
  if (total <= 0) return;

  const isBg = (idx: number, fromOuterRing: boolean): boolean => {
    const o = idx * 4;
    if (rgba[o + 3] < 20) return true;
    const r = rgba[o];
    const g = rgba[o + 1];
    const b = rgba[o + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC - minC;

    if (maxC <= blackMaxC && sat <= 10) return true;
    if (fromOuterRing && minC >= 205 && sat <= 30) return true;
    return false;
  };

  const bgMask = new Uint8Array(total);
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const tryEnqueue = (idx: number, outer: boolean) => {
    if (visited[idx]) return;
    visited[idx] = 1;
    if (isBg(idx, outer)) {
      bgMask[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < width; x++) {
    tryEnqueue(x, true);
    if (height > 1) tryEnqueue((height - 1) * width + x, true);
  }
  for (let y = 1; y < height - 1; y++) {
    tryEnqueue(y * width, true);
    if (width > 1) tryEnqueue(y * width + (width - 1), true);
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % width;
    const y = (idx - x) / width;
    const outer = x < 4 || x >= width - 4 || y < 4 || y >= height - 4;
    if (x > 0) tryEnqueue(idx - 1, outer);
    if (x + 1 < width) tryEnqueue(idx + 1, outer);
    if (y > 0) tryEnqueue(idx - width, outer);
    if (y + 1 < height) tryEnqueue(idx + width, outer);
  }

  for (let i = 0; i < total; i++) {
    if (bgMask[i]) {
      rgba[i * 4 + 3] = 0;
    }
  }

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = y * width + x;
      if (bgMask[idx]) continue;
      const touchingBg =
        bgMask[idx - 1] || bgMask[idx + 1] || bgMask[idx - width] || bgMask[idx + width];
      if (!touchingBg) continue;
      const o = idx * 4;
      const maxC = Math.max(rgba[o], rgba[o + 1], rgba[o + 2]);
      const sat = maxC - Math.min(rgba[o], rgba[o + 1], rgba[o + 2]);
      if (maxC <= Math.max(28, blackMaxC + 16) && sat <= 16) {
        rgba[o + 3] = Math.round(rgba[o + 3] * 0.48);
      }
    }
  }
}

/**
 * Dissolves dark smoky ash & optionally applies a soft 20%-margin elliptical vignette feather
 * so energy streams, portals, and floating rocks never show a hard rectangular picture frame.
 */
function dissolveSmokeAndFeatherBorders(
  rgba: Uint8ClampedArray,
  w: number,
  h: number,
  featherBorders: boolean
): void {
  for (let y = 0; y < h; y++) {
    const ny = (y / Math.max(1, h - 1) - 0.5) * 2; // -1..1
    for (let x = 0; x < w; x++) {
      const o = (y * w + x) * 4;
      let a = rgba[o + 3];
      if (a === 0) continue;

      const r = rgba[o];
      const g = rgba[o + 1];
      const b = rgba[o + 2];
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const sat = maxC - minC;
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;

      // Fade out neutral low-saturation smoke clouds while preserving bright flame & obsidian rock cores
      if (sat < 30 && luma < 56) {
        const smokeAlpha = smoothstep(18, 56, luma);
        a = Math.round(a * smokeAlpha);
      } else if (maxC < 26) {
        a = Math.round(a * smoothstep(12, 26, maxC));
      }

      if (featherBorders && a > 0) {
        const nx = (x / Math.max(1, w - 1) - 0.5) * 2; // -1..1
        // Soft radial/elliptical feather + generous margin taper so 0 straight box edges survive
        const dist = Math.hypot(nx * 0.94, ny * 0.98);
        const radialMask = 1 - smoothstep(0.6, 1.0, dist);
        const edgeX = Math.min(x, w - 1 - x) / Math.max(1, w * 0.14);
        const edgeY = Math.min(y, h - 1 - y) / Math.max(1, h * 0.18);
        const marginMask = Math.min(1, edgeX) * Math.min(1, edgeY);
        a = Math.round(a * radialMask * marginMask);
      }

      rgba[o + 3] = a;
    }
  }
}

function cropNormalizedRegion(
  img: HTMLImageElement,
  x0Norm: number,
  y0Norm: number,
  x1Norm: number,
  y1Norm: number,
  postProcess?: (rgba: Uint8ClampedArray, w: number, h: number) => void
): HTMLCanvasElement {
  const natW = img.naturalWidth || img.width || 1344;
  const natH = img.naturalHeight || img.height || 756;
  const sx = Math.max(0, Math.round(x0Norm * natW));
  const sy = Math.max(0, Math.round(y0Norm * natH));
  const sw = Math.max(2, Math.round((x1Norm - x0Norm) * natW));
  const sh = Math.max(2, Math.round((y1Norm - y0Norm) * natH));

  const canvas = document.createElement('canvas');
  canvas.width = sw;
  canvas.height = sh;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
  const imgData = ctx.getImageData(0, 0, sw, sh);
  cutPureBlackBackdrop(imgData.data, sw, sh);
  postProcess?.(imgData.data, sw, sh);
  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

/**
 * Builds a complete, whole, non-cut-in-half Hero sprite from Panel 0:
 * - Removes dark floating stones/halo behind his head while keeping his blazing flame crown & wings.
 * - Keeps his complete original helmet (`x = 27..62`) strictly single (never duplicated!).
 * - Mirrors his blazing left flame wing, left chest, full left spiked shoulder pauldron, waist, and legs.
 * - Attaches a real painted obsidian bicep + armored elbow + forearm bent naturally under his left pauldron.
 */
function buildWholeHeroSprite(img: HTMLImageElement): ExtractZ3HeroSprite {
  const natW = img.naturalWidth || img.width || 1344;
  const natH = img.naturalHeight || img.height || 756;
  const scaleX = natW / 1344;
  const scaleY = natH / 756;

  // Clean right-side Hero cutout (obsidian armor & magma core kept 100% solid)
  const rightHalf = cropNormalizedRegion(
    img,
    HERO_RIGHT_NORM.x0,
    HERO_RIGHT_NORM.y0,
    HERO_RIGHT_NORM.x1,
    HERO_RIGHT_NORM.y1,
    (rgba, w, h) => {
      const helmetRightPx = Math.round(35 * scaleX); // orig x = 62
      const helmetTopPx = Math.round(91 * scaleY); // orig y = 118
      const skyBottomPx = Math.round(138 * scaleY); // orig y = 165

      for (let y = 0; y < h; y++) {
        const yNorm = y / h;
        for (let x = 0; x < w; x++) {
          const xNorm = x / w;
          const o = (y * w + x) * 4;
          let a = rgba[o + 3];
          if (a === 0) continue;

          // 1. Remove dark orbiting rocks & dark smoky rings above/behind his head while keeping bright fire crown/wings
          const inUpperSky = y < helmetTopPx || (y < skyBottomPx && x > helmetRightPx);
          if (inUpperSky) {
            const r = rgba[o];
            const g = rgba[o + 1];
            const b = rgba[o + 2];
            const maxC = Math.max(r, g, b);
            const sat = maxC - Math.min(r, g, b);
            const fireAlpha = smoothstep(32, 52, sat) * smoothstep(96, 132, r);
            a = Math.round(a * fireAlpha);
          }

          // 2. Trim stray floating rocks/fireballs beyond his palm or far lower-right
          if (yNorm >= 0.43 && xNorm > 0.85) {
            const fade = Math.max(0, 1 - (xNorm - 0.85) / 0.11);
            a = Math.round(a * fade);
          } else if (yNorm > 0.54 && xNorm > 0.72) {
            const fade = Math.max(0, 1 - (xNorm - 0.72) / 0.14);
            a = Math.round(a * fade);
          } else if (yNorm > 0.74 && xNorm > 0.62) {
            const fade = Math.max(0, 1 - (xNorm - 0.62) / 0.14);
            a = Math.round(a * fade);
          }

          rgba[o + 3] = a;
        }
      }
    }
  );

  // Extract his real painted obsidian arm segment (`orig x = 112..146, y = 173..197`) for his left bicep/elbow/forearm
  const armSegment = cropNormalizedRegion(
    img,
    112 / 1344,
    173 / 756,
    146 / 1344,
    197 / 756,
    (rgba, w, h) => {
      for (let y = 0; y < h; y++) {
        const yNorm = y / h;
        for (let x = 0; x < w; x++) {
          const xNorm = x / w;
          const o = (y * w + x) * 4;
          const r = rgba[o];
          const maxC = Math.max(r, rgba[o + 1], rgba[o + 2]);
          const sat = maxC - Math.min(r, rgba[o + 1], rgba[o + 2]);
          // Strip bright orange wing flame bleeding onto upper arm border
          if (yNorm < 0.25 && sat > 40 && r > 120) {
            rgba[o + 3] = 0;
          }
          // Softly taper left/right ends so bicep & gauntlet joints blend cleanly
          const endFade = Math.min(1, xNorm / 0.16, (1 - xNorm) / 0.16);
          const vertFade = Math.min(1, yNorm / 0.14, (1 - yNorm) / 0.14);
          rgba[o + 3] = Math.round(rgba[o + 3] * endFade * vertFade);
        }
      }
    }
  );

  const rightW = rightHalf.width;
  const h = rightHalf.height;
  const leftW = Math.round(HERO_RIGHT_NORM.leftMirrorWidthPx * scaleX);
  const fullW = leftW + rightW;

  const fullCanvas = document.createElement('canvas');
  fullCanvas.width = fullW;
  fullCanvas.height = h;
  const fullCtx = fullCanvas.getContext('2d');
  const rightCtx = rightHalf.getContext('2d');
  if (!fullCtx || !rightCtx) {
    return {
      canvas: rightHalf,
      centerXPct: 0.15,
      handXPct: 127 / Math.max(1, rightW),
      handYPct: 139 / Math.max(1, h),
    };
  }

  const srcData = rightCtx.getImageData(0, 0, rightW, h).data;
  const dstImg = fullCtx.createImageData(fullW, h);
  const dst = dstImg.data;

  // 1. Copy right half directly starting at leftW
  for (let y = 0; y < h; y++) {
    for (let dx = 0; dx < rightW; dx++) {
      const sOff = (y * rightW + dx) * 4;
      const dOff = (y * fullW + (leftW + dx)) * 4;
      dst[dOff] = srcData[sOff];
      dst[dOff + 1] = srcData[sOff + 1];
      dst[dOff + 2] = srcData[sOff + 2];
      dst[dOff + 3] = srcData[sOff + 3];
    }
  }

  // 2. Mirror ONLY:
  //    - Pure blazing flame wing behind his head for yNorm < 0.415 (`orig x >= 65`, ZERO helmet/horn/eye pixels!)
  //    - Top spikes of left shoulder pauldron for 0.415..0.445 (`orig x >= 57`)
  //    - Left chest, full left spiked shoulder pauldron, waist, skirt & leg for yNorm >= 0.445 (`orig x >= 41`)
  for (let y = 0; y < h; y++) {
    const yNorm = y / h;
    const isWingOnlyZone = yNorm < 0.415;
    const isShoulderSpikeZone = yNorm >= 0.415 && yNorm < 0.445;
    const startOff = Math.round(
      (isWingOnlyZone ? 38 : isShoulderSpikeZone ? 30 : 14) * scaleX
    );
    const maxMirrorDx = Math.min(
      leftW - 1,
      Math.round((isWingOnlyZone ? 70 : yNorm < 0.58 ? 82 : 76) * scaleX)
    );
    const fadeStartDx = Math.round(maxMirrorDx * 0.8);

    for (let dx = 1; dx <= maxMirrorDx; dx++) {
      const mirrorSrcX = Math.min(rightW - 1, startOff + (dx - 1));
      const sOff = (y * rightW + mirrorSrcX) * 4;
      const dX = leftW - dx;
      if (dX < 0) continue;
      const dOff = (y * fullW + dX) * 4;

      let alpha = srcData[sOff + 3];
      if (isWingOnlyZone && alpha > 0) {
        // Strictly keep bright flame tongues on the mirrored left wing—never duplicate dark helmet/rock pixels
        const r = srcData[sOff];
        const maxC = Math.max(r, srcData[sOff + 1], srcData[sOff + 2]);
        const sat = maxC - Math.min(r, srcData[sOff + 1], srcData[sOff + 2]);
        alpha = Math.round(alpha * smoothstep(34, 52, sat) * smoothstep(100, 134, r));
      }

      if (dx > fadeStartDx) {
        const edgeFade = Math.max(
          0,
          1 - (dx - fadeStartDx) / Math.max(1, maxMirrorDx - fadeStartDx)
        );
        alpha = Math.round(alpha * edgeFade);
      }

      dst[dOff] = srcData[sOff];
      dst[dOff + 1] = srcData[sOff + 1];
      dst[dOff + 2] = srcData[sOff + 2];
      dst[dOff + 3] = alpha;
    }
  }

  fullCtx.putImageData(dstImg, 0, 0);

  // 3. Draw bent left bicep -> armored elbow -> forearm cleanly BEHIND his left spiked pauldron
  fullCtx.save();
  fullCtx.globalCompositeOperation = 'destination-over';
  const armW = armSegment.width * 1.18;
  const armH = armSegment.height * 1.16;
  const shoulderX = leftW - 56 * scaleX;
  const shoulderY = (195 - 27) * scaleY;
  const elbowX = leftW - 72 * scaleX;
  const elbowY = (232 - 27) * scaleY;

  // Upper arm (shoulder -> elbow angled slightly down-left)
  fullCtx.save();
  fullCtx.translate((shoulderX + elbowX) * 0.5, (shoulderY + elbowY) * 0.5);
  fullCtx.rotate(1.94); // ~111 deg downward-left
  fullCtx.drawImage(armSegment, -armW * 0.5, -armH * 0.5, armW, armH);
  fullCtx.restore();

  // Lower arm / armored forearm (elbow -> left hip angled slightly forward)
  const wristX = leftW - 60 * scaleX;
  const wristY = (268 - 27) * scaleY;
  fullCtx.save();
  fullCtx.translate((elbowX + wristX) * 0.5, (elbowY + wristY) * 0.5);
  fullCtx.rotate(1.26); // ~72 deg downward-right
  fullCtx.drawImage(armSegment, -armW * 0.5, -armH * 0.46, armW * 0.96, armH * 0.94);
  fullCtx.restore();
  fullCtx.restore();

  const palmDx = (HERO_RIGHT_NORM.palmSrcX - 27) * scaleX;
  const palmDy = (HERO_RIGHT_NORM.palmSrcY - 27) * scaleY;

  return {
    canvas: fullCanvas,
    centerXPct: (leftW + HERO_RIGHT_NORM.centerOffsetPx * scaleX) / fullW,
    handXPct: (leftW + palmDx) / fullW,
    handYPct: palmDy / h,
  };
}

/**
 * Cuts out the dedicated full-body Terrabane LVL 6 Extract Z3 Hero sprite cleanly from its pure black (#000000)
 * background, preserving both curved horns, fire crown, orbiting boulders, both hands, twin wings, and boots.
 */
function buildDedicatedFullHeroSprite(heroImg: HTMLImageElement): ExtractZ3HeroSprite {
  const w = heroImg.naturalWidth || heroImg.width || 1024;
  const h = heroImg.naturalHeight || heroImg.height || 1024;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return {
      canvas,
      ...DEDICATED_HERO_METRICS,
    };
  }

  ctx.drawImage(heroImg, 0, 0, w, h);
  const imgData = ctx.getImageData(0, 0, w, h);
  const rgba = imgData.data;

  cutPureBlackBackdrop(rgba, w, h, 18);

  // Softly feather only the extreme top wing-tip corners so no straight 1px cut appears at y = 0
  const topFeatherH = Math.max(8, Math.round(h * 0.035));
  for (let y = 0; y < topFeatherH; y++) {
    const fade = smoothstep(0, topFeatherH, y);
    for (let x = 0; x < w; x++) {
      if (x > w * 0.16 && x < w * 0.84) continue;
      const o = (y * w + x) * 4;
      if (rgba[o + 3] > 0) {
        rgba[o + 3] = Math.round(rgba[o + 3] * fade);
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return {
    canvas,
    ...DEDICATED_HERO_METRICS,
  };
}

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export function getCachedExtractZ3SuperAssets(): ExtractZ3SuperAssets | null {
  return cachedAssets;
}

export function getCachedExtractZ3SuperFrames(): HTMLCanvasElement[] | null {
  return cachedAssets?.frames ?? null;
}

/**
 * Loads `/assets/aistudio/image_953d8d59.png` (3x2 Extract Z3 Super Sheet) and
 * the dedicated full-body Terrabane LVL 6 Extract Z3 Hero sprite (`EXTRACT_Z3_HERO_URL`),
 * dissolves dark smoke & rectangular borders on all stream/vortex panels so there is never a square box,
 * and extracts 7 painted molten rock+tail sprites with transparent backgrounds.
 */
export function ensureExtractZ3SuperAssets(): Promise<ExtractZ3SuperAssets | null> {
  if (cachedAssets) {
    return Promise.resolve(cachedAssets);
  }
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return Promise.resolve(null);
  }
  if (loadPromise) return loadPromise;

  loadPromise = Promise.all([
    loadImage(SUPER_POWER_SHEET_URL),
    loadImage(EXTRACT_Z3_HERO_URL),
  ])
    .then(([img, heroImg]) => {
      if (!img) {
        loadPromise = null;
        return null;
      }
      const frames: HTMLCanvasElement[] = [];
      for (let r = 0; r < PANEL_ROWS.length; r++) {
        const [y0, y1] = PANEL_ROWS[r];
        for (let c = 0; c < PANEL_COLS.length; c++) {
          const [x0, x1] = PANEL_COLS[c];
          frames.push(
            cropNormalizedRegion(img, x0, y0, x1, y1, (rgba, w, h) => {
              dissolveSmokeAndFeatherBorders(rgba, w, h, true);
            })
          );
        }
      }

      const hero = heroImg ? buildDedicatedFullHeroSprite(heroImg) : buildWholeHeroSprite(img);

      const tier1Stream = cropNormalizedRegion(
        img,
        TIER1_STREAM_NORM.x0,
        TIER1_STREAM_NORM.y0,
        TIER1_STREAM_NORM.x1,
        TIER1_STREAM_NORM.y1,
        (rgba, w, h) => {
          dissolveSmokeAndFeatherBorders(rgba, w, h, true);
        }
      );

      const rockSprites: ExtractZ3RockSprite[] = ROCK_SPRITE_CROPS.map((spec) => ({
        canvas: cropNormalizedRegion(img, spec.x0, spec.y0, spec.x1, spec.y1, (rgba, w, h) => {
          // Feather outer smoke halo smoothly without clipping bright fiery heads or tails
          dissolveSmokeAndFeatherBorders(rgba, w, h, false);
        }),
        headXPct: spec.headXPct,
        headYPct: spec.headYPct,
        naturalAngleRad: spec.naturalAngleRad,
      }));

      const assets: ExtractZ3SuperAssets = {
        frames,
        hero,
        tier1Stream,
        rockSprites,
      };
      cachedAssets = assets;
      return assets;
    })
    .catch(() => {
      loadPromise = null;
      return null;
    });

  return loadPromise;
}

export function ensureExtractZ3SuperFrames(): Promise<HTMLCanvasElement[]> {
  return ensureExtractZ3SuperAssets().then((assets) => assets?.frames ?? []);
}

export function preloadExtractZ3SuperFrames(): void {
  if (typeof window === 'undefined') return;
  void ensureExtractZ3SuperAssets();
}
