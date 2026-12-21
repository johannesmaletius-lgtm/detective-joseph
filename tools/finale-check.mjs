// Ausführen mit node --test tools/finale-check.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { canPlay, opensOn } from '../src/advent/doors.js';
import { SaveGame } from '../src/advent/save.js';
import { echoes, fitsRoute, fragments, inSight, pipes, tenderResult, traceSteam, turnPipe } from '../src/story/finalePuzzles.js';
import { STONE_EVERY, stoneAt } from '../src/story/art/wagon24.js';

test('Vier Türchen, Datumsgrenzen und Übernahme eines Spielstands aus Wagen 20', () => {
  let data = { done: { 20: { items: ['paddle'], notes: ['Mira'], minutes: 12 } } };
  const storage = { load: () => structuredClone(data), store: (value) => { data = structuredClone(value); } };
  for (let door = 21; door <= 24; door++) {
    const save = new SaveGame(storage);
    const now = new Date(2026, 11, door);
    assert.deepEqual(opensOn(door), now);
    assert.equal(canPlay(door, { save, now: new Date(+now - 1) }), false);
    assert.equal(canPlay(door, { save, now }), true);
    assert.equal(canPlay(door, { save: { isDone: () => false }, now }), false);
    assert.deepEqual(save.carriedInto(door).items, ['paddle']);
    assert.equal(save.carriedInto(door).notes[0].text, 'Mira');
    assert.equal(save.isDone(door), false);
    save.complete(door, { items: ['paddle'], notes: [String(door)] });
    assert.equal(new SaveGame(storage).isDone(door), true);
    assert.equal(Object.keys(data.done).length, door - 19);
  }
});

test('21 – Durchfluss, Leck, Warnpfeife und abgerissene Leitung', () => {
  const grid = [...pipes];
  assert.equal(traceSteam(grid).end, 'offen');
  for (const [id, turns] of [[0, 2], [1, 2], [2, 2], [4, 3], [5, 2], [6, 1], [10, 2], [11, 1]]) {
    for (let n = 0; n < turns; n++) grid[id] = turnPipe(grid[id], id);
  }
  assert.deepEqual(traceSteam(grid), { path: [0, 4, 5, 1, 2, 6, 10, 11], end: 'Pumpe' });
  grid[5] = turnPipe(turnPipe(turnPipe(grid[5], 5), 5), 5);
  assert.equal(traceSteam(grid).end, 'Leck');
  grid[5] = 'NW';
  grid[2] = turnPipe(turnPipe(grid[2], 2), 2);
  assert.equal(traceSteam(grid).end, 'Pfeife');
});

test('22 – nur der richtige Ort beim Schlüsselklick', () => {
  assert.equal(tenderResult(30, 'desk'), 'early');
  assert.equal(tenderResult(32, 'desk'), 'late');
  assert.equal(tenderResult(31, 'fire'), 'place');
  assert.equal(tenderResult(31, 'door'), 'place');
  assert.equal(tenderResult(31, 'desk'), 'ok');
});

test('23 – an jedem Anschluss passt genau ein Fragment zum Echo', () => {
  const route = [];
  for (const beats of echoes) {
    const choices = fragments.map((_, i) => i).filter((i) => fitsRoute(route, i));
    assert.equal(choices.length, 1);
    assert.equal(fragments[choices[0]].beats, beats);
    route.push(choices[0]);
  }
  assert.deepEqual(route.map((i) => fragments[i].to), ['Brücke', 'Rad', 'Turm']);
});

test('24 – Probe und Ernstfall haben dasselbe Sichtfenster', () => {
  for (const [index, km] of [[3, '23,3'], [17, '24,7']]) {
    for (const phase of [0.1, 0.5, 0.9]) {
      const stone = stoneAt((index + phase) * STONE_EVERY);
      assert.equal(stone.km, km);
      assert.equal(inSight(stone.phase), phase === 0.5);
    }
  }
  assert.equal(inSight(0.15), false);
  assert.equal(inSight(0.85), false);
});
