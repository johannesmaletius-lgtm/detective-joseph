import test from 'node:test';
import assert from 'node:assert/strict';
globalThis.location = { search: '?test', hostname: 'localhost' };
const { capture24, hydrate24, save24, restore24 } = await import('../src/story/wagon24Progress.js');
const { walk, canWalk, LAST_TICK } = await import('../src/story/wagon24Puzzles.js');

test('checkpoint preserves all eight puzzle types without transient animation state', () => {
  const pieces = {
    menu: { plan: { goose: { flame: 1, start: 0 }, trout: 'spike' }, hand: { id: 'goose' } },
    knit: { red: new Set([1, 4, 33]), crosses: new Set([2, 6]), crossing: true, drag: {} },
    report: { gaps: [{ word: 'Jahre', coaster: 'clock' }, {}], fixed: [true], wrong: [], reading: 'clock' },
    sheets: { sheets: [{ turn: 1, flip: true, on: true }] },
    flag: { slots: { x: 'one' }, test: 2, marks: [true, false] },
    platform: { places: { mama: 0, papa: 'train' }, said: { papa: true } },
    lantern: { gate: new Set(['mira', 'bruno']), lantern: 'gate', ticks: 4, history: [{ gate: [], lantern: 'train', ticks: 0 }], walking: { u: 0.3 } },
    duo: { board: ['tower', null, 'lantern', 'bell'], tweens: [{ resolve() {} }] },
  };
  const saved = JSON.parse(JSON.stringify(capture24(pieces)));
  assert.equal(Object.keys(saved).length, 8);
  assert.equal(saved.menu.hand, undefined);
  assert.equal(saved.knit.drag, undefined);
  assert.equal(saved.lantern.walking, undefined);
  assert.equal(saved.duo.tweens, undefined);
  const loaded = hydrate24(saved);
  assert.deepEqual(loaded.knit.red, pieces.knit.red);
  assert.deepEqual(loaded.knit.crosses, pieces.knit.crosses);
  assert.deepEqual(loaded.lantern.gate, pieces.lantern.gate);
  assert.deepEqual(capture24(loaded), saved);
  loaded.menu.plan.goose.start = 7;
  assert.equal(saved.menu.plan.goose.start, 0);
});

test('older checkpoints restore without altering solved milestones', () => {
  const story = { flags: { helped: ['bruno'], duoRound: 2 }, pieces: { old: true } };
  restore24(story);
  assert.deepEqual(story.pieces, {});
  assert.deepEqual(story.flags.helped, ['bruno']);
  assert.equal(story.flags.duoRound, 2);
});

test('save24 stores stable progress and preserves inventory, notes and flag milestones', () => {
  let payload = null;
  globalThis.sessionStorage = { setItem(_, value) { payload = JSON.parse(value); } };
  const story = {
    door: 24, flags: { capOn: true, helped: ['ilse'], duoRound: 2 },
    pieces: { knit: { red: new Set([1, 2]), crosses: new Set(), solved: true }, lantern: { gate: new Set(['mira']), lantern: 'gate', ticks: 1, history: [] } },
    game: { account: { name: 'Local test' }, inventory: { items: ['punch'] }, notebook: { entries: [{ lap: 1, text: 'Notiz', carried: false }] } },
  };
  save24(story);
  assert.equal(payload.door, 24);
  assert.deepEqual(payload.items, ['punch']);
  assert.deepEqual(payload.notes, [{ lap: 1, text: 'Notiz' }]);
  assert.equal(payload.flags.puzzles24.knit.solved, true);
  assert.deepEqual(payload.flags.helped, ['ilse']);
  assert.deepEqual(payload.flags.puzzles24.lantern.gate, ['mira']);
});
test('lantern travel is reversible without adding ticks or losing the previous crossing', () => {
  let state = { gate: new Set(), lantern: 'train', ticks: 0 };
  const sequence = [['mira','barkeeper'],['mira'],['heizer','ilse'],['barkeeper'],['mira','barkeeper'],['mira'],['moll','bruno'],['barkeeper'],['mira','barkeeper']];
  const history=[];
  for(const group of sequence) {
    assert.ok(canWalk(state,group));
    history.push({gate:[...state.gate],lantern:state.lantern,ticks:state.ticks});
    state=walk(state,group);
  }
  assert.equal(state.ticks, LAST_TICK);
  assert.equal(state.gate.size,6);
  const saved = capture24({ lantern: {...state,history} });
  const hydrated = hydrate24(saved).lantern;
  const previous = hydrated.history.pop();
  assert.equal(previous.ticks,22);
  assert.equal(previous.lantern,'train');
  assert.equal(previous.gate.length,4);
  const replay=walk({...previous,gate:new Set(previous.gate)},sequence.at(-1));
  assert.equal(replay.gate.size,6);
  assert.equal(replay.ticks,LAST_TICK);
});
