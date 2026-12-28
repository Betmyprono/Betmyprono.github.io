import { handleRoomRequest } from "./rooms.mjs";
import { createD1Store, createLiveTracker, handleAnalyticsRequest } from "./analytics.mjs";

// Online rooms live in memory in this isolate. They are fine for local wrangler
// runs and single-isolate previews; a production multiplayer deployment should
// move the room store to a durable backend.
const loadBankFromAssets = (request, env) => async (quizId, lang = "en") => {
  if (!/^[a-z0-9-]+$/.test(quizId)) throw new Error("Bad quiz id");
  const dataPath =
    lang === "es" || lang === "pt" || lang === "fr" ? `/assets/data/${lang}/${quizId}.json` : `/assets/data/${quizId}.json`;
  const bankUrl = new URL(dataPath, request.url);
  const response = await env.ASSETS.fetch(new Request(bankUrl, { method: "GET" }));
  if (!response.ok) throw new Error(`Bank not found: ${quizId}`);
  return response.json();
};

// Static site on GitHub Pages / Netlify calls this Worker from another origin.
const ALLOWED_ORIGINS = [
  "https://betmyprono.github.io",
  "https://www.betmyprono.github.io",
];
// Any Netlify site (https://<name>.netlify.app), for test deployments.
const NETLIFY_ORIGIN = /^https:\/\/[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.netlify\.app$/;

const isAllowedOrigin = (origin) =>
  ALLOWED_ORIGINS.includes(origin) || NETLIFY_ORIGIN.test(origin);

// The quiz stats are public read-only data: any https page may read them
// (GitHub Pages, Netlify, previews, the analytics dashboard itself).
const isPublicAnalyticsRead = (request, url) =>
  request.method === "GET" && url.pathname.startsWith("/api/analytics/");

const httpsOrigin = (origin) => typeof origin === "string" && /^https:\/\/[^\s]+$/.test(origin);

const corsHeaders = (request, url = null) => {
  const origin = request.headers.get("Origin");
  const allowed = isAllowedOrigin(origin) || (url && isPublicAnalyticsRead(request, url) && httpsOrigin(origin));
  if (!origin || !allowed) return {};
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
};

const withCors = (response, request, url = null) => {
  const headers = Object.entries(corsHeaders(request, url));
  if (!headers.length) return response;
  const out = new Response(response.body, response);
  for (const [name, value] of headers) out.headers.set(name, value);
  return out;
};

const analyticsJson = (data, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store" } });

// One D1 store per database binding, so the schema check runs once per isolate.
let analyticsDb = null;
let analyticsStore = null;
const getAnalyticsStore = (env) => {
  if (!env.DB) return null;
  if (analyticsDb !== env.DB) {
    analyticsDb = env.DB;
    analyticsStore = createD1Store(env.DB);
  }
  return analyticsStore;
};

// Anonymous visitors seen in the last few minutes (in memory per isolate).
const liveTracker = createLiveTracker();

const quizExistsFromAssets = (request, env) => async (slug) => {
  const bankUrl = new URL(`/assets/data/${slug}.json`, request.url);
  const response = await env.ASSETS.fetch(new Request(bankUrl, { method: "HEAD" }));
  return response.ok;
};

// Freebuff Sites supplies the ASSETS binding for the built website.
async function route(request, env, url) {
    if (url.pathname.startsWith("/api/room/")) {
      let body = {};
      if (request.method === "POST") {
        try {
          body = await request.json();
        } catch (error) {
          return Response.json({ ok: false, error: "Bad request body." }, { status: 400 });
        }
      }
      const result = await handleRoomRequest({
        method: request.method,
        pathname: url.pathname,
        searchParams: url.searchParams,
        body,
        loadBank: loadBankFromAssets(request, env),
      });
      return Response.json(result.data, {
        status: result.status,
        headers: { "Cache-Control": "no-store" },
      });
    }

    if (url.pathname.startsWith("/api/visits/") || url.pathname.startsWith("/api/analytics/")) {
      const store = getAnalyticsStore(env);
      if (!store) return analyticsJson({ ok: false, error: "Analytics storage is not configured." }, 503);
      let body = {};
      if (request.method === "POST") {
        try {
          body = await request.json();
        } catch (error) {
          return analyticsJson({ ok: false, error: "Bad request body." }, 400);
        }
      }
      try {
        const result = await handleAnalyticsRequest({
          method: request.method,
          pathname: url.pathname,
          body,
          store,
          live: liveTracker,
          quizExists: quizExistsFromAssets(request, env),
          // Country code given by the Cloudflare edge; the IP address is not read.
          country: request.headers.get("cf-ipcountry") || (request.cf && request.cf.country) || "",
        });
        return analyticsJson(result.data, result.status);
      } catch (error) {
        return analyticsJson({ ok: false, error: "Analytics storage error." }, 500);
      }
    }

    return env.ASSETS.fetch(request);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(request, url) });
    }
    const response = await route(request, env, url);
    return withCors(response, request, url);
  },
};
