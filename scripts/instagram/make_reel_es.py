"""Generate a Spanish Instagram Reel, cover, feed card and caption for a quiz.

Usage:
  python3 scripts/instagram/make_reel_es.py                 # Manchester City, full Reel
  python3 scripts/instagram/make_reel_es.py --preview       # stills, cover, feed, caption only
  python3 scripts/instagram/make_reel_es.py --slug manchester-city
"""
import argparse
import json
import os
import subprocess
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from reelkit import *  # noqa: E402,F401

ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, "social", "instagram", "es")
REELS = os.path.join(OUT, "reels")
COVERS = os.path.join(OUT, "covers")
FEED = os.path.join(OUT, "feed")
CAPTIONS = os.path.join(OUT, "captions")
PREVIEW = os.path.join(OUT, "_preview")

TOTAL = 336  # 14 seconds at 24 fps
BOUNDS = [0, 62, 146, 272, 336]
COVER_FRAME = 58
SITE_URL = "football-quizz-threelions.freebuff.site"
DEFAULT_SLUG = "manchester-city"

# Easy question chosen for the Reel (index inside the easy-question list).
SAMPLE_IDX_ES = {"manchester-city": 8}  # first Champions League title (2023)

# Short reel version of the explanation, so it stays readable in 2.5 seconds.
FACT_OVERRIDE = {
    "manchester-city": "El 10 de junio de 2023, el City venció 1-0 al Inter en Estambul y ganó su primera Champions League. Esa temporada completó el triplete.",
}

HASHTAGS = {
    "manchester-city": "#ManchesterCity #ManCity #MCFC #PremierLeague #QuizDeFutbol #Futbol #Trivia #ThreeLionsQuiz #ChampionsLeague",
}

SHEET_PICKS = [58, 100, 130, 175, 190, 232, 295, 315, 335]
STILL_PICKS = [100, 130, 175, 190, 232, 295, 315, 335]


def ensure_dirs():
    for p in (REELS, COVERS, FEED, CAPTIONS, PREVIEW):
        os.makedirs(p, exist_ok=True)


def ffmpeg_exe():
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return "ffmpeg"


def fit_tracked(d, text, font_path, maxw, maxsize, minsize, tracking):
    """Largest font size whose letter-spaced text fits in maxw."""
    size = maxsize
    while size > minsize:
        f = font(font_path, size)
        tw = sum(d.textlength(ch, font=f) for ch in text) + tracking * max(0, len(text) - 1)
        if tw <= maxw:
            return f
        size -= 1
    return font(font_path, minsize)


def topbar_sprite_es(accent):
    """Spanish brand header (transparent, full width)."""
    w, h = W, 250
    ov = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    crest = crest_sprite(78, 18)
    ov.alpha_composite(crest, (64, 96))
    d.text((166, 88), "THREE LIONS QUIZ", font=font(ANTON, 40), fill=rgba(CREAM))
    tracked(d, (168, 142), "EL QUIZ DE FÚTBOL DE INGLATERRA", font(SEMI, 19), rgba(CREAM, 205), 2.2)
    tracked(d, (1016, 102), "PREMIER LEAGUE", font(BOLD, 24), rgba(accent), 3.0, align="right")
    tracked(d, (1016, 142), "HECHO POR AFICIONADOS", font(SEMI, 19), rgba(CREAM, 185), 2.2, align="right")
    return ov


def load_data(slug):
    with open(os.path.join(ROOT, "scripts", "instagram", "pl.json"), encoding="utf-8") as fh:
        club = next(c for c in json.load(fh) if c["slug"] == slug)
    with open(os.path.join(ROOT, "scripts", "es-meta", slug + ".json"), encoding="utf-8") as fh:
        meta = json.load(fh)
    with open(os.path.join(ROOT, "public", "assets", "data", "es", slug + ".json"), encoding="utf-8") as fh:
        bank = json.load(fh)
    return club, meta, bank


def build_assets(slug):
    club, meta, bank = load_data(slug)
    cols = club["colors"]
    P, Dp, Ac, Hi, On = hx(cols["primary"]), hx(cols["deep"]), hx(cols["accent"]), hx(cols["hi"]), hx(cols["on"])

    qs = bank["questions"]
    count = len(qs)
    easy = [q for q in qs if q["level"] == 1]
    idx = SAMPLE_IDX_ES.get(slug, 0)
    if idx >= len(easy) or easy[idx]["level"] != 1:
        raise RuntimeError(f"Easy question index {idx} is invalid for {slug}")
    q = easy[idx]
    td = ImageDraw.Draw(Image.new("RGB", (10, 10)))

    bg = make_bg(Dp, P, Ac, seed=sum(ord(ch) for ch in slug))
    bg4 = Image.blend(bg, Image.new("RGB", (W, H), (6, 5, 10)), 0.36)

    nav = meta["navLabel"].upper()
    hook_f, hook_lines, hook_lh, _ = fit_text(td, nav + "?", ANTON, 940, 242, 176, 92, ratio=0.98, max_lines=2)
    poster_top = 850 if len(hook_lines) == 1 else 878

    poster1 = shadow_sprite(load_poster(slug, 930, 2.2), pad=70)
    poster2 = shadow_sprite(load_poster(slug, 770, -2.2), pad=60)
    poster_feed = shadow_sprite(load_poster(slug, 700, 2.2), pad=55)

    sticker = sticker_sprite(f"{count} PREGUNTAS", Ac, INK, fsize=46, angle=-7)

    # --- Scene 3 card ---
    card_w, card_h = 984, 1390
    card_base = Image.new("RGBA", (card_w, card_h), (0, 0, 0, 0))
    card_base.paste(CREAM + (255,), (0, 0), rounded_mask((card_w, card_h), 46))
    card = shadow_sprite(card_base, pad=54, blur=24, opacity=175, offset=(0, 16))

    q_f, q_lines, q_lh, q_size = fit_text(td, q["q"], BOLD, 860, 440, 78, 44, ratio=1.02, max_lines=4)
    opt_layout = [fit_text(td, o, SEMI, 690, 72, 46, 28, ratio=1.0, max_lines=2) for o in q["options"]]

    fact = FACT_OVERRIDE.get(slug, q["fact"].strip())
    if len(fact) > 240:
        fact = fact[:237].rsplit(" ", 1)[0] + "…"
    fact_f, fact_lines, fact_lh, fact_size = fit_text(td, fact, MED, 790, 112, 33, 21, ratio=1.06, max_lines=4)

    url = f"{SITE_URL}/es/quiz/{slug}/"
    url_f, url_lines, url_lh, _ = fit_text(td, url, SEMI, 860, 60, 36, 22, ratio=1.0, max_lines=1)
    url_text = url_lines[0]
    url_w = td.textlength(url_text, font=url_f)

    chip_specs = [(f"{count} PREGUNTAS", SEMI, 27, 1.8), ("3 NIVELES", SEMI, 27, 1.8), ("SIN REGISTRO", SEMI, 27, 1.8)]
    chips = []
    widths = []
    for text, fp, fs, tr in chip_specs:
        cf = font(fp, fs)
        cw = sum(td.textlength(ch, font=cf) for ch in text) + tr * (len(text) - 1) + 52
        widths.append(cw)
    total_w = sum(widths) + 16 * (len(widths) - 1)
    cx = 540 - total_w / 2
    for (text, fp, fs, tr), cw in zip(chip_specs, widths):
        chips.append((cx, cw, text, font(fp, fs)))
        cx += cw + 16

    scrib = meta.get("scribble", "")
    scr_f, scr_lines, scr_lh, _ = fit_text(td, scrib, HAND, 900, 140, 82, 46, ratio=1.08, max_lines=2)

    A = {
        "club": club, "meta": meta, "slug": slug, "count": count, "nav": nav,
        "primary": P, "deep": Dp, "accent": Ac, "hi": Hi, "on": On,
        "bg": bg, "bg4": bg4, "topbar": topbar_sprite_es(Ac),
        "poster1": poster1, "poster_top": poster_top, "poster2": poster2, "poster2_y": 530,
        "poster_feed": poster_feed, "sticker": sticker,
        "sticker_x": 1020 - sticker.width, "sticker_y": poster_top - 28,
        "hook_f": hook_f, "hook_lines": hook_lines, "hook_lh": hook_lh,
        "card": card, "card_w": card_w, "card_h": card_h,
        "q": q, "answer": q["answer"], "opts": q["options"],
        "q_f": q_f, "q_lines": q_lines, "q_lh": q_lh,
        "opt_layout": opt_layout, "opt_h": 102, "opt_y": [230 + 665 + i * (102 + 16) for i in range(4)],
        "fact": fact, "fact_f": fact_f, "fact_lines": fact_lines, "fact_lh": fact_lh, "fact_y": 230 + 1155,
        "url": url_text, "url_f": url_f, "url_w": url_w,
        "chips": chips, "scrib_f": scr_f, "scr_lines": scr_lines, "scr_lh": scr_lh,
        "fact_size": fact_size, "q_size": q_size,
    }
    return A


def draw_scene1(frame, A, t):
    d = ImageDraw.Draw(frame, "RGBA")
    ex = 70 - (1 - ease_out(t / 0.35)) * 40
    tracked(d, (ex, 266), "QUIZ DE LA PREMIER LEAGUE", font(BOLD, 30), rgba(A["accent"]), 3.2)

    f1 = font(ANTON, 144)
    p1 = ease_out((t - 0.04) / 0.38)
    p2 = ease_out((t - 0.11) / 0.38)
    d.text((70 - (1 - p1) * 70, 318), "¿CREES QUE", font=f1, fill=CREAM)
    d.text((70 - (1 - p2) * 70, 460), "CONOCES", font=f1, fill=CREAM)

    y_club = 602
    for i, ln in enumerate(A["hook_lines"]):
        p = ease_out((t - 0.2 - i * 0.07) / 0.4)
        d.text((70 - (1 - p) * 70, y_club + i * A["hook_lh"]), ln, font=A["hook_f"], fill=A["accent"])

    p = ease_out((t - 0.36) / 0.58)
    bob = math.sin(t * 2.1) * 4 if p >= 1 else 0
    y_paste = A["poster_top"] - 70 + (1 - p) * 1180 + bob
    frame.paste(A["poster1"], ((W - A["poster1"].width) // 2, int(y_paste)), A["poster1"])

    sp = ease_out((t - 0.95) / 0.34)
    if sp > 0:
        sx = A["sticker_x"] + (1 - sp) * 460
        sy = A["sticker_y"] + bob
        frame.paste(A["sticker"], (int(sx), int(sy)), A["sticker"])


def draw_scene2(frame, A, t):
    d = ImageDraw.Draw(frame, "RGBA")
    td = ImageDraw.Draw(Image.new("RGB", (10, 10)))
    eyebrow = A["meta"]["cardTitle"].upper()
    ef = fit_tracked(td, eyebrow, BOLD, 940, 29, 22, 2.8)
    tracked(d, (W / 2, 258), eyebrow, ef, rgba(A["accent"]), 2.8, align="center")

    d.text((70, 312), "DE FÁCIL", font=font(ANTON, 130), fill=CREAM)
    d.text((70, 436), "A EXPERTO.", font=font(ANTON, 130), fill=A["accent"])

    p = ease_out(t / 0.62)
    bob = math.sin(t * 2.0) * 4 if p >= 1 else 0
    px = (W - A["poster2"].width) // 2 + int((1 - p) * 640)
    py = int(A["poster2_y"] + bob)
    frame.paste(A["poster2"], (px, py), A["poster2"])

    # Club honours ribbon
    if t >= 0.78:
        rp = ease_out((t - 0.78) / 0.3)
        stamp = A["meta"].get("posterStamp", "").upper()
        if stamp:
            rf = font(BOLD, 31)
            tr = 2.0
            tw = sum(d.textlength(ch, font=rf) for ch in stamp) + tr * (len(stamp) - 1) + 64
            rx = (W - tw) / 2
            ry = 1204 + int((1 - rp) * 30)
            d.rounded_rectangle([rx, ry, rx + tw, ry + 56], radius=28, fill=A["accent"])
            tracked(d, (W / 2, ry + 14), stamp, rf, INK, tr, align="center")

    # Stats: 53 preguntas / 3 niveles / 4 modos de juego
    labels = ["PREGUNTAS", "NIVELES", "MODOS DE JUEGO"]
    values = [A["count"], 3, 4]
    centers = [230, 540, 850]
    for i in range(3):
        st = 0.5 + i * 0.16
        if t < st:
            continue
        p = ease_out((t - st) / 0.35)
        yoff = int((1 - p) * 42)
        if i == 0:
            shown = str(int(round(values[i] * min(1.0, (t - st) / 0.55))))
        else:
            shown = str(values[i])
        d.text((centers[i], 1298 + yoff), shown, font=font(ANTON, 102), fill=CREAM, anchor="ma")
        tracked(d, (centers[i], 1408 + yoff), labels[i], font(SEMI, 24), rgba(CREAM, 205), 2.4, align="center")
    if t >= 0.62:
        d.line([(385, 1316), (385, 1436)], fill=rgba(CREAM, 55), width=2)
        d.line([(695, 1316), (695, 1436)], fill=rgba(CREAM, 55), width=2)

    # Game modes pill
    if t >= 1.05:
        mp = ease_out((t - 1.05) / 0.32)
        modes = "SOLO · DUELO · MULTI · EN LÍNEA"
        mf = font(SEMI, 29)
        tr = 2.2
        tw = sum(d.textlength(ch, font=mf) for ch in modes) + tr * (len(modes) - 1) + 68
        mx = (W - tw) / 2
        my = 1490 + int((1 - mp) * 28)
        d.rounded_rectangle([mx, my, mx + tw, my + 58], radius=29, fill=(0, 0, 0, 80), outline=rgba(A["accent"], 230), width=2)
        tracked(d, (W / 2, my + 15), modes, mf, CREAM, tr, align="center")


def draw_scene3(frame, A, t):
    d = ImageDraw.Draw(frame, "RGBA")
    card_x, card_y = 48, 230
    frame.paste(A["card"], (card_x - 54, card_y - 54), A["card"])

    pw, _ = pill(d, (card_x + 56, card_y + 54), "HORA DEL QUIZ", font(BOLD, 29), A["primary"], A["on"], pad_x=24, pad_y=11, tracking=1.8)
    # Draw the star as a polygon: Barlow Condensed has no star glyph.
    sx0 = card_x + 56 + pw + 18
    star = []
    for k in range(10):
        ang = -math.pi / 2 + k * math.pi / 5
        rr = 14 if k % 2 == 0 else 6.2
        star.append((sx0 + 14 + rr * math.cos(ang), card_y + 86 + rr * math.sin(ang)))
    d.polygon(star, fill=A["primary"])
    d.text((sx0 + 36, card_y + 67), "FÁCIL", font=font(BOLD, 30), fill=INK)
    tracked(d, (card_x + 56, card_y + 144), "PREGUNTA 1", font(SEMI, 22), rgba(INK, 130), 2.4)

    cx, cy, r = card_x + A["card_w"] - 102, card_y + 86, 35
    revealed = t >= 3.0
    if revealed:
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=GREEN)
        d.line([(cx - 13, cy + 1), (cx - 4, cy + 10), (cx + 15, cy - 10)], fill=CREAM, width=8, joint="curve")
    else:
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=A["accent"])
        label = "YA" if t < 0.85 else ("3" if t < 1.55 else ("2" if t < 2.25 else "1"))
        d.text((cx, cy - 2), label, font=font(ANTON, 34 if label == "YA" else 42), fill=INK, anchor="mm")

    qoff = int((1 - ease_out((t - 0.03) / 0.28)) * 42) if t < 0.32 else 0
    qh = len(A["q_lines"]) * A["q_lh"]
    qy = card_y + 195 + (450 - qh) // 2
    draw_lines(d, A["q_lines"], A["q_f"], card_x + 56 + qoff, qy, INK, A["q_lh"])

    ox, ow, oh = card_x + 56, A["card_w"] - 112, A["opt_h"]
    for i in range(4):
        st = 0.55 + i * 0.11
        if t < st:
            continue
        p = ease_out((t - st) / 0.27)
        oy = A["opt_y"][i] + int((1 - p) * 58)
        correct = i == A["answer"]
        if revealed and correct:
            fill, outline, tcol, badge_bg, badge_fg = GREEN, GREEN_DARK, (255, 255, 255), CREAM, GREEN_DARK
        elif revealed:
            fill, outline, tcol, badge_bg, badge_fg = (233, 223, 204), (233, 223, 204), (139, 129, 114), (211, 198, 174), (139, 129, 114)
        else:
            fill, outline, tcol, badge_bg, badge_fg = (251, 246, 234), (217, 204, 179), INK, INK, CREAM
        d.rounded_rectangle([ox, oy, ox + ow, oy + oh], radius=24, fill=fill, outline=outline, width=3)
        bx, by = ox + 52, oy + oh // 2
        d.ellipse([bx - 27, by - 27, bx + 27, by + 27], fill=badge_bg)
        d.text((bx, by - 1), chr(65 + i), font=font(ANTON, 30), fill=badge_fg, anchor="mm")
        of, olines, olh, _ = A["opt_layout"][i]
        th = len(olines) * olh
        draw_lines(d, olines, of, ox + 100, oy + (oh - th) // 2 - 1, tcol, olh)
        if revealed and correct:
            kx = ox + ow - 48
            d.ellipse([kx - 22, by - 22, kx + 22, by + 22], fill=CREAM)
            d.line([(kx - 10, by + 1), (kx - 3, by + 8), (kx + 11, by - 8)], fill=GREEN_DARK, width=6, joint="curve")

    if t >= 3.22:
        p = ease_out((t - 3.22) / 0.3)
        fy = A["fact_y"] + int((1 - p) * 36)
        fx, fw, fh = card_x + 56, A["card_w"] - 112, 180
        d.rounded_rectangle([fx, fy, fx + fw, fy + fh], radius=24, fill=(236, 225, 200))
        d.rounded_rectangle([fx + 22, fy + 28, fx + 29, fy + fh - 28], radius=4, fill=A["primary"])
        tracked(d, (fx + 48, fy + 22), "¿SABÍAS QUE?", font(BOLD, 23), rgba(INK, 170), 2.4)
        draw_lines(d, A["fact_lines"], A["fact_f"], fx + 48, fy + 58, INK, A["fact_lh"])


def draw_scene4(frame, A, t):
    d = ImageDraw.Draw(frame, "RGBA")
    td = ImageDraw.Draw(Image.new("RGB", (10, 10)))
    eyebrow = f"EL QUIZ DEL {A['meta']['badge'].upper()}"
    ef = fit_tracked(td, eyebrow, BOLD, 940, 30, 22, 3.2)
    tracked(d, (W / 2, 300), eyebrow, ef, rgba(A["accent"]), 3.2, align="center")

    # TU TURNO.
    fy = font(ANTON, 172)
    w1 = d.textlength("TU ", font=fy)
    w2 = d.textlength("TURNO.", font=fy)
    x = 540 - (w1 + w2) / 2
    y = 354 + int((1 - ease_out(t / 0.35)) * 42)
    d.text((x, y), "TU ", font=fy, fill=CREAM)
    d.text((x + w1, y), "TURNO.", font=fy, fill=A["accent"])

    sub = "¿Puedes hacer 8/8 en el Calentamiento?"
    fsub = font(SEMI, 46)
    if d.textlength(sub, font=fsub) > 940:
        fsub = font(SEMI, 40)
    d.text((540, 584 + int((1 - ease_out((t - 0.08) / 0.35)) * 26)), sub, font=fsub, fill=rgba(CREAM, 235), anchor="ma")

    if t >= 0.15:
        bp = ease_out((t - 0.15) / 0.38)
        by = 726 + int((1 - bp) * 85)
        draw_cta_button(frame, 230, by, 620, 132, "JUEGA GRATIS →", A["accent"], INK, A["hi"])

    if t >= 0.35:
        lp = ease_out((t - 0.35) / 0.3)
        tracked(d, (540, 918 + int((1 - lp) * 25)), "ENLACE EN BIO", font(BOLD, 36), rgba(A["accent"]), 5.0, align="center")

    if t >= 0.45:
        up = ease_out((t - 0.45) / 0.3)
        uy = 990 + int((1 - up) * 25)
        uw = A["url_w"] + 68
        ux = 540 - uw / 2
        d.rounded_rectangle([ux, uy, ux + uw, uy + 74], radius=37, fill=(0, 0, 0, 95), outline=rgba(CREAM, 70), width=2)
        d.text((540, uy + 35), A["url"], font=A["url_f"], fill=CREAM, anchor="mm")

    if t >= 0.6:
        for i, (cx, cw, text, cf) in enumerate(A["chips"]):
            cy = 1110 + int((1 - ease_out((t - 0.6 - i * 0.06) / 0.3)) * 26)
            d.rounded_rectangle([cx, cy, cx + cw, cy + 56], radius=28, fill=rgba(CREAM, 22), outline=rgba(CREAM, 80), width=2)
            tracked(d, (cx + cw / 2, cy + 15), text, cf, CREAM, 1.8, align="center")

    # Club scribble
    if t >= 0.78:
        p = ease_out((t - 0.78) / 0.3)
        sy = 1216 + int((1 - p) * 26)
        for i, ln in enumerate(A["scr_lines"]):
            d.text((540, sy + i * A["scr_lh"]), ln, font=A["scrib_f"], fill=A["accent"], anchor="ma")

    # Brand lockup
    cred = crest_sprite(92, 22)
    brand = "THREE LIONS QUIZ"
    fbrand = font(ANTON, 40)
    tag = "EL QUIZ DE FÚTBOL DE INGLATERRA"
    ftag = font(SEMI, 20)
    tag_tr = 2.4
    tw_brand = d.textlength(brand, font=fbrand)
    tw_tag = sum(d.textlength(ch, font=ftag) for ch in tag) + tag_tr * (len(tag) - 1)
    lock_w = 114 + max(tw_brand, tw_tag)
    bx = 540 - lock_w / 2
    cy0 = 1378 + int((1 - ease_out((t - 0.25) / 0.35)) * 24)
    frame.paste(cred, (int(bx), int(cy0)), cred)
    d.text((bx + 114, cy0 - 2), brand, font=fbrand, fill=CREAM)
    tracked(d, (bx + 116, cy0 + 50), tag, ftag, rgba(CREAM, 190), tag_tr)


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
    else:
        frame = A["bg4"].copy()
        draw_scene4(frame, A, (f - BOUNDS[3]) / FPS)
    frame.paste(A["topbar"], (0, 0), A["topbar"])
    draw_progress(frame, f, TOTAL, A["accent"])
    return frame


def render_feed(A):
    """Static 1080x1350 feed graphic in Spanish."""
    wf, hf = W, 1350
    frame = A["bg"].crop((0, 260, W, 260 + hf)).copy()
    d = ImageDraw.Draw(frame, "RGBA")
    td = ImageDraw.Draw(Image.new("RGB", (10, 10)))

    crest = crest_sprite(70, 16)
    frame.paste(crest, (58, 56), crest)
    d.text((146, 48), "THREE LIONS QUIZ", font=font(ANTON, 36), fill=CREAM)
    tracked(d, (148, 94), "EL QUIZ DE FÚTBOL DE INGLATERRA", font(SEMI, 18), rgba(CREAM, 200), 2.0)
    tracked(d, (1022, 64), "PREMIER LEAGUE", font(BOLD, 22), rgba(A["accent"]), 2.8, align="right")

    eyebrow = A["meta"]["cardTitle"].upper()
    ef = fit_tracked(td, eyebrow, BOLD, 940, 28, 21, 2.8)
    tracked(d, (W / 2, 164), eyebrow, ef, rgba(A["accent"]), 2.8, align="center")

    f_hook = font(ANTON, 98)
    d.text((70, 208), "¿CREES QUE", font=f_hook, fill=CREAM)
    d.text((70, 306), "CONOCES", font=f_hook, fill=CREAM)
    cf, cl, clh, _ = fit_text(td, A["nav"] + "?", ANTON, 900, 150, 124, 76, ratio=0.98, max_lines=1)
    for i, ln in enumerate(cl):
        d.text((70, 410 + i * clh), ln, font=cf, fill=A["accent"])

    pf = A["poster_feed"]
    ptop = 600
    frame.paste(pf, ((W - pf.width) // 2, ptop - 55), pf)
    frame.paste(A["sticker"], (1022 - A["sticker"].width, ptop - 26), A["sticker"])

    text = "JUEGA GRATIS · ENLACE EN BIO"
    tf = font(ANTON, 40)
    tw_text = d.textlength(text, font=tf)
    if tw_text + 84 > 980:
        tf = font(ANTON, 35)
        tw_text = d.textlength(text, font=tf)
    tw = tw_text + 84
    tx, ty = (W - tw) / 2, 1210
    d.rounded_rectangle([tx, ty, tx + tw, ty + 68], radius=34, fill=A["accent"], outline=rgba(INK), width=4)
    d.text((W / 2, ty + 33), text, font=tf, fill=INK, anchor="mm")
    return frame


def write_caption(A):
    slug = A["slug"]
    meta = A["meta"]
    url = f"https://{SITE_URL}/es/quiz/{slug}/"
    hashtags = HASHTAGS.get(slug, "#PremierLeague #QuizDeFutbol #Futbol #Trivia #ThreeLionsQuiz")
    caption = f"""¿Crees que conoces al {meta['badge']}? 🩵

{meta['shortLead']}

¿Puedes hacer 8/8 en el Calentamiento? Juega gratis y sin registro: enlace en bio. Cuatro formatos y cuatro modos: solo, duelo, multi o en línea.

¿Cuántas acertaste? Cuéntanoslo en los comentarios. 👇

{hashtags}
"""
    alt = (
        f"Portada del reel en español: «¿Crees que conoces al {meta['navLabel']}?» sobre el póster retro "
        f"del {meta['badge']}, con la etiqueta «{A['count']} preguntas»."
    )
    md = f"""# {meta['badge']} — Reel en español

- **Vídeo:** `../reels/{slug}.mp4` — 14 s, 1080×1920, 24 fps, H.264, sin audio.
- **Portada:** `../covers/{slug}.jpg` — 1080×1920.
- **Publicación 4:5:** `../feed/{slug}-feed.jpg` — 1080×1350.
- **URL del quiz:** {url}
- **Pregunta del reel:** {A['q']['q']} (nivel fácil, {A['q']['theme']}).

## Texto para copiar

{caption}
## Primer comentario (fijado)

¿Cityzens o aficionados del United? Etiqueta a un amigo del City y retalo a un duelo. 🩵

## Texto alternativo de la portada

{alt}

## Historia

- Comparte el reel en tu historia con la encuesta: «¿8/8 en el Calentamiento?» Sí / No.
- Añade el sticker de enlace a {url}.

## Audio

El MP4 no lleva pista de audio. Añade música en la app de Instagram desde su biblioteca con licencia (por ejemplo, una pista épica o «Blue Moon» si está disponible en tu región).
"""
    path = os.path.join(CAPTIONS, slug + ".md")
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(md)
    return path


def make_stills(A):
    slug = A["slug"]
    picks = sorted(set(SHEET_PICKS + STILL_PICKS + [COVER_FRAME]))
    frames = {}
    for f in picks:
        im = render_frame(A, f)
        frames[f] = im
        if f == COVER_FRAME:
            im.save(os.path.join(COVERS, slug + ".jpg"), "JPEG", quality=92, optimize=True)
        if f != COVER_FRAME:
            im.save(os.path.join(PREVIEW, f"frame_{f:03d}.jpg"), "JPEG", quality=90, optimize=True)

    # 3x3 contact sheet for quick review
    tw, th, gap = 340, 604, 10
    sheet = Image.new("RGB", (3 * tw + 4 * gap, 3 * th + 4 * gap), (14, 18, 24))
    for i, f in enumerate(SHEET_PICKS):
        tile = frames[f].resize((tw, th), Image.LANCZOS)
        x = gap + (i % 3) * (tw + gap)
        y = gap + (i // 3) * (th + gap)
        sheet.paste(tile, (x, y))
    sheet.save(os.path.join(PREVIEW, slug + "-sheet.jpg"), "JPEG", quality=90, optimize=True)

    render_feed(A).save(os.path.join(FEED, slug + "-feed.jpg"), "JPEG", quality=92, optimize=True)
    render_feed(A).save(os.path.join(PREVIEW, slug + "-feed.jpg"), "JPEG", quality=90, optimize=True)


def render_video(A):
    slug = A["slug"]
    mp4 = os.path.join(REELS, slug + ".mp4")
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
        proc.stdin.write(frame.tobytes())
    proc.stdin.close()
    rc = proc.wait()
    if rc != 0:
        raise RuntimeError(f"ffmpeg failed for {slug} (exit {rc})")
    return mp4


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--slug", default=DEFAULT_SLUG)
    ap.add_argument("--preview", action="store_true", help="stills, cover, feed and caption only")
    args = ap.parse_args()

    ensure_dirs()
    t0 = time.time()
    A = build_assets(args.slug)
    cap = write_caption(A)
    make_stills(A)
    print(f"caption: {os.path.relpath(cap, ROOT)}")
    print(f"question (size {A['q_size']}): {A['q']['q']} -> answer {A['answer']} ({A['opts'][A['answer']]})")
    print(f"fact (size {A['fact_size']}, lines {len(A['fact_lines'])}): {A['fact']}")
    print(f"url (size {A['url_f'].size}): {A['url']}")
    if args.preview:
        print(f"preview written in {time.time() - t0:.1f}s")
        return

    mp4 = render_video(A)
    print(f"video: {os.path.relpath(mp4, ROOT)} ({os.path.getsize(mp4) / 1024 / 1024:.2f} MB) in {time.time() - t0:.1f}s")


if __name__ == "__main__":
    main()
