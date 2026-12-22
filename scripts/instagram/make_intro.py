# -*- coding: utf-8 -*-
"""Generate the site-wide launch Reel, cover, feed card and caption for the first Instagram post.

Usage:
  python3 scripts/instagram/make_intro.py            # render Reel + cover + feed + caption files
  python3 scripts/instagram/make_intro.py --preview  # still frames only (fast check)
"""
import argparse, json, math, os, subprocess, sys, time
from PIL import Image, ImageDraw, ImageFilter

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from reelkit import (  # noqa
    ANTON, BOLD, SEMI, MED, HAND, CREAM, INK, W, H, FPS,
    font, hx, mix, rgba, ease_out, ease_back, ease_io, tracked, wrap, fit_text,
    draw_lines, rounded_mask, shadow_sprite, load_poster, pill, draw_cta_button,
    draw_progress,
)
import make_logo

ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, "social", "instagram")
REELS = os.path.join(OUT, "reels")
COVERS = os.path.join(OUT, "covers")
FEED = os.path.join(OUT, "feed")
PREVIEW = os.path.join(OUT, "_preview")

TOTAL = 432  # 18 seconds at 24 fps
BOUNDS = [0, 72, 168, 252, 366, 432]
COVER_FRAME = 60
SLUG = "site-intro"

NAVY = (11, 19, 36)
DEEP = (5, 8, 17)
RED = (226, 32, 47)
GOLD = (242, 193, 78)
SITE_URL = "threelions-quiz.freebuff.site"

CATS = [
    {
        "label": "Premier League",
        "kicker": "PREMIER LEAGUE",
        "count": 20,
        "unit": "CLUBS",
        "blurb": "Twenty clubs from the English top flight. Pick your badge and prove your knowledge.",
        "thumbs": ["arsenal", "liverpool", "manchester-city"],
        "thumb_w": 268,
    },
    {
        "label": "Championship",
        "kicker": "CHAMPIONSHIP",
        "count": 24,
        "unit": "CLUBS",
        "blurb": "Twenty-four clubs from the second tier. Pick your badge and prove your knowledge.",
        "thumbs": ["west-ham-united", "wolves", "middlesbrough"],
        "thumb_w": 268,
    },
    {
        "label": "Three Lions",
        "kicker": "THREE LIONS",
        "count": 1,
        "unit": "QUIZ",
        "blurb": "The national team, the big tournaments and the nights that stop the country.",
        "thumbs": ["england"],
        "thumb_w": 310,
    },
]

FORMATS = [
    ("Warm-up", "8 QUESTIONS · 25 S"),
    ("Starter", "10 QUESTIONS · 20 S"),
    ("Legend", "12 QUESTIONS · 15 S"),
    ("Marathon", "30 QUESTIONS · 20 S"),
]

# ----------------------------------------------------------------------------
# Backgrounds & brand helpers
# ----------------------------------------------------------------------------

def site_bg():
    """Dark navy homepage-style background with red/gold glow and pitch feel."""
    top, bot = (13, 22, 42), DEEP
    bg = Image.new("RGB", (W, H))
    for y in range(H):
        t = y / (H - 1)
        bg.paste(mix(top, bot, t), (0, y, W, y + 1))
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    # faint diagonal pinstripes
    for i in range(-H, W + H, 72):
        d.line([(i, 0), (i - H, H)], fill=rgba(CREAM, 6), width=2)
    # dot grid top-right
    for gy in range(268, 600, 28):
        for gx in range(640, W - 30, 28):
            d.ellipse([gx, gy, gx + 2, gy + 2], fill=rgba(CREAM, 24))
    # subtle pitch arcs
    d.arc([120, 1010, 960, 1850], 200, 340, fill=rgba(CREAM, 16), width=3)
    d.arc([300, 1190, 780, 1670], 0, 360, fill=rgba(CREAM, 11), width=3)
    # glows
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([140, -260, 940, 520], fill=rgba(RED, 105))
    gd.ellipse([-280, 1250, 460, 2050], fill=rgba(GOLD, 42))
    gd.ellipse([560, 900, 1400, 1750], fill=rgba((40, 78, 150), 60))
    glow = glow.filter(ImageFilter.GaussianBlur(160))
    ov.alpha_composite(glow)
    # grain
    noise = Image.effect_noise((W // 2, H // 2), 20).convert("L").resize((W, H), Image.BILINEAR)
    nlayer = Image.merge("RGBA", (noise, noise, noise, Image.new("L", (W, H), 13)))
    ov.alpha_composite(nlayer)
    return Image.alpha_composite(bg.convert("RGBA"), ov).convert("RGB")


def tile_sprite(size, shadow_pad=46, glow=True):
    tile = make_logo.crest_tile(size, rotate=0)
    out = Image.new("RGBA", (size + shadow_pad * 2, size + shadow_pad * 2), (0, 0, 0, 0))
    cx = cy = out.width // 2
    sh = Image.new("RGBA", out.size, (0, 0, 0, 0))
    sd = ImageDraw.Draw(sh)
    r = size * 0.62
    sd.ellipse([cx - r, cy - r * 0.92, cx + r, cy + r], fill=(0, 0, 0, 185))
    if glow:
        rg = size * 0.78
        sd.ellipse([cx - rg, cy - rg, cx + rg, cy + rg], fill=rgba(RED, 92))
    sh = sh.filter(ImageFilter.GaussianBlur(size * 0.10))
    out.alpha_composite(sh)
    out.alpha_composite(tile, (cx - tile.width // 2, cy - tile.height // 2))
    return out


def topbar_sprite():
    w, h = W, 250
    ov = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    tile = make_logo.crest_tile(78, rotate=0)
    ov.alpha_composite(tile, (64, 96))
    d.text((166, 88), "THREE LIONS QUIZ", font=font(ANTON, 40), fill=rgba(CREAM))
    tracked(d, (168, 142), "THE ENGLAND FOOTBALL QUIZ", font(SEMI, 21), rgba(CREAM, 205), 2.6)
    tracked(d, (1016, 102), "45 QUIZZES", font(BOLD, 24), rgba(GOLD), 3.0, align="right")
    tracked(d, (1016, 142), "1167 QUESTIONS", font(SEMI, 20), rgba(CREAM, 185), 2.6, align="right")
    return ov


def centered_lines(d, lines, f, cx, y, fill, lh):
    for ln in lines:
        d.text((cx, y), ln, font=f, fill=fill, anchor="ma")
        y += lh
    return y


def fit_cap_line(d, text, fpath, maxw, start):
    size = start
    while size > 48:
        f = font(fpath, size)
        if d.textlength(text, font=f) <= maxw:
            return f, size
        size -= 2
    return font(fpath, 48), 48


# ----------------------------------------------------------------------------
# Assets
# ----------------------------------------------------------------------------

def build_assets():
    td = ImageDraw.Draw(Image.new("RGB", (10, 10)))
    bg = site_bg()
    bg4 = Image.blend(bg, Image.new("RGB", (W, H), (4, 6, 13)), 0.34)

    A = {
        "bg": bg, "bg4": bg4, "topbar": topbar_sprite(),
        "tile": tile_sprite(246, shadow_pad=54),
    }

    # Hook posters fanned at the bottom
    fan = []
    for i, (slug, width, angle, cx, ytop) in enumerate([
        ("arsenal", 300, 8.0, 238, 1310),
        ("west-ham-united", 300, 0.0, 540, 1276),
        ("england", 300, -8.0, 842, 1310),
    ]):
        card = load_poster(slug, width, angle, radius=26)
        card = shadow_sprite(card, pad=36, blur=20, opacity=160, offset=(0, 16))
        fan.append({"img": card, "cx": cx, "top": ytop})
    A["fan"] = fan

    # Tabs
    tab_f = font(BOLD, 33)
    tab_h = 86
    pad_l, gap, dia = 24, 14, 46
    tabs = []
    widths = []
    for c in CATS:
        tw = td.textlength(c["label"], font=tab_f)
        widths.append(tw + 8 + dia + pad_l * 2)
    total_w = sum(widths) + gap * (len(widths) - 1)
    if total_w > 948:
        shift = total_w - 948
        pad_l = max(14, pad_l - shift / (2 * len(widths)) - 1)
        widths = []
        for c in CATS:
            tw = td.textlength(c["label"], font=tab_f)
            widths.append(tw + 8 + dia + pad_l * 2)
        total_w = sum(widths) + gap * (len(widths) - 1)
    x = 540 - total_w / 2
    for c, tw in zip(CATS, widths):
        tabs.append({"c": c, "x": x, "w": tw})
        x += tw + gap
    A["tabs"] = {"items": tabs, "font": tab_f, "h": tab_h, "pad_l": pad_l, "dia": dia, "gap": gap}

    # Panel poster thumbs
    thumbs = []
    for c in CATS:
        row = []
        for slug in c["thumbs"]:
            im = load_poster(slug, c["thumb_w"], 0, radius=20)
            row.append(shadow_sprite(im, pad=26, blur=16, opacity=150, offset=(0, 12)))
        gap = 26
        widths_t = [c["thumb_w"] for _ in c["thumbs"]]
        total = sum(widths_t) + gap * (len(widths_t) - 1)
        x = 540 - total / 2
        placed = []
        for item, tw in zip(row, widths_t):
            placed.append({"img": item, "x": int(x - 26), "w": tw})
            x += tw + gap
        thumbs.append(placed)
    A["thumbs"] = thumbs
    for c in CATS:
        c["blurb_lines"] = wrap(td, c["blurb"], font(SEMI, 34), 820)

    # Sample question (real England easy question)
    with open(os.path.join(ROOT, "public", "assets", "data", "england.json"), encoding="utf-8") as fh:
        bank = json.load(fh)
    q = bank["questions"][2]  # Which nickname is commonly used for the England national team?
    assert q["level"] == 1 and q["answer"] == 2
    A["q"] = q
    q_f, q_lines, q_lh, _ = fit_text(td, q["q"], BOLD, 860, 370, 76, 44, ratio=1.02, max_lines=4)
    A["q_f"], A["q_lines"], A["q_lh"] = q_f, q_lines, q_lh
    A["opt_layout"] = [fit_text(td, o, SEMI, 660, 86, 44, 28, ratio=1.0, max_lines=2) for o in q["options"]]

    fact = "The Three Lions comes from the three lions on the royal coat of arms worn on England shirts."
    ff, flines, flh, _ = fit_text(td, fact, MED, 790, 112, 32, 22, ratio=1.06, max_lines=3)
    A["fact_f"], A["fact_lines"], A["fact_lh"] = ff, flines, flh

    card_w, card_h = 984, 1350
    base = Image.new("RGBA", (card_w, card_h), (0, 0, 0, 0))
    base.paste(CREAM + (255,), (0, 0), rounded_mask((card_w, card_h), 46))
    A["card"] = shadow_sprite(base, pad=54, blur=24, opacity=175, offset=(0, 16))
    A["card_w"], A["card_h"], A["card_x"], A["card_y"] = card_w, card_h, 48, 300

    # CTA chips
    chips_text = ["45 QUIZZES", "1167 QUESTIONS", "NO SIGN-UP"]
    cf = font(SEMI, 27)
    cw = [sum(td.textlength(ch, font=cf) for ch in t) + 1.8 * (len(t) - 1) + 56 for t in chips_text]
    gap = 16
    total = sum(cw) + gap * (len(cw) - 1)
    x = 540 - total / 2
    chips = []
    for t, w in zip(chips_text, cw):
        chips.append((x, w, t, cf))
        x += w + gap
    A["chips"] = chips

    # CTA brand lockup
    lock_tile = tile_sprite(92, shadow_pad=0, glow=False).resize((92, 92), Image.LANCZOS)
    A["lock_tile"] = lock_tile

    # Feed graphic
    A["feed"] = render_feed(A)
    return A


# ----------------------------------------------------------------------------
# Scenes
# ----------------------------------------------------------------------------

def draw_scene1(frame, A, t):
    d = ImageDraw.Draw(frame, "RGBA")

    # Crest drops in with a soft bounce
    p = ease_back(t / 0.55)
    ty = 430 - (1 - p) * 260 if t < 0.9 else 430 + (1 - ease_out((t - 0.55) / 0.4)) * 0
    tile = A["tile"]
    frame.paste(tile, ((W - tile.width) // 2, int(ty - tile.height // 2)), tile)

    # Eyebrow
    a = ease_out((t - 0.25) / 0.4)
    if a > 0:
        tracked(d, (540, 612), "ENGLISH FOOTBALL · 100% FAN-MADE", font(BOLD, 30), rgba(GOLD, int(255 * a)), 3.4, align="center")

    # Big headline
    td = ImageDraw.Draw(Image.new("RGB", (10, 10)))
    f1, s1 = fit_cap_line(td, "THE BEAUTIFUL GAME,", ANTON, 940, 106)
    f2, s2 = fit_cap_line(td, "CLUB BY CLUB.", ANTON, 940, 106)
    y1 = 672
    for i, (txt, f, col, st) in enumerate([
        ("THE BEAUTIFUL GAME,", f1, CREAM, 0.35),
        ("CLUB BY CLUB.", f2, GOLD, 0.45),
    ]):
        pp = ease_out((t - st) / 0.38)
        if pp > 0:
            yoff = (1 - pp) * 46
            d.text((540, y1 + i * 100 + yoff), txt, font=f, fill=rgba(col, int(255 * min(1, pp * 1.3))), anchor="ma")

    # Subline
    sp = ease_out((t - 0.72) / 0.4)
    if sp > 0:
        lines = [
            "Forty-five fan-made quizzes. 1167 questions.",
            "From the Premier League to the Three Lions.",
        ]
        centered_lines(d, lines, font(SEMI, 37), 540, 922 + int((1 - sp) * 26), rgba(CREAM, int(232 * sp)), 46)

    # Free pill sticker
    pp = ease_out((t - 1.0) / 0.34)
    if pp > 0:
        text = "FREE · NO SIGN-UP"
        f = font(ANTON, 36)
        tr = 2.0
        tw = sum(d.textlength(ch, font=f) for ch in text) + tr * (len(text) - 1)
        w, h = tw + 76, 66
        x, y = 540 - w / 2, 1080 + int((1 - pp) * 24)
        d.rounded_rectangle([x, y + 6, x + w, y + h + 6], radius=33, fill=(0, 0, 0, 80))
        d.rounded_rectangle([x, y, x + w, y + h], radius=33, fill=GOLD)
        tracked(d, (540, y + 15), text, f, INK, tr, align="center")

    # Fanned posters rising from the bottom
    for i, item in enumerate(A["fan"]):
        p = ease_out((t - 0.95 - i * 0.09) / 0.46)
        if p <= 0:
            continue
        bob = 0
        if p >= 1:
            bob = math.sin((t - 0.6) * 2.0 + i * 0.9) * 5
        img = item["img"]
        x = item["cx"] - img.width // 2
        y = item["top"] - 36 + (1 - p) * 560 + bob
        frame.paste(img, (int(x), int(y)), img)


def draw_scene2(frame, A, t):
    d = ImageDraw.Draw(frame, "RGBA")

    tracked(d, (540, 270), "PICK YOUR LEAGUE", font(BOLD, 30), rgba(GOLD), 3.4, align="center")

    # Title "45 QUIZZES."
    f_num = font(ANTON, 132)
    f_word = font(ANTON, 132)
    w_num = d.textlength("45 ", font=f_num)
    w_word = d.textlength("QUIZZES.", font=f_word)
    total = w_num + w_word
    x0 = 540 - total / 2
    p = ease_out(t / 0.4)
    yoff = int((1 - p) * 44)
    d.text((x0, 302 + yoff), "45", font=f_num, fill=rgba(GOLD, int(255 * p)))
    d.text((x0 + w_num, 302 + yoff), "QUIZZES.", font=f_word, fill=rgba(CREAM, int(255 * p)))
    d.text((540, 492 + int((1 - ease_out((t - 0.1) / 0.35)) * 26)), "Three tabs. Every club. One England.", font=font(SEMI, 37), fill=rgba(CREAM, 205), anchor="ma")

    # Active category timeline
    seg_starts = [0.45, 1.68, 2.86]
    active = 0
    for i, st in enumerate(seg_starts):
        if t >= st:
            active = i
    seg_t = t - seg_starts[active]

    # Tabs row
    tb = A["tabs"]
    ty = 560 + int((1 - ease_out((t - 0.12) / 0.36)) * 28)
    for i, item in enumerate(tb["items"]):
        c = item["c"]
        x, w, h = item["x"], item["w"], tb["h"]
        is_active = i == active
        if is_active:
            pp = ease_out(min(1.0, seg_t / 0.24))
            fill, outline, tcol = CREAM, CREAM, INK
            bcol, bfg = RED, CREAM
            shift = int((1 - pp) * 0)
        else:
            fill, outline, tcol = rgba(CREAM, 14), rgba(CREAM, 68), rgba(CREAM, 225)
            bcol, bfg = rgba(CREAM, 36), CREAM
        if is_active:
            d.rounded_rectangle([x, ty + 6, x + w, ty + h + 6], radius=h // 2, fill=(0, 0, 0, 70))
        d.rounded_rectangle([x, ty, x + w, ty + h], radius=h // 2, fill=fill, outline=outline, width=2)
        f = tb["font"]
        lx = x + tb["pad_l"]
        # vertically center label using text bbox
        bbox = f.getbbox(c["label"])
        th = bbox[3] - bbox[1]
        d.text((lx, ty + (h - th) / 2 - bbox[1]), c["label"], font=f, fill=tcol)
        dia = tb["dia"]
        bx = lx + d.textlength(c["label"], font=f) + 8
        by = ty + (h - dia) // 2
        d.ellipse([bx, by, bx + dia, by + dia], fill=bcol)
        d.text((bx + dia / 2, by + dia / 2 - 1), str(c["count"]), font=font(ANTON, 24), fill=bfg, anchor="mm")

    # Panel
    px, py, pw, ph = 70, 672, 940, 796
    d.rounded_rectangle([px, py + 8, px + pw, py + ph + 8], radius=42, fill=(0, 0, 0, 80))
    d.rounded_rectangle([px, py, px + pw, py + ph], radius=42, fill=(11, 18, 34, 190), outline=rgba(CREAM, 58), width=2)
    # thin gold accent top line inside panel
    c = CATS[active]
    ap = ease_out(min(1.0, seg_t / 0.3))
    cy_off = int((1 - ap) * 42)

    tracked(d, (540, py + 50 + cy_off), c["kicker"], font(BOLD, 35), rgba(GOLD, int(255 * ap)), 4.2, align="center")

    # Big count + unit
    fn = font(ANTON, 216)
    fu = font(ANTON, 92)
    num = str(c["count"])
    wn = d.textlength(num, font=fn)
    wu = d.textlength(c["unit"], font=fu)
    gap = 20
    sx = 540 - (wn + gap + wu) / 2
    base_y = py + 104 + cy_off
    d.text((sx, base_y), num, font=fn, fill=rgba(CREAM, int(255 * ap)))
    # align unit baseline visually with the number's baseline
    num_base = base_y + 67 + 182
    d.text((sx + wn + gap, num_base), c["unit"], font=fu, fill=rgba(GOLD, int(255 * ap)), anchor="ls")

    # Blurb
    centered_lines(d, c["blurb_lines"], font(SEMI, 34), 540, py + 366 + cy_off, rgba(CREAM, int(220 * ap)), 43)

    # Poster thumbs
    tp = ease_out(min(1.0, (seg_t - 0.16) / 0.36)) if seg_t > 0.16 else 0
    if tp > 0:
        for i, item in enumerate(A["thumbs"][active]):
            img = item["img"]
            y = py + 500 + (1 - tp) * 44 + i * 6
            frame.paste(img, (item["x"], int(y)), img)

    # Closing line
    d.text((540, 1512), "Every quiz: 3 levels · 4 formats · 4 game modes", font=font(SEMI, 29), fill=rgba(CREAM, 165), anchor="ma")


def draw_scene3(frame, A, t):
    d = ImageDraw.Draw(frame, "RGBA")

    tracked(d, (540, 270), "FOUR FORMATS · FOUR WAYS TO PLAY", font(BOLD, 28), rgba(GOLD), 2.8, align="center")

    f1 = font(ANTON, 142)
    p = ease_out(t / 0.36)
    yoff = int((1 - p) * 44)
    d.text((540, 318 + yoff), "PLAY IT", font=f1, fill=rgba(CREAM, int(255 * p)), anchor="ma")
    d.text((540, 452 + yoff), "YOUR WAY.", font=f1, fill=rgba(GOLD, int(255 * p)), anchor="ma")
    d.text((540, 640 + int((1 - ease_out((t - 0.12) / 0.35)) * 22)), "Pick your pace. Then pick how you play.", font=font(SEMI, 36), fill=rgba(CREAM, 210), anchor="ma")

    # Format rows
    rx, rw, rh = 70, 940, 112
    for i, (name, meta) in enumerate(FORMATS):
        st = 0.26 + i * 0.16
        if t < st:
            continue
        pp = ease_out((t - st) / 0.32)
        ry = 716 + i * 132 + int((1 - pp) * 52)
        d.rounded_rectangle([rx, ry, rx + rw, ry + rh], radius=26, fill=(255, 245, 228, 15), outline=rgba(CREAM, 64), width=2)
        # left gold bar
        d.rounded_rectangle([rx + 22, ry + 26, rx + 30, ry + rh - 26], radius=4, fill=GOLD)
        d.text((rx + 58, ry + 22), name, font=font(ANTON, 56), fill=rgba(CREAM, int(255 * pp)))
        tracked(d, (rx + rw - 34, ry + 42), meta, font(SEMI, 29), rgba(GOLD, int(255 * pp)), 2.2, align="right")

    # Mode chips
    modes = ["SOLO", "DUEL", "MULTI", "ONLINE"]
    mf = font(SEMI, 31)
    tr = 2.2
    pad, gap = 26, 14
    widths = [sum(d.textlength(ch, font=mf) for ch in m) + tr * (len(m) - 1) + pad * 2 for m in modes]
    total = sum(widths) + gap * (len(widths) - 1)
    x = 540 - total / 2
    for i, (m, w) in enumerate(zip(modes, widths)):
        st = 1.84 + i * 0.08
        if t < st:
            x += w + gap
            continue
        pp = ease_out((t - st) / 0.28)
        y = 1266 + int((1 - pp) * 30)
        d.rounded_rectangle([x, y, x + w, y + 64], radius=32, fill=(242, 193, 78, 26), outline=rgba(GOLD, 225), width=2)
        tracked(d, (x + w / 2, y + 17), m, mf, rgba(CREAM, int(255 * pp)), tr, align="center")
        x += w + gap

    # Tagline
    pp = ease_out((t - 2.18) / 0.34)
    if pp > 0:
        d.text((540, 1392 + int((1 - pp) * 24)), "Free. No sign-up. Play on your phone.", font=font(SEMI, 39), fill=rgba(CREAM, int(232 * pp)), anchor="ma")
        tracked(d, (540, 1466 + int((1 - pp) * 20)), "MARATHON: 30 QUESTIONS ON THE BIGGEST QUIZZES", font(BOLD, 25), rgba(GOLD, int(225 * pp)), 2.6, align="center")


def draw_scene4(frame, A, t):
    d = ImageDraw.Draw(frame, "RGBA")
    tracked(d, (540, 254), "SAMPLE QUESTION · THREE LIONS", font(BOLD, 28), rgba(GOLD), 2.8, align="center")

    card_x, card_y = A["card_x"], A["card_y"]
    frame.paste(A["card"], (card_x - 54, card_y - 54), A["card"])
    d = ImageDraw.Draw(frame, "RGBA")

    pill_w, _ = pill(d, (card_x + 56, card_y + 46), "QUIZ TIME", font(BOLD, 29), RED, CREAM, pad_x=24, pad_y=11, tracking=1.8)
    star_x = card_x + 56 + pill_w + 32
    make_logo.draw_star(d, star_x, card_y + 76, 14, INK)
    d.text((star_x + 22, card_y + 58), "EASY", font=font(BOLD, 30), fill=INK)
    tracked(d, (card_x + 56, card_y + 134), "QUESTION 1", font(SEMI, 22), rgba(INK, 130), 2.4)

    cx, cy, r = card_x + A["card_w"] - 98, card_y + 80, 35
    revealed = t >= 2.95
    if revealed:
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(27, 138, 74))
        d.line([(cx - 13, cy + 1), (cx - 4, cy + 10), (cx + 15, cy - 10)], fill=CREAM, width=8, joint="curve")
    else:
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=RED)
        label = "GO" if t < 0.85 else ("3" if t < 1.55 else ("2" if t < 2.25 else "1"))
        d.text((cx, cy - 2), label, font=font(ANTON, 30 if label == "GO" else 42), fill=CREAM, anchor="mm")

    # Question text centered in a box
    qoff = int((1 - ease_out((t - 0.03) / 0.28)) * 42) if t < 0.32 else 0
    qh = len(A["q_lines"]) * A["q_lh"]
    qy = card_y + 178 + (350 - qh) // 2
    for ln in A["q_lines"]:
        d.text((card_x + A["card_w"] / 2, qy + qoff), ln, font=A["q_f"], fill=INK, anchor="ma")
        qy += A["q_lh"]

    # Options
    ox, ow, oh = card_x + 56, A["card_w"] - 112, 98
    start_y = card_y + 566
    for i in range(4):
        st = 0.55 + i * 0.11
        if t < st:
            continue
        p = ease_out((t - st) / 0.27)
        oy = start_y + i * (oh + 14) + int((1 - p) * 54)
        correct = i == A["q"]["answer"]
        if revealed and correct:
            fill, outline, tcol, badge_bg, badge_fg = (27, 138, 74), (17, 96, 50), (255, 255, 255), CREAM, (17, 96, 50)
        elif revealed:
            fill, outline, tcol, badge_bg, badge_fg = (233, 223, 204), (233, 223, 204), (139, 129, 114), (211, 198, 174), (139, 129, 114)
        else:
            fill, outline, tcol, badge_bg, badge_fg = (251, 246, 234), (217, 204, 179), INK, INK, CREAM
        d.rounded_rectangle([ox, oy, ox + ow, oy + oh], radius=24, fill=fill, outline=outline, width=3)
        bx, by = ox + 50, oy + oh // 2
        d.ellipse([bx - 26, by - 26, bx + 26, by + 26], fill=badge_bg)
        d.text((bx, by - 1), chr(65 + i), font=font(ANTON, 29), fill=badge_fg, anchor="mm")
        of, olines, olh, _ = A["opt_layout"][i]
        th = len(olines) * olh
        draw_lines(d, olines, of, ox + 96, oy + (oh - th) // 2 - 1, tcol, olh)
        if revealed and correct:
            kx = ox + ow - 46
            d.ellipse([kx - 22, by - 22, kx + 22, by + 22], fill=CREAM)
            d.line([(kx - 10, by + 1), (kx - 3, by + 8), (kx + 11, by - 8)], fill=(17, 96, 50), width=6, joint="curve")

    # Fact box
    if t >= 3.2:
        p = ease_out((t - 3.2) / 0.3)
        fx, fw, fh = card_x + 56, A["card_w"] - 112, 190
        fy = card_y + 1038 + int((1 - p) * 34)
        d.rounded_rectangle([fx, fy, fx + fw, fy + fh], radius=24, fill=(236, 225, 200))
        d.rounded_rectangle([fx + 22, fy + 28, fx + 29, fy + fh - 28], radius=4, fill=RED)
        tracked(d, (fx + 48, fy + 22), "DID YOU KNOW?", font(BOLD, 23), rgba(INK, 170), 2.4)
        draw_lines(d, A["fact_lines"], A["fact_f"], fx + 48, fy + 58, INK, A["fact_lh"])


def draw_scene5(frame, A, t):
    d = ImageDraw.Draw(frame, "RGBA")
    tracked(d, (540, 300), "THREE LIONS QUIZ · FREE TO PLAY", font(BOLD, 29), rgba(GOLD), 3.0, align="center")

    fy = font(ANTON, 172)
    w1 = d.textlength("YOUR ", font=fy)
    w2 = d.textlength("TURN.", font=fy)
    x = 540 - (w1 + w2) / 2
    y = 362 + int((1 - ease_out(t / 0.35)) * 42)
    d.text((x, y), "YOUR ", font=fy, fill=CREAM)
    d.text((x + w1, y), "TURN.", font=fy, fill=GOLD)

    sub = "Pick your club. Beat your mates."
    d.text((540, 600 + int((1 - ease_out((t - 0.08) / 0.35)) * 26)), sub, font=font(SEMI, 47), fill=rgba(CREAM, 235), anchor="ma")

    if t >= 0.15:
        bp = ease_out((t - 0.15) / 0.38)
        by = 738 + int((1 - bp) * 85)
        draw_cta_button(frame, 230, by, 620, 132, "PLAY FREE →", GOLD, INK, CREAM)
        d = ImageDraw.Draw(frame, "RGBA")

    if t >= 0.35:
        lp = ease_out((t - 0.35) / 0.3)
        tracked(d, (540, 926 + int((1 - lp) * 25)), "LINK IN BIO", font(BOLD, 36), rgba(GOLD), 5.0, align="center")

    if t >= 0.45:
        up = ease_out((t - 0.45) / 0.3)
        uy = 996 + int((1 - up) * 25)
        uf = font(SEMI, 38)
        uw = d.textlength(SITE_URL, font=uf) + 76
        ux = 540 - uw / 2
        d.rounded_rectangle([ux, uy, ux + uw, uy + 74], radius=37, fill=(0, 0, 0, 95), outline=rgba(CREAM, 70), width=2)
        d.text((540, uy + 36), SITE_URL, font=uf, fill=CREAM, anchor="mm")

    if t >= 0.6:
        for i, (cx, cw, text, cf) in enumerate(A["chips"]):
            cy = 1112 + int((1 - ease_out((t - 0.6 - i * 0.06) / 0.3)) * 26)
            d.rounded_rectangle([cx, cy, cx + cw, cy + 56], radius=28, fill=rgba(CREAM, 22), outline=rgba(CREAM, 80), width=2)
            tracked(d, (cx + cw / 2, cy + 15), text, cf, CREAM, 1.8, align="center")

    if t >= 0.78:
        p = ease_out((t - 0.78) / 0.3)
        d.text((540, 1222 + int((1 - p) * 26)), "It's coming home!", font=font(HAND, 88), fill=GOLD, anchor="ma")

    # Brand lockup
    lt = A["lock_tile"]
    bw = d.textlength("THREE LIONS QUIZ", font=font(ANTON, 40))
    total_w = 92 + 22 + bw
    bx = 540 - total_w / 2
    cy0 = 1392 + int((1 - ease_out((t - 0.25) / 0.35)) * 24)
    frame.paste(lt, (int(bx), int(cy0)), lt)
    d = ImageDraw.Draw(frame, "RGBA")
    d.text((bx + 114, cy0 - 2), "THREE LIONS QUIZ", font=font(ANTON, 40), fill=CREAM)
    tracked(d, (bx + 116, cy0 + 50), "THE ENGLAND FOOTBALL QUIZ", font(SEMI, 20), rgba(CREAM, 190), 2.4)


def render_frame(A, f):
    if f < BOUNDS[1]:
        frame = A["bg"].copy()
        draw_scene1(frame, A, f / FPS)
    elif f < BOUNDS[2]:
        frame = A["bg"].copy()
        draw_scene2(frame, A, (f - BOUNDS[1]) / FPS)
    elif f < BOUNDS[3]:
        frame = A["bg"].copy()
        draw_scene3(frame, A, (f - BOUNDS[2]) / FPS)
    elif f < BOUNDS[4]:
        frame = A["bg"].copy()
        draw_scene4(frame, A, (f - BOUNDS[3]) / FPS)
    else:
        frame = A["bg4"].copy()
        draw_scene5(frame, A, (f - BOUNDS[4]) / FPS)
    frame.paste(A["topbar"], (0, 0), A["topbar"])
    draw_progress(frame, f, TOTAL, GOLD)
    return frame


# ----------------------------------------------------------------------------
# Feed graphic
# ----------------------------------------------------------------------------

def render_feed(A):
    wf, hf = W, 1350
    frame = A["bg"].crop((0, 240, W, 240 + hf)).copy()
    d = ImageDraw.Draw(frame, "RGBA")
    tile = make_logo.crest_tile(70, rotate=0)
    frame.paste(tile, (58, 52), tile)
    d = ImageDraw.Draw(frame, "RGBA")
    d.text((146, 44), "THREE LIONS QUIZ", font=font(ANTON, 36), fill=CREAM)
    tracked(d, (148, 90), "THE ENGLAND FOOTBALL QUIZ", font(SEMI, 18), rgba(CREAM, 205), 2.2)
    tracked(d, (1022, 60), "45 QUIZZES", font(BOLD, 22), rgba(GOLD), 2.8, align="right")
    tracked(d, (1022, 96), "1167 QUESTIONS", font(SEMI, 17), rgba(CREAM, 180), 2.2, align="right")

    tracked(d, (70, 176), "ENGLISH FOOTBALL · 100% FAN-MADE", font(BOLD, 25), rgba(GOLD), 2.8)

    td = ImageDraw.Draw(Image.new("RGB", (10, 10)))
    f1, s1 = fit_cap_line(td, "THE BEAUTIFUL GAME,", ANTON, 940, 104)
    f2, s2 = fit_cap_line(td, "CLUB BY CLUB.", ANTON, 940, 104)
    d.text((68, 220), "THE BEAUTIFUL GAME,", font=f1, fill=CREAM)
    d.text((68, 220 + round(s1 * 0.98)), "CLUB BY CLUB.", font=f2, fill=GOLD)
    d.text((70, 452), "45 quizzes. 1167 questions. Pick your club.", font=font(SEMI, 36), fill=rgba(CREAM, 225))

    # Three posters, one per tab
    picks = [("arsenal", 8.0, "PREMIER LEAGUE"), ("west-ham-united", 0.0, "CHAMPIONSHIP"), ("england", -8.0, "THREE LIONS")]
    centers = [208, 540, 872]
    for (slug, angle, label), cx in zip(picks, centers):
        card = load_poster(slug, 262, angle, radius=24)
        card = shadow_sprite(card, pad=30, blur=18, opacity=160, offset=(0, 14))
        frame.paste(card, (int(cx - card.width / 2), int(562 - 30 + abs(angle) * 2)), card)
        d = ImageDraw.Draw(frame, "RGBA")
        tracked(d, (cx, 884), label, font(BOLD, 23), rgba(GOLD), 2.4, align="center")

    # Bottom CTA
    text = "PLAY FREE · LINK IN BIO"
    tf = font(ANTON, 42)
    tw = d.textlength(text, font=tf) + 88
    tx, ty = (W - tw) / 2, 1074
    d.rounded_rectangle([tx, ty + 6, tx + tw, ty + 74], radius=37, fill=(0, 0, 0, 85))
    d.rounded_rectangle([tx, ty, tx + tw, ty + 68], radius=34, fill=GOLD)
    d.text((W / 2, ty + 33), text, font=tf, fill=INK, anchor="mm")
    tracked(d, (540, 1186), SITE_URL, font(SEMI, 27), rgba(CREAM, 170), 2.6, align="center")
    tracked(d, (540, 1248), "FAN-MADE · UNOFFICIAL · FREE", font(SEMI, 21), rgba(CREAM, 125), 2.4, align="center")
    return frame


# ----------------------------------------------------------------------------
# Caption files
# ----------------------------------------------------------------------------

CAPTION = (
    "The wait is over — Three Lions Quiz is live. ⚽\n\n"
    "45 free, fan-made quizzes on English football:\n"
    "🦁 20 Premier League clubs\n"
    "🏆 24 Championship clubs\n"
    "🏴 1 England quiz\n"
    "1167 questions in total, from Arsenal to Wrexham and from Wembley to the Championship.\n\n"
    "Pick your pace: Warm-up, Starter, Legend or the 30-question Marathon.\n"
    "Play Solo, go head-to-head in a Duel, pass the phone in Multi, or open an Online room with your mates.\n\n"
    "No sign-up. No download. Just pick your club and play free in your browser.\n\n"
    "🔗 Play free — link in bio: threelions-quiz.freebuff.site\n\n"
    "💬 Which club quiz should you try first? Drop it below 👇"
)
HASHTAGS = "#ThreeLionsQuiz #EnglishFootball #PremierLeague #Championship #ThreeLions #FootballQuiz #QuizTime #FootballTrivia #ReelsFootball"
ALT = (
    "Reel cover: the Three Lions Quiz crest on a dark navy background with red and gold glow, above the headline "
    "\"The beautiful game, club by club.\" Three retro quiz posters sit at the bottom, with a gold \"Free · no sign-up\" tag."
)
ALT_FEED = (
    "Feed graphic: the Three Lions Quiz crest above the headline \"The beautiful game, club by club.\" on a dark navy "
    "background, with three retro quiz posters labelled Premier League, Championship and Three Lions, and a gold "
    "\"Play free · link in bio\" button."
)
FIRST_COMMENT = (
    "Tag a mate who thinks they know their club. 😏👇\n"
    "Then tell us: what do you score out of 8 in the Warm-up?"
)
STORY = (
    "Share the launch Reel to Stories with a poll: \"Can you score 8/8 in the Warm-up?\" (Yes / Let's find out), "
    "then add a Link sticker to https://threelions-quiz.freebuff.site/. Pin the Reel to your profile grid."
)
AUDIO = (
    "Big anthemic indie rock or a stadium-style chant from Instagram's licensed audio library. Keep it low if you add a voiceover."
)
HOOK = "The wait is over — Three Lions Quiz is live. 45 free quizzes on English football."


def write_copy_files():
    data = {
        "slug": SLUG,
        "title": "Lancement du site — Three Lions Quiz",
        "club": "Lancement du site",
        "questions": "45 quizzes",
        "reel": f"reels/{SLUG}.mp4",
        "cover": f"covers/{SLUG}.jpg",
        "feed": f"feed/{SLUG}-feed.jpg",
        "link": "https://threelions-quiz.freebuff.site/",
        "caption": CAPTION + "\n\n" + HASHTAGS,
        "caption_body": CAPTION,
        "hashtags": HASHTAGS,
        "alt": ALT,
        "alt_feed": ALT_FEED,
        "first_comment": FIRST_COMMENT,
        "story": STORY,
        "audio": AUDIO,
        "hook": HOOK,
    }
    with open(os.path.join(OUT, "first-post.json"), "w", encoding="utf-8") as fh:
        json.dump(data, fh, ensure_ascii=False, indent=2)
    md = f"""# Premier post Instagram — Reel de lancement du site

**Fichiers :** `reels/{SLUG}.mp4` · couverture `covers/{SLUG}.jpg` · visuel feed `feed/{SLUG}-feed.jpg`
**Format :** 18 s · 1080×1920 (9:16) · 24 fps · H.264 · muet (ajoute la musique dans Instagram)
**Lien :** `https://threelions-quiz.freebuff.site/`

## Description (copier-coller)

```text
{CAPTION}

{HASHTAGS}
```

## Hashtags

`{HASHTAGS}`

## Alt text (couverture du Reel)

{ALT}

## Alt text (visuel feed 4:5)

{ALT_FEED}

## Commentaire à épingler

```text
{FIRST_COMMENT}
```

## Idée de story

{STORY}

## Idée audio

{AUDIO}

## Conseils de publication

- Publie ce Reel en premier, puis épingle-le en haut de ton profil.
- Mets le lien du site dans ta bio avant de publier.
- Utilise une musique tendance de la bibliothèque audio d'Instagram pour aider la découverte.
- Réponds aux commentaires dans les 30 premières minutes et demande le score des abonnés.
"""
    with open(os.path.join(OUT, "first-post.md"), "w", encoding="utf-8") as fh:
        fh.write(md)
    return data


# ----------------------------------------------------------------------------
# Rendering
# ----------------------------------------------------------------------------

def ffmpeg_exe():
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return "ffmpeg"


def make_preview(A):
    os.makedirs(PREVIEW, exist_ok=True)
    picks = [16, 40, 60, 90, 108, 130, 150, 166, 190, 220, 245, 280, 320, 345, 362, 395, 420, 431]
    thumbs = []
    for f in picks:
        im = render_frame(A, f)
        im.save(os.path.join(PREVIEW, f"intro_{f:03d}.jpg"), "JPEG", quality=88)
        thumbs.append((f, im))
    A["feed"].save(os.path.join(PREVIEW, "intro_feed.jpg"), "JPEG", quality=90)
    # contact sheet 6 cols
    cols = 6
    tw, th, gap = 270, 480, 10
    rows = (len(thumbs) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * tw + (cols + 1) * gap, rows * th + (rows + 1) * gap), (17, 16, 22))
    for i, (f, im) in enumerate(thumbs):
        thumb = im.resize((tw, th), Image.LANCZOS)
        x = gap + (i % cols) * (tw + gap)
        y = gap + (i // cols) * (th + gap)
        sheet.paste(thumb, (x, y))
    sheet.save(os.path.join(PREVIEW, "intro-sheet.jpg"), "JPEG", quality=88)
    print("preview frames:", picks)


def render_all(A):
    os.makedirs(REELS, exist_ok=True)
    os.makedirs(COVERS, exist_ok=True)
    os.makedirs(FEED, exist_ok=True)
    mp4 = os.path.join(REELS, SLUG + ".mp4")
    cmd = [
        ffmpeg_exe(), "-y", "-hide_banner", "-loglevel", "error",
        "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS), "-i", "-",
        "-an", "-c:v", "libx264", "-preset", "medium", "-crf", "20",
        "-pix_fmt", "yuv420p", "-profile:v", "high", "-level", "4.1",
        "-movflags", "+faststart", mp4,
    ]
    proc = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    for f in range(TOTAL):
        frame = render_frame(A, f)
        if f == COVER_FRAME:
            frame.save(os.path.join(COVERS, SLUG + ".jpg"), "JPEG", quality=93, optimize=True)
        proc.stdin.write(frame.tobytes())
    proc.stdin.close()
    rc = proc.wait()
    if rc != 0:
        raise RuntimeError(f"ffmpeg failed (exit {rc})")
    A["feed"].save(os.path.join(FEED, SLUG + "-feed.jpg"), "JPEG", quality=92, optimize=True)
    return mp4


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--preview", action="store_true", help="render preview stills only")
    ap.add_argument("--copy-only", action="store_true", help="write caption files only")
    args = ap.parse_args()
    if args.copy_only:
        write_copy_files()
        print("wrote first-post.md, first-post.json")
        return
    t0 = time.time()
    A = build_assets()
    if args.preview:
        make_preview(A)
        print(f"preview done in {time.time() - t0:.1f}s")
        return
    mp4 = render_all(A)
    data = write_copy_files()
    print("reel:", mp4, round(os.path.getsize(mp4) / 1024 / 1024, 2), "MB")
    print("cover:", os.path.join(COVERS, SLUG + ".jpg"))
    print("feed:", os.path.join(FEED, SLUG + "-feed.jpg"))
    print(f"done in {time.time() - t0:.1f}s")


if __name__ == "__main__":
    main()
