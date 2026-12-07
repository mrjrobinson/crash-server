// End-to-end test against a running Worker: CRASH_URL=http://127.0.0.1:8787 npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cpuOptimise } from '../src/game.js';

const BASE = process.env.CRASH_URL;
const skip = !BASE && 'set CRASH_URL to run against a server (e.g. npm run dev)';

class Client {
  constructor() {
    this.handlers = {};
    this.log = [];
    this.ws = new WebSocket(BASE.replace(/^http/, 'ws') + '/ws');
    this.ws.onmessage = ev => {
      const [event, data] = JSON.parse(ev.data);
      this.log.push([event, data]);
      if (event === '__connected') this.id = data.id;
      (this.handlers[event] || []).splice(0).forEach(fn => fn(data));
    };
  }
  emit(event, data = {}) { this.ws.send(JSON.stringify([event, data])); }
  // Resolve with the next (or an already received, unconsumed) event of this name
  next(event, ms = 8000) {
    const i = this.log.findIndex(([e]) => e === event);
    if (i !== -1) return Promise.resolve(this.log.splice(i, 1)[0][1]);
    return new Promise((resolve, reject) => {
      const t = setTimeout(() => reject(new Error(`timed out waiting for ${event}`)), ms);
      (this.handlers[event] = this.handlers[event] || []).push(d => {
        clearTimeout(t);
        this.log.splice(this.log.findIndex(([e, x]) => e === event && x === d), 1);
        resolve(d);
      });
    });
  }
  close() { this.ws.close(); }
}

async function cardsFor(c) {
  // Six pairs pauses the deal; always carry on with the dealt cards
  const got = await Promise.race([c.next('your_cards'), c.next('six_pairs_choice', 8000).then(d => ({ six: d }))]);
  if (got.six) { c.emit('six_pairs_response', { redeal: false }); return c.next('your_cards'); }
  return got;
}

test('two players play a full deal, reconnect, and use the scoreboard', { skip }, async () => {
  const a = new Client(), b = new Client();
  await a.next('__connected'); await b.next('__connected');

  a.emit('create_room', { name: 'Alice' });
  const { code } = await a.next('room_created');
  assert.match(code, /^[A-Z0-9]{4}$/);

  b.emit('join_room', { code: code.toLowerCase(), name: 'Bob<script>' });
  await b.next('room_joined');
  const lobby = await a.next('room_update');
  await a.next('room_update').catch(() => {});

  a.emit('start_game', {});
  const [ca, cb] = await Promise.all([cardsFor(a), cardsFor(b)]);
  assert.equal(ca.dealCards.length, 13);

  // Cheating is refused: a card from someone else's hand
  const foreign = cb.dealCards.slice(0, 2);
  a.emit('submit_hands', { hands: [foreign, [], [], []] });
  assert.match((await a.next('error')).msg, /only play cards you were dealt|Pair/);

  a.emit('submit_hands', { hands: cpuOptimise(ca.dealCards) });
  b.emit('submit_hands', { hands: cpuOptimise(cb.dealCards) });
  const [ra] = await Promise.all([a.next('deal_results'), b.next('deal_results')]);
  assert.equal(ra.scores.length, 4);
  assert.ok(ra.roundResults.length >= 1);
  assert.ok(ra.scores.some(s => s.name === 'Bobscript'), 'names are sanitised');

  // Bob drops and comes back on a new connection
  b.close();
  await a.next('player_disconnected');
  const b2 = new Client();
  await b2.next('__connected');
  b2.emit('rejoin_room', { code, name: 'Bobscript' });
  const rj = await b2.next('rejoin_success');
  assert.equal(rj.code, code);
  assert.equal(rj.isHost, false);
  await a.next('player_rejoined');

  const ping = await (await fetch(BASE + '/ping')).json();
  assert.ok(ping.rooms >= 1);

  // Live scoreboard
  a.emit('sb_create', { name: 'Alice', players: [{ id: 1, name: 'Alice', score: 0, active: true }] });
  const sb = await a.next('sb_created');
  b2.emit('sb_join', { code: sb.code, name: 'Bob' });
  await b2.next('sb_joined');
  a.emit('sb_score_change', { playerId: 1, delta: 3 });
  let upd;
  do { upd = await b2.next('sb_update'); } while (upd.players.find(p => p.id === 1).score !== 3);
  b2.emit('sb_score_change', { playerId: 1, delta: 5 }); // not the scorer: ignored
  b2.emit('sb_leave');
  a.close(); b2.close();
});
