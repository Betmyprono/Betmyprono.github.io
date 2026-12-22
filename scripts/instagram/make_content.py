# -*- coding: utf-8 -*-
"""Build the Instagram copy pack: captions.md, captions.csv, profile files and README.md."""
import csv, json, os, shutil
from datetime import date, timedelta

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
import sys
sys.path.insert(0, HERE)
from content_data import ORDER, COPY, START_DATE, POST_TIME_UK, POST_TIME_PARIS

OUT = os.path.join(ROOT, "social", "instagram")
SITE = "https://threelions-quiz.freebuff.site"


def load_clubs():
    with open(os.path.join(HERE, "pl.json"), encoding="utf-8") as fh:
        return {c["slug"]: c for c in json.load(fh)}


def question_count(slug):
    with open(os.path.join(ROOT, "public", "assets", "data", slug + ".json"), encoding="utf-8") as fh:
        return len(json.load(fh)["questions"])


def build_post(slug, post_no, d):
    meta = load_clubs()[slug]
    cp = COPY[slug]
    count = question_count(slug)
    url = f"threelions-quiz.freebuff.site/quiz/{slug}/"
    link = f"{SITE}/quiz/{slug}/"
    caption = (
        f"{cp['hook']}\n\n"
        f"{cp['pitch']}\n\n"
        f"🎯 {count} questions · 3 difficulty levels · Solo, Duel, Multi or Online.\n"
        f"🔗 Play free — link in bio: {url}\n\n"
        f"💬 Can you score 8/8 in the Warm-up? Drop your score below 👇\n\n"
        f"{cp['hashtags']}"
    )
    colours = meta.get("posterTag", "club colours").replace("100% ", "")
    alt = (
        f"Reel cover: the headline \"Think you know {cp['display']}?\" in cream and gold above the retro "
        f"{cp['display']} quiz poster, with a \"{count} questions\" sticker. Background is {colours} with "
        f"diagonal stripes; a yellow button at the bottom reads \"Play free · link in bio\"."
    )
    alt_feed = (
        f"Feed graphic: the headline \"Think you know {cp['display']}?\" above the retro {cp['display']} quiz "
        f"poster and a \"{count} questions\" sticker on a {colours} background, with a \"Play free · link in bio\" button."
    )
    weekday = d.strftime("%a")
    day_long = d.strftime("%a %-d %b %Y")
    return {
        "post_no": post_no,
        "date": d.isoformat(),
        "weekday": weekday,
        "day_long": day_long,
        "week": (post_no - 1) // 5 + 1,
        "time_uk": POST_TIME_UK,
        "time_paris": POST_TIME_PARIS,
        "club": cp["display"],
        "slug": slug,
        "count": count,
        "reel": f"reels/{slug}.mp4",
        "cover": f"covers/{slug}.jpg",
        "feed": f"feed/{slug}-feed.jpg",
        "url": url,
        "link": link,
        "caption": caption,
        "hashtags": cp["hashtags"],
        "alt": alt,
        "alt_feed": alt_feed,
        "first_comment": cp["first_comment"],
        "story": cp["story"],
        "audio": cp["audio"],
        "hook": cp["hook"],
    }


def main():
    start = date.fromisoformat(START_DATE)
    posts = []
    for i, slug in enumerate(ORDER):
        d = start + timedelta(weeks=i // 5, days=i % 5)
        posts.append(build_post(slug, i + 1, d))

    # ---------- captions.csv ----------
    csv_path = os.path.join(OUT, "captions.csv")
    fields = [
        "post_no", "week", "date", "weekday", "time_uk", "time_paris", "club", "slug", "questions",
        "reel_file", "cover_file", "feed_file", "link", "caption", "hashtags",
        "alt_text", "alt_text_feed", "first_comment", "story_idea", "audio_idea",
    ]
    with open(csv_path, "w", encoding="utf-8-sig", newline="") as fh:
        w = csv.DictWriter(fh, fieldnames=fields)
        w.writeheader()
        for p in posts:
            w.writerow({
                "post_no": p["post_no"], "week": p["week"], "date": p["date"], "weekday": p["weekday"],
                "time_uk": p["time_uk"], "time_paris": p["time_paris"], "club": p["club"], "slug": p["slug"],
                "questions": p["count"], "reel_file": p["reel"], "cover_file": p["cover"], "feed_file": p["feed"], "link": p["link"],
                "caption": p["caption"], "hashtags": p["hashtags"], "alt_text": p["alt"],
                "alt_text_feed": p["alt_feed"], "first_comment": p["first_comment"],
                "story_idea": p["story"], "audio_idea": p["audio"],
            })

    # ---------- captions.md ----------
    lines = []
    lines.append("# Instagram captions — Premier League quizzes\n")
    lines.append("Ready-to-copy English copy for the 20 Premier League Reels. The copy is in English to match the site and its audience.\n")
    lines.append("Each post has: a Reel (14 s, 1080×1920), a Reel cover, a 4:5 feed graphic, a caption, hashtags, alt text, a pinned first comment, a story follow-up and an audio idea. The full schedule is also in `captions.csv`.\n")
    lines.append("| # | Date | UK / Paris | Club | Questions | Reel | Cover | Feed |")
    lines.append("|---|---|---|---|---|---|---|---|")
    for p in posts:
        lines.append(f"| {p['post_no']:02d} | {p['day_long']} | {p['time_uk']} / {p['time_paris']} | {p['club']} | {p['count']} | `{p['reel']}` | `{p['cover']}` | `{p['feed']}` |")
    lines.append("\n---\n")
    for p in posts:
        lines.append(f"## {p['post_no']:02d} · {p['club']}\n")
        lines.append(f"**Schedule:** {p['day_long']} · {p['time_uk']} UK time / {p['time_paris']} Paris time · Week {p['week']}  ")
        lines.append(f"**Files:** Reel `{p['reel']}` · Cover `{p['cover']}` · Feed graphic `{p['feed']}`  ")
        lines.append(f"**Length:** {p['count']} questions · 14 s · 1080×1920 · 24 fps · no audio track (add music in Instagram)  ")
        lines.append(f"**Link:** `{p['link']}`\n")
        lines.append("**Caption (copy-paste):**\n")
        lines.append("```text")
        lines.append(p["caption"])
        lines.append("```\n")
        lines.append(f"**Alt text (Reel cover):** {p['alt']}\n")
        lines.append(f"**Alt text (feed graphic):** {p['alt_feed']}\n")
        lines.append(f"**Pinned first comment:** {p['first_comment']}\n")
        lines.append(f"**Story follow-up:** {p['story']}\n")
        lines.append(f"**Audio idea:** {p['audio']} Use only music from Instagram's licensed audio library. Add it in the Instagram app before publishing; pick a low volume if you add a voiceover.\n")
        lines.append("---\n")
    with open(os.path.join(OUT, "captions.md"), "w", encoding="utf-8") as fh:
        fh.write("\n".join(lines))

    # ---------- profile (logo, profile picture, bio) ----------
    import make_logo
    make_logo.main()

    # ---------- README.md ----------
    readme = f"""# Instagram launch pack — Premier League quizzes

Everything needed to promote Three Lions Quiz on Instagram: one site launch Reel for the first post, plus 20 Premier League club Reels. Copy is in English to match the site and its audience.

## What is inside

```
social/instagram/
├── README.md                 this guide
├── first-post.md             launch Reel caption + hashtags, alt text, first comment, story and audio ideas
├── captions.md               all 20 club captions + hashtags + alt text + comments + story ideas
├── captions.csv              the same content as a spreadsheet for scheduling tools (Buffer, Later, Meta Business Suite)
├── contact-sheet.jpg         overview of all 20 club covers
├── reels/                    site-intro.mp4 (18 s launch Reel) + 20 club Reels: 1080×1920, 24 fps, H.264, silent
├── covers/                   site-intro.jpg + 20 club covers: 1080×1920 JPG
├── feed/                     site-intro-feed.jpg + 20 club feed / carousel graphics: 1080×1350 JPG
└── profile/
    ├── profile-pic.jpg       logo for the Instagram profile picture (1080×1080, circular-safe)
    ├── logo-instagram.jpg    full logo with wordmark (1080×1080, for posts and stories)
    ├── logo-preview.jpg      preview of the profile picture and full logo
    └── bio.txt               name, username, bio options, category and bio-link advice
```

The reusable generators live in `scripts/instagram/` (`make_intro.py`, `make_reels.py`, `make_content.py`, `make_dashboard.py`, `reelkit.py`, `scenes.py`, `content_data.py`, `pl.json`, fonts). Run them again after a quiz, poster or site count changes.

## Site launch Reel (first post)

- **File:** `reels/site-intro.mp4` — 18 s, 1080×1920 (9:16), 24 fps, H.264 High, `yuv420p`, `+faststart`, no audio track.
- **Cover and feed:** `covers/site-intro.jpg` (cover frame at 2.5 s) and `feed/site-intro-feed.jpg` (4:5).
- **Story:** 5 scenes in 18 seconds: brand and headline (0–3 s) → the three tabs with 45 quizzes: Premier League 20, Championship 24, Three Lions 1 (3–7 s) → four formats and four game modes (7–10.5 s) → a real easy England sample question with countdown and answer reveal (10.5–15.26 s) → call to action with URL and "link in bio" (15.26–18 s).
- **Caption:** ready to copy in `first-post.md`, or copy it from the first card in `index.html`.
- **Publish it first**, before the club series, and pin it to the top of the profile grid. Then post the 20 club Reels from `captions.md` / `captions.csv`.

## Reel details

- **Format:** 1080×1920 (9:16), 24 fps, 14.0 s, H.264 High, `yuv420p`, `+faststart`. Instagram accepts the files as Reels without editing.
- **Story:** 4 scenes in 14 seconds: hook (0–2.6 s) → what is in the quiz (2.6–6.1 s) → a real sample question with a countdown and answer reveal (6.1–11.3 s) → call to action with URL (11.3–14 s).
- **Content:** each Reel uses the club's real poster and a real easy question from its quiz. Arsenal, Liverpool and Manchester City show **53** questions; the other 17 clubs show **24** questions.
- **Audio:** the MP4 files have no audio track. Add music in the Instagram app from its licensed audio library (see the audio idea for each club in `captions.md`). Keep the music low if you record a voiceover.
- **Safe zones:** key text stays inside the middle of the frame; Reels UI should not cover the hook, question or CTA. Check the preview in Instagram before you publish.

## How to publish one post (5 minutes)

1. Open Instagram → **Create** → **Reel** → select `reels/<slug>.mp4`.
2. Tap **Edit cover** → **Upload from camera roll** (or choose the frame around 2.4 s) → pick `covers/<slug>.jpg`. If Instagram only lets you pick from the video, the hook frame at 2.4 s is already the cover design.
3. Tap **Add audio** → search for a track that matches the audio idea in `captions.md`, or pick a trending track from the Reels audio library.
4. Open `captions.md`, copy the caption for the club and paste it into the caption field.
5. Open **Advanced settings** → **Accessibility** → **Write alt text** → paste the cover alt text.
6. Share the Reel. Immediately post the **pinned first comment** from `captions.md`.
7. Add a Story: share the Reel to your Story, add the poll from `captions.md`, then add a **Link** sticker to `https://threelions-quiz.freebuff.site/quiz/<slug>/`. Save it to a "Quizzes" Highlight.
8. Optional second post: upload `feed/<slug>-feed.jpg` as a 4:5 feed post or carousel slide 1 if you want a permanent grid post.

The same steps apply to scheduled posts: upload each Reel, cover and caption to Buffer, Later or Meta Business Suite using `captions.csv`.

## Suggested calendar (4 weeks, 5 posts per week)

Publish Monday to Friday at **18:30 UK time / 19:30 Paris time**. Big clubs go first to build reach; the schedule starts **Monday 4 January 2027** and ends **Friday 29 January 2027**.

| Week | Monday | Tuesday | Wednesday | Thursday | Friday |
|---|---|---|---|---|---|
| 1 (4–8 Jan) | Arsenal | Liverpool | Manchester United | Manchester City | Chelsea |
| 2 (11–15 Jan) | Tottenham | Newcastle United | Aston Villa | Everton | Leeds United |
| 3 (18–22 Jan) | Sunderland | Brighton | Nottingham Forest | Fulham | Crystal Palace |
| 4 (25–29 Jan) | Brentford | Bournemouth | Ipswich Town | Coventry City | Hull City |

Each weekday post = 1 Reel + 1 Story. On weekends, repost the week's best-performing Reel to Stories with a poll, or post the leftover `feed/` graphics as a carousel ("Which club quiz are you taking first?"). Shift the dates in `captions.csv` if your launch day changes.

## Bio and link in bio

Ready-to-paste profile copy is in `profile/bio.txt`. Key points:

- The caption says "link in bio" because Instagram captions do not make links clickable.
- Use a link page (Linktree, Beacons, etc.) with a button for every club quiz, or point the bio link to the hub `{SITE}/` and put the day's direct quiz link at the top.
- In Stories, always use the **Link** sticker with the direct quiz URL (`{SITE}/quiz/<slug>/`); it is clickable.
- Pin the three best-performing Reels to the top of the profile grid.

## Hashtag strategy

Every caption already includes 8–9 hashtags: 3–5 club-specific tags, 2 broad football tags (#PremierLeague, #FootballQuiz), #QuizTime and #ThreeLionsQuiz. Mix club tags with broad discovery tags so each post can reach both fan accounts and general quiz viewers. Do not add unrelated hashtags; keep the set in `captions.md` or rotate 1–2 tags like #FootballTrivia, #ReelsFootball or #PremierLeagueQuiz if you want variety.

## Stories and Highlights playbook

- **Launch day:** share the first Reel to Stories with a poll ("Arsenal fans: 8/8 or bust?" Yes / No) and a Link sticker to the Arsenal quiz.
- **Matchday:** post the club Reel to Stories when the team is playing; use a countdown sticker to kick-off and the quiz link sticker.
- **Score challenge:** post a screenshot of your own 8/8 Warm-up score and ask followers to beat it; tag the quiz.
- **Weekly recap:** share the Reel with the most saves and ask "Which club should we test next?"
- **Highlights:** create one Highlight called "Quizzes" and add every day's Story; create a second called "Scores" for follower results.
- **Before you start:** update your profile picture (`profile/profile-pic.jpg`), bio and link page.

## Engagement checklist

- Reply to comments within the first 30 minutes, especially score comments.
- Pin the first comment (tag-a-fan prompt) on every post.
- Comment on 10–15 fan accounts or Premier League posts per day from your brand account; be useful and friendly, do not spam links.
- Invite fan pages to **Collab** on the Reel for the relevant club (the collab appears on both accounts).
- Ask a question in the caption ("Drop your score below") and answer with an emoji or a follow-up question.
- Track each post in a simple sheet: views, average watch time, completion rate, likes, saves, shares, profile visits and link clicks. With 14-second Reels, aim for a completion rate above 70%. Repost any Reel with strong saves or completion as a Story or a Collab.
- Double-check every claim in comments: the questions were fact-checked when the quizzes were built, but football records change.

## Rights and transparency

- All quizzes are unofficial and fan-made. Say so in your bio or comments if someone asks; do not imply an official link to any club or the Premier League.
- The posters are original artwork made for Three Lions Quiz. No club crests are used in the Reels or covers.
- Use only music and sounds from Instagram's licensed audio library. Do not upload club chants or commercial songs from outside the app.

## Regenerate the assets

```sh
python3 scripts/instagram/make_intro.py                 # launch Reel + cover + feed + first-post.md + first-post.json
python3 scripts/instagram/make_reels.py                 # all 20 Reels + covers + feed cards + contact sheet
python3 scripts/instagram/make_reels.py --only arsenal  # one club
python3 scripts/instagram/make_reels.py --preview arsenal  # still frames for checking
python3 scripts/instagram/make_content.py               # rebuild captions.md, captions.csv and profile files (calls make_logo.py)
python3 scripts/instagram/make_logo.py                  # only the profile picture, full logo, preview and bio
python3 scripts/instagram/make_dashboard.py             # rebuild index.html and descriptions-a-copier.txt
```

Requirements: Python 3 with Pillow and `imageio-ffmpeg` (installed with `python3 -m pip install --user --break-system-packages imageio-ffmpeg`). Fonts: Anton and Barlow Condensed (SIL Open Font License), stored in `scripts/instagram/fonts/`; handwriting font Caveat is already in `public/assets/fonts/`.

The 20 club Reels use the current `scripts/instagram/pl.json` metadata and `public/assets/data/<slug>.json` banks. The launch Reel uses the live counts from `scripts/site-data.mjs` (45 quizzes, 1167 questions, 20/24/1 tabs) and a real question from `public/assets/data/england.json`. If the site URL, quiz counts or poster art changes, edit the data/art and run the generators again.
"""
    with open(os.path.join(OUT, "README.md"), "w", encoding="utf-8") as fh:
        fh.write(readme)

    print("wrote captions.csv, captions.md, README.md, profile/bio.txt for", len(posts), "posts")


if __name__ == "__main__":
    main()
