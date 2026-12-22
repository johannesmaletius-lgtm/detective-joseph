import test from 'node:test';
import assert from 'node:assert/strict';
import { BRIDGE, BRIDGE_START, TRACK_START, treadOn } from '../src/story/wagon23Puzzles.js';
import { captureWagon23Progress, restoreWagon23Progress, rememberTurntable, undoTurntable } from '../src/story/wagon23Progress.js';

const roundTrip = (pieces, flags = {}) => restoreWagon23Progress(
  JSON.parse(JSON.stringify(captureWagon23Progress(pieces))), flags,
);

test('23: a partial footprint route and engraving survive reload', () => {
  const path = [{ r: 5, c: 5 }, { r: 5, c: 6 }, { r: 5, c: 7 }];
  const restored = roundTrip({
    trails: { tick: { path } },
    stroke: { level: 1, trail: ['A', 'B'], gap: null, tweens: [{ resolve() {} }] },
  });
  assert.deepEqual(restored.trails.tick.path, path);
  assert.equal(restored.stroke.level, 1);
  assert.deepEqual(restored.stroke.trail, ['A', 'B']);
  assert.equal(restored.stroke.tweens, undefined);
});

test('23: chamber marks, lamps and undo history survive reload as native collections', () => {
  const saved = { chamber: { level: 1, lamps: new Map([[0, .5], [2, 1]]),
    marks: new Set([3]), past: [[[0], [3]]], chalk: true } };
  const restored = roundTrip(saved, { chambers: 1 });
  assert.ok(restored.chamber.lamps instanceof Map);
  assert.ok(restored.chamber.marks instanceof Set);
  assert.deepEqual([...restored.chamber.lamps.keys()], [0, 2]);
  assert.deepEqual([...restored.chamber.marks], [3]);
  assert.deepEqual(restored.chamber.past, [[[0], [3]]]);
  assert.equal(restored.chamber.chalk, true);
  assert.equal(roundTrip(saved, { chambers: 2 }).chamber, undefined);
});

test('23: opened, marked and broken bridge planks survive reload', () => {
  const open = new Set();
  treadOn(BRIDGE, open, BRIDGE_START);
  const restored = roundTrip({ bridge: { open, marks: new Set([3]), broken: new Set([1]), chalk: true } });
  assert.deepEqual(restored.bridge.open, open);
  assert.deepEqual(restored.bridge.marks, new Set([3]));
  assert.deepEqual(restored.bridge.broken, new Set([1]));
  assert.equal(restored.bridge.shake, 0);
});

test('23: undo restores the entire turntable move, including a wagon still on the disc', () => {
  const state = { tracks: { ...TRACK_START }, disc: 0, load: null, past: [] };
  rememberTurntable(state);
  state.tracks[2] = 'S';
  state.load = { car: 'K', x: 430, y: 362, angle: 0 };
  const restored = roundTrip({ turntable: state }).turntable;
  assert.equal(restored.load.car, 'K');
  assert.equal(restored.tracks[2], 'S');
  assert.equal(undoTurntable(restored), true);
  assert.deepEqual(restored.tracks, TRACK_START);
  assert.equal(restored.load, null);
  assert.equal(undoTurntable(restored), false);

  rememberTurntable(restored);
  restored.tracks[2] = 'S';
  restored.tracks[4] = 'K';
  const afterMove = roundTrip({ turntable: restored }).turntable;
  assert.equal(afterMove.tracks[4], 'K');
  assert.equal(undoTurntable(afterMove), true);
  assert.deepEqual(afterMove.tracks, TRACK_START);
});

test('23: old and damaged saves fall back to the existing milestone', () => {
  assert.deepEqual(restoreWagon23Progress(undefined), {});
  assert.deepEqual(restoreWagon23Progress({ version: 0 }), {});
  const bad = restoreWagon23Progress({ version: 1,
    turntable: { tracks: { 2: 'SKK' }, disc: 0 },
    trails: { tick: { path: [{ r: 5, c: 0 }, { r: 3, c: 5 }] } },
    stroke: { level: 0, trail: ['A', 'INVALID'], gap: null },
  });
  assert.equal(bad.turntable, undefined);
  assert.deepEqual(bad.trails.tick.path, []);
  assert.deepEqual(bad.stroke.trail, []);
});
