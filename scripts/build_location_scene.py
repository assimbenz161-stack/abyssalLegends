"""Convert an empty Extract-Z2 location scene into a game-ready WebP backdrop.

Usage (from repo root):
  python scripts/build_location_scene.py scene.png --base voltreaver_lvl3_extract_z2_location
  python scripts/build_location_scene.py scene.png --base foo --out-dir public/assets/aistudio

Outputs:
  <out-dir>/<base>.webp   (default public/assets/aistudio/, max 1024px, quality 88)
"""
import argparse
from pathlib import Path

from PIL import Image

REPO_ROOT = Path(__file__).resolve().parent.parent


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("scene", help="source location scene image (png/webp/jpg)")
    ap.add_argument("--base", required=True, help="output base name, e.g. voltreaver_lvl3_extract_z2_location")
    ap.add_argument("--out-dir", default=str(REPO_ROOT / "public" / "assets" / "aistudio"))
    ap.add_argument("--max-dim", type=int, default=1024)
    ap.add_argument("--quality", type=int, default=88)
    args = ap.parse_args()

    img = Image.open(args.scene).convert("RGB")
    w, h = img.size
    scale = min(1.0, args.max_dim / max(1, w, h))
    if scale < 1.0:
        img = img.resize((max(1, round(w * scale)), max(1, round(h * scale))), Image.LANCZOS)

    out = Path(args.out_dir)
    out.mkdir(parents=True, exist_ok=True)
    dest = out / f"{args.base}.webp"
    img.save(dest, "WEBP", quality=args.quality, method=4)
    print(f"scene: {dest} {img.size[0]}x{img.size[1]}")


if __name__ == "__main__":
    main()
