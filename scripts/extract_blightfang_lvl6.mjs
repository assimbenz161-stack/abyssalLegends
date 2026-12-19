import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { auditSpriteStripEdges } from './fix_and_qa_lvl1_edges.mjs';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'public', 'assets', 'aistudio');

const SRC_SHEET = path.join(ROOT, 'src/assets/images/blightfang_lvl6_sheet_1797678225238.jpg');
const SRC_LOC = path.join(ROOT, 'src/assets/images/blightfang_lvl6_location_1797678224369.jpg');
const SRC_HERO = path.join(ROOT, 'src/assets/images/blightfang_lvl6_z3_hero_1797678225879.jpg');

function identifySize(filePath) {
  const out = execFileSync('identify', ['-format', '%w %h', filePath]).toString().trim();
  const [w, h] = out.split(/\s+/).map(Number);
  return { w, h };
}

function readRgbaBuffer(filePath) {
  const { w, h } = identifySize(filePath);
  const buf = execFileSync('convert', [filePath, '-alpha', 'on', '-depth', '8', 'rgba:-'], {
    maxBuffer: 64 * 1024 * 1024,
  });
  return { w, h, buf };
}

function writeRgbaToWebp(buf, w, h, outPath, quality = 92) {
  const tmpPng = outPath.replace(/\.webp$/i, '.__tmp.png');
  execFileSync(
    'convert',
    ['-size', `${w}x${h}`, '-depth', '8', 'rgba:-', tmpPng],
    { input: buf, maxBuffer: 64 * 1024 * 1024 }
  );
  execFileSync('convert', [tmpPng, '-quality', String(quality), outPath], {
    maxBuffer: 64 * 1024 * 1024,
  });
  fs.unlinkSync(tmpPng);
}

function writeMagentaQa(rgbaBuf, w, h, outPath, drawCrosshairAt = null) {
  const raw = Buffer.from(rgbaBuf);
  if (drawCrosshairAt) {
    for (const pt of drawCrosshairAt) {
      const cx = Math.round(pt.x * w);
      const cy = Math.round(pt.y * h);
      for (let d = -12; d <= 12; d++) {
        for (const [px, py] of [
          [cx + d, cy],
          [cx, cy + d],
        ]) {
          if (px >= 0 && px < w && py >= 0 && py < h) {
            const o = (py * w + px) * 4;
            raw[o] = 0;
            raw[o + 1] = 255;
            raw[o + 2] = 255;
            raw[o + 3] = 255;
          }
        }
      }
    }
  }
  const tmpPng = outPath + '.__tmp.png';
  execFileSync('convert', ['-size', `${w}x${h}`, '-depth', '8', 'rgba:-', tmpPng], {
    input: raw,
    maxBuffer: 64 * 1024 * 1024,
  });
  execFileSync(
    'convert',
    [tmpPng, '-background', '#ff00ff', '-alpha', 'remove', '-alpha', 'off', outPath],
    { maxBuffer: 64 * 1024 * 1024 }
  );
  fs.unlinkSync(tmpPng);
}

function smoothstep(e0, e1, x) {
  const t = Math.max(0, Math.min(1, (x - e0) / Math.max(1e-5, e1 - e0)));
  return t * t * (3 - 2 * t);
}

/**
 * Cleanly extracts sprite from pure WHITE background via exterior flood-fill + anti-white fringe decontamination.
 */
function cutWhiteExterior(rgba, w, h, whiteMin = 240) {
  const total = w * h;
  const isPureWhiteBg = (i) => {
    const o = i * 4;
    if (rgba[o + 3] < 20) return true;
    const r = rgba[o];
    const g = rgba[o + 1];
    const b = rgba[o + 2];
    const minC = Math.min(r, g, b);
    const maxC = Math.max(r, g, b);
    const sat = maxC - minC;
    return minC >= whiteMin && sat <= 14;
  };

  const bgMask = new Uint8Array(total);
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const enqueue = (idx) => {
    if (visited[idx]) return;
    visited[idx] = 1;
    if (isPureWhiteBg(idx)) {
      bgMask[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    enqueue(x);
    if (h > 1) enqueue((h - 1) * w + x);
  }
  for (let y = 1; y < h - 1; y++) {
    enqueue(y * w);
    if (w > 1) enqueue(y * w + (w - 1));
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx - x) / w;
    if (x > 0) enqueue(idx - 1);
    if (x + 1 < w) enqueue(idx + 1);
    if (y > 0) enqueue(idx - w);
    if (y + 1 < h) enqueue(idx + w);
  }

  // Flood small interior pure-white regions (torn wing holes & gaps between armor/tail)
  for (let i = 0; i < total; i++) {
    if (visited[i]) continue;
    const o = i * 4;
    const minC = Math.min(rgba[o], rgba[o + 1], rgba[o + 2]);
    const maxC = Math.max(rgba[o], rgba[o + 1], rgba[o + 2]);
    if (minC >= 242 && maxC - minC <= 12) {
      bgMask[i] = 1;
    }
  }

  const distToBg = new Uint8Array(total);
  distToBg.fill(255);
  const q2 = new Int32Array(total);
  let h2 = 0;
  let t2 = 0;
  for (let i = 0; i < total; i++) {
    if (bgMask[i]) {
      rgba[i * 4 + 3] = 0;
      distToBg[i] = 0;
      q2[t2++] = i;
    }
  }
  while (h2 < t2) {
    const idx = q2[h2++];
    const d = distToBg[idx];
    if (d >= 3) continue;
    const x = idx % w;
    const y = (idx - x) / w;
    const step = (nIdx) => {
      if (distToBg[nIdx] > d + 1) {
        distToBg[nIdx] = d + 1;
        q2[t2++] = nIdx;
      }
    };
    if (x > 0) step(idx - 1);
    if (x + 1 < w) step(idx + 1);
    if (y > 0) step(idx - w);
    if (y + 1 < h) step(idx + w);
  }

  // Peel white matte halo & softly fade bright pale-violet/green outer glow haze bordering air (e.g. Frame 4 vortex)
  for (let i = 0; i < total; i++) {
    if (bgMask[i]) continue;
    const o = i * 4;
    const r = rgba[o];
    const g = rgba[o + 1];
    const b = rgba[o + 2];
    const minC = Math.min(r, g, b);
    const maxC = Math.max(r, g, b);
    const sat = maxC - minC;
    const d = distToBg[i];

    // Feather outer desaturated light haze (such as pale violet mist around Frame 4 vortex)
    if (minC >= 200 && sat <= 46) {
      const fade = 1 - smoothstep(195, 244, minC);
      rgba[o + 3] = Math.round(rgba[o + 3] * Math.max(0.08, fade));
      continue;
    }

    if (d === 1 && minC >= 155 && sat <= 44) {
      rgba[o + 3] = Math.round(rgba[o + 3] * (1 - smoothstep(150, 242, minC)) * 0.7);
      rgba[o] = Math.round(r * 0.55);
      rgba[o + 1] = Math.round(g * 0.65);
      rgba[o + 2] = Math.round(b * 0.55);
    } else if (d <= 3 && minC >= 190 && sat <= 32) {
      rgba[o + 3] = Math.round(rgba[o + 3] * (1 - smoothstep(185, 242, minC) * 0.65));
    }
  }
}

/**
 * Cleanly extracts sprite from pure BLACK background via exterior flood-fill + encloses inside wing holes & lightning ring (for Z3 full Hero).
 */
function cutBlackExterior(rgba, w, h, blackMax = 10) {
  const total = w * h;
  const isPureBg = (i) => {
    const o = i * 4;
    if (rgba[o + 3] < 20) return true;
    const r = rgba[o];
    const g = rgba[o + 1];
    const b = rgba[o + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC - minC;
    return maxC <= blackMax && sat <= 6;
  };

  const bgMask = new Uint8Array(total);
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const enqueue = (idx) => {
    if (visited[idx]) return;
    visited[idx] = 1;
    if (isPureBg(idx)) {
      bgMask[idx] = 1;
      queue[tail++] = idx;
    }
  };

  for (let x = 0; x < w; x++) {
    enqueue(x);
    if (h > 1) enqueue((h - 1) * w + x);
  }
  for (let y = 1; y < h - 1; y++) {
    enqueue(y * w);
    if (w > 1) enqueue(y * w + (w - 1));
  }

  while (head < tail) {
    const idx = queue[head++];
    const x = idx % w;
    const y = (idx - x) / w;
    if (x > 0) enqueue(idx - 1);
    if (x + 1 < w) enqueue(idx + 1);
    if (y > 0) enqueue(idx - w);
    if (y + 1 < h) enqueue(idx + w);
  }

  // Dissolve enclosed pure-black islands ONLY inside wing tear zones & lightning orb zone (keep central armor & forearm 100% solid!)
  const bodyMinX = Math.round(w * 0.31);
  const bodyMaxX = Math.round(w * 0.73);
  for (let i = 0; i < total; i++) {
    if (bgMask[i]) continue;
    const x = i % w;
    if (x >= bodyMinX && x <= bodyMaxX) continue;
    const o = i * 4;
    const maxC = Math.max(rgba[o], rgba[o + 1], rgba[o + 2]);
    const minC = Math.min(rgba[o], rgba[o + 1], rgba[o + 2]);
    if (maxC <= 9 && maxC - minC <= 5) {
      bgMask[i] = 1;
    }
  }

  // Inside the right-hand venom lightning ring (x >= 0.755 * w), convert dark murky backdrop cleanly into glow alpha
  // so ZERO black disc encloses her orb while forearm & fingers stay 100% solid!
  const orbZoneStartX = Math.round(w * 0.755);
  const orbZoneMinY = Math.round(h * 0.25);
  const orbZoneMaxY = Math.round(h * 0.58);
  for (let y = orbZoneMinY; y <= orbZoneMaxY; y++) {
    for (let x = orbZoneStartX; x < w; x++) {
      const i = y * w + x;
      if (bgMask[i]) continue;
      const o = i * 4;
      const r = rgba[o];
      const g = rgba[o + 1];
      const b = rgba[o + 2];
      const maxC = Math.max(r, g, b);
      if (maxC < 32 && !(x < Math.round(w * 0.805) && y > Math.round(h * 0.37) && y < Math.round(h * 0.48))) {
        bgMask[i] = 1;
      } else if (maxC < 95 && g > r * 1.15 && x > Math.round(w * 0.77)) {
        rgba[o + 3] = Math.round(rgba[o + 3] * smoothstep(26, 95, maxC));
      }
    }
  }

  const distToBg = new Uint8Array(total);
  distToBg.fill(255);
  const q2 = new Int32Array(total);
  let h2 = 0;
  let t2 = 0;
  for (let i = 0; i < total; i++) {
    if (bgMask[i]) {
      rgba[i * 4 + 3] = 0;
      distToBg[i] = 0;
      q2[t2++] = i;
    }
  }
  while (h2 < t2) {
    const idx = q2[h2++];
    const d = distToBg[idx];
    if (d >= 2) continue;
    const x = idx % w;
    const y = (idx - x) / w;
    const step = (nIdx) => {
      if (distToBg[nIdx] > d + 1) {
        distToBg[nIdx] = d + 1;
        q2[t2++] = nIdx;
      }
    };
    if (x > 0) step(idx - 1);
    if (x + 1 < w) step(idx + 1);
    if (y > 0) step(idx - w);
    if (y + 1 < h) step(idx + w);
  }

  for (let i = 0; i < total; i++) {
    if (bgMask[i]) continue;
    const d = distToBg[i];
    if (d > 2) continue;
    const o = i * 4;
    const r = rgba[o];
    const g = rgba[o + 1];
    const b = rgba[o + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC - minC;
    if (d === 1 && maxC < 28 && sat < 16) {
      rgba[o + 3] = Math.round(rgba[o + 3] * smoothstep(8, 26, maxC) * 0.72);
    } else if (d <= 2 && g > r && sat >= 14 && maxC < 58) {
      rgba[o + 3] = Math.round(rgba[o + 3] * Math.max(smoothstep(8, 52, maxC), 0.45));
    }
  }
}

function getOpaqueBounds(rgba, w, h, alphaMin = 12) {
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (rgba[(y * w + x) * 4 + 3] >= alphaMin) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  return { minX, minY, maxX, maxY };
}

function fitIntoPaddedCanvas(srcRgba, sw, sh, targetSize, padPx) {
  const b = getOpaqueBounds(srcRgba, sw, sh, 12);
  if (b.maxX < b.minX) {
    return {
      outBuf: Buffer.alloc(targetSize * targetSize * 4),
      bounds: b,
      scale: 1,
      dx: 0,
      dy: 0,
    };
  }
  const cw = b.maxX - b.minX + 1;
  const ch = b.maxY - b.minY + 1;
  const avail = targetSize - padPx * 2;
  const scale = Math.min(avail / cw, avail / ch);
  const dw = Math.max(1, Math.round(cw * scale));
  const dh = Math.max(1, Math.round(ch * scale));
  const dx = Math.round((targetSize - dw) * 0.5);
  const dy = Math.round((targetSize - dh) * 0.5);

  const tmpCrop = path.join(ROOT, '.tmp_crop_blight.png');
  const tmpResized = path.join(ROOT, '.tmp_res_blight.png');
  const cropBuf = Buffer.alloc(cw * ch * 4);
  for (let y = 0; y < ch; y++) {
    const srcOff = ((b.minY + y) * sw + b.minX) * 4;
    srcRgba.copy(cropBuf, y * cw * 4, srcOff, srcOff + cw * 4);
  }
  execFileSync('convert', ['-size', `${cw}x${ch}`, '-depth', '8', 'rgba:-', tmpCrop], {
    input: cropBuf,
    maxBuffer: 64 * 1024 * 1024,
  });
  execFileSync(
    'convert',
    [
      '-size',
      `${targetSize}x${targetSize}`,
      'xc:none',
      '(',
      tmpCrop,
      '-filter',
      'Lanczos',
      '-resize',
      `${dw}x${dh}!`,
      ')',
      '-geometry',
      `+${dx}+${dy}`,
      '-composite',
      '-depth',
      '8',
      tmpResized,
    ],
    { maxBuffer: 64 * 1024 * 1024 }
  );
  const outBuf = execFileSync('convert', [tmpResized, '-depth', '8', 'rgba:-'], {
    maxBuffer: 64 * 1024 * 1024,
  });
  fs.unlinkSync(tmpCrop);
  fs.unlinkSync(tmpResized);
  return { outBuf, bounds: b, scale, dx, dy };
}

function findHighestBrightnessSplit(scores, approxIdx, radius) {
  let bestIdx = approxIdx;
  let bestVal = -1;
  const lo = Math.max(4, approxIdx - radius);
  const hi = Math.min(scores.length - 5, approxIdx + radius);
  for (let i = lo; i <= hi; i++) {
    if (scores[i] > bestVal) {
      bestVal = scores[i];
      bestIdx = i;
    }
  }
  return bestIdx;
}

// 1. Z2 Empty Hydra Chasm Location
console.log('1) Extracting Z2 Empty Abyssal Hydra Chasm Location...');
const locOut = path.join(OUT_DIR, 'blightfang_lvl6_extract_z2_location.webp');
execFileSync(
  'convert',
  [SRC_LOC, '-shave', '4x4', '-filter', 'Lanczos', '-resize', '768x768!', '-quality', '92', locOut],
  { maxBuffer: 32 * 1024 * 1024 }
);

// 2. Z1 6-frame Strike Sheet
console.log('2) Extracting Z1 6-Frame Extract Auto Sheet...');
const { w: sw, h: sh, buf: sheetBuf } = readRgbaBuffer(SRC_SHEET);
execFileSync(
  'convert',
  [SRC_SHEET, '-quality', '92', path.join(OUT_DIR, 'blightfang_lvl6_extract_z1_sheet.webp')],
  { maxBuffer: 32 * 1024 * 1024 }
);

const rowBright = new Float64Array(sh);
const colBright = new Float64Array(sw);
for (let y = 0; y < sh; y++) {
  let sum = 0;
  for (let x = 0; x < sw; x++) {
    const o = (y * sw + x) * 4;
    sum += Math.min(sheetBuf[o], sheetBuf[o + 1], sheetBuf[o + 2]);
  }
  rowBright[y] = sum / sw;
}
for (let x = 0; x < sw; x++) {
  let sum = 0;
  for (let y = 0; y < sh; y++) {
    const o = (y * sw + x) * 4;
    sum += Math.min(sheetBuf[o], sheetBuf[o + 1], sheetBuf[o + 2]);
  }
  colBright[x] = sum / sh;
}

const colSplit = findHighestBrightnessSplit(colBright, Math.round(sw / 2), Math.round(sw * 0.08));
const rowSplit1 = findHighestBrightnessSplit(rowBright, Math.round(sh / 3), Math.round(sh * 0.07));
const rowSplit2 = findHighestBrightnessSplit(rowBright, Math.round((sh * 2) / 3), Math.round(sh * 0.07));
console.log(`   White gutter splits detected: col=${colSplit}/${sw}, rows=${rowSplit1}, ${rowSplit2}/${sh}`);

const cells = [
  [0, 0, colSplit, rowSplit1],
  [colSplit, 0, sw, rowSplit1],
  [0, rowSplit1, colSplit, rowSplit2],
  [colSplit, rowSplit1, sw, rowSplit2],
  [0, rowSplit2, colSplit, sh],
  [colSplit, rowSplit2, sw, sh],
];

const CELL_SZ = 400;
const stripBuf = Buffer.alloc(CELL_SZ * 6 * CELL_SZ * 4);
const framePngPaths = [];

cells.forEach(([x0, y0, x1, y1], idx) => {
  const cw = x1 - x0;
  const ch = y1 - y0;
  const cBuf = Buffer.alloc(cw * ch * 4);
  for (let y = 0; y < ch; y++) {
    const sOff = ((y0 + y) * sw + x0) * 4;
    sheetBuf.copy(cBuf, y * cw * 4, sOff, sOff + cw * 4);
  }
  cutWhiteExterior(cBuf, cw, ch, 240);
  const { outBuf } = fitIntoPaddedCanvas(cBuf, cw, ch, CELL_SZ, 14);
  for (let y = 0; y < CELL_SZ; y++) {
    const dOff = (y * (CELL_SZ * 6) + idx * CELL_SZ) * 4;
    outBuf.copy(stripBuf, dOff, y * CELL_SZ * 4, (y + 1) * CELL_SZ * 4);
  }
  const fPng = path.join(ROOT, `.tmp_bf_f${idx}.png`);
  execFileSync('convert', ['-size', `${CELL_SZ}x${CELL_SZ}`, '-depth', '8', 'rgba:-', fPng], {
    input: outBuf,
    maxBuffer: 32 * 1024 * 1024,
  });
  framePngPaths.push(fPng);
});

const stripOut = path.join(OUT_DIR, 'blightfang_lvl6_extract_z1_rgba_sheet.webp');
const cleanOut = path.join(OUT_DIR, 'blightfang_lvl6_extract_z1_clean.webp');
writeRgbaToWebp(stripBuf, CELL_SZ * 6, CELL_SZ, stripOut, 92);

execFileSync(
  'convert',
  ['-dispose', 'Background', '-delay', '15', '-loop', '0', ...framePngPaths, '-quality', '90', cleanOut],
  { maxBuffer: 64 * 1024 * 1024 }
);
framePngPaths.forEach((p) => fs.unlinkSync(p));

writeMagentaQa(stripBuf, CELL_SZ * 6, CELL_SZ, path.join(ROOT, 'qa_blightfang_lvl6_z1.png'));
const edgeIssues = auditSpriteStripEdges(stripOut);
console.log('   auditSpriteStripEdges issues:', JSON.stringify(edgeIssues));

// 3. Z3 Full-Body Transparent Hero (with all 3 Hydra Heads + wings intact!)
console.log('3) Extracting Z3 Full-Body Transparent Hero...');
const { w: hw, h: hh, buf: heroRaw } = readRgbaBuffer(SRC_HERO);
cutBlackExterior(heroRaw, hw, hh, 10);
const heroRes = fitIntoPaddedCanvas(heroRaw, hw, hh, 840, 26);
const heroOut = path.join(OUT_DIR, 'blightfang_lvl6_extract_z3_hero.webp');
writeRgbaToWebp(heroRes.outBuf, 840, 840, heroOut, 94);

// Auto-measure exact torso centerline & outstretched emerald venom orb palm hotspot
const hb = heroRes.bounds;
const mapX = (origX) => (heroRes.dx + (origX - hb.minX) * heroRes.scale) / 840;
const mapY = (origY) => (heroRes.dy + (origY - hb.minY) * heroRes.scale) / 840;

let torsoSumX = 0;
let torsoCount = 0;
for (let y = Math.round(hh * 0.4); y < Math.round(hh * 0.65); y++) {
  for (let x = Math.round(hw * 0.38); x < Math.round(hw * 0.56); x++) {
    const o = (y * hw + x) * 4;
    if (heroRaw[o + 3] > 200) {
      torsoSumX += x;
      torsoCount++;
    }
  }
}
const centerOrigX = torsoCount > 0 ? torsoSumX / torsoCount : hw * 0.46;

// Brightest glowing green-white center inside the venom orb (x in 0.74..0.85*hw, y in 0.38..0.52*hh)
let sumOrbX = 0;
let sumOrbY = 0;
let sumOrbW = 0;
for (let y = Math.round(hh * 0.38); y < Math.round(hh * 0.53); y++) {
  for (let x = Math.round(hw * 0.74); x < Math.round(hw * 0.86); x++) {
    const o = (y * hw + x) * 4;
    if (heroRaw[o + 3] < 200) continue;
    const wgt = Math.max(0, heroRaw[o + 1] - 190) + Math.max(0, heroRaw[o] - 190);
    if (wgt > 0) {
      sumOrbX += x * wgt;
      sumOrbY += y * wgt;
      sumOrbW += wgt;
    }
  }
}
const palmOrigX = sumOrbW > 0 ? sumOrbX / sumOrbW : Math.round(hw * 0.79);
const palmOrigY = sumOrbW > 0 ? sumOrbY / sumOrbW : Math.round(hh * 0.45);
const metrics = {
  centerXPct: Number(mapX(centerOrigX).toFixed(4)),
  handXPct: Number(mapX(palmOrigX).toFixed(4)),
  handYPct: Number(mapY(palmOrigY).toFixed(4)),
};
console.log('   Blightfang Hero Metrics:', JSON.stringify(metrics));
writeMagentaQa(
  heroRes.outBuf,
  840,
  840,
  path.join(ROOT, 'qa_blightfang_lvl6_z3_hero.png'),
  [
    { x: metrics.centerXPct, y: 0.5 },
    { x: metrics.handXPct, y: metrics.handYPct },
  ]
);
