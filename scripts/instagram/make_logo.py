# -*- coding: utf-8 -*-
"""Build the Instagram profile picture, full logo and profile bio from the site crest."""
import os, sys, math, random
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
from reelkit import font, ANTON, BOLD, SEMI, MED, CREAM, INK, hx, rounded_mask, tracked, rgba

CREST = os.path.join(ROOT, "public", "assets", "img", "crest-logo.jpg")
OUT = os.path.join(ROOT, "social", "instagram", "profile")
NAVY = (7, 14, 28)
NAVY_DARK = (4, 8, 18)
RED = (226, 32, 47)
GOLD = (242, 193, 78)


def make_bg(size):
    """Dark navy hero-style background with subtle red/gold glow and texture."""
    im = Image.new("RGB", (size, size))
    d = ImageDraw.Draw(im)
    for y in range(size):
        t = y / (size - 1)
        d.line([(0, y), (size, y)], fill=tuple(round(NAVY[i] * (1 - t) + NAVY_DARK[i] * t) for i in range(3)))
    ov = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    # faint diagonal pinstripes
    for i in range(-size, size * 2, 54):
        od.line([(i, 0), (i - size, size)], fill=(255, 245, 228, 7), width=2)
    # dot grid
    step = 34
    for gy in range(0, size, step):
        for gx in range(0, size, step):
            od.ellipse([gx, gy, gx + 2, gy + 2], fill=(255, 245, 228, 16))
    # red and gold glows
    glow = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([size * 0.12, -size * 0.28, size * 0.88, size * 0.62], fill=RED + (120,))
    gd.ellipse([size * 0.05, size * 0.55, size * 0.95, size * 1.25], fill=(242, 193, 78, 38))
    glow = glow.filter(ImageFilter.GaussianBlur(size * 0.11))
    ov.alpha_composite(glow)
    # vignette
    vg = Image.new("L", (size, size), 0)
    ImageDraw.Draw(vg).ellipse([-size * 0.18, -size * 0.18, size * 1.18, size * 1.18], fill=70)
    vg = vg.filter(ImageFilter.GaussianBlur(size * 0.1))
    dark = Image.new("RGB", (size, size), (2, 4, 10))
    im = Image.composite(im, dark, vg.point(lambda v: 170 + v))
    noise = Image.effect_noise((size // 2, size // 2), 20).convert("L").resize((size, size), Image.BILINEAR)
    nl = Image.merge("RGBA", (noise, noise, noise, Image.new("L", (size, size), 10)))
    ov.alpha_composite(nl)
    return Image.alpha_composite(im.convert("RGBA"), ov)


def crest_tile(tile, radius=None, rotate=-1.5):
    """The homepage hero crest frame: rounded navy tile, crest zoomed 1.2x, cream border."""
    radius = radius or int(tile * 0.205)
    src = Image.open(CREST).convert("RGB")
    big = src.resize((round(tile * 1.2), round(tile * 1.2)), Image.LANCZOS)
    ox = (big.width - tile) // 2
    oy = (big.height - tile) // 2
    crop = big.crop((ox, oy, ox + tile, oy + tile)).convert("RGBA")
    mask = rounded_mask((tile, tile), radius)
    tile_im = Image.new("RGBA", (tile, tile), (0, 0, 0, 0))
    tile_im.paste(crop, (0, 0), mask)
    # top-left glass sheen
    sheen = Image.new("RGBA", (tile, tile), (0, 0, 0, 0))
    ImageDraw.Draw(sheen).polygon([(0, 0), (tile * 0.62, 0), (0, tile * 0.62)], fill=(255, 255, 255, 20))
    sheen.putalpha(Image.composite(sheen.split()[3], Image.new("L", (tile, tile), 0), mask))
    tile_im.alpha_composite(sheen)
    # border
    bd = ImageDraw.Draw(tile_im)
    bd.rounded_rectangle([1, 1, tile - 2, tile - 2], radius=radius, outline=(255, 245, 228, 115), width=max(3, tile // 170))
    bd.rounded_rectangle([4, 4, tile - 5, tile - 5], radius=max(1, radius - 4), outline=(255, 255, 255, 22), width=2)
    return tile_im.rotate(rotate, resample=Image.BICUBIC, expand=True)


def paste_tile(canvas, tile_size, center, glow_strength=1.0):
    tile = crest_tile(tile_size)
    cx, cy = center
    # shadow + red halo
    sh = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    w = tile_size
    sd.ellipse([cx - w * 0.62, cy - w * 0.56, cx + w * 0.62, cy + w * 0.62], fill=(0, 0, 0, 190))
    sd.ellipse([cx - w * 0.72, cy - w * 0.68, cx + w * 0.72, cy + w * 0.72], fill=RED + (int(80 * glow_strength),))
    sh = sh.filter(ImageFilter.GaussianBlur(tile_size * 0.085))
    canvas.alpha_composite(sh)
    canvas.alpha_composite(tile, (int(cx - tile.width / 2), int(cy - tile.height / 2)))


def word_sprite(word, f, cream=True):
    tmp = Image.new("RGBA", (10, 10))
    td = ImageDraw.Draw(tmp)
    bbox = td.textbbox((0, 0), word, font=f)
    w, h = bbox[2] - bbox[0], bbox[3] - bbox[1]
    layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ImageDraw.Draw(layer).text((-bbox[0], -bbox[1]), word, font=f, fill=(255, 255, 255, 255))
    alpha = layer.split()[3]
    if cream:
        col = Image.new("RGBA", (w, h), (255, 245, 228, 255))
    else:
        col = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        cd = ImageDraw.Draw(col)
        stops = [(0.0, hx("#ff6a6f")), (0.55, hx("#e2202f")), (1.0, hx("#b6111f"))]
        for y in range(h):
            t = y / max(1, h - 1)
            for j in range(len(stops) - 1):
                a, ca = stops[j]
                b, cb = stops[j + 1]
                if a <= t <= b:
                    k = (t - a) / (b - a)
                    cd.line([(0, y), (w, y)], fill=tuple(round(ca[i] * (1 - k) + cb[i] * k) for i in range(3)) + (255,))
                    break
    col.putalpha(alpha)
    return col


def draw_wordmark(canvas, cy, max_width=930, max_size=132):
    d = ImageDraw.Draw(canvas)
    words = [("THREE", True), ("LIONS", False), ("QUIZ", True)]
    size = max_size
    gap = 0.20
    while size > 60:
        f = font(ANTON, size)
        gap_px = round(size * gap)
        widths = [d.textlength(w, font=f) for w, _ in words]
        if sum(widths) + gap_px * 2 <= max_width:
            break
        size -= 2
    f = font(ANTON, size)
    gap_px = round(size * gap)
    sprites = [word_sprite(w, f, cream=c2) for w, c2 in words]
    total = sum(s.width for s in sprites) + gap_px * 2
    x = (canvas.width - total) // 2
    y = int(cy - sprites[0].height / 2)
    # soft drop shadow behind lettering
    for s in sprites:
        shadow = Image.new("RGBA", s.size, (0, 0, 0, 0))
        shadow.putalpha(s.split()[3].point(lambda a: int(a * 0.55)))
        shadow = shadow.filter(ImageFilter.GaussianBlur(7))
        canvas.alpha_composite(shadow, (x, y + 8))
        x += s.width + gap_px
    x = (canvas.width - total) // 2
    for s in sprites:
        canvas.alpha_composite(s, (x, y))
        x += s.width + gap_px
    return size


def draw_star(d, cx, cy, r, fill):
    pts = []
    for i in range(8):
        a = math.radians(i * 45 - 90)
        rr = r if i % 2 == 0 else r * 0.34
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    d.polygon(pts, fill=fill)


def finish(canvas, path, quality=94):
    rgb = canvas.convert("RGB")
    # gentle contrast boost
    rgb = Image.eval(rgb, lambda v: max(0, min(255, int((v - 128) * 1.05 + 129))))
    rgb.save(path, "JPEG", quality=quality, optimize=True, subsampling=0)


def make_profile_pic():
    size = 1080
    canvas = make_bg(size)
    d = ImageDraw.Draw(canvas, "RGBA")
    # fine outer ring inside the circular crop
    d.ellipse([34, 34, size - 34, size - 34], outline=(255, 245, 228, 42), width=4)
    d.ellipse([50, 50, size - 50, size - 50], outline=(242, 193, 78, 55), width=2)
    paste_tile(canvas, 690, (540, 540), 1.1)
    p = os.path.join(OUT, "profile-pic.jpg")
    finish(canvas, p, 95)
    return p


def make_full_logo():
    size = 1080
    canvas = make_bg(size)
    d = ImageDraw.Draw(canvas, "RGBA")
    # small outer border line for a polished square crop
    d.rounded_rectangle([22, 22, size - 23, size - 23], radius=34, outline=(255, 245, 228, 34), width=3)
    paste_tile(canvas, 410, (540, 236), 1.0)
    draw_wordmark(canvas, 558, max_width=900, max_size=130)
    # tagline with two gold stars
    tf = font(SEMI, 31)
    tag = "THE ENGLAND FOOTBALL QUIZ"
    tr = 5.2
    tw = sum(d.textlength(ch, font=tf) for ch in tag) + tr * (len(tag) - 1)
    ty = 664
    tracked(d, (540, ty), tag, tf, (255, 245, 228, 175), tr, align="center")
    draw_star(d, 540 - tw / 2 - 34, ty + 18, 10, GOLD)
    draw_star(d, 540 + tw / 2 + 34, ty + 18, 10, GOLD)
    # divider
    d.line([(350, 748), (730, 748)], fill=(255, 245, 228, 42), width=2)
    # bottom line: URL + free / fan-made
    tracked(d, (540, 772), "FREE FOOTBALL QUIZZES · 100% FAN-MADE", font(BOLD, 27), (242, 193, 78, 230), 2.6, align="center")
    tracked(d, (540, 826), "THREELIONS-QUIZ.FREEBUFF.SITE", font(SEMI, 24), (255, 245, 228, 150), 3.0, align="center")
    p = os.path.join(OUT, "logo-instagram.jpg")
    finish(canvas, p, 94)
    return p


def circle_crop(im, diameter, bg=None):
    im = im.resize((diameter, diameter), Image.LANCZOS).convert("RGBA")
    mask = Image.new("L", (diameter, diameter), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, diameter - 1, diameter - 1], fill=255)
    out = Image.new("RGBA", (diameter, diameter), (0, 0, 0, 0))
    out.paste(im, (0, 0), mask)
    if bg is not None:
        base = Image.new("RGBA", (diameter, diameter), bg)
        base.alpha_composite(out)
        return base
    return out


def make_preview():
    W, H = 1600, 900
    sheet = Image.new("RGB", (W, H), (12, 16, 28))
    d = ImageDraw.Draw(sheet, "RGBA")
    d.rectangle([0, 0, W // 2, H], fill=(17, 22, 36))
    d.rectangle([W // 2, 0, W, H], fill=(244, 239, 228))
    pic = Image.open(os.path.join(OUT, "profile-pic.jpg")).convert("RGB")
    logo = Image.open(os.path.join(OUT, "logo-instagram.jpg")).convert("RGB")
    big = circle_crop(pic, 520)
    sheet.paste(big, (80, 90), big)
    small = circle_crop(pic, 170)
    sheet.paste(small, (650, 110), small)
    tiny = circle_crop(pic, 96)
    sheet.paste(tiny, (686, 320), tiny)
    d.text((80, 650), "Photo de profil (recadrage circulaire)", font=font(SEMI, 30), fill=(255, 245, 228, 220))
    d.text((650, 450), "Taille réelle", font=font(SEMI, 24), fill=(255, 245, 228, 160))
    sheet.paste(logo.resize((560, 560), Image.LANCZOS), (W // 2 + 80, 170))
    d.text((W // 2 + 80, 760), "Logo complet (posts, stories, bannière)", font=font(SEMI, 30), fill=(20, 20, 24, 230))
    p = os.path.join(OUT, "logo-preview.jpg")
    sheet.save(p, "JPEG", quality=90, optimize=True)
    return p


def write_profile():
    os.makedirs(OUT, exist_ok=True)
    bio1 = (
        "⚽ Free English football quizzes\n"
        "45 quizzes · Premier League to Three Lions\n"
        "🧠 Solo, duel, multi or online\n"
        "👇 Pick your club and play free"
    )
    bio2 = (
        "How well do you know your club? ⚽\n"
        "45 free quizzes: 44 clubs + England\n"
        "Solo, duel, multi or online\n"
        "👇 Play free — link in bio"
    )
    text = f"""THREE LIONS QUIZ — PROFIL INSTAGRAM
=====================================

NOM (champ « Name », 30 caractères max)
Three Lions Quiz

NOM RECHERCHABLE (optionnel, si tu veux ajouter un mot-clé)
Three Lions Quiz ⚽

PSEUDO @ (à vérifier dans l'application Instagram)
Option recommandée : @threelionsquiz
Autres options : @threelions.quiz · @threelions_quiz · @playthreelions

CATÉGORIE
Games / Video Game, ou Sports & Recreations

BIO — OPTION 1 ({len(bio1)} caractères, copier-coller)
{bio1}

BIO — OPTION 2 ({len(bio2)} caractères, copier-coller)
{bio2}

LIEN EN BIO
Page de liens avec les 45 quizzes (ou le hub) :
https://threelions-quiz.freebuff.site/
Mets le lien du quiz du jour en premier bouton le jour de la publication.

PHOTO DE PROFIL
profile/profile-pic.jpg (1080×1080, pensée pour le recadrage circulaire)

LOGO COMPLET
profile/logo-instagram.jpg (1080×1080, pour les posts, stories et bannières)

APERÇU
profile/logo-preview.jpg

ALT TEXT DE LA PHOTO DE PROFIL
Logo Three Lions Quiz : un écusson crème à croix rouge avec un ballon de football, surmonté de trois lions dorés, dans une tuile bleu marine sur fond sombre.
"""
    with open(os.path.join(OUT, "bio.txt"), "w", encoding="utf-8") as fh:
        fh.write(text)
    return len(bio1), len(bio2)


def main():
    os.makedirs(OUT, exist_ok=True)
    print("profile pic:", make_profile_pic())
    print("full logo:", make_full_logo())
    print("preview:", make_preview())
    print("bio chars:", write_profile())


if __name__ == "__main__":
    main()
