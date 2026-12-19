import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { auditSpriteStripEdges } from './fix_and_qa_lvl1_edges.mjs';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'public', 'assets', 'aistudio');

const SRC_SHEET = path.join(ROOT, 'src/assets/images/malakor_lvl6_sheet_1797676443274.jpg');
const SRC_LOC = path.join(ROOT, 'src/assets/images/malakor_lvl6_location_1797676444038.jpg');
const SRC_HERO = path.join(ROOT, 'src/assets/images/malakor_lvl6_z3_hero_1797676445484.jpg');
const SRC_ROCKS = path.join(ROOT, 'src/assets/images/malakor_lvl6_z3_projectiles_1797676444017.jpg');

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
 * Cleanly extracts sprite from pure black background via exterior flood-fill + warm glow matte polish.
 * Preserves dark obsidian armor interiors 100% solid while smoothly tapering near-black edge fringe.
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

  // Soft 2-ring fringe feathering for exterior-touching low-brightness halo pixels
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
    const o = i * 4;
    const r = rgba[o];
    const g = rgba[o + 1];
    const b = rgba[o + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC - minC;
    const d = distToBg[i];

    // Feather ONLY 1-2px immediate dark fringe touching transparent air; leave obsidian interior 100% solid
    if (d === 1 && maxC < 30 && sat < 16) {
      rgba[o + 3] = Math.round(rgba[o + 3] * smoothstep(8, 28, maxC) * 0.72);
    } else if (d <= 2 && r > b && sat >= 14 && maxC < 64) {
      rgba[o + 3] = Math.round(rgba[o + 3] * Math.max(smoothstep(8, 56, maxC), 0.45));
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

/**
 * Fits an RGBA sprite inside a square target canvas (targetSize x targetSize) with guaranteed >= padPx clear perimeter.
 */
function fitIntoPaddedCanvas(srcRgba, sw, sh, targetSize, padPx) {
  const b = getOpaqueBounds(srcRgba, sw, sh, 12);
  if (b.maxX < b.minX) {
    return Buffer.alloc(targetSize * targetSize * 4);
  }
  const cw = b.maxX - b.minX + 1;
  const ch = b.maxY - b.minY + 1;
  const avail = targetSize - padPx * 2;
  const scale = Math.min(avail / cw, avail / ch);
  const dw = Math.max(1, Math.round(cw * scale));
  const dh = Math.max(1, Math.round(ch * scale));
  const dx = Math.round((targetSize - dw) * 0.5);
  const dy = Math.round((targetSize - dh) * 0.5);

  const tmpCrop = path.join(ROOT, '.tmp_crop_malakor.png');
  const tmpResized = path.join(ROOT, '.tmp_res_malakor.png');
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
      tmpCrop,
      '-filter',
      'Lanczos',
      '-resize',
      `${dw}x${dh}!`,
      '-background',
      'none',
      '-gravity',
      'NorthWest',
      '-extent',
      `${targetSize}x${targetSize}-${dx}-${dy}`,
      '-depth',
      '8',
      'rgba:-',
    ],
    { maxBuffer: 64 * 1024 * 1024 }
  );
  // Note: IM negative geometry on extent can be tricky; safer to composite onto transparent canvas:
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
  return { outBuf, bounds: b, scale, dx, dy, cw, ch, dw, dh };
}

function findLowestEnergySplit(scores, approxIdx, radius) {
  let bestIdx = approxIdx;
  let bestVal = Infinity;
  const lo = Math.max(4, approxIdx - radius);
  const hi = Math.min(scores.length - 5, approxIdx + radius);
  for (let i = lo; i <= hi; i++) {
    if (scores[i] < bestVal) {
      bestVal = scores[i];
      bestIdx = i;
    }
  }
  return bestIdx;
}

// 1. Z2 Empty Location
console.log('1) Extracting Z2 Empty Obsidian Throne Cavern...');
const locOut = path.join(OUT_DIR, 'malakor_lvl6_extract_z2_location.webp');
execFileSync(
  'convert',
  [SRC_LOC, '-shave', '4x4', '-filter', 'Lanczos', '-resize', '768x768!', '-quality', '92', locOut],
  { maxBuffer: 32 * 1024 * 1024 }
);

// 2. Z1 6-frame Strike Sheet
console.log('2) Extracting Z1 6-Frame Extract Auto Sheet...');
const { w: sw, h: sh, buf: sheetBuf } = readRgbaBuffer(SRC_SHEET);
// Copy raw sheet first to malakor_lvl6_extract_z1_sheet.webp
execFileSync(
  'convert',
  [SRC_SHEET, '-quality', '92', path.join(OUT_DIR, 'malakor_lvl6_extract_z1_sheet.webp')],
  { maxBuffer: 32 * 1024 * 1024 }
);

const rowEnergy = new Float64Array(sh);
const colEnergy = new Float64Array(sw);
for (let y = 0; y < sh; y++) {
  let sum = 0;
  for (let x = 0; x < sw; x++) {
    const o = (y * sw + x) * 4;
    sum += Math.max(sheetBuf[o], sheetBuf[o + 1], sheetBuf[o + 2]);
  }
  rowEnergy[y] = sum / sw;
}
for (let x = 0; x < sw; x++) {
  let sum = 0;
  for (let y = 0; y < sh; y++) {
    const o = (y * sw + x) * 4;
    sum += Math.max(sheetBuf[o], sheetBuf[o + 1], sheetBuf[o + 2]);
  }
  colEnergy[x] = sum / sh;
}

const colSplit = findLowestEnergySplit(colEnergy, Math.round(sw / 2), Math.round(sw * 0.08));
const rowSplit1 = findLowestEnergySplit(rowEnergy, Math.round(sh / 3), Math.round(sh * 0.07));
const rowSplit2 = findLowestEnergySplit(rowEnergy, Math.round((sh * 2) / 3), Math.round(sh * 0.07));
console.log(`   Splits detected: col=${colSplit}/${sw}, rows=${rowSplit1}, ${rowSplit2}/${sh}`);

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
  cutBlackExterior(cBuf, cw, ch, 10);
  // Frame 4 (index 3) vortex kisses the right cell edge; apply a 22px soft radial flame taper
  if (idx === 3) {
    for (let y = 0; y < ch; y++) {
      for (let x = Math.max(0, cw - 22); x < cw; x++) {
        const distFromEdge = cw - 1 - x;
        const t = distFromEdge / 22;
        const o = (y * cw + x) * 4;
        cBuf[o + 3] = Math.round(cBuf[o + 3] * smoothstep(0, 1, t));
      }
    }
  }
  const { outBuf } = fitIntoPaddedCanvas(cBuf, cw, ch, CELL_SZ, 14);
  for (let y = 0; y < CELL_SZ; y++) {
    const dOff = (y * (CELL_SZ * 6) + idx * CELL_SZ) * 4;
    outBuf.copy(stripBuf, dOff, y * CELL_SZ * 4, (y + 1) * CELL_SZ * 4);
  }
  const fPng = path.join(ROOT, `.tmp_f${idx}.png`);
  execFileSync('convert', ['-size', `${CELL_SZ}x${CELL_SZ}`, '-depth', '8', 'rgba:-', fPng], {
    input: outBuf,
    maxBuffer: 32 * 1024 * 1024,
  });
  framePngPaths.push(fPng);
});

const stripOut = path.join(OUT_DIR, 'malakor_lvl6_extract_z1_rgba_sheet.webp');
const cleanOut = path.join(OUT_DIR, 'malakor_lvl6_extract_z1_clean.webp');
writeRgbaToWebp(stripBuf, CELL_SZ * 6, CELL_SZ, stripOut, 92);

// Animated WebP clean preview (matches CardAttackSequenceOverlay expectation)
execFileSync(
  'convert',
  ['-dispose', 'Background', '-delay', '15', '-loop', '0', ...framePngPaths, '-quality', '90', cleanOut],
  { maxBuffer: 64 * 1024 * 1024 }
);
framePngPaths.forEach((p) => fs.unlinkSync(p));

writeMagentaQa(stripBuf, CELL_SZ * 6, CELL_SZ, path.join(ROOT, 'qa_malakor_lvl6_z1.png'));
const edgeIssues = auditSpriteStripEdges(stripOut);
console.log('   auditSpriteStripEdges issues:', JSON.stringify(edgeIssues));

// 3. Z3 Full-Body Transparent Hero (pad slightly top/bottom so zero flames touch y=0!)
console.log('3) Extracting Z3 Full-Body Transparent Hero...');
const { w: hw, h: hh, buf: heroRaw } = readRgbaBuffer(SRC_HERO);
cutBlackExterior(heroRaw, hw, hh, 10);
const heroRes = fitIntoPaddedCanvas(heroRaw, hw, hh, 840, 26);
const heroOut = path.join(OUT_DIR, 'malakor_lvl6_extract_z3_hero.webp');
writeRgbaToWebp(heroRes.outBuf, 840, 840, heroOut, 94);

// Auto-measure exact centerline & outstretched palm hotspot in the final 840x840 canvas!
const hb = heroRes.bounds;
const mapX = (origX) => (heroRes.dx + (origX - hb.minX) * heroRes.scale) / 840;
const mapY = (origY) => (heroRes.dy + (origY - hb.minY) * heroRes.scale) / 840;
// Inspect dense torso/chest magma centerline & outstretched palm fireball X/Y
let torsoSumX = 0;
let torsoCount = 0;
let maxPalmScore = -1;
let palmOrigX = Math.round(hw * 0.8);
let palmOrigY = Math.round(hh * 0.39);
for (let y = Math.round(hh * 0.3); y < Math.round(hh * 0.56); y++) {
  for (let x = Math.round(hw * 0.35); x < Math.round(hw * 0.6); x++) {
    const o = (y * hw + x) * 4;
    if (heroRaw[o + 3] > 200) {
      torsoSumX += x;
      torsoCount++;
    }
  }
}
const centerOrigX = torsoCount > 0 ? torsoSumX / torsoCount : hw * 0.48;

// Palm flame core sits on right hand (x > 0.72*hw, y in 0.22..0.52*hh)
for (let y = Math.round(hh * 0.2); y < Math.round(hh * 0.55); y++) {
  for (let x = Math.round(hw * 0.7); x < hw; x++) {
    const o = (y * hw + x) * 4;
    if (heroRaw[o + 3] < 200) continue;
    const score = heroRaw[o] + heroRaw[o + 1] * 1.4 - heroRaw[o + 2] * 0.4;
    if (score > maxPalmScore) {
      maxPalmScore = score;
      palmOrigX = x;
      palmOrigY = y;
    }
  }
}
// Shift palmY slightly down into open palm cup vs tip of palm flame
const palmCenterOrigY = Math.min(hh - 1, palmOrigY + Math.round(hh * 0.032));
const metrics = {
  centerXPct: Number(mapX(centerOrigX).toFixed(4)),
  handXPct: Number(mapX(palmOrigX).toFixed(4)),
  handYPct: Number(mapY(palmCenterOrigY).toFixed(4)),
};
console.log('   Hero Metrics:', JSON.stringify(metrics));
writeMagentaQa(
  heroRes.outBuf,
  840,
  840,
  path.join(ROOT, 'qa_malakor_lvl6_z3_hero.png'),
  [
    { x: metrics.centerXPct, y: 0.45 },
    { x: metrics.handXPct, y: metrics.handYPct },
  ]
);

// 4. Z3 4-Frame Clean Hellfire Meteor Projectiles (oriented flying RIGHT, naturalAngleRad = 0)
console.log('4) Extracting Z3 Clean Transparent Meteor Projectiles...');
const { w: rw, h: rh } = identifySize(SRC_ROCKS);
const halfW = Math.floor(rw / 2);
const halfH = Math.floor(rh / 2);
const margin = 16; // Clear center crosshair + outer edges
const quads = [
  [margin, margin, halfW - margin * 2, halfH - margin * 2],
  [halfW + margin, margin, halfW - margin * 2, halfH - margin * 2],
  [margin, halfH + margin, halfW - margin * 2, halfH - margin * 2],
  [halfW + margin, halfH + margin, halfW - margin * 2, halfH - margin * 2],
];

const ROCK_CELL = 256;
const rocksStrip = Buffer.alloc(ROCK_CELL * 4 * ROCK_CELL * 4);
const rockHeads = [];

quads.forEach(([qx, qy, qw, qh], idx) => {
  const tmpRot = path.join(ROOT, `.tmp_rock_rot_${idx}.png`);
  // Crop quadrant cleanly away from divider line, rotate -135deg so boulder points RIGHT (+X) & flame trails LEFT (-X)
  execFileSync(
    'convert',
    [
      SRC_ROCKS,
      '-crop',
      `${qw}x${qh}+${qx}+${qy}`,
      '+repage',
      '-background',
      '#000000',
      '-rotate',
      '-135',
      '+repage',
      tmpRot,
    ],
    { maxBuffer: 32 * 1024 * 1024 }
  );
  const { w: rqw, h: rqh, buf: qBuf } = readRgbaBuffer(tmpRot);
  fs.unlinkSync(tmpRot);
  cutBlackExterior(qBuf, rqw, rqh, 22);
  const res = fitIntoPaddedCanvas(qBuf, rqw, rqh, ROCK_CELL, 16);
  for (let y = 0; y < ROCK_CELL; y++) {
    const dOff = (y * (ROCK_CELL * 4) + idx * ROCK_CELL) * 4;
    res.outBuf.copy(rocksStrip, dOff, y * ROCK_CELL * 4, (y + 1) * ROCK_CELL * 4);
  }
  rockHeads.push({ frame: idx, headXPct: 0.72, headYPct: 0.5, naturalAngleRad: 0 });
});

writeRgbaToWebp(
  rocksStrip,
  ROCK_CELL * 4,
  ROCK_CELL,
  path.join(OUT_DIR, 'malakor_lvl6_extract_z3_rocks.webp'),
  92
);
writeMagentaQa(
  rocksStrip,
  ROCK_CELL * 4,
  ROCK_CELL,
  path.join(ROOT, 'qa_malakor_lvl6_z3_rocks.png')
);
console.log('Done! Rock heads:', JSON.stringify(rockHeads));
