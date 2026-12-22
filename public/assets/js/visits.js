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
  var quizId = document.body && document.body.dataset ? String(document.body.dataset.quiz || "") : "";
  if (!/^[a-z0-9-]{2,40}$/.test(quizId)) quizId = "";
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
    var payload = { visitorId: visitorId };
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
