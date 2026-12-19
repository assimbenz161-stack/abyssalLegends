"""Build Extract-Z1 battle assets from a 2x3 character strike sheet.

Pipeline:
  slice sheet into cols x rows cells
  -> AI matte per cell (rembg ISNet salient-object cutout; cleanly removes dark
     scene backgrounds, smoke and ground while keeping the character)
     [fallback: perimeter-flood black cutout + warm-smoke matting]
  -> soft feather -> unified crop across all 6 frames
  -> resize frames to --max-dim -> horizontal RGBA strip + animated WebP.

Usage (from repo root):
  python scripts/build_extract_sheet.py sheet.png --base ironclad_lvl3_extract_z1
  python scripts/build_extract_sheet.py sheet.png --base foo --preview prev.png
  python scripts/build_extract_sheet.py sheet.png --base foo --matte black

Outputs (default public/assets/aistudio/):
  <base>_rgba_sheet.webp   transparent horizontal strip (played in battle)
  <base>_clean.webp        animated WebP (same frames, 260ms each, loop)
Optional:
  --archive-sheet-webp path   save a webp copy of the original sheet (for Movie Studio)
  --preview path              save a magenta-composited preview PNG for QA
"""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

REPO_ROOT = Path(__file__).resolve().parent.parent
STRUCTURE = np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]])


def black_cutout_alpha(cell: np.ndarray, tolerance: float) -> np.ndarray:
    """Perimeter-flood black cutout with soft warm-smoke matting (fallback)."""
    a = cell.astype(np.float32)
    mx, mn = a.max(axis=2), a.min(axis=2)
    luma = 0.299 * a[:, :, 0] + 0.587 * a[:, :, 1] + 0.114 * a[:, :, 2]
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6) * 100.0, 0.0)
    candidate = (luma <= 16 + tolerance * 0.85) & (sat <= 11 + tolerance * 0.16)
    labels, _ = ndimage.label(candidate, structure=STRUCTURE)
    border_ids = np.unique(
        np.concatenate([labels[0, :], labels[-1, :], labels[:, 0], labels[:, -1]])
    )
    border_ids = border_ids[border_ids != 0]
    alpha = np.where(np.isin(labels, border_ids), 0.0, 255.0)
    # Soft warm-smoke matting: textured dark-brown paper becomes translucent aura.
    warm = (a[:, :, 0] > a[:, :, 2] + 10) & (luma < 85) & (sat > 20)
    f = np.clip((85 - luma) / 70, 0, 1) * np.clip((sat - 20) / 45, 0, 1)
    alpha = np.where(warm, alpha * (1 - 0.8 * f), alpha)
    return alpha


def clean_matte_alpha(alpha: np.ndarray, min_area: int = 12) -> np.ndarray:
    """Drop tiny matte specks, feather edges slightly, keep soft glow."""
    solid = alpha >= 24
    labels, n = ndimage.label(solid, structure=STRUCTURE)
    if n > 0:
        areas = np.bincount(labels.ravel())
        keep = np.zeros(n + 1, dtype=bool)
        keep[1:] = areas[1:] >= min_area
        drop = solid & ~keep[labels]
        alpha = np.where(drop, 0.0, alpha)
    return np.clip(ndimage.gaussian_filter(alpha, sigma=0.55), 0, 255)


def hybrid_matte_alpha(cell: np.ndarray, rem_alpha: np.ndarray) -> np.ndarray:
    """Rembg salient-object matte + bright/colorful VFX recovery.

    Keeps the AI-extracted character and restores energy wings, arcs and impact bursts
    that are connected to the character, while dropping the dark scene/ground.
    """
    a = cell.astype(np.float32)
    r, g, b = a[:, :, 0], a[:, :, 1], a[:, :, 2]
    luma = 0.299 * r + 0.587 * g + 0.114 * b
    mx, mn = a.max(axis=2), a.min(axis=2)
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6), 0.0)
    rem = rem_alpha.astype(np.float32) / 255.0
    bright = luma >= 92
    colorful = (sat >= 0.45) & (luma >= 52)
    fx_bin = bright | colorful
    rem_bin = rem >= 0.5
    labels, n = ndimage.label(fx_bin | rem_bin, structure=np.ones((3, 3), dtype=bool))
    kept_fx = np.zeros_like(fx_bin)
    if n:
        rem_counts = np.bincount(labels.ravel(), weights=rem_bin.ravel(), minlength=n + 1)
        if rem_bin.mean() < 0.03 or (rem_counts[1:] >= 25).sum() == 0:
            # rembg found almost nothing (e.g. full-frame shockwave panel): keep all
            # reasonably sized bright/colorful effect components.
            areas = np.bincount(labels.ravel(), minlength=n + 1)
            keep = areas >= 60
            keep[0] = False
            kept_fx = fx_bin & keep[labels]
        else:
            keep = rem_counts >= 25
            keep[0] = False
            kept_fx = fx_bin & keep[labels]
    mask = rem_bin | kept_fx
    filled = ndimage.binary_fill_holes(mask)
    interior = filled & ~mask
    # close only tiny pinholes inside the character; large enclosed areas stay transparent
    ilabels, inum = ndimage.label(interior, structure=np.ones((3, 3), dtype=bool))
    small_hole = np.zeros_like(interior)
    if inum:
        areas = np.bincount(ilabels.ravel())
        small_hole = interior & (areas[ilabels] <= 140)
    a_bright = np.clip((luma - 55) / 75.0, 0, 1)
    a_color = np.clip((sat - 0.35) / 0.45, 0, 1) * np.clip((luma - 25) / 45.0, 0, 1)
    a_fx = np.maximum(a_bright, a_color)
    a_fx = np.where(kept_fx, np.maximum(a_fx, 0.35), 0.0)
    alpha = np.maximum(rem, a_fx)
    alpha = np.where(small_hole, 1.0, alpha)
    solid = alpha >= 0.12
    lab2, n2 = ndimage.label(solid, structure=np.ones((3, 3), dtype=bool))
    if n2:
        areas = np.bincount(lab2.ravel())
        small = solid & (areas[lab2] < 14)
        alpha = np.where(small, 0.0, alpha)
    return np.clip(ndimage.gaussian_filter(alpha * 255.0, sigma=0.5), 0, 255)


def matte_cell(
    cell: np.ndarray,
    tolerance: float,
    matte: str = "hybrid",
    rembg_remove=None,
    session=None,
) -> np.ndarray:
    if rembg_remove is not None:
        out = rembg_remove(Image.fromarray(cell), session=session, post_process_mask=False)
        rem_alpha = np.asarray(out.convert("RGBA"))[:, :, 3].astype(np.uint8)
        if matte == "hybrid":
            return hybrid_matte_alpha(cell, rem_alpha).astype(np.float32)
        return clean_matte_alpha(rem_alpha.astype(np.float32))
    return np.clip(ndimage.gaussian_filter(black_cutout_alpha(cell, tolerance), sigma=1.2), 0, 255)


def _max_contig_true(mask: np.ndarray) -> int:
    """Return longest contiguous run of True in a 1D boolean array."""
    if not mask.any():
        return 0
    padded = np.concatenate(([False], mask, [False]))
    diffs = np.diff(padded.astype(np.int8))
    starts = np.flatnonzero(diffs == 1)
    ends = np.flatnonzero(diffs == -1)
    return int((ends - starts).max()) if len(starts) else 0


def _smoothstep01(arr: np.ndarray) -> np.ndarray:
    c = np.clip(arr, 0.0, 1.0)
    return c * c * (3.0 - 2.0 * c)


def feather_clipped_cell_edges(alpha: np.ndarray) -> np.ndarray:
    """Detect if character/VFX pixels hit raw 2x3 cell walls flat and softly dissolve them.

    Leaves standing full-body boots sharp while gently misting waist/torso crops and
    chopped starburst/spell rims so sprites never render as floating razor-flat boxes.
    """
    h, w = alpha.shape
    ys, xs = np.nonzero(alpha > 24)
    if len(xs) == 0 or len(ys) == 0:
        return alpha

    min_x, max_x = int(xs.min()), int(xs.max())
    min_y, max_y = int(ys.min()), int(ys.max())

    bot_contig = max((_max_contig_true(alpha[y, :] > 24) for y in range(max(0, h - 10), h)), default=0)
    top_contig = max((_max_contig_true(alpha[y, :] > 24) for y in range(0, min(h, 8))), default=0)
    left_contig = max((_max_contig_true(alpha[:, x] > 24) for x in range(0, min(w, 8))), default=0)
    right_contig = max((_max_contig_true(alpha[:, x] > 24) for x in range(max(0, w - 8), w)), default=0)

    out = alpha.astype(np.float32).copy()
    yy, xx = np.mgrid[0:h, 0:w]

    if max_y >= h - 10 and bot_contig >= 44:
        arch = np.sin((xx / max(1, w)) * np.pi) * 8.0
        fade_dist = 46.0 + arch
        d_bot = np.maximum(0.0, max_y - yy)
        mult = np.where(d_bot < fade_dist, _smoothstep01((d_bot - 2.0) / fade_dist), 1.0)
        out *= mult

    if min_y <= 6 and top_contig >= 18:
        wave = 8.0 * np.sin(xx * 0.23) + 5.0 * np.cos(xx * 0.49)
        fade_dist = np.maximum(26.0, 44.0 + wave)
        d_top = np.maximum(0.0, yy - min_y)
        mult = np.where(d_top < fade_dist, _smoothstep01((d_top - 2.0) / fade_dist), 1.0)
        out *= mult

    if min_x <= 6 and left_contig >= 16:
        wave = 7.0 * np.sin(yy * 0.19) + 4.0 * np.cos(yy * 0.41)
        fade_dist = np.maximum(26.0, 40.0 + wave)
        d_left = np.maximum(0.0, xx - min_x)
        mult = np.where(d_left < fade_dist, _smoothstep01((d_left - 2.0) / fade_dist), 1.0)
        out *= mult

    if max_x >= w - 7 and right_contig >= 16:
        wave = 9.0 * np.sin(yy * 0.21) + 6.0 * np.cos(yy * 0.43)
        fade_dist = np.maximum(28.0, 46.0 + wave)
        d_right = np.maximum(0.0, max_x - xx)
        mult = np.where(d_right < fade_dist, _smoothstep01((d_right - 2.0) / fade_dist), 1.0)
        out *= mult

    return np.clip(out, 0, 255)


def pad_to_safe_margin(frame: Image.Image, target_w: int, target_h: int, margin: int = 12) -> Image.Image:
    """Scale artwork inside (target_w x target_h) preserving >= margin px clean transparent perimeter."""
    arr = np.asarray(frame)
    ys, xs = np.nonzero(arr[:, :, 3] > 20)
    canvas = Image.new("RGBA", (target_w, target_h), (0, 0, 0, 0))
    if len(xs) == 0 or len(ys) == 0:
        return canvas
    bx0, bx1 = int(xs.min()), int(xs.max()) + 1
    by0, by1 = int(ys.min()), int(ys.max()) + 1
    cropped = frame.crop((bx0, by0, bx1, by1))
    avail_w = max(1, target_w - margin * 2)
    avail_h = max(1, target_h - margin * 2)
    s = min(avail_w / max(1, cropped.size[0]), avail_h / max(1, cropped.size[1]))
    rw = max(1, round(cropped.size[0] * s))
    rh = max(1, round(cropped.size[1] * s))
    resized = cropped.resize((rw, rh), Image.LANCZOS)
    dx = margin + max(0, (avail_w - rw) // 2)
    dy = margin + max(0, (avail_h - rh) // 2)
    canvas.paste(resized, (dx, dy))
    return canvas


def audit_strip_edges(strip: Image.Image, frame_count: int = 6) -> list[str]:
    """Fail QA if any frame touches outer 6px perimeter or ends in a razor-flat >= 44px cut."""
    arr = np.asarray(strip.convert("RGBA"))
    h, full_w, _ = arr.shape
    cw = full_w // frame_count
    issues: list[str] = []
    for f in range(frame_count):
        alpha = arr[:, f * cw : (f + 1) * cw, 3]
        if (
            (alpha[:6, :] > 24).any()
            or (alpha[h - 6 :, :] > 24).any()
            or (alpha[:, :6] > 24).any()
            or (alpha[:, cw - 6 :] > 24).any()
        ):
            issues.append(f"Frame {f + 1}: opaque pixels violate 6px safe transparent perimeter")
        for y in range(max(0, h - 44), h - 2):
            if _max_contig_true(alpha[y, :] > 110) >= 44 and not (alpha[y + 2, :] > 20).any():
                issues.append(f"Frame {f + 1}: razor-flat horizontal bottom cut at y={y}")
                break
        for x in range(max(0, cw - 44), cw - 2):
            if _max_contig_true(alpha[:, x] > 110) >= 44 and not (alpha[:, x + 2] > 20).any():
                issues.append(f"Frame {f + 1}: razor-flat vertical right cut at x={x}")
                break
    return issues


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("sheet", help="source sprite-sheet image (png/webp/jpg)")
    ap.add_argument("--base", required=True, help="output base name, e.g. ironclad_lvl3_extract_z1")
    ap.add_argument("--cols", type=int, default=2)
    ap.add_argument("--rows", type=int, default=3)
    ap.add_argument("--max-dim", type=int, default=400, help="frame square dimension px (default 400)")
    ap.add_argument("--margin", type=int, default=12, help="guaranteed clear perimeter margin px (default 12)")
    ap.add_argument("--tolerance", type=float, default=36.0, help="black-cutout tolerance (fallback)")
    ap.add_argument(
        "--matte",
        choices=("hybrid", "rembg", "black"),
        default="hybrid",
        help="hybrid = rembg character matte + connected VFX recovery (default); rembg = plain AI cutout; black = legacy flood cutout",
    )
    ap.add_argument("--model", default="isnet-general-use", help="rembg model name")
    ap.add_argument("--out-dir", default=str(REPO_ROOT / "public" / "assets" / "aistudio"))
    ap.add_argument("--archive-sheet-webp", help="also save the original sheet as webp at this path")
    ap.add_argument("--preview", help="optional magenta-composite preview PNG path")
    args = ap.parse_args()

    img = Image.open(args.sheet).convert("RGB")
    W, H = img.size
    cw, ch = W // args.cols, H // args.rows
    print(f"sheet {W}x{H} -> {args.cols}x{args.rows} cells of {cw}x{ch}")

    rembg_remove = None
    session = None
    if args.matte in ("hybrid", "rembg"):
        try:
            from rembg import new_session, remove

            session = new_session(args.model)
            rembg_remove = remove
            print(f"matte: {args.matte} (rembg/{args.model})")
        except Exception as exc:  # pragma: no cover - fallback path
            print(f"rembg unavailable ({type(exc).__name__}: {exc}) -> falling back to black cutout")
            rembg_remove = None
            session = None
    else:
        print("matte: black-cutout")

    if args.archive_sheet_webp:
        out_path = Path(args.archive_sheet_webp)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        img.save(out_path, "WEBP", quality=92, method=4)
        print("archive sheet:", out_path)

    frames = []
    for i in range(args.cols * args.rows):
        r, c = divmod(i, args.cols)
        cell = np.asarray(img.crop((c * cw, r * ch, (c + 1) * cw, (r + 1) * ch)))
        alpha = matte_cell(
            cell, args.tolerance, matte=args.matte, rembg_remove=rembg_remove, session=session
        )
        alpha = feather_clipped_cell_edges(alpha)
        frames.append(Image.fromarray(np.dstack([cell, alpha]).astype(np.uint8), "RGBA"))

    # Pad every frame into a guaranteed square canvas with >= args.margin px clear border (Rule #10)
    sized = [pad_to_safe_margin(f, args.max_dim, args.max_dim, margin=args.margin) for f in frames]
    print("frame size:", sized[0].size, f"(safe margin >= {args.margin}px)")

    out = Path(args.out_dir)
    out.mkdir(parents=True, exist_ok=True)
    strip = Image.new("RGBA", (sized[0].size[0] * len(sized), sized[0].size[1]))
    for i, f in enumerate(sized):
        strip.paste(f, (i * sized[0].size[0], 0))

    qa_issues = audit_strip_edges(strip, frame_count=len(sized))
    if qa_issues:
        raise SystemExit("EDGE QA FAILED (Rule #10): " + "; ".join(qa_issues))

    strip_path = out / f"{args.base}_rgba_sheet.webp"
    strip.save(strip_path, "WEBP", quality=92, method=4)
    print("strip:", strip_path, strip.size)

    clean_path = out / f"{args.base}_clean.webp"
    sized[0].save(
        clean_path,
        "WEBP",
        save_all=True,
        append_images=sized[1:],
        duration=260,
        loop=0,
        quality=92,
        method=4,
        disposal=2,
    )
    print("clean:", clean_path)

    if args.preview:
        prev = Image.new("RGBA", strip.size, (255, 0, 255, 255))
        prev.alpha_composite(strip)
        prev.resize((max(1, prev.size[0] // 2), max(1, prev.size[1] // 2)), Image.LANCZOS).save(
            args.preview
        )
        print("preview:", args.preview)


if __name__ == "__main__":
    main()
