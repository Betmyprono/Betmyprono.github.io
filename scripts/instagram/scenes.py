"""Scene builders for the Three Lions Quiz Instagram Reels."""
from reelkit import *
import json, os, math

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
W, H, FPS = 1080, 1920, 24
TOTAL = 336  # 14 seconds
BOUNDS = [0, 62, 146, 272, 336]

SAMPLE_IDX = {
    "arsenal": 1, "liverpool": 4, "manchester-city": 1, "manchester-united": 1,
    "chelsea": 1, "tottenham": 0, "newcastle-united": 1, "aston-villa": 1,
    "bournemouth": 0, "brentford": 0, "brighton": 0, "crystal-palace": 1,
    "everton": 1, "fulham": 1, "nottingham-forest": 1, "leeds-united": 0,
    "hull-city": 1, "coventry-city": 4, "sunderland": 5, "ipswich-town": 5,
}


def load_clubs():
    with open(os.path.join(ROOT, "scripts", "instagram", "pl.json"), encoding="utf-8") as fh:
        return json.load(fh)


def build_assets(c):
    slug = c["slug"]
    cols = c["colors"]
    P, Dp, Ac, Hi, On = hx(cols["primary"]), hx(cols["deep"]), hx(cols["accent"]), hx(cols["hi"]), hx(cols["on"])
    with open(os.path.join(ROOT, "public", "assets", "data", slug + ".json"), encoding="utf-8") as fh:
        bank = json.load(fh)
    qs = bank["questions"]
    count = len(qs)
    easy = [q for q in qs if q["level"] == 1]
    q = easy[SAMPLE_IDX[slug]]
    td = ImageDraw.Draw(Image.new("RGB", (10, 10)))

    bg = make_bg(Dp, P, Ac, seed=sum(ord(ch) for ch in slug))
    bg4 = Image.blend(bg, Image.new("RGB", (W, H), (6, 5, 10)), 0.36)

    nav = c["navLabel"].upper()
    hook_f, hook_lines, hook_lh, hook_size = fit_text(td, nav + "?", ANTON, 940, 242, 176, 92, ratio=0.98, max_lines=2)
    poster_top = 878 if len(hook_lines) > 1 else 850

    poster1 = shadow_sprite(load_poster(slug, 930, 2.2), pad=70)
    poster2 = shadow_sprite(load_poster(slug, 770, -2.2), pad=60)
    poster_feed = shadow_sprite(load_poster(slug, 740, 2.2), pad=55)

    sticker = sticker_sprite(f"{count} QUESTIONS", Ac, INK, fsize=44, angle=-7)

    # --- Scene 3 card ---
    card_w, card_h = 984, 1390
    card_base = Image.new("RGBA", (card_w, card_h), (0, 0, 0, 0))
    card_base.paste(CREAM + (255,), (0, 0), rounded_mask((card_w, card_h), 46))
    card = shadow_sprite(card_base, pad=54, blur=24, opacity=175, offset=(0, 16))

    q_f, q_lines, q_lh, q_size = fit_text(td, q["q"], BOLD, 860, 440, 78, 44, ratio=1.02, max_lines=4)
    opt_layout = [fit_text(td, o, SEMI, 690, 72, 46, 28, ratio=1.0, max_lines=2) for o in q["options"]]

    fact = q["fact"].strip()
    if len(fact) > 220:
        fact = fact[:217].rsplit(" ", 1)[0] + "…"
    fact_f, fact_lines, fact_lh, _ = fit_text(td, fact, MED, 790, 108, 31, 21, ratio=1.06, max_lines=3)

    url = f"threelions-quiz.freebuff.site/quiz/{slug}"
    url_f, url_lines, url_lh, _ = fit_text(td, url, SEMI, 860, 60, 36, 24, ratio=1.0, max_lines=1)
    url_text = url_lines[0]
    url_w = td.textlength(url_text, font=url_f)

    chip_specs = [(f"{count} QUESTIONS", SEMI, 27, 1.8), ("3 LEVELS", SEMI, 27, 1.8), ("NO SIGN-UP", SEMI, 27, 1.8)]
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

    scrib = c.get("scribble", "")
    scr_f, scr_lines, scr_lh, _ = fit_text(td, scrib, HAND, 900, 140, 82, 46, ratio=1.08, max_lines=2)

    return {
        "c": c, "slug": slug, "count": count, "nav": nav, "navUpper": c["navLabel"].upper(),
        "primary": P, "deep": Dp, "accent": Ac, "hi": Hi, "on": On, "cream": CREAM,
        "bg": bg, "bg4": bg4, "topbar": topbar_sprite(Ac),
        "poster1": poster1, "poster_top": poster_top, "poster2": poster2, "poster2_y": 530,
        "poster_feed": poster_feed, "sticker": sticker,
        "sticker_x": 1020 - sticker.width, "sticker_y": poster_top - 28,
        "hook_f": hook_f, "hook_lines": hook_lines, "hook_lh": hook_lh,
        "card": card, "card_w": card_w, "card_h": card_h,
        "q": q, "answer": q["answer"], "opts": q["options"],
        "q_f": q_f, "q_lines": q_lines, "q_lh": q_lh,
        "opt_layout": opt_layout, "opt_h": 102, "opt_y": [230 + 665 + i * (102 + 16) for i in range(4)],
        "fact_f": fact_f, "fact_lines": fact_lines, "fact_lh": fact_lh, "fact_y": 230 + 1155,
        "url": url_text, "url_f": url_f, "url_w": url_w,
        "chips": chips, "scrib_f": scr_f, "scr_lines": scr_lines, "scr_lh": scr_lh,
    }


def draw_scene1(frame, A, t, f):
    d = ImageDraw.Draw(frame, "RGBA")
    # eyebrow
    ex = 70 - (1 - ease_out(t / 0.35)) * 40
    tracked(d, (ex, 266), "PREMIER LEAGUE QUIZ", font(BOLD, 30), rgba(A["accent"]), 3.2)

    # big hook
    f1 = font(ANTON, 144)
    p1 = ease_out((t - 0.04) / 0.38)
    p2 = ease_out((t - 0.11) / 0.38)
    d.text((70 - (1 - p1) * 70, 318), "THINK YOU", font=f1, fill=CREAM)
    d.text((70 - (1 - p2) * 70, 460), "KNOW", font=f1, fill=CREAM)

    # club name in accent
    y_club = 602
    for i, ln in enumerate(A["hook_lines"]):
        p = ease_out((t - 0.2 - i * 0.07) / 0.4)
        d.text((70 - (1 - p) * 70, y_club + i * A["hook_lh"]), ln, font=A["hook_f"], fill=A["accent"])

    # poster slides up
    p = ease_out((t - 0.36) / 0.58)
    bob = math.sin(t * 2.1) * 4 if p >= 1 else 0
    y_paste = A["poster_top"] - 70 + (1 - p) * 1180 + bob
    frame.paste(A["poster1"], ((W - A["poster1"].width) // 2, int(y_paste)), A["poster1"])

    # sticker
    sp = ease_out((t - 0.95) / 0.34)
    if sp > 0:
        sx = A["sticker_x"] + (1 - sp) * 460
        sy = A["sticker_y"] + bob
        frame.paste(A["sticker"], (int(sx), int(sy)), A["sticker"])


def draw_scene2(frame, A, t):
    d = ImageDraw.Draw(frame, "RGBA")
    tracked(d, (W / 2, 258), f"THE ULTIMATE {A['navUpper']} QUIZ", font(BOLD, 29), rgba(A["accent"]), 2.8, align="center")

    d.text((70, 312), "FROM EASY", font=font(ANTON, 130), fill=CREAM)
    d.text((70, 436), "TO EXPERT.", font=font(ANTON, 130), fill=A["accent"])

    # poster slides in from the right
    p = ease_out(t / 0.62)
    bob = math.sin(t * 2.0) * 4 if p >= 1 else 0
    px = (W - A["poster2"].width) // 2 + int((1 - p) * 640)
    py = int(A["poster2_y"] + bob)
    frame.paste(A["poster2"], (px, py), A["poster2"])

    # club honours ribbon
    if t >= 0.78:
        rp = ease_out((t - 0.78) / 0.3)
        stamp = A["c"].get("posterStamp", "")
        if stamp:
            stamp = stamp.upper()
            rf = font(BOLD, 31)
            tr = 2.0
            tw = sum(d.textlength(ch, font=rf) for ch in stamp) + tr * (len(stamp) - 1) + 64
            rx = (W - tw) / 2
            ry = 1204 + int((1 - rp) * 30)
            d.rounded_rectangle([rx, ry, rx + tw, ry + 56], radius=28, fill=A["accent"])
            tracked(d, (W / 2, ry + 14), stamp, rf, INK, tr, align="center")

    # stats
    labels = ["QUESTIONS", "LEVELS", "GAME MODES"]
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
        tracked(d, (centers[i], 1408 + yoff), labels[i], font(SEMI, 23), rgba(CREAM, 205), 2.4, align="center")
    if t >= 0.62:
        d.line([(385, 1316), (385, 1436)], fill=rgba(CREAM, 55), width=2)
        d.line([(695, 1316), (695, 1436)], fill=rgba(CREAM, 55), width=2)

    # modes pill
    if t >= 1.05:
        mp = ease_out((t - 1.05) / 0.32)
        modes = "SOLO · DUEL · MULTI · ONLINE"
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

    # header pill
    pill(d, (card_x + 56, card_y + 54), "QUIZ TIME", font(BOLD, 29), A["primary"], A["on"], pad_x=24, pad_y=11, tracking=1.8)
    # easy label
    d.text((card_x + 56 + 194, card_y + 66), "★ EASY", font=font(BOLD, 30), fill=INK)
    tracked(d, (card_x + 56, card_y + 144), "QUESTION 1", font(SEMI, 22), rgba(INK, 130), 2.4)

    # countdown / result badge
    cx, cy, r = card_x + A["card_w"] - 102, card_y + 86, 35
    revealed = t >= 3.0
    if revealed:
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=GREEN)
        d.line([(cx - 13, cy + 1), (cx - 4, cy + 10), (cx + 15, cy - 10)], fill=CREAM, width=8, joint="curve")
    else:
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=A["accent"])
        label = "GO" if t < 0.85 else ("3" if t < 1.55 else ("2" if t < 2.25 else "1"))
        d.text((cx, cy - 2), label, font=font(ANTON, 30 if label == "GO" else 42), fill=INK, anchor="mm")

    # question text
    qoff = int((1 - ease_out((t - 0.03) / 0.28)) * 42) if t < 0.32 else 0
    qh = len(A["q_lines"]) * A["q_lh"]
    qy = card_y + 195 + (450 - qh) // 2
    draw_lines(d, A["q_lines"], A["q_f"], card_x + 56 + qoff, qy, INK, A["q_lh"])

    # options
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

    # fact box
    if t >= 3.22:
        p = ease_out((t - 3.22) / 0.3)
        fy = A["fact_y"] + int((1 - p) * 36)
        fx, fw, fh = card_x + 56, A["card_w"] - 112, 180
        d.rounded_rectangle([fx, fy, fx + fw, fy + fh], radius=24, fill=(236, 225, 200))
        d.rounded_rectangle([fx + 22, fy + 28, fx + 29, fy + fh - 28], radius=4, fill=A["primary"])
        tracked(d, (fx + 48, fy + 22), "DID YOU KNOW?", font(BOLD, 23), rgba(INK, 170), 2.4)
        draw_lines(d, A["fact_lines"], A["fact_f"], fx + 48, fy + 58, INK, A["fact_lh"])


def draw_scene4(frame, A, t):
    d = ImageDraw.Draw(frame, "RGBA")
    tracked(d, (W / 2, 300), f"THE {A['navUpper']} QUIZ", font(BOLD, 30), rgba(A["accent"]), 3.2, align="center")

    # YOUR TURN.
    fy = font(ANTON, 172)
    w1 = d.textlength("YOUR ", font=fy)
    w2 = d.textlength("TURN.", font=fy)
    x = 540 - (w1 + w2) / 2
    y = 354 + int((1 - ease_out(t / 0.35)) * 42)
    d.text((x, y), "YOUR ", font=fy, fill=CREAM)
    d.text((x + w1, y), "TURN.", font=fy, fill=A["accent"])

    sub = "Can you score 8/8 in the Warm-up?"
    fsub = font(SEMI, 46)
    if d.textlength(sub, font=fsub) > 940:
        fsub = font(SEMI, 40)
    d.text((540, 584 + int((1 - ease_out((t - 0.08) / 0.35)) * 26)), sub, font=fsub, fill=rgba(CREAM, 235), anchor="ma")

    if t >= 0.15:
        bp = ease_out((t - 0.15) / 0.38)
        by = 726 + int((1 - bp) * 85)
        draw_cta_button(frame, 230, by, 620, 132, "PLAY FREE →", A["accent"], INK, A["hi"])

    if t >= 0.35:
        lp = ease_out((t - 0.35) / 0.3)
        tracked(d, (540, 918 + int((1 - lp) * 25)), "LINK IN BIO", font(BOLD, 36), rgba(A["accent"]), 5.0, align="center")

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

    # club scribble
    if t >= 0.78:
        p = ease_out((t - 0.78) / 0.3)
        sy = 1216 + int((1 - p) * 26)
        for i, ln in enumerate(A["scr_lines"]):
            d.text((540, sy + i * A["scr_lh"]), ln, font=A["scrib_f"], fill=A["accent"], anchor="ma")

    # brand lockup
    cred = crest_sprite(92, 22)
    total_w = 92 + 22 + d.textlength("THREE LIONS QUIZ", font=font(ANTON, 40))
    bx = 540 - total_w / 2
    cy0 = 1378 + int((1 - ease_out((t - 0.25) / 0.35)) * 24)
    frame.paste(cred, (int(bx), int(cy0)), cred)
    d.text((bx + 114, cy0 - 2), "THREE LIONS QUIZ", font=font(ANTON, 40), fill=CREAM)
    tracked(d, (bx + 116, cy0 + 50), "THE ENGLAND FOOTBALL QUIZ", font(SEMI, 20), rgba(CREAM, 190), 2.4)


def render_frame(A, f):
    if f < BOUNDS[1]:
        frame = A["bg"].copy()
        draw_scene1(frame, A, f / FPS, f)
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
    """Static 1080x1350 feed / carousel-first-slide graphic."""
    wf, hf = W, 1350
    frame = A["bg"].crop((0, 260, W, 260 + hf)).copy()
    d = ImageDraw.Draw(frame, "RGBA")
    crest = crest_sprite(70, 16)
    frame.paste(crest, (58, 56), crest)
    d.text((146, 48), "THREE LIONS QUIZ", font=font(ANTON, 36), fill=CREAM)
    tracked(d, (148, 94), "THE ENGLAND FOOTBALL QUIZ", font(SEMI, 18), rgba(CREAM, 200), 2.2)
    tracked(d, (1022, 64), "PREMIER LEAGUE", font(BOLD, 22), rgba(A["accent"]), 2.8, align="right")
    tracked(d, (W / 2, 168), f"THE ULTIMATE {A['navUpper']} QUIZ", font(BOLD, 28), rgba(A["accent"]), 2.8, align="center")
    d.text((70, 212), "THINK YOU KNOW", font=font(ANTON, 104), fill=CREAM)
    td = ImageDraw.Draw(Image.new("RGB", (10, 10)))
    cf, cl, clh, _ = fit_text(td, A["nav"] + "?", ANTON, 940, 200, 130, 76, ratio=0.98, max_lines=2)
    for i, ln in enumerate(cl):
        d.text((70, 316 + i * clh), ln, font=cf, fill=A["accent"])
    pf = A["poster_feed"]
    ptop = 590
    frame.paste(pf, ((W - pf.width) // 2, ptop - 55), pf)
    frame.paste(A["sticker"], (1022 - A["sticker"].width, ptop - 26), A["sticker"])
    text = "PLAY FREE · LINK IN BIO"
    tf = font(ANTON, 40)
    tw = d.textlength(text, font=tf) + 84
    tx, ty = (W - tw) / 2, 1216
    d.rounded_rectangle([tx, ty, tx + tw, ty + 68], radius=34, fill=A["accent"], outline=rgba(INK), width=4)
    d.text((W / 2, ty + 33), text, font=tf, fill=INK, anchor="mm")
    return frame
