// Anonymous visit counter: visits and unique visitors per quiz, for today
// (midnight to midnight, Paris time) and since the counter started.
// Visitors are only identified by a random ID kept in the browser (localStorage).
// No cookie, no IP address and no personal data are stored.
//
// Routes:
//   POST /api/visits/ping            { visitorId, quizId?, view?, app? } -> { ok, live, today }
//   GET  /api/analytics/quizzes                                     -> { ok, day, generatedAt, live, siteTodayVisitors, totals, installs, quizzes }
//
// App installs: a visitor who installs the PWA (appinstalled event) or opens
// the site in standalone mode is counted once in app_installs (anonymous id).

const VISITOR_RE = /^[A-Za-z0-9_-]{8,64}$/;
const QUIZ_RE = /^[a-z0-9-]{2,40}$/;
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
  // Clean up the first simple counter used before this schema existed.
  "DROP TABLE IF EXISTS quiz_visits",
];

export function createD1Store(db) {
  let schema = null;
  const runSchema = async () => {
    for (const sql of SCHEMA) {
      await db.prepare(sql).run();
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
    async recordPing({ day, now, visitorId, quizId, view, app = false }) {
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
      await ready();
      const daily = (await db.prepare("SELECT quiz_id, views, visitors FROM visits_daily WHERE day = ?").bind(day).all()).results ?? [];
      const totals = (await db.prepare("SELECT quiz_id, views, visitors, last_visit FROM quiz_totals").all()).results ?? [];
      const todayDistinct = await db
        .prepare("SELECT COUNT(DISTINCT visitor) AS n FROM visits_seen WHERE day = ? AND quiz_id <> ''")
        .bind(day)
        .first();
      const totalDistinct = await db.prepare("SELECT COUNT(DISTINCT visitor) AS n FROM quiz_seen").first();
      const installsRow = await db.prepare("SELECT COUNT(*) AS n FROM app_installs").first();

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
      };
    },
  };
}

export function createMemoryStore() {
  const SEP = "\u0000";
  const daily = new Map();
  const dailySeen = new Set();
  const totals = new Map();
  const quizSeen = new Set();
  const appInstalls = new Set();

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
    async recordPing({ day, now, visitorId, quizId, view, app = false }) {
      if (app) appInstalls.add(visitorId);
      const siteKey = `${day}${SEP}${SEP}${visitorId}`;
      if (!dailySeen.has(siteKey)) {
        dailySeen.add(siteKey);
        dailyRow(day, "").visitors += 1;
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
      };
    },
  };
}

export async function handleAnalyticsRequest({ method, pathname, body, store, live, quizExists, now = Date.now() }) {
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

    live.touch(visitorId, now);
    await store.recordPing({ day, now, visitorId, quizId: view ? quizId : "", view, app });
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
      },
    };
  }

  return { status: 404, data: { ok: false, error: "Not found." } };
}
