"""Shared drawing helpers for Three Lions Quiz Instagram Reels."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter
import os, math, random

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
FONT_DIR = os.path.join(ROOT, "scripts", "instagram", "fonts")
ANTON = os.path.join(FONT_DIR, "Anton-Regular.ttf")
BOLD = os.path.join(FONT_DIR, "BarlowCondensed-Bold.ttf")
SEMI = os.path.join(FONT_DIR, "BarlowCondensed-SemiBold.ttf")
MED = os.path.join(FONT_DIR, "BarlowCondensed-Medium.ttf")
HAND = os.path.join(ROOT, "public", "assets", "fonts", "caveat-600-latin.ttf")
POSTER_DIR = os.path.join(ROOT, "public", "assets", "img", "quizzes")
CREST = os.path.join(ROOT, "public", "assets", "img", "crest-logo.jpg")

W, H, FPS = 1080, 1920, 24
CREAM = (244, 237, 222)
INK = (23, 19, 14)
GREEN = (27, 138, 74)
GREEN_DARK = (17, 96, 50)


def font(path, size):
    return ImageFont.truetype(path, size)


def hx(s):
    s = s.lstrip("#")
    return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))


def mix(a, b, t):
    return tuple(round(a[i] * (1 - t) + b[i] * t) for i in range(3))


def rgba(c, a=255):
    return (c[0], c[1], c[2], a)


def ease_out(t):
    t = max(0.0, min(1.0, t))
    return 1 - (1 - t) ** 3


def ease_back(t):
    t = max(0.0, min(1.0, t))
    c1, c3 = 1.70158, 2.70158
    return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2


def ease_io(t):
    t = max(0.0, min(1.0, t))
    return 3 * t * t - 2 * t * t * t


def text_w(d, text, f):
    return d.textlength(text, font=f)


def tracked(d, xy, text, f, fill, tracking=0, align="left"):
    """Draw letter-spaced text. xy is the top-left (or top-center/right by align)."""
    widths = [d.textlength(ch, font=f) for ch in text]
    total = sum(widths) + tracking * max(0, len(text) - 1)
    x, y = xy
    if align == "center":
        x -= total / 2
    elif align == "right":
        x -= total
    for ch, w in zip(text, widths):
        d.text((x, y), ch, font=f, fill=fill)
        x += w + tracking
    return total


def wrap(d, text, f, maxw):
    words = text.split()
    lines, cur = [], ""
    for w in words:
        test = (cur + " " + w).strip()
        if not cur or d.textlength(test, font=f) <= maxw:
            cur = test
        else:
            lines.append(cur)
            cur = w
    if cur:
        lines.append(cur)
    out = []
    for ln in lines:
        if d.textlength(ln, font=f) <= maxw:
            out.append(ln)
            continue
        # hard-break a single very long word
        chunk = ""
        for ch in ln:
            if d.textlength(chunk + ch, font=f) <= maxw:
                chunk += ch
            else:
                out.append(chunk)
                chunk = ch
        if chunk:
            out.append(chunk)
    return out


def fit_text(d, text, font_path, maxw, maxh, maxsize, minsize, ratio=1.03, max_lines=99):
    """Pick the largest font size that fits wrapped text inside the box."""
    size = maxsize
    while size > minsize:
        f = font(font_path, size)
        lines = wrap(d, text, f, maxw)
        lh = round(size * ratio)
        if len(lines) <= max_lines and len(lines) * lh <= maxh and all(d.textlength(l, font=f) <= maxw for l in lines):
            return f, lines, lh, size
        size -= 2
    f = font(font_path, minsize)
    lines = wrap(d, text, f, maxw)[:max_lines]
    return f, lines, round(minsize * ratio), minsize


def draw_lines(d, lines, f, x, y, fill, lh, align="left", anchor_w=0):
    for ln in lines:
        if align == "center":
            d.text((x + anchor_w / 2, y), ln, font=f, fill=fill, anchor="ma")
        else:
            d.text((x, y), ln, font=f, fill=fill)
        y += lh
    return y


def rounded_mask(size, radius):
    m = Image.new("L", size, 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, size[0] - 1, size[1] - 1], radius=radius, fill=255)
    return m


def shadow_sprite(content, pad=70, blur=28, opacity=150, offset=(0, 18)):
    """Add a soft dark shadow behind an RGBA sprite."""
    w, h = content.size
    out = Image.new("RGBA", (w + pad * 2, h + pad * 2), (0, 0, 0, 0))
    sh = Image.new("RGBA", out.size, (0, 0, 0, 0))
    mask = content.split()[3]
    sh_layer = Image.new("RGBA", out.size, (0, 0, 0, 0))
    sh_layer.paste((8, 6, 10, opacity), (pad + offset[0], pad + offset[1]), mask)
    sh = sh_layer.filter(ImageFilter.GaussianBlur(blur))
    out.alpha_composite(sh)
    out.alpha_composite(content, (pad, pad))
    return out


def load_poster(slug, width=940, angle=0.0, radius=30):
    im = Image.open(os.path.join(POSTER_DIR, slug + ".jpg")).convert("RGB")
    h = round(width * im.height / im.width)
    im = im.resize((width, h), Image.LANCZOS)
    card = im.convert("RGBA")
    card.putalpha(rounded_mask((width, h), radius))
    if angle:
        card = card.rotate(angle, resample=Image.BICUBIC, expand=True)
    return card


def sticker_sprite(text, bg, fg, fsize=46, angle=-7, pad_x=34, pad_y=18):
    tmp = Image.new("RGBA", (10, 10))
    td = ImageDraw.Draw(tmp)
    f = font(ANTON, fsize)
    tw = td.textlength(text, font=f)
    w, h = int(tw + pad_x * 2), int(fsize * 1.38 + pad_y * 2)
    im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle([0, 0, w - 1, h - 1], radius=18, fill=bg, outline=rgba(INK), width=5)
    d.text((w / 2, h / 2 + 2), text, font=f, fill=fg, anchor="mm")
    return im.rotate(angle, resample=Image.BICUBIC, expand=True)


def make_bg(deep, primary, accent, seed=1):
    """Club-coloured vertical background with subtle retro texture."""
    rnd = random.Random(seed)
    top = mix(deep, primary, 0.30)
    bot = mix(deep, (4, 4, 8), 0.55)
    bg = Image.new("RGB", (W, H))
    for y in range(H):
        t = y / (H - 1)
        bg.paste(mix(top, bot, t), (0, y, W, y + 1))
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    # diagonal stripes
    for i in range(-H, W + H, 120):
        d.polygon([(i, 0), (i + 54, 0), (i + 54 - H, H), (i - H, H)], fill=rgba(primary, 16))
    # halftone dots top-right
    for gy in range(0, 420, 26):
        for gx in range(620, W, 26):
            r = 2.5 * (1 - abs(gx - 850) / 500)
            if r > 0.5:
                d.ellipse([gx - r, gy - r, gx + r, gy + r], fill=rgba(CREAM, 28))
    # glow blobs
    glow = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    gd = ImageDraw.Draw(glow)
    gd.ellipse([520, -260, 1380, 560], fill=rgba(primary, 110))
    gd.ellipse([-360, 1280, 480, 2140], fill=rgba(accent, 42))
    glow = glow.filter(ImageFilter.GaussianBlur(150))
    ov.alpha_composite(glow)
    # fine grain
    noise = Image.effect_noise((W // 2, H // 2), 22).convert("L").resize((W, H), Image.BILINEAR)
    nlayer = Image.merge("RGBA", (noise, noise, noise, Image.new("L", (W, H), 16)))
    ov.alpha_composite(nlayer)
    bg = Image.alpha_composite(bg.convert("RGBA"), ov).convert("RGB")
    return bg


def crest_sprite(size=86, radius=20):
    im = Image.open(CREST).convert("RGB").resize((size, size), Image.LANCZOS)
    out = im.convert("RGBA")
    out.putalpha(rounded_mask((size, size), radius))
    return out


def topbar_sprite(accent):
    """Static brand header (transparent, full width)."""
    w, h = W, 250
    ov = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    crest = crest_sprite(78, 18)
    ov.alpha_composite(crest, (64, 96))
    d.text((166, 88), "THREE LIONS QUIZ", font=font(ANTON, 40), fill=rgba(CREAM))
    tracked(d, (168, 142), "THE ENGLAND FOOTBALL QUIZ", font(SEMI, 21), rgba(CREAM, 205), 2.6)
    tracked(d, (1016, 102), "PREMIER LEAGUE", font(BOLD, 24), rgba(accent), 3.0, align="right")
    tracked(d, (1016, 142), "FAN-MADE QUIZ", font(SEMI, 20), rgba(CREAM, 185), 2.6, align="right")
    return ov


def draw_progress(frame, frame_idx, total, accent, cream=CREAM):
    d = ImageDraw.Draw(frame, "RGBA")
    x0, x1, y = 64, 1016, 214
    d.rounded_rectangle([x0, y, x1, y + 5], radius=3, fill=rgba(cream, 55))
    p = max(0.0, min(1.0, frame_idx / max(1, total - 1)))
    xe = x0 + (x1 - x0) * p
    if xe > x0 + 6:
        d.rounded_rectangle([x0, y, xe, y + 5], radius=3, fill=accent)
        d.ellipse([xe - 7, y - 4.5, xe + 7, y + 9.5], fill=rgba(CREAM))


def pill(d, xy, text, f, bg, fg, pad_x=24, pad_y=10, radius=None, outline=None, width=3, tracking=0):
    tw = sum(d.textlength(c, font=f) for c in text) + tracking * max(0, len(text) - 1)
    bbox = f.getbbox(text)
    th = bbox[3] - bbox[1]
    w, h = int(tw + pad_x * 2), int(th + pad_y * 2 + 4)
    x, y = xy
    r = radius if radius is not None else h // 2
    d.rounded_rectangle([x, y, x + w, y + h], radius=r, fill=bg, outline=outline, width=width)
    if tracking:
        tracked(d, (x + pad_x, y + pad_y - bbox[1] + 2), text, f, fg, tracking)
    else:
        d.text((x + pad_x, y + pad_y - bbox[1] + 2), text, font=f, fill=fg)
    return w, h


def draw_cta_button(frame, x, y, w, h, text, bg, fg, accent):
    """Rounded call-to-action button with slight bottom shadow."""
    d = ImageDraw.Draw(frame, "RGBA")
    d.rounded_rectangle([x, y + 10, x + w, y + h + 10], radius=h // 2, fill=(0, 0, 0, 90))
    d.rounded_rectangle([x, y, x + w, y + h], radius=h // 2, fill=bg)
    d.rounded_rectangle([x + 6, y + 6, x + w - 6, y + h - 6], radius=h // 2 - 6, outline=rgba(fg, 70), width=2)
    d.text((x + w / 2, y + h / 2 - 3), text, font=font(ANTON, 76), fill=fg, anchor="mm")
