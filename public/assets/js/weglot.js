/* Three Lions Quiz — Weglot translation loader and language switcher.
 * The Weglot script loads only when VITE_WEGLOT_PUBLIC_ID was injected at
 * build time and the visitor has accepted translation. Without a public ID
 * the page makes no request and the controls stay hidden.
 */
(function () {
  "use strict";

  var meta = document.querySelector('meta[name="weglot-public-id"]');
  var publicId = meta ? String(meta.getAttribute("content") || "").trim() : "";
  var switcher = document.querySelector("[data-weglot-switcher]");
  var consentBox = document.querySelector("[data-weglot-consent]");

  if (!/^[A-Za-z0-9_-]+$/.test(publicId)) return;

  var CONSENT_KEY = "tlq_weglot_consent";
  var scriptLoaded = false;
  var bound = false;

  function readConsent() {
    try {
      return window.localStorage.getItem(CONSENT_KEY);
    } catch (error) {
      return null;
    }
  }

  function saveConsent(value) {
    try {
      window.localStorage.setItem(CONSENT_KEY, value);
    } catch (error) {
      /* Consent still applies for this page view. */
    }
  }

  function setActive(code) {
    if (!switcher) return;
    var buttons = switcher.querySelectorAll("[data-weglot-lang]");
    for (var i = 0; i < buttons.length; i += 1) {
      var active = buttons[i].getAttribute("data-weglot-lang") === code;
      buttons[i].setAttribute("aria-pressed", active ? "true" : "false");
      buttons[i].classList.toggle("is-current", active);
    }
  }

  function bind() {
    if (bound || !switcher || !window.Weglot) return;
    bound = true;
    switcher.hidden = false;
    var buttons = switcher.querySelectorAll("[data-weglot-lang]");
    var current = typeof window.Weglot.getCurrentLanguage === "function" ? window.Weglot.getCurrentLanguage() : "en";
    setActive(String(current || "en"));
    for (var i = 0; i < buttons.length; i += 1) {
      buttons[i].addEventListener("click", function (event) {
        var code = event.currentTarget.getAttribute("data-weglot-lang");
        if (!code || !window.Weglot) return;
        window.Weglot.switchTo(code);
      });
    }
    if (typeof window.Weglot.on === "function") {
      window.Weglot.on("languageChanged", function (newLang) {
        var code =
          typeof newLang === "string"
            ? newLang
            : typeof window.Weglot.getCurrentLanguage === "function"
              ? window.Weglot.getCurrentLanguage()
              : "";
        setActive(String(code || ""));
      });
    }
  }

  function onScriptLoad() {
    if (!window.Weglot) return;
    if (window.Weglot.initialized) bind();
    else if (typeof window.Weglot.on === "function") window.Weglot.on("initialized", bind);
  }

  function loadWeglot() {
    if (scriptLoaded) return;
    scriptLoaded = true;
    var script = document.createElement("script");
    script.async = true;
    script.src = "https://cdn.weglot.com/weglot.min.js?init=" + encodeURIComponent(publicId);
    script.onload = onScriptLoad;
    document.head.appendChild(script);
  }

  var consent = readConsent();
  if (consent === "granted") {
    loadWeglot();
    return;
  }
  if (consent === "denied" || !consentBox) return;

  consentBox.hidden = false;
  var accept = consentBox.querySelector("[data-weglot-consent-accept]");
  var decline = consentBox.querySelector("[data-weglot-consent-decline]");
  if (accept) {
    accept.addEventListener("click", function () {
      saveConsent("granted");
      consentBox.hidden = true;
      loadWeglot();
    });
  }
  if (decline) {
    decline.addEventListener("click", function () {
      saveConsent("denied");
      consentBox.hidden = true;
    });
  }
})();
