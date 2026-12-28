/* Three Lions Quiz — page Analytics : visites et visiteurs uniques par quiz.
 * Lit /api/analytics/quizzes et met la page à jour toutes les 60 secondes.
 */
(function () {
  "use strict";

  var API_BASE = String(window.TL_API_BASE || "").replace(/\/$/, "");
  var rowsEl = document.querySelector("[data-analytics-rows]");
  if (!rowsEl) return;
  var sourcesEl = document.querySelector("[data-analytics-sources]");
  var languagesEl = document.querySelector("[data-analytics-languages]");
  var countriesEl = document.querySelector("[data-analytics-countries]");
  var SOURCE_LABELS = {
    direct: "Accès direct",
    google: "Google",
    bing: "Bing",
    duckduckgo: "DuckDuckGo",
    search: "Autres moteurs de recherche",
    instagram: "Instagram",
    facebook: "Facebook",
    x: "X (Twitter)",
    tiktok: "TikTok",
    youtube: "YouTube",
    reddit: "Reddit",
    linkedin: "LinkedIn",
    whatsapp: "WhatsApp",
    telegram: "Telegram",
    pinterest: "Pinterest",
    snapchat: "Snapchat",
    threads: "Threads",
    other: "Autres sites"
  };
  var LANGUAGE_LABELS = { en: "Anglais", es: "Espagnol", pt: "Portugais", fr: "Français" };
  var regionNames = null;
  try {
    if (typeof Intl.DisplayNames === "function") regionNames = new Intl.DisplayNames(["fr"], { type: "region" });
  } catch (error) {
    regionNames = null;
  }
  function countryName(code) {
    var id = String(code || "").toUpperCase();
    if (id === "unknown") return "Pays inconnu";
    try {
      if (regionNames) {
        var name = regionNames.of(id);
        if (name && name !== id) return name;
      }
    } catch (error) {
      /* nom indisponible */
    }
    return id;
  }
  function countryFlag(code) {
    var id = String(code || "").toUpperCase();
    if (!/^[A-Z]{2}$/.test(id)) return "";
    return String.fromCodePoint(0x1f1e6 + id.charCodeAt(0) - 65, 0x1f1e6 + id.charCodeAt(1) - 65);
  }
  var LANGUAGE_HINTS = { en: "English", es: "Español", pt: "Português", fr: "Français" };
  var updatedEl = document.querySelector("[data-analytics-updated]");
  var listEl = document.getElementById("an-quizzes");
  var numberFormat = new Intl.NumberFormat("fr-FR");
  var dateFormat = new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
  var timeFormat = new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    hour: "2-digit",
    minute: "2-digit"
  });
  var sortButtons = Array.prototype.slice.call(document.querySelectorAll("[data-analytics-sort]"));
  var state = { known: [], quizzes: [], sort: "total", loaded: false, retryTimer: null, inFlight: false, failures: 0 };
  var REQUEST_TIMEOUT_MS = 25000;
  var REFRESH_MS = 60000;
  var ERROR_RETRY_MS = 5000;
  var QUIET_RETRIES = 6;

  try {
    var parsed = JSON.parse(listEl ? listEl.textContent : "[]");
    if (Array.isArray(parsed)) state.known = parsed;
  } catch (error) {
    state.known = [];
  }

  function formatNumber(value) {
    return numberFormat.format(Number(value) || 0);
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }

  function formatDate(ts) {
    if (!ts) return "—";
    try {
      return dateFormat.format(new Date(Number(ts)));
    } catch (error) {
      return "—";
    }
  }

  function setStat(name, value) {
    var el = document.querySelector('[data-analytics-stat="' + name + '"]');
    if (el) el.textContent = formatNumber(value);
  }

  /* Merge the quiz list from the page with the counters from the API. */
  function mergeQuizzes(apiQuizzes) {
    var byId = {};
    (apiQuizzes || []).forEach(function (item) {
      if (item && item.id) byId[item.id] = item;
    });
    var merged = state.known.map(function (known) {
      var live = byId[known.id] || {};
      delete byId[known.id];
      return {
        id: known.id,
        name: known.name,
        path: known.path || "/quiz/" + known.id + "/",
        todayViews: Number(live.todayViews) || 0,
        todayVisitors: Number(live.todayVisitors) || 0,
        totalViews: Number(live.totalViews) || 0,
        totalVisitors: Number(live.totalVisitors) || 0,
        lastVisit: live.lastVisit || 0
      };
    });
    Object.keys(byId).forEach(function (id) {
      var live = byId[id];
      merged.push({
        id: id,
        name: live.name || id,
        path: typeof live.path === "string" ? live.path : "/quiz/" + id + "/",
        todayViews: Number(live.todayViews) || 0,
        todayVisitors: Number(live.todayVisitors) || 0,
        totalViews: Number(live.totalViews) || 0,
        totalVisitors: Number(live.totalVisitors) || 0,
        lastVisit: live.lastVisit || 0
      });
    });
    return merged;
  }

  function sortedQuizzes() {
    var list = state.quizzes.slice();
    if (state.sort === "today") {
      list.sort(function (a, b) {
        return b.todayViews - a.todayViews || b.totalViews - a.totalViews || String(a.name).localeCompare(String(b.name), "fr");
      });
    } else {
      list.sort(function (a, b) {
        return b.totalViews - a.totalViews || b.todayViews - a.todayViews || String(a.name).localeCompare(String(b.name), "fr");
      });
    }
    return list;
  }

  function renderRows() {
    var list = sortedQuizzes();
    if (!list.length) {
      rowsEl.innerHTML = '<tr><td class="analytics__empty" colspan="7">Aucune donnée pour le moment.</td></tr>';
      return;
    }
    rowsEl.innerHTML = list
      .map(function (quiz, index) {
        return (
          "<tr>" +
          '<td class="analytics__rank">' + (index + 1) + "</td>" +
          '<td class="analytics__quiz"><a href="' + escapeHtml(quiz.path) + '" target="_blank" rel="noopener">' + escapeHtml(quiz.name) + "</a></td>" +
          '<td class="analytics__today" data-label="Visites aujourd’hui">' + formatNumber(quiz.todayViews) + "</td>" +
          '<td data-label="Visiteurs uniques aujourd’hui">' + formatNumber(quiz.todayVisitors) + "</td>" +
          '<td class="analytics__total" data-label="Visites cumulées">' + formatNumber(quiz.totalViews) + "</td>" +
          '<td data-label="Visiteurs uniques cumulés">' + formatNumber(quiz.totalVisitors) + "</td>" +
          '<td class="analytics__last" data-label="Dernière visite">' + escapeHtml(formatDate(quiz.lastVisit)) + "</td>" +
          "</tr>"
        );
      })
      .join("");
  }

  function renderSources(sources) {
    if (!sourcesEl) return;
    var list = (sources || []).filter(function (item) {
      return item && (Number(item.todayVisitors) > 0 || Number(item.totalVisitors) > 0);
    });
    if (!list.length) {
      sourcesEl.innerHTML = '<tr><td class="analytics__empty" colspan="3">Aucune donnée pour le moment.</td></tr>';
      return;
    }
    var max = list.reduce(function (top, item) { return Math.max(top, Number(item.totalVisitors) || 0); }, 0) || 1;
    sourcesEl.innerHTML = list
      .map(function (item) {
        var total = Number(item.totalVisitors) || 0;
        var share = Math.max(2, Math.round((total / max) * 100));
        return (
          "<tr>" +
          '<td class="analytics__source"><span class="analytics__source-name">' +
          escapeHtml(SOURCE_LABELS[item.id] || item.id) +
          '</span><span class="analytics__bar" aria-hidden="true"><span style="width:' + share + '%"></span></span></td>' +
          '<td class="analytics__today" data-label="Visiteurs aujourd’hui">' + formatNumber(item.todayVisitors) + "</td>" +
          '<td class="analytics__total" data-label="Visiteurs uniques">' + formatNumber(item.totalVisitors) + "</td>" +
          "</tr>"
        );
      })
      .join("");
  }

  function renderCountries(countries) {
    if (!countriesEl) return;
    var list = (countries || []).filter(function (item) {
      return item && item.id && (Number(item.todayVisitors) > 0 || Number(item.totalVisitors) > 0);
    });
    if (!list.length) {
      countriesEl.innerHTML = '<tr><td class="analytics__empty" colspan="3">Aucune donnée pour le moment. Le pays est compté à partir de la première visite de chaque personne.</td></tr>';
      return;
    }
    var max = list.reduce(function (top, item) { return Math.max(top, Number(item.totalVisitors) || 0); }, 0) || 1;
    countriesEl.innerHTML = list
      .map(function (item) {
        var total = Number(item.totalVisitors) || 0;
        var share = Math.max(2, Math.round((total / max) * 100));
        var flag = countryFlag(item.id);
        return (
          "<tr>" +
          '<td class="analytics__source"><span class="analytics__source-name">' +
          (flag ? '<span class="analytics__flag" aria-hidden="true">' + escapeHtml(flag) + "</span>" : "") +
          escapeHtml(countryName(item.id)) +
          '</span><span class="analytics__bar" aria-hidden="true"><span style="width:' + share + '%"></span></span></td>' +
          '<td class="analytics__today" data-label="Visiteurs aujourd’hui">' + formatNumber(item.todayVisitors) + "</td>" +
          '<td class="analytics__total" data-label="Visiteurs uniques">' + formatNumber(item.totalVisitors) + "</td>" +
          "</tr>"
        );
      })
      .join("");
  }

  function renderLanguages(languages) {
    if (!languagesEl) return;
    var list = (languages || []).filter(function (item) { return item && item.id; });
    if (!list.length) {
      languagesEl.innerHTML = '<tr><td class="analytics__empty" colspan="5">Aucune donnée pour le moment.</td></tr>';
      return;
    }
    languagesEl.innerHTML = list
      .map(function (item) {
        return (
          "<tr>" +
          '<td class="analytics__lang"><span class="analytics__lang-code">' +
          escapeHtml(String(item.id).toUpperCase()) +
          '</span><span class="analytics__lang-name">' +
          escapeHtml(LANGUAGE_LABELS[item.id] || item.id) +
          (LANGUAGE_HINTS[item.id] ? ' <em>(' + escapeHtml(LANGUAGE_HINTS[item.id]) + ")</em>" : "") +
          "</span></td>" +
          '<td class="analytics__today" data-label="Visites aujourd’hui">' + formatNumber(item.todayViews) + "</td>" +
          '<td data-label="Visiteurs aujourd’hui">' + formatNumber(item.todayVisitors) + "</td>" +
          '<td class="analytics__total" data-label="Visites cumulées">' + formatNumber(item.totalViews) + "</td>" +
          '<td data-label="Visiteurs cumulés">' + formatNumber(item.totalVisitors) + "</td>" +
          "</tr>"
        );
      })
      .join("");
  }

  function setSort(sort) {
    state.sort = sort === "today" ? "today" : "total";
    sortButtons.forEach(function (button) {
      var active = button.getAttribute("data-analytics-sort") === state.sort;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", active ? "true" : "false");
    });
    renderRows();
  }

  function scheduleRetry(delay) {
    if (state.retryTimer) window.clearTimeout(state.retryTimer);
    state.retryTimer = window.setTimeout(function () {
      state.retryTimer = null;
      load();
    }, delay);
  }

  function fetchStats() {
    var controller = typeof AbortController === "function" ? new AbortController() : null;
    var timeout = controller ? window.setTimeout(function () { controller.abort(); }, REQUEST_TIMEOUT_MS) : null;
    return fetch(API_BASE + "/api/analytics/quizzes?t=" + Date.now(), {
      cache: "no-store",
      credentials: "omit",
      referrerPolicy: "no-referrer",
      signal: controller ? controller.signal : undefined
    })
      .then(function (response) {
        if (timeout) window.clearTimeout(timeout);
        if (!response.ok) throw new Error("http " + response.status);
        return response.json();
      }, function (error) {
        if (timeout) window.clearTimeout(timeout);
        throw error;
      });
  }

  function load() {
    if (state.inFlight) return;
    state.inFlight = true;
    fetchStats()
      .then(function (data) {
        if (!data || data.ok !== true || !Array.isArray(data.quizzes)) throw new Error("data");
        state.quizzes = mergeQuizzes(data.quizzes);
        state.loaded = true;
        state.failures = 0;
        state.inFlight = false;
        if (state.retryTimer) {
          window.clearTimeout(state.retryTimer);
          state.retryTimer = null;
        }
        var totals = data.totals || {};
        var todayViews = typeof totals.todayViews === "number"
          ? totals.todayViews
          : state.quizzes.reduce(function (sum, quiz) { return sum + (Number(quiz.todayViews) || 0); }, 0);
        var totalViews = typeof totals.totalViews === "number"
          ? totals.totalViews
          : state.quizzes.reduce(function (sum, quiz) { return sum + (Number(quiz.totalViews) || 0); }, 0);
        setStat("live", data.live);
        setStat("site-today", data.siteTodayVisitors);
        setStat("today-views", todayViews);
        setStat("total-views", totalViews);
        setStat("installs", data.installs && typeof data.installs.total === "number" ? data.installs.total : 0);
        renderRows();
        renderSources(data.sources);
        renderCountries(data.countries);
        renderLanguages(data.languages);
        if (updatedEl) {
          updatedEl.textContent =
            "Mis à jour à " + timeFormat.format(new Date()) + " (heure de Paris) · actualisation automatique toutes les 60 s.";
          updatedEl.classList.remove("is-error");
        }
      })
      .catch(function () {
        // A network hiccup, a cold API start, a short deploy or a phone waking
        // up must not show the error: retry quietly a few times first.
        // After that keep trying every 5 seconds so the page recovers fast.
        state.inFlight = false;
        state.failures += 1;
        if (state.failures <= QUIET_RETRIES) {
          scheduleRetry(Math.min(1000 * state.failures, 5000));
          return;
        }
        var retrySeconds = Math.round(ERROR_RETRY_MS / 1000);
        if (updatedEl) {
          updatedEl.textContent =
            "Statistiques momentanément indisponibles. Les derniers chiffres affichés sont conservés. Nouvelle tentative dans " +
            retrySeconds + " s.";
          updatedEl.classList.add("is-error");
        }
        if (!state.loaded) {
          var errorText = "Statistiques momentanément indisponibles. Nouvelle tentative dans " + retrySeconds + " s.";
          rowsEl.innerHTML = '<tr><td class="analytics__empty" colspan="7">' + errorText + "</td></tr>";
          if (sourcesEl) {
            sourcesEl.innerHTML = '<tr><td class="analytics__empty" colspan="3">' + errorText + "</td></tr>";
          }
          if (countriesEl) {
            countriesEl.innerHTML = '<tr><td class="analytics__empty" colspan="3">' + errorText + "</td></tr>";
          }
          if (languagesEl) {
            languagesEl.innerHTML = '<tr><td class="analytics__empty" colspan="5">' + errorText + "</td></tr>";
          }
        }
        scheduleRetry(ERROR_RETRY_MS);
      });
  }

  sortButtons.forEach(function (button) {
    button.addEventListener("click", function () {
      setSort(button.getAttribute("data-analytics-sort"));
    });
  });

  function loadNow() {
    if (state.retryTimer) {
      window.clearTimeout(state.retryTimer);
      state.retryTimer = null;
    }
    state.failures = 0;
    load();
  }

  setSort("total");
  load();
  window.setInterval(function () {
    if (!state.retryTimer) load();
  }, REFRESH_MS);
  window.addEventListener("online", loadNow);
  window.addEventListener("pageshow", loadNow);
  document.addEventListener("visibilitychange", function () {
    if (!document.hidden) loadNow();
  });
})();
