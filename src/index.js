// Crash multiplayer server on Cloudflare Workers.
//
// One Worker serves the game client (static files in /public) and two endpoints:
//   GET /ping  — status + active game count (JSON)
//   GET /ws    — WebSocket used by the game and live scoreboard
//
// All multiplayer state lives in a single Durable Object ("CrashHub"), which
// replaces the old Socket.io server. Messages on the wire are JSON arrays of
// [eventName, payload], so the client keeps its Socket.io-style emit/on code
// (see public/assets/js/socket-shim.js).

import { DurableObject } from 'cloudflare:workers';
import {
  createDeck, shuffle, sortCards, evaluateHand, hasFourOfAKind, handsInOrder,
  playDeal, countPairs, cpuOptimise, hasFourThrees
} from './game.js';

const ACTIVE_PHASES = new Set(['building', 'revealing', 'between_deals', 'six_pairs']);
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const MINUTE = 60 * 1000;
const GAME_ROOM_TTL = 30 * MINUTE;   // delete a game room 30 min after the last human leaves
const SB_ROOM_TTL = 120 * MINUTE;    // delete a scoreboard 2 h after the last member leaves
const SWEEP_EVERY = 15 * MINUTE;
const MAX_SELFIE_CHARS = 400 * 1024;
const MAX_LEDGER_CHARS = 20 * 1024;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/ws' || url.pathname === '/ping') {
      const hub = env.CRASH_HUB.get(env.CRASH_HUB.idFromName('global'));
      return hub.fetch(request);
    }
    return env.ASSETS.fetch(request);
  }
};

// ── Small helpers ──
function cleanName(name, fallback) {
  const n = String(name ?? '').replace(/[<>&"`]/g, '').replace(/\s+/g, ' ').trim().slice(0, 20);
  return n || fallback;
}
function cleanCode(code) {
  return String(code ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4);
}
function newCode(taken) {
  let code;
  do { code = Array.from({ length: 4 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join(''); }
  while (taken[code]);
  return code;
}
function send(ws, event, data) {
  try { ws.send(JSON.stringify([event, data])); } catch { /* socket already closing */ }
}

export class CrashHub extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    // Timers are kept in memory only. A Durable Object never hibernates while a timer is pending.
    this.autoSubmitTimers = new Map(); // room code -> interval handle
    this.alarmScheduled = false;
    this.closed = new Set();

    ctx.storage.sql.exec('CREATE TABLE IF NOT EXISTS state (k TEXT PRIMARY KEY, v TEXT NOT NULL)');
    const row = ctx.storage.sql.exec("SELECT v FROM state WHERE k = 'hub'").toArray()[0];
    const saved = row ? JSON.parse(row.v) : {};
    this.rooms = saved.rooms || {};     // game rooms
    this.sbRooms = saved.sbRooms || {}; // live scoreboard sessions

    // Keep-alive pings from clients are answered without waking the object.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping', 'pong'));
  }

  save() {
    this.ctx.storage.sql.exec(
      "INSERT INTO state (k, v) VALUES ('hub', ?) ON CONFLICT(k) DO UPDATE SET v = excluded.v",
      JSON.stringify({ rooms: this.rooms, sbRooms: this.sbRooms })
    );
    if (!this.alarmScheduled && (Object.keys(this.rooms).length || Object.keys(this.sbRooms).length)) {
      this.alarmScheduled = true;
      this.ctx.storage.setAlarm(Date.now() + SWEEP_EVERY);
    }
  }

  // ── HTTP entry points ──
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname === '/ping') {
      return Response.json({ ok: true, rooms: this.activeGameCount() }, {
        headers: { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'no-store' }
      });
    }
    if (request.headers.get('Upgrade') !== 'websocket') {
      return new Response('Expected a WebSocket upgrade', { status: 426 });
    }
    const { 0: client, 1: server } = new WebSocketPair();
    this.ctx.acceptWebSocket(server);
    const id = 's_' + crypto.randomUUID().replace(/-/g, '').slice(0, 20);
    server.serializeAttachment({ id });
    send(server, '__connected', { id });
    send(server, 'active_games', { count: this.activeGameCount() });
    return new Response(null, { status: 101, webSocket: client });
  }

  // ── Socket plumbing (the bits Socket.io used to do for us) ──
  sock(ws) {
    const hub = this;
    const att = ws.deserializeAttachment() || {};
    return {
      ws,
      get id() { return att.id; },
      data: att,
      setData(key, value) { att[key] = value; ws.serializeAttachment(att); },
      emit(event, data) { send(ws, event, data); },
      // Everyone in the target except this socket
      broadcast(target, event, data) { hub.emitTo(target, event, data, att.id); }
    };
  }

  // Target is a game room code, 'sb_' + scoreboard code, or a socket id — like io.to(...)
  emitTo(target, event, data, exceptId) {
    for (const ws of this.ctx.getWebSockets()) {
      const a = ws.deserializeAttachment();
      if (!a || a.id === exceptId) continue;
      if (a.id === target || a.roomCode === target || (a.sbCode && 'sb_' + a.sbCode === target)) {
        send(ws, event, data);
      }
    }
  }
  emitAll(event, data) {
    for (const ws of this.ctx.getWebSockets()) send(ws, event, data);
  }
  liveSocketIds() {
    return new Set(this.ctx.getWebSockets().map(ws => ws.deserializeAttachment()?.id).filter(Boolean));
  }

  async webSocketMessage(ws, message) {
    if (typeof message !== 'string' || message === 'ping') return;
    let event, data;
    try { [event, data] = JSON.parse(message); } catch { return; }
    const handler = typeof event === 'string' && HANDLERS[event];
    if (!handler) return;
    try {
      handler.call(this, this.sock(ws), data && typeof data === 'object' ? data : {});
    } catch (err) {
      console.error(`[${event}]`, err && err.stack || err);
    }
    this.save();
  }

  async webSocketClose(ws) { this.onSocketGone(ws); }
  async webSocketError(ws) { this.onSocketGone(ws); }

  onSocketGone(ws) {
    const s = this.sock(ws);
    if (!s.id || this.closed.has(s.id)) return;
    this.closed.add(s.id);
    try { ws.close(1000, 'bye'); } catch { /* already closed */ }
    try { this.handleDisconnect(s); } catch (err) { console.error('[disconnect]', err && err.stack || err); }
    this.save();
  }

  // ── Periodic cleanup (replaces the old long setTimeouts and setInterval) ──
  async alarm() {
    this.alarmScheduled = false;
    const now = Date.now();
    const live = this.liveSocketIds();
    let changed = false;

    for (const [code, room] of Object.entries(this.rooms)) {
      const humans = room.players.filter(p => !p.isCpu);
      // Players whose socket vanished without a close event (e.g. after a redeploy)
      humans.forEach(p => {
        if (p.connected && !live.has(p.id)) { p.connected = false; p.disconnectedAt = now; }
      });
      const abandoned = humans.every(p => !p.connected && now - (p.disconnectedAt || 0) > GAME_ROOM_TTL);
      if (abandoned) { this.clearAutoSubmit(code); delete this.rooms[code]; changed = true; }
    }
    for (const [code, room] of Object.entries(this.sbRooms)) {
      room.members.forEach(m => {
        if (m.connected && !live.has(m.id)) { m.connected = false; m.disconnectedAt = now; }
      });
      if (room.members.every(m => !m.connected && now - (m.disconnectedAt || 0) > SB_ROOM_TTL)) {
        delete this.sbRooms[code];
      }
    }
    if (changed) this.broadcastActiveGames();
    this.save();
  }

  // ── Game helpers ──
  activeGameCount() {
    // Games in progress with at least one human still connected
    return Object.values(this.rooms)
      .filter(r => ACTIVE_PHASES.has(r.phase) && r.players.some(p => !p.isCpu && p.connected)).length;
  }
  broadcastActiveGames() {
    this.emitAll('active_games', { count: this.activeGameCount() });
  }
  clearAutoSubmit(code) {
    const t = this.autoSubmitTimers.get(code);
    if (t) { clearInterval(t); this.autoSubmitTimers.delete(code); }
  }

  roomSummary(room) {
    return {
      code: room.code,
      phase: room.phase,
      players: room.players.map(p => ({
        id: p.id, name: p.name, score: p.score, ready: p.ready,
        submitted: p.submitted, connected: p.connected
      })),
      currentDeal: room.currentDeal,
      carryPoints: room.carryPoints,
      hostId: room.hostId,
      moneyGame: room.moneyGame || false,
      ledger: room.ledger || {}
    };
  }

  sbSummary(room) {
    return {
      code: room.code,
      scorerId: room.scorerId,
      players: room.players,
      target: room.target,
      stakePerPoint: room.stakePerPoint,
      winnerId: room.winnerId,
      dealerStartId: room.dealerStartId,
      members: room.members.map(m => ({ id: m.id, name: m.name, connected: m.connected }))
    };
  }

  sendSubmissionUpdate(room) {
    this.emitTo(room.code, 'submission_update', {
      submittedCount: room.players.filter(p => p.submitted).length,
      totalPlayers: room.players.filter(p => !p.isCpu).length,
      submittedNames: room.players.filter(p => p.submitted).map(p => p.name)
    });
  }

  sendCards(room, p) {
    this.emitTo(p.id, 'your_cards', {
      dealCards: p.dealCards,
      dealNumber: room.currentDeal,
      carryPoints: room.carryPoints,
      fourOfAKindValue: p.fourOfAKindValue || null,
      fourThrees: hasFourThrees(p.dealCards || [])
    });
  }

  // Hand everyone their cards (CPUs arrange and submit straight away)
  releaseCards(room) {
    room.players.forEach(p => {
      if (p.isCpu) { p.hands = cpuOptimise(p.dealCards); p.submitted = true; }
      else this.sendCards(room, p);
    });
    if (room.players.every(p => p.submitted)) this.later(1500, () => this.scoreAndBroadcast(room.code));
  }

  // setTimeout that saves state afterwards and ignores rooms that have since gone
  later(ms, fn) {
    setTimeout(() => {
      try { fn(); } catch (err) { console.error('[timer]', err && err.stack || err); }
      this.save();
    }, ms);
  }

  dealCards(room) {
    const deck = shuffle(createDeck());
    let ptr = 0;
    room.phase = 'building';
    room.sixPairsPlayerId = null;
    this.broadcastActiveGames();
    room.players.forEach(p => {
      p.dealCards = sortCards(deck.slice(ptr, ptr + 13));
      ptr += 13;
      p.hands = [[], [], [], []];
      p.submitted = false;
      p.bonusApplied = false;
      p.fourOfAKindValue = hasFourOfAKind(p.dealCards) || null;
    });
    this.emitTo(room.code, 'room_update', this.roomSummary(room));

    // Four 3s is an instant Crash. Everyone gets their cards; the holder is
    // prompted to stop the game (claim_crash). A computer player claims it itself.
    const crasher = room.players.find(p => hasFourThrees(p.dealCards));
    if (crasher) {
      this.releaseCards(room);
      if (crasher.isCpu) this.later(4000, () => this.instantCrash(room.code, crasher.id));
      return;
    }

    // Six pairs: the first human with 6+ pairs may ask for a full re-deal
    const sixPairsPlayer = room.players.find(p => !p.isCpu && countPairs(p.dealCards) >= 6);
    if (sixPairsPlayer) {
      room.phase = 'six_pairs';
      room.sixPairsPlayerId = sixPairsPlayer.id;
      this.emitTo(sixPairsPlayer.id, 'six_pairs_choice', {
        pairCount: countPairs(sixPairsPlayer.dealCards),
        dealNumber: room.currentDeal,
        dealCards: sixPairsPlayer.dealCards
      });
      this.emitTo(room.code, 'six_pairs_pending', { playerName: sixPairsPlayer.name });
      return;
    }
    this.releaseCards(room);
  }

  scoreAndBroadcast(code) {
    const room = this.rooms[code];
    if (!room || room.phase !== 'building') return;
    this.clearAutoSubmit(code);
    room.phase = 'revealing';
    const preDealScores = {};
    room.players.forEach(p => { preDealScores[p.id] = p.score; });
    const { roundResults, gameWinner, gameMsg, winningRound } = playDeal(room);
    this.emitTo(code, 'room_update', this.roomSummary(room));
    this.broadcastActiveGames();

    if (room.gameOver) {
      room.readyMap = room.readyMap || {};
      room.players.filter(p => p.isCpu).forEach(p => { room.readyMap[p.name] = true; });
      if (Object.keys(room.readyMap).length > 0) {
        this.later(500, () => this.emitTo(code, 'ready_update', { readyMap: room.readyMap }));
      }
    }
    this.emitTo(code, 'deal_results', {
      roundResults,
      gameWinner: gameWinner ? { id: gameWinner.id, name: gameWinner.name, score: gameWinner.score } : null,
      gameMsg, winningRound,
      scores: room.players.map(p => ({ id: p.id, name: p.name, score: p.score })),
      preDealScores,
      allHands: room.players.map(p => ({
        id: p.id, name: p.name, hands: p.hands,
        fourOfAKindValue: p.fourOfAKindValue || null, bonusApplied: p.bonusApplied || false
      }))
    });
    room.phase = room.gameOver ? 'gameover' : 'between_deals';
    if (!room.gameOver) room.currentDeal += 1;
  }

  // Four 3s: the game stops now and the holder wins, without playing the hands
  instantCrash(code, playerId) {
    const room = this.rooms[code];
    if (!room || room.phase !== 'building') return;
    const p = room.players.find(x => x.id === playerId);
    if (!p || !hasFourThrees(p.dealCards || [])) return;
    this.clearAutoSubmit(code);
    const preDealScores = {};
    room.players.forEach(x => { preDealScores[x.id] = x.score; });
    p.score = 11;
    room.gameOver = true;
    room.carryPoints = 0;
    room.phase = 'gameover';
    room.readyMap = room.readyMap || {};
    room.players.filter(x => x.isCpu).forEach(x => { room.readyMap[x.name] = true; });
    this.emitTo(code, 'room_update', this.roomSummary(room));
    this.broadcastActiveGames();
    this.later(500, () => this.emitTo(code, 'ready_update', { readyMap: room.readyMap }));
    this.emitTo(code, 'deal_results', {
      roundResults: [],
      gameWinner: { id: p.id, name: p.name, score: p.score },
      gameMsg: `${p.name} was dealt four 3s — instant Crash!`,
      winningRound: null,
      scores: room.players.map(x => ({ id: x.id, name: x.name, score: x.score })),
      preDealScores,
      allHands: []
    });
  }

  startAutoSubmitCountdown(room) {
    const code = room.code;
    const remaining = room.players.filter(p => !p.isCpu && !p.submitted);
    if (remaining.length !== 1 || !room.autoSubmitTimer || this.autoSubmitTimers.has(code)) return;
    let secondsLeft = 20;
    const lastPlayerName = remaining[0].name;
    this.emitTo(code, 'auto_submit_countdown', { seconds: secondsLeft, playerName: lastPlayerName });
    const handle = setInterval(() => {
      try {
        const r = this.rooms[code];
        if (!r || r.phase !== 'building') { this.clearAutoSubmit(code); return; }
        secondsLeft--;
        this.emitTo(code, 'auto_submit_countdown', { seconds: secondsLeft, playerName: lastPlayerName });
        if (secondsLeft > 0) return;
        this.clearAutoSubmit(code);
        const lastPlayer = r.players.find(p => p.name === lastPlayerName);
        if (!lastPlayer || lastPlayer.submitted) return;
        // Their hands were never sent to the server, so this is an empty submission.
        lastPlayer.hands = [[], [], [], []];
        lastPlayer.submitted = true;
        this.sendSubmissionUpdate(r);
        this.scoreAndBroadcast(code);
        this.save();
      } catch (err) { console.error('[auto-submit]', err && err.stack || err); }
    }, 1000);
    this.autoSubmitTimers.set(code, handle);
  }

  // Validate a submission. Returns an error message, or null if the hands are fine.
  checkHands(player, hands) {
    if (!Array.isArray(hands) || hands.length !== 4 || !hands.every(Array.isArray)) {
      return 'Invalid hands.';
    }
    const usedIds = hands.flat().map(c => c && c.id);
    if (new Set(usedIds).size !== usedIds.length) return 'A card appears in more than one hand.';
    const mine = new Set((player.dealCards || []).map(c => c.id));
    if (usedIds.some(id => !mine.has(id))) return 'You can only play cards you were dealt.';
    if (hands.some(h => h.length === 1 || h.length > 3)) return 'Each hand needs 2 or 3 cards.';
    if (hands.some(h => h.length === 2 && h[0].value !== h[1].value)) {
      return 'A 2-card hand must be a Pair (two cards of the same value).';
    }
    let gapFound = false;
    for (const h of hands) {
      const valid = h.length > 0 && !!evaluateHand(h);
      if (!valid) gapFound = true;
      else if (gapFound) return 'Hands must be filled in order from H1 — you cannot have a valid hand after a No Hand or empty slot.';
    }
    if (!handsInOrder(hands)) return 'Hands must go strongest to weakest: Prial → On the Bounce → Run → Flush → Pair';
    return null;
  }

  handleDisconnect(socket) {
    // Scoreboard
    const sbCode = socket.data.sbCode;
    const sbRoom = sbCode && this.sbRooms[sbCode];
    if (sbRoom) {
      const member = sbRoom.members.find(m => m.id === socket.id);
      if (member) {
        member.connected = false;
        member.disconnectedAt = Date.now();
        if (sbRoom.scorerId === socket.id) {
          const next = sbRoom.members.find(m => m.connected && m.id !== socket.id);
          if (next) {
            sbRoom.scorerId = next.id;
            this.emitTo('sb_' + sbCode, 'sb_scorer_changed', { newScorerName: next.name, auto: true });
          }
        }
        this.emitTo('sb_' + sbCode, 'sb_update', this.sbSummary(sbRoom));
      }
    }

    // Game room
    const code = socket.data.roomCode;
    const room = code && this.rooms[code];
    if (!room) return;
    const player = room.players.find(p => p.id === socket.id);
    if (!player) return;
    player.connected = false;
    player.disconnectedAt = Date.now();
    this.emitTo(code, 'player_disconnected', { name: player.name, code });
    this.emitTo(code, 'room_update', this.roomSummary(room));

    // If the host doesn't come back within 30 s, hand the room to another player
    if (room.hostId === socket.id) {
      const oldHostId = socket.id;
      this.later(30 * 1000, () => {
        const r = this.rooms[code];
        if (!r || r.hostId !== oldHostId) return; // host already back (rejoin changes their id)
        const nextHost = r.players.find(p => p.connected && !p.isCpu && p.id !== oldHostId);
        if (nextHost) {
          r.hostId = nextHost.id;
          this.emitTo(code, 'host_transferred', { name: nextHost.name });
          this.emitTo(code, 'room_update', this.roomSummary(r));
        } else {
          this.emitTo(code, 'game_ended', { msg: 'Game ended — all human players disconnected.' });
          this.clearAutoSubmit(code);
          delete this.rooms[code];
          this.broadcastActiveGames();
        }
      });
    }
  }
}

// ── Event handlers: `this` is the hub, `socket` the sender. Names match the original server. ──
const HANDLERS = {
  // ═════ Game rooms ═════
  create_room(socket, { name }) {
    const code = newCode(this.rooms);
    const player = {
      id: socket.id, name: cleanName(name, 'Player 1'), score: 0, ready: false, submitted: false,
      connected: true, hands: [[], [], [], []], dealCards: []
    };
    this.rooms[code] = {
      code, hostId: socket.id, phase: 'lobby', autoSubmitTimer: true, moneyGame: true, ledger: {},
      players: [player], currentDeal: 1, carryPoints: 0, gameOver: false
    };
    socket.setData('roomCode', code);
    socket.emit('room_created', { code });
    this.emitTo(code, 'room_update', this.roomSummary(this.rooms[code]));
  },

  join_room(socket, { code, name }) {
    code = cleanCode(code);
    const room = this.rooms[code];
    if (!room) { socket.emit('error', { msg: 'Room not found. Check your code.' }); return; }
    if (room.phase !== 'lobby') { socket.emit('error', { msg: 'Game already in progress.' }); return; }
    name = cleanName(name, `Player ${room.players.length + 1}`);
    // Same name already in the lobby: treat as a rejoin rather than a duplicate
    const existing = room.players.find(p => p.name === name && !p.isCpu);
    if (existing) {
      if (room.hostId === existing.id) room.hostId = socket.id;
      existing.id = socket.id;
      existing.connected = true;
      existing.disconnectedAt = null;
      socket.setData('roomCode', code);
      socket.emit('room_joined', { code, rejoin: true });
      this.emitTo(code, 'room_update', this.roomSummary(room));
      return;
    }
    if (room.players.length >= 4) { socket.emit('error', { msg: 'Room is full (4 players max).' }); return; }
    room.players.push({
      id: socket.id, name, score: 0, ready: false, submitted: false,
      connected: true, hands: [[], [], [], []], dealCards: []
    });
    socket.setData('roomCode', code);
    socket.emit('room_joined', { code });
    this.emitTo(code, 'room_update', this.roomSummary(room));
  },

  start_game(socket, { autoSubmitTimer = true }) {
    const room = this.rooms[socket.data.roomCode];
    if (!room || room.hostId !== socket.id || room.phase !== 'lobby') return;
    // Fill the empty seats with CPU players
    const slotsToFill = 4 - room.players.length;
    for (let i = 0; i < slotsToFill; i++) {
      let cpuNum = 1;
      while (room.players.some(p => p.name === `CPU ${cpuNum}`)) cpuNum++;
      room.players.push({
        id: `cpu_${cpuNum}_${Date.now()}_${i}`, name: `CPU ${cpuNum}`,
        score: 0, ready: true, submitted: false, connected: true,
        hands: [[], [], [], []], dealCards: [], isCpu: true
      });
    }
    room.autoSubmitTimer = autoSubmitTimer !== false;
    this.dealCards(room);
  },

  submit_hands(socket, { hands }) {
    const room = this.rooms[socket.data.roomCode];
    if (!room || room.phase !== 'building') return;
    const player = room.players.find(p => p.id === socket.id);
    if (!player || player.submitted) return;

    const problem = this.checkHands(player, hands);
    if (problem) { socket.emit('error', { msg: problem }); return; }
    // Use the server's copy of each card, not what the client sent
    const byId = new Map(player.dealCards.map(c => [c.id, c]));
    hands = hands.map(h => h.map(c => byId.get(c.id)));

    // Four-of-a-kind bonus: all four cards played
    if (player.fourOfAKindValue && !player.bonusApplied) {
      const fv = player.fourOfAKindValue;
      if (hands.flat().filter(c => c.value === fv).length >= 4) {
        player.score = Math.min(11, player.score + 1);
        player.bonusApplied = true;
        socket.emit('bonus_awarded', { msg: `+1 bonus — all four ${fv}s used!` });
      }
    }

    player.hands = hands;
    player.submitted = true;
    this.sendSubmissionUpdate(room);

    if (room.players.every(p => p.submitted)) { this.scoreAndBroadcast(room.code); return; }
    this.startAutoSubmitCountdown(room);
  },

  kick_player(socket, { playerId }) {
    const room = this.rooms[socket.data.roomCode];
    if (!room || room.hostId !== socket.id || room.phase !== 'lobby') return;
    const idx = room.players.findIndex(p => p.id === playerId && !p.isCpu);
    if (idx === -1 || playerId === socket.id) return;
    room.players.splice(idx, 1);
    this.emitTo(playerId, 'kicked_from_room', { msg: 'You were removed from the lobby by the host.' });
    // Stop sending them this room's messages
    for (const ws of this.ctx.getWebSockets()) {
      const s = this.sock(ws);
      if (s.id === playerId && s.data.roomCode === room.code) s.setData('roomCode', null);
    }
    this.emitTo(room.code, 'room_update', this.roomSummary(room));
  },

  player_ready(socket, { ready }) {
    const room = this.rooms[socket.data.roomCode];
    if (!room) return;
    const player = room.players.find(p => p.id === socket.id);
    if (!player) return;
    room.readyMap = room.readyMap || {};
    room.readyMap[player.name] = !!ready;
    this.emitTo(room.code, 'ready_update', { readyMap: room.readyMap });
  },

  celebrate_selfie(socket, { name, image }) {
    const room = this.rooms[socket.data.roomCode];
    if (!room || !room.players.some(p => p.id === socket.id)) return;
    if (typeof image !== 'string' || !image.startsWith('data:image/') || image.length > MAX_SELFIE_CHARS) return;
    socket.broadcast(room.code, 'celebrate_selfie', { name: cleanName(name, 'Player'), image });
  },

  // The holder of four 3s stops the game
  claim_crash(socket) {
    const room = this.rooms[socket.data.roomCode];
    if (!room) return;
    this.instantCrash(room.code, socket.id);
  },

  six_pairs_response(socket, { redeal }) {
    const room = this.rooms[socket.data.roomCode];
    if (!room || room.phase !== 'six_pairs') return;
    if (room.sixPairsPlayerId && room.sixPairsPlayerId !== socket.id) return;
    room.phase = 'building';
    room.sixPairsPlayerId = null;
    if (redeal) {
      this.emitTo(room.code, 'six_pairs_redeal');
      this.dealCards(room);
    } else {
      this.emitTo(room.code, 'six_pairs_continue');
      this.releaseCards(room);
    }
  },

  set_money_game(socket, { moneyGame }) {
    const room = this.rooms[socket.data.roomCode];
    if (!room || room.hostId !== socket.id) return;
    room.moneyGame = !!moneyGame;
    if (!room.moneyGame) room.ledger = {};
    this.emitTo(room.code, 'room_update', this.roomSummary(room));
  },

  update_ledger(socket, { ledger }) {
    const room = this.rooms[socket.data.roomCode];
    if (!room || !room.players.some(p => p.id === socket.id)) return;
    if (!ledger || typeof ledger !== 'object' || JSON.stringify(ledger).length > MAX_LEDGER_CHARS) return;
    room.ledger = ledger;
    this.emitTo(room.code, 'ledger_update', { ledger });
  },

  next_deal(socket) {
    const room = this.rooms[socket.data.roomCode];
    if (!room || room.hostId !== socket.id) return;
    if (room.phase !== 'between_deals' && room.phase !== 'gameover') return;
    room.readyMap = {};
    if (room.gameOver) {
      room.players.forEach(p => {
        p.score = 0; p.submitted = false; p.bonusApplied = false; p.fourOfAKindValue = null;
      });
      room.gameOver = false;
      room.carryPoints = 0;
      room.currentDeal = 1;
    }
    this.dealCards(room);
  },

  restart_game(socket) {
    const room = this.rooms[socket.data.roomCode];
    if (!room || room.hostId !== socket.id || room.phase === 'lobby') return;
    this.clearAutoSubmit(room.code);
    room.players.forEach(p => { p.score = 0; p.submitted = false; p.hands = [[], [], [], []]; p.dealCards = []; });
    room.currentDeal = 1; room.carryPoints = 0; room.gameOver = false; room.readyMap = {};
    this.dealCards(room);
  },

  rejoin_room(socket, { code, name }) {
    code = cleanCode(code);
    name = cleanName(name, '');
    const room = this.rooms[code];
    if (!room) { socket.emit('rejoin_failed', { msg: 'Room no longer exists. Ask the host to start a new game.' }); return; }
    const player = room.players.find(p => p.name === name && !p.isCpu);
    if (!player) { socket.emit('rejoin_failed', { msg: `Could not find a player named "${name}" in room ${code}.` }); return; }
    const wasHost = room.hostId === player.id;
    // The six-pairs choice and the ledger follow the player to their new connection
    if (room.sixPairsPlayerId === player.id) room.sixPairsPlayerId = socket.id;
    player.id = socket.id;
    player.connected = true;
    player.disconnectedAt = null;
    if (wasHost) room.hostId = socket.id;
    socket.setData('roomCode', code);
    socket.emit('rejoin_success', {
      code,
      phase: room.phase,
      isHost: wasHost,
      moneyGame: room.moneyGame || false,
      ledger: room.ledger || {},
      submitted: player.submitted || false,
      hands: player.hands || [[], [], [], []],
      scores: room.players.map(p => ({ id: p.id, name: p.name, score: p.score })),
      players: this.roomSummary(room).players
    });
    this.emitTo(code, 'room_update', this.roomSummary(room));
    this.emitTo(code, 'player_rejoined', { name: player.name });
    if (room.phase === 'building' && !player.submitted) this.sendCards(room, player);
    if (room.phase === 'building' && player.submitted) {
      const humans = room.players.filter(p => !p.isCpu);
      socket.emit('submission_update', {
        submittedCount: room.players.filter(p => p.submitted).length,
        totalPlayers: humans.length,
        submittedNames: room.players.filter(p => p.submitted).map(p => p.name)
      });
    }
    if (room.phase === 'six_pairs' && room.sixPairsPlayerId === socket.id) {
      socket.emit('six_pairs_choice', {
        pairCount: countPairs(player.dealCards), dealNumber: room.currentDeal, dealCards: player.dealCards
      });
    }
  },

  // ═════ Live scoreboard ═════
  sb_create(socket, { name, players, target, stakePerPoint }) {
    const code = newCode(this.sbRooms);
    name = cleanName(name, 'Scorer');
    const defaultPlayers = [1, 2, 3, 4].map(id => ({ id, name: `Player ${id}`, score: 0, active: true }));
    this.sbRooms[code] = {
      code, scorerId: socket.id,
      players: Array.isArray(players) && players.length
        ? players.slice(0, 12).map((p, i) => ({
            id: Number(p.id) || i + 1, name: cleanName(p.name, `Player ${i + 1}`),
            score: Math.max(0, Number(p.score) || 0), active: p.active !== false
          }))
        : defaultPlayers,
      target: Number(target) || 11,
      stakePerPoint: Number(stakePerPoint) || 0.10,
      winnerId: null, dealerStartId: 1,
      members: [{ id: socket.id, name, connected: true }]
    };
    socket.setData('sbCode', code);
    socket.emit('sb_created', { code });
    this.emitTo('sb_' + code, 'sb_update', this.sbSummary(this.sbRooms[code]));
  },

  sb_join(socket, { code, name }) {
    code = cleanCode(code);
    const room = this.sbRooms[code];
    if (!room) { socket.emit('sb_error', { msg: 'Scoreboard not found. Check the code.' }); return; }
    name = cleanName(name, 'Guest');
    const existingMember = room.members.find(m => m.name === name);
    if (existingMember) {
      if (room.scorerId === existingMember.id) room.scorerId = socket.id;
      existingMember.id = socket.id; existingMember.connected = true; existingMember.disconnectedAt = null;
    } else {
      room.members.push({ id: socket.id, name, connected: true });
    }
    if (!room.players.find(p => p.name === name) && room.players.filter(p => p.active).length < 4) {
      const newId = Math.max(0, ...room.players.map(p => p.id)) + 1;
      room.players.push({ id: newId, name, score: 0, active: true });
    }
    socket.setData('sbCode', code);
    socket.emit('sb_joined', { code, isScorer: room.scorerId === socket.id });
    this.emitTo('sb_' + code, 'sb_update', this.sbSummary(room));
    this.emitTo('sb_' + code, 'sb_member_joined', { name });
  },

  // Sent by the client when leaving the scoreboard
  sb_leave(socket) {
    const code = socket.data.sbCode;
    if (!code) return;
    this.handleDisconnect({ id: socket.id, data: { sbCode: code } });
    socket.setData('sbCode', null);
  },

  sb_score_change(socket, { playerId, delta }) {
    const code = socket.data.sbCode;
    const room = this.sbRooms[code];
    if (!room || room.scorerId !== socket.id) return;
    const player = room.players.find(p => p.id === playerId);
    if (!player) return;
    player.score = Math.max(0, player.score + (Number(delta) || 0));
    if (player.score >= room.target) { player.score = room.target; room.winnerId = playerId; }
    this.emitTo('sb_' + code, 'sb_update', this.sbSummary(room));
  },

  sb_name_change(socket, { playerId, name }) {
    const code = socket.data.sbCode;
    const room = this.sbRooms[code];
    if (!room || room.scorerId !== socket.id) return;
    const player = room.players.find(p => p.id === playerId);
    if (player) {
      player.name = cleanName(name, player.name);
      this.emitTo('sb_' + code, 'sb_update', this.sbSummary(room));
    }
  },

  sb_new_game(socket, { dealerStartId }) {
    const code = socket.data.sbCode;
    const room = this.sbRooms[code];
    if (!room || room.scorerId !== socket.id) return;
    room.players.forEach(p => { p.score = 0; });
    room.winnerId = null;
    room.dealerStartId = dealerStartId || room.players[0].id;
    this.emitTo('sb_' + code, 'sb_update', this.sbSummary(room));
  },

  sb_pass_scorer(socket, { toName }) {
    const code = socket.data.sbCode;
    const room = this.sbRooms[code];
    if (!room || room.scorerId !== socket.id) return;
    const member = room.members.find(m => m.name === toName && m.connected);
    if (!member) { socket.emit('sb_error', { msg: `${cleanName(toName, 'That player')} is not connected.` }); return; }
    room.scorerId = member.id;
    this.emitTo('sb_' + code, 'sb_update', this.sbSummary(room));
    this.emitTo('sb_' + code, 'sb_scorer_changed', { newScorerName: member.name });
  },

  // Winner claims the scorer role after winning
  sb_claim_scorer(socket) {
    const code = socket.data.sbCode;
    const room = this.sbRooms[code];
    if (!room) return;
    const me = room.members.find(m => m.id === socket.id);
    if (!me) return;
    room.scorerId = socket.id;
    this.emitTo('sb_' + code, 'sb_update', this.sbSummary(room));
    this.emitTo('sb_' + code, 'sb_scorer_changed', { newScorerName: me.name });
  },

  sb_set_players(socket, { count }) {
    const code = socket.data.sbCode;
    const room = this.sbRooms[code];
    if (!room || room.scorerId !== socket.id) return;
    count = Math.max(1, Math.min(12, Number(count) || 0));
    const current = room.players.filter(p => p.active).length;
    if (count < current) {
      let removed = 0;
      for (let i = room.players.length - 1; i >= 0 && removed < current - count; i--) {
        if (room.players[i].active) { room.players[i].active = false; removed++; }
      }
    } else {
      for (let i = 0; i < room.players.length && room.players.filter(p => p.active).length < count; i++) {
        room.players[i].active = true;
      }
    }
    this.emitTo('sb_' + code, 'sb_update', this.sbSummary(room));
  },

  sb_add_player(socket, { name }) {
    const code = socket.data.sbCode;
    const room = this.sbRooms[code];
    if (!room || room.scorerId !== socket.id || room.players.length >= 12) return;
    const newId = Math.max(0, ...room.players.map(p => p.id)) + 1;
    room.players.push({ id: newId, name: cleanName(name, `Player ${room.players.length + 1}`), score: 0, active: true });
    this.emitTo('sb_' + code, 'sb_update', this.sbSummary(room));
  }
};
