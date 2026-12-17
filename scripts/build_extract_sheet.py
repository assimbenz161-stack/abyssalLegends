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


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("sheet", help="source sprite-sheet image (png/webp/jpg)")
    ap.add_argument("--base", required=True, help="output base name, e.g. ironclad_lvl3_extract_z1")
    ap.add_argument("--cols", type=int, default=2)
    ap.add_argument("--rows", type=int, default=3)
    ap.add_argument("--max-dim", type=int, default=448, help="frame max dimension px")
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
        frames.append(Image.fromarray(np.dstack([cell, alpha]).astype(np.uint8), "RGBA"))

    # unified crop (alpha >= 20 in any frame), pad 4
    union = np.logical_or.reduce([np.asarray(f)[:, :, 3] >= 20 for f in frames])
    ys, xs = np.nonzero(union)
    if len(xs) == 0 or len(ys) == 0:
        raise SystemExit("no opaque pixels found after cutout")
    x0, x1 = max(0, xs.min() - 4), min(cw, xs.max() + 5)
    y0, y1 = max(0, ys.min() - 4), min(ch, ys.max() + 5)
    print(f"unified crop {x1 - x0}x{y1 - y0}")

    sized = []
    for f in frames:
        c = f.crop((x0, y0, x1, y1))
        s = args.max_dim / max(c.size)
        sized.append(
            c.resize((max(1, round(c.size[0] * s)), max(1, round(c.size[1] * s))), Image.LANCZOS)
        )
    print("frame size:", sized[0].size)

    out = Path(args.out_dir)
    out.mkdir(parents=True, exist_ok=True)
    strip = Image.new("RGBA", (sized[0].size[0] * len(sized), sized[0].size[1]))
    for i, f in enumerate(sized):
        strip.paste(f, (i * sized[0].size[0], 0))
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
