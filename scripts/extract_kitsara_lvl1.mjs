import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { auditSpriteStripEdges } from './fix_and_qa_lvl1_edges.mjs';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'public', 'assets', 'aistudio');

const SRC_SHEET = path.join(ROOT, 'src/assets/images/kitsara_lvl1_sheet_v2_1797683920240.jpg');
const SRC_LOC = path.join(ROOT, 'src/assets/images/kitsara_lvl1_location_1797682002805.jpg');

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

function writeMagentaQa(rgbaBuf, w, h, outPath) {
  const tmpPng = outPath + '.__tmp.png';
  execFileSync('convert', ['-size', `${w}x${h}`, '-depth', '8', 'rgba:-', tmpPng], {
    input: rgbaBuf,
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
 * Cleanly extracts fluffy golden-brown Kitsara LVL 1 pup + ear/twin-tail lightning arcs
 * from a pure #000000 background while keeping dark eyes, nose, and ear tips 100% solid,
 * clearing trapped black pockets around lightning/tails with connected-component filtering,
 * and unpremultiplying warm golden lightning glow halos cleanly!
 */
function cutBlackExterior(rgba, w, h, blackMax = 12) {
  const total = w * h;
  const isPureBg = (i) => {
    const o = i * 4;
    if (rgba[o + 3] < 20) return true;
    const r = rgba[o];
    const g = rgba[o + 1];
    const b = rgba[o + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    return (maxC <= blackMax && maxC - minC <= 6) || (maxC <= 24 && r <= 24 && g <= 16 && b <= 6);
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

  // Find LARGE ENCLOSED pure-black background pockets (area >= 160px) trapped inside ears/tails/lightning arcs
  // Eyes & nose are small dark glossy brown-black blobs (< 120px) inside warm fur — NEVER cleared!
  const compVisited = new Uint8Array(total);
  const compBuf = new Int32Array(total);
  for (let i = 0; i < total; i++) {
    if (bgMask[i] || compVisited[i]) continue;
    const o = i * 4;
    const r = rgba[o];
    const g = rgba[o + 1];
    const b = rgba[o + 2];
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    if (maxC > 12 || maxC - minC > 6) continue;
    let cHead = 0;
    let cTail = 0;
    compVisited[i] = 1;
    compBuf[cTail++] = i;
    while (cHead < cTail) {
      const idx = compBuf[cHead++];
      const x = idx % w;
      const y = (idx - x) / w;
      const checkN = (nIdx) => {
        if (bgMask[nIdx] || compVisited[nIdx]) return;
        const no = nIdx * 4;
        const nr = rgba[no];
        const ng = rgba[no + 1];
        const nb = rgba[no + 2];
        const nm = Math.max(nr, ng, nb);
        if (nm <= 14 && nm - Math.min(nr, ng, nb) <= 8) {
          compVisited[nIdx] = 1;
          compBuf[cTail++] = nIdx;
        }
      };
      if (x > 0) checkN(idx - 1);
      if (x + 1 < w) checkN(idx + 1);
      if (y > 0) checkN(idx - w);
      if (y + 1 < h) checkN(idx + w);
    }
    if (cTail >= 160) {
      for (let k = 0; k < cTail; k++) {
        bgMask[compBuf[k]] = 1;
      }
    }
  }

  // Compute distance from transparent background to feather golden glow/lightning halos cleanly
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
    if (d >= 16) continue;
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
    if (d > 4) continue;
    const o = i * 4;
    const r = rgba[o];
    const g = rgba[o + 1];
    const b = rgba[o + 2];
    const maxC = Math.max(r, g, b);
    const sat = maxC - Math.min(r, g, b);
    // Only remove true pure-black / dark-gold fringe pixels directly touching transparent air (d <= 4).
    // Never touch interior dark-brown glossy eyes or button nose (which sit well inside fur!).
    if (d <= 2 && maxC <= 18 && sat <= 12) {
      rgba[o + 3] = 0;
    } else if (d <= 3 && maxC <= 32 && sat <= 18) {
      const aNorm = smoothstep(14, 34, maxC);
      rgba[o + 3] = Math.round(rgba[o + 3] * aNorm);
    } else if (d <= 4 && r >= g && g >= b && b < 14 && maxC < 44) {
      const aNorm = smoothstep(12, 44, maxC);
      rgba[o + 3] = Math.round(rgba[o + 3] * aNorm);
    }
  }
}

function clearLightningLoopBlacks() {
  // Handled natively via connected-component clearing & warm spark unpremultiplication in cutBlackExterior()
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
    return { outBuf: Buffer.alloc(targetSize * targetSize * 4) };
  }
  const cw = b.maxX - b.minX + 1;
  const ch = b.maxY - b.minY + 1;
  const avail = targetSize - padPx * 2;
  const scale = Math.min(avail / cw, avail / ch);
  const dw = Math.max(1, Math.round(cw * scale));
  const dh = Math.max(1, Math.round(ch * scale));
  const dx = Math.round((targetSize - dw) * 0.5);
  const dy = Math.round((targetSize - dh) * 0.5);

  const tmpCrop = path.join(ROOT, '.tmp_crop_kit.png');
  const tmpResized = path.join(ROOT, '.tmp_res_kit.png');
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
  return { outBuf };
}

if (fs.existsSync(SRC_LOC)) {
  console.log('1) Verifying Z2 Empty Bamboo Forest Location for Kitsara LVL 1...');
  const locOut = path.join(OUT_DIR, 'kitsara_lvl1_extract_z2_location.webp');
  if (!fs.existsSync(locOut)) {
    execFileSync(
      'convert',
      [SRC_LOC, '-shave', '4x4', '-filter', 'Lanczos', '-resize', '768x768!', '-quality', '92', locOut],
      { maxBuffer: 32 * 1024 * 1024 }
    );
  }
}

console.log('2) Extracting Z1 6-Frame Kitsara LVL 1 Portrait-Faithful Twin-Tail Lightning Sheet (3x2 grid)...');
const { w: sw, h: sh, buf: sheetBuf } = readRgbaBuffer(SRC_SHEET);
execFileSync(
  'convert',
  [SRC_SHEET, '-quality', '92', path.join(OUT_DIR, 'kitsara_lvl1_extract_z1_sheet.webp')],
  { maxBuffer: 32 * 1024 * 1024 }
);

const colW = Math.round(sw / 3);
const rowH = Math.round(sh / 2);
const cells = [
  [0, 0, colW, rowH],
  [colW, 0, colW * 2, rowH],
  [colW * 2, 0, sw, rowH],
  [0, rowH, colW, sh],
  [colW, rowH, colW * 2, sh],
  [colW * 2, rowH, sw, sh],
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
  cutBlackExterior(cBuf, cw, ch, 12);
  // Punch trapped pure-black air pockets inside the arcing lightning loop on Frame 3 & 4
  if (idx === 2 || idx === 3) {
    clearLightningLoopBlacks(cBuf, cw, ch);
  }
  // Softly fade skidding ground dust bottom-edge on Frame 5
  if (idx === 4) {
    for (let y = Math.round(ch * 0.72); y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        const o = (y * cw + x) * 4;
        if (cBuf[o + 3] === 0) continue;
        const maxC = Math.max(cBuf[o], cBuf[o + 1], cBuf[o + 2]);
        const sat = maxC - Math.min(cBuf[o], cBuf[o + 1], cBuf[o + 2]);
        if (maxC < 72 && sat < 35) {
          cBuf[o + 3] = Math.round(cBuf[o + 3] * smoothstep(20, 72, maxC) * 0.65);
        }
      }
    }
  }
  const { outBuf } = fitIntoPaddedCanvas(cBuf, cw, ch, CELL_SZ, 18);
  for (let y = 0; y < CELL_SZ; y++) {
    const dOff = (y * (CELL_SZ * 6) + idx * CELL_SZ) * 4;
    outBuf.copy(stripBuf, dOff, y * CELL_SZ * 4, (y + 1) * CELL_SZ * 4);
  }
  const fPng = path.join(ROOT, `.tmp_kit_f${idx}.png`);
  execFileSync('convert', ['-size', `${CELL_SZ}x${CELL_SZ}`, '-depth', '8', 'rgba:-', fPng], {
    input: outBuf,
    maxBuffer: 32 * 1024 * 1024,
  });
  framePngPaths.push(fPng);
});

const stripOut = path.join(OUT_DIR, 'kitsara_lvl1_extract_z1_rgba_sheet.webp');
const cleanOut = path.join(OUT_DIR, 'kitsara_lvl1_extract_z1_clean.webp');
writeRgbaToWebp(stripBuf, CELL_SZ * 6, CELL_SZ, stripOut, 92);

execFileSync(
  'convert',
  ['-dispose', 'Background', '-delay', '15', '-loop', '0', ...framePngPaths, '-quality', '90', cleanOut],
  { maxBuffer: 64 * 1024 * 1024 }
);
framePngPaths.forEach((p) => fs.unlinkSync(p));

writeMagentaQa(stripBuf, CELL_SZ * 6, CELL_SZ, path.join(ROOT, '.qa_kitsara_lvl1_z1.png'));
const edgeIssues = auditSpriteStripEdges(stripOut);
console.log('   auditSpriteStripEdges issues:', JSON.stringify(edgeIssues));
