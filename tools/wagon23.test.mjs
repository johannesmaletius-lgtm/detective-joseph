import test from 'node:test';
import assert from 'node:assert/strict';
import { drawMap, routeSpots } from '../src/story/art/wagon23Map.js';
import { echoes, fitsRoute, fragments } from '../src/story/finalePuzzles.js';
import { createExit } from '../src/story/art/wagon23Exit.js';

test('Wartungsplan: genau die ursprüngliche Lösung ist möglich, Karten erst nach dem Echo aktiv', () => {
  const route = [];
  for (const [section, correct] of [1, 5, 2].entries()) {
    assert.deepEqual(routeSpots(route, 0).map((spot) => spot.id), ['echo']);
    assert.deepEqual(routeSpots(route, echoes[section] - 1).map((spot) => spot.id), ['echo']);
    const clickable = routeSpots(route, echoes[section]);
    assert.equal(clickable.length, 7 - section);
    assert.ok(clickable.some((spot) => spot.id === 'echo'));
    assert.deepEqual(clickable.filter((spot) => spot.id !== 'echo' && fitsRoute(route, spot.id)).map((spot) => spot.id), [correct]);
    route.push(correct);
  }
  assert.deepEqual(route.map((id) => fragments[id].to), ['Brücke', 'Rad', 'Turm']);
});

test('Wartungsplan: sichtbare Schritte erscheinen einzeln, die späteren Anschlüsse bleiben unbekannt', () => {
  const renders = [];
  for (const pulses of [0, 1, 2]) {
    const labels = [], steps = [];
    const gradient = { addColorStop() {} };
    const ctx = new Proxy({ globalAlpha: 1 }, {
      get(target, key) {
        if (key === 'createLinearGradient') return () => gradient;
        if (key === 'fillText') return (s) => labels.push(s);
        if (key === 'arc') return (_x, _y, r) => { if (r === 12) steps.push(r); };
        return target[key] ?? (() => {});
      },
    });
    drawMap(ctx, [], pulses);
    renders.push({ labels, steps });
  }
  assert.deepEqual(renders.map((view) => view.steps.length), [0, 1, 2]);
  assert.ok(renders[0].labels.includes('Ticks Echo …'));
  assert.ok(renders[2].labels.includes('Echo gehört:'));
  assert.ok(renders[0].labels.filter((s) => s === '…').length >= 3);
});

test('Tick bleibt nach der Verabschiedung verschwunden, auch bei schnellen Textklicks', () => {
  const exit = createExit();
  exit.stage(6);
  exit.update(1.2);
  assert.equal(exit.vanished, false);
  exit.update(1.2);
  assert.equal(exit.vanished, true);
  exit.stage(7);
  assert.equal(exit.vanished, true);
  exit.stage(8);
  assert.equal(exit.vanished, true);
  const skipped = createExit();
  skipped.stage(6);
  skipped.update(0.1);
  skipped.stage(7);
  assert.equal(skipped.vanished, true);
  skipped.stage(8);
  assert.equal(skipped.vanished, true);
});
