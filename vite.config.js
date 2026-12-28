import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { handleRoomRequest } from "./worker/rooms.mjs";
import { createLiveTracker, createMemoryStore, handleAnalyticsRequest } from "./worker/analytics.mjs";

const dataDir = fileURLToPath(new URL("./public/assets/data/", import.meta.url));
const quizDir = fileURLToPath(new URL("./public/quiz/", import.meta.url));
const quizEsDir = fileURLToPath(new URL("./public/es/quiz/", import.meta.url));
const quizPtDir = fileURLToPath(new URL("./public/pt/quiz/", import.meta.url));
const quizFrDir = fileURLToPath(new URL("./public/fr/quiz/", import.meta.url));

async function loadBank(quizId, lang = "en") {
  if (!/^[a-z0-9-]+$/.test(quizId)) throw new Error("Bad quiz id");
  const langDir = lang === "es" ? "es/" : lang === "pt" ? "pt/" : lang === "fr" ? "fr/" : "";
  return JSON.parse(readFileSync(`${dataDir}${langDir}${quizId}.json`, "utf8"));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) {
        reject(new Error("Body too large"));
        req.destroy();
      }
    });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch (error) {
        reject(error);
      }
    });
    req.on("error", reject);
  });
}

/**
 * Online rooms API for /api/room/*.
 * The same handler is used by the Cloudflare Worker in worker/index.js.
 */
function roomApi() {
  const attach = (server) => {
    server.middlewares.use(async (req, res, next) => {
      if (!req.url) return next();
      let url;
      try {
        url = new URL(req.url, "http://localhost");
      } catch (error) {
        return next();
      }
      if (!url.pathname.startsWith("/api/room/")) return next();

      let body = {};
      if (req.method === "POST") {
        try {
          body = await readJsonBody(req);
        } catch (error) {
          res.statusCode = 400;
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.setHeader("Cache-Control", "no-store");
          res.end(JSON.stringify({ ok: false, error: "Bad request body." }));
          return;
        }
      }

      try {
        const result = await handleRoomRequest({
          method: req.method,
          pathname: url.pathname,
          searchParams: url.searchParams,
          body,
          loadBank,
        });
        res.statusCode = result.status;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        res.end(JSON.stringify(result.data));
      } catch (error) {
        res.statusCode = 500;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        res.end(JSON.stringify({ ok: false, error: "Room server error." }));
      }
    });
  };
  return {
    name: "quiz-room-api",
    configureServer(server) {
      attach(server);
    },
    configurePreviewServer(server) {
      attach(server);
    },
  };
}

/**
 * The quiz pages are static HTML files inside public/quiz/<slug>/index.html.
 * Vite's dev and preview servers fall back to the root index.html for clean
 * URLs such as /quiz/arsenal/, so rewrite those requests to the real file.
 */
function cleanQuizUrls() {
  const rewrite = (req, res) => {
    if (!req.url) return true;
    const analyticsPath = req.url.split("?")[0];
    if (analyticsPath === "/analytics" || analyticsPath === "/analytics/") {
      const query = req.url.includes("?") ? req.url.slice(req.url.indexOf("?")) : "";
      req.url = `/analytics/index.html${query}`;
      return true;
    }
    const match = req.url.match(/^(\/(?:es|pt|fr))?\/quiz\/([a-z0-9-]+)\/?(?:\?.*)?$/);
    if (!match) return true;
    const prefix = match[1] ? match[1].slice(1) : "";
    const lang = prefix || "en";
    const slug = match[2];
    const baseDir = lang === "es" ? quizEsDir : lang === "pt" ? quizPtDir : lang === "fr" ? quizFrDir : quizDir;
    const homeHref = lang === "en" ? "/" : `/${lang}/`;
    if (!existsSync(join(baseDir, slug, "index.html"))) {
      const notFound = {
        en: { title: "Quiz not found", body: "This quiz is no longer on the site.", link: "See all quizzes" },
        es: { title: "Quiz no encontrado", body: "Este quiz ya no está en el sitio.", link: "Ver todos los quizzes" },
        pt: { title: "Quiz não encontrado", body: "Este quiz já não está no site.", link: "Ver todos os quizzes" },
        fr: { title: "Quiz introuvable", body: "Ce quiz n'est plus sur le site.", link: "Voir tous les quizzes" },
      }[lang];
      res.statusCode = 404;
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.end(
        `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${notFound.title} — Three Lions Quiz</title></head>` +
          '<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#0b1020;color:#fff5e4;font-family:system-ui,sans-serif;text-align:center">' +
          `<main><p style="letter-spacing:.2em;text-transform:uppercase;font-size:.75rem;color:#f2c14e">Three Lions Quiz</p><h1>${notFound.title}</h1>` +
          `<p>${notFound.body}</p><p><a href="${homeHref}" style="color:#f2c14e">${notFound.link}</a></p></main></body></html>`,
      );
      return false;
    }
    const query = req.url.includes("?") ? req.url.slice(req.url.indexOf("?")) : "";
    req.url = `${prefix ? `/${prefix}` : ""}/quiz/${slug}/index.html${query}`;
    return true;
  };
  return {
    name: "clean-quiz-urls",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (rewrite(req, res)) next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        if (rewrite(req, res)) next();
      });
    },
  };
}

/**
 * Per-quiz visit counter for local dev and preview.
 * Production uses the same handler with D1 in worker/index.js; locally the
 * counts live in memory and reset when the server restarts.
 */
function analyticsApi() {
  const store = createMemoryStore();
  const live = createLiveTracker();
  const quizExists = async (slug) => existsSync(join(dataDir, `${slug}.json`));
  const attach = (server) => {
    server.middlewares.use(async (req, res, next) => {
      if (!req.url) return next();
      let url;
      try {
        url = new URL(req.url, "http://localhost");
      } catch (error) {
        return next();
      }
      if (!url.pathname.startsWith("/api/visits/") && !url.pathname.startsWith("/api/analytics/")) return next();

      let body = {};
      if (req.method === "POST") {
        try {
          body = await readJsonBody(req);
        } catch (error) {
          res.statusCode = 400;
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.setHeader("Cache-Control", "no-store");
          res.end(JSON.stringify({ ok: false, error: "Bad request body." }));
          return;
        }
      }

      try {
        const result = await handleAnalyticsRequest({
          method: req.method,
          pathname: url.pathname,
          body,
          store,
          live,
          quizExists,
        });
        res.statusCode = result.status;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        res.end(JSON.stringify(result.data));
      } catch (error) {
        res.statusCode = 500;
        res.setHeader("Content-Type", "application/json; charset=utf-8");
        res.setHeader("Cache-Control", "no-store");
        res.end(JSON.stringify({ ok: false, error: "Analytics storage error." }));
      }
    });
  };
  return {
    name: "quiz-analytics-api",
    configureServer(server) {
      attach(server);
    },
    configurePreviewServer(server) {
      attach(server);
    },
  };
}

export default defineConfig({
  plugins: [roomApi(), analyticsApi(), cleanQuizUrls()],
});
