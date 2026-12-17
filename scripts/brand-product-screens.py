#!/usr/bin/env python3
"""Composite the GrapheneOS logo onto the display of a product render.

The catalogue's product photos are straight-on stock renders, so the display
is an axis-aligned rounded rectangle with a ~5 px black bezel around it. This
script, per render family:

  1. darkens the existing screen content (wallpaper) so the logo reads,
  2. pastes the logo (rendered white from the SVG) centred on the display,
  3. masks everything to the display's rounded rectangle so nothing bleeds
     onto the bezel, frame or background.

Nothing else in the image is touched. Output dimensions match the input.

Usage:
  python3 scripts/brand-product-screens.py --logo ~/Pictures/grapheneoslogo.svg \
      --out /tmp/branded ~/Pictures/pixel11*.webp
  add --apply-to apps/frontend/public/images/products to overwrite the
  catalogue files (they are tracked in git; `git checkout` restores them).

The logo SVG ships black; the fill is overridden to white for dark screens
(--logo-color accepts any PIL colour).
"""
import argparse
import os
import re
import subprocess
import sys
import tempfile

from PIL import Image, ImageDraw, ImageFilter

# Display rectangles (left, top, right, bottom) and corner radius per render
# family, measured from the bezel edges on 17 Dec 2026. Keys are matched as
# substrings of the file name, most specific first. Inset by 2 px on write.
DISPLAYS = [
    ('11profold', (243, 12, 454, 469), 20),
    ('11proxl',   (177, 12, 380, 467), 22),
    ('11pro',     (178, 14, 378, 466), 22),
    ('11',        (179, 15, 377, 465), 22),
]


def render_logo(svg_path, size_px, color, workdir):
    """Rasterise the SVG to a PNG with the fill overridden, via sharp."""
    with open(svg_path, 'r', encoding='utf-8') as fh:
        svg = fh.read()
    svg = re.sub(r'fill="#[0-9a-fA-F]{3,8}"', f'fill="{color}"', svg)
    svg_path2 = os.path.join(workdir, 'logo-colored.svg')
    with open(svg_path2, 'w', encoding='utf-8') as fh:
        fh.write(svg)
    png = os.path.join(workdir, 'logo.png')
    js = (
        "const sharp=require(process.argv[1]);"
        f"sharp({svg_path2!r},{{density:600}}).resize({size_px},{size_px},{{fit:'contain',background:{{r:0,g:0,b:0,alpha:0}}}})"
        f".png().toFile({png!r}).then(()=>process.exit(0),e=>{{console.error(e);process.exit(1)}});"
    )
    subprocess.run(['node', '-e', js, SHARP], check=True)
    return Image.open(png).convert('RGBA')


def brand(path, logo, rect, radius, dim, logo_ratio, shadow, out_path, quality):
    im = Image.open(path).convert('RGB')
    l, t, r, b = rect
    l, t, r, b = l + 2, t + 2, r - 2, b - 2  # keep clear of the bezel
    sw, sh = r - l, b - t
    screen = im.crop((l, t, r, b))

    # 1. dim the wallpaper so a white logo reads on any colour
    dark = Image.eval(screen, lambda v: int(v * dim))
    # subtle vignette towards the edges for depth
    vign = Image.new('L', (sw, sh), 0)
    ImageDraw.Draw(vign).ellipse((int(-sw * 0.25), int(-sh * 0.15), int(sw * 1.25), int(sh * 1.15)), fill=255)
    vign = vign.filter(ImageFilter.GaussianBlur(sw * 0.08))
    base = Image.blend(Image.new('RGB', (sw, sh), (0, 0, 0)), dark, 0.35)
    screen = Image.composite(dark, base, vign)

    # 2. logo sized to the display, centred
    size = int(sw * logo_ratio)
    mark = logo.resize((size, size), Image.LANCZOS)
    if shadow:
        sh_alpha = mark.split()[3].filter(ImageFilter.GaussianBlur(size * 0.025))
        sh_layer = Image.new('RGBA', (sw, sh), (0, 0, 0, 0))
        sh_layer.paste(Image.new('RGBA', (size, size), (0, 0, 0, 140)), ((sw - size) // 2, (sh - size) // 2 + size // 40), sh_alpha)
        screen = Image.alpha_composite(screen.convert('RGBA'), sh_layer)
    x, y = (sw - size) // 2, (sh - size) // 2
    screen = screen.convert('RGBA')
    screen.paste(mark, (x, y), mark)

    # 3. rounded mask so nothing spills onto the bezel
    mask = Image.new('L', (sw, sh), 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, sw - 1, sh - 1), radius=radius, fill=255)
    im.paste(screen.convert('RGB'), (l, t), mask)

    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    im.save(out_path, 'WEBP', quality=quality, method=6)
    return im.size


def _find_sharp():
    """sharp is hoisted to the monorepo root; walk up from this script."""
    d = os.path.dirname(os.path.abspath(__file__))
    while d != os.path.dirname(d):
        cand = os.path.join(d, 'node_modules', 'sharp')
        if os.path.isdir(cand):
            return cand
        d = os.path.dirname(d)
    raise SystemExit('sharp not found: run from inside the graphene-mono checkout')


SHARP = _find_sharp()


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('images', nargs='+')
    ap.add_argument('--logo', default=os.path.expanduser('~/Pictures/grapheneoslogo.svg'))
    ap.add_argument('--logo-color', default='#ffffff')
    ap.add_argument('--out', help='output directory (default: alongside each image with a -branded suffix)')
    ap.add_argument('--dim', type=float, default=0.55, help='wallpaper brightness multiplier (default 0.55)')
    ap.add_argument('--logo-ratio', type=float, default=0.34, help='logo width as a fraction of display width')
    ap.add_argument('--no-shadow', action='store_true')
    ap.add_argument('--quality', type=int, default=90)
    args = ap.parse_args()

    with tempfile.TemporaryDirectory() as tmp:
        logo = render_logo(args.logo, 1600, args.logo_color, tmp)
        for path in args.images:
            name = os.path.basename(path).lower()
            family = next((d for d in DISPLAYS if d[0] in name), None)
            if not family:
                print(f'skip (no display geometry for this render family): {path}', file=sys.stderr)
                continue
            key, rect, radius = family
            if args.out:
                out = os.path.join(args.out, os.path.basename(path))
            else:
                root, ext = os.path.splitext(path)
                out = f'{root}-branded{ext}'
            size = brand(path, logo, rect, radius, args.dim, args.logo_ratio, not args.no_shadow, out, args.quality)
            print(f'{os.path.basename(path)}  {key}  display={rect}  -> {out}  {size[0]}x{size[1]}')


if __name__ == '__main__':
    main()
