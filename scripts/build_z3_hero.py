"""Cut out a full-body Extract-Z3 hero sprite (pure #000000 backdrop) into a transparent WebP.

Follows the Extract Auto Z3 golden rules:
  - Solid #000000 canvas background (edge-flood / AI matte removed -> transparent).
  - Full body centered with generous margins (kept uncropped so palm metrics stay normalized).
  - Both hands intact; the extended viewer-right palm is located automatically and emitted
    as normalized metrics for the Super Power hold-to-charge overlay.

Usage (from repo root):
  python scripts/build_z3_hero.py hero_raw.png --base ironclad_lvl3_extract_z3_hero

Outputs:
  <out-dir>/<base>.webp   RGBA transparent sprite (max 1024px)
Prints a final line: METRICS {"centerXPct":..,"handXPct":..,"handYPct":..,"width":..,"height":..}
"""
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

from build_extract_sheet import hybrid_matte_alpha, clean_matte_alpha

REPO_ROOT = Path(__file__).resolve().parent.parent


def fallback_black_matte(rgb: np.ndarray, tolerance: float = 22.0) -> np.ndarray:
    """Perimeter flood-fill for a solid pure-black background (used if rembg is unavailable)."""
    a = rgb.astype(np.float32)
    mx, mn = a.max(axis=2), a.min(axis=2)
    luma = 0.299 * a[:, :, 0] + 0.587 * a[:, :, 1] + 0.114 * a[:, :, 2]
    sat = np.where(mx > 0, (mx - mn) / np.maximum(mx, 1e-6) * 100.0, 0.0)
    candidate = (luma <= tolerance) & (sat <= 22.0)
    structure = np.array([[0, 1, 0], [1, 1, 1], [0, 1, 0]])
    labels, _ = ndimage.label(candidate, structure=structure)
    border_ids = np.unique(
        np.concatenate([labels[0, :], labels[-1, :], labels[:, 0], labels[:, -1]])
    )
    border_ids = border_ids[border_ids != 0]
    alpha = np.where(np.isin(labels, border_ids), 0.0, 255.0)
    return clean_matte_alpha(alpha.astype(np.float32))


def compute_metrics(alpha: np.ndarray) -> dict:
    h, w = alpha.shape[:2]
    solid = alpha >= 20
    ys, xs = np.nonzero(solid)
    if len(xs) == 0:
        return {
            "centerXPct": 0.5,
            "handXPct": 0.807,
            "handYPct": 0.386,
            "width": int(w),
            "height": int(h),
        }
    x0, x1 = int(xs.min()), int(xs.max())
    y0, y1 = int(ys.min()), int(ys.max())
    center_x = (x0 + x1) / 2.0 / max(1, w)

    body_h = max(1, y1 - y0)
    # The outstretched casting arm sits at upper-chest height (roughly 24%..62% of the body).
    band_top = y0 + int(body_h * 0.24)
    band_bot = y0 + int(body_h * 0.62)
    band = solid[band_top:band_bot, :]
    bys, bxs = np.nonzero(band)
    if len(bxs) > 0:
        max_x = int(np.percentile(bxs, 99.7))
        edge_band = max(2, int(w * 0.025))
        sel = (bxs >= max_x - edge_band) & (bxs <= max_x)
        if not sel.any():
            sel = bxs >= bxs.max() - edge_band
        hand_x = float(np.median(bxs[sel])) / max(1, w)
        hand_y = float(np.median(bys[sel]) + band_top) / max(1, h)
    else:
        hand_x = 0.807
        hand_y = 0.386

    # Ignore implausible far-left "hand" detections (e.g. a weapon held on the left side).
    if hand_x < center_x + 0.06:
        rel = bxs - max_x if len(bxs) else np.array([])
        hand_x = max(center_x + 0.08, (x1 - 0.02 * (x1 - x0)) / max(1, w))
        hand_y = (y0 + body_h * 0.42) / max(1, h)

    return {
        "centerXPct": round(float(center_x), 4),
        "handXPct": round(float(hand_x), 4),
        "handYPct": round(float(hand_y), 4),
        "width": int(w),
        "height": int(h),
    }


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("hero", help="source full-body hero image on pure #000000 background")
    ap.add_argument("--base", required=True, help="output base name, e.g. ironclad_lvl3_extract_z3_hero")
    ap.add_argument("--out-dir", default=str(REPO_ROOT / "public" / "assets" / "aistudio"))
    ap.add_argument("--max-dim", type=int, default=1024)
    ap.add_argument("--quality", type=int, default=90)
    ap.add_argument("--matte", choices=("hybrid", "rembg", "black"), default="hybrid")
    ap.add_argument("--model", default="isnet-general-use")
    args = ap.parse_args()

    img = Image.open(args.hero).convert("RGB")
    rgb = np.asarray(img)

    rem_alpha = None
    if args.matte in ("hybrid", "rembg"):
        try:
            from rembg import new_session, remove

            session = new_session(args.model)
            cut = remove(img, session=session, post_process_mask=False)
            rem_alpha = np.asarray(cut.convert("RGBA"))[:, :, 3].astype(np.uint8)
            print(f"matte: {args.matte} (rembg/{args.model})")
        except Exception as exc:  # pragma: no cover - fallback path
            print(f"rembg unavailable ({type(exc).__name__}: {exc}) -> pure-black flood cutout")

    if rem_alpha is None:
        alpha = fallback_black_matte(rgb)
    elif args.matte == "rembg":
        alpha = clean_matte_alpha(rem_alpha.astype(np.float32))
    else:
        alpha = hybrid_matte_alpha(rgb, rem_alpha)

    rgba = Image.fromarray(np.dstack([rgb, np.clip(alpha, 0, 255).astype(np.uint8)]).astype(np.uint8), "RGBA")
    w, h = rgba.size
    scale = min(1.0, args.max_dim / max(1, w, h))
    if scale < 1.0:
        rgba = rgba.resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.LANCZOS)

    out = Path(args.out_dir)
    out.mkdir(parents=True, exist_ok=True)
    dest = out / f"{args.base}.webp"
    rgba.save(dest, "WEBP", quality=args.quality, method=4)

    metrics = compute_metrics(np.asarray(rgba)[:, :, 3])
    metrics["width"] = rgba.size[0]
    metrics["height"] = rgba.size[1]
    print(f"hero: {dest} {rgba.size[0]}x{rgba.size[1]}")
    print("METRICS " + json.dumps(metrics))


if __name__ == "__main__":
    main()
