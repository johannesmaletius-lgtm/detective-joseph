// Ausführen mit node --test tools/finale-check.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { canPlay, opensOn } from '../src/advent/doors.js';
import { SaveGame } from '../src/advent/save.js';
import { echoes, fitsRoute, fragments, inSight, pipes, tenderResult, traceSteam, turnPipe } from '../src/story/finalePuzzles.js';
import { STONE_EVERY, stoneAt } from '../src/story/art/wagon24.js';
import * as w23 from '../src/story/wagon23Puzzles.js';
import * as w24 from '../src/story/wagon24Puzzles.js';
import { openSpots } from '../src/story/art/wagon23Map.js';
import { createExit } from '../src/story/art/wagon23Exit.js';
import { TICK_SPOT, floorFor, serviceTunnel } from '../src/scene/serviceTunnel.js';
import { WalkArea } from '../src/navigation/walkArea.js';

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

test('23 – Spuren: von jeder Platte geht es zurück ans Ufer, auch von der ersten', () => {
  for (const trail of Object.values(w23.TRAILS)) {
    const last = trail.rows.length - 1;
    [...trail.rows[last]].forEach((_, c) => {
      const path = [];
      if (w23.tryStep(trail, path, { r: last, c }) !== 'step') return;
      path.push({ r: last, c });
      assert.equal(w23.tryStep(trail, path, w23.SHORE), 'back', `Anfang auf Platte ${c + 1}`);
    });
    const [way] = crossings(trail);
    for (let n = way.length - 1; n > 0; n--) assert.equal(w23.tryStep(trail, way.slice(0, n), way[n - 2] ?? w23.SHORE), 'back');
    assert.equal(w23.tryStep(trail, [], w23.SHORE), null);
    assert.equal(w23.tryStep(trail, way.slice(0, 2), w23.SHORE), null); // vom Ufer aus nur die erste Platte
  }
});

test('23 – Rillenschloss: jede Figur geht in einem Zug, aber nur von zwei Punkten aus', () => {
  const starts = w23.FIGURES.filter((figure) => !figure.gaps).map((figure) => {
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

test('23 – Rillenschloss: in der vierten Gravur passt das lose Stück nur an eine Stelle', () => {
  const tunnel = w23.FIGURES.at(-1);
  const ends = (figure, trail = []) => (w23.isTraced(figure, trail) ? [trail.at(-1)]
    : Object.keys(figure.points).flatMap((p) => (w23.canSlide(figure, trail, p) ? ends(figure, [...trail, p]) : [])));
  assert.deepEqual(tunnel.gaps.filter((gap) => ends(w23.withPiece(tunnel, gap)).length), ['BD']);
  assert.deepEqual([...new Set(ends(w23.withPiece(tunnel, 'BD')))], ['F']);
  assert.equal(ends(tunnel).length, 0);
  assert.equal(w23.canSlide(tunnel, [], 'F'), false); // es geht bei der Laterne los
});

// Alle Lösungen einer Lichtkammer: das erste dunkle Feld muss von irgendeiner Stelle hell werden
function brighten(rows) {
  const found = new Set(), seen = new Set();
  const place = (lamps) => {
    const key = [...lamps].sort((a, b) => a - b).join();
    if (seen.has(key)) return;
    seen.add(key);
    const { lit, counts } = w23.lookAround(rows, lamps), kinds = rows.join('');
    if (Object.entries(counts).some(([id, n]) => n > Number(kinds[id]))) return;
    const dark = [...kinds].findIndex((kind, id) => kind === '.' && !lit.has(id));
    if (dark < 0) {
      if (w23.chamberBright(rows, lamps)) found.add(key);
      return;
    }
    for (const [id] of w23.beams(rows, dark)) if (!lit.has(id)) place(new Set([...lamps, id]));
  };
  place(new Set());
  return [...found];
}

test('23 – Lichtkammern: jede hat genau eine Lösung', () => {
  const name = (rows, key) => key.split(',').map((id) => 'ABCDEFGH'[id % rows[0].length] + (Math.floor(id / rows[0].length) + 1)).join(' ');
  assert.deepEqual(w23.CHAMBERS.map((rows) => brighten(rows).map((key) => name(rows, key))), [
    ['E1 D2 B3 A4 E4 C5'],
    ['A1 C1 B2 D3 B4 E4 C5'],
    ['A1 C1 G1 F2 H2 A3 E3 D4 G4 C5 A6 F6 H6'],
  ]);
  // Zwei Laternen, die sich sehen, und ein Zuviel an der Zahl gelten nicht
  assert.equal(w23.lookAround(w23.CHAMBERS[0], new Set([0, 4])).clash.size, 2);
  assert.equal(w23.chamberBright(w23.CHAMBERS[0], new Set()), false);
});

test('23 – Morsche Bohlen: der Steg lässt sich ohne Raten lösen', () => {
  {
    const bridge = w23.BRIDGE;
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

// ---------------------------------------------------------------- Tür 24: jedes Rätsel hat genau eine Lösung

// Alle Kochpläne, in denen jedes Gericht liegt. gone = welche Zettel auf dem Spieß stecken
function menus(gone, limit = 1e9) {
  const { DISHES, FIELDS, canCook, menuFault } = w24;
  const plan = Object.fromEntries(gone.map((id) => [id, 'spike'])), found = new Set();
  const rest = Object.keys(DISHES).filter((id) => !gone.includes(id)); // die langen zuerst
  const place = (k) => {
    if (found.size >= limit) return;
    if (k === rest.length) {
      // Die drei Flammen sind gleich: nur zählen, was wo hintereinander kocht
      if (!menuFault(plan)) found.add([0, 1, 2].map((f) => rest.filter((id) => plan[id].flame === f).sort((a, b) => plan[a].start - plan[b].start).map((id) => `${id}${plan[id].start}`).join(' ')).sort().join(' | '));
      return;
    }
    for (let flame = 0; flame < 3; flame++) for (let start = 0; start < FIELDS; start++) {
      if (!canCook(plan, rest[k], flame, start)) continue;
      plan[rest[k]] = { flame, start };
      place(k + 1);
      delete plan[rest[k]];
    }
  };
  place(0);
  return [...found];
}

test('Wagen 24, Bruno: Nur ohne die zwei, die schon zu Hause sind, geht der Kochplan auf – auf genau eine Art', () => {
  const { DISHES, FIELDS } = w24;
  const sum = (ids) => ids.reduce((all, id) => all + DISHES[id].fields, 0);
  const gone = Object.keys(DISHES).filter((id) => DISHES[id].gone);
  assert.deepEqual(gone, ['trout', 'omelette']);
  assert.ok(sum(Object.keys(DISHES)) > 3 * FIELDS);
  assert.ok(gone.every((id) => sum(Object.keys(DISHES)) - DISHES[id].fields > 3 * FIELDS)); // einer allein reicht nicht
  assert.equal(menus(gone).length, 1);
});

test('Wagen 24, Oma Ilse: Die Zahlen am Rand lassen genau ein Bild zu', () => {
  const { ROW_CLUES, COLUMN_CLUES, PATTERN, knitState } = w24;
  const clue = (cells) => cells.split('.').map((run) => run.length).filter(Boolean).join();
  const lines = Array.from({ length: 1024 }, (_, n) => n.toString(2).padStart(10, '0').replaceAll('0', '.').replaceAll('1', '#'));
  const options = ROW_CLUES.map((numbers) => lines.filter((row) => clue(row) === numbers.join()));
  const columns = COLUMN_CLUES.map((numbers) => lines.filter((column) => clue(column) === numbers.join()));
  const found = [];
  const fill = (rows, open) => {
    if (rows.length === 10) return found.push(rows);
    for (const row of options[rows.length]) {
      const next = open.map((list, c) => list.filter((column) => column[rows.length] === row[c]));
      if (next.every((list) => list.length)) fill([...rows, row], next);
    }
  };
  fill([], columns);
  assert.deepEqual(found, [PATTERN]);
  const red = new Set(PATTERN.flatMap((row, r) => [...row].flatMap((ch, c) => (ch === '#' ? [r * 10 + c] : []))));
  assert.equal(knitState(red).done, true);
  red.delete(4);
  assert.equal(knitState(red).done, false);
});

test('Wagen 24, Barkeeper: Alle Wörter und Deckel im Bericht gibt es, jedes nur einmal', () => {
  const { REPORT, WORDS, COASTERS, reportFaults } = w24;
  assert.ok(REPORT.every(({ word, coaster }) => WORDS.includes(word) && COASTERS[coaster]));
  assert.equal(new Set(REPORT.map(({ word }) => word)).size, REPORT.length);
  assert.deepEqual(REPORT.map(({ coaster }) => coaster).sort(), Object.keys(COASTERS).sort());
  assert.ok(reportFaults(REPORT).every(({ word, coaster }) => !word && !coaster));
});

test('Wagen 24, Herr Moll: Genau eine von 512 Lagen zeigt die Kerze, und einzeln gelegt führt jedes Blatt hin', () => {
  const { SHEET_START, CANDLE_LIGHTS, isCandle, lightsThrough } = w24;
  const ways = [false, true].flatMap((flip) => [0, 1, 2, 3].map((turn) => ({ turn, flip })));
  const count = (lying) => lightsThrough(lying).filter(Boolean).length;
  const right = ways.flatMap((a) => ways.flatMap((b) => ways.map((c) => [a, b, c]))).filter(isCandle);
  assert.equal(right.length, 1);
  assert.equal(count(right[0]), CANDLE_LIGHTS);
  assert.equal(isCandle(SHEET_START), false);
  // Der Tipp: ein Blatt allein auflegen – die Lage mit den meisten Lichtern ist die richtige
  for (const k of [0, 1, 2]) {
    const lights = ways.map((way) => count([0, 1, 2].map((i) => (i === k ? way : null))));
    const best = Math.max(...lights);
    assert.equal(lights.filter((n) => n === best).length, 1);
    assert.deepEqual(ways[lights.indexOf(best)], right[0][k]);
  }
});

test('Wagen 24, Heizer: Von 64 Belegungen besteht genau eine alle acht Prüfungen', () => {
  const names = Object.keys(w24.TILES);
  const right = names.flatMap((x) => names.flatMap((y) => names.map((z) => ({ x, y, z })))).filter(w24.flagPasses);
  assert.deepEqual(right, [{ x: 'one', y: 'one', z: 'any' }]);
});

test('Wagen 24, Mira: Genau eine Aufstellung stimmt, und nur Papa gehört in den Zug', () => {
  const { PLATFORM, platformState } = w24;
  const orders = (list) => (list.length ? list.flatMap((who, i) => orders(list.filter((_, k) => k !== i)).map((rest) => [who, ...rest])) : [[]]);
  const right = orders([0, 1, 2, 3, 4, 5]).map((order) => Object.fromEntries(PLATFORM.map((who, i) => [who, order[i]]))).filter((places) => platformState(places) === 'papa');
  assert.equal(right.length, 1);
  assert.equal(platformState({ ...right[0], papa: 'train' }), 'ok');
});

test('Wagen 24, Laterne: Der schnellste Weg dauert genau 24 Ticks', () => {
  const { PEOPLE, LAST_TICK, canWalk, walk } = w24;
  const names = Object.keys(PEOPLE);
  const groups = names.flatMap((a, i) => names.slice(i).map((b) => [...new Set([a, b])]));
  const key = ({ gate, lantern }) => [...gate].sort().join() + lantern;
  const best = new Map(), open = [{ gate: new Set(), lantern: 'train', ticks: 0 }];
  while (open.length) {
    const state = open.sort((a, b) => a.ticks - b.ticks).shift();
    if (best.has(key(state))) continue;
    best.set(key(state), state.ticks);
    for (const group of groups) if (canWalk(state, group)) open.push(walk(state, group));
  }
  assert.equal(best.get(key({ gate: new Set(names), lantern: 'gate' })), LAST_TICK);
});

test('Wagen 24, Weiche: In jeder Runde ein klarer Hebel, und wer nicht spiegelt, zieht den falschen', () => {
  const { DUO, LOCO, duoLever, mirrored } = w24;
  assert.deepEqual(DUO.map(({ mine, his }) => duoLever(mine, mirrored(his)).rule), [1, 2, 3]);
  for (const { mine, his } of DUO) assert.notEqual(duoLever(mine, mirrored(his)).lever, duoLever(mine, his).lever);
  assert.notDeepEqual(mirrored(LOCO.glasses), LOCO.glasses);
});

test('23 – Im Gang: Joseph und Herr Tick bleiben von Wasser und Schacht weg', () => {
  for (const block of ['water', 'bridge']) {
    const walk = new WalkArea({ outline: floorFor(block) });
    const targets = [...serviceTunnel.hotspots, ...serviceTunnel.characters].filter((h) => h.walkTo).map((h) => h.walkTo);
    for (const [x, y] of targets) {
      const spot = walk.closestPoint({ x, y });
      assert.ok(spot.y >= 650, `${block}: Ziel ${x},${y} führt nach ${spot.x},${spot.y}`); // die Kante liegt bei y 648
    }
  }
  assert.ok(TICK_SPOT.water <= 480 && TICK_SPOT.bridge <= 470, 'Herr Tick steht auf der Kante drüben');
  assert.ok(floorFor(null).some(([, y]) => y === 470), 'ohne Hindernis geht es bis nach hinten');
});
