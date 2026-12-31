/* Three Lions Quiz — local quiz engine
 * Solo, duel and multi modes, four formats, timer, speed bonus,
 * explanations, local hall of fame and an answer sheet. Online rooms live
 * in online.js.
 */
(function () {
  "use strict";

  const LANG = document.documentElement.lang === "es" ? "es" : document.documentElement.lang === "pt" ? "pt" : document.documentElement.lang === "fr" ? "fr" : "en";
  const L = (en, es, pt, fr) => (LANG === "es" ? es : LANG === "pt" ? pt : LANG === "fr" ? fr : en);

  const FORMATS = [
    { id: "warmup", name: L("Warm-up", "Calentamiento", "Aquecimento", "Échauffement"), count: 8, time: 25, dots: 1, mix: { 1: 5, 2: 3, 3: 0 } },
    { id: "starter", name: L("Starter", "Inicio", "Arranque", "Départ"), count: 10, time: 20, dots: 2, mix: { 1: 3, 2: 4, 3: 3 } },
    { id: "legend", name: L("Legend", "Leyenda", "Lenda", "Légende"), count: 12, time: 15, dots: 3, mix: { 1: 1, 2: 4, 3: 7 } },
    { id: "marathon", name: L("Marathon", "Maratón", "Maratona", "Marathon"), count: 30, time: 20, dots: 3, mix: { 1: 8, 2: 12, 3: 10 } },
  ];
  const MODE_LABEL = { solo: "Solo", duel: L("Duel", "Duelo", "Duelo", "Duel"), multi: "Multi", online: L("Online", "En línea", "Online", "En ligne") };
  const DIFFICULTY = LANG === "es" ? ["Fácil", "Media", "Difícil"] : LANG === "pt" ? ["Fácil", "Média", "Difícil"] : LANG === "fr" ? ["Facile", "Moyenne", "Difficile"] : ["Easy", "Medium", "Hard"];
  const PLAYER_COLORS = ["#f2c14e", "#69c5f2", "#ff7a82", "#9be38f"];
  const TIMER_CIRCUMFERENCE = 2 * Math.PI * 20;
  const RING_CIRCUMFERENCE = 2 * Math.PI * 66;
  const NAME_KEY = "tlq:firstName";
  const REDUCED_MOTION = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  const GOOD_TITLES =
    LANG === "es"
      ? ["¡A la escuadra!", "¡Definición de crack!", "¡Qué golazo!", "¡Al fondo de la red!", "¡Gol!", "¡Golazo del siglo!"]
      : LANG === "pt"
        ? ["Canto superior!", "Finalização de craque!", "Que pontapé!", "No fundo da rede!", "Golo!", "Golaço do século!"]
        : LANG === "fr"
          ? ["En pleine lucarne !", "Finition de tueur !", "Quelle frappe !", "Au fond des filets !", "But !", "But de légende !"]
          : ["Top corner!", "Clinical finish!", "What a strike!", "Back of the net!", "Goal!", "Worldie!"];
  const BAD_TITLES =
    LANG === "es"
      ? ["Al palo", "¡Parado!", "Por poco", "Fuera de juego", "Por encima del larguero"]
      : LANG === "pt"
        ? ["À trave", "Defendido!", "Por pouco", "Fora de jogo", "Por cima da barra"]
        : LANG === "fr"
          ? ["Sur le poteau", "Arrêté !", "Juste à côté", "Hors-jeu", "Au-dessus de la barre"]
          : ["Off the woodwork", "Saved!", "Just wide", "Flag up", "Over the bar"];

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  const escapeHtml = (value) =>
    String(value)
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");

  const NUMBER_FORMAT = LANG === "es" ? new Intl.NumberFormat("es-ES") : LANG === "pt" ? new Intl.NumberFormat("pt-PT") : LANG === "fr" ? new Intl.NumberFormat("fr-FR") : null;
  const formatNumber = (value) =>
    NUMBER_FORMAT
      ? NUMBER_FORMAT.format(Math.round(Number(value) || 0))
      : String(Math.round(Number(value) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

  const shuffle = (array) => {
    const copy = array.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  };

  const pick = (array) => array[Math.floor(Math.random() * array.length)];
  const formatById = (id) => FORMATS.find((format) => format.id === id) || FORMATS[0];
  const FORMAT_NAME_ES = { "Warm-up": "Calentamiento", Starter: "Inicio", Legend: "Leyenda", Marathon: "Maratón" };
  const FORMAT_NAME_PT = { "Warm-up": "Aquecimento", Starter: "Arranque", Legend: "Lenda", Marathon: "Maratona" };
  const FORMAT_NAME_FR = { "Warm-up": "Échauffement", Starter: "Départ", Legend: "Légende", Marathon: "Marathon" };
  const formatName = (name) =>
    LANG === "es" && FORMAT_NAME_ES[name]
      ? FORMAT_NAME_ES[name]
      : LANG === "pt" && FORMAT_NAME_PT[name]
        ? FORMAT_NAME_PT[name]
        : LANG === "fr" && FORMAT_NAME_FR[name]
          ? FORMAT_NAME_FR[name]
          : name;

  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (error) {
      /* fall through to the old-school method */
    }
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "0";
    area.style.left = "0";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.focus();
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

  function flashButton(button, label) {
    if (!button) return;
    if (!button.dataset.originalLabel) button.dataset.originalLabel = button.textContent.trim();
    button.textContent = label;
    window.clearTimeout(Number(button.dataset.labelTimer || 0));
    button.dataset.labelTimer = String(
      window.setTimeout(() => {
        if (button.isConnected) button.textContent = button.dataset.originalLabel;
      }, 1900),
    );
  }

  /* ---------------------------------------------------------------------- */
  /* Init                                                                    */
  /* ---------------------------------------------------------------------- */

  async function init() {
    const slug = document.body.dataset.quiz;
    if (!slug) return;

    const refs = {
      home: $("#screen-home"),
      lobby: $("#screen-lobby"),
      quiz: $("#screen-quiz"),
      result: $("#screen-result"),
      setupForm: $("#setup-form"),
      setupError: $("#setup-error"),
      rules: $("#rules"),
      startBtn: $("#start-btn"),
      startLabel: $("#start-label"),
      consoleFoot: $("#console-foot"),
      console: $("#console"),
      modeHint: $("#mode-hint"),
      fields: $(".fields"),
      fieldWraps: $$("[data-field]"),
      inputs: [1, 2, 3, 4].map((n) => $(`#input-p${n}`)),
      modeRadios: $$('input[name="mode"]'),
      formulaRadios: $$('input[name="formula"]'),
      playerCountRadios: $$('input[name="playerCount"]'),
      onlineActionRadios: $$('input[name="onlineAction"]'),
      onlineCode: $("#input-online-code"),
      onlineError: $("#online-error"),
      hallList: $("#hall-list"),
      wallClear: $("#wall-clear"),
      lobbyKicker: $("#lobby-kicker"),
      lobbyTitle: $("#lobby-title"),
      lobbyText: $("#lobby-text"),
      lobbyRoom: $("#lobby-room"),
      lobbyStatus: $("#lobby-status"),
      lobbyTokens: $("#lobby-tokens"),
      lobbyReady: $("#lobby-ready"),
      lobbyStart: $("#lobby-start"),
      lobbyQuit: $("#lobby-quit"),
      qFormulaLabel: $("#q-formula-label"),
      progressTrack: $("#progress-track"),
      progressFill: $("#progress-fill"),
      timer: $("#timer"),
      timerCircle: $("#timer-circle"),
      timerNum: $("#timer-num"),
      scorebar: $("#scorebar"),
      qcard: $("#qcard"),
      qTheme: $("#q-theme"),
      qDiff: $("#q-diff"),
      qTurn: $("#q-turn"),
      qCounter: $("#q-counter"),
      qQuestion: $("#q-question"),
      answers: $("#answers"),
      feedback: $("#feedback"),
      feedbackIcon: $("#feedback-icon"),
      feedbackTitle: $("#feedback-title"),
      feedbackSub: $("#feedback-sub"),
      feedbackPts: $("#feedback-pts"),
      feedbackExp: $("#feedback-exp"),
      nextBtn: $("#next-btn"),
      nextLabel: $("#next-label"),
      resultContent: $("#result-content"),
      confetti: $("#confetti"),
      live: $("#a11y-live"),
      quizWrap: $(".quiz"),
    };

    const screens = { home: refs.home, lobby: refs.lobby, quiz: refs.quiz, result: refs.result };
    const badge = document.body.dataset.badge || "Three Lions";
    const scribble = document.body.dataset.scribble || L("Form is temporary. Class is permanent.", "La forma es temporal; la clase es permanente.", "A forma é temporária; a classe é permanente.", "La forme est temporaire. La classe est permanente.");

    let quizData = null;
    let quizLoadError = false;
    let state = null;
    let currentAttempt = null;
    let lastConfig = null;
    let lastShareText = "";
    let activeScreen = "home";
    let timerId = null;
    let confettiRaf = 0;

    /* ------------------------------ Local storage ------------------------ */

    function hallKey() {
      return `tlq:hall:${slug}`;
    }

    function loadHall() {
      try {
        const raw = window.localStorage.getItem(hallKey());
        const list = raw ? JSON.parse(raw) : [];
        if (!Array.isArray(list)) return [];
        return list.filter((entry) => entry && typeof entry.name === "string" && Number.isFinite(entry.score));
      } catch (error) {
        return [];
      }
    }

    function saveHall(list) {
      try {
        window.localStorage.setItem(hallKey(), JSON.stringify(list.slice(0, 5)));
      } catch (error) {
        /* storage can be blocked: the quiz still works without a hall of fame */
      }
    }

    function renderHall() {
      const list = loadHall();
      refs.wallClear.hidden = list.length === 0;
      if (!list.length) {
        refs.hallList.innerHTML = L(
          '<li class="wall__empty"><span class="wall__empty-star" aria-hidden="true">★</span><span><strong>No names on the hall of fame yet.</strong>Finish a solo game to add yours.</span></li>',
          '<li class="wall__empty"><span class="wall__empty-star" aria-hidden="true">★</span><span><strong>Todavía no hay nombres en el salón de la fama.</strong>Termina una partida en solitario para añadir el tuyo.</span></li>',
          '<li class="wall__empty"><span class="wall__empty-star" aria-hidden="true">★</span><span><strong>Ainda não há nomes no salão da fama.</strong>Termina uma partida a solo para acrescentar o teu.</span></li>', "<li class=\"wall__empty\"><span class=\"wall__empty-star\" aria-hidden=\"true\">★</span><span><strong>Aucun nom au panthéon pour l'instant.</strong>Termine une partie en solo pour ajouter le tien.</span></li>");
        return;
      }
      refs.hallList.innerHTML = list
        .map((entry, index) => {
          const total = Number(entry.total) || 0;
          const correct = Number(entry.correct) || 0;
          const pct = Number(entry.pct) || 0;
          return `<li class="wall__row${index === 0 ? " is-top" : ""}">
            <span class="wall__rank" aria-hidden="true">${String(index + 1).padStart(2, "0")}</span>
            <span class="wall__who">${escapeHtml(entry.name)}<small>${escapeHtml(formatName(entry.format || ""))}</small></span>
            <span class="wall__detail">${L(`${correct}/${total} correct · ${pct}%`, `${correct}/${total} aciertos · ${pct}%`, `${correct}/${total} certas · ${pct}%`, `${correct}/${total} bonnes réponses · ${pct}%`)}</span>
            <span class="wall__score">${formatNumber(entry.score)}<small>pts</small></span>
          </li>`;
        })
        .join("");
    }

    function saveHallEntry(entry) {
      const list = loadHall();
      const full = { ...entry, id: `${entry.date}-${Math.random().toString(36).slice(2, 7)}` };
      list.push(full);
      list.sort((a, b) => b.score - a.score || b.pct - a.pct || a.date - b.date);
      const trimmed = list.slice(0, 5);
      saveHall(trimmed);
      renderHall();
      const rank = trimmed.findIndex((item) => item.id === full.id);
      return rank >= 0 ? rank + 1 : 0;
    }

    /* ------------------------------ Setup sheet -------------------------- */

    const getMode = () => (refs.modeRadios.find((radio) => radio.checked) || refs.modeRadios[0]).value;
    const getFormat = () => (refs.formulaRadios.find((radio) => radio.checked) || refs.formulaRadios[0]).value;
    const getPlayerCount = () =>
      Number((refs.playerCountRadios.find((radio) => radio.checked) || refs.playerCountRadios[refs.playerCountRadios.length - 1]).value);

    function hideSetupError() {
      if (!quizLoadError) refs.setupError.hidden = true;
    }

    function showSetupError(message, focusEl) {
      refs.setupError.textContent = message;
      refs.setupError.hidden = false;
      if (focusEl && typeof focusEl.focus === "function") focusEl.focus();
    }

    const getOnlineAction = () =>
      (refs.onlineActionRadios.find((radio) => radio.checked) || refs.onlineActionRadios[0] || { value: "create" }).value;

    function baseCountFor(format) {
      return Math.min(format.count, quizData ? quizData.questions.length : format.count);
    }

    function playersForMode(mode) {
      if (mode === "solo" || mode === "online") return 1;
      if (mode === "duel") return 2;
      return getPlayerCount();
    }

    function totalForFormat(format, mode) {
      const base = baseCountFor(format);
      if (mode === "solo" || mode === "online") return base;
      const players = playersForMode(mode);
      return Math.max(players, Math.floor(base / players) * players);
    }

    function syncFormulaSplits() {
      if (!quizData) return;
      const mode = getMode();
      const players = playersForMode(mode);
      $$(".formula__duel", refs.setupForm).forEach((el) => {
        const format = formatById(el.dataset.split);
        if (!format) return;
        const base = baseCountFor(format);
        const perPlayer = Math.max(1, Math.floor(base / players));
        const total = Math.max(players, perPlayer * players);
        el.textContent = L(
          `${perPlayer} each${total !== base ? ` (${total})` : ""}`,
          `${perPlayer} cada uno${total !== base ? ` (${total})` : ""}`,
          `${perPlayer} cada um${total !== base ? ` (${total})` : ""}`, `${perPlayer} chacun${total !== base ? ` (${total})` : ""}`);
      });
    }

    function syncSetupUI() {
      const mode = getMode();
      const count = getPlayerCount();
      const onlineAction = getOnlineAction();
      const isOnline = mode === "online";
      const onlineJoin = isOnline && onlineAction === "join";

      refs.console.dataset.mode = mode;
      refs.console.dataset.onlineAction = onlineAction;
      refs.formulaRadios.forEach((radio) => {
        radio.disabled = onlineJoin;
      });

      const visibleFields = mode === "solo" || isOnline ? 1 : mode === "duel" ? 2 : count;
      refs.fieldWraps.forEach((wrap, index) => {
        wrap.hidden = index >= visibleFields;
      });
      refs.fields.dataset.count = String(visibleFields);
      const firstLabel = $('[data-label-for="p1"]', refs.setupForm);
      if (firstLabel)
        firstLabel.textContent =
          mode === "solo" || isOnline ? L("Your nickname", "Tu apodo", "A tua alcunha", "Ton pseudo") : L("Player 1", "Jugador 1", "Jogador 1", "Joueur 1");

      const hints = {
        solo: L("Solo run. Your score can go in the hall of fame.", "Partida en solitario. Tu puntuación puede entrar en el salón de la fama.", "Partida a solo. A tua pontuação pode entrar no salão da fama.", "Partie en solo. Ton score peut entrer dans le panthéon."),
        duel: L("Two players, one phone. Players take alternate questions.", "Dos jugadores, un móvil. Responden preguntas alternas.", "Dois jogadores, um telemóvel. Respondem a perguntas alternadas.", "Deux joueurs, un seul téléphone. Les joueurs répondent aux questions à tour de rôle."),
        multi: L("Two to four players, one phone. Players take turns; the total is rounded so everyone gets the same number of questions.", "De dos a cuatro jugadores, un móvil. Responden por turnos; el total se redondea para que todos tengan las mismas preguntas.", "De dois a quatro jogadores, um telemóvel. Respondem por turnos; o total é arredondado para que todos tenham o mesmo número de perguntas.", "De deux à quatre joueurs, un seul téléphone. Les joueurs répondent à tour de rôle ; le total est arrondi pour que chacun ait le même nombre de questions."),
        online: L("Online room: 2 to 4 players, each on their own phone.", "Sala online: de 2 a 4 jugadores, cada uno en su móvil.", "Sala online: de 2 a 4 jogadores, cada um no seu telemóvel.", "Salle en ligne : de 2 à 4 joueurs, chacun sur son téléphone."),
      };
      refs.modeHint.textContent = hints[mode];

      const pointRule = L("<strong>100 pts</strong> per correct answer, plus up to <strong>+50 pts</strong> speed bonus.", "<strong>100 pts</strong> por acierto, más hasta <strong>+50 pts</strong> de bonus por velocidad.", "<strong>100 pts</strong> por resposta certa, mais até <strong>+50 pts</strong> de bónus por rapidez.", "<strong>100 pts</strong> par bonne réponse, plus jusqu'à <strong>+50 pts</strong> de bonus pour la rapidité.");
      if (mode === "solo") {
        refs.rules.innerHTML = `${pointRule} ${L("The top five solo scores go in the hall of fame.", "Las cinco mejores puntuaciones en solitario entran en el salón de la fama.", "As cinco melhores pontuações a solo entram no salão da fama.", "Les cinq meilleurs scores en solo entrent dans le panthéon.")}`;
      } else if (isOnline) {
        refs.rules.innerHTML = `${pointRule} ${L("Everyone answers the same question at the same time. The host picks the format. 2 to 4 players per room.", "Todos responden a la misma pregunta a la vez. El anfitrión elige el formato. De 2 a 4 jugadores por sala.", "Todos respondem à mesma pergunta ao mesmo tempo. O anfitrião escolhe o formato. De 2 a 4 jogadores por sala.", "Tout le monde répond à la même question en même temps. L'hôte choisit le format. De 2 à 4 joueurs par salle.")}`;
      } else if (mode === "duel") {
        refs.rules.innerHTML = `${pointRule} ${L("Players take alternate questions. Highest score wins.", "Los jugadores responden preguntas alternas. Gana quien más puntos consiga.", "Os jogadores respondem a perguntas alternadas. Ganha quem fizer mais pontos.", "Les joueurs répondent aux questions à tour de rôle. Le meilleur score gagne.")}`;
      } else {
        refs.rules.innerHTML = `${pointRule} ${L("Players take turns; the total is rounded so everyone gets the same number of questions. Highest score wins.", "Los jugadores responden por turnos; el total se redondea para que todos tengan las mismas preguntas. Gana quien más puntos consiga.", "Os jogadores respondem por turnos; o total é arredondado para que todos tenham o mesmo número de perguntas. Ganha quem fizer mais pontos.", "Les joueurs répondent à tour de rôle ; le total est arrondi pour que chacun ait le même nombre de questions. Le meilleur score gagne.")}`;
      }

      refs.startLabel.textContent = isOnline
        ? onlineAction === "join"
          ? L("Join the room", "Unirse a la sala", "Entrar na sala", "Rejoindre la salle")
          : L("Create the room", "Crear una sala", "Criar a sala", "Créer la salle")
        : L("Kick-off", "Empezar partido", "Apito de início", "Coup d'envoi");
      refs.consoleFoot.textContent = isOnline
        ? L("No account, no ads. Share the room code with your mates.", "Sin cuenta ni anuncios. Comparte el código de la sala con tus amigos.", "Sem conta nem anúncios. Partilha o código da sala com os teus amigos.", "Sans compte, sans pub. Partage le code de la salle avec tes amis.")
        : L(`No account, no ads. Just ${badge} football.`, `Sin cuenta ni anuncios. Solo fútbol: ${badge}.`, `Sem conta nem anúncios. Só futebol: ${badge}.`, `Sans compte, sans pub. Juste le foot ${badge}.`);
      syncFormulaSplits();
      hideSetupError();
    }

    function resetInputsForReplay(config) {
      refs.inputs.forEach((input, index) => {
        input.value = config.names[index] || "";
      });
    }

    function handleSubmit(event) {
      event.preventDefault();
      if (quizLoadError) {
        showSetupError(L("The quiz questions could not load. Check your connection, then refresh the page.", "No se pudieron cargar las preguntas. Comprueba tu conexión y recarga la página.", "Não foi possível carregar as perguntas. Verifica a tua ligação e recarrega a página.", "Les questions n'ont pas pu se charger. Vérifie ta connexion, puis recharge la page."));
        return;
      }
      const mode = getMode();
      if (mode !== "online" && !quizData) {
        showSetupError(L("The quiz questions are still loading. Try again in a moment.", "Las preguntas aún se están cargando. Inténtalo de nuevo en un momento.", "As perguntas ainda estão a carregar. Tenta novamente dentro de momentos.", "Les questions sont encore en train de charger. Réessaie dans un instant."));
        return;
      }
      const format = formatById(getFormat());
      const names = [];

      if (mode === "online") {
        const action = getOnlineAction();
        const code = (refs.onlineCode ? refs.onlineCode.value : "").trim().toUpperCase();
        if (action === "join" && !/^[A-Z0-9]{4}$/.test(code)) {
          showSetupError(L("Enter the 4-character room code.", "Escribe el código de sala de 4 caracteres.", "Escreve o código de sala de 4 caracteres.", "Entre le code de salle de 4 caractères."), refs.onlineCode);
          return;
        }
        if (!window.TLQOnline) {
          showSetupError(L("Online rooms are not available right now. Refresh the page and try again.", "Las salas online no están disponibles ahora mismo. Recarga la página e inténtalo de nuevo.", "As salas online não estão disponíveis neste momento. Recarrega a página e tenta novamente.", "Les salles en ligne ne sont pas disponibles pour le moment. Recharge la page et réessaie."));
          return;
        }
        const raw = refs.inputs[0].value.trim();
        window.TLQOnline.enter({
          action,
          name: raw || L("Player", "Jugador", "Jogador", "Joueur"),
          formulaId: format.id,
          code,
        });
        return;
      }

      if (mode === "solo") {
        const raw = refs.inputs[0].value.trim();
        names.push(raw || L("You", "Tú", "Tu", "Toi"));
        if (raw) {
          try {
            window.localStorage.setItem(NAME_KEY, raw);
          } catch (error) {
            /* ignore blocked storage */
          }
        }
      } else {
        const count = mode === "duel" ? 2 : getPlayerCount();
        for (let index = 0; index < count; index += 1) {
          names.push(refs.inputs[index].value.trim() || L(`Player ${index + 1}`, `Jugador ${index + 1}`, `Jogador ${index + 1}`, `Joueur ${index + 1}`));
        }
        const seen = new Map();
        for (let index = 0; index < names.length; index += 1) {
          const key = names[index].toLowerCase();
          if (seen.has(key)) {
            showSetupError(L(`Give each player a different name so the scores are clear. "${names[index]}" is already taken.`, `Dale a cada jugador un nombre distinto para que las puntuaciones queden claras. "${names[index]}" ya está en uso.`, `Dá a cada jogador um nome diferente para que as pontuações fiquem claras. "${names[index]}" já está em uso.`, `Donne à chaque joueur un nom différent pour que les scores soient clairs. « ${names[index]} » est déjà pris.`), refs.inputs[index]);
            return;
          }
          seen.set(key, index);
        }
      }

      startGame({ mode, formatId: format.id, names });
    }

    /* ------------------------------ Game start --------------------------- */

    function pickQuestions(format, count) {
      const pools = { 1: [], 2: [], 3: [] };
      shuffle(quizData.questions).forEach((question) => {
        if (pools[question.level]) pools[question.level].push(question);
      });
      const picked = [];
      [1, 2, 3].forEach((level) => {
        const wanted = format.mix && format.mix[level] ? format.mix[level] : 0;
        picked.push(...pools[level].slice(0, wanted));
      });
      if (picked.length < count) {
        const chosen = new Set(picked);
        const rest = shuffle(quizData.questions.filter((question) => !chosen.has(question)));
        picked.push(...rest.slice(0, count - picked.length));
      }
      return shuffle(picked.slice(0, count)).map((question) => {
        const correctText = question.options[question.answer];
        const options = shuffle(question.options);
        return {
          theme: question.theme,
          level: question.level,
          q: question.q,
          fact: question.fact,
          image: question.image,
          options,
          correctIndex: options.indexOf(correctText),
          sourceOptions: question.options,
          sourceAnswer: question.answer,
        };
      });
    }

    function startGame(config) {
      stopTimer();
      hideConfetti();
      currentAttempt = null;

      const format = formatById(config.formatId);
      const count = totalForFormat(format, config.mode);
      const picked = pickQuestions(format, count);

      state = {
        mode: config.mode,
        format: { ...format, count },
        names: config.names.slice(),
        players: config.names.map((name) => ({ name, score: 0, correct: 0, attempts: 0, streak: 0, bestStreak: 0 })),
        questions: picked,
        totalQuestions: count,
        totalAttempts: count,
        attemptIndex: 0,
        questionIndex: 0,
        ownerIndex: 0,
        history: [],
      };

      lastConfig = { mode: config.mode, formatId: format.id, names: config.names.slice() };
      refs.qFormulaLabel.textContent = `${format.name} · ${format.time} s`;
      refs.progressTrack.setAttribute("aria-valuemax", String(state.totalAttempts));
      refs.progressTrack.setAttribute("aria-valuenow", "0");
      refs.progressTrack.setAttribute("aria-label", L("Quiz progress", "Progreso del quiz", "Progresso do quiz", "Progression du quiz"));
      refs.progressFill.style.width = "0%";

      if (state.mode === "duel" || state.mode === "multi") {
        showLobby(true);
      } else {
        showScreen("quiz");
        startQuestion();
      }
    }

    function currentOwnerIndex() {
      if (!state) return 0;
      if (state.mode === "duel" || state.mode === "multi") return state.questionIndex % state.players.length;
      return 0;
    }

    function startQuestion() {
      if (!state) return;
      state.ownerIndex = currentOwnerIndex();
      const question = state.questions[state.questionIndex];
      const limitMs = state.format.time * 1000;
      currentAttempt = {
        question,
        playerIndex: state.ownerIndex,
        selectedIndex: null,
        correct: null,
        points: 0,
        bonus: 0,
        done: false,
        timedOut: false,
        limitMs,
        remainingMs: limitMs,
        deadline: 0,
        timeTaken: 0,
      };
      renderQuestion();
      startTimer();
      refs.qQuestion.focus({ preventScroll: true });
      scrollToQuizTop();
    }

    function scrollToQuizTop() {
      const topbar = $(".topbar");
      const offset = (topbar ? topbar.getBoundingClientRect().height : 72) + 12;
      const top = refs.quizWrap.getBoundingClientRect().top + window.scrollY - offset;
      window.scrollTo({ top: Math.max(0, top), behavior: REDUCED_MOTION ? "auto" : "smooth" });
    }

    /* ------------------------------ Lobby / pass screen ------------------ */

    function showLobby(first) {
      stopTimer();
      if (!state) return;
      if (refs.lobbyKicker) refs.lobbyKicker.textContent = L("Pass the phone", "Pasa el móvil", "Passa o telemóvel", "Passe le téléphone");
      if (refs.lobbyRoom) refs.lobbyRoom.hidden = true;
      if (refs.lobbyStatus) {
        refs.lobbyStatus.hidden = true;
        refs.lobbyStatus.textContent = "";
      }
      if (refs.lobbyReady) refs.lobbyReady.hidden = false;
      if (refs.lobbyStart) refs.lobbyStart.hidden = true;
      if (refs.lobbyQuit) refs.lobbyQuit.textContent = L("Back to match sheet", "Volver a la ficha del partido", "Voltar à ficha do jogo", "Retour à la feuille de match");
      state.ownerIndex = currentOwnerIndex();
      const owner = state.players[state.ownerIndex];
      refs.lobbyTitle.innerHTML = L(
        `Your turn, <span>${escapeHtml(owner.name)}</span>`,
        `Te toca, <span>${escapeHtml(owner.name)}</span>`,
        `É a tua vez, <span>${escapeHtml(owner.name)}</span>`, `À toi, <span>${escapeHtml(owner.name)}</span>`);
      refs.lobbyText.textContent = first
        ? L(
            `First up: ${owner.name}. Question ${state.questionIndex + 1} of ${state.totalQuestions}. Tap ready when the phone is in the right hands.`,
            `Empieza ${owner.name}. Pregunta ${state.questionIndex + 1} de ${state.totalQuestions}. Pulsa «Listo» cuando el móvil esté en las manos correctas.`,
            `Começa ${owner.name}. Pergunta ${state.questionIndex + 1} de ${state.totalQuestions}. Toca em «Pronto» quando o telemóvel estiver nas mãos certas.`, `Au départ : ${owner.name}. Question ${state.questionIndex + 1} sur ${state.totalQuestions}. Appuie sur « Prêt » quand le téléphone est dans les bonnes mains.`)
        : L(
            `Pass the phone to ${owner.name}. Question ${state.questionIndex + 1} of ${state.totalQuestions}. Tap ready when they are set.`,
            `Pasa el móvil a ${owner.name}. Pregunta ${state.questionIndex + 1} de ${state.totalQuestions}. Pulsa «Listo» cuando esté preparado.`,
            `Passa o telemóvel a ${owner.name}. Pergunta ${state.questionIndex + 1} de ${state.totalQuestions}. Toca em «Pronto» quando estiver preparado.`, `Passe le téléphone à ${owner.name}. Question ${state.questionIndex + 1} sur ${state.totalQuestions}. Appuie sur « Prêt » quand c\'est bon.`);
      refs.lobbyTokens.innerHTML = state.players
        .map(
          (player, index) =>
            `<span class="pass__token${index === state.ownerIndex ? " is-active" : ""}"><span class="scorebar__dot" style="--p-color:${PLAYER_COLORS[index % PLAYER_COLORS.length]}" aria-hidden="true"></span>${escapeHtml(player.name)} · ${formatNumber(player.score)} pts</span>`,
        )
        .join("");
      showScreen("lobby");
      refs.lobbyTitle.focus({ preventScroll: true });
    }

    function onLobbyReady() {
      if (activeScreen !== "lobby" || !state) return;
      showScreen("quiz");
      startQuestion();
    }

    function quitToHome() {
      stopTimer();
      currentAttempt = null;
      hideConfetti();
      showScreen("home");
      refs.startBtn.focus({ preventScroll: true });
    }

    /* ------------------------------ Rendering the question --------------- */

    function renderScorebar() {
      if (!state) return;
      if (state.mode === "solo") {
        const player = state.players[0];
        refs.scorebar.innerHTML = `<span class="scorebar__item is-active"><span class="scorebar__label">${L("Score", "Puntos", "Pontos", "Score")}</span><strong>${formatNumber(player.score)}</strong></span>
          <span class="scorebar__item"><span class="scorebar__label">${L("Streak", "Racha", "Sequência", "Série")}</span><strong>${player.streak}</strong></span>
          <span class="scorebar__item"><span class="scorebar__label">${L("Best", "Mejor", "Melhor", "Record")}</span><strong>${player.bestStreak}</strong></span>`;
        return;
      }
      refs.scorebar.innerHTML = state.players
        .map(
          (player, index) =>
            `<span class="scorebar__item${index === state.ownerIndex ? " is-active" : ""}"><span class="scorebar__dot" style="--p-color:${PLAYER_COLORS[index % PLAYER_COLORS.length]}" aria-hidden="true"></span><span class="scorebar__name">${escapeHtml(player.name)}</span><strong>${formatNumber(player.score)}</strong></span>`,
        )
        .join("");
    }

    function ensureMediaBox() {
      let figure = $("#q-media");
      if (!figure) {
        figure = document.createElement("figure");
        figure.className = "qcard__media";
        figure.id = "q-media";
        figure.hidden = true;
        const img = document.createElement("img");
        img.id = "q-media-img";
        img.alt = "";
        img.width = 1184;
        img.height = 880;
        img.decoding = "async";
        figure.appendChild(img);
        refs.qQuestion.parentNode.insertBefore(figure, refs.qQuestion);
      }
      return figure;
    }

    function renderQuestionMedia(src) {
      const figure = ensureMediaBox();
      const img = $("img", figure);
      if (!src) {
        figure.hidden = true;
        img.removeAttribute("src");
        return;
      }
      img.alt = L("Mystery stadium: which ground is this?", "Estadio misterioso: ¿qué campo es este?", "Estádio misterioso: qual é este campo?", "Stade mystère : quel est ce stade ?");
      if (img.getAttribute("src") !== src) img.src = src;
      figure.hidden = false;
    }

    function renderQuestion() {
      if (!currentAttempt || !state) return;
      const question = currentAttempt.question;
      const player = state.players[currentAttempt.playerIndex];
      const multi = state.mode === "duel" || state.mode === "multi";

      refs.qTheme.textContent = question.theme;
      refs.qDiff.textContent = `${"★".repeat(question.level)} ${DIFFICULTY[question.level - 1]}`;
      refs.qTurn.hidden = !multi;
      if (multi) refs.qTurn.textContent = L(`${player.name}'s turn`, `Turno de ${player.name}`, `Vez de ${player.name}`, `Au tour de ${player.name}`);
      refs.qCounter.textContent = multi
        ? L(`Question ${state.questionIndex + 1} / ${state.totalQuestions} · ${player.name}`, `Pregunta ${state.questionIndex + 1} / ${state.totalQuestions} · ${player.name}`, `Pergunta ${state.questionIndex + 1} / ${state.totalQuestions} · ${player.name}`, `Question ${state.questionIndex + 1} / ${state.totalQuestions} · ${player.name}`)
        : L(`Question ${state.questionIndex + 1} / ${state.totalQuestions}`, `Pregunta ${state.questionIndex + 1} / ${state.totalQuestions}`, `Pergunta ${state.questionIndex + 1} / ${state.totalQuestions}`, `Question ${state.questionIndex + 1} / ${state.totalQuestions}`);
      refs.qQuestion.textContent = question.q;
      renderQuestionMedia(question.image);
      const upcoming = state.questions[state.questionIndex + 1];
      if (upcoming && upcoming.image) {
        const preload = new Image();
        preload.src = upcoming.image;
      }

      refs.answers.innerHTML = question.options
        .map(
          (option, index) =>
            `<button class="answer" type="button" data-index="${index}" aria-label="${L("Answer", "Respuesta", "Resposta", "Réponse")} ${"ABCD"[index]}: ${escapeHtml(option)}"><span class="answer__key" aria-hidden="true">${"ABCD"[index]}</span><span class="answer__text">${escapeHtml(option)}</span></button>`,
        )
        .join("");
      refs.answers.classList.remove("is-locked");

      refs.feedback.hidden = true;
      refs.feedback.className = "feedback";
      refs.nextBtn.disabled = false;
      refs.nextBtn.classList.remove("is-hidden");
      refs.timer.classList.remove("is-urgent");
      renderScorebar();
    }

    function renderAnswersResolved(attempt) {
      const buttons = $$(".answer", refs.answers);
      buttons.forEach((button) => {
        const index = Number(button.dataset.index);
        button.disabled = true;
        button.classList.remove("is-correct", "is-wrong", "is-dimmed");
        const existingMark = $(".answer__mark", button);
        if (existingMark) existingMark.remove();

        if (index === attempt.question.correctIndex) {
          button.classList.add("is-correct");
          const mark = document.createElement("span");
          mark.className = "answer__mark";
          mark.setAttribute("aria-hidden", "true");
          mark.textContent = "✓";
          button.appendChild(mark);
        } else if (index === attempt.selectedIndex) {
          button.classList.add("is-wrong");
          const mark = document.createElement("span");
          mark.className = "answer__mark";
          mark.setAttribute("aria-hidden", "true");
          mark.textContent = "✕";
          button.appendChild(mark);
        } else {
          button.classList.add("is-dimmed");
        }
      });
      refs.answers.classList.add("is-locked");
    }

    function renderFeedback(attempt) {
      const question = attempt.question;
      const correct = attempt.correct;
      const correctText = question.options[question.correctIndex];

      refs.feedback.hidden = false;
      refs.feedback.className = `feedback${attempt.timedOut ? " is-timeout" : correct ? "" : " is-wrong"}`;
      refs.feedbackIcon.textContent = correct ? "✓" : "✕";
      refs.feedbackTitle.textContent = attempt.timedOut
        ? L("Time's up!", "¡Se acabó el tiempo!", "Tempo esgotado!", "Temps écoulé !")
        : correct
          ? pick(GOOD_TITLES)
          : pick(BAD_TITLES);
      refs.feedbackSub.textContent = correct
        ? L(`Correct — ${correctText}.`, `¡Correcto! — ${correctText}.`, `Correto — ${correctText}.`, `Bonne réponse : ${correctText}.`)
        : attempt.timedOut
          ? L(`The whistle went. The answer was ${correctText}.`, `Sonó el silbato. La respuesta era ${correctText}.`, `O apito soou. A resposta era ${correctText}.`, `Le coup de sifflet a retenti. La réponse était ${correctText}.`)
          : L(`Not quite. The answer was ${correctText}.`, `Casi. La respuesta era ${correctText}.`, `Quase. A resposta era ${correctText}.`, `Pas tout à fait. La réponse était ${correctText}.`);
      refs.feedbackPts.textContent = correct ? `+${formatNumber(attempt.points)}` : "+0";
      refs.feedbackExp.textContent = question.fact;
    }

    /* ------------------------------ Timer -------------------------------- */

    function startTimer() {
      stopTimer();
      const attempt = currentAttempt;
      if (!attempt) return;
      attempt.deadline = performance.now() + attempt.limitMs;
      attempt.remainingMs = attempt.limitMs;
      updateTimerUI();
      timerId = window.setInterval(() => {
        if (activeScreen !== "quiz" || !currentAttempt || currentAttempt.done) return;
        const left = Math.max(0, currentAttempt.deadline - performance.now());
        currentAttempt.remainingMs = left;
        updateTimerUI();
        if (left <= 0) {
          stopTimer();
          timeOutAttempt();
        }
      }, 100);
    }

    function stopTimer() {
      if (timerId !== null) {
        window.clearInterval(timerId);
        timerId = null;
      }
    }

    function updateTimerUI() {
      const attempt = currentAttempt;
      if (!attempt) return;
      const seconds = Math.max(0, Math.ceil(attempt.remainingMs / 1000));
      const ratio = Math.max(0, Math.min(1, attempt.remainingMs / attempt.limitMs));
      refs.timerNum.textContent = String(seconds);
      refs.timerCircle.style.strokeDashoffset = (TIMER_CIRCUMFERENCE * (1 - ratio)).toFixed(2);
      refs.timer.classList.toggle("is-urgent", seconds <= 5 && attempt.remainingMs > 0 && !attempt.done);
      refs.timer.setAttribute("aria-label", L(`${seconds} seconds left`, `Quedan ${seconds} s`, `Faltam ${seconds} s`, `${seconds} s restantes`));
    }

    function selectAnswer(index) {
      if (document.body.dataset.online === "1") return;
      const attempt = currentAttempt;
      if (!attempt || attempt.done || activeScreen !== "quiz") return;
      attempt.remainingMs = Math.max(0, attempt.deadline - performance.now());
      resolveAttempt(index, false);
    }

    function timeOutAttempt() {
      const attempt = currentAttempt;
      if (!attempt || attempt.done) return;
      attempt.remainingMs = 0;
      resolveAttempt(-1, true);
    }

    function isLastAttempt() {
      if (!state) return false;
      return state.questionIndex === state.totalQuestions - 1;
    }

    function resolveAttempt(selected, timedOut) {
      stopTimer();
      const attempt = currentAttempt;
      if (!attempt || attempt.done || !state) return;
      const question = attempt.question;
      const correct = !timedOut && selected === question.correctIndex;
      const ratio = timedOut ? 0 : Math.max(0, Math.min(1, attempt.remainingMs / attempt.limitMs));
      const bonus = correct ? Math.round(50 * ratio) : 0;
      const points = correct ? 100 + bonus : 0;
      const timeTaken = Math.max(0, Math.min(state.format.time, state.format.time - attempt.remainingMs / 1000));

      attempt.done = true;
      attempt.timedOut = timedOut;
      attempt.selectedIndex = selected;
      attempt.correct = correct;
      attempt.bonus = bonus;
      attempt.points = points;
      attempt.timeTaken = timeTaken;

      const owner = state.players[attempt.playerIndex];
      owner.attempts += 1;
      owner.correct += correct ? 1 : 0;
      owner.score += points;
      owner.streak = correct ? owner.streak + 1 : 0;
      owner.bestStreak = Math.max(owner.bestStreak, owner.streak);

      state.history.push({
        question,
        playerIndex: attempt.playerIndex,
        playerName: owner.name,
        selectedIndex: selected,
        correct,
        points,
        bonus,
        timedOut,
        timeTaken,
      });
      state.attemptIndex += 1;

      renderAnswersResolved(attempt);
      renderFeedback(attempt);

      refs.nextLabel.textContent = isLastAttempt()
        ? L("See results", "Ver resultados", "Ver resultados", "Voir les résultats")
        : L("Next question", "Siguiente pregunta", "Pergunta seguinte", "Question suivante");
      refs.progressFill.style.width = `${Math.round((state.attemptIndex / state.totalAttempts) * 100)}%`;
      refs.progressTrack.setAttribute("aria-valuenow", String(state.attemptIndex));
      renderScorebar();

      refs.live.textContent = correct
        ? L(`Correct. ${formatNumber(points)} points.`, `Correcto. ${formatNumber(points)} puntos.`, `Correto. ${formatNumber(points)} pontos.`, `Exact. ${formatNumber(points)} points.`)
        : timedOut
          ? L(`Time is up. The answer was ${question.options[question.correctIndex]}.`, `Se acabó el tiempo. La respuesta era ${question.options[question.correctIndex]}.`, `Tempo esgotado. A resposta era ${question.options[question.correctIndex]}.`, `Temps écoulé. La réponse était ${question.options[question.correctIndex]}.`)
          : L(`Not correct. The answer was ${question.options[question.correctIndex]}.`, `No es correcto. La respuesta era ${question.options[question.correctIndex]}.`, `Não é correto. A resposta era ${question.options[question.correctIndex]}.`, `Ce n\'est pas la bonne réponse. La réponse était ${question.options[question.correctIndex]}.`);

      refs.nextBtn.focus({ preventScroll: true });
      window.requestAnimationFrame(() => {
        if (refs.feedback && !refs.feedback.hidden) {
          refs.feedback.scrollIntoView({ block: "nearest", behavior: REDUCED_MOTION ? "auto" : "smooth" });
        }
      });
    }

    function advance() {
      if (document.body.dataset.online === "1") return;
      const attempt = currentAttempt;
      if (!attempt || !attempt.done || !state) return;

      if (isLastAttempt()) {
        finishGame();
        return;
      }

      state.questionIndex += 1;
      if (state.mode === "solo") {
        startQuestion();
        return;
      }
      showLobby(false);
    }

    /* ------------------------------ Result ------------------------------- */

    function buildReviewHtml() {
      const multi = state.mode === "duel" || state.mode === "multi";
      const items = state.history
        .map((entry, index) => {
          const question = entry.question;
          const correctText = question.options[question.correctIndex];
          const selectedText =
            entry.selectedIndex === -1
              ? L("No answer (time ran out)", "Sin respuesta (se acabó el tiempo)", "Sem resposta (tempo esgotado)", "Pas de réponse (temps écoulé)")
              : question.options[entry.selectedIndex];
          return `<details class="review__item">
            <summary>
              <span class="review__num ${entry.correct ? "is-correct" : "is-wrong"}" aria-hidden="true">${String(index + 1).padStart(2, "0")}</span>
              <span class="review__q">${multi ? `<span class="review__who">${escapeHtml(entry.playerName)}</span>` : ""}${escapeHtml(question.q)}</span>
              <span class="review__pts ${entry.correct ? "" : "is-wrong"}">+${formatNumber(entry.points)}</span>
              <span class="review__chev" aria-hidden="true">⌄</span>
            </summary>
            <div class="review__body">
              <p><span class="review__label">${L("Your answer", "Tu respuesta", "A tua resposta", "Ta réponse")}</span><strong>${escapeHtml(selectedText)}</strong></p>
              <p><span class="review__label">${L("Correct answer", "Respuesta correcta", "Resposta correta", "Bonne réponse")}</span><strong>${escapeHtml(correctText)}</strong></p>
              <p class="review__fact"><span class="review__label">${L("The fact", "El dato", "O facto", "L'info")}</span>${escapeHtml(question.fact)}</p>
            </div>
          </details>`;
        })
        .join("");

      return `<section class="result__review" aria-labelledby="review-title">
        <div class="review__head">
          <div>
            <p class="kicker">${L("Answer sheet", "Hoja de respuestas", "Folha de respostas", "Feuille de réponses")}</p>
            <h2 class="review__title" id="review-title">${multi ? L("The full answer sheet", "Hoja de respuestas completa", "A folha de respostas completa", "La feuille de réponses complète") : L("Your answer sheet", "Tu hoja de respuestas", "A tua folha de respostas", "Ta feuille de réponses")}</h2>
          </div>
          <p class="review__hint">${L("Tap a question to see the answer and the fact behind it.", "Toca una pregunta para ver la respuesta y el dato que hay detrás.", "Toca numa pergunta para ver a resposta e o facto por trás dela.", "Appuie sur une question pour voir la réponse et l'info derrière.")}</p>
        </div>
        <div class="review__list">${items}</div>
      </section>`;
    }

    function finishGame() {
      stopTimer();
      if (!state) return;

      const format = state.format;
      const mode = state.mode;
      const multi = mode === "duel" || mode === "multi";
      const sorted = state.players.slice().sort((a, b) => b.score - a.score || b.correct - a.correct);
      const totalAnswers = state.history.length;
      const correctTotal = state.history.filter((entry) => entry.correct).length;
      const scoreTotal = state.history.reduce((sum, entry) => sum + entry.points, 0);
      const speedBonus = state.history.reduce((sum, entry) => sum + entry.bonus, 0);
      const pct = totalAnswers ? Math.round((correctTotal / totalAnswers) * 100) : 0;
      const bestStreak = state.players.reduce((best, player) => Math.max(best, player.bestStreak), 0);
      const avgTime = totalAnswers ? state.history.reduce((sum, entry) => sum + entry.timeTaken, 0) / totalAnswers : 0;
      const quizUrl = `${window.location.origin}${window.location.pathname}`;
      const me = state.players[0];

      let html = "";
      let shareText = "";
      let showConfetti = false;

      if (!multi) {
        const pctTitle =
          pct === 100
            ? L("Top bins. Every single one.", "A la escuadra. Todas sin fallar.", "Canto superior. Todas sem falhar.", "En pleine lucarne. Toutes sans faute.")
            : pct >= 85
              ? L("Captain material.", "Madera de capitán.", "Material de capitão.", "Étoffe de capitaine.")
              : pct >= 70
                ? L("First-team regular.", "Titular indiscutible.", "Titular indiscutível.", "Titulaire indiscutable.")
                : pct >= 50
                  ? L("Solid squad player.", "Jugador de equipo muy sólido.", "Jogador de equipa muito sólido.", "Solide joueur d'effectif.")
                  : pct >= 30
                    ? L("Super sub.", "Revulsivo de lujo.", "Suplente de luxo.", "Joker de luxe.")
                    : L("Back to training.", "Vuelta a los entrenamientos.", "De volta ao treino.", "Retour à l'entraînement.");

        const title = pctTitle;
        const kicker = L(`Full-time · ${format.name}`, `Final · ${format.name}`, `Final · ${format.name}`, `Fin du match · ${format.name}`);
        const subtitle = L(
          `<strong>${escapeHtml(me.name)}</strong>, you scored <strong>${formatNumber(scoreTotal)} pts</strong> in the ${escapeHtml(badge)} quiz.`,
          `<strong>${escapeHtml(me.name)}</strong>, has sumado <strong>${formatNumber(scoreTotal)} pts</strong> en el quiz de ${escapeHtml(badge)}.`,
          `<strong>${escapeHtml(me.name)}</strong>, marcaste <strong>${formatNumber(scoreTotal)} pts</strong> no quiz de ${escapeHtml(badge)}.`, `<strong>${escapeHtml(me.name)}</strong>, tu as marqué <strong>${formatNumber(scoreTotal)} pts</strong> au quiz ${escapeHtml(badge)}.`);
        const verse = scribble;
        let hallNote = "";

        showConfetti = pct >= 60 && correctTotal > 0;
        shareText = L(
          `⚽ ${badge} quiz — ${format.name}\n${me.name}: ${formatNumber(scoreTotal)} pts · ${pct}% · ${correctTotal}/${totalAnswers} correct\nBest streak: ${bestStreak}. Can you beat me? ${quizUrl}`,
          `⚽ Quiz de ${badge} — ${format.name}\n${me.name}: ${formatNumber(scoreTotal)} pts · ${pct}% · ${correctTotal}/${totalAnswers} aciertos\nMejor racha: ${bestStreak}. ¿Puedes superarme? ${quizUrl}`,
          `⚽ Quiz de ${badge} — ${format.name}\n${me.name}: ${formatNumber(scoreTotal)} pts · ${pct}% · ${correctTotal}/${totalAnswers} certas\nMelhor sequência: ${bestStreak}. Consegues bater-me? ${quizUrl}`, `⚽ Quiz ${badge} — ${format.name}\n${me.name} : ${formatNumber(scoreTotal)} pts · ${pct}% · ${correctTotal}/${totalAnswers} bonnes réponses\nMeilleure série : ${bestStreak}. Tu peux faire mieux ? ${quizUrl}`);

        if (mode === "solo" && scoreTotal > 0) {
          const rank = saveHallEntry({
            name: me.name,
            score: scoreTotal,
            pct,
            correct: correctTotal,
            total: totalAnswers,
            format: format.name,
            date: Date.now(),
          });
          if (rank === 1) hallNote = L("Top of the hall of fame!", "¡Líder del salón de la fama!", "Líder do salão da fama!", "En tête du panthéon !");
          else if (rank > 1) hallNote = L(`Number ${rank} in the hall of fame.`, `Puesto ${rank} en el salón de la fama.`, `Lugar ${rank} no salão da fama.`, `Place ${rank} au panthéon.`);
        }

        const ringOffset = (RING_CIRCUMFERENCE * (1 - pct / 100)).toFixed(2);
        html = `<div class="result__top">
            <p class="kicker">${kicker}</p>
            <h1 class="result__title" id="result-title" tabindex="-1">${title}</h1>
            <p class="result__sub">${subtitle}</p>
          </div>
          <div class="result__main">
            <div class="result__ring">
              <svg viewBox="0 0 160 160" aria-hidden="true">
                <circle class="ring__bg" cx="80" cy="80" r="66"></circle>
                <circle class="ring__fg" cx="80" cy="80" r="66" style="stroke-dashoffset:${ringOffset}"></circle>
              </svg>
              <div class="result__pct"><strong>${pct}%</strong><span>${L(`${correctTotal} of ${totalAnswers} correct`, `${correctTotal} de ${totalAnswers} aciertos`, `${correctTotal} de ${totalAnswers} certas`, `${correctTotal} bonnes réponses sur ${totalAnswers}`)}</span></div>
            </div>
            <div class="result__panel">
              <p class="result__score"><span>${L("Final score", "Puntuación final", "Pontuação final", "Score final")}</span><strong>${formatNumber(scoreTotal)}</strong><span>${L("points", "puntos", "pontos", "points")}</span></p>
              <dl class="result__stats">
                <div><dt>${L("Correct answers", "Aciertos", "Respostas certas", "Bonnes réponses")}</dt><dd>${correctTotal} / ${totalAnswers}</dd></div>
                <div><dt>${L("Best streak", "Mejor racha", "Melhor sequência", "Meilleure série")}</dt><dd>${bestStreak}</dd></div>
                <div><dt>${L("Speed bonus", "Bonus de velocidad", "Bónus de rapidez", "Bonus de rapidité")}</dt><dd>+${formatNumber(speedBonus)}</dd></div>
                <div><dt>${L("Average time", "Tiempo medio", "Tempo médio", "Temps moyen")}</dt><dd>${avgTime.toFixed(1)} s</dd></div>
              </dl>
            </div>
          </div>
          <div class="result__actions">
            <button class="btn btn--primary btn--xl" type="button" data-result-action="again">${L("Play again", "Jugar otra vez", "Jogar outra vez", "Rejouer")} <span class="btn__arrow" aria-hidden="true">→</span></button>
            <button class="btn btn--ghost" type="button" data-result-action="share">${L("Share score", "Compartir puntuación", "Partilhar pontuação", "Partager le score")}</button>
            <button class="btn btn--ghost" type="button" data-result-action="home">${L("Back to match sheet", "Volver a la ficha del partido", "Voltar à ficha do jogo", "Retour à la feuille de match")}</button>
          </div>
          ${hallNote ? `<p class="result__hall-note">${hallNote}</p>` : ""}
          <p class="result__verse">${escapeHtml(verse)}</p>
          ${buildReviewHtml()}`;
      } else {
        const tied = sorted.length > 1 && sorted[0].score === sorted[1].score;
        const winners = tied ? sorted.filter((player) => player.score === sorted[0].score) : [sorted[0]];
        const title = tied
          ? L("It's a dead heat!", "¡Empate técnico!", "Empate técnico!", "Égalité parfaite !")
          : L(`${escapeHtml(sorted[0].name)} takes the win!`, `¡${escapeHtml(sorted[0].name)} se lleva la victoria!`, `${escapeHtml(sorted[0].name)} leva a vitória!`, `${escapeHtml(sorted[0].name)} remporte la victoire !`);
        const podium = sorted
          .map(
            (player, index) => `<div class="podium__row${winners.includes(player) ? " is-winner" : ""}" role="listitem">
              <span class="podium__rank" aria-hidden="true">${index + 1}</span>
              <span class="podium__who"><strong>${escapeHtml(player.name)}</strong><small>${L(`${player.correct}/${player.attempts} correct · best streak ${player.bestStreak}`, `${player.correct}/${player.attempts} aciertos · mejor racha ${player.bestStreak}`, `${player.correct}/${player.attempts} certas · melhor sequência ${player.bestStreak}`, `${player.correct}/${player.attempts} bonnes réponses · meilleure série ${player.bestStreak}`)}</small></span>
              <span class="podium__score"><strong>${formatNumber(player.score)}</strong><small>pts</small></span>
            </div>`,
          )
          .join("");
        const modeLabel = MODE_LABEL[mode];
        const subtitle = tied
          ? L(`Level on ${formatNumber(sorted[0].score)} pts at the top. Share a rematch and settle it.`, `Empate en lo más alto con ${formatNumber(sorted[0].score)} pts. Proponed una revancha y decidid quién gana.`, `Empate no topo com ${formatNumber(sorted[0].score)} pts. Propõe uma revanche e decidam quem ganha.`, `Égalité en tête avec ${formatNumber(sorted[0].score)} pts. Lance une revanche et départagez-vous.`)
          : L(`${escapeHtml(sorted[0].name)} finishes top of the ${format.count}-question ${format.name.toLowerCase()}. Here is how the room finished.`, `${escapeHtml(sorted[0].name)} acaba primero en el ${format.name.toLowerCase()} de ${format.count} preguntas. Así ha quedado la sala.`, `${escapeHtml(sorted[0].name)} termina em primeiro no ${format.name.toLowerCase()} de ${format.count} perguntas. Assim terminou a sala.`, `${escapeHtml(sorted[0].name)} termine en tête du ${format.name.toLowerCase()} de ${format.count} questions. Voici comment la salle a terminé.`);

        html = `<div class="result__top">
            <p class="kicker">${L(`Full-time · ${modeLabel} · ${format.name}`, `Final · ${modeLabel} · ${format.name}`, `Final · ${modeLabel} · ${format.name}`, `Fin du match · ${modeLabel} · ${format.name}`)}</p>
            <h1 class="result__title" id="result-title" tabindex="-1">${title}</h1>
            <p class="result__sub">${subtitle}</p>
          </div>
          <div class="result__podium" role="list" aria-label="${L("Final standings", "Clasificación final", "Classificação final", "Classement final")}">${podium}</div>
          <div class="result__actions">
            <button class="btn btn--primary btn--xl" type="button" data-result-action="again">${L("Rematch", "Revancha", "Revanche", "Revanche")} <span class="btn__arrow" aria-hidden="true">→</span></button>
            <button class="btn btn--ghost" type="button" data-result-action="share">${L("Share score", "Compartir puntuación", "Partilhar pontuação", "Partager le score")}</button>
            <button class="btn btn--ghost" type="button" data-result-action="home">${L("Back to match sheet", "Volver a la ficha del partido", "Voltar à ficha do jogo", "Retour à la feuille de match")}</button>
          </div>
          <p class="result__verse">${escapeHtml(scribble)}</p>
          ${buildReviewHtml()}`;

        shareText = L(
          `⚽ ${badge} quiz — ${format.name} ${modeLabel}\n${sorted
            .map((player, index) => `${index + 1}. ${player.name} — ${formatNumber(player.score)} pts`)
            .join("\n")}\nFancy your chances? ${quizUrl}`,
          `⚽ Quiz de ${badge} — ${format.name} ${modeLabel}\n${sorted
            .map((player, index) => `${index + 1}. ${player.name} — ${formatNumber(player.score)} pts`)
            .join("\n")}\n¿Te animas? ${quizUrl}`,
          `⚽ Quiz de ${badge} — ${format.name} ${modeLabel}\n${sorted
            .map((player, index) => `${index + 1}. ${player.name} — ${formatNumber(player.score)} pts`)
            .join("\n")}\nAtreves-te? ${quizUrl}`, `⚽ Quiz ${badge} — ${format.name} ${modeLabel}\n${sorted
            .map((player, index) => `${index + 1}. ${player.name} — ${formatNumber(player.score)} pts`)
            .join("\n")}\nTu te sens prêt ? ${quizUrl}`);
        showConfetti = sorted[0].score > 0;
      }

      lastShareText = shareText;
      refs.resultContent.innerHTML = html;
      showScreen("result");

      const resultTitle = $("#result-title", refs.resultContent);
      if (resultTitle) resultTitle.focus({ preventScroll: true });
      refs.live.textContent = multi
        ? L(`Quiz complete. ${escapeHtml(sorted[0].name)} wins with ${formatNumber(sorted[0].score)} points.`, `Quiz terminado. ${escapeHtml(sorted[0].name)} gana con ${formatNumber(sorted[0].score)} puntos.`, `Quiz terminado. ${escapeHtml(sorted[0].name)} ganha com ${formatNumber(sorted[0].score)} pontos.`, `Quiz terminé. ${escapeHtml(sorted[0].name)} gagne avec ${formatNumber(sorted[0].score)} points.`)
        : L(`Quiz complete. Final score: ${formatNumber(scoreTotal)} points.`, `Quiz terminado. Puntuación final: ${formatNumber(scoreTotal)} puntos.`, `Quiz terminado. Pontuação final: ${formatNumber(scoreTotal)} pontos.`, `Quiz terminé. Score final : ${formatNumber(scoreTotal)} points.`);

      if (showConfetti) launchConfetti();
      else hideConfetti();
    }

    /* ------------------------------ Confetti ----------------------------- */

    function hideConfetti() {
      if (confettiRaf) {
        window.cancelAnimationFrame(confettiRaf);
        confettiRaf = 0;
      }
      const canvas = refs.confetti;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);
      canvas.style.display = "none";
    }

    function launchConfetti() {
      hideConfetti();
      if (REDUCED_MOTION) return;
      const canvas = refs.confetti;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const width = window.innerWidth;
      const height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.display = "block";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const colors = ["#e2202f", "#fff5e4", "#f2c14e", "#1f9d63", "#ffffff", "#ff8a5c"];
      const pieces = Array.from({ length: 150 }, () => ({
        x: Math.random() * width,
        y: -20 - Math.random() * height * 0.6,
        w: 6 + Math.random() * 7,
        h: 10 + Math.random() * 10,
        vx: -1.6 + Math.random() * 3.2,
        vy: 2.4 + Math.random() * 3.8,
        rot: Math.random() * Math.PI,
        vr: -0.2 + Math.random() * 0.4,
        color: colors[Math.floor(Math.random() * colors.length)],
      }));

      const start = performance.now();
      const duration = 3400;
      const tick = (now) => {
        const elapsed = now - start;
        ctx.clearRect(0, 0, width, height);
        ctx.globalAlpha = Math.max(0, Math.min(1, 1 - Math.max(0, elapsed - 2300) / 1100));
        pieces.forEach((piece) => {
          piece.x += piece.vx;
          piece.y += piece.vy;
          piece.vy += 0.025;
          piece.rot += piece.vr;
          ctx.save();
          ctx.translate(piece.x, piece.y);
          ctx.rotate(piece.rot);
          ctx.fillStyle = piece.color;
          ctx.fillRect(-piece.w / 2, -piece.h / 2, piece.w, piece.h);
          ctx.restore();
        });
        if (elapsed < duration) {
          confettiRaf = window.requestAnimationFrame(tick);
        } else {
          confettiRaf = 0;
          ctx.clearRect(0, 0, width, height);
          canvas.style.display = "none";
        }
      };
      confettiRaf = window.requestAnimationFrame(tick);
    }

    /* ------------------------------ Screens ------------------------------ */

    function showScreen(name) {
      Object.entries(screens).forEach(([key, screen]) => {
        if (screen) screen.hidden = key !== name;
      });
      activeScreen = name;
      if (name !== "result") hideConfetti();
      window.scrollTo({ top: 0, behavior: "auto" });
    }

    /* ------------------------------ Events ------------------------------- */

    refs.setupForm.addEventListener("submit", handleSubmit);
    refs.modeRadios.forEach((radio) => radio.addEventListener("change", syncSetupUI));
    refs.playerCountRadios.forEach((radio) => radio.addEventListener("change", syncSetupUI));
    refs.onlineActionRadios.forEach((radio) => radio.addEventListener("change", syncSetupUI));
    refs.inputs.forEach((input) =>
      input.addEventListener("input", () => {
        hideSetupError();
      }),
    );
    if (refs.onlineCode) {
      refs.onlineCode.addEventListener("input", () => {
        refs.onlineCode.value = refs.onlineCode.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 4);
        if (refs.onlineError) refs.onlineError.hidden = true;
        hideSetupError();
      });
    }

    refs.answers.addEventListener("click", (event) => {
      const button = event.target.closest(".answer");
      if (!button || activeScreen !== "quiz" || !currentAttempt || currentAttempt.done) return;
      selectAnswer(Number(button.dataset.index));
    });

    refs.nextBtn.addEventListener("click", advance);
    refs.lobbyReady.addEventListener("click", onLobbyReady);
    refs.lobbyQuit.addEventListener("click", () => {
      if (document.body.dataset.online === "1") return;
      quitToHome();
    });

    refs.wallClear.addEventListener("click", () => {
      if (!loadHall().length) return;
      let confirmed = true;
      try {
        confirmed = window.confirm(L("Clear the hall of fame on this device?", "¿Borrar el salón de la fama de este dispositivo?", "Limpar o salão da fama neste dispositivo?", "Vider le panthéon de cet appareil ?"));
      } catch (error) {
        confirmed = true;
      }
      if (!confirmed) return;
      saveHall([]);
      renderHall();
    });

    refs.resultContent.addEventListener("click", async (event) => {
      const button = event.target.closest("[data-result-action]");
      if (!button) return;
      const action = button.dataset.resultAction;
      if (action === "again") {
        if (!lastConfig) return;
        resetInputsForReplay(lastConfig);
        startGame({ ...lastConfig, names: lastConfig.names.slice() });
      } else if (action === "share") {
        const ok = await copyText(lastShareText);
        flashButton(button, ok ? L("Score copied!", "¡Puntuación copiada!", "Pontuação copiada!", "Score copié !") : L("Copy failed", "No se pudo copiar", "Não foi possível copiar", "Copie impossible"));
      } else if (action === "home") {
        currentAttempt = null;
        stopTimer();
        showScreen("home");
        refs.startBtn.focus({ preventScroll: true });
      }
    });

    document.addEventListener("keydown", (event) => {
      if (document.body.dataset.online === "1") return;
      if (activeScreen !== "quiz" || !currentAttempt) return;
      const tag = (event.target && event.target.tagName) || "";
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag)) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;

      if (!currentAttempt.done) {
        if (event.repeat) return;
        const key = event.key.toLowerCase();
        let index = -1;
        if (key >= "1" && key <= "4") index = Number(key) - 1;
        else if (["a", "b", "c", "d"].includes(key)) index = "abcd".indexOf(key);
        if (index >= 0) {
          event.preventDefault();
          selectAnswer(index);
        }
      } else if (event.key === "Enter" || event.key === " ") {
        if (event.target === refs.nextBtn) return;
        event.preventDefault();
        refs.nextBtn.click();
      }
    });

    /* ------------------------------ Boot --------------------------------- */

    try {
      refs.inputs[0].value = window.localStorage.getItem(NAME_KEY) || "";
    } catch (error) {
      /* ignore blocked storage */
    }

    renderHall();
    syncSetupUI();
    refs.startBtn.disabled = true;
    if (refs.startLabel) refs.startLabel.textContent = L("Loading…", "Cargando…", "A carregar…", "Chargement…");

    // With 19 quizzes the topbar nav scrolls sideways on desktop. Center the
    // current quiz and fade the cut edges so clipped links do not look broken.
    const nav = $(".topbar__nav");
    if (nav) {
      const updateNav = () => {
        const scrollable = nav.scrollWidth > nav.clientWidth + 2;
        nav.classList.toggle("is-scrollable", scrollable);
        nav.classList.toggle("is-fade-left", scrollable && nav.scrollLeft > 2);
        nav.classList.toggle("is-fade-right", scrollable && nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 2);
      };
      const currentLink = $(".topbar__link.is-current", nav);
      if (currentLink && nav.scrollWidth > nav.clientWidth + 2) {
        nav.scrollLeft = Math.max(0, currentLink.offsetLeft - (nav.clientWidth - currentLink.offsetWidth) / 2);
      }
      nav.addEventListener("scroll", updateNav, { passive: true });
      window.addEventListener("resize", updateNav);
      updateNav();
    }

    try {
      const bankBase = document.body.dataset.bankBase || "/assets/data";
      const response = await fetch(`${bankBase}/${slug}.json`, { cache: "no-cache" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const data = await response.json();
      if (!data || !Array.isArray(data.questions) || data.questions.length < 8) throw new Error("Bad quiz data");
      quizData = data;
      refs.startBtn.disabled = false;
      syncSetupUI();
    } catch (error) {
      quizLoadError = true;
      refs.startBtn.disabled = true;
      showSetupError(L("The quiz questions could not load. Check your connection, then refresh the page.", "No se pudieron cargar las preguntas. Comprueba tu conexión y recarga la página.", "Não foi possível carregar as perguntas. Verifica a tua ligação e recarrega a página.", "Les questions n'ont pas pu se charger. Vérifie ta connexion, puis recharge la page."));
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
