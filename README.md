# Three Lions Quiz

A football quiz site with an England-inspired look: 150 quizzes, 7763
questions, four formats and four game modes. The site is available in English,
in Spanish, in Portuguese and in French (all 150 quizzes and the whole interface are translated). All twenty Premier League clubs,
all twenty-four Championship clubs, all twenty-four League One clubs, all twenty-four League Two clubs, the twelve amateur clubs (South Liverpool,
Moorside Rangers, Heaton Stannington, Abbey Hey, Headingley AFC, Maltby Main, AFC Totton, Romsey Town, Fordingbridge Turks, Wareham Rangers, Lyndhurst and Cobham FC), Boca Juniors, River Plate, Independiente, Racing Club, Flamengo, Palmeiras, Corinthians, São Paulo, Vasco da Gama, Santos, Peñarol and Nottingham Forest FC de Macul in Latin America, E.C. Maresia (Capão Redondo, in the Brazil Amateur sub-tab) and the twenty-seven European clubs from
seven countries have 53 questions; the Boxing Day quiz, the stadiums quiz, the Manchester City scorers quiz and the Arsenal scorers quiz (Football culture) have 30, the England quiz has 24, and the Nottingham Forest FC de Macul quiz and the Manchester City vs Tottenham quiz (News) have 20.

## What is inside

  - `/` — English hub page with tabs for News, Premier League, Championship, League One, League Two, Amateur Club, Europe, Latin America, Three Lions and Football culture. The News tab holds the matchday quiz on the big Premier League game of the weekend (Manchester City vs Tottenham, 3 January 2027). The Europe tab has one sub-tab per country (Spain, Portugal, France, Italy, Germany, Netherlands, Scotland); the Latin America tab has four sub-tabs (Argentina: Boca Juniors, River Plate, Independiente and Racing Club; Brazil: Pro — Flamengo, Palmeiras, Corinthians, São Paulo, Vasco da Gama and Santos — and Amateur — E.C. Maresia; Uruguay: Peñarol; Chile: Nottingham Forest FC de Macul).
- `/es/` — Spanish hub page (same tabs and countries).
- `/pt/` — Portuguese hub page (same tabs and countries).
- `/fr/` — French hub page (same tabs and countries). Four flag buttons in the top bar (English, Español, Português, Français) switch language on the hub and on every quiz page.
- `/quiz/<slug>/` — one playable quiz per club or competition (English).
- `/es/quiz/<slug>/` — the Spanish version of each quiz.
- `/pt/quiz/<slug>/` — the Portuguese version of each quiz.
- `/fr/quiz/<slug>/` — the French version of each quiz.
- Four formats, each with its own difficulty mix:
  - Warm-up: 8 questions, 25 s, 5 easy / 3 medium.
  - Starter: 10 questions, 20 s, 3 easy / 4 medium / 3 expert.
  - Legend: 12 questions, 15 s, 1 easy / 4 medium / 7 expert.
  - Marathon: 30 questions, 20 s, 8 easy / 12 medium / 10 expert. On the
    24-question and 20-question banks it is capped at the size of the bank.
- Four game modes:
  - Solo: one player, with a countdown and speed bonus.
  - Duel: two players on one phone, taking alternate questions.
  - Multi: two to four players on one phone, taking turns. The total is
    rounded down to a multiple of the number of players so everyone gets the
    same number of questions.
  - Online: two to four players in a room, each on their own phone. Everyone
    answers the same question at the same time. The server owns the timer,
    answers, scores and ranking. After each reveal the room advances on its
    own, and the host can skip ahead. The host can start a rematch.
- Hall of fame: the top five solo scores are saved in the browser.
- Every answer comes with a short fact, and the result screen has a full answer
  sheet. Online results include the room ranking and the answer sheet.

Question banks are JSON files in `public/assets/data/` (English),
`public/assets/data/es/` (Spanish), `public/assets/data/pt/` (Portuguese) and
`public/assets/data/fr/` (French).
Site metadata, colours and copy live in `scripts/site-data.mjs`. Spanish static
copy lives in `scripts/site-data-es.mjs` and `scripts/es-meta/<slug>.json`;
Portuguese static copy lives in `scripts/site-data-pt.mjs` and
`scripts/pt-meta/<slug>.json`; French static copy lives in
`scripts/site-data-fr.mjs` and `scripts/fr-meta/<slug>.json`. Online rooms load
the bank in the language sent by the client (`lang: "es"`, `lang: "pt"` or
`lang: "fr"`), so Spanish, Portuguese and French rooms ask questions in that
language.

## Run locally

```sh
bun install
bun run dev
```

`dev` regenerates the hub and quiz pages before it starts Vite on `0.0.0.0`.
The Vite dev and preview servers expose the online room API at `/api/room/*`
through `worker/rooms.mjs`. Rooms are kept in memory and expire after a period
of inactivity.

## Build and publish

```sh
bun run build
bun run preview
```

The build regenerates the pages and writes `dist/`. The Cloudflare Worker in
`worker/index.js` serves the built assets through the `ASSETS` binding and
routes `/api/room/*` to `worker/rooms.mjs`. Its room storage is in memory per
Worker isolate, so online rooms work for live games but are not durable across
isolates. Any static host can serve `dist/`, but online rooms need the Worker or
another server that implements the room API.

An invite link uses `?room=CODE` on a quiz page and opens the Online setup with
the room code filled in.

## Edit the quiz content

1. Change a question bank in `public/assets/data/<slug>.json`. For the Spanish
   and Portuguese versions, change `public/assets/data/es/<slug>.json`,
   `public/assets/data/pt/<slug>.json` and `public/assets/data/fr/<slug>.json`
   as well; keep the same order, levels and answer indices.
2. Change titles, colours or poster text in `scripts/site-data.mjs` (English),
   `scripts/es-meta/<slug>.json` (Spanish), `scripts/pt-meta/<slug>.json`
   (Portuguese) and `scripts/fr-meta/<slug>.json` (French).
3. Run `bun run pages` (or `bun run dev` / `bun run build`) to regenerate the
   English, Spanish, Portuguese and French static HTML. The generator checks that every
   bank has at least 20 valid questions with four options and a valid answer
   index.
4. Run `node scripts/validate-es.mjs`, `node scripts/validate-pt.mjs` and
   `node scripts/validate-fr.mjs` to compare the Spanish, Portuguese and French
   banks with the English ones (same count, levels and answer indices,
   translated text).

All quizzes are unofficial, fan-made and not linked to the FA, the Premier
League, the EFL or any club.
