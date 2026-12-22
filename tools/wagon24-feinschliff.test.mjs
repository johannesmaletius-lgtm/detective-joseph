import test from 'node:test';
import assert from 'node:assert/strict';
import {
  STONE_EVERY, PRACTICE_TARGET, FINAL_TARGET, LAST_CHANCE,
  stoneAt, signalResult, visibleMarker, CANDLE_SPOT,
} from '../src/story/art/wagon24.js';

const at = (index, phase) => (index + phase) * STONE_EVERY;

test('Probe und Ernstfall: Richtung stimmt auch bei der richtigen Tafel am Rand', () => {
  for (const index of [PRACTICE_TARGET, FINAL_TARGET]) {
    assert.equal(signalResult(at(index - 1, .5), index), 'early');
    assert.equal(signalResult(at(index, .05), index), 'edgeEarly');
    assert.equal(signalResult(at(index, .5), index), 'ok');
    assert.equal(signalResult(at(index, .95), index), 'edgeLate');
    assert.equal(signalResult(at(index + 1, .5), index), 'late');
  }
  assert.equal(stoneAt(at(PRACTICE_TARGET, .5)).km, '23,3');
  assert.equal(stoneAt(at(FINAL_TARGET, .5)).km, '24,7');
  assert.equal(signalResult(LAST_CHANCE + .01, FINAL_TARGET), 'late');
});

test('Sichtfenster markiert alle Tafeln gleich, verrät nicht die Zieltafel', () => {
  for (let index = 0; index <= FINAL_TARGET; index++) {
    assert.equal(visibleMarker(at(index, .05)), null);
    assert.equal(visibleMarker(at(index, .5)), index);
    assert.equal(visibleMarker(at(index, .95)), null);
  }
});

test('Kerzen-Tippfläche umfasst die (kleine) Spitze und bleibt über benachbarter Kerze', () => {
  assert.ok(CANDLE_SPOT.w >= 90 && CANDLE_SPOT.h >= 95);
  assert.ok(CANDLE_SPOT.x <= 551 && CANDLE_SPOT.x + CANDLE_SPOT.w >= 551);
  assert.ok(CANDLE_SPOT.y <= 31 && CANDLE_SPOT.y + CANDLE_SPOT.h >= 31);
  assert.ok(CANDLE_SPOT.y + CANDLE_SPOT.h < 145);
});
