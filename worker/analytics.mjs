// Anonymous visit counter: visits and unique visitors per quiz, for today
// (midnight to midnight, Paris time) and since the counter started.
// Visitors are only identified by a random ID kept in the browser (localStorage).
// No cookie, no IP address and no personal data are stored.
//
// Routes:
//   POST /api/visits/ping            { visitorId, quizId?, view?, app?, lang?, source? } -> { ok, live, today }
//   GET  /api/analytics/quizzes                                     -> { ok, day, generatedAt, live, siteTodayVisitors, totals, installs, quizzes, sources, languages }
//
// App installs: a visitor who installs the PWA (appinstalled event) or opens
// the site in standalone mode is counted once in app_installs (anonymous id).
//
// Visit source: the browser sends a coarse source token (direct, google,
// instagram, ...) with its pings. The first source seen for a visitor each day
// is kept in source_daily and source_visitors. No referrer URL is stored.
// Quiz language: a quiz page view also carries lang (en, es, pt or fr), counted per
// day and since the start in lang_daily / lang_totals.
// Visit country: the 2-letter country code given by the Cloudflare edge
// (cf-ipcountry). The IP address itself is never read nor stored.

const VISITOR_RE = /^[A-Za-z0-9_-]{8,64}$/;
const QUIZ_RE = /^[a-z0-9-]{2,40}$/;
const LANG_RE = /^(en|es|pt|fr)$/;
const SOURCE_LIST = [
  "direct",
  "google",
  "bing",
  "duckduckgo",
  "search",
  "instagram",
  "facebook",
  "x",
  "tiktok",
  "youtube",
  "reddit",
  "linkedin",
  "whatsapp",
  "telegram",
  "pinterest",
  "snapchat",
  "threads",
  "other",
];
const SOURCE_SET = new Set(SOURCE_LIST);
const LANGUAGES = ["en", "es", "pt", "fr"];
const COUNTRY_RE = /^[A-Z]{2}$/;
// "XX" (unknown) and "T1" (Tor) are not counted as a country.
const UNKNOWN_COUNTRIES = new Set(["XX", "T1"]);

/** Keep a 2-letter country code from the edge, or return "". */
export function normalizeCountry(value) {
  const code = String(value || "").trim().toUpperCase();
  if (!COUNTRY_RE.test(code) || UNKNOWN_COUNTRIES.has(code)) return "";
  return code;
}
// Le client envoie un ping toutes les 5 minutes : la fenêtre couvre un ping manqué.
const LIVE_WINDOW_MS = 7 * 60 * 1000;
const LIVE_MAX_ENTRIES = 4000;

const dayFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Paris",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** Day key (YYYY-MM-DD) in Paris time. */
export function parisDay(date = new Date()) {
  return dayFormat.format(date);
}

/** Visitors seen in the last few minutes, kept in memory per server instance. */
export function createLiveTracker(nowFn = Date.now) {
  const seen = new Map();
  return {
    touch(visitorId, now = nowFn()) {
      seen.set(visitorId, now);
      if (seen.size > LIVE_MAX_ENTRIES) {
        for (const [id, ts] of seen) {
          if (now - ts > LIVE_WINDOW_MS) seen.delete(id);
        }
      }
    },
    count(now = nowFn()) {
      let live = 0;
      for (const [id, ts] of seen) {
        if (now - ts > LIVE_WINDOW_MS) seen.delete(id);
        else live += 1;
      }
      return live;
    },
  };
}

const SCHEMA = [
  "CREATE TABLE IF NOT EXISTS visits_daily (day TEXT NOT NULL, quiz_id TEXT NOT NULL DEFAULT '', views INTEGER NOT NULL DEFAULT 0, visitors INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, quiz_id))",
  "CREATE TABLE IF NOT EXISTS visits_seen (day TEXT NOT NULL, quiz_id TEXT NOT NULL, visitor TEXT NOT NULL, PRIMARY KEY (day, quiz_id, visitor))",
  "CREATE TABLE IF NOT EXISTS quiz_totals (quiz_id TEXT PRIMARY KEY, views INTEGER NOT NULL DEFAULT 0, visitors INTEGER NOT NULL DEFAULT 0, last_visit INTEGER NOT NULL DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS quiz_seen (quiz_id TEXT NOT NULL, visitor TEXT NOT NULL, PRIMARY KEY (quiz_id, visitor))",
  "CREATE TABLE IF NOT EXISTS app_installs (visitor TEXT PRIMARY KEY, first_seen INTEGER NOT NULL)",
  // First visit source of the day for each visitor, and unique visitors per source.
  "CREATE TABLE IF NOT EXISTS source_seen (day TEXT NOT NULL, visitor TEXT NOT NULL, source TEXT NOT NULL, PRIMARY KEY (day, visitor))",
  "CREATE TABLE IF NOT EXISTS source_daily (day TEXT NOT NULL, source TEXT NOT NULL, visitors INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, source))",
  "CREATE TABLE IF NOT EXISTS source_visitors (source TEXT NOT NULL, visitor TEXT NOT NULL, PRIMARY KEY (source, visitor))",
  // Quiz page views and unique visitors per language (en, es, pt, fr).
  "CREATE TABLE IF NOT EXISTS lang_daily (day TEXT NOT NULL, lang TEXT NOT NULL, views INTEGER NOT NULL DEFAULT 0, visitors INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, lang))",
  "CREATE TABLE IF NOT EXISTS lang_daily_seen (day TEXT NOT NULL, lang TEXT NOT NULL, visitor TEXT NOT NULL, PRIMARY KEY (day, lang, visitor))",
  "CREATE TABLE IF NOT EXISTS lang_totals (lang TEXT PRIMARY KEY, views INTEGER NOT NULL DEFAULT 0, visitors INTEGER NOT NULL DEFAULT 0, last_visit INTEGER NOT NULL DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS lang_seen_all (lang TEXT NOT NULL, visitor TEXT NOT NULL, PRIMARY KEY (lang, visitor))",
  // Visit country (2-letter code from the edge, never the IP address).
  "CREATE TABLE IF NOT EXISTS country_seen (day TEXT NOT NULL, visitor TEXT NOT NULL, country TEXT NOT NULL, PRIMARY KEY (day, visitor))",
  "CREATE TABLE IF NOT EXISTS country_daily (day TEXT NOT NULL, country TEXT NOT NULL, visitors INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, country))",
  "CREATE TABLE IF NOT EXISTS country_visitors (country TEXT NOT NULL, visitor TEXT NOT NULL, PRIMARY KEY (country, visitor))",
  // Clean up the first simple counter used before this schema existed.
  "DROP TABLE IF EXISTS quiz_visits",
];

export function createD1Store(db) {
  let schema = null;
  const runSchema = async () => {
    // Run all statements at once, and let one failure (new table, concurrent
    // DDL, ...) pass without blocking the older tables the visit counter uses.
    await Promise.allSettled(SCHEMA.map((sql) => db.prepare(sql).run()));
  };
  // Stats are optional: a slow or failing query must not hide the rest, and
  // the dashboard must still get an answer instead of a 500.
  const safeAll = async (sql, ...args) => {
    try {
      return (await db.prepare(sql).bind(...args).all()).results ?? [];
    } catch (error) {
      return [];
    }
  };
  const safeFirst = async (sql, ...args) => {
    try {
      return (await db.prepare(sql).bind(...args).first()) ?? null;
    } catch (error) {
      return null;
    }
  };
  const ready = () => {
    if (!schema) {
      schema = runSchema().catch((error) => {
        schema = null;
        throw error;
      });
    }
    return schema;
  };

  return {
    async recordPing({ day, now, visitorId, quizId, view, app = false, source = "", lang = "", country = "" }) {
      await ready();

      if (app) {
        await db
          .prepare("INSERT OR IGNORE INTO app_installs (visitor, first_seen) VALUES (?, ?)")
          .bind(visitorId, now)
          .run();
      }

      // Unique visitor on the site for this day.
      const siteSeen = await db
        .prepare("INSERT OR IGNORE INTO visits_seen (day, quiz_id, visitor) VALUES (?, '', ?)")
        .bind(day, visitorId)
        .run();
      if ((siteSeen.meta?.changes ?? 0) > 0) {
        await db
          .prepare(
            "INSERT INTO visits_daily (day, quiz_id, views, visitors) VALUES (?, '', 0, 1) ON CONFLICT(day, quiz_id) DO UPDATE SET visitors = visitors + 1",
          )
          .bind(day)
          .run();
      }

      // Visit source: only the first known source of the day counts for a visitor.
      if (source && SOURCE_SET.has(source)) {
        const firstSource = await db
          .prepare("INSERT OR IGNORE INTO source_seen (day, visitor, source) VALUES (?, ?, ?)")
          .bind(day, visitorId, source)
          .run();
        if ((firstSource.meta?.changes ?? 0) > 0) {
          await db
            .prepare(
              "INSERT INTO source_daily (day, source, visitors) VALUES (?, ?, 1) ON CONFLICT(day, source) DO UPDATE SET visitors = visitors + 1",
            )
            .bind(day, source)
            .run();
          await db
            .prepare("INSERT OR IGNORE INTO source_visitors (source, visitor) VALUES (?, ?)")
            .bind(source, visitorId)
            .run();
        }
      }

      // Visit country: only the first known country of the day counts for a visitor.
      const countryCode = normalizeCountry(country);
      if (countryCode) {
        const firstCountry = await db
          .prepare("INSERT OR IGNORE INTO country_seen (day, visitor, country) VALUES (?, ?, ?)")
          .bind(day, visitorId, countryCode)
          .run();
        if ((firstCountry.meta?.changes ?? 0) > 0) {
          await db
            .prepare(
              "INSERT INTO country_daily (day, country, visitors) VALUES (?, ?, 1) ON CONFLICT(day, country) DO UPDATE SET visitors = visitors + 1",
            )
            .bind(day, countryCode)
            .run();
          await db
            .prepare("INSERT OR IGNORE INTO country_visitors (country, visitor) VALUES (?, ?)")
            .bind(countryCode, visitorId)
            .run();
        }
      }

      if (!view || !quizId) return;

      // A quiz page view: daily views and unique visitors.
      await db
        .prepare(
          "INSERT INTO visits_daily (day, quiz_id, views, visitors) VALUES (?, ?, 1, 0) ON CONFLICT(day, quiz_id) DO UPDATE SET views = views + 1",
        )
        .bind(day, quizId)
        .run();
      const dailySeen = await db
        .prepare("INSERT OR IGNORE INTO visits_seen (day, quiz_id, visitor) VALUES (?, ?, ?)")
        .bind(day, quizId, visitorId)
        .run();
      if ((dailySeen.meta?.changes ?? 0) > 0) {
        await db
          .prepare("UPDATE visits_daily SET visitors = visitors + 1 WHERE day = ? AND quiz_id = ?")
          .bind(day, quizId)
          .run();
      }

      // All-time views, last visit and unique visitors for this quiz.
      await db
        .prepare(
          "INSERT INTO quiz_totals (quiz_id, views, visitors, last_visit) VALUES (?, 1, 0, ?) ON CONFLICT(quiz_id) DO UPDATE SET views = views + 1, last_visit = excluded.last_visit",
        )
        .bind(quizId, now)
        .run();
      const allTimeSeen = await db
        .prepare("INSERT OR IGNORE INTO quiz_seen (quiz_id, visitor) VALUES (?, ?)")
        .bind(quizId, visitorId)
        .run();
      if ((allTimeSeen.meta?.changes ?? 0) > 0) {
        await db.prepare("UPDATE quiz_totals SET visitors = visitors + 1 WHERE quiz_id = ?").bind(quizId).run();
      }

      // Quiz page views and unique visitors per language.
      if (lang && LANG_RE.test(lang)) {
        await db
          .prepare(
            "INSERT INTO lang_daily (day, lang, views, visitors) VALUES (?, ?, 1, 0) ON CONFLICT(day, lang) DO UPDATE SET views = views + 1",
          )
          .bind(day, lang)
          .run();
        const langDaySeen = await db
          .prepare("INSERT OR IGNORE INTO lang_daily_seen (day, lang, visitor) VALUES (?, ?, ?)")
          .bind(day, lang, visitorId)
          .run();
        if ((langDaySeen.meta?.changes ?? 0) > 0) {
          await db
            .prepare("UPDATE lang_daily SET visitors = visitors + 1 WHERE day = ? AND lang = ?")
            .bind(day, lang)
            .run();
        }
        await db
          .prepare(
            "INSERT INTO lang_totals (lang, views, visitors, last_visit) VALUES (?, 1, 0, ?) ON CONFLICT(lang) DO UPDATE SET views = views + 1, last_visit = excluded.last_visit",
          )
          .bind(lang, now)
          .run();
        const langAllSeen = await db
          .prepare("INSERT OR IGNORE INTO lang_seen_all (lang, visitor) VALUES (?, ?)")
          .bind(lang, visitorId)
          .run();
        if ((langAllSeen.meta?.changes ?? 0) > 0) {
          await db.prepare("UPDATE lang_totals SET visitors = visitors + 1 WHERE lang = ?").bind(lang).run();
        }
      }
    },

    async siteVisitorsToday(day) {
      await ready();
      const row = await db
        .prepare("SELECT visitors FROM visits_daily WHERE day = ? AND quiz_id = ''")
        .bind(day)
        .first();
      return row?.visitors ?? 0;
    },

    async report(day) {
      // Read-only path: no schema work here, every query runs in parallel and
      // falls back to an empty result if D1 is slow or a table is missing.
      const [
        daily,
        totals,
        todayDistinct,
        totalDistinct,
        installsRow,
        sourceDaily,
        sourceTotals,
        langDaily,
        langTotals,
        countryDaily,
        countryTotals,
      ] = await Promise.all([
          safeAll("SELECT quiz_id, views, visitors FROM visits_daily WHERE day = ?", day),
          safeAll("SELECT quiz_id, views, visitors, last_visit FROM quiz_totals"),
          safeFirst("SELECT COUNT(DISTINCT visitor) AS n FROM visits_seen WHERE day = ? AND quiz_id <> ''", day),
          safeFirst("SELECT COUNT(DISTINCT visitor) AS n FROM quiz_seen"),
          safeFirst("SELECT COUNT(*) AS n FROM app_installs"),
          safeAll("SELECT source, visitors FROM source_daily WHERE day = ?", day),
          safeAll("SELECT source, COUNT(*) AS visitors FROM source_visitors GROUP BY source"),
          safeAll("SELECT lang, views, visitors FROM lang_daily WHERE day = ?", day),
          safeAll("SELECT lang, views, visitors FROM lang_totals"),
          safeAll("SELECT country, visitors FROM country_daily WHERE day = ?", day),
          safeAll("SELECT country, COUNT(*) AS visitors FROM country_visitors GROUP BY country"),
        ]);

      const byQuiz = new Map();
      const ensure = (id) => {
        let quiz = byQuiz.get(id);
        if (!quiz) {
          quiz = { id, todayViews: 0, todayVisitors: 0, totalViews: 0, totalVisitors: 0, lastVisit: 0 };
          byQuiz.set(id, quiz);
        }
        return quiz;
      };

      let siteTodayVisitors = 0;
      let todayViews = 0;
      for (const row of daily) {
        if (row.quiz_id === "") {
          siteTodayVisitors = row.visitors;
          continue;
        }
        const quiz = ensure(row.quiz_id);
        quiz.todayViews = row.views;
        quiz.todayVisitors = row.visitors;
        todayViews += row.views;
      }

      let totalViews = 0;
      for (const row of totals) {
        const quiz = ensure(row.quiz_id);
        quiz.totalViews = row.views;
        quiz.totalVisitors = row.visitors;
        quiz.lastVisit = row.last_visit;
        totalViews += row.views;
      }

      const quizzes = Array.from(byQuiz.values()).sort(
        (a, b) => b.totalViews - a.totalViews || b.todayViews - a.todayViews || a.id.localeCompare(b.id),
      );

      const sources = buildSources(sourceDaily, sourceTotals);
      const languages = buildLanguages(langDaily, langTotals);
      const countries = buildCountries(countryDaily, countryTotals);

      return {
        siteTodayVisitors,
        totals: {
          todayViews,
          todayVisitors: todayDistinct?.n ?? 0,
          totalViews,
          totalVisitors: totalDistinct?.n ?? 0,
        },
        installs: {
          total: installsRow?.n ?? 0,
        },
        quizzes,
        sources,
        languages,
        countries,
      };
    },
  };
}

/** Merge daily and all-time country rows into the API shape. */
function buildCountries(dailyRows, totalRows) {
  const byCountry = new Map();
  const ensure = (id) => {
    let row = byCountry.get(id);
    if (!row) {
      row = { id, todayVisitors: 0, totalVisitors: 0 };
      byCountry.set(id, row);
    }
    return row;
  };
  for (const row of dailyRows) {
    const id = normalizeCountry(row.country);
    if (id) ensure(id).todayVisitors = row.visitors;
  }
  for (const row of totalRows) {
    const id = normalizeCountry(row.country);
    if (id) ensure(id).totalVisitors = row.visitors;
  }
  return Array.from(byCountry.values()).sort(
    (a, b) => b.totalVisitors - a.totalVisitors || b.todayVisitors - a.todayVisitors || a.id.localeCompare(b.id),
  );
}

/** Merge daily and all-time source rows into the API shape. */
function buildSources(dailyRows, totalRows) {
  const bySource = new Map();
  const ensure = (id) => {
    let row = bySource.get(id);
    if (!row) {
      row = { id, todayVisitors: 0, totalVisitors: 0 };
      bySource.set(id, row);
    }
    return row;
  };
  for (const row of dailyRows) {
    if (SOURCE_SET.has(row.source)) ensure(row.source).todayVisitors = row.visitors;
  }
  for (const row of totalRows) {
    if (SOURCE_SET.has(row.source)) ensure(row.source).totalVisitors = row.visitors;
  }
  return Array.from(bySource.values()).sort(
    (a, b) => b.totalVisitors - a.totalVisitors || b.todayVisitors - a.todayVisitors || a.id.localeCompare(b.id),
  );
}

/** Merge daily and all-time language rows into the API shape (en, es, pt and fr always present). */
function buildLanguages(dailyRows, totalRows) {
  const byLang = new Map();
  for (const id of LANGUAGES) {
    byLang.set(id, { id, todayViews: 0, todayVisitors: 0, totalViews: 0, totalVisitors: 0 });
  }
  for (const row of dailyRows) {
    const item = byLang.get(row.lang);
    if (!item) continue;
    item.todayViews = row.views;
    item.todayVisitors = row.visitors;
  }
  for (const row of totalRows) {
    const item = byLang.get(row.lang);
    if (!item) continue;
    item.totalViews = row.views;
    item.totalVisitors = row.visitors;
  }
  return LANGUAGES.map((id) => byLang.get(id));
}

export function createMemoryStore() {
  const SEP = "\u0000";
  const daily = new Map();
  const dailySeen = new Set();
  const totals = new Map();
  const quizSeen = new Set();
  const appInstalls = new Set();
  const sourceDay = new Map();
  const sourceDaySeen = new Set();
  const sourceVisitors = new Map();
  const langDay = new Map();
  const langDaySeen = new Set();
  const langTotals = new Map();
  const langAllSeen = new Set();
  const countryDay = new Map();
  const countryDaySeen = new Set();
  const countryVisitors = new Map();

  const dailyRow = (day, quizId) => {
    const key = `${day}${SEP}${quizId}`;
    let row = daily.get(key);
    if (!row) {
      row = { views: 0, visitors: 0 };
      daily.set(key, row);
    }
    return row;
  };

  return {
    async recordPing({ day, now, visitorId, quizId, view, app = false, source = "", lang = "", country = "" }) {
      if (app) appInstalls.add(visitorId);
      const siteKey = `${day}${SEP}${SEP}${visitorId}`;
      if (!dailySeen.has(siteKey)) {
        dailySeen.add(siteKey);
        dailyRow(day, "").visitors += 1;
      }
      if (source && SOURCE_SET.has(source)) {
        const sDayKey = `${day}${SEP}${visitorId}`;
        if (!sourceDaySeen.has(sDayKey)) {
          sourceDaySeen.add(sDayKey);
          sourceDay.set(`${day}${SEP}${source}`, (sourceDay.get(`${day}${SEP}${source}`) || 0) + 1);
          sourceVisitors.set(source, (sourceVisitors.get(source) || 0) + 1);
        }
      }
      const countryCode = normalizeCountry(country);
      if (countryCode) {
        const cDayKey = `${day}${SEP}${visitorId}`;
        if (!countryDaySeen.has(cDayKey)) {
          countryDaySeen.add(cDayKey);
          countryDay.set(countryCode, (countryDay.get(countryCode) || 0) + 1);
          let set = countryVisitors.get(countryCode);
          if (!set) {
            set = new Set();
            countryVisitors.set(countryCode, set);
          }
          set.add(visitorId);
        }
      }
      if (!view || !quizId) return;

      dailyRow(day, quizId).views += 1;
      const dKey = `${day}${SEP}${quizId}${SEP}${visitorId}`;
      if (!dailySeen.has(dKey)) {
        dailySeen.add(dKey);
        dailyRow(day, quizId).visitors += 1;
      }

      let total = totals.get(quizId);
      if (!total) {
        total = { views: 0, visitors: 0, lastVisit: 0 };
        totals.set(quizId, total);
      }
      total.views += 1;
      total.lastVisit = now;
      const aKey = `${quizId}${SEP}${visitorId}`;
      if (!quizSeen.has(aKey)) {
        quizSeen.add(aKey);
        total.visitors += 1;
      }

      if (lang && LANG_RE.test(lang)) {
        const lKey = `${day}${SEP}${lang}`;
        let lrow = langDay.get(lKey);
        if (!lrow) {
          lrow = { views: 0, visitors: 0 };
          langDay.set(lKey, lrow);
        }
        lrow.views += 1;
        const ldKey = `${day}${SEP}${lang}${SEP}${visitorId}`;
        if (!langDaySeen.has(ldKey)) {
          langDaySeen.add(ldKey);
          lrow.visitors += 1;
        }
        let ltotal = langTotals.get(lang);
        if (!ltotal) {
          ltotal = { views: 0, visitors: 0, lastVisit: 0 };
          langTotals.set(lang, ltotal);
        }
        ltotal.views += 1;
        ltotal.lastVisit = now;
        const laKey = `${lang}${SEP}${visitorId}`;
        if (!langAllSeen.has(laKey)) {
          langAllSeen.add(laKey);
          ltotal.visitors += 1;
        }
      }
    },

    async siteVisitorsToday(day) {
      return daily.get(`${day}${SEP}`)?.visitors ?? 0;
    },

    async report(day) {
      const byQuiz = new Map();
      const ensure = (id) => {
        let quiz = byQuiz.get(id);
        if (!quiz) {
          quiz = { id, todayViews: 0, todayVisitors: 0, totalViews: 0, totalVisitors: 0, lastVisit: 0 };
          byQuiz.set(id, quiz);
        }
        return quiz;
      };

      let siteTodayVisitors = 0;
      let todayViews = 0;
      for (const [key, row] of daily) {
        const [rowDay, quizId] = key.split(SEP);
        if (rowDay !== day) continue;
        if (!quizId) {
          siteTodayVisitors = row.visitors;
          continue;
        }
        const quiz = ensure(quizId);
        quiz.todayViews = row.views;
        quiz.todayVisitors = row.visitors;
        todayViews += row.views;
      }

      let totalViews = 0;
      for (const [quizId, total] of totals) {
        const quiz = ensure(quizId);
        quiz.totalViews = total.views;
        quiz.totalVisitors = total.visitors;
        quiz.lastVisit = total.lastVisit;
        totalViews += total.views;
      }

      const todaySet = new Set();
      for (const key of dailySeen) {
        const [seenDay, quizId, visitor] = key.split(SEP);
        if (seenDay === day && quizId) todaySet.add(visitor);
      }
      const totalSet = new Set();
      for (const key of quizSeen) {
        const [, visitor] = key.split(SEP);
        totalSet.add(visitor);
      }

      const quizzes = Array.from(byQuiz.values()).sort(
        (a, b) => b.totalViews - a.totalViews || b.todayViews - a.todayViews || a.id.localeCompare(b.id),
      );

      const sourceDaily = [];
      const sourceTotals = [];
      for (const [key, visitors] of sourceDay) {
        const [rowDay, src] = key.split(SEP);
        if (rowDay === day) sourceDaily.push({ source: src, visitors });
      }
      for (const [src, visitors] of sourceVisitors) sourceTotals.push({ source: src, visitors });

      const langDailyRows = [];
      const langTotalRows = [];
      for (const [key, row] of langDay) {
        const [rowDay, lg] = key.split(SEP);
        if (rowDay === day) langDailyRows.push({ lang: lg, views: row.views, visitors: row.visitors });
      }
      for (const [lg, total] of langTotals) {
        langTotalRows.push({ lang: lg, views: total.views, visitors: total.visitors });
      }

      const countryDailyRows = [];
      const countryTotalRows = [];
      for (const [code, visitors] of countryDay) {
        countryDailyRows.push({ country: code, visitors });
      }
      for (const [code, set] of countryVisitors) {
        countryTotalRows.push({ country: code, visitors: set.size });
      }

      return {
        siteTodayVisitors,
        totals: {
          todayViews,
          todayVisitors: todaySet.size,
          totalViews,
          totalVisitors: totalSet.size,
        },
        installs: {
          total: appInstalls.size,
        },
        quizzes,
        sources: buildSources(sourceDaily, sourceTotals),
        languages: buildLanguages(langDailyRows, langTotalRows),
        countries: buildCountries(countryDailyRows, countryTotalRows),
      };
    },
  };
}

export async function handleAnalyticsRequest({ method, pathname, body, store, live, quizExists, country = "", now = Date.now() }) {
  const day = parisDay(new Date(now));

  if (pathname === "/api/visits/ping") {
    if (method !== "POST") return { status: 405, data: { ok: false, error: "Method not allowed." } };

    const visitorId = typeof body?.visitorId === "string" ? body.visitorId : "";
    if (!VISITOR_RE.test(visitorId)) return { status: 400, data: { ok: false, error: "Bad visitor id." } };

    let quizId = "";
    let view = false;
    if (typeof body?.quizId === "string" && body.quizId !== "") {
      quizId = body.quizId;
      if (!QUIZ_RE.test(quizId)) return { status: 400, data: { ok: false, error: "Bad quiz id." } };
      view = body.view === true;
      if (view && quizExists && !(await quizExists(quizId))) {
        return { status: 404, data: { ok: false, error: "Unknown quiz." } };
      }
    }

    const app = body?.app === true;
    const source = typeof body?.source === "string" && SOURCE_SET.has(body.source) ? body.source : "";
    const lang = view && typeof body?.lang === "string" && LANG_RE.test(body.lang) ? body.lang : "";

    live.touch(visitorId, now);
    await store.recordPing({
      day,
      now,
      visitorId,
      quizId: view ? quizId : "",
      view,
      app,
      source,
      lang,
      country: normalizeCountry(country),
    });
    return {
      status: 200,
      data: { ok: true, live: live.count(now), today: await store.siteVisitorsToday(day) },
    };
  }

  if (pathname === "/api/analytics/quizzes") {
    if (method !== "GET") return { status: 405, data: { ok: false, error: "Method not allowed." } };
    const report = await store.report(day);
    return {
      status: 200,
      data: {
        ok: true,
        day,
        generatedAt: now,
        live: live.count(now),
        siteTodayVisitors: report.siteTodayVisitors,
        totals: report.totals,
        installs: report.installs,
        quizzes: report.quizzes,
        sources: report.sources,
        languages: report.languages,
        countries: report.countries,
      },
    };
  }

  return { status: 404, data: { ok: false, error: "Not found." } };
}
