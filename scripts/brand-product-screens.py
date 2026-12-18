#!/usr/bin/env python3
"""Composite the GrapheneOS logo onto the display of a product render.

The catalogue's product photos are straight-on stock renders (back and front
side by side), so the front display is an axis-aligned rounded rectangle with
a ~5 px black bezel around it. This script, per render family, either:

  "dim"     darkens the existing wallpaper so the logo reads, then
  "replace" swaps the screen for a dark boot-screen gradient (used where the
            stock render shows Google's home screen, which must not appear
            under our logo),

and in both cases pastes the logo (rendered white from the SVG) centred on
the display and masks everything to the display's rounded rectangle so
nothing bleeds onto the bezel, frame or background.

Nothing else in the image is touched. Output is then fitted onto a square
canvas (--canvas, default 500): scaled so the longer edge is the canvas size
and centred on a background matching the render's own. Google Merchant Center
requires product images of at least 500 x 500 px for all products from
31 January 2027; the stock renders are 394 x 480.

Usage:
  python3 scripts/brand-product-screens.py --logo ~/Pictures/grapheneoslogo.svg \
      --out /tmp/branded apps/frontend/public/images/products/{7,8,9,10}*
  then copy the staged files over the catalogue (they are tracked in git;
  `git checkout` restores them). Inspect a contact sheet before copying.
  --square-only skips the branding and just fits files onto the canvas (for
  renders that are already branded).

Display geometry was measured on each family's lightest colourway by scanning
inward from the image edge (white background -> frame -> black bezel -> first
lit pixel), with the Pixel 7-10 rectangles verified on 6x corner crops. Radii
are ~2 px under the measured corner so the mask never leaves the glass.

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

# Display rectangles (left, top, right, bottom), corner radius and screen
# mode per render family, measured from the bezel edges on 17 Dec 2026 (the
# front phone of each back-and-front render). Keys are matched as substrings
# of the file name, most specific first. Inset by 2 px on write. "replace"
# families are the stock renders that show Google's home-screen UI.
DISPLAYS = [
    # Pixel 11 (394x480; the Pro Fold crop is 466x480)
    ('11profold', (243, 12, 454, 469), 20, 'dim'),
    ('11proxl',   (177, 12, 380, 467), 22, 'dim'),
    ('11pro',     (178, 14, 378, 466), 22, 'dim'),
    ('11',        (179, 15, 377, 465), 22, 'dim'),
    # Pixel 10 (the Pro Fold comes in two crops: jade 466x480, moonstone 467x480)
    ('10profoldjade',      (246, 12, 453, 466), 22, 'dim'),
    ('10profoldmoonstone', (247, 13, 453, 466), 22, 'dim'),
    ('10proxl',   (177, 11, 382, 467), 21, 'dim'),
    ('10pro',     (177, 12, 381, 468), 23, 'dim'),
    ('10a',       (178, 15, 377, 464), 21, 'dim'),
    ('10',        (178, 13, 379, 466), 22, 'dim'),
    # Pixel 9
    ('9profold',  (178, 14, 380, 466), 22, 'dim'),
    ('9proxl',    (175, 9, 382, 470),  23, 'dim'),
    ('9pro',      (176, 10, 382, 469), 24, 'dim'),
    ('9a',        (178, 15, 377, 464), 24, 'dim'),
    ('9',         (178, 11, 380, 466), 24, 'dim'),
    # Pixel 8 (8 and 8 Pro renders show the home screen)
    ('8pro',      (176, 12, 381, 469), 14, 'replace'),
    ('8a',        (176, 15, 377, 461), 21, 'dim'),
    ('8',         (175, 12, 380, 464), 16, 'replace'),
    # Pixel 7 (all three renders show the home screen)
    ('7pro',      (174, 11, 383, 466), 8, 'replace'),
    ('7a',        (176, 13, 379, 461), 10, 'replace'),
    ('7',         (178, 13, 380, 462), 8, 'replace'),
]

# Boot-screen look for "replace" families: a soft slate glow in the centre of
# an otherwise black display, so the screen reads as lit rather than off.
BOOT_GLOW = (30, 36, 44)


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


def boot_screen(sw, sh):
    """Dark display with a soft central glow, for renders whose stock screen
    shows Google's home-screen UI. Fades to black over the outer 2 px so the
    paste edge disappears into the bezel."""
    black = Image.new('RGB', (sw, sh), (0, 0, 0))
    glow = Image.new('L', (sw, sh), 0)
    ImageDraw.Draw(glow).ellipse((int(-sw * 0.35), int(-sh * 0.1), int(sw * 1.35), int(sh * 1.1)), fill=255)
    glow = glow.filter(ImageFilter.GaussianBlur(sw * 0.2))
    screen = Image.composite(Image.new('RGB', (sw, sh), BOOT_GLOW), black, glow)
    fade = Image.new('L', (sw, sh), 0)
    ImageDraw.Draw(fade).rectangle((2, 2, sw - 3, sh - 3), fill=255)
    fade = fade.filter(ImageFilter.GaussianBlur(1.2))
    return Image.composite(screen, black, fade)


def brand(path, logo, rect, radius, mode, dim, logo_ratio, shadow, out_path, quality):
    im = Image.open(path).convert('RGB')
    l, t, r, b = rect
    if mode == 'replace':
        # cover the stock UI completely: 1 px past the measured glass edge on
        # every side (PIL's right/bottom bounds are exclusive). The rounded
        # mask and the boot screen's black edge fade keep the bezel clean.
        l, t, r, b = l - 1, t - 1, r + 2, b + 2
    else:
        l, t, r, b = l + 2, t + 2, r - 2, b - 2  # keep clear of the bezel
    sw, sh = r - l, b - t

    # 1. the screen the logo sits on
    if mode == 'replace':
        screen = boot_screen(sw, sh)
    else:
        screen = im.crop((l, t, r, b))
        # dim the wallpaper so a white logo reads on any colour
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
    save(im, out_path, quality)
    return fit_canvas(im, CANVAS, out_path, quality)


def save(im, out_path, quality):
    """Keep the catalogue's encoding: WebP stays WebP, JPEG stays JPEG (Google
    Merchant Center rejects a file whose extension does not match its format)."""
    os.makedirs(os.path.dirname(out_path), exist_ok=True)
    if out_path.lower().endswith(('.jpg', '.jpeg')):
        im.save(out_path, 'JPEG', quality=quality, optimize=True, progressive=True, subsampling=0)
    else:
        im.save(out_path, 'WEBP', quality=quality, method=6)


def fit_canvas(im, size, out_path, quality):
    """Scale so the longer edge is `size` and centre the image on a size x size
    canvas filled with the render's background colour (its top-left pixel). The
    phone is never cropped or distorted; the padding is invisible on the white
    render backgrounds. size 0 leaves the image as it is."""
    if not size:
        save(im, out_path, quality)
        return im.size
    w, h = im.size
    scale = size / max(w, h)
    inner = im.resize((round(w * scale), round(h * scale)), Image.LANCZOS)
    canvas = Image.new('RGB', (size, size), im.getpixel((0, 0)))
    canvas.paste(inner, ((size - inner.width) // 2, (size - inner.height) // 2))
    save(canvas, out_path, quality)
    return canvas.size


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
CANVAS = 500  # square canvas size in px; set from --canvas in main()


def main():
    global CANVAS
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('images', nargs='+')
    ap.add_argument('--logo', default=os.path.expanduser('~/Pictures/grapheneoslogo.svg'))
    ap.add_argument('--logo-color', default='#ffffff')
    ap.add_argument('--out', help='output directory (default: alongside each image with a -branded suffix)')
    ap.add_argument('--dim', type=float, default=0.55, help='wallpaper brightness multiplier (default 0.55)')
    ap.add_argument('--logo-ratio', type=float, default=0.34, help='logo width as a fraction of display width')
    ap.add_argument('--no-shadow', action='store_true')
    ap.add_argument('--quality', type=int, default=90)
    ap.add_argument('--canvas', type=int, default=500,
                    help='fit each output onto a square canvas of this size in px (0 = keep the render size; default 500)')
    ap.add_argument('--square-only', action='store_true',
                    help='skip the logo and only fit the images onto the canvas (already-branded renders)')
    args = ap.parse_args()
    CANVAS = args.canvas

    with tempfile.TemporaryDirectory() as tmp:
        logo = None if args.square_only else render_logo(args.logo, 1600, args.logo_color, tmp)
        for path in args.images:
            name = os.path.basename(path).lower()
            if args.square_only:
                family = ('-', None, 0, 'square')
            else:
                family = next((d for d in DISPLAYS if d[0] in name), None)
                if not family:
                    print(f'skip (no display geometry for this render family): {path}', file=sys.stderr)
                    continue
            key, rect, radius, mode = family
            if args.out:
                out = os.path.join(args.out, os.path.basename(path))
            else:
                root, ext = os.path.splitext(path)
                out = f'{root}-branded{ext}'
            if args.square_only:
                size = fit_canvas(Image.open(path).convert('RGB'), CANVAS, out, args.quality)
            else:
                size = brand(path, logo, rect, radius, mode, args.dim, args.logo_ratio, not args.no_shadow, out, args.quality)
            print(f'{os.path.basename(path)}  {key}  {mode:7s} display={rect}  -> {out}  {size[0]}x{size[1]}')


if __name__ == '__main__':
    main()
