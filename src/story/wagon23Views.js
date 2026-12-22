import { touch } from '../core/touch.js';
import {
  HAND_END, SHOE_SPOT, axlePoint, axleSpots, chalkSpot, crankSpot, drawBridge, drawGears, drawHand, drawLamps, drawShoe, drawStroke, drawTrail,
  drawTurntable, hubTarget, lampSpots, plankSpots, platePoint, plateSpots, prepareHand, slotPoint, strokeAgain, strokePoint, trackSpots, traySpots,
  turntableAgain,
} from './art/wagon23Views.js';
import {
  BRIDGES, BRIDGE_START, FIGURES, FREE_AXLES, FUSE, LAMP_START, TRACK_START, TRAILS,
  bridgeDone, canPark, canSlide, gateTurns, gearFits, isStuck, isTraced, lampsRight, litCount, pressLamp, tracksRight, treadOn, tryStep,
} from './wagon23Puzzles.js';

// Bedienung der Nahansichten im Wartungsgang. Jede Funktion öffnet ihr Rätsel und liefert true, wenn es
// gelöst ist (false = geschlossen). Angefangenes bleibt in story.pieces stehen.

const clamp = (v) => Math.max(0, Math.min(1, v));
const ease = (v) => v * v * (3 - 2 * v);

// Kleine Bewegungen: await tween(state, 0.4, (u) => { … u: 0 … 1 … }); braucht state.tweens und runTweens in update
function tween(state, seconds, move) {
  return new Promise((resolve) => (state.tweens ??= []).push({ age: 0, seconds, move, resolve }));
}
function runTweens(state, dt) {
  for (const t of state.tweens ?? []) {
    t.age += dt;
    t.move(ease(clamp(t.age / t.seconds)));
  }
  const over = (state.tweens ?? []).filter((t) => t.age >= t.seconds);
  if (over.length) state.tweens = state.tweens.filter((t) => t.age < t.seconds);
  for (const t of over) t.resolve();
}

const FULL = { opaque: true, backdrop: 1, staysInDark: true };

// Ziehen über mehrere Stellen: solange gedrückt ist, zählt jede neue Stelle unter der Maus wie ein Klick
function dragOver(state, view, touch) {
  if (!state.drag || view.running) return;
  const spot = view.spotAt(view.mouse);
  if (!spot || spot.id === state.lastSpot) return;
  state.lastSpot = spot.id;
  touch(spot, view);
}

// Etwas sagen, ohne dass Klicks inzwischen weiterspielen
async function pause(view, work) {
  view.running = true;
  try {
    await work();
  } finally {
    view.running = false;
  }
}

// ============================================================================================
//  1. Die Spuren
// ============================================================================================
const SLIPS = {
  tick: { 1: 'Die Platte kippt! So ist er nicht gegangen.', 3: 'Links, rechts … und dann? Er bleibt doch dauernd stehen und schaut auf seine Uhr.' },
  other: { 1: 'Die Platte kippt. Hier ist niemand zurückgekommen.', 3: 'Wer jede Runde hier hinüber muss, muss auch wieder zurück.' },
};

export function trailView(story, key) {
  const trail = TRAILS[key], shore = { x: key === 'tick' ? 640 : 372, y: 652 };
  const slips = (story.pieces.slips ??= { tick: 0, other: 0 });
  const state = { key, path: [], time: 0, sink: null, feet: { ...shore }, drag: false, lastSpot: null };

  const step = ({ cell }, view) => {
    const result = tryStep(trail, state.path, cell);
    if (!result) return;
    if (result === 'back') {
      state.path.pop();
      story.sound('footsteps');
      return;
    }
    if (result === 'step') {
      state.path.push(cell);
      story.sound('stomp');
      if (cell.r === 0) return pause(view, async () => {
        state.drag = false;
        await story.wait(0.7);
        view.close(true);
      });
      return;
    }
    state.drag = false;
    state.sink = { ...cell, age: 0 };
    story.sound('water');
    const line = SLIPS[key][++slips[key]];
    return pause(view, async () => {
      await story.wait(0.65);
      state.path = [];
      if (line) await story.say(line);
      else await story.wait(0.2);
      state.sink = null;
    });
  };

  return story.view('picture', {
    ...FULL, state,
    spots: plateSpots(key),
    draw: (ctx) => drawTrail(ctx, state),
    update: (dt, view) => {
      state.time += dt;
      if (state.sink) state.sink.age += dt;
      const at = state.sink ?? state.path.at(-1), goal = at ? platePoint(key, at) : shore;
      const pull = 1 - Math.exp(-dt * 16);
      state.feet.x += (goal.x - state.feet.x) * pull;
      state.feet.y += (goal.y - state.feet.y) * pull;
      dragOver(state, view, step);
    },
    onClick: (spot, view) => {
      state.drag = true;
      state.lastSpot = spot.id;
      return step(spot, view);
    },
    onRelease: () => { state.drag = false; },
    help: 'Platte für Platte antippen oder ziehen, unten geht es los  ·  Rechtsklick: zurück',
  });
}

export function shoeView(story) {
  const state = { foot: 0 };
  return story.view('picture', {
    ...FULL, state,
    spots: () => (state.foot === 0 ? [SHOE_SPOT] : []),
    draw: (ctx) => drawShoe(ctx, state),
    update: (dt) => runTweens(state, dt),
    onClick: async (spot, view) => {
      await tween(state, 0.55, (u) => { state.foot = Math.max(0.001, u); });
      story.sound('thud');
      await story.wait(0.7);
      await tween(state, 0.8, (u) => { state.foot = 1 + u; });
      await story.wait(1.1);
      view.close(true);
    },
    help: 'Klicken: den Fuß daneben setzen',
  });
}

// ============================================================================================
//  2. Das Rillenschloss
// ============================================================================================
const TRACED = [
  'Das ist das Haus vom Nikolaus! Das habe ich mal jemandem beigebracht. Einer Kleinen. Wem nur?',
  'Und nebenan vom Weihnachtsmann. Sie hat so gelacht.',
  'Ein Weihnachtsbaum. Und er geht nur auf, wenn man in der Mitte anfängt.',
];

export function strokeView(story) {
  const state = (story.pieces.stroke ??= { level: 0, trail: [], time: 0, done: 0, drag: false, stuckSaid: false });
  state.drag = false;

  const slide = (spot, view) => {
    const figure = FIGURES[state.level], { trail } = state;
    if (spot.id === trail.at(-1)) return;
    if (canSlide(figure, trail, spot.id)) {
      trail.push(spot.id);
      story.sound('click');
      if (isTraced(figure, trail)) return pause(view, () => finish(view));
      if (isStuck(figure, trail)) {
        state.drag = false;
        story.sound('wrong');
        if (!state.stuckSaid) {
          state.stuckSaid = true;
          return pause(view, () => story.say('Festgefahren. Eine Rille fehlt noch. Vielleicht muss ich woanders anfangen.'));
        }
      }
    } else if (spot.id === trail.at(-2)) trail.pop();
  };

  const finish = async (view) => {
    state.drag = false;
    story.sound('unlock');
    await tween(state, 1.1, (u) => { state.done = u; });
    await story.say(TRACED[state.level]);
    if (state.level === FIGURES.length - 1) return view.close(true);
    story.sound('rotate');
    state.level += 1;
    state.trail = [];
    state.done = 0;
  };

  return story.view('picture', {
    ...FULL, state,
    spots: () => [...Object.keys(FIGURES[state.level].points).map((id) => {
      const p = strokePoint(FIGURES[state.level], id);
      return { id, cx: p.x, cy: p.y, r: 36, quiet: state.trail.length > 0 };
    }), strokeAgain],
    draw: (ctx) => drawStroke(ctx, state),
    update: (dt, view) => {
      state.time += dt;
      runTweens(state, dt);
      dragOver(state, view, (spot) => (spot.id === 'again' ? undefined : slide(spot, view)));
    },
    onClick: (spot, view) => {
      if (spot.id === 'again') {
        state.trail = [];
        story.sound('rotate');
        return;
      }
      state.drag = true;
      state.lastSpot = spot.id;
      return slide(spot, view);
    },
    onRelease: () => { state.drag = false; },
    help: 'Jede Rille genau einmal: Punkt für Punkt antippen oder ziehen  ·  Rechtsklick: zurück',
  });
}

// ============================================================================================
//  3. Die Lampentafel
// ============================================================================================
export function lampView(story) {
  const state = (story.pieces.lamps ??= { lamps: [...LAMP_START], blown: 0, done: 0, said: false });
  return story.view('picture', {
    ...FULL, state,
    spots: lampSpots,
    draw: (ctx) => drawLamps(ctx, state),
    update: (dt) => runTweens(state, dt),
    onClick: async (spot, view) => {
      state.lamps = pressLamp(state.lamps, spot.id);
      story.sound('click');
      if (litCount(state.lamps) > FUSE) {
        story.sound('snap');
        await tween(state, 1.1, (u) => { state.blown = Math.max(0.001, u); });
        state.lamps = [...LAMP_START];
        state.blown = 0;
        if (!state.said) {
          state.said = true;
          await story.say('Neun Lampen, das war eine zu viel. Die Sicherung ist wieder drin, alles auf Anfang.');
        }
        return;
      }
      if (!lampsRight(state.lamps)) return;
      story.sound('power');
      await tween(state, 1.4, (u) => { state.done = u; });
      view.close(true);
    },
    help: 'Eine Lampe antippen kippt auch die Nachbarn  ·  Rechtsklick: zurück',
  });
}

// ============================================================================================
//  4. Die morschen Bohlen
// ============================================================================================
function newBridge(number) {
  const bridge = BRIDGES[number % BRIDGES.length], open = new Set();
  treadOn(bridge, open, BRIDGE_START);
  return { number, bridge, open, marks: new Set(), broken: new Set(), chalk: false, shake: 0 };
}

export function bridgeView(story) {
  const state = (story.pieces.bridge ??= newBridge(0));
  const mark = (id) => {
    if (state.open.has(id) || state.broken.has(id)) return;
    if (!state.marks.delete(id)) state.marks.add(id);
    story.sound('crayon');
  };
  return story.view('picture', {
    ...FULL, state,
    spots: [...plankSpots, chalkSpot],
    draw: (ctx) => drawBridge(ctx, state),
    update: (dt) => { state.shake = Math.max(0, state.shake - dt * 2); },
    onRight: (spot) => {
      if (typeof spot?.id !== 'number') return false;
      mark(spot.id);
      return true;
    },
    onClick: async ({ id }, view) => {
      if (id === 'chalk') { state.chalk = !state.chalk; return; }
      if (state.chalk) return mark(id);
      if (state.open.has(id) || state.broken.has(id) || state.marks.has(id)) return;
      if (state.bridge.includes(id)) {
        state.broken.add(id);
        state.shake = 1;
        story.sound('snap');
        if (state.broken.size === 1) await story.say('Knack! Gerade noch zurückgezogen. Raten ist hier keine gute Idee.');
        if (state.broken.size < 3) return;
        await story.say('Der Steg gibt nach! Zurück, nebenan liegt noch einer.');
        Object.assign(state, newBridge(state.number + 1));
        return;
      }
      treadOn(state.bridge, state.open, id);
      story.sound('stomp');
      if (!bridgeDone(state.bridge, state.open)) return;
      await story.wait(0.5);
      story.sound('success');
      await story.wait(0.8);
      view.close(true);
    },
    help: touch.active ? 'Tippen: Bohle betreten  ·  ✕: zurück' : 'Klicken: Bohle betreten  ·  Rechtsklick: Kreidekreuz auf eine morsche Bohle  ·  Esc: zurück',
  });
}

// ============================================================================================
//  5. Die Drehscheibe
// ============================================================================================
const REFUSED = {
  full: 'Auf dem Gleis ist kein Platz mehr.',
  heavy: 'Die Schiene hat einen Riss. Dafür ist der Wagen zu schwer.',
};

export function turntableView(story) {
  const fresh = () => ({ tracks: { ...TRACK_START }, disc: 0, load: null });
  const state = (story.pieces.turntable ??= fresh());

  // Die Scheibe dreht sich auf kürzestem Weg, bis ihr Gleis zum Gleis draußen passt (halbe Drehung ist egal)
  const turnTo = async (track) => {
    const start = state.disc, half = Math.PI;
    const way = ((hubTarget(track) - start + half / 2) % half + half) % half - half / 2;
    if (Math.abs(way) < 0.01) return;
    story.sound('rotate');
    const facing = state.load?.angle;
    await tween(state, 0.25 + Math.abs(way) * 0.28, (u) => {
      state.disc = start + way * u;
      if (state.load) state.load.angle = facing + way * u;
    });
  };
  const roll = async (to) => {
    const { x, y } = state.load;
    story.sound('footsteps');
    await tween(state, 0.42, (u) => {
      state.load.x = x + (to.x - x) * u;
      state.load.y = y + (to.y - y) * u;
    });
  };

  return story.view('picture', {
    ...FULL, state,
    spots: [...trackSpots, turntableAgain],
    draw: (ctx, view) => {
      const spot = view.running ? null : view.spotAt(view.mouse);
      drawTurntable(ctx, state, spot && spot.id !== 'again' && (state.load || state.tracks[spot.id]) ? spot.id : null);
    },
    update: (dt) => runTweens(state, dt),
    onClick: async ({ id }, view) => {
      if (id === 'again') { Object.assign(state, fresh()); return story.sound('rotate'); }
      if (!state.load) {
        const cars = state.tracks[id];
        if (!cars) return;
        await turnTo(id);
        const from = slotPoint(id, cars.length - 1), hub = slotPoint(id, 1);
        state.tracks[id] = cars.slice(0, -1);
        state.load = { car: cars.at(-1), ...from };
        await roll({ x: hub.x - Math.cos(hub.angle) * 166, y: hub.y - Math.sin(hub.angle) * 166 });
        return;
      }
      const answer = canPark(state.tracks, id, state.load.car);
      if (answer !== 'ok') {
        story.sound('wrong');
        return story.say(REFUSED[answer]);
      }
      await turnTo(id);
      // Ein Wagen rollt bis ans Ende, ein zweiter bleibt vorne stehen
      await roll(slotPoint(id, state.tracks[id].length));
      state.tracks[id] += state.load.car;
      state.load = null;
      story.sound('thud');
      if (tracksRight(state.tracks)) {
        await story.wait(0.4);
        story.sound('success');
        await story.wait(0.9);
        view.close(true);
      } else if (state.tracks[12] === 'D' && !state.sortedSaid) {
        state.sortedSaid = true;
        await story.say('Gleis zwölf stimmt. Aber Stein und Kohle müssen noch auf ihre Gleise, sonst klemmt die Weiche.');
      }
    },
    help: 'Klicken: den vordersten Wagen holen, dann ein Gleis wählen  ·  Rechtsklick: zurück',
  });
}

// ============================================================================================
//  6. Das Torgetriebe
// ============================================================================================
export function gearView(story, hasTick) {
  const state = (story.pieces.gears ??= { placed: {}, hand: null, turn: 0, picked: null });
  Object.assign(state, { hasTick, hand: null, picked: null });

  const put = (axle) => {
    const gear = state.hand;
    delete state.placed[axle];
    state.hand = null;
    if (!gearFits(state.placed, axle, gear)) {
      story.sound('thud');
      if (state.tightSaid) return;
      state.tightSaid = true;
      return story.say('Kein Platz. Die Zähne stoßen aneinander.');
    }
    state.placed[axle] = gear;
    story.sound('toyClack');
  };

  return story.view('picture', {
    ...FULL, state,
    spots: [...axleSpots, ...traySpots, crankSpot],
    draw: (ctx, view) => drawGears(ctx, state, view.mouse),
    update: (dt) => runTweens(state, dt),
    onClick: async ({ id }, view) => {
      if (id === 'turn') return crank(view);
      const axle = FREE_AXLES.includes(id);
      if (state.hand) {
        if (axle) return put(id);
        state.hand = null;
        return;
      }
      if (axle && state.placed[id]) {
        state.hand = state.placed[id];
        delete state.placed[id];
      } else if (!axle && !Object.values(state.placed).includes(id) && (id !== 'tick' || state.hasTick)) state.hand = id;
      if (state.hand) {
        state.picked = id;
        story.sound('pickup');
      }
    },
    onMiss: () => { state.hand = null; },
    // Ziehen: Loslassen auf einer Achse setzt das Rad ein. Ein kurzer Klick lässt es in der Hand.
    onRelease: (spot, view, point) => {
      const { picked } = state;
      state.picked = null;
      if (!state.hand || !picked) return;
      const near = spot ?? axleSpots.find((s) => Math.hypot(axlePoint(s.id).x - point.x, axlePoint(s.id).y - point.y) < 60);
      if (near && near.id !== picked && FREE_AXLES.includes(near.id)) return put(near.id);
    },
    help: 'Rad nehmen und auf eine Achse setzen, dann kurbeln  ·  Rechtsklick: zurück',
  });

  async function crank(view) {
    state.hand = null;
    const start = state.turn;
    if (!gateTurns(state.placed)) {
      story.sound('chain');
      await tween(state, 1.3, (u) => { state.turn = start + u; });
      story.sound('wrong');
      if (!state.idleSaid) {
        state.idleSaid = true;
        await story.say('Die Kurbel läuft, aber beim Riegel kommt nichts an. Es greift nur, was genau Zahn an Zahn sitzt.');
      }
      return;
    }
    story.sound('chain');
    await tween(state, 3.4, (u) => { state.turn = start + u * 4; state.slide = u; });
    story.sound('unlock');
    await story.wait(0.7);
    view.close(true);
  }
}

// ============================================================================================
//  7. Die Hand
// ============================================================================================
export async function handView(story) {
  await prepareHand().catch(() => {});
  const state = { x: 250, tickX: 132, step: 0, tickStep: 3, walking: false, apart: false, held: false, time: 0, waited: 0 };
  let shown = false;
  return story.view('picture', {
    ...FULL, state,
    spots: [],
    draw: (ctx) => drawHand(ctx, state),
    update: (dt, view) => {
      if (!shown) {
        shown = true;
        story.fadeIn(0.8);
      }
      state.time += dt;
      runTweens(state, dt);
      state.walking = state.held && !state.apart && state.x < HAND_END;
      if (state.walking) {
        state.x = Math.min(HAND_END, state.x + dt * 118);
        state.tickX = state.x - 118;
        state.step += dt * 9;
        state.tickStep += dt * 9;
      }
      if (state.x >= HAND_END && !state.apart) {
        state.waited += dt;
        view.help = state.waited > 1.2 ? 'Loslassen' : '';
        if (state.waited > 1.2 && !state.said) {
          state.said = true;
          story.say('Weiter geht es nur allein.');
        }
        if (!state.held) letGo(view);
      }
    },
    onMiss: () => { state.held = true; },
    onRelease: () => { state.held = false; },
    help: 'Gedrückt halten: Herrn Tick an der Hand führen',
  });

  function letGo(view) {
    state.apart = true;
    view.help = '';
    const start = state.tickX;
    tween(state, 4.6, (u) => {
      state.tickX = start + (1140 - start) * u;
      state.tickStep = 3 + u * 34;
    }).then(async () => {
      await story.fadeOut(0.8);
      view.close(true);
    });
  }
}
