import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';

const ASSETS_DIR = path.join(process.cwd(), 'public', 'assets', 'aistudio');

function maxContigTrue(arr) {
  let best = 0;
  let cur = 0;
  for (let i = 0; i < arr.length; i++) {
    if (arr[i]) {
      cur++;
      if (cur > best) best = cur;
    } else {
      cur = 0;
    }
  }
  return best;
}

/**
 * Inspects a 2400x400 (6x 400x400) horizontal RGBA strip for:
 *  - outer margin violations (opaque pixels alpha > 24 within 6px of top/bottom/left/right)
 *  - razor-flat horizontal/vertical crops (>= 44px contiguous opaque run jumping straight to transparent 2px out)
 */
export function auditSpriteStripEdges(stripPath) {
  const dimRaw = execFileSync('identify', ['-format', '%w %h', stripPath]).toString().trim();
  const [W, H] = dimRaw.split(/\s+/).map(Number);
  const CW = Math.floor(W / 6);
  const buf = execFileSync('convert', [stripPath, '-depth', '8', 'rgba:-'], {
    maxBuffer: 40 * 1024 * 1024,
  });

  const issues = [];
  for (let frame = 0; frame < 6; frame++) {
    const x0 = frame * CW;
    let topTouch = false;
    let botTouch = false;
    let leftTouch = false;
    let rightTouch = false;
    let flatBotRow = -1;
    let flatRightCol = -1;
    let flatLeftCol = -1;
    let flatTopRow = -1;

    // 1. Strict 6px clear transparent perimeter (no pixel alpha > 24)
    for (let y = 0; y < 6; y++) {
      for (let x = 0; x < CW; x++) {
        if (buf[(y * W + x0 + x) * 4 + 3] > 24) {
          topTouch = true;
          break;
        }
      }
      if (topTouch) break;
    }
    for (let y = H - 6; y < H; y++) {
      for (let x = 0; x < CW; x++) {
        if (buf[(y * W + x0 + x) * 4 + 3] > 24) {
          botTouch = true;
          break;
        }
      }
      if (botTouch) break;
    }
    for (let x = 0; x < 6; x++) {
      for (let y = 0; y < H; y++) {
        if (buf[(y * W + x0 + x) * 4 + 3] > 24) {
          leftTouch = true;
          break;
        }
      }
      if (leftTouch) break;
    }
    for (let x = CW - 6; x < CW; x++) {
      for (let y = 0; y < H; y++) {
        if (buf[(y * W + x0 + x) * 4 + 3] > 24) {
          rightTouch = true;
          break;
        }
      }
      if (rightTouch) break;
    }

    // 2. Razor-flat cut detector anywhere inside outer 44px bands:
    // Contiguous high-opacity (>110) line >= 60px long dropping suddenly to 0 (>20) 2px further out.
    const rowMask = new Uint8Array(CW);
    for (let y = H - 44; y < H - 2; y++) {
      let cOut = 0;
      for (let x = 0; x < CW; x++) {
        rowMask[x] = buf[(y * W + x0 + x) * 4 + 3] > 110 ? 1 : 0;
        if (buf[((y + 2) * W + x0 + x) * 4 + 3] > 20) cOut++;
      }
      if (maxContigTrue(rowMask) >= 60 && cOut === 0) {
        flatBotRow = y;
        break;
      }
    }
    for (let y = 2; y < 44; y++) {
      let cOut = 0;
      for (let x = 0; x < CW; x++) {
        rowMask[x] = buf[(y * W + x0 + x) * 4 + 3] > 110 ? 1 : 0;
        if (buf[((y - 2) * W + x0 + x) * 4 + 3] > 20) cOut++;
      }
      if (maxContigTrue(rowMask) >= 60 && cOut === 0) {
        flatTopRow = y;
        break;
      }
    }

    const colMask = new Uint8Array(H);
    for (let x = CW - 44; x < CW - 2; x++) {
      let cOut = 0;
      for (let y = 0; y < H; y++) {
        colMask[y] = buf[(y * W + x0 + x) * 4 + 3] > 110 ? 1 : 0;
        if (buf[(y * W + x0 + x + 2) * 4 + 3] > 20) cOut++;
      }
      if (maxContigTrue(colMask) >= 60 && cOut === 0) {
        flatRightCol = x;
        break;
      }
    }
    for (let x = 2; x < 44; x++) {
      let cOut = 0;
      for (let y = 0; y < H; y++) {
        colMask[y] = buf[(y * W + x0 + x) * 4 + 3] > 110 ? 1 : 0;
        if (buf[(y * W + x0 + x - 2) * 4 + 3] > 20) cOut++;
      }
      if (maxContigTrue(colMask) >= 60 && cOut === 0) {
        flatLeftCol = x;
        break;
      }
    }

    if (
      topTouch ||
      botTouch ||
      leftTouch ||
      rightTouch ||
      flatBotRow >= 0 ||
      flatTopRow >= 0 ||
      flatRightCol >= 0 ||
      flatLeftCol >= 0
    ) {
      issues.push({
        frame: frame + 1,
        topTouch,
        botTouch,
        leftTouch,
        rightTouch,
        flatTopRow,
        flatBotRow,
        flatLeftCol,
        flatRightCol,
      });
    }
  }
  return issues;
}

function smoothstep01(t) {
  const c = Math.max(0, Math.min(1, t));
  return c * c * (3 - 2 * c);
}

/**
 * Analyzes a single 6x1 RGBA strip, softly feathering ONLY edges clipped flat against cell borders
 * (e.g. waist/thigh crops or starburst/fire bursts hitting walls) and smoothly padding all frames
 * into a guaranteed safe transparent border (>= 12px margin on all 4 sides).
 */
function processAndFixStrip(stripPath, cleanPath) {
  const dimRaw = execFileSync('identify', ['-format', '%w %h', stripPath]).toString().trim();
  const [W, H] = dimRaw.split(/\s+/).map(Number);
  const CW = Math.floor(W / 6);
  const srcBuf = execFileSync('convert', [stripPath, '-depth', '8', 'rgba:-'], {
    maxBuffer: 40 * 1024 * 1024,
  });

  const frameClips = [];
  const rowMask = new Uint8Array(CW);
  const colMask = new Uint8Array(H);

  for (let frame = 0; frame < 6; frame++) {
    const x0 = frame * CW;
    let minX = CW, maxX = -1, minY = H, maxY = -1;
    let botMaxContig = 0;
    let topMaxContig = 0;
    let leftMaxContig = 0;
    let rightMaxContig = 0;

    for (let y = 0; y < H; y++) {
      let rowAny = 0;
      for (let x = 0; x < CW; x++) {
        const a = srcBuf[(y * W + x0 + x) * 4 + 3];
        const on = a > 24 ? 1 : 0;
        rowMask[x] = on;
        if (on) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
          rowAny++;
        }
      }
      if (rowAny > 0) {
        if (y >= H - 12) botMaxContig = Math.max(botMaxContig, maxContigTrue(rowMask));
        if (y <= 11) topMaxContig = Math.max(topMaxContig, maxContigTrue(rowMask));
      }
    }

    for (let x = 0; x < CW; x++) {
      let colAny = 0;
      for (let y = 0; y < H; y++) {
        const on = srcBuf[(y * W + x0 + x) * 4 + 3] > 24 ? 1 : 0;
        colMask[y] = on;
        if (on) colAny++;
      }
      if (colAny > 0) {
        if (x <= 11) leftMaxContig = Math.max(leftMaxContig, maxContigTrue(colMask));
        if (x >= CW - 12) rightMaxContig = Math.max(rightMaxContig, maxContigTrue(colMask));
      }
    }

    const clipBottom = maxY >= H - 12 && botMaxContig >= 44;
    const clipTop = minY <= 7 && topMaxContig >= 18;
    const clipLeft = minX <= 7 && leftMaxContig >= 16;
    const clipRight = maxX >= CW - 8 && rightMaxContig >= 16;

    frameClips.push({
      minX,
      maxX,
      minY,
      maxY,
      clipTop,
      clipBottom,
      clipLeft,
      clipRight,
      needsPadding: minX < 12 || maxX > CW - 13 || minY < 12 || maxY > H - 13,
    });
  }

  const anyNeedsFix = frameClips.some(
    (c) => c.clipTop || c.clipBottom || c.clipLeft || c.clipRight || c.needsPadding
  );
  if (!anyNeedsFix) return false;

  const TARGET_PAD = 12;
  let globalScale = 1.0;
  for (let frame = 0; frame < 6; frame++) {
    const c = frameClips[frame];
    if (c.maxX < c.minX || c.maxY < c.minY) continue;
    const bw = Math.max(1, c.maxX - c.minX + 1);
    const bh = Math.max(1, c.maxY - c.minY + 1);
    globalScale = Math.min(
      globalScale,
      (CW - TARGET_PAD * 2) / bw,
      (H - TARGET_PAD * 2) / bh
    );
  }
  globalScale = Math.min(globalScale, 0.94);

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'sprite-fix-'));
  const fixedFramePngs = [];

  try {
    for (let frame = 0; frame < 6; frame++) {
      const c = frameClips[frame];
      const x0 = frame * CW;
      const cell = Buffer.alloc(CW * H * 4);

      for (let y = 0; y < H; y++) {
        for (let x = 0; x < CW; x++) {
          const si = (y * W + x0 + x) * 4;
          const di = (y * CW + x) * 4;
          cell[di] = srcBuf[si];
          cell[di + 1] = srcBuf[si + 1];
          cell[di + 2] = srcBuf[si + 2];
          let a = srcBuf[si + 3];

          if (a > 0) {
            let mult = 1.0;
            if (c.clipBottom) {
              const distFromBot = Math.max(0, c.maxY - y);
              const arch = Math.sin((x / CW) * Math.PI) * 8;
              const fadeDist = 46 + arch;
              if (distFromBot < fadeDist) {
                mult *= smoothstep01((distFromBot - 2) / fadeDist);
              }
            }
            if (c.clipRight) {
              const distFromRight = Math.max(0, c.maxX - x);
              const rayWave = 9 * Math.sin(y * 0.21) + 6 * Math.cos(y * 0.43);
              const fadeDist = Math.max(28, 46 + rayWave);
              if (distFromRight < fadeDist) {
                mult *= smoothstep01((distFromRight - 2) / fadeDist);
              }
            }
            if (c.clipLeft) {
              const distFromLeft = Math.max(0, x - c.minX);
              const rayWave = 7 * Math.sin(y * 0.19) + 4 * Math.cos(y * 0.41);
              const fadeDist = Math.max(26, 40 + rayWave);
              if (distFromLeft < fadeDist) {
                mult *= smoothstep01((distFromLeft - 2) / fadeDist);
              }
            }
            if (c.clipTop) {
              const distFromTop = Math.max(0, y - c.minY);
              const rayWave = 8 * Math.sin(x * 0.23) + 5 * Math.cos(x * 0.49);
              const fadeDist = Math.max(26, 44 + rayWave);
              if (distFromTop < fadeDist) {
                mult *= smoothstep01((distFromTop - 2) / fadeDist);
              }
            }
            a = Math.round(a * mult);
          }
          cell[di + 3] = a;
        }
      }

      const rawCellPath = path.join(tmpDir, `raw_${frame}.png`);
      const scaledPiecePath = path.join(tmpDir, `piece_${frame}.png`);
      const outCellPath = path.join(tmpDir, `out_${frame}.png`);
      fs.writeFileSync(rawCellPath + '.rgba', cell);
      execFileSync('convert', [
        '-size',
        `${CW}x${H}`,
        '-depth',
        '8',
        `rgba:${rawCellPath}.rgba`,
        rawCellPath,
      ]);

      const boxStr = execFileSync('convert', [rawCellPath, '-format', '%@', 'info:'])
        .toString()
        .trim();
      const m = boxStr.match(/(\d+)x(\d+)\+(\d+)\+(\d+)/);
      if (m) {
        const bw = Number(m[1]);
        const bh = Number(m[2]);
        const bx = Number(m[3]);
        const by = Number(m[4]);
        const availW = CW - TARGET_PAD * 2;
        const availH = H - TARGET_PAD * 2;
        const frameScale = Math.min(globalScale, availW / Math.max(1, bw), availH / Math.max(1, bh));
        const rw = Math.max(1, Math.round(bw * frameScale));
        const rh = Math.max(1, Math.round(bh * frameScale));
        const origCenterX = bx + bw * 0.5;
        const scaledCenterX = CW * 0.5 + (origCenterX - CW * 0.5) * frameScale;
        const destX = Math.max(
          TARGET_PAD,
          Math.min(CW - TARGET_PAD - rw, Math.round(scaledCenterX - rw * 0.5))
        );
        const origCenterY = by + bh * 0.5;
        const scaledCenterY = H * 0.5 + (origCenterY - H * 0.5) * frameScale;
        const destY = Math.max(
          TARGET_PAD,
          Math.min(H - TARGET_PAD - rh, Math.round(scaledCenterY - rh * 0.5))
        );

        execFileSync('convert', [
          rawCellPath,
          '-crop',
          `${bw}x${bh}+${bx}+${by}`,
          '+repage',
          '-filter',
          'Lanczos',
          '-resize',
          `${rw}x${rh}!`,
          scaledPiecePath,
        ]);
        execFileSync('convert', [
          '-size',
          `${CW}x${H}`,
          'xc:none',
          scaledPiecePath,
          '-geometry',
          `+${destX}+${destY}`,
          '-composite',
          outCellPath,
        ]);
      } else {
        fs.copyFileSync(rawCellPath, outCellPath);
      }
      fixedFramePngs.push(outCellPath);
    }

    execFileSync('convert', [
      ...fixedFramePngs,
      '+append',
      '-define',
      'webp:lossless=false',
      '-quality',
      '92',
      stripPath,
    ]);

    if (cleanPath && fs.existsSync(cleanPath)) {
      execFileSync('convert', [
        '-dispose',
        'Background',
        '-delay',
        '26',
        ...fixedFramePngs,
        '-loop',
        '0',
        '-define',
        'webp:lossless=false',
        '-quality',
        '92',
        cleanPath,
      ]);
    }
    return true;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

const isMain = import.meta.url === `file://${process.argv[1]}`;
if (isMain) {
  const mode = process.argv.includes('--fix') ? 'fix' : 'qa';
  const files = fs
    .readdirSync(ASSETS_DIR)
    .filter((f) => f.endsWith('_lvl1_extract_z1_rgba_sheet.webp'))
    .sort();

  let failCount = 0;
  for (const f of files) {
    const stripPath = path.join(ASSETS_DIR, f);
    const cleanPath = path.join(ASSETS_DIR, f.replace('_rgba_sheet.webp', '_clean.webp'));
    if (mode === 'fix') {
      const changed = processAndFixStrip(stripPath, cleanPath);
      const issues = auditSpriteStripEdges(stripPath);
      console.log(
        f.replace('_lvl1_extract_z1_rgba_sheet.webp', '').padEnd(13),
        changed ? 'FIXED ->' : 'CHECK ->',
        issues.length ? `REMAINING: ${JSON.stringify(issues)}` : 'EDGE QA CLEAN'
      );
      if (issues.length) failCount++;
    } else {
      const issues = auditSpriteStripEdges(stripPath);
      console.log(
        f.replace('_lvl1_extract_z1_rgba_sheet.webp', '').padEnd(13),
        issues.length ? `FAIL: ${JSON.stringify(issues)}` : 'EDGE QA CLEAN'
      );
      if (issues.length) failCount++;
    }
  }
  if (failCount > 0) process.exit(1);
}
