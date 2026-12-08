"""Generate Android launcher icons + splash from icon/icon.png.

To change the app icon: replace icon/icon.png with any square image (1024x1024 best)
and push — the GitHub build runs this script and makes a new APK.
If icon/icon.png is missing, a default "40" icon is drawn (needs fonttools + the Fraunces font).
"""
import os
import sys
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(ROOT, 'android', 'app', 'src', 'main', 'res')
SRC = os.path.join(ROOT, 'icon', 'icon.png')

GREEN = (31, 58, 46)
GREEN_D = (20, 38, 30)
GOLD_L = (236, 210, 140)
GOLD = (190, 150, 66)


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def default_icon(path):
    from fontTools.ttLib import TTFont

    woff = os.path.join(ROOT, 'node_modules', '@fontsource', 'fraunces', 'files', 'fraunces-latin-700-normal.woff')
    ttf = '/tmp/fraunces700.ttf'
    f = TTFont(woff)
    f.flavor = None
    f.save(ttf)

    S = 1024
    img = Image.new('RGB', (S, S), GREEN)
    # radial glow
    glow = Image.new('L', (S, S), 0)
    gd = ImageDraw.Draw(glow)
    for r in range(520, 0, -8):
        gd.ellipse([S / 2 - r, S / 2 - r - 40, S / 2 + r, S / 2 + r - 40], fill=int(70 * (1 - r / 520)))
    glow = glow.filter(ImageFilter.GaussianBlur(40))
    img = Image.composite(Image.new('RGB', (S, S), (52, 92, 72)), img, glow)
    # vignette
    vig = Image.new('L', (S, S), 0)
    vd = ImageDraw.Draw(vig)
    vd.rectangle([0, 0, S, S], fill=120)
    vd.ellipse([-80, -80, S + 80, S + 80], fill=0)
    vig = vig.filter(ImageFilter.GaussianBlur(90))
    img = Image.composite(Image.new('RGB', (S, S), GREEN_D), img, vig)

    # gold gradient fill layer
    grad = Image.new('RGB', (S, S))
    gpx = grad.load()
    for y in range(S):
        c = lerp(GOLD_L, GOLD, y / S)
        for x in range(S):
            gpx[x, y] = c

    # thin ring
    mask = Image.new('L', (S, S), 0)
    md = ImageDraw.Draw(mask)
    R = 330
    md.ellipse([S / 2 - R, S / 2 - R, S / 2 + R, S / 2 + R], outline=255, width=9)
    # small diamond on top of the ring
    cx, cy = S / 2, S / 2 - R
    d = 26
    md.polygon([(cx, cy - d), (cx + d, cy), (cx, cy + d), (cx - d, cy)], fill=255)
    # numerals
    font = ImageFont.truetype(ttf, 400)
    txt = '40'
    bb = md.textbbox((0, 0), txt, font=font)
    tw, th = bb[2] - bb[0], bb[3] - bb[1]
    md.text(((S - tw) / 2 - bb[0], (S - th) / 2 - bb[1] + 6), txt, font=font, fill=255)
    # gap in ring behind the diamond
    md.ellipse([cx - d - 14, cy - d - 14, cx + d + 14, cy + d + 14], outline=0, width=0)
    img.paste(grad, (0, 0), mask)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    img.save(path)


def square(img):
    w, h = img.size
    s = min(w, h)
    return img.crop(((w - s) // 2, (h - s) // 2, (w - s) // 2 + s, (h - s) // 2 + s))


def rounded(img, radius_ratio=0.22):
    s = img.size[0]
    m = Image.new('L', (s * 4, s * 4), 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, s * 4 - 1, s * 4 - 1], radius=int(s * 4 * radius_ratio), fill=255)
    m = m.resize((s, s), Image.LANCZOS)
    out = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    out.paste(img, (0, 0), m)
    return out


def circle(img):
    s = img.size[0]
    m = Image.new('L', (s * 4, s * 4), 0)
    ImageDraw.Draw(m).ellipse([0, 0, s * 4 - 1, s * 4 - 1], fill=255)
    m = m.resize((s, s), Image.LANCZOS)
    out = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    out.paste(img, (0, 0), m)
    return out


def main():
    if not os.path.exists(SRC):
        default_icon(SRC)
    src = square(Image.open(SRC).convert('RGB'))
    bg = src.getpixel((4, 4))
    bg_hex = '#%02X%02X%02X' % bg

    dens = {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}
    for name, k in dens.items():
        d = os.path.join(RES, f'mipmap-{name}')
        os.makedirs(d, exist_ok=True)
        L = int(48 * k)
        legacy = src.resize((L, L), Image.LANCZOS)
        rounded(legacy).save(os.path.join(d, 'ic_launcher.png'))
        circle(legacy).save(os.path.join(d, 'ic_launcher_round.png'))
        F = int(108 * k)
        # full-bleed foreground; launcher masks keep the centre ~66%
        src.resize((F, F), Image.LANCZOS).save(os.path.join(d, 'ic_launcher_foreground.png'))

    with open(os.path.join(RES, 'values', 'ic_launcher_background.xml'), 'w') as f:
        f.write(f'<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">{bg_hex}</color>\n</resources>\n')

    # splash images: solid colour + centred icon
    for root, dirs, files in os.walk(RES):
        for fn in files:
            if fn == 'splash.png':
                p = os.path.join(root, fn)
                w, h = Image.open(p).size
                sp = Image.new('RGB', (w, h), bg)
                s = int(min(w, h) * 0.42)
                ic = rounded(src.resize((s, s), Image.LANCZOS))
                sp.paste(ic, ((w - s) // 2, (h - s) // 2), ic)
                sp.save(p)

    # play-store style preview for humans
    src.resize((512, 512), Image.LANCZOS).save(os.path.join(ROOT, 'icon', 'preview-512.png'))
    print('icons done, background', bg_hex)


if __name__ == '__main__':
    main()
