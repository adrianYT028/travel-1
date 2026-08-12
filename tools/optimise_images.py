#!/usr/bin/env python3
"""
Normalise the photography in assets/img/ for the web: cap the long edge and
recompress as progressive-friendly JPEG using macOS `sips`.

Usage:  python3 tools/optimise_images.py
"""
import os
import subprocess

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
IMG = os.path.join(ROOT, "assets", "img")

# long-edge cap per file (panoramas keep more width), default 1800
WIDTHS = {
    "hero-munnar": 2800,
    "hero-backwaters": 2400,
    "munnar": 2800,
    "mattupetty": 2600,
    "canal": 2200,
    "road": 2200,
    "boat-sunset": 2200,
    "palms": 2200,
}
QUALITY = "70"


def main():
    total = 0
    for name in sorted(os.listdir(IMG)):
        if not name.endswith(".jpg"):
            continue
        slug = name[:-4]
        path = os.path.join(IMG, name)
        before = os.path.getsize(path)
        subprocess.run(
            ["sips", "-Z", str(WIDTHS.get(slug, 1800)),
             "--setProperty", "format", "jpeg",
             "--setProperty", "formatOptions", QUALITY, path, "--out", path],
            check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
        )
        after = os.path.getsize(path)
        total += after
        print(f"{name:24} {before//1024:>6}KB -> {after//1024:>5}KB")
    print(f"{'total':24} {total//1024:>15}KB")


if __name__ == "__main__":
    main()
