"""Generate Instagram Reels, covers and feed cards for the 20 Premier League quizzes.

Usage:
  python3 scripts/instagram/make_reels.py                 # all clubs
  python3 scripts/instagram/make_reels.py --only arsenal,liverpool
  python3 scripts/instagram/make_reels.py --preview arsenal   # still frames only
  python3 scripts/instagram/make_reels.py --sheet         # rebuild contact sheet only
"""
import argparse, os, sys, subprocess, time, json, math
from concurrent.futures import ProcessPoolExecutor, as_completed

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from reelkit import *  # noqa
from scenes import build_assets, render_frame, render_feed, load_clubs, TOTAL, FPS, W, H

ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, "social", "instagram")
REELS = os.path.join(OUT, "reels")
COVERS = os.path.join(OUT, "covers")
FEED = os.path.join(OUT, "feed")
PREVIEW = os.path.join(OUT, "_preview")

COVER_FRAME = 58


def ensure_dirs():
    for p in (REELS, COVERS, FEED):
        os.makedirs(p, exist_ok=True)


def ffmpeg_exe():
    try:
        import imageio_ffmpeg
        return imageio_ffmpeg.get_ffmpeg_exe()
    except Exception:
        return "ffmpeg"


def process_club(c):
    import imageio_ffmpeg  # noqa
    t0 = time.time()
    slug = c["slug"]
    ensure_dirs()
    A = build_assets(c)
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
        if f == COVER_FRAME:
            frame.save(os.path.join(COVERS, slug + ".jpg"), "JPEG", quality=92, optimize=True)
        proc.stdin.write(frame.tobytes())
    proc.stdin.close()
    rc = proc.wait()
    if rc != 0:
        raise RuntimeError(f"ffmpeg failed for {slug} (exit {rc})")
    render_feed(A).save(os.path.join(FEED, slug + "-feed.jpg"), "JPEG", quality=92, optimize=True)
    dt = time.time() - t0
    return slug, round(dt, 1), round(os.path.getsize(mp4) / 1024 / 1024, 2)


def make_preview(slug):
    clubs = {c["slug"]: c for c in load_clubs()}
    os.makedirs(PREVIEW, exist_ok=True)
    A = build_assets(clubs[slug])
    picks = [10, 40, 58, 90, 120, 140, 160, 190, 205, 220, 260, 300, 325, 334]
    for f in picks:
        render_frame(A, f).save(os.path.join(PREVIEW, f"{slug}_{f:03d}.jpg"), "JPEG", quality=88)
    render_feed(A).save(os.path.join(PREVIEW, slug + "_feed.jpg"), "JPEG", quality=90)
    print("preview frames:", picks)


def make_sheet():
    clubs = load_clubs()
    ensure_dirs()
    tw, th, gap, cols, rows = 270, 480, 10, 5, 4
    sheet = Image.new("RGB", (cols * tw + (cols + 1) * gap, rows * th + (rows + 1) * gap), (17, 16, 22))
    for i, c in enumerate(clubs):
        p = os.path.join(COVERS, c["slug"] + ".jpg")
        if not os.path.exists(p):
            continue
        im = Image.open(p).convert("RGB").resize((tw, th), Image.LANCZOS)
        x = gap + (i % cols) * (tw + gap)
        y = gap + (i // cols) * (th + gap)
        sheet.paste(im, (x, y))
    out = os.path.join(OUT, "contact-sheet.jpg")
    sheet.save(out, "JPEG", quality=88, optimize=True)
    print("contact sheet:", out)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--only", help="comma-separated slugs")
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--preview", help="render still preview frames for one slug")
    ap.add_argument("--sheet", action="store_true", help="only rebuild the contact sheet")
    args = ap.parse_args()

    ensure_dirs()
    clubs = load_clubs()
    by_slug = {c["slug"]: c for c in clubs}

    if args.preview:
        make_preview(args.preview)
        return
    if args.sheet:
        make_sheet()
        return

    selected = clubs
    if args.only:
        names = [s.strip() for s in args.only.split(",") if s.strip()]
        missing = [s for s in names if s not in by_slug]
        if missing:
            raise SystemExit("Unknown slugs: " + ", ".join(missing))
        selected = [by_slug[s] for s in names]

    t0 = time.time()
    if args.workers <= 1 or len(selected) == 1:
        for c in selected:
            print("done", *process_club(c), flush=True)
    else:
        with ProcessPoolExecutor(max_workers=min(args.workers, len(selected))) as ex:
            futs = {ex.submit(process_club, c): c["slug"] for c in selected}
            for fut in as_completed(futs):
                print("done", *fut.result(), flush=True)
    if not args.only:
        make_sheet()
    print(f"finished {len(selected)} clubs in {time.time() - t0:.1f}s")


if __name__ == "__main__":
    main()
