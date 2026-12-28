/* Three Lions Quiz — hub page tabs, share button and deep links. */
(function () {
  "use strict";

  const LANG = document.documentElement.lang === "es" ? "es" : document.documentElement.lang === "pt" ? "pt" : document.documentElement.lang === "fr" ? "fr" : "en";
  const L = (en, es, pt, fr) => (LANG === "es" ? es : LANG === "pt" ? pt : LANG === "fr" ? fr : en);
  const HOME_PATH = LANG === "es" ? "/es/" : LANG === "pt" ? "/pt/" : LANG === "fr" ? "/fr/" : "/";
  const tabs = Array.from(document.querySelectorAll("[data-hub-tab]"));
  const panels = Array.from(document.querySelectorAll("[data-hub-panel]"));
  if (!tabs.length || !panels.length) return;

  function activate(id, { focus = false } = {}) {
    tabs.forEach((tab) => {
      const active = tab.getAttribute("data-hub-tab") === id;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
      tab.tabIndex = active ? 0 : -1;
      if (active && focus) tab.focus();
    });
    panels.forEach((panel) => {
      panel.hidden = panel.getAttribute("data-hub-panel") !== id;
    });
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => activate(tab.getAttribute("data-hub-tab")));
    tab.addEventListener("keydown", (event) => {
      let nextIndex = null;
      if (event.key === "ArrowRight" || event.key === "ArrowDown") nextIndex = (index + 1) % tabs.length;
      else if (event.key === "ArrowLeft" || event.key === "ArrowUp") nextIndex = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === "Home") nextIndex = 0;
      else if (event.key === "End") nextIndex = tabs.length - 1;
      if (nextIndex === null) return;
      event.preventDefault();
      activate(tabs[nextIndex].getAttribute("data-hub-tab"), { focus: true });
    });
  });

  /* Country tabs inside panels that group clubs by country (Europe, South America). */
  const countryGroups = Array.from(document.querySelectorAll(".hub__country-tabs"));

  function activateCountry(scope, id, { focus = false } = {}) {
    const tabs = Array.from(scope.querySelectorAll("[data-hub-country]"));
    const panels = Array.from(scope.querySelectorAll("[data-hub-country-panel]"));
    tabs.forEach((tab) => {
      const active = tab.getAttribute("data-hub-country") === id;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
      tab.tabIndex = active ? 0 : -1;
      if (active && focus) tab.focus();
    });
    panels.forEach((panel) => {
      panel.hidden = panel.getAttribute("data-hub-country-panel") !== id;
    });
  }

  countryGroups.forEach((group) => {
    const scope = group.closest("[data-hub-panel]") || document;
    const tabs = Array.from(group.querySelectorAll("[data-hub-country]"));
    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => activateCountry(scope, tab.getAttribute("data-hub-country")));
      tab.addEventListener("keydown", (event) => {
        let nextIndex = null;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") nextIndex = (index + 1) % tabs.length;
        else if (event.key === "ArrowLeft" || event.key === "ArrowUp") nextIndex = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === "Home") nextIndex = 0;
        else if (event.key === "End") nextIndex = tabs.length - 1;
        if (nextIndex === null) return;
        event.preventDefault();
        activateCountry(scope, tabs[nextIndex].getAttribute("data-hub-country"), { focus: true });
      });
    });
  });

  /* Sub-tabs inside a country panel (for example Brazil: Pro / Amateur). */
  function activateGroup(scope, id, { focus = false } = {}) {
    const tabs = Array.from(scope.querySelectorAll("[data-hub-group]"));
    const panels = Array.from(scope.querySelectorAll("[data-hub-group-panel]"));
    tabs.forEach((tab) => {
      const active = tab.getAttribute("data-hub-group") === id;
      tab.classList.toggle("is-active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
      tab.tabIndex = active ? 0 : -1;
      if (active && focus) tab.focus();
    });
    panels.forEach((panel) => {
      panel.hidden = panel.getAttribute("data-hub-group-panel") !== id;
    });
  }

  const groupTabs = Array.from(document.querySelectorAll(".hub__country-tabs--sub"));
  groupTabs.forEach((group) => {
    const scope = group.closest("[data-hub-country-panel]") || group.closest("[data-hub-panel]") || document;
    const tabs = Array.from(group.querySelectorAll("[data-hub-group]"));
    tabs.forEach((tab, index) => {
      tab.addEventListener("click", () => activateGroup(scope, tab.getAttribute("data-hub-group")));
      tab.addEventListener("keydown", (event) => {
        let nextIndex = null;
        if (event.key === "ArrowRight" || event.key === "ArrowDown") nextIndex = (index + 1) % tabs.length;
        else if (event.key === "ArrowLeft" || event.key === "ArrowUp") nextIndex = (index - 1 + tabs.length) % tabs.length;
        else if (event.key === "Home") nextIndex = 0;
        else if (event.key === "End") nextIndex = tabs.length - 1;
        if (nextIndex === null) return;
        event.preventDefault();
        activateGroup(scope, tabs[nextIndex].getAttribute("data-hub-group"), { focus: true });
      });
    });
  });

  /* Deep link: /#card-arsenal should open the right tab (and country) and scroll to the card. */
  function openHashTarget() {
    const id = decodeURIComponent(window.location.hash.replace(/^#/, ""));
    if (!id) return;
    const target = document.getElementById(id);
    if (!target) return;
    const panel = target.closest("[data-hub-panel]");
    if (panel) {
      activate(panel.getAttribute("data-hub-panel"));
      const country = target.closest("[data-hub-country-panel]");
      if (country && panel) activateCountry(panel, country.getAttribute("data-hub-country-panel"));
      const group = target.closest("[data-hub-group-panel]");
      if (group && country) activateGroup(country, group.getAttribute("data-hub-group-panel"));
      if (id.startsWith("card-")) {
        window.setTimeout(() => target.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
      }
    }
  }
  window.addEventListener("hashchange", openHashTarget);
  openHashTarget();

  /* WhatsApp share link: always point at the address of the current language. */
  const whatsappBtn = document.getElementById("share-whatsapp");
  if (whatsappBtn) {
    const siteUrl = window.location.origin + HOME_PATH;
    const text = L(
      `Three Lions Quiz — 134 free football quizzes. Pick your badge and prove your football knowledge: ${siteUrl}`,
      `Three Lions Quiz — 134 quizzes de fútbol gratis. Elige tu escudo y demuestra lo que sabes de fútbol: ${siteUrl}`,
      `Three Lions Quiz — 134 quizzes de futebol gratuitos. Escolhe o teu emblema e prova que percebes de futebol: ${siteUrl}`,
      `Three Lions Quiz — 134 quiz de foot gratuits. Choisis ton écusson et montre ce que tu sais de foot : ${siteUrl}`,
    );
    whatsappBtn.href = `https://wa.me/?text=${encodeURIComponent(text)}`;
  }

  /* Share button: native share sheet when available, otherwise copy the link. */
  const shareBtn = document.getElementById("share-site");
  if (!shareBtn) return;

  function fallbackCopy(text) {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (error) {
      ok = false;
    }
    area.remove();
    return ok;
  }

  shareBtn.addEventListener("click", async () => {
    const url = window.location.origin + window.location.pathname;
    const original = shareBtn.textContent;
    let message = L("Link copied!", "¡Enlace copiado!", "Link copiado!", "Lien copié !");
    try {
      if (navigator.share) {
        await navigator.share({
          title: "Three Lions Quiz",
          text: L(
            "One hundred and thirty-four football quizzes. Pick your badge and prove you know your football.",
            "Ciento treinta y cuatro quizzes de fútbol. Elige tu escudo y demuestra lo que sabes de fútbol.",
            "Cento e trinta e quatro quizzes de futebol. Escolhe o teu emblema e prova que percebes de futebol.",
            "Cent trente-quatre quiz de football. Choisis ton écusson et montre que tu connais ton football.",
          ),
          url,
        });
        message = L("Thanks for sharing!", "¡Gracias por compartir!", "Obrigado por partilhar!", "Merci d'avoir partagé !");
      } else if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(url);
      } else if (!fallbackCopy(url)) {
        message = L("Copy failed", "No se pudo copiar", "Não foi possível copiar", "Copie impossible");
      }
    } catch (error) {
      if (error && error.name === "AbortError") return;
      message = fallbackCopy(url)
        ? L("Link copied!", "¡Enlace copiado!", "Link copiado!", "Lien copié !")
        : L("Copy failed", "No se pudo copiar", "Não foi possível copiar", "Copie impossible");
    }
    shareBtn.textContent = message;
    window.setTimeout(() => {
      shareBtn.textContent = original;
    }, 1800);
  });
})();
