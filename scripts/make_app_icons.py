# -*- coding: utf-8 -*-
"""Build rounded app icons (PWA, Apple touch, favicon) from the site crest."""
import os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SRC = os.path.join(ROOT, "public", "assets", "img", "crest-logo.jpg")
OUT = os.path.join(ROOT, "public", "assets", "img", "icons")
RADIUS = 0.225  # modern rounded-square corner radius (share of the icon size)


def rounded_icon(size, radius=RADIUS, supersample=4):
    """Crest image with rounded corners and transparent outside."""
    big = size * supersample
    src = Image.open(SRC).convert("RGB").resize((big, big), Image.LANCZOS).convert("RGBA")
    mask = Image.new("L", (big, big), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        [0, 0, big - 1, big - 1], radius=round(big * radius), fill=255
    )
    src.putalpha(mask)
    return src.resize((size, size), Image.LANCZOS)


def full_bleed(size):
    """Opaque square icon for iOS, which applies its own rounded mask."""
    return Image.open(SRC).convert("RGB").resize((size, size), Image.LANCZOS)


def main():
    os.makedirs(OUT, exist_ok=True)
    # Rounded icons shown as-is by Android / browsers.
    rounded_icon(192).save(os.path.join(OUT, "icon-192.png"), optimize=True)
    rounded_icon(512).save(os.path.join(OUT, "icon-512.png"), optimize=True)
    rounded_icon(32, supersample=8).save(os.path.join(OUT, "favicon-32.png"), optimize=True)
    # Maskable icon: full bleed, crest already sits inside the safe zone.
    full_bleed(512).save(os.path.join(OUT, "icon-maskable-512.png"), optimize=True)
    # iOS rounds the touch icon itself, so keep it opaque and square.
    full_bleed(180).save(os.path.join(OUT, "apple-touch-icon.png"), optimize=True)
    print("app icons written to", OUT)


if __name__ == "__main__":
    main()
