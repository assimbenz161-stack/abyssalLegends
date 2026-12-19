import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { auditSpriteStripEdges } from './fix_and_qa_lvl1_edges.mjs';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'public', 'assets', 'aistudio');

const SRC_SHEET = path.join(ROOT, 'src/assets/images/glaciermaw_lvl6_sheet_v2_1797683919186.jpg');
const SRC_BLUEFIRE = path.join(ROOT, 'src/assets/images/glaciermaw_lvl6_bluefire_vfx_1797683918237.jpg');
const SRC_LOC = path.join(ROOT, 'src/assets/images/glaciermaw_lvl6_location_1797682004762.jpg');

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
  execFileSync('convert', ['-size', `${w}x${h}`, '-depth', '8', 'rgba:-', tmpPng], {
    input: buf,
    maxBuffer: 64 * 1024 * 1024,
  });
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
      for (let d = -16; d <= 16; d++) {
        for (const [px, py] of [
          [cx + d, cy],
          [cx, cy + d],
        ]) {
          if (px >= 0 && px < w && py >= 0 && py < h) {
            const o = (py * w + px) * 4;
            raw[o] = 255;
            raw[o + 1] = 255;
            raw[o + 2] = 0;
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
 * Cleanly extracts dragon art from a pure #000000 background via exterior flood-fill,
 * punches dark-blue/black interior pockets and aura halos around head/wings/fire,
 * while preserving icy slate scales, glowing cyan eyes, and painted blue dragon fire!
 */
function cutBlackExteriorDragon(rgba, w, h, blackMax = 18) {
  const total = w * h;
  const isBgPixel = (i) => {
    const o = i * 4;
    if (rgba[o + 3] < 20) return true;
    const r = rgba[o];
    const g = rgba[o + 1];
    const b = rgba[o + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    // Pure black OR very dark low-contrast blue-black aura haze surrounding glowing breath
    return (maxC <= blackMax && maxC - minC <= 12) || (maxC <= 28 && r <= 10 && g <= 16 && b <= 28);
  };

  const bgMask = new Uint8Array(total);
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const enqueue = (idx) => {
    if (visited[idx]) return;
    visited[idx] = 1;
    if (isBgPixel(idx)) {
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

  // Also clear enclosed pure-black holes inside tattered wings / horn gaps / tail loop
  for (let i = 0; i < total; i++) {
    if (bgMask[i]) continue;
    const o = i * 4;
    const r = rgba[o];
    const g = rgba[o + 1];
    const b = rgba[o + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    if ((maxC <= 14 && maxC - minC <= 9) || (maxC <= 24 && r <= 8 && g <= 14 && b <= 24)) {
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
    if (d >= 18) continue;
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

  // Softly fade & unpremultiply outer dark-blue glow halos touching transparent air
  // (eliminates black rings around horns, jaws, wisps, and fire plumes on magenta/bright scenes!)
  for (let i = 0; i < total; i++) {
    if (bgMask[i]) continue;
    const d = distToBg[i];
    if (d > 18) continue;
    const o = i * 4;
    const r = rgba[o];
    const g = rgba[o + 1];
    const b = rgba[o + 2];
    const maxC = Math.max(r, g, b);
    const sat = maxC - Math.min(r, g, b);
    const isDarkHalo = maxC <= 34 || (b >= g && g >= r && maxC < 96 && r < 22);
    if (d <= 2 && maxC <= 26 && sat <= 18) {
      rgba[o + 3] = 0;
    } else if (isDarkHalo) {
      const aNorm = smoothstep(14, 96, maxC);
      const distFade = d <= 6 ? aNorm : aNorm + (1 - aNorm) * smoothstep(6, 18, d);
      const nextA = Math.max(0, Math.min(1, distFade));
      if (nextA < 0.04) {
        rgba[o + 3] = 0;
      } else {
        // Gentle unpremultiplication for glowing blue halo edges
        if (b > r + 14 && nextA < 0.85) {
          const boost = Math.max(0.32, Math.pow(nextA, 0.55));
          rgba[o] = Math.min(255, Math.round(r / boost));
          rgba[o + 1] = Math.min(255, Math.round(g / boost));
          rgba[o + 2] = Math.min(255, Math.round(b / boost));
        }
        rgba[o + 3] = Math.round(rgba[o + 3] * nextA);
      }
    }
  }
}

/**
 * Unpremultiplies additive fire/plasma on pure #000000 black so alpha = intensity,
 * preserving rich electric cobalt blue, cyan plasma, and blinding white-cyan hot core.
 */
function cutBlackFireToRgba(rgba, w, h) {
  for (let i = 0; i < w * h; i++) {
    const o = i * 4;
    const r = rgba[o];
    const g = rgba[o + 1];
    const b = rgba[o + 2];
    const maxC = Math.max(r, g, b);
    if (maxC <= 6) {
      rgba[o] = 0;
      rgba[o + 1] = 0;
      rgba[o + 2] = 0;
      rgba[o + 3] = 0;
      continue;
    }
    const alphaNorm = smoothstep(6, 200, maxC);
    const safeA = Math.max(0.08, Math.pow(alphaNorm, 0.78));
    rgba[o] = Math.min(255, Math.round(r / safeA));
    rgba[o + 1] = Math.min(255, Math.round(g / safeA));
    rgba[o + 2] = Math.min(255, Math.round(b / safeA));
    rgba[o + 3] = Math.min(255, Math.round(alphaNorm * 255));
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

function fitIntoPaddedCanvas(srcRgba, sw, sh, targetSize, padPx, unsharp = false) {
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

  const tmpCrop = path.join(ROOT, '.tmp_crop_gm.png');
  const tmpResized = path.join(ROOT, '.tmp_res_gm.png');
  const cropBuf = Buffer.alloc(cw * ch * 4);
  for (let y = 0; y < ch; y++) {
    const srcOff = ((b.minY + y) * sw + b.minX) * 4;
    srcRgba.copy(cropBuf, y * cw * 4, srcOff, srcOff + cw * 4);
  }
  execFileSync('convert', ['-size', `${cw}x${ch}`, '-depth', '8', 'rgba:-', tmpCrop], {
    input: cropBuf,
    maxBuffer: 64 * 1024 * 1024,
  });
  const resizeArgs = [
    '-size',
    `${targetSize}x${targetSize}`,
    'xc:none',
    '(',
    tmpCrop,
    '-filter',
    'Lanczos',
    '-resize',
    `${dw}x${dh}!`,
  ];
  if (unsharp) {
    resizeArgs.push('-unsharp', '0x0.65+0.45+0.02');
  }
  resizeArgs.push(
    ')',
    '-geometry',
    `+${dx}+${dy}`,
    '-composite',
    '-depth',
    '8',
    tmpResized
  );
  execFileSync('convert', resizeArgs, { maxBuffer: 64 * 1024 * 1024 });
  const outBuf = execFileSync('convert', [tmpResized, '-depth', '8', 'rgba:-'], {
    maxBuffer: 64 * 1024 * 1024,
  });
  fs.unlinkSync(tmpCrop);
  fs.unlinkSync(tmpResized);
  return { outBuf, bounds: b, scale, dx, dy };
}

/**
 * Fits a painted LEFT->RIGHT fire plume so its left nozzle origin aligns cleanly at nozzleX
 * and vertical center sits at targetH/2 with generous margins on all sides.
 */
function fitFirePlumeToCell(srcRgba, sw, sh, cellW, cellH, padLeft = 10, padRight = 24, padY = 20) {
  const b = getOpaqueBounds(srcRgba, sw, sh, 16);
  if (b.maxX < b.minX) return Buffer.alloc(cellW * cellH * 4);
  const cw = b.maxX - b.minX + 1;
  const ch = b.maxY - b.minY + 1;
  const availW = cellW - padLeft - padRight;
  const availH = cellH - padY * 2;
  const scale = Math.min(availW / cw, availH / ch);
  const dw = Math.max(1, Math.round(cw * scale));
  const dh = Math.max(1, Math.round(ch * scale));

  // Measure vertical center of mass of the left 12% nozzle edge so fire aligns straight on the axis
  let sySum = 0;
  let swSum = 0;
  const nozzleEnd = Math.min(b.maxX, b.minX + Math.max(6, Math.round(cw * 0.14)));
  for (let y = b.minY; y <= b.maxY; y++) {
    for (let x = b.minX; x <= nozzleEnd; x++) {
      const a = srcRgba[(y * sw + x) * 4 + 3];
      if (a > 24) {
        sySum += (y - b.minY) * a;
        swSum += a;
      }
    }
  }
  const nozzleRelY = swSum > 0 ? sySum / swSum : ch * 0.5;
  const dx = padLeft;
  const dy = Math.round(cellH * 0.5 - nozzleRelY * scale);
  const clampedDy = Math.max(8, Math.min(cellH - dh - 8, dy));

  const tmpCrop = path.join(ROOT, '.tmp_crop_bf.png');
  const tmpResized = path.join(ROOT, '.tmp_res_bf.png');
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
      `${cellW}x${cellH}`,
      'xc:none',
      '(',
      tmpCrop,
      '-filter',
      'Lanczos',
      '-resize',
      `${dw}x${dh}!`,
      ')',
      '-geometry',
      `+${dx}+${clampedDy}`,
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
  return outBuf;
}

if (fs.existsSync(SRC_LOC)) {
  console.log('1) Verifying Z2 Empty Stormy Glacial Peak Location for Glaciermaw LVL 6...');
  const locOut = path.join(OUT_DIR, 'glaciermaw_lvl6_extract_z2_location.webp');
  if (!fs.existsSync(locOut)) {
    execFileSync(
      'convert',
      [SRC_LOC, '-shave', '4x4', '-filter', 'Lanczos', '-resize', '768x768!', '-quality', '92', locOut],
      { maxBuffer: 32 * 1024 * 1024 }
    );
  }
}

console.log('2) Extracting Z1 6-Frame Glaciermaw LVL 6 Real Blue Dragon Fire Sheet (3x2 grid, #000000)...');
const { w: sw, h: sh, buf: sheetBuf } = readRgbaBuffer(SRC_SHEET);
execFileSync(
  'convert',
  [SRC_SHEET, '-quality', '92', path.join(OUT_DIR, 'glaciermaw_lvl6_extract_z1_sheet.webp')],
  { maxBuffer: 32 * 1024 * 1024 }
);

// 3 columns x 2 rows evenly spaced on pure black
const colW = Math.round(sw / 3);
const rowH = Math.round(sh / 2);
const gridCells = [
  [0, 0, colW, rowH], // 0: guard (1 tail, unclipped)
  [colW, 0, colW * 2, rowH], // 1: inhale roaring glowing throat (1 tail, unclipped)
  [colW * 2, 0, sw, rowH], // 2: ignition blue fire jet shooting right
  [0, rowH, colW, sh], // 3: peak roaring blue fire torrent shooting right
  [colW, rowH, colW * 2, sh], // 4: recoil closing jaws + fading wisps & embers
  [0, 0, colW, rowH], // 5: reuse clean Frame 0 guard (guarantees 1 tail & seamless loop — raw cell 5 had 2 tails!)
];

const CELL_SZ = 400;
const stripBuf = Buffer.alloc(CELL_SZ * 6 * CELL_SZ * 4);
const framePngPaths = [];
let heroSourceRgba = null;
let heroSourceW = 0;
let heroSourceH = 0;

gridCells.forEach(([x0, y0, x1, y1], idx) => {
  const cw = x1 - x0;
  const ch = y1 - y0;
  const cBuf = Buffer.alloc(cw * ch * 4);
  for (let y = 0; y < ch; y++) {
    const sOff = ((y0 + y) * sw + x0) * 4;
    sheetBuf.copy(cBuf, y * cw * 4, sOff, sOff + cw * 4);
  }
  cutBlackExteriorDragon(cBuf, cw, ch, 18);

  // Save crisp unclipped Frame 1 (inhale roaring glowing cyan jaws) for Z3 full-wingspan hero!
  if (idx === 1) {
    heroSourceRgba = Buffer.from(cBuf);
    heroSourceW = cw;
    heroSourceH = ch;
  }

  // Unpremultiply ONLY saturated dark-blue mist haze around the blue dragon fire (protect neutral wing membranes!)
  if (idx === 2 || idx === 3 || idx === 4) {
    for (let y = 0; y < ch; y++) {
      for (let x = Math.round(cw * 0.56); x < cw; x++) {
        const o = (y * cw + x) * 4;
        if (cBuf[o + 3] === 0) continue;
        const r = cBuf[o];
        const g = cBuf[o + 1];
        const b = cBuf[o + 2];
        const maxC = Math.max(r, g, b);
        const sat = maxC - Math.min(r, g, b);
        const isBlueFireHaze = b > r + 14 && b >= g && maxC < 118 && r < 34;
        if (idx === 2 || idx === 3) {
          // Only touch air outside the wing (right 28% or lower-right below wingtip)
          const outsideWing = x > cw * 0.72 || (idx === 3 && x > cw * 0.64 && y > ch * 0.56);
          if (outsideWing && maxC < 38 && sat < 24) {
            cBuf[o + 3] = 0;
          } else if (outsideWing && isBlueFireHaze) {
            const aNorm = smoothstep(32, 118, maxC);
            if (aNorm < 0.05) {
              cBuf[o + 3] = 0;
            } else {
              const boost = Math.max(0.38, Math.pow(aNorm, 0.55));
              cBuf[o] = Math.min(255, Math.round(r / boost));
              cBuf[o + 1] = Math.min(255, Math.round(g / boost));
              cBuf[o + 2] = Math.min(255, Math.round(b / boost));
              cBuf[o + 3] = Math.min(cBuf[o + 3], Math.round(aNorm * 255));
            }
          }
        }
      }
    }
  }

  // Softly fade right edge on breath frames (idx 2 & 3) where blue fire extends near cell boundary
  if (idx === 2 || idx === 3) {
    const fadeW = idx === 3 ? 52 : 42;
    for (let y = 0; y < ch; y++) {
      for (let x = Math.max(0, cw - fadeW); x < cw; x++) {
        const t = (cw - 1 - x) / fadeW;
        const o = (y * cw + x) * 4;
        cBuf[o + 3] = Math.round(cBuf[o + 3] * smoothstep(0, 1, t));
      }
    }
    if (idx === 3) {
      // Softly feather bottom edge of fire plume if any sparks kiss bottom edge
      const fadeH = 20;
      for (let y = Math.max(0, ch - fadeH); y < ch; y++) {
        const t = (ch - 1 - y) / fadeH;
        for (let x = Math.round(cw * 0.52); x < cw; x++) {
          const o = (y * cw + x) * 4;
          cBuf[o + 3] = Math.round(cBuf[o + 3] * smoothstep(0, 1, t));
        }
      }
    }
  }

  const { outBuf } = fitIntoPaddedCanvas(cBuf, cw, ch, CELL_SZ, 18);
  for (let y = 0; y < CELL_SZ; y++) {
    const dOff = (y * (CELL_SZ * 6) + idx * CELL_SZ) * 4;
    outBuf.copy(stripBuf, dOff, y * CELL_SZ * 4, (y + 1) * CELL_SZ * 4);
  }
  const fPng = path.join(ROOT, `.tmp_gm_f${idx}.png`);
  execFileSync('convert', ['-size', `${CELL_SZ}x${CELL_SZ}`, '-depth', '8', 'rgba:-', fPng], {
    input: outBuf,
    maxBuffer: 32 * 1024 * 1024,
  });
  framePngPaths.push(fPng);
});

const stripOut = path.join(OUT_DIR, 'glaciermaw_lvl6_extract_z1_rgba_sheet.webp');
const cleanOut = path.join(OUT_DIR, 'glaciermaw_lvl6_extract_z1_clean.webp');
writeRgbaToWebp(stripBuf, CELL_SZ * 6, CELL_SZ, stripOut, 92);

execFileSync(
  'convert',
  ['-dispose', 'Background', '-delay', '15', '-loop', '0', ...framePngPaths, '-quality', '90', cleanOut],
  { maxBuffer: 64 * 1024 * 1024 }
);
framePngPaths.forEach((p) => fs.unlinkSync(p));

writeMagentaQa(stripBuf, CELL_SZ * 6, CELL_SZ, path.join(ROOT, '.qa_glaciermaw_lvl6_z1.png'));
const edgeIssues = auditSpriteStripEdges(stripOut);
console.log('   Z1 auditSpriteStripEdges issues:', JSON.stringify(edgeIssues));

console.log('3) Extracting Z3 Full-Wingspan Unclipped Glaciermaw LVL 6 Hero (from Frame 1 — ZERO flat cuts)...');
const HERO_SZ = 840;
// Generous 105px (~12.5%) padding around the full-wingspan dragon on an 840x840 transparent canvas!
const heroRes = fitIntoPaddedCanvas(heroSourceRgba, heroSourceW, heroSourceH, HERO_SZ, 76, true);
const heroOut = path.join(OUT_DIR, 'glaciermaw_lvl6_extract_z3_hero.webp');
writeRgbaToWebp(heroRes.outBuf, HERO_SZ, HERO_SZ, heroOut, 94);

// Auto-measure exact torso centerline & glowing white-cyan OPEN MOUTH throat hotspot
const hb = heroRes.bounds;
const mapX = (origX) => (heroRes.dx + (origX - hb.minX) * heroRes.scale) / HERO_SZ;
const mapY = (origY) => (heroRes.dy + (origY - hb.minY) * heroRes.scale) / HERO_SZ;

let sumMouthX = 0;
let sumMouthY = 0;
let sumMouthW = 0;
for (let y = Math.round(heroSourceH * 0.24); y < Math.round(heroSourceH * 0.44); y++) {
  for (let x = Math.round(heroSourceW * 0.46); x < Math.round(heroSourceW * 0.64); x++) {
    const o = (y * heroSourceW + x) * 4;
    if (heroSourceRgba[o + 3] < 180) continue;
    const r = heroSourceRgba[o];
    const g = heroSourceRgba[o + 1];
    const b = heroSourceRgba[o + 2];
    const wgt = Math.max(0, r - 180) + Math.max(0, g - 210) + Math.max(0, b - 220);
    if (wgt > 45) {
      sumMouthX += x * wgt;
      sumMouthY += y * wgt;
      sumMouthW += wgt;
    }
  }
}
const mouthOrigX = sumMouthW > 0 ? sumMouthX / sumMouthW + heroSourceW * 0.015 : Math.round(heroSourceW * 0.58);
const mouthOrigY = sumMouthW > 0 ? sumMouthY / sumMouthW : Math.round(heroSourceH * 0.34);
const metrics = {
  centerXPct: Number(mapX((hb.minX + hb.maxX) * 0.5).toFixed(4)),
  mouthXPct: Number(mapX(mouthOrigX).toFixed(4)),
  mouthYPct: Number(mapY(mouthOrigY).toFixed(4)),
};
console.log('   Glaciermaw Hero Metrics (MOUTH emission):', JSON.stringify(metrics));
console.log('   Glaciermaw Hero padded bounds (px):', {
  leftMargin: heroRes.dx,
  rightMargin: HERO_SZ - (heroRes.dx + Math.round((hb.maxX - hb.minX + 1) * heroRes.scale)),
  topMargin: heroRes.dy,
  bottomMargin: HERO_SZ - (heroRes.dy + Math.round((hb.maxY - hb.minY + 1) * heroRes.scale)),
});
writeMagentaQa(
  heroRes.outBuf,
  HERO_SZ,
  HERO_SZ,
  path.join(ROOT, '.qa_glaciermaw_lvl6_z3_hero.png'),
  [
    { x: metrics.centerXPct, y: 0.54 },
    { x: metrics.mouthXPct, y: metrics.mouthYPct },
  ]
);

console.log('4) Extracting Real Painted Blue Dragon Fire Breath 6x1 Strip (3x2 grid, #000000)...');
const { w: fw, h: fh, buf: fireBuf } = readRgbaBuffer(SRC_BLUEFIRE);
const fColW = Math.round(fw / 3);
const fRowH = Math.round(fh / 2);
const fireCells = [
  [0, 0, fColW, fRowH],
  [fColW, 0, fColW * 2, fRowH],
  [fColW * 2, 0, fw, fRowH],
  [0, fRowH, fColW, fh],
  [fColW, fRowH, fColW * 2, fh],
  [fColW * 2, fRowH, fw, fh],
];

const BF_CELL_W = 480;
const BF_CELL_H = 360;
const fireStripBuf = Buffer.alloc(BF_CELL_W * 6 * BF_CELL_H * 4);

fireCells.forEach(([x0, y0, x1, y1], idx) => {
  const cw = x1 - x0;
  const ch = y1 - y0;
  const cBuf = Buffer.alloc(cw * ch * 4);
  for (let y = 0; y < ch; y++) {
    const sOff = ((y0 + y) * fw + x0) * 4;
    fireBuf.copy(cBuf, y * cw * 4, sOff, sOff + cw * 4);
  }
  // Organic wavy flame-tongue fade on Frame 2 (top-right torrent) so zero flat vertical line appears!
  if (idx === 2) {
    const baseFadeW = 148;
    for (let y = 0; y < ch; y++) {
      const wave =
        Math.sin(y * 0.075) * 34 +
        Math.sin(y * 0.19 + 1.4) * 20 +
        Math.cos(y * 0.035 + 0.6) * 26;
      const localFadeW = Math.max(60, baseFadeW + wave);
      for (let x = Math.max(0, cw - Math.ceil(localFadeW)); x < cw; x++) {
        const t = Math.max(0, Math.min(1, (cw - 1 - x) / localFadeW));
        const m = smoothstep(0.05, 0.92, t);
        const o = (y * cw + x) * 4;
        cBuf[o] = Math.round(cBuf[o] * m);
        cBuf[o + 1] = Math.round(cBuf[o + 1] * m);
        cBuf[o + 2] = Math.round(cBuf[o + 2] * m);
      }
    }
  }
  cutBlackFireToRgba(cBuf, cw, ch);
  const cellOut = fitFirePlumeToCell(cBuf, cw, ch, BF_CELL_W, BF_CELL_H, 8, 22, 18);
  for (let y = 0; y < BF_CELL_H; y++) {
    const dOff = (y * (BF_CELL_W * 6) + idx * BF_CELL_W) * 4;
    cellOut.copy(fireStripBuf, dOff, y * BF_CELL_W * 4, (y + 1) * BF_CELL_W * 4);
  }
});

const fireOut = path.join(OUT_DIR, 'glaciermaw_lvl6_extract_z3_bluefire.webp');
writeRgbaToWebp(fireStripBuf, BF_CELL_W * 6, BF_CELL_H, fireOut, 92);
writeMagentaQa(fireStripBuf, BF_CELL_W * 6, BF_CELL_H, path.join(ROOT, '.qa_glaciermaw_lvl6_bluefire.png'));
console.log('   Saved:', fireOut);
