/* Three Lions Quiz — online rooms client
 * 2 to 4 players, each on their own phone. The server owns questions, timer,
 * scores and rankings; this client polls the room and renders the view.
 */
(function () {
  "use strict";

  const LANG = document.documentElement.lang === "es" ? "es" : document.documentElement.lang === "pt" ? "pt" : document.documentElement.lang === "fr" ? "fr" : "en";
  const API_BASE = String(window.TL_API_BASE || "").replace(/\/$/, "");
  const L = (en, es, pt, fr) => (LANG === "es" ? es : LANG === "pt" ? pt : LANG === "fr" ? fr : en);

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));
  const TIMER_CIRC = 2 * Math.PI * 20;
  const PLAYER_COLORS = ["#f2c14e", "#69c5f2", "#ff7a82", "#9be38f"];
  const GOOD_TITLES = LANG === "es" ? ["¡A la escuadra!", "¡Definición de crack!", "¡Qué golazo!", "¡Al fondo de la red!", "¡Gol!", "¡Golazo del siglo!"] : LANG === "pt" ? ["Canto superior!", "Finalização de craque!", "Que pontapé!", "No fundo da rede!", "Golo!", "Golaço do século!"] : LANG === "fr" ? ["En pleine lucarne !", "Finition de tueur !", "Quelle frappe !", "Au fond des filets !", "But !", "But de légende !"] : ["Top corner!", "Clinical finish!", "What a strike!", "Back of the net!", "Goal!", "Worldie!"];
  const BAD_TITLES = LANG === "es" ? ["Al palo", "¡Parado!", "Por poco", "Fuera de juego", "Por encima del larguero"] : LANG === "pt" ? ["À trave", "Defendido!", "Por pouco", "Fora de jogo", "Por cima da barra"] : LANG === "fr" ? ["Sur le poteau", "Arrêté !", "Juste à côté", "Hors-jeu", "Au-dessus de la barre"] : ["Off the woodwork", "Saved!", "Just wide", "Flag up", "Over the bar"];
  const DIFFICULTY = LANG === "es" ? ["Fácil", "Media", "Difícil"] : LANG === "pt" ? ["Fácil", "Média", "Difícil"] : LANG === "fr" ? ["Facile", "Moyenne", "Difficile"] : ["Easy", "Medium", "Hard"];
  const FORMULA_NAMES = {
    warmup: L("Warm-up", "Calentamiento", "Aquecimento", "Échauffement"),
    starter: L("Starter", "Inicio", "Arranque", "Départ"),
    legend: L("Legend", "Leyenda", "Lenda", "Légende"),
    marathon: L("Marathon", "Maratón", "Maratona", "Marathon"),
  };
  const SERVER_ERROR_ES = {
    "Bad answer.": "Respuesta no válida.",
    "Enter a nickname.": "Escribe un apodo.",
    "Finish the game first.": "Termina antes la partida.",
    "Method not allowed.": "Método no permitido.",
    "No question is open right now.": "Ahora mismo no hay ninguna pregunta abierta.",
    "Only the host can close the room.": "Solo el anfitrión puede cerrar la sala.",
    "Only the host can skip the reveal.": "Solo el anfitrión puede saltar la revelación.",
    "Only the host can start a rematch.": "Solo el anfitrión puede iniciar una revancha.",
    "Only the host can start the game.": "Solo el anfitrión puede empezar la partida.",
    "Quiz questions could not be loaded.": "No se pudieron cargar las preguntas.",
    "Room not found.": "Sala no encontrada.",
    "Room not found. Check the code and try again.": "Sala no encontrada. Comprueba el código e inténtalo de nuevo.",
    "That nickname is already taken in this room. Pick another one.": "Ese apodo ya está en uso en esta sala. Elige otro.",
    "The game has already started.": "La partida ya ha empezado.",
    "The room server hit an unexpected error. Try again.": "El servidor de salas sufrió un error inesperado. Inténtalo de nuevo.",
    "This room belongs to another quiz.": "Esta sala pertenece a otro quiz.",
    "This room has already started. Wait for a rematch or create a new room.": "Esta sala ya ha empezado. Espera a una revancha o crea una sala nueva.",
    "This room is full (4 players maximum).": "Esta sala está llena (4 jugadores como máximo).",
    "Unknown quiz.": "Quiz desconocido.",
    "Unknown room action.": "Acción de sala desconocida.",
    "You are no longer in this room.": "Ya no estás en esta sala.",
    "You need at least 2 players to start.": "Hacen falta al menos 2 jugadores para empezar.",
  };
  const SERVER_ERROR_PT = {
    "Bad answer.": "Resposta inválida.",
    "Enter a nickname.": "Escreve uma alcunha.",
    "Finish the game first.": "Termina primeiro o jogo.",
    "Method not allowed.": "Método não permitido.",
    "No question is open right now.": "Neste momento não há nenhuma pergunta aberta.",
    "Only the host can close the room.": "Só o anfitrião pode fechar a sala.",
    "Only the host can skip the reveal.": "Só o anfitrião pode saltar a revelação.",
    "Only the host can start a rematch.": "Só o anfitrião pode iniciar uma revanche.",
    "Only the host can start the game.": "Só o anfitrião pode começar o jogo.",
    "Quiz questions could not be loaded.": "Não foi possível carregar as perguntas.",
    "Room not found.": "Sala não encontrada.",
    "Room not found. Check the code and try again.": "Sala não encontrada. Verifica o código e tenta novamente.",
    "That nickname is already taken in this room. Pick another one.": "Essa alcunha já está a ser usada nesta sala. Escolhe outra.",
    "The game has already started.": "O jogo já começou.",
    "The room server hit an unexpected error. Try again.": "O servidor das salas teve um erro inesperado. Tenta novamente.",
    "This room belongs to another quiz.": "Esta sala pertence a outro quiz.",
    "This room has already started. Wait for a rematch or create a new room.": "Esta sala já começou. Espera por uma revanche ou cria uma sala nova.",
    "This room is full (4 players maximum).": "Esta sala está cheia (máximo de 4 jogadores).",
    "Unknown quiz.": "Quiz desconhecido.",
    "Unknown room action.": "Ação de sala desconhecida.",
    "You are no longer in this room.": "Já não estás nesta sala.",
    "You need at least 2 players to start.": "São precisos pelo menos 2 jogadores para começar.",
  };
  const SERVER_ERROR_FR = {
    "Bad answer.": "Réponse invalide.",
    "Enter a nickname.": "Entre un pseudo.",
    "Finish the game first.": "Termine d'abord la partie.",
    "Method not allowed.": "Méthode non autorisée.",
    "No question is open right now.": "Aucune question n'est ouverte pour le moment.",
    "Only the host can close the room.": "Seul l'hôte peut fermer la salle.",
    "Only the host can skip the reveal.": "Seul l'hôte peut passer la révélation.",
    "Only the host can start a rematch.": "Seul l'hôte peut lancer une revanche.",
    "Only the host can start the game.": "Seul l'hôte peut lancer la partie.",
    "Quiz questions could not be loaded.": "Les questions n'ont pas pu être chargées.",
    "Room not found.": "Salle introuvable.",
    "Room not found. Check the code and try again.": "Salle introuvable. Vérifie le code et réessaie.",
    "That nickname is already taken in this room. Pick another one.": "Ce pseudo est déjà pris dans cette salle. Choisis-en un autre.",
    "The game has already started.": "La partie a déjà commencé.",
    "The room server hit an unexpected error. Try again.": "Le serveur des salles a rencontré une erreur inattendue. Réessaie.",
    "This room belongs to another quiz.": "Cette salle appartient à un autre quiz.",
    "This room has already started. Wait for a rematch or create a new room.": "Cette salle a déjà commencé. Attends une revanche ou crée une nouvelle salle.",
    "This room is full (4 players maximum).": "Cette salle est complète (4 joueurs maximum).",
    "Unknown quiz.": "Quiz inconnu.",
    "Unknown room action.": "Action de salle inconnue.",
    "You are no longer in this room.": "Tu n'es plus dans cette salle.",
    "You need at least 2 players to start.": "Il faut au moins 2 joueurs pour commencer.",
  };
  const REDUCED_MOTION = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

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
  const pick = (list) => list[Math.floor(Math.random() * list.length)];
  const pad2 = (value) => String(value).padStart(2, "0");
  const formulaLabel = (view) => FORMULA_NAMES[view.formulaId] || view.formulaName || "";
  const serverError = (data, fallback) => {
    const message = data && data.error;
    if (!message) return fallback;
    if (LANG === "es") return SERVER_ERROR_ES[message] || message;
    if (LANG === "pt") return SERVER_ERROR_PT[message] || message;
    if (LANG === "fr") return SERVER_ERROR_FR[message] || message;
    return message;
  };

  let refs = null;
  let slug = "";
  let badge = "Three Lions";
  let scribble = L("Form is temporary. Class is permanent.", "La forma es temporal; la clase es permanente.", "A forma é temporária; a classe é permanente.", "La forme est temporaire. La classe est permanente.");
  let currentScreen = "home";
  let lastShareText = "";
  let timerId = null;
  let confettiRaf = 0;

  const session = {
    roomCode: null,
    playerId: null,
    token: null,
    active: false,
    connecting: false,
    view: null,
    clockOffset: 0,
    pollTimer: null,
    pollFailures: 0,
    renderedRoundKey: "",
    renderedFinished: false,
    submitting: false,
    nextPending: false,
  };

  function collectRefs() {
    refs = {
      home: $("#screen-home"),
      lobby: $("#screen-lobby"),
      quiz: $("#screen-quiz"),
      result: $("#screen-result"),
      startBtn: $("#start-btn"),
      startLabel: $("#start-label"),
      onlineError: $("#online-error"),
      onlineCode: $("#input-online-code"),
      answers: $("#answers"),
      nextBtn: $("#next-btn"),
      nextLabel: $("#next-label"),
      feedback: $("#feedback"),
      feedbackIcon: $("#feedback-icon"),
      feedbackTitle: $("#feedback-title"),
      feedbackSub: $("#feedback-sub"),
      feedbackPts: $("#feedback-pts"),
      feedbackExp: $("#feedback-exp"),
      qFormulaLabel: $("#q-formula-label"),
      qTheme: $("#q-theme"),
      qDiff: $("#q-diff"),
      qTurn: $("#q-turn"),
      qCounter: $("#q-counter"),
      qQuestion: $("#q-question"),
      progressTrack: $("#progress-track"),
      progressFill: $("#progress-fill"),
      timer: $("#timer"),
      timerCircle: $("#timer-circle"),
      timerNum: $("#timer-num"),
      scorebar: $("#scorebar"),
      confetti: $("#confetti"),
      live: $("#a11y-live"),
      lobbyKicker: $("#lobby-kicker"),
      lobbyTitle: $("#lobby-title"),
      lobbyText: $("#lobby-text"),
      lobbyRoom: $("#lobby-room"),
      lobbyCode: $("#lobby-code"),
      lobbyTokens: $("#lobby-tokens"),
      lobbyStatus: $("#lobby-status"),
      lobbyReady: $("#lobby-ready"),
      lobbyStart: $("#lobby-start"),
      lobbyCopy: $("#lobby-copy"),
      lobbyShare: $("#lobby-share"),
      lobbyQuit: $("#lobby-quit"),
      lobbyCrest: $(".pass__crest"),
      resultContent: $("#result-content"),
    };
  }

  /* ------------------------------ Helpers ------------------------------ */

  function showScreen(name) {
    const screens = { home: refs.home, lobby: refs.lobby, quiz: refs.quiz, result: refs.result };
    Object.entries(screens).forEach(([key, screen]) => {
      if (screen) screen.hidden = key !== name;
    });
    currentScreen = name;
    if (name !== "result") hideConfetti();
    window.scrollTo({ top: 0, behavior: "auto" });
  }

  function setLive(message) {
    if (refs.live) refs.live.textContent = message;
  }

  function showOnlineError(message) {
    if (!refs.onlineError) return;
    refs.onlineError.textContent = message;
    refs.onlineError.hidden = false;
  }

  function clearOnlineError() {
    if (!refs.onlineError) return;
    refs.onlineError.textContent = "";
    refs.onlineError.hidden = true;
  }

  function storageKey() {
    return `tlq:online:${slug}`;
  }

  function saveSession() {
    try {
      window.sessionStorage.setItem(
        storageKey(),
        JSON.stringify({ roomCode: session.roomCode, playerId: session.playerId, token: session.token }),
      );
    } catch (error) {
      /* storage can be blocked; the room still works in this tab */
    }
  }

  function loadSession() {
    try {
      const raw = window.sessionStorage.getItem(storageKey());
      if (!raw) return null;
      const data = JSON.parse(raw);
      if (data && typeof data.roomCode === "string" && typeof data.playerId === "string" && typeof data.token === "string") {
        return data;
      }
    } catch (error) {
      /* ignore unreadable session */
    }
    return null;
  }

  function clearStoredSession() {
    try {
      window.sessionStorage.removeItem(storageKey());
    } catch (error) {
      /* ignore */
    }
  }

  function creds() {
    return { code: session.roomCode, playerId: session.playerId, token: session.token, lang: LANG };
  }

  async function postJson(path, body) {
    try {
      const response = await fetch(API_BASE + path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body || {}),
        cache: "no-store",
      });
      let data = null;
      try {
        data = await response.json();
      } catch (error) {
        data = null;
      }
      return { ok: response.ok && data && data.ok, status: response.status, data: data || {} };
    } catch (error) {
      return { ok: false, status: 0, data: { error: L("Connection lost. Check your network and try again.", "Se perdió la conexión. Comprueba tu red e inténtalo de nuevo.", "Ligação perdida. Verifica a tua rede e tenta novamente.", "Connexion perdue. Vérifie ton réseau et réessaie.") } };
    }
  }

  async function copyText(text) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (error) {
      /* fall through to the legacy path */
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
    let copied = false;
    try {
      copied = document.execCommand("copy");
    } catch (error) {
      copied = false;
    }
    area.remove();
    return copied;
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

  /* ------------------------------ Confetti ----------------------------- */

  function hideConfetti() {
    if (confettiRaf) {
      window.cancelAnimationFrame(confettiRaf);
      confettiRaf = 0;
    }
    const canvas = refs.confetti;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (context) context.clearRect(0, 0, canvas.width, canvas.height);
    canvas.style.display = "none";
  }

  function launchConfetti() {
    hideConfetti();
    if (REDUCED_MOTION) return;
    const canvas = refs.confetti;
    if (!canvas) return;
    const context = canvas.getContext("2d");
    if (!context) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const width = window.innerWidth;
    const height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.display = "block";
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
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
      context.clearRect(0, 0, width, height);
      context.globalAlpha = Math.max(0, Math.min(1, 1 - Math.max(0, elapsed - 2300) / 1100));
      pieces.forEach((piece) => {
        piece.x += piece.vx;
        piece.y += piece.vy;
        piece.vy += 0.025;
        piece.rot += piece.vr;
        context.save();
        context.translate(piece.x, piece.y);
        context.rotate(piece.rot);
        context.fillStyle = piece.color;
        context.fillRect(-piece.w / 2, -piece.h / 2, piece.w, piece.h);
        context.restore();
      });
      if (elapsed < duration) confettiRaf = window.requestAnimationFrame(tick);
      else {
        confettiRaf = 0;
        context.clearRect(0, 0, width, height);
        canvas.style.display = "none";
      }
    };
    confettiRaf = window.requestAnimationFrame(tick);
  }

  /* ------------------------------ Polling ------------------------------ */

  function clearPoll() {
    if (session.pollTimer) {
      window.clearTimeout(session.pollTimer);
      session.pollTimer = null;
    }
  }

  function schedulePoll(delay) {
    clearPoll();
    if (!session.active) return;
    session.pollTimer = window.setTimeout(pollOnce, delay);
  }

  async function pollOnce() {
    if (!session.active) return;
    const params = new URLSearchParams(creds());
    try {
      const response = await fetch(`${API_BASE}/api/room/state?${params.toString()}`, { cache: "no-store" });
      let data = null;
      try {
        data = await response.json();
      } catch (error) {
        data = null;
      }
      if (response.status === 404 || response.status === 403) {
        endSession(serverError(data, L("This room is no longer available.", "Esta sala ya no está disponible.", "Esta sala já não está disponível.", "Cette salle n'est plus disponible.")));
        return;
      }
      if (!response.ok || !data || !data.ok || !data.view) {
        session.pollFailures += 1;
        schedulePoll(session.pollFailures >= 3 ? 1500 : 700);
        return;
      }
      session.pollFailures = 0;
      const view = data.view;
      applyView(view);
      schedulePoll(view.status === "finished" ? 1200 : 500);
    } catch (error) {
      session.pollFailures += 1;
      schedulePoll(1200);
    }
  }

  /* ------------------------------ Timer -------------------------------- */

  function stopRoundTimer() {
    if (timerId !== null) {
      window.clearInterval(timerId);
      timerId = null;
    }
  }

  function serverNow() {
    return Date.now() + session.clockOffset;
  }

  function tickTimer() {
    const view = session.view;
    if (!view || !session.active) return;
    if (view.status === "question") {
      const total = view.seconds * 1000;
      const left = Math.max(0, view.endsAt - serverNow());
      const seconds = Math.ceil(left / 1000);
      refs.timerNum.textContent = String(seconds);
      refs.timerCircle.style.strokeDashoffset = (TIMER_CIRC * (1 - Math.max(0, Math.min(1, left / total)))).toFixed(2);
      refs.timer.classList.toggle("is-urgent", left <= 5000 && left > 0 && !view.answered);
      refs.timer.setAttribute("aria-label", L(`${seconds} seconds left`, `Quedan ${seconds} s`, `${seconds} s restantes`, `${seconds} s restantes`));
      if (left <= 0) {
        $$(".answer", refs.answers).forEach((button) => {
          button.disabled = true;
        });
        refs.answers.classList.add("is-locked");
        if (!view.answered) renderWaiting(view, true);
      }
    } else if (view.status === "revealed") {
      refs.timerNum.textContent = "0";
      refs.timerCircle.style.strokeDashoffset = String(TIMER_CIRC);
      refs.timer.classList.remove("is-urgent");
      updateRevealNext(view);
    }
  }

  function startRoundTimer(view) {
    stopRoundTimer();
    if (!view || !session.active) return;
    tickTimer();
    timerId = window.setInterval(tickTimer, 100);
  }

  /* ------------------------------ Rendering ---------------------------- */

  function playerDot(index) {
    return `<span class="scorebar__dot" style="--p-color:${PLAYER_COLORS[index % PLAYER_COLORS.length]}" aria-hidden="true"></span>`;
  }

  function renderScorebar(view) {
    refs.scorebar.innerHTML = view.players
      .map(
        (player, index) =>
          `<span class="scorebar__item${player.id === view.you.id ? " is-active" : ""}">${playerDot(index)}<span class="scorebar__name">${escapeHtml(player.name)}</span><strong>${formatNumber(player.score)}</strong></span>`,
      )
      .join("");
  }

  function renderLobby(view) {
    stopRoundTimer();
    session.renderedRoundKey = "";
    session.renderedFinished = false;
    const host = view.you.isHost;
    const enteredLobby = currentScreen !== "lobby";
    if (enteredLobby) showScreen("lobby");
    refs.lobbyKicker.textContent = L("Online room", "Sala online", "Sala online", "Salle en ligne");
    refs.lobbyTitle.innerHTML = host ? L("Your room is <span>ready</span>", "Tu sala está <span>lista</span>", "A tua sala está <span>pronta</span>", `Ta salle est <span>prête</span>`) : L("You're <span>in</span>", "Estás <span>dentro</span>", "Estás <span>dentro</span>", `Tu es <span>dans la salle</span>`);
    refs.lobbyText.textContent = host
      ? L("Share the code with your friends. The game starts when you want, with 2 to 4 players.", "Comparte el código con tus amigos. La partida empieza cuando quieras, con 2 a 4 jugadores.", "Partilha o código com os teus amigos. O jogo começa quando quiseres, com 2 a 4 jogadores.", "Partage le code avec tes amis. La partie commence quand tu veux, de 2 à 4 joueurs.")
      : L("Waiting for the host to start the game. Stay on this page.", "Esperando a que el anfitrión empiece la partida. No cierres esta página.", "À espera que o anfitrião comece o jogo. Não feches esta página.", "En attente du lancement de la partie par l'hôte. Reste sur cette page.");
    refs.lobbyRoom.hidden = false;
    refs.lobbyCode.textContent = view.code;
    refs.lobbyTokens.innerHTML = view.players
      .map(
        (player, index) =>
          `<span class="pass__token${player.id === view.you.id ? " is-active" : ""}">${playerDot(index)}${escapeHtml(player.name)}${player.isHost ? " ★" : ""}</span>`,
      )
      .join("");
    refs.lobbyStatus.hidden = false;
    refs.lobbyStatus.textContent = host
      ? view.players.length >= 2
        ? L("Everyone in? Start when you are ready.", "¿Ya estáis todos? Empieza cuando quieras.", "Já estão todos? Começa quando quiseres.", "Tout le monde est là ? Lance la partie quand tu veux.")
        : L("Waiting for at least one more player…", "Esperando al menos a un jugador más…", "À espera de pelo menos mais um jogador…", "En attente d'au moins un autre joueur…")
      : L("Waiting for the host to start the game…", "Esperando a que el anfitrión empiece la partida…", "À espera que o anfitrião comece o jogo…", "En attente du lancement de la partie par l'hôte…");
    refs.lobbyReady.hidden = true;
    refs.lobbyStart.hidden = !host;
    refs.lobbyStart.disabled = !view.canStart;
    refs.lobbyStart.innerHTML = L(`Start the game <span class="btn__arrow" aria-hidden="true">→</span>`, `Empezar la partida <span class="btn__arrow" aria-hidden="true">→</span>`, `Começar o jogo <span class="btn__arrow" aria-hidden="true">→</span>`, `Lancer la partie <span class="btn__arrow" aria-hidden="true">→</span>`);
    refs.lobbyQuit.textContent = L("Leave room", "Salir de la sala", "Sair da sala", "Quitter la salle");
    refs.lobbyQuit.hidden = false;
    if (enteredLobby) refs.lobbyTitle.focus({ preventScroll: true });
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

  function renderQuestionBase(view) {
    refs.qFormulaLabel.textContent = `${formulaLabel(view)} · ${view.seconds} s`;
    refs.progressTrack.setAttribute("aria-valuemax", String(view.totalQuestions));
    refs.progressTrack.setAttribute("aria-valuenow", String(view.index));
    refs.progressFill.style.width = `${Math.round((view.index / view.totalQuestions) * 100)}%`;
    refs.qTheme.textContent = view.theme;
    refs.qDiff.textContent = `${"★".repeat(view.level)} ${DIFFICULTY[view.level - 1]}`;
    refs.qTurn.hidden = true;
    refs.qCounter.textContent = L(`Question ${view.index + 1} / ${view.totalQuestions}`, `Pregunta ${view.index + 1} / ${view.totalQuestions}`, `Pergunta ${view.index + 1} / ${view.totalQuestions}`, `Question ${view.index + 1} / ${view.totalQuestions}`);
    refs.qQuestion.textContent = view.q;
    renderQuestionMedia(view.image);
    refs.answers.innerHTML = view.options
      .map(
        (option, index) =>
          `<button class="answer" type="button" data-index="${index}" aria-label="${L("Answer", "Respuesta", "Resposta", "Réponse")} ${"ABCD"[index]}: ${escapeHtml(option)}"><span class="answer__key" aria-hidden="true">${"ABCD"[index]}</span><span class="answer__text">${escapeHtml(option)}</span></button>`,
      )
      .join("");
    refs.answers.classList.remove("is-locked");
    refs.feedback.hidden = true;
    refs.feedback.className = "feedback";
    refs.feedbackPts.textContent = "";
    refs.feedbackExp.hidden = false;
    refs.nextBtn.hidden = true;
    refs.nextBtn.disabled = false;
    refs.timer.classList.remove("is-urgent");
    refs.timerNum.textContent = String(view.seconds);
    refs.timerCircle.style.strokeDashoffset = "0";
    refs.qQuestion.focus({ preventScroll: true });
  }

  function renderWaiting(view, timedOut) {
    const pickIndex = view.myPick;
    $$(".answer", refs.answers).forEach((button) => {
      const index = Number(button.dataset.index);
      button.disabled = true;
      button.classList.remove("is-correct", "is-wrong", "is-dimmed", "is-picked");
      const mark = $(".answer__mark", button);
      if (mark) mark.remove();
      if (pickIndex !== null && pickIndex !== undefined && index === pickIndex) button.classList.add("is-picked");
      else button.classList.add("is-dimmed");
    });
    refs.answers.classList.add("is-locked");
    refs.feedback.hidden = false;
    refs.feedback.className = `feedback${timedOut ? " is-timeout" : " is-waiting"}`;
    refs.feedbackIcon.textContent = timedOut ? "!" : "⏳";
    refs.feedbackTitle.textContent = timedOut ? L("Time's up!", "¡Se acabó el tiempo!", "Tempo esgotado!", "Temps écoulé !") : L("Answer locked", "Respuesta enviada", "Resposta enviada", "Réponse envoyée");
    refs.feedbackSub.textContent = L("Waiting for the other players…", "Esperando a los demás jugadores…", "À espera dos outros jogadores…", "En attente des autres joueurs…");
    refs.feedbackPts.textContent = "";
    refs.feedbackExp.hidden = true;
    refs.feedbackExp.textContent = "";
    refs.nextBtn.hidden = true;
  }

  function updateRevealNext(view) {
    if (!session.active || !view || view.status !== "revealed") return;
    const isLast = view.index === view.totalQuestions - 1;
    const remaining = Math.max(0, Math.ceil((view.nextAt - serverNow()) / 1000));
    if (view.canNext) {
      refs.nextBtn.disabled = session.nextPending;
      refs.nextLabel.textContent = isLast ? L("See the final standings", "Ver la clasificación final", "Ver a classificação final", "Voir le classement final") : L("Next question", "Siguiente pregunta", "Pergunta seguinte", "Question suivante");
    } else {
      refs.nextBtn.disabled = true;
      refs.nextLabel.textContent = isLast
        ? L(`Standings in ${remaining}s`, `Clasificación en ${remaining} s`, `Classificação em ${remaining} s`, `Classement dans ${remaining} s`)
        : L(`Next question in ${remaining}s`, `Siguiente pregunta en ${remaining} s`, `Pergunta seguinte em ${remaining} s`, `Question suivante dans ${remaining} s`);
    }
  }

  function renderReveal(view) {
    const mine = view.myResult || { correct: false, timedOut: true, points: 0 };
    const myPick = view.myPick;
    $$(".answer", refs.answers).forEach((button) => {
      const index = Number(button.dataset.index);
      button.disabled = true;
      button.classList.remove("is-correct", "is-wrong", "is-dimmed", "is-picked");
      const oldMark = $(".answer__mark", button);
      if (oldMark) oldMark.remove();
      if (index === view.correctIndex) {
        button.classList.add("is-correct");
        const mark = document.createElement("span");
        mark.className = "answer__mark";
        mark.setAttribute("aria-hidden", "true");
        mark.textContent = "✓";
        button.appendChild(mark);
      } else if (myPick !== null && myPick !== undefined && index === myPick) {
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

    refs.feedback.hidden = false;
    refs.feedback.className = `feedback${mine.timedOut ? " is-timeout" : mine.correct ? "" : " is-wrong"}`;
    refs.feedbackIcon.textContent = mine.correct ? "✓" : mine.timedOut ? "!" : "✕";
    refs.feedbackTitle.textContent = mine.correct ? pick(GOOD_TITLES) : mine.timedOut ? L("Time's up!", "¡Se acabó el tiempo!", "Tempo esgotado!", "Temps écoulé !") : pick(BAD_TITLES);
    refs.feedbackSub.textContent = mine.correct
      ? L(`Correct — ${view.answer}.`, `¡Correcto! — ${view.answer}.`, `Correto! — ${view.answer}.`, `Bonne réponse : ${view.answer}.`)
      : mine.timedOut
        ? L(`The whistle went. The answer was ${view.answer}.`, `Sonó el silbato. La respuesta era ${view.answer}.`, `Soou o apito. A resposta era ${view.answer}.`, `Le coup de sifflet a retenti. La réponse était ${view.answer}.`)
        : L(`Not quite. The answer was ${view.answer}.`, `Casi. La respuesta era ${view.answer}.`, `Quase. A resposta era ${view.answer}.`, `Pas tout à fait. La réponse était ${view.answer}.`);
    refs.feedbackPts.textContent = mine.correct ? `+${formatNumber(mine.points)}` : "+0";
    refs.feedbackExp.hidden = false;
    refs.feedbackExp.textContent = view.explanation;
    refs.nextBtn.hidden = false;
    refs.nextBtn.disabled = !view.canNext;
    updateRevealNext(view);

    refs.progressTrack.setAttribute("aria-valuenow", String(view.index + 1));
    refs.progressFill.style.width = `${Math.round(((view.index + 1) / view.totalQuestions) * 100)}%`;
    setLive(
      mine.correct
        ? L(`Correct. ${formatNumber(mine.points)} points.`, `Correcto. ${formatNumber(mine.points)} puntos.`, `Correto. ${formatNumber(mine.points)} pontos.`, `Exact. ${formatNumber(mine.points)} points.`)
        : mine.timedOut
          ? L(`Time is up. The answer was ${view.answer}.`, `Se acabó el tiempo. La respuesta era ${view.answer}.`, `Tempo esgotado. A resposta era ${view.answer}.`, `Temps écoulé. La réponse était ${view.answer}.`)
          : L(`Not correct. The answer was ${view.answer}.`, `No es correcto. La respuesta era ${view.answer}.`, `Não está certo. A resposta era ${view.answer}.`, `Ce n\'est pas la bonne réponse. La réponse était ${view.answer}.`),
    );
  }

  function buildReview(view) {
    const entries = view.history.slice().sort((a, b) => a.index - b.index);
    const items = entries
      .map((entry, index) => {
        const question = entry.question;
        const correctText = question.options[question.correctIndex];
        const selectedText =
          entry.selectedIndex === -1 ? L("No answer (time ran out)", "Sin respuesta (se acabó el tiempo)", "Sem resposta (o tempo acabou)", "Pas de réponse (temps écoulé)") : question.options[entry.selectedIndex];
        return `<details class="review__item">
            <summary>
              <span class="review__num ${entry.correct ? "is-correct" : "is-wrong"}" aria-hidden="true">${pad2(index + 1)}</span>
              <span class="review__q"><span class="review__who">${escapeHtml(entry.playerName)}</span>${escapeHtml(question.q)}</span>
              <span class="review__pts ${entry.correct ? "" : "is-wrong"}">+${formatNumber(entry.points)}</span>
              <span class="review__chev" aria-hidden="true">⌄</span>
            </summary>
            <div class="review__body">
              <p><span class="review__label">${L("Answer given", "Respuesta dada", "Resposta dada", "Réponse donnée")}</span><strong>${escapeHtml(selectedText)}</strong></p>
              <p><span class="review__label">${L("Correct answer", "Respuesta correcta", "Resposta certa", "Bonne réponse")}</span><strong>${escapeHtml(correctText)}</strong></p>
              <p class="review__fact"><span class="review__label">${L("The fact", "El dato", "O facto", "L'info")}</span>${escapeHtml(question.fact)}</p>
            </div>
          </details>`;
      })
      .join("");
    return `<section class="result__review" aria-labelledby="review-title">
        <div class="review__head">
          <div>
            <p class="kicker">${L("Answer sheet", "Hoja de respuestas", "Folha de respostas", "Feuille de réponses")}</p>
            <h2 class="review__title" id="review-title">${L("The full answer sheet", "Hoja de respuestas completa", "Folha de respostas completa", "La feuille de réponses complète")}</h2>
          </div>
          <p class="review__hint">${L("Tap a question to see the answer and the fact behind it.", "Toca una pregunta para ver la respuesta y el dato que hay detrás.", "Toca numa pergunta para ver a resposta e o facto por trás dela.", "Appuie sur une question pour voir la réponse et l'info derrière.")}</p>
        </div>
        <div class="review__list">${items}</div>
      </section>`;
  }

  function buildShareText(view, sorted) {
    const quizUrl = `${window.location.origin}${window.location.pathname}`;
    return L(
      `⚽ ${badge} quiz — ${formulaLabel(view)} Online\n${sorted
        .map((player, index) => `${index + 1}. ${player.name} — ${formatNumber(player.score)} pts`)
        .join("\n")}\nFancy your chances? ${quizUrl}`,
      `⚽ Quiz de ${badge} — ${formulaLabel(view)} En línea\n${sorted
        .map((player, index) => `${index + 1}. ${player.name} — ${formatNumber(player.score)} pts`)
        .join("\n")}\n¿Te animas? ${quizUrl}`,
      `⚽ Quiz ${badge} — ${formulaLabel(view)} Online\n${sorted
        .map((player, index) => `${index + 1}. ${player.name} — ${formatNumber(player.score)} pts`)
        .join("\n")}\nAchas que consegues? ${quizUrl}`, `⚽ Quiz ${badge} — ${formulaLabel(view)} En ligne\n${sorted
        .map((player, index) => `${index + 1}. ${player.name} — ${formatNumber(player.score)} pts`)
        .join("\n")}\nTu te sens prêt ? ${quizUrl}`);
  }

  function renderResult(view) {
    stopRoundTimer();
    const sorted = view.players.slice().sort((a, b) => b.score - a.score || b.correct - a.correct);
    const tied = sorted.length > 1 && sorted[0].score === sorted[1].score;
    const winners = tied ? sorted.filter((player) => player.score === sorted[0].score) : [sorted[0]];
    const title = tied ? L("It's a dead heat!", "¡Empate técnico!", "Empate técnico!", "Égalité parfaite !") : L(`${escapeHtml(sorted[0].name)} takes the win!`, `¡${escapeHtml(sorted[0].name)} se lleva la victoria!`, `${escapeHtml(sorted[0].name)} leva a vitória!`, `${escapeHtml(sorted[0].name)} remporte la victoire !`);
    const subtitle = tied
      ? L(`Level on ${formatNumber(sorted[0].score)} pts at the top. Start a rematch and settle it.`, `Empate en lo más alto con ${formatNumber(sorted[0].score)} pts. Inicia una revancha y decidid quién gana.`, `Empate no topo com ${formatNumber(sorted[0].score)} pts. Inicia uma revanche e decidam quem ganha.`, `Égalité en tête avec ${formatNumber(sorted[0].score)} pts. Lance une revanche et départagez-vous.`)
      : L(`${escapeHtml(sorted[0].name)} finishes top of the ${view.totalQuestions}-question ${formulaLabel(view).toLowerCase()}. Here is how the room finished.`, `${escapeHtml(sorted[0].name)} acaba primero en el ${formulaLabel(view).toLowerCase()} de ${view.totalQuestions} preguntas. Así ha quedado la sala.`, `${escapeHtml(sorted[0].name)} termina no topo do ${formulaLabel(view).toLowerCase()} de ${view.totalQuestions} perguntas. Assim ficou a sala.`, `${escapeHtml(sorted[0].name)} termine en tête du ${formulaLabel(view).toLowerCase()} de ${view.totalQuestions} questions. Voici comment la salle a terminé.`);
    const podium = sorted
      .map(
        (player, index) => `<div class="podium__row${winners.includes(player) ? " is-winner" : ""}" role="listitem">
              <span class="podium__rank" aria-hidden="true">${index + 1}</span>
              <span class="podium__who"><strong>${escapeHtml(player.name)}</strong><small>${L(`${player.correct}/${player.attempts} correct · best streak ${player.bestStreak}`, `${player.correct}/${player.attempts} aciertos · mejor racha ${player.bestStreak}`, `${player.correct}/${player.attempts} certas · melhor sequência ${player.bestStreak}`, `${player.correct}/${player.attempts} bonnes réponses · meilleure série ${player.bestStreak}`)}</small></span>
              <span class="podium__score"><strong>${formatNumber(player.score)}</strong><small>pts</small></span>
            </div>`,
      )
      .join("");
    lastShareText = buildShareText(view, sorted);
    refs.resultContent.innerHTML = `<div class="result__top">
        <p class="kicker">${L(`Full-time · Online · ${escapeHtml(formulaLabel(view))}`, `Final · En línea · ${escapeHtml(formulaLabel(view))}`, `Final · Online · ${escapeHtml(formulaLabel(view))}`, `Fin du match · En ligne · ${escapeHtml(formulaLabel(view))}`)}</p>
        <h1 class="result__title" id="result-title" tabindex="-1">${title}</h1>
        <p class="result__sub">${subtitle}</p>
      </div>
      <div class="result__podium" role="list" aria-label="${L("Final standings", "Clasificación final", "Classificação final", "Classement final")}">${podium}</div>
      <div class="result__actions">
        ${
          view.canRematch
            ? `<button class="btn btn--primary btn--xl" type="button" data-online-action="rematch">${L("Rematch", "Revancha", "Revanche", "Revanche")} <span class="btn__arrow" aria-hidden="true">→</span></button>`
            : ""
        }
        <button class="btn btn--ghost" type="button" data-online-action="share">${L("Share score", "Compartir puntuación", "Partilhar pontuação", "Partager le score")}</button>
        <button class="btn btn--ghost" type="button" data-online-action="leave">${L("Back to match sheet", "Volver a la ficha del partido", "Voltar à ficha do jogo", "Retour à la feuille de match")}</button>
      </div>
      ${view.canRematch ? "" : `<p class="result__hall-note">${L("Waiting for the host to start a rematch…", "Esperando a que el anfitrión inicie una revancha…", "À espera que o anfitrião inicie uma revanche…", "En attente du lancement d'une revanche par l'hôte…")}</p>`}
      <p class="result__verse">${escapeHtml(scribble)}</p>
      ${buildReview(view)}`;
    if (currentScreen !== "result") showScreen("result");
    const titleEl = $("#result-title", refs.resultContent);
    if (titleEl) titleEl.focus({ preventScroll: true });
    setLive(L(`Quiz complete. ${sorted[0].name} wins with ${formatNumber(sorted[0].score)} points.`, `Quiz terminado. ${sorted[0].name} gana con ${formatNumber(sorted[0].score)} puntos.`, `Quiz terminado. ${sorted[0].name} ganha com ${formatNumber(sorted[0].score)} pontos.`, `Quiz terminé. ${sorted[0].name} gagne avec ${formatNumber(sorted[0].score)} points.`));
    if (sorted[0].score > 0) launchConfetti();
  }

  function applyView(view) {
    if (!session.active) return;
    session.view = view;
    session.clockOffset = view.serverNow - Date.now();

    if (view.status === "lobby") {
      renderLobby(view);
      return;
    }
    if (view.status === "finished") {
      if (!session.renderedFinished) {
        session.renderedFinished = true;
        session.renderedRoundKey = "";
        renderResult(view);
      }
      return;
    }
    session.renderedFinished = false;
    if (currentScreen !== "quiz") showScreen("quiz");
    const key = `${view.index}:${view.status}`;
    if (view.status === "question") {
      if (session.renderedRoundKey !== key) {
        session.renderedRoundKey = key;
        renderQuestionBase(view);
        renderScorebar(view);
        startRoundTimer(view);
        if (view.answered) renderWaiting(view, false);
      } else {
        renderScorebar(view);
        if (view.answered) renderWaiting(view, false);
        else if (timerId === null) startRoundTimer(view);
      }
    } else if (view.status === "revealed") {
      if (session.renderedRoundKey !== key) {
        session.renderedRoundKey = key;
        renderQuestionBase(view);
        renderScorebar(view);
        renderReveal(view);
        startRoundTimer(view);
      } else {
        updateRevealNext(view);
        if (timerId === null) startRoundTimer(view);
      }
    }
  }

  /* ------------------------------ Actions ------------------------------ */

  async function submitAnswer(index) {
    const view = session.view;
    if (!session.active || !view || view.status !== "question" || view.answered || session.submitting) return;
    if (serverNow() >= view.endsAt) return;
    session.submitting = true;
    const result = await postJson("/api/room/answer", { ...creds(), index });
    session.submitting = false;
    if (result.ok && result.data.view) {
      applyView(result.data.view);
    } else if (result.status === 403 || result.status === 404) {
      endSession(serverError(result.data, L("This room is no longer available.", "Esta sala ya no está disponible.", "Esta sala já não está disponível.", "Cette salle n'est plus disponible.")));
    }
  }

  async function skipReveal() {
    const view = session.view;
    if (!session.active || !view || view.status !== "revealed" || !view.canNext || session.nextPending) return;
    session.nextPending = true;
    updateRevealNext(view);
    const result = await postJson("/api/room/next", creds());
    session.nextPending = false;
    if (result.ok && result.data.view) {
      applyView(result.data.view);
      schedulePoll(500);
    } else if (result.status === 403 || result.status === 404) {
      endSession(serverError(result.data, L("This room is no longer available.", "Esta sala ya no está disponible.", "Esta sala já não está disponível.", "Cette salle n'est plus disponible.")));
    }
  }

  async function startGame() {
    const view = session.view;
    if (!session.active || !view || view.status !== "lobby" || !view.you.isHost || !view.canStart) return;
    refs.lobbyStart.disabled = true;
    const result = await postJson("/api/room/start", creds());
    if (result.ok && result.data.view) {
      applyView(result.data.view);
      schedulePoll(500);
    } else {
      refs.lobbyStart.disabled = false;
      refs.lobbyStatus.textContent = serverError(result.data, L("Could not start the game. Try again.", "No se pudo empezar la partida. Inténtalo de nuevo.", "Não foi possível começar o jogo. Tenta novamente.", "Impossible de lancer la partie. Réessaie."));
    }
  }

  async function rematch() {
    const result = await postJson("/api/room/rematch", creds());
    if (result.ok && result.data.view) {
      session.renderedFinished = false;
      applyView(result.data.view);
      schedulePoll(500);
    } else {
      setLive(serverError(result.data, L("Could not start a rematch.", "No se pudo iniciar la revancha.", "Não foi possível iniciar a revanche.", "Impossible de lancer la revanche. Réessaie.")));
    }
  }

  function resetSetupLabels() {
    if (!refs.startBtn) return;
    refs.startBtn.disabled = false;
    const actionInput = $('input[name="onlineAction"]:checked');
    refs.startLabel.textContent = actionInput && actionInput.value === "join" ? L("Join the room", "Unirse a la sala", "Entrar na sala", "Rejoindre la salle") : L("Create the room", "Crear una sala", "Criar uma sala", "Créer la salle");
  }

  function endSession(message) {
    stopRoundTimer();
    clearPoll();
    hideConfetti();
    session.active = false;
    session.connecting = false;
    session.view = null;
    session.pollFailures = 0;
    session.roomCode = null;
    session.playerId = null;
    session.token = null;
    session.renderedRoundKey = "";
    session.renderedFinished = false;
    session.submitting = false;
    session.nextPending = false;
    delete document.body.dataset.online;
    clearStoredSession();
    showScreen("home");
    const modeInput = $('input[name="mode"]:checked');
    if (modeInput) modeInput.dispatchEvent(new Event("change", { bubbles: true }));
    resetSetupLabels();
    if (message) showOnlineError(message);
    if (refs.startBtn) refs.startBtn.focus({ preventScroll: true });
  }

  async function leaveRoom() {
    if (!session.active) return;
    const payload = creds();
    try {
      await fetch(`${API_BASE}/api/room/leave`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        cache: "no-store",
        keepalive: true,
      });
    } catch (error) {
      /* leave anyway: the room expires on its own */
    }
    endSession();
  }

  function inviteLink() {
    const url = new URL(window.location.href);
    url.search = "";
    url.hash = "";
    url.searchParams.set("room", session.roomCode);
    return url.toString();
  }

  async function enter({ action, name, formulaId, code }) {
    if (session.connecting || session.active) return;
    session.connecting = true;
    clearOnlineError();
    if (refs.startBtn) refs.startBtn.disabled = true;
    if (refs.startLabel) refs.startLabel.textContent = L("Connecting…", "Conectando…", "A ligar…", "Connexion…");

    const path = action === "join" ? "/api/room/join" : "/api/room/create";
    const body =
      action === "join"
        ? { quizId: slug, code, name, lang: LANG }
        : { quizId: slug, formulaId, name, lang: LANG };
    const result = await postJson(path, body);
    session.connecting = false;
    if (!result.ok) {
      if (refs.startBtn) refs.startBtn.disabled = false;
      resetSetupLabels();
      showOnlineError(serverError(result.data, L("Could not open the room. Check your connection and try again.", "No se pudo abrir la sala. Comprueba tu conexión e inténtalo de nuevo.", "Não foi possível abrir a sala. Verifica a tua ligação e tenta novamente.", "Impossible d'ouvrir la salle. Vérifie ta connexion et réessaie.")));
      return;
    }

    session.roomCode = result.data.roomCode;
    session.playerId = result.data.playerId;
    session.token = result.data.token;
    session.active = true;
    session.pollFailures = 0;
    session.renderedRoundKey = "";
    session.renderedFinished = false;
    document.body.dataset.online = "1";
    saveSession();
    clearOnlineError();
    try {
      window.history.replaceState({}, "", window.location.pathname);
    } catch (error) {
      /* ignore */
    }
    applyView(result.data.view);
    schedulePoll(500);
  }

  /* ------------------------------ Events ------------------------------- */

  function bindEvents() {
    refs.answers.addEventListener("click", (event) => {
      if (document.body.dataset.online !== "1") return;
      const button = event.target.closest(".answer");
      if (!button || button.disabled) return;
      submitAnswer(Number(button.dataset.index));
    });

    refs.nextBtn.addEventListener("click", () => {
      if (document.body.dataset.online !== "1") return;
      if (session.view && session.view.status === "revealed") skipReveal();
    });

    refs.lobbyStart.addEventListener("click", () => {
      if (document.body.dataset.online !== "1") return;
      startGame();
    });

    refs.lobbyQuit.addEventListener("click", () => {
      if (document.body.dataset.online !== "1") return;
      leaveRoom();
    });

    refs.lobbyCopy.addEventListener("click", async () => {
      if (document.body.dataset.online !== "1" || !session.roomCode) return;
      const ok = await copyText(session.roomCode);
      flashButton(refs.lobbyCopy, ok ? L("Code copied!", "¡Código copiado!", "Código copiado!", "Code copié !") : L("Copy failed", "No se pudo copiar", "Não foi possível copiar", "Copie impossible"));
    });

    refs.lobbyShare.addEventListener("click", async () => {
      if (document.body.dataset.online !== "1" || !session.roomCode) return;
      const ok = await copyText(inviteLink());
      flashButton(refs.lobbyShare, ok ? L("Link copied!", "¡Enlace copiado!", "Link copiado!", "Lien copié !") : L("Copy failed", "No se pudo copiar", "Não foi possível copiar", "Copie impossible"));
    });

    refs.resultContent.addEventListener("click", async (event) => {
      if (document.body.dataset.online !== "1") return;
      const button = event.target.closest("[data-online-action]");
      if (!button) return;
      const action = button.dataset.onlineAction;
      if (action === "share") {
        const ok = await copyText(lastShareText);
        flashButton(button, ok ? L("Score copied!", "¡Puntuación copiada!", "Pontuação copiada!", "Score copié !") : L("Copy failed", "No se pudo copiar", "Não foi possível copiar", "Copie impossible"));
      } else if (action === "rematch") {
        rematch();
      } else if (action === "leave") {
        leaveRoom();
      }
    });

    document.addEventListener("keydown", (event) => {
      if (!session.active || !session.view) return;
      const view = session.view;
      if (currentScreen !== "quiz") return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target;
      if (target && target.closest && target.closest("input, textarea, select")) return;
      if (view.status === "question" && !view.answered) {
        if (event.repeat) return;
        const key = event.key.toLowerCase();
        let index = -1;
        if (key >= "1" && key <= "4") index = Number(key) - 1;
        else if (["a", "b", "c", "d"].includes(key)) index = "abcd".indexOf(key);
        if (index >= 0) {
          event.preventDefault();
          submitAnswer(index);
        }
      } else if (view.status === "revealed" && (event.key === "Enter" || event.key === " ")) {
        if (target === refs.nextBtn || (target && target.closest && target.closest("button, a"))) return;
        event.preventDefault();
        skipReveal();
      }
    });
  }

  /* ------------------------------ Boot --------------------------------- */

  async function resumeIfPossible() {
    const saved = loadSession();
    if (!saved) return false;
    const params = new URLSearchParams({ code: saved.roomCode, playerId: saved.playerId, token: saved.token, lang: LANG });
    try {
      const response = await fetch(`${API_BASE}/api/room/state?${params.toString()}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok || !data || !data.ok || !data.view) {
        clearStoredSession();
        return false;
      }
      session.roomCode = saved.roomCode;
      session.playerId = saved.playerId;
      session.token = saved.token;
      session.active = true;
      document.body.dataset.online = "1";
      applyView(data.view);
      schedulePoll(data.view.status === "finished" ? 1200 : 500);
      return true;
    } catch (error) {
      clearStoredSession();
      return false;
    }
  }

  function prefillInvite() {
    const raw = new URLSearchParams(window.location.search).get("room");
    if (!raw) return;
    const code = raw.trim().toUpperCase().slice(0, 4);
    if (!/^[A-Z0-9]{4}$/.test(code)) return;
    const modeInput = $('input[name="mode"][value="online"]');
    const joinInput = $('input[name="onlineAction"][value="join"]');
    const codeInput = $("#input-online-code");
    if (modeInput) {
      modeInput.checked = true;
      modeInput.dispatchEvent(new Event("change", { bubbles: true }));
    }
    if (joinInput) {
      joinInput.checked = true;
      joinInput.dispatchEvent(new Event("change", { bubbles: true }));
    }
    if (codeInput) {
      codeInput.value = code;
      codeInput.dispatchEvent(new Event("input", { bubbles: true }));
    }
    const consoleEl = $("#console");
    if (consoleEl) {
      window.setTimeout(() => consoleEl.scrollIntoView({ behavior: REDUCED_MOTION ? "auto" : "smooth", block: "start" }), 250);
    }
  }

  async function initOnline() {
    collectRefs();
    if (!refs.home || !refs.quiz || !refs.result) return;
    slug = document.body.dataset.quiz || "";
    badge = document.body.dataset.badge || "Three Lions";
    scribble = document.body.dataset.scribble || L("Form is temporary. Class is permanent.", "La forma es temporal; la clase es permanente.", "A forma é temporária; a classe é permanente.", "La forme est temporaire. La classe est permanente.");
    bindEvents();
    const resumed = await resumeIfPossible();
    if (!resumed) prefillInvite();
  }

  window.TLQOnline = { enter };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initOnline);
  } else {
    initOnline();
  }
})();
