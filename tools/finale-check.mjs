// Ausführen mit node --test tools/finale-check.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { canPlay, opensOn } from '../src/advent/doors.js';
import { SaveGame } from '../src/advent/save.js';
import { echoes, fitsRoute, fragments, inSight, pipes, tenderResult, traceSteam, turnPipe } from '../src/story/finalePuzzles.js';
import { STONE_EVERY, stoneAt } from '../src/story/art/wagon24.js';
import * as w23 from '../src/story/wagon23Puzzles.js';
import { openSpots } from '../src/story/art/wagon23Map.js';
import { createExit } from '../src/story/art/wagon23Exit.js';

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

// Alle Wege über die Platten (hört bei zwei auf – es darf nur einen geben)
function crossings(trail) {
  const found = [];
  const walk = (path) => {
    if (found.length > 1) return;
    const at = path.at(-1);
    if (at?.r === 0) return void found.push(path);
    const next = at
      ? [[at.r - 1, at.c], [at.r + 1, at.c], [at.r, at.c - 1], [at.r, at.c + 1]]
      : [...trail.rows[0]].map((_, c) => [trail.rows.length - 1, c]);
    for (const [r, c] of next) if (w23.tryStep(trail, path, { r, c }) === 'step') walk([...path, { r, c }]);
  };
  walk([]);
  return found;
}

test('23 – Spuren: genau ein Weg, der naheliegende führt nicht hinüber', () => {
  const { tick, other } = w23.TRAILS;
  assert.deepEqual([tick, other].map((t) => crossings(t).length), [1, 1]);
  assert.deepEqual([crossings(tick)[0].length, crossings(other)[0].length], [20, 13]);
  assert.equal(crossings({ ...tick, order: 'LR' }).length, 0);
  assert.equal(crossings({ ...other, order: 'H' }).length, 0);
  const [a, b] = crossings(tick)[0];
  assert.equal(w23.tryStep(tick, [a, b], a), 'back');
  assert.equal(w23.tryStep(tick, [], { r: 0, c: 0 }), null);
});

test('23 – Rillenschloss: jede Figur geht in einem Zug, aber nur von zwei Punkten aus', () => {
  const starts = w23.FIGURES.map((figure) => {
    const solve = (trail) => w23.isTraced(figure, trail)
      || Object.keys(figure.points).some((p) => w23.canSlide(figure, trail, p) && solve([...trail, p]));
    // ungerade Punkte = mögliche Anfänge; von dort muss es auch wirklich gehen
    const odd = Object.keys(figure.points).filter((p) => figure.grooves.filter((g) => g.includes(p)).length % 2);
    assert.ok(odd.every((p) => solve([p])));
    if (figure.words) assert.equal(figure.words.length, figure.grooves.length);
    return odd.join('');
  });
  assert.deepEqual(starts, ['AB', 'AF', 'CD']);
  assert.equal(w23.canSlide(w23.FIGURES[0], ['A', 'B'], 'A'), false);
  assert.equal(w23.canSlide(w23.FIGURES[1], ['B', 'D'], 'B'), true); // die doppelte Wand
});

test('23 – Lampentafel: nie mehr als acht Lampen, sechs Drücke', () => {
  let lamps = w23.LAMP_START;
  for (const id of [1, 2, 4, 6, 8, 10]) {
    assert.equal(w23.lampsRight(lamps), false);
    lamps = w23.pressLamp(lamps, id - 1);
    assert.ok(w23.litCount(lamps) <= w23.FUSE);
  }
  assert.ok(w23.lampsRight(lamps));
  assert.equal(w23.litCount(lamps), w23.FUSE);
});

test('23 – Morsche Bohlen: alle Stege lassen sich ohne Raten lösen', () => {
  for (const bridge of w23.BRIDGES) {
    const open = new Set(), rotten = new Set();
    w23.treadOn(bridge, open, w23.BRIDGE_START);
    assert.ok(open.size >= 6);
    for (let moved = true; moved;) {
      moved = false;
      const rules = [...open].map((id) => {
        const hidden = w23.around(id).filter((i) => !open.has(i) && !rotten.has(i));
        return [hidden, w23.rottenAround(bridge, id) - w23.around(id).filter((i) => rotten.has(i)).length];
      }).filter(([hidden]) => hidden.length);
      const conclude = (planks, count) => {
        if (count === 0) planks.forEach((i) => { assert.ok(!bridge.includes(i)); w23.treadOn(bridge, open, i); });
        else if (count === planks.length) planks.forEach((i) => { assert.ok(bridge.includes(i)); rotten.add(i); });
        else return false;
        return true;
      };
      moved = rules.some(([planks, count]) => conclude(planks, count))
        || rules.some(([a, x]) => rules.some(([b, y]) => a.length < b.length && a.every((i) => b.includes(i)) && conclude(b.filter((i) => !a.includes(i)), y - x)));
    }
    assert.ok(w23.bridgeDone(bridge, open));
  }
});

test('23 – Drehscheibe: zehn Züge, kürzer geht es nicht', () => {
  const key = (t) => Object.values(t).join('|');
  let layer = [w23.TRACK_START], depth = 0;
  const seen = new Set([key(w23.TRACK_START)]);
  while (!layer.some(w23.tracksRight)) {
    const next = [];
    for (const tracks of layer) for (const a in tracks) for (const b in tracks) {
      const car = tracks[a].at(-1);
      if (!car || a === b || w23.canPark(tracks, b, car) !== 'ok') continue;
      const moved = { ...tracks, [a]: tracks[a].slice(0, -1), [b]: tracks[b] + car };
      if (seen.has(key(moved))) continue;
      seen.add(key(moved));
      next.push(moved);
    }
    layer = next;
    depth++;
    assert.ok(layer.length);
  }
  assert.equal(depth, 10);
});

test('23 – Torgetriebe: nur Ticks Rad und das Doppelrad 20/10 bewegen den Riegel', () => {
  const working = [];
  const place = (i, placed) => {
    if (i === w23.FREE_AXLES.length) {
      if (w23.gearSpeeds(placed).bolt) working.push(placed);
      return;
    }
    place(i + 1, placed);
    for (const gear in w23.GEARS) {
      if (!Object.values(placed).includes(gear) && w23.gearFits(placed, w23.FREE_AXLES[i], gear)) place(i + 1, { ...placed, [w23.FREE_AXLES[i]]: gear });
    }
  };
  place(0, {});
  assert.ok(working.length);
  for (const placed of working) {
    assert.ok(w23.gateTurns(placed));
    assert.equal(placed.upper1, 'tick');
    assert.equal(placed.upper2, 'd20');
  }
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

test('Wagen 23: Herr Tick bleibt nach dem Abschied weg, auch wenn man schnell weiterklickt', () => {
  const exit = createExit();
  exit.stage(6);
  for (let i = 0; i < 25; i++) exit.update(0.1);
  for (const stage of [6, 7, 8]) {
    exit.stage(stage);
    assert.equal(exit.vanished, true);
  }
  const skipped = createExit();
  skipped.stage(6);
  skipped.update(0.1);
  assert.equal(skipped.vanished, false);
  skipped.stage(7);
  assert.equal(skipped.vanished, true);
});

test('Wagen 23: In jedem Kartenabschnitt passt genau ein Stück, eingesetzte sind gesperrt', () => {
  const route = [];
  for (const id of [1, 5, 2]) {
    assert.equal(openSpots(route).length, 6 - route.length);
    assert.deepEqual(openSpots(route).filter((spot) => fitsRoute(route, spot.id)).map((spot) => spot.id), [id]);
    route.push(id);
  }
});
