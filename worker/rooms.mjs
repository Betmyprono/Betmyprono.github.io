// Three Lions Quiz — online rooms API.
// Used by the Vite dev/preview middleware and by the Cloudflare Worker.
// Rooms are kept in memory. A room is identified by a 4-character code and a
// secret player token, and clients poll for state changes.

const FORMULAS = {
  warmup: { name: "Warm-up", count: 8, seconds: 25, mix: { 1: 5, 2: 3, 3: 0 } },
  starter: { name: "Starter", count: 10, seconds: 20, mix: { 1: 3, 2: 4, 3: 3 } },
  legend: { name: "Legend", count: 12, seconds: 15, mix: { 1: 1, 2: 4, 3: 7 } },
  marathon: { name: "Marathon", count: 30, seconds: 20, mix: { 1: 8, 2: 12, 3: 10 } },
};
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const REVEAL_MS = 5000;
const MAX_PLAYERS = 4;
const ROOM_TTL_MS = 2 * 60 * 60 * 1000;

const rooms = new Map();

const ok = (data, status = 200) => ({ status, data: { ok: true, ...data } });
const fail = (status, error) => ({ status, data: { ok: false, error } });

function randomBytes(length) {
  const bytes = new Uint8Array(length);
  const cryptoApi = globalThis.crypto;
  if (cryptoApi && typeof cryptoApi.getRandomValues === "function") {
    cryptoApi.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  return bytes;
}

function randomHex(length) {
  return Array.from(randomBytes(length), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function randomCode() {
  const bytes = randomBytes(4);
  return Array.from(bytes, (byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join("");
}

function cleanName(value) {
  return String(value == null ? "" : value).trim().slice(0, 16);
}

function shuffle(list) {
  const array = list.slice();
  for (let i = array.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [array[i], array[j]] = [array[j], array[i]];
  }
  return array;
}

function pickQuestions(bankQuestions, formula, count) {
  const pools = { 1: [], 2: [], 3: [] };
  shuffle(bankQuestions).forEach((question) => {
    if (pools[question.level]) pools[question.level].push(question);
  });
  const picked = [];
  [1, 2, 3].forEach((level) => {
    picked.push(...pools[level].slice(0, formula.mix[level] || 0));
  });
  if (picked.length < count) {
    const chosen = new Set(picked);
    const rest = shuffle(bankQuestions.filter((question) => !chosen.has(question)));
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
    };
  });
}

function sweepRooms(now) {
  for (const [code, room] of rooms) {
    const lastActivity = Math.max(room.updatedAt || 0, ...room.players.map((player) => player.lastSeen || 0));
    if (now - lastActivity > ROOM_TTL_MS) rooms.delete(code);
  }
}

function activePlayers(room) {
  return room.players.filter((player) => !player.left);
}

function touch(room, now) {
  room.updatedAt = now;
  room.version += 1;
}

function newRoom({ quizId, formulaId, bank }) {
  const formula = FORMULAS[formulaId] || FORMULAS.warmup;
  const count = Math.min(formula.count, bank.questions.length);
  let code = randomCode();
  while (rooms.has(code)) code = randomCode();
  const now = Date.now();
  const room = {
    code,
    quizId,
    formulaId: FORMULAS[formulaId] ? formulaId : "warmup",
    formulaName: formula.name,
    seconds: formula.seconds,
    totalQuestions: count,
    status: "lobby",
    version: 0,
    createdAt: now,
    updatedAt: now,
    players: [],
    questions: pickQuestions(bank.questions, formula, count),
    index: 0,
    questionStartedAt: 0,
    questionEndsAt: 0,
    revealEndsAt: 0,
    finishedAt: 0,
    answers: {},
    history: [],
  };
  rooms.set(code, room);
  return room;
}

function addPlayer(room, rawName, isHost) {
  const name = cleanName(rawName) || (isHost ? "Host" : "Player");
  const player = {
    id: randomHex(6),
    token: randomHex(24),
    name,
    score: 0,
    correct: 0,
    attempts: 0,
    streak: 0,
    bestStreak: 0,
    isHost: !!isHost,
    lastSeen: Date.now(),
    left: false,
  };
  room.players.push(player);
  return player;
}

function authPlayer(room, playerId, token) {
  if (!room || !playerId || !token) return null;
  const player = room.players.find((item) => item.id === playerId && item.token === token && !item.left);
  return player || null;
}

function startQuestion(room, now) {
  room.status = "question";
  room.answers = {};
  room.questionStartedAt = now;
  room.questionEndsAt = now + room.seconds * 1000;
  room.revealEndsAt = 0;
  touch(room, now);
}

function recordAnswer(room, player, selectedIndex, timedOut, now) {
  const question = room.questions[room.index];
  const limitMs = room.seconds * 1000;
  const remainingMs = timedOut ? 0 : Math.max(0, room.questionEndsAt - now);
  const correct = !timedOut && selectedIndex === question.correctIndex;
  const bonus = correct ? Math.round(50 * Math.max(0, Math.min(1, remainingMs / limitMs))) : 0;
  const points = correct ? 100 + bonus : 0;
  const timeTaken = Math.max(0, Math.min(room.seconds, room.seconds - remainingMs / 1000));
  const entry = {
    index: room.index,
    playerId: player.id,
    playerName: player.name,
    selectedIndex: timedOut ? -1 : selectedIndex,
    correct,
    points,
    bonus,
    timedOut: !!timedOut,
    timeTaken,
    question,
  };
  room.answers[player.id] = {
    selectedIndex: entry.selectedIndex,
    correct,
    points,
    bonus,
    timedOut: !!timedOut,
    timeTaken,
  };
  player.attempts += 1;
  player.correct += correct ? 1 : 0;
  player.score += points;
  player.streak = correct ? player.streak + 1 : 0;
  player.bestStreak = Math.max(player.bestStreak, player.streak);
  room.history.push(entry);
}

function finalizeQuestion(room, now) {
  if (room.status !== "question") return;
  activePlayers(room).forEach((player) => {
    if (!room.answers[player.id]) recordAnswer(room, player, -1, true, now);
  });
  room.status = "revealed";
  room.revealEndsAt = now + REVEAL_MS;
  touch(room, now);
}

function finishRoom(room, now) {
  room.status = "finished";
  room.finishedAt = now;
  room.revealEndsAt = 0;
  touch(room, now);
}

function nextQuestion(room, now) {
  if (room.index + 1 >= room.questions.length) {
    finishRoom(room, now);
    return;
  }
  room.index += 1;
  startQuestion(room, now);
}

function advance(room, now) {
  if (room.status === "question" && now >= room.questionEndsAt) {
    finalizeQuestion(room, now);
  }
  if (room.status === "revealed" && now >= room.revealEndsAt) {
    nextQuestion(room, now);
  }
}

function publicPlayers(room, now) {
  return room.players
    .filter((player) => !player.left)
    .map((player) => ({
      id: player.id,
      name: player.name,
      score: player.score,
      correct: player.correct,
      attempts: player.attempts,
      bestStreak: player.bestStreak,
      connected: now - player.lastSeen < 15000,
      isHost: player.isHost,
    }));
}

function buildView(room, player, now) {
  const active = activePlayers(room);
  const view = {
    code: room.code,
    version: room.version,
    status: room.status,
    serverNow: now,
    quizId: room.quizId,
    formulaId: room.formulaId,
    formulaName: room.formulaName,
    seconds: room.seconds,
    minPlayers: 2,
    maxPlayers: MAX_PLAYERS,
    players: publicPlayers(room, now),
    you: { id: player.id, name: player.name, isHost: player.isHost },
    totalQuestions: room.totalQuestions,
  };

  if (room.status === "lobby") {
    view.canStart = player.isHost && active.length >= 2;
    return view;
  }

  const question = room.questions[room.index];
  const myAnswer = room.answers[player.id] || null;

  if (room.status === "question") {
    view.index = room.index;
    view.theme = question.theme;
    view.level = question.level;
    view.q = question.q;
    view.image = question.image;
    view.options = question.options;
    view.endsAt = room.questionEndsAt;
    view.answered = !!myAnswer;
    view.myPick = myAnswer ? myAnswer.selectedIndex : null;
    return view;
  }

  if (room.status === "revealed") {
    view.index = room.index;
    view.theme = question.theme;
    view.level = question.level;
    view.q = question.q;
    view.image = question.image;
    view.options = question.options;
    view.correctIndex = question.correctIndex;
    view.answer = question.options[question.correctIndex];
    view.explanation = question.fact;
    view.myPick = myAnswer ? myAnswer.selectedIndex : null;
    view.myResult = myAnswer
      ? {
          correct: myAnswer.correct,
          timedOut: myAnswer.timedOut,
          points: myAnswer.points,
          bonus: myAnswer.bonus,
        }
      : { correct: false, timedOut: true, points: 0, bonus: 0 };
    view.nextAt = room.revealEndsAt;
    view.canNext = player.isHost;
    return view;
  }

  view.finishedAt = room.finishedAt;
  view.canRematch = player.isHost;
  view.history = room.history.map((entry) => ({
    index: entry.index,
    playerId: entry.playerId,
    playerName: entry.playerName,
    selectedIndex: entry.selectedIndex,
    correct: entry.correct,
    points: entry.points,
    bonus: entry.bonus,
    timedOut: entry.timedOut,
    question: {
      theme: entry.question.theme,
      level: entry.question.level,
      q: entry.question.q,
      image: entry.question.image,
      options: entry.question.options,
      correctIndex: entry.question.correctIndex,
      fact: entry.question.fact,
    },
  }));
  return view;
}

function credsFrom(body) {
  return {
    code: String((body && body.code) || "").trim().toUpperCase(),
    playerId: String((body && body.playerId) || ""),
    token: String((body && body.token) || ""),
  };
}

function findRoom(code) {
  return rooms.get(String(code || "").toUpperCase()) || null;
}

export async function handleRoomRequest({ method, pathname, searchParams, body, loadBank }) {
  const now = Date.now();
  if (rooms.size > 0 && Math.random() < 0.05) sweepRooms(now);
  const action = pathname.replace(/^\/api\/room\/?/, "").replace(/\/+$/, "");

  try {
    if (method === "GET" && action === "state") {
      const code = String(searchParams.get("code") || "").toUpperCase();
      const room = findRoom(code);
      if (!room) return fail(404, "Room not found.");
      const player = authPlayer(room, searchParams.get("playerId"), searchParams.get("token"));
      if (!player) return fail(403, "You are no longer in this room.");
      player.lastSeen = now;
      advance(room, now);
      return ok({ view: buildView(room, player, now) });
    }

    if (method !== "POST") return fail(405, "Method not allowed.");

    if (action === "create") {
      const quizId = String((body && body.quizId) || "").trim();
      const formulaId = String((body && body.formulaId) || "warmup");
      const lang = body && body.lang === "fr" ? "fr" : body && body.lang === "pt" ? "pt" : body && body.lang === "es" ? "es" : "en";
      if (!/^[a-z0-9-]+$/.test(quizId)) return fail(400, "Unknown quiz.");
      let bank;
      try {
        bank = await loadBank(quizId, lang);
      } catch (error) {
        bank = null;
      }
      if (!bank || !Array.isArray(bank.questions) || bank.questions.length < 8) {
        return fail(404, "Quiz questions could not be loaded.");
      }
      const room = newRoom({ quizId, formulaId, bank });
      const player = addPlayer(room, body && body.name, true);
      touch(room, now);
      return ok({ roomCode: room.code, playerId: player.id, token: player.token, view: buildView(room, player, now) });
    }

    if (action === "join") {
      const creds = credsFrom(body);
      const room = findRoom(creds.code);
      if (!room) return fail(404, "Room not found. Check the code and try again.");
      const quizId = String((body && body.quizId) || "").trim();
      if (quizId && room.quizId !== quizId) {
        return fail(403, "This room belongs to another quiz.");
      }
      if (room.status !== "lobby") return fail(409, "This room has already started. Wait for a rematch or create a new room.");
      const name = cleanName(body && body.name);
      if (!name) return fail(400, "Enter a nickname.");
      if (activePlayers(room).length >= MAX_PLAYERS) return fail(409, "This room is full (4 players maximum).");
      if (activePlayers(room).some((player) => player.name.toLowerCase() === name.toLowerCase())) {
        return fail(409, "That nickname is already taken in this room. Pick another one.");
      }
      const player = addPlayer(room, name, activePlayers(room).length === 0);
      touch(room, now);
      return ok({ roomCode: room.code, playerId: player.id, token: player.token, view: buildView(room, player, now) });
    }

    if (action === "start" || action === "next" || action === "answer" || action === "rematch" || action === "leave" || action === "close") {
      const creds = credsFrom(body);
      const room = findRoom(creds.code);
      if (!room) return fail(404, "Room not found.");
      let player = authPlayer(room, creds.playerId, creds.token);
      if (!player) return fail(403, "You are no longer in this room.");
      player.lastSeen = now;
      advance(room, now);

      if (action === "close") {
        if (!player.isHost) return fail(403, "Only the host can close the room.");
        rooms.delete(room.code);
        return ok({ closed: true });
      }

      if (action === "leave") {
        if (room.status === "lobby" || room.status === "finished") {
          room.players = room.players.filter((item) => item.id !== player.id);
        } else {
          player.left = true;
          if (room.status === "question" && !room.answers[player.id]) {
            recordAnswer(room, player, -1, true, now);
            const remaining = activePlayers(room).filter((item) => !room.answers[item.id]);
            if (remaining.length === 0) finalizeQuestion(room, now);
          }
        }
        player.left = true;
        const remaining = room.players.filter((item) => !item.left);
        if (remaining.length === 0) {
          rooms.delete(room.code);
          return ok({ left: true });
        }
        if (!remaining.some((item) => item.isHost)) remaining[0].isHost = true;
        touch(room, now);
        return ok({ left: true });
      }

      if (action === "start") {
        if (!player.isHost) return fail(403, "Only the host can start the game.");
        if (room.status !== "lobby") return fail(409, "The game has already started.");
        if (activePlayers(room).length < 2) return fail(409, "You need at least 2 players to start.");
        startQuestion(room, now);
        return ok({ view: buildView(room, player, now) });
      }

      if (action === "answer") {
        if (room.status === "revealed" || room.status === "finished") {
          return ok({ view: buildView(room, player, now) });
        }
        if (room.status !== "question") return fail(409, "No question is open right now.");
        if (room.answers[player.id]) return ok({ view: buildView(room, player, now) });
        if (now > room.questionEndsAt) {
          finalizeQuestion(room, now);
          return ok({ view: buildView(room, player, now) });
        }
        const index = Number(body && body.index);
        if (!Number.isInteger(index) || index < 0 || index > 3) return fail(400, "Bad answer.");
        recordAnswer(room, player, index, false, now);
        touch(room, now);
        const remaining = activePlayers(room).filter((item) => !room.answers[item.id]);
        if (remaining.length === 0) finalizeQuestion(room, now);
        return ok({ view: buildView(room, player, now) });
      }

      if (action === "next") {
        if (room.status !== "revealed") return ok({ view: buildView(room, player, now) });
        if (!player.isHost) return fail(403, "Only the host can skip the reveal.");
        nextQuestion(room, now);
        return ok({ view: buildView(room, player, now) });
      }

      if (action === "rematch") {
        if (room.status !== "finished") return fail(409, "Finish the game first.");
        if (!player.isHost) return fail(403, "Only the host can start a rematch.");
        room.players = room.players.filter((item) => !item.left);
        room.players.forEach((item) => {
          item.score = 0;
          item.correct = 0;
          item.attempts = 0;
          item.streak = 0;
          item.bestStreak = 0;
        });
        room.status = "lobby";
        room.index = 0;
        room.questionStartedAt = 0;
        room.questionEndsAt = 0;
        room.revealEndsAt = 0;
        room.finishedAt = 0;
        room.answers = {};
        room.history = [];
        touch(room, now);
        return ok({ view: buildView(room, player, now) });
      }
    }

    return fail(404, "Unknown room action.");
  } catch (error) {
    return fail(500, "The room server hit an unexpected error. Try again.");
  }
}

export function resetRoomsForTests() {
  rooms.clear();
}
