import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createDeck, evaluateHand, compareHands, cpuOptimise, shuffle, handsInOrder } from '../src/game.js';

const card = id => {
  const value = id.slice(0, -1), suit = id.slice(-1);
  return { id, value, suit };
};
const hand = (...ids) => ids.map(card);

test('deck has 52 unique cards', () => {
  const d = createDeck();
  assert.equal(d.length, 52);
  assert.equal(new Set(d.map(c => c.id)).size, 52);
});

test('hand kinds are recognised', () => {
  assert.equal(evaluateHand(hand('3S', '3H', '3D')).kind, 'Prial');
  assert.equal(evaluateHand(hand('AS', '2S', '3S')).kind, 'On The Bounce');
  assert.equal(evaluateHand(hand('AS', 'KH', 'QD')).kind, 'Run');
  assert.equal(evaluateHand(hand('AS', '9S', '4S')).kind, 'Flush');
  assert.equal(evaluateHand(hand('7S', '7H')).kind, 'Pair');
  assert.equal(evaluateHand(hand('7S', '8H')), null);
  assert.equal(evaluateHand(hand('2S', '7H', 'KD')), null);
});

test('3s are the best prial and A-2-3 the best run', () => {
  const threes = evaluateHand(hand('3S', '3H', '3D'));
  const aces = evaluateHand(hand('AS', 'AH', 'AD'));
  assert.equal(compareHands(threes, aces), 1);
  const wheel = evaluateHand(hand('AS', '2H', '3D'));
  const royal = evaluateHand(hand('AS', 'KH', 'QD'));
  assert.equal(compareHands(wheel, royal), 1);
});

test('CPU always makes legal, ordered hands', () => {
  for (let i = 0; i < 300; i++) {
    const cards = shuffle(createDeck()).slice(0, 13);
    const hands = cpuOptimise(cards);
    assert.equal(hands.length, 4);
    const ids = hands.flat().map(c => c.id);
    assert.equal(new Set(ids).size, ids.length);
    assert.ok(ids.every(id => cards.some(c => c.id === id)));
    assert.ok(handsInOrder(hands));
  }
});
