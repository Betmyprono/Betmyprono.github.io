/* Three Lions Quiz — compteur de visiteurs anonyme.
 * Envoie un ping discret au Worker pour compter les visiteurs en ligne et les
 * visiteurs uniques de la journée (minuit à minuit, heure de Paris).
 * Aucune donnée personnelle : seul un identifiant aléatoire local est envoyé.
 */
(function () {
  "use strict";

  var API_BASE = String(window.TL_API_BASE || "").replace(/\/$/, "");
  var PING_MS = 300000; /* un ping toutes les 5 minutes */
  var MIN_GAP_MS = 120000; /* pas de ping si le dernier date de moins de 2 minutes */
  var STORAGE_KEY = "tlq_visitor_id";
  var ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;

  function makeId() {
    var bytes = new Uint8Array(12);
    if (window.crypto && typeof window.crypto.getRandomValues === "function") {
      window.crypto.getRandomValues(bytes);
    } else {
      for (var i = 0; i < bytes.length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
    }
    var out = "";
    for (var j = 0; j < bytes.length; j += 1) out += bytes[j].toString(16).padStart(2, "0");
    return out;
  }

  function getVisitorId() {
    try {
      var saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved && ID_PATTERN.test(saved)) return saved;
      var fresh = makeId();
      window.localStorage.setItem(STORAGE_KEY, fresh);
      return fresh;
    } catch (error) {
      return makeId();
    }
  }

  var parisTime = new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23"
  });
  var visitorId = getVisitorId();
  var bodyData = document.body && document.body.dataset ? document.body.dataset : {};
  var quizId = String(bodyData.quiz || "");
  if (!/^[a-z0-9-]{2,40}$/.test(quizId)) quizId = "";

  /* Langue de la page : "es" pour /es/, "pt" pour /pt/, "fr" pour /fr/, sinon "en". */
  var pageLang =
    bodyData.lang === "es" || /^es/i.test(String(document.documentElement.lang || ""))
      ? "es"
      : bodyData.lang === "pt" || /^pt/i.test(String(document.documentElement.lang || ""))
        ? "pt"
        : bodyData.lang === "fr" || /^fr/i.test(String(document.documentElement.lang || ""))
          ? "fr"
          : "en";

  /* Origine de la visite : catégorie grossière tirée du référent ou de
   * utm_source. Aucune URL complète n'est envoyée, seulement un mot. */
  function detectSource() {
    var ref = "";
    try {
      if (document.referrer) ref = new URL(document.referrer).hostname.toLowerCase();
    } catch (error) {
      ref = "";
    }
    var host = String(window.location.hostname || "").toLowerCase();
    if (ref && (ref === host || ref.slice(-host.length - 1) === "." + host)) ref = "";
    var utm = "";
    try {
      var params = new URLSearchParams(window.location.search);
      utm = String(params.get("utm_source") || "").toLowerCase().replace(/[^a-z0-9]+/g, "");
    } catch (error) {
      utm = "";
    }
    var key = utm || ref;
    if (!key) return "direct";
    if (key.indexOf("google") !== -1) return "google";
    if (key.indexOf("bing") !== -1) return "bing";
    if (key.indexOf("duckduckgo") !== -1 || key === "ddg") return "duckduckgo";
    if (/(yahoo|ecosia|qwant|startpage|brave|yandex|baidu|search)/.test(key)) return "search";
    if (key.indexOf("instagram") !== -1 || key === "ig") return "instagram";
    if (key.indexOf("facebook") !== -1 || key === "fb" || key.indexOf("fb.me") !== -1) return "facebook";
    if (key.indexOf("twitter") !== -1 || key === "x" || key.indexOf("t.co") !== -1 || /\.x\.com$/.test(key)) return "x";
    if (key.indexOf("tiktok") !== -1) return "tiktok";
    if (key.indexOf("youtube") !== -1 || key === "yt" || key.indexOf("youtu.be") !== -1) return "youtube";
    if (key.indexOf("reddit") !== -1) return "reddit";
    if (key.indexOf("linkedin") !== -1) return "linkedin";
    if (key.indexOf("whatsapp") !== -1 || key === "wa") return "whatsapp";
    if (key.indexOf("telegram") !== -1 || key === "tg") return "telegram";
    if (key.indexOf("pinterest") !== -1) return "pinterest";
    if (key.indexOf("snapchat") !== -1) return "snapchat";
    if (key.indexOf("threads") !== -1) return "threads";
    return "other";
  }
  var visitSource = detectSource();
  var pendingView = quizId || null;
  var busy = false;
  var stopped = false;
  var lastPingAt = 0;

  /* L'appli installée (PWA) s'ouvre en mode standalone, ou signale son
   * installation par l'événement appinstalled. Dans les deux cas on envoie
   * "app": true pour compter la personne une seule fois côté serveur. */
  function isStandalone() {
    try {
      if (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) return true;
      if (window.navigator && window.navigator.standalone === true) return true;
    } catch (error) {
      /* ignore */
    }
    return false;
  }
  var isApp = isStandalone();

  function msUntilParisMidnight() {
    try {
      var parts = parisTime.formatToParts(new Date());
      var get = function (type) {
        for (var i = 0; i < parts.length; i += 1) if (parts[i].type === type) return Number(parts[i].value);
        return 0;
      };
      var elapsed = get("hour") * 3600 + get("minute") * 60 + get("second");
      return (86400 - elapsed) * 1000 + 1500;
    } catch (error) {
      return 3600000;
    }
  }

  function ping() {
    if (stopped || busy || document.hidden) return;
    busy = true;
    lastPingAt = Date.now();
    var payload = { visitorId: visitorId, lang: pageLang, source: visitSource };
    if (isApp) payload.app = true;
    if (pendingView) {
      payload.quizId = pendingView;
      payload.view = true;
    }
    fetch(API_BASE + "/api/visits/ping", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      cache: "no-store",
      keepalive: true
    })
      .then(function (response) {
        if (!response.ok) throw new Error("http");
        return response.json();
      })
      .then(function (data) {
        if (!data || data.ok !== true) throw new Error("data");
        if (payload.view) pendingView = null;
      })
      .catch(function () {
        /* Le compteur est discret : on réessaie au prochain ping. */
      })
      .then(function () {
        busy = false;
      });
  }

  var timer = null;
  var midnightTimer = null;
  function schedule() {
    if (timer) window.clearInterval(timer);
    timer = window.setInterval(ping, PING_MS);
  }
  function scheduleMidnight() {
    if (midnightTimer) window.clearTimeout(midnightTimer);
    midnightTimer = window.setTimeout(function () {
      ping();
      scheduleMidnight();
    }, msUntilParisMidnight());
  }

  ping();
  schedule();
  scheduleMidnight();
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden && Date.now() - lastPingAt >= MIN_GAP_MS) ping();
  });
  window.addEventListener("appinstalled", function () {
    isApp = true;
    ping();
  });
  window.addEventListener("pageshow", function (event) {
    if (event.persisted) {
      stopped = false;
      schedule();
      scheduleMidnight();
      ping();
    }
  });
  window.addEventListener("pagehide", function () {
    stopped = true;
    if (timer) {
      window.clearInterval(timer);
      timer = null;
    }
    if (midnightTimer) {
      window.clearTimeout(midnightTimer);
      midnightTimer = null;
    }
  });
})();
