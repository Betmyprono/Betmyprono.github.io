# -*- coding: utf-8 -*-
"""Build the local download/copy dashboard (index.html + text file) for the Instagram pack."""
import csv, html, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
OUT = os.path.join(ROOT, "social", "instagram")
sys.path.insert(0, HERE)


def esc(s):
    return html.escape(str(s), quote=True)


def main():
    with open(os.path.join(OUT, "captions.csv"), encoding="utf-8-sig", newline="") as fh:
        rows = list(csv.DictReader(fh))
    for r in rows:
        r["id"] = r["slug"].replace("-", "")

    intro_path = os.path.join(OUT, "first-post.json")
    intro = None
    if os.path.exists(intro_path):
        with open(intro_path, encoding="utf-8") as fh:
            intro = json.load(fh)

    intro_section = ""
    if intro:
        intro_section = f"""
  <section id="first-post">
    <h2 class="section">🚀 Premier post — Réel de lancement du site</h2>
    <article class="card">
      <div class="card__head">
        <div>
          <span class="postnum">Post 00 · À publier en premier</span>
          <h2>Lancement du site <small>· 45 quizzes</small></h2>
          <p class="meta">Reel de présentation du site · 18 s · 1080×1920 · 24 fps</p>
        </div>
        <span class="badge">Reel 18 s · 9:16</span>
      </div>
      <div class="card__body">
        <div class="media">
          <video controls muted loop playsinline poster="{esc(intro['cover'])}" src="{esc(intro['reel'])}"></video>
          <div class="downloads">
            <a class="btn btn--primary" href="{esc(intro['reel'])}" download>Télécharger le réel de lancement (MP4)</a>
            <a class="btn" href="{esc(intro['cover'])}" download>Télécharger la couverture</a>
            <a class="btn" href="{esc(intro['feed'])}" download>Visuel feed 4:5</a>
            <a class="btn" href="captions.csv" download>Calendrier des 20 posts (CSV)</a>
          </div>
        </div>
        <div class="copy">
          <div class="copy__bar">
            <strong>Description Instagram</strong>
            <button class="btn btn--primary btn--sm" type="button" onclick="copyEl(this, 'cap-intro', 'Description copiée ✓')">Copier la description</button>
          </div>
          <pre id="cap-intro">{esc(intro['caption_body'])}</pre>
          <div class="copy__bar">
            <strong>Hashtags</strong>
            <button class="btn btn--sm" type="button" onclick="copyEl(this, 'hash-intro', 'Hashtags copiés ✓')">Copier les hashtags</button>
          </div>
          <pre id="hash-intro">{esc(intro['hashtags'])}</pre>
          <div class="copy__bar">
            <strong>Commentaire à épingler</strong>
            <button class="btn btn--sm" type="button" onclick="copyEl(this, 'com-intro', 'Commentaire copié ✓')">Copier le commentaire</button>
          </div>
          <pre id="com-intro">{esc(intro['first_comment'])}</pre>
          <details open>
            <summary>Alt text, idée de story et idée audio</summary>
            <p><strong>Alt text :</strong> <span id="alt-intro">{esc(intro['alt'])}</span>
              <button class="btn btn--sm" type="button" onclick="copyEl(this, 'alt-intro', 'Alt text copié ✓')">Copier</button></p>
            <p><strong>Idée de story :</strong> {esc(intro['story'])}</p>
            <p><strong>Idée audio :</strong> {esc(intro['audio'])}</p>
            <p><a href="first-post.md" target="_blank" rel="noopener">Ouvrir la fiche complète (first-post.md)</a></p>
          </details>
        </div>
      </div>
    </article>
  </section>"""

    # ---------- plain text file for quick copy ----------
    txt = []
    txt.append("THREE LIONS QUIZ — DESCRIPTIONS INSTAGRAM (PREMIER LEAGUE)\n")
    txt.append("20 posts · copier-coller chaque bloc dans Instagram\n")
    txt.append("=" * 70 + "\n")
    for r in rows:
        txt.append(f"\nPOST {int(r['post_no']):02d} — {r['club']} ({r['questions']} questions)\n")
        txt.append(f"Date conseillée : {r['date']} ({r['weekday']}) à {r['time_uk']} UK / {r['time_paris']} Paris\n")
        txt.append(f"Fichiers : reels/{r['slug']}.mp4 | covers/{r['slug']}.jpg | feed/{r['slug']}-feed.jpg\n")
        txt.append("Lien : " + r["link"] + "\n")
        txt.append("-" * 70 + "\n")
        txt.append("DESCRIPTION :\n" + r["caption"] + "\n")
        txt.append("\nHASHTAGS :\n" + r["hashtags"] + "\n")
        txt.append("\nCOMMENTAIRE À ÉPINGLER :\n" + r["first_comment"] + "\n")
        txt.append("\nALT TEXT (accessibilité) :\n" + r["alt_text"] + "\n")
        txt.append("\nIDÉE STORY :\n" + r["story_idea"] + "\n")
        txt.append("\nIDÉE AUDIO :\n" + r["audio_idea"] + "\n")
        txt.append("=" * 70 + "\n")
    with open(os.path.join(OUT, "descriptions-a-copier.txt"), "w", encoding="utf-8") as fh:
        fh.write("".join(txt))

    # ---------- cards ----------
    cards = []
    for r in rows:
        rid = r["id"]
        cards.append(f"""
    <article class="card" id="post-{esc(r['slug'])}">
      <div class="card__head">
        <div>
          <span class="postnum">Post {int(r['post_no']):02d} · Semaine {esc(r['week'])}</span>
          <h2>{esc(r['club'])} <small>· {esc(r['questions'])} questions</small></h2>
          <p class="meta">{esc(r['date'])} · {esc(r['weekday'])} · {esc(r['time_uk'])} UK / {esc(r['time_paris'])} Paris</p>
        </div>
        <span class="badge">Reel 14 s · 9:16</span>
      </div>
      <div class="card__body">
        <div class="media">
          <video controls muted loop playsinline preload="metadata" poster="covers/{esc(r['slug'])}.jpg" src="reels/{esc(r['slug'])}.mp4"></video>
          <div class="downloads">
            <a class="btn btn--primary" href="reels/{esc(r['slug'])}.mp4" download>Télécharger le réel (MP4)</a>
            <a class="btn" href="covers/{esc(r['slug'])}.jpg" download>Télécharger la couverture</a>
            <a class="btn" href="feed/{esc(r['slug'])}-feed.jpg" download>Visuel feed 4:5</a>
          </div>
        </div>
        <div class="copy">
          <div class="copy__bar">
            <strong>Description Instagram</strong>
            <button class="btn btn--primary btn--sm" type="button" onclick="copyEl(this, 'cap-{rid}', 'Description copiée ✓')">Copier la description</button>
          </div>
          <pre id="cap-{rid}">{esc(r['caption'])}</pre>
          <div class="copy__bar">
            <strong>Hashtags</strong>
            <button class="btn btn--sm" type="button" onclick="copyEl(this, 'hash-{rid}', 'Hashtags copiés ✓')">Copier les hashtags</button>
          </div>
          <pre id="hash-{rid}">{esc(r['hashtags'])}</pre>
          <div class="copy__bar">
            <strong>Commentaire à épingler</strong>
            <button class="btn btn--sm" type="button" onclick="copyEl(this, 'com-{rid}', 'Commentaire copié ✓')">Copier le commentaire</button>
          </div>
          <pre id="com-{rid}">{esc(r['first_comment'])}</pre>
          <details>
            <summary>Alt text, idée de story et idée audio</summary>
            <p><strong>Alt text :</strong> <span id="alt-{rid}">{esc(r['alt_text'])}</span>
              <button class="btn btn--sm" type="button" onclick="copyEl(this, 'alt-{rid}', 'Alt text copié ✓')">Copier</button></p>
            <p><strong>Idée de story :</strong> {esc(r['story_idea'])}</p>
            <p><strong>Idée audio :</strong> {esc(r['audio_idea'])}</p>
          </details>
        </div>
      </div>
    </article>""")

    schedule_rows = "\n".join(
        f"<tr><td>{int(r['post_no']):02d}</td><td>{esc(r['date'])}</td><td>{esc(r['weekday'])}</td><td>{esc(r['club'])}</td><td>{esc(r['questions'])}</td><td><a href=\"#post-{esc(r['slug'])}\">Voir le post</a></td></tr>"
        for r in rows
    )

    page = f"""<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Three Lions Quiz — Pack Instagram (téléchargements et descriptions)</title>
<style>
  :root {{ --bg:#101019; --panel:#191927; --card:#1e1e2f; --ink:#f6f1e7; --muted:#b9b3c6; --gold:#f2c14e; --red:#e32636; --line:rgba(255,255,255,.12); }}
  * {{ box-sizing:border-box; }}
  html {{ scroll-behavior:smooth; }}
  body {{ margin:0; font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif; background:var(--bg); color:var(--ink); line-height:1.45; }}
  a {{ color:var(--gold); }}
  .wrap {{ max-width:1280px; margin:0 auto; padding:28px 20px 80px; }}
  header.hero {{ background:radial-gradient(900px 380px at 15% 0%, rgba(227,38,54,.32), transparent 60%), linear-gradient(180deg,#171728,#101019); border-bottom:1px solid var(--line); padding:34px 20px 26px; }}
  header.hero .wrap {{ padding:0 20px; }}
  .kicker {{ color:var(--gold); font-weight:800; letter-spacing:.14em; font-size:12px; text-transform:uppercase; margin:0 0 8px; }}
  h1 {{ margin:0 0 8px; font-size:clamp(26px,4vw,44px); line-height:1.08; font-weight:900; }}
  h1 span {{ color:var(--gold); }}
  .lead {{ color:var(--muted); margin:0 0 18px; max-width:820px; }}
  .actions {{ display:flex; flex-wrap:wrap; gap:10px; margin:16px 0 8px; }}
  .btn {{ display:inline-flex; align-items:center; justify-content:center; gap:6px; border:1px solid var(--line); background:rgba(255,255,255,.06); color:var(--ink); text-decoration:none; padding:10px 14px; border-radius:999px; font-weight:700; font-size:14px; cursor:pointer; transition:.15s; }}
  .btn:hover {{ background:rgba(255,255,255,.13); }}
  .btn--primary {{ background:var(--gold); color:#17130e; border-color:var(--gold); }}
  .btn--primary:hover {{ background:#ffd76a; }}
  .btn--sm {{ padding:7px 12px; font-size:13px; }}
  .btn.is-done {{ background:#1b8a4a; border-color:#1b8a4a; color:#fff; }}
  .note {{ background:rgba(242,193,78,.1); border:1px solid rgba(242,193,78,.35); border-radius:14px; padding:12px 16px; margin:16px 0 0; font-size:14px; color:#f3e7c8; }}
  .note strong {{ color:var(--gold); }}
  .stats {{ display:flex; flex-wrap:wrap; gap:10px; margin-top:14px; }}
  .stat {{ background:rgba(255,255,255,.06); border:1px solid var(--line); border-radius:999px; padding:6px 12px; font-size:13px; color:var(--muted); }}
  .stat b {{ color:var(--ink); }}
  section {{ margin-top:34px; }}
  h2.section {{ font-size:22px; margin:0 0 12px; }}
  .quicklinks {{ display:flex; flex-wrap:wrap; gap:10px; margin-bottom:10px; }}
  .tablewrap {{ overflow:auto; border:1px solid var(--line); border-radius:14px; background:var(--panel); }}
  table {{ width:100%; border-collapse:collapse; font-size:14px; min-width:620px; }}
  th, td {{ text-align:left; padding:9px 12px; border-bottom:1px solid var(--line); white-space:nowrap; }}
  th {{ color:var(--gold); font-size:12px; letter-spacing:.06em; text-transform:uppercase; }}
  tr:last-child td {{ border-bottom:0; }}
  .cards {{ display:grid; gap:18px; }}
  .card {{ background:var(--panel); border:1px solid var(--line); border-radius:18px; overflow:hidden; }}
  .card__head {{ display:flex; justify-content:space-between; align-items:flex-start; gap:12px; padding:16px 18px 12px; border-bottom:1px solid var(--line); }}
  .card__head h2 {{ margin:4px 0 2px; font-size:23px; line-height:1.1; }}
  .card__head h2 small {{ color:var(--muted); font-weight:600; font-size:15px; }}
  .postnum {{ color:var(--gold); font-size:12px; font-weight:800; letter-spacing:.08em; text-transform:uppercase; }}
  .meta {{ margin:0; color:var(--muted); font-size:13px; }}
  .badge {{ flex:0 0 auto; font-size:12px; color:#17130e; background:var(--gold); border-radius:999px; padding:5px 10px; font-weight:800; white-space:nowrap; }}
  .card__body {{ display:grid; grid-template-columns:minmax(250px, 340px) 1fr; gap:18px; padding:16px 18px 18px; }}
  .media video {{ width:100%; aspect-ratio:9/16; display:block; border-radius:12px; background:#000; border:1px solid var(--line); }}
  .downloads {{ display:flex; flex-direction:column; gap:8px; margin-top:10px; }}
  .downloads .btn {{ width:100%; }}
  .copy__bar {{ display:flex; align-items:center; justify-content:space-between; gap:10px; margin:10px 0 6px; }}
  .copy__bar:first-child {{ margin-top:0; }}
  .copy__bar strong {{ font-size:13px; color:var(--gold); letter-spacing:.03em; text-transform:uppercase; }}
  pre {{ margin:0; white-space:pre-wrap; overflow-wrap:anywhere; background:#12121e; border:1px solid var(--line); border-radius:12px; padding:12px 14px; font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace; font-size:13px; line-height:1.5; color:#f1ecdf; }}
  details {{ margin-top:12px; border:1px solid var(--line); border-radius:12px; padding:10px 14px; background:rgba(255,255,255,.025); }}
  summary {{ cursor:pointer; font-weight:700; color:var(--ink); }}
  details p {{ margin:10px 0 0; font-size:14px; color:var(--muted); }}
  details p strong {{ color:var(--gold); }}
  footer {{ margin-top:40px; color:var(--muted); font-size:13px; border-top:1px solid var(--line); padding-top:16px; }}
  @media (max-width:800px) {{ .card__body {{ grid-template-columns:1fr; }} .card__head {{ flex-direction:column; }} }}
</style>
</head>
<body>
<header class="hero">
  <div class="wrap">
    <p class="kicker">Three Lions Quiz · Pack Instagram</p>
    <h1>1 réel de lancement + 20 réels Premier League <span>à télécharger et à publier</span></h1>
    <p class="lead">Tout est ici : commence par le <strong>Reel de lancement du site</strong> (premier post), puis publie les 20 réels clubs. Regarde le réel, clique sur <strong>Télécharger le réel (MP4)</strong>, puis sur <strong>Copier la description</strong> pour la coller dans Instagram. Les textes des descriptions sont en anglais, comme le site.</p>
    <div class="actions">
      <a class="btn btn--primary" href="reels/site-intro.mp4" download>⬇ Télécharger le réel de lancement (MP4)</a>
      <a class="btn" href="first-post.md" target="_blank" rel="noopener">Fiche du premier post</a>
      <a class="btn" href="instagram-pack.zip" download>⬇ Télécharger tout le pack (.zip · environ 41 Mo)</a>
      <a class="btn" href="descriptions-a-copier.txt" download>⬇ Toutes les descriptions (.txt)</a>
      <a class="btn" href="captions.md" target="_blank" rel="noopener">Guide des descriptions (.md)</a>
      <a class="btn" href="README.md" target="_blank" rel="noopener">Guide de publication (README)</a>
      <a class="btn" href="contact-sheet.jpg" target="_blank" rel="noopener">Voir les 20 couvertures</a>
      <a class="btn" href="profile/logo-instagram.jpg" download>⬇ Logo Instagram</a>
      <a class="btn" href="profile/bio.txt" target="_blank" rel="noopener">Nom et bio Instagram</a>
    </div>
    <div class="stats">
      <span class="stat"><b>1</b> réel de lancement 1080×1920 · 18 s</span>
      <span class="stat"><b>20</b> réels clubs 1080×1920 · 14 s</span>
      <span class="stat"><b>21</b> couvertures</span>
      <span class="stat"><b>21</b> visuels feed 4:5</span>
      <span class="stat"><b>21</b> descriptions + hashtags</span>
      <span class="stat">Calendrier : <b>4–29 janvier 2027</b></span>
    </div>
    <p class="note"><strong>Important :</strong> les MP4 sont muets. Après avoir importé le réel dans Instagram, ajoute la musique depuis la bibliothèque audio de l'application (voir l'idée audio dans chaque fiche). La description dit « link in bio » : mets le lien du quiz dans ta bio (ou dans une page de liens) et ajoute le sticker Lien dans tes stories.</p>
    <p class="note"><strong>Téléchargement individuel :</strong> chaque fiche ci-dessous a un bouton pour le réel, la couverture et le visuel feed, plus les boutons « Copier » pour la description, les hashtags et le commentaire à épingler. Le ZIP contient les mêmes fichiers + les guides.</p>
  </div>
</header>

<div class="wrap">{intro_section}
  <section>
    <h2 class="section">Calendrier conseillé (20 réels clubs)</h2>
    <div class="tablewrap">
      <table>
        <thead><tr><th>#</th><th>Date</th><th>Jour</th><th>Club</th><th>Questions</th><th>Fiche</th></tr></thead>
        <tbody>
{schedule_rows}
        </tbody>
      </table>
    </div>
  </section>

  <section>
    <h2 class="section">Les 20 posts</h2>
    <div class="cards">
{''.join(cards)}
    </div>
  </section>

  <footer>
    Three Lions Quiz · Pack Instagram généré depuis les quiz du site · Quiz non officiels, faits par des fans. Utilise uniquement la musique de la bibliothèque audio d'Instagram.
  </footer>
</div>

<script>
function fallbackCopy(text) {{
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.left = '-9999px';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try {{ ok = document.execCommand('copy'); }} catch (e) {{ ok = false; }}
  document.body.removeChild(ta);
  return ok;
}}
async function copyEl(btn, id, okText) {{
  const el = document.getElementById(id);
  if (!el) return;
  const text = el.innerText;
  let ok = false;
  if (navigator.clipboard && window.isSecureContext) {{
    try {{ await navigator.clipboard.writeText(text); ok = true; }} catch (e) {{ ok = fallbackCopy(text); }}
  }} else {{
    ok = fallbackCopy(text);
  }}
  const prev = btn.textContent;
  btn.textContent = ok ? okText : 'Copie impossible — sélectionne le texte';
  btn.classList.toggle('is-done', ok);
  setTimeout(() => {{ btn.textContent = prev; btn.classList.remove('is-done'); }}, 2200);
}}
</script>
</body>
</html>
"""
    with open(os.path.join(OUT, "index.html"), "w", encoding="utf-8") as fh:
        fh.write(page)
    print("wrote index.html, descriptions-a-copier.txt for", len(rows), "posts")


if __name__ == "__main__":
    main()
