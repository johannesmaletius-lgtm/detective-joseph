import {
  coasterHome, crossButton, dollRect, DOLLS, drawFlag, drawKnit, drawMenu, drawPlatform, drawReport, drawSheets, flameAt, heldWidth, gapRect, overSpike, placeAt, readButton, runButton, seatRect, sheetSpots, slipRect, socketSpots, stitchSpots, testSpots, tileHomes, wordHome,
} from './art/wagon24Views.js';
import {
  WALKERS, againButton, boardSpots, drawCabCut, drawDuo, drawLanternWalk, drawStation, goButton, leverSpots, showButton, walkerSpots,
} from './art/wagon24Tunnel.js';
import {
  COASTERS, DISHES, DUO, LAST_TICK, LOCO, REPORT, SHEET_START, SIGNS, TESTS, WORDS,
  canCook, canWalk, duoLever, flagPasses, flagShows, flagWanted, isCandle, knitState, menuFault, mirrored, platformState, reportFaults, walk,
} from './wagon24Puzzles.js';
import { FULL, carry, dragOver, handAt, pause, runTweens, tween } from './viewTools.js';

// Bedienung der Rätsel in Tür 24. Regeln: wagon24Puzzles.js, Zeichnungen: art/wagon24Views.js und art/wagon24Tunnel.js.
// Jede Funktion öffnet eine Nahansicht und liefert true, wenn das Rätsel gelöst ist (false = geschlossen).
// Angefangenes bleibt in story.pieces stehen.

export const VOICES = { bruno: '#ffd29a', barkeeper: '#f0c9a0', moll: '#e6d3f0', heizer: '#ffb08a', mira: '#ffd1dc', ilse: '#e2d2f2', conductor: '#a6f0b6' };
const tell = (story, who, line) => story.speak(line, { color: VOICES[who] });
const FULL_NAME = { Heizer: 'Der Heizer', Barkeeper: 'Der Barkeeper' };

// Einen Satz nur beim ersten Mal sagen
function once(state, key, say) {
  if ((state.said ??= {})[key]) return undefined;
  state.said[key] = true;
  return say();
}

// Nahansicht öffnen. Gelöst bleibt gelöst, auch wenn jemand sie während der Schlussbewegung schließt.
const open = (story, state, options) => story.view('picture', { ...FULL, state, ...options }).then((result) => result === true || state.solved === true);

// ============================================================================================
//  Bruno: das Festessen
// ============================================================================================
export function menuView(story) {
  const state = (story.pieces.menu ??= { plan: {} });
  Object.assign(state, { hand: null, time: 0, wrong: null });
  let from;

  const put = async (id, point, view) => {
    const target = point && flameAt(point, id);
    if (target && canCook(state.plan, id, target.flame, target.start)) state.plan[id] = target;
    else if (point && !target && overSpike(point, id)) state.plan[id] = 'spike';
    else if (!point || target) {
      if (from) state.plan[id] = from; // kein Platz: zurück, wo der Zettel war
      if (target) return story.sound('thud');
    }
    story.sound(state.plan[id] === 'spike' ? 'snap' : 'pickup');
    const fault = menuFault(state.plan);
    if (fault?.rule === 'open') return;
    if (!fault) {
      state.solved = true;
      story.sound('success');
      await story.wait(0.9);
      return view.close(true);
    }
    state.wrong = fault.id;
    story.sound('wrong');
    const { by, name } = DISHES[fault.id];
    await tell(story, 'bruno', {
      cancelled: `Halt! ${FULL_NAME[by] ?? by} sitzt noch im Zug. ${name} wird gekocht!`,
      gravy: 'Die Soße! Gleich nach der Gans, auf derselben Flamme. Sonst fehlt der Bratensaft.',
      pudding: 'Der Pudding muss abkühlen. Er muss vor allem anderen fertig sein.',
      chestnuts: 'Die Maronen kommen in den Rotkohl. So sind sie zu früh dran, oder zu spät.',
      hot: fault.id === 'wine' ? 'Der Glühwein kommt heiß auf den Tisch. Um 23:47, keine Minute früher.' : 'Die Klöße kommen heiß auf den Tisch. Um 23:47, keine Minute früher.',
    }[fault.rule]);
  };

  return open(story, state, {
    ...carry(state, {
      things: () => Object.keys(DISHES).reverse().map((id) => ({ id, ...slipRect(state.plan, id), quiet: true })),
      take: (id, spot) => {
        from = state.plan[id];
        delete state.plan[id];
        state.wrong = null;
        state.hand.dx *= heldWidth(id) / spot.w; // der Zettel wird beim Aufheben breiter
        story.sound('page');
      },
      put,
    }),
    draw: (ctx, view) => drawMenu(ctx, state, handAt(state, view.mouse)),
    update: (dt) => { state.time += dt; },
    help: 'Zettel auf eine Flamme ziehen  ·  Rechtsklick: zurück',
  });
}

// ============================================================================================
//  Oma Ilse: das Strickmuster
// ============================================================================================
export function knitView(story) {
  const state = (story.pieces.knit ??= { red: new Set(), crosses: new Set(), crossing: false });
  Object.assign(state, { drag: null, lastSpot: null, glow: 0, done: false });

  const mark = (i, view) => {
    const { on, kind } = state.drag;
    const other = kind === 'red' ? 'crosses' : 'red';
    if (on && state[other].has(i)) return;
    if (on === state[kind].has(i)) return;
    state[kind][on ? 'add' : 'delete'](i);
    story.sound('click');
    if (knitState(state.red).done) finish(view);
  };
  const finish = (view) => {
    state.drag = null;
    state.done = state.solved = true;
    pause(view, async () => {
      story.sound('success');
      await tween(state, 1.4, (u) => { state.glow = Math.max(0.01, u); });
      await story.wait(1.4);
      view.close(true);
    });
  };

  return open(story, state, {
    spots: () => (state.done ? [] : [...stitchSpots, crossButton]),
    draw: (ctx) => drawKnit(ctx, state),
    update: (dt, view) => {
      runTweens(state, dt);
      dragOver(state, view, ({ id }) => { if (typeof id === 'number') mark(id, view); });
    },
    onClick: ({ id }, view) => {
      if (id === 'cross') {
        state.crossing = !state.crossing;
        return story.sound('click');
      }
      const kind = state.crossing ? 'crosses' : 'red';
      state[state.crossing ? 'red' : 'crosses'].delete(id); // der erste Klick ersetzt, was da ist
      state.drag = { kind, on: !state[kind].has(id) };
      state.lastSpot = id;
      mark(id, view);
    },
    onRelease: () => { state.drag = null; },
    onRight: (spot) => {
      if (typeof spot?.id !== 'number') return false;
      state.red.delete(spot.id);
      if (!state.crosses.delete(spot.id)) state.crosses.add(spot.id);
      story.sound('click');
      return true;
    },
    help: 'Klicken oder ziehen: rote Masche  ·  Rechtsklick auf eine Masche: leer  ·  Rechtsklick daneben: zurück',
  });
}

// ============================================================================================
//  Der Barkeeper: der letzte Bericht
// ============================================================================================
export function reportView(story) {
  const state = (story.pieces.report ??= { gaps: REPORT.map(() => ({})), fixed: [], wrong: null, reading: null });
  state.hand = null;
  const isCoaster = (id) => id in COASTERS;
  const slot = (id) => state.gaps.findIndex((gap) => gap.word === id || gap.coaster === id);
  const rect = (id) => {
    const i = slot(id);
    if (i < 0) return isCoaster(id) ? coasterHome(id) : wordHome(id);
    return isCoaster(id) ? seatRect(i) : gapRect(i);
  };
  const things = () => [...Object.keys(COASTERS), ...WORDS].filter((id) => !state.fixed[slot(id)]).map((id) => ({ id, ...rect(id), quiet: true }));

  return open(story, state, {
    ...carry(state, {
      things,
      others: () => [readButton],
      take: (id) => {
        const i = slot(id);
        if (i >= 0) {
          delete state.gaps[i][isCoaster(id) ? 'coaster' : 'word'];
          if (state.wrong?.[i]) state.wrong[i][isCoaster(id) ? 'coaster' : 'word'] = false;
        }
        if (isCoaster(id)) state.reading = id;
        story.sound('page');
      },
      put: (id, point) => {
        if (!point) return;
        const kind = isCoaster(id) ? 'coaster' : 'word';
        const size = kind === 'coaster' ? coasterHome(id) : wordHome(id);
        const center = { x: point.x + size.w / 2, y: point.y + size.h / 2 };
        const i = REPORT.findIndex((_, k) => {
          const box = kind === 'coaster' ? seatRect(k) : gapRect(k);
          return !state.fixed[k] && Math.abs(center.x - box.x - box.w / 2) < box.w / 2 + 44 && Math.abs(center.y - box.y - box.h / 2) < 40;
        });
        if (i < 0) return;
        state.gaps[i][kind] = id;
        if (state.wrong?.[i]) state.wrong[i][kind] = false;
        story.sound(kind === 'coaster' ? 'toyClack' : 'pickup');
      },
      click: async (spot, view) => {
        if (!state.gaps.every((gap) => gap.word && gap.coaster)) return tell(story, 'barkeeper', 'Erst alle fünf Lücken. Zu jeder ein Wort und ein Deckel.');
        state.wrong = reportFaults(state.gaps);
        state.wrong.forEach((fault, i) => { state.fixed[i] = !fault.word && !fault.coaster; });
        if (state.fixed.every(Boolean)) {
          state.solved = true;
          story.sound('success');
          await story.wait(1.2);
          return view.close(true);
        }
        story.sound('wrong');
        const right = state.fixed.filter(Boolean).length;
        return tell(story, 'barkeeper', right ? 'Was rot umrandet ist, glaube ich Ihnen noch nicht. Der Rest steht.' : 'Das überzeugt mich noch nicht. Ich habe es rot umrandet.');
      },
    }),
    draw: (ctx, view) => drawReport(ctx, state, handAt(state, view.mouse)),
    update: (dt, view) => {
      const over = !state.hand && view.spotAt(view.mouse)?.id;
      if (isCoaster(over || '')) state.reading = over;
    },
    help: 'Wörter und Deckel in den Bericht ziehen  ·  Deckel anschauen: Maus darauf  ·  Rechtsklick: zurück',
  });
}

// ============================================================================================
//  Herr Moll: das letzte Blatt
// ============================================================================================
export function sheetsView(story) {
  const state = (story.pieces.sheets ??= { sheets: SHEET_START.map((way) => ({ ...way, on: false })) });
  Object.assign(state, { time: 0, glow: 0 });
  return open(story, state, {
    spots: () => (state.glow ? [] : sheetSpots),
    draw: (ctx) => drawSheets(ctx, state),
    update: (dt) => { state.time += dt; runTweens(state, dt); },
    onClick: async ({ id, k }, view) => {
      const sheet = state.sheets[k];
      if (id.startsWith('on')) sheet.on = !sheet.on;
      else if (id.startsWith('turn')) sheet.turn = (sheet.turn + 1) % 4;
      else Object.assign(sheet, { turn: (4 - sheet.turn) % 4, flip: !sheet.flip }); // links und rechts tauschen
      story.sound('page');
      if (!isCandle(state.sheets.map((s) => (s.on ? s : null)))) return;
      state.solved = true;
      story.sound('match');
      await tween(state, 1.6, (u) => { state.glow = Math.max(0.01, u); });
      await story.wait(1.6);
      view.close(true);
    },
    help: 'Blatt anklicken: auflegen oder wegnehmen  ·  Rechtsklick: zurück',
  });
}

// ============================================================================================
//  Der Heizer: die Warnfahne
// ============================================================================================
export function flagView(story) {
  const state = (story.pieces.flag ??= { slots: {}, test: 5, marks: [] });
  Object.assign(state, { hand: null, time: 0, flag: 0 });

  const run = async (view) => {
    if (Object.keys(state.slots).length < 3) return tell(story, 'heizer', 'Da fehlt noch ein Plättchen. Alle drei Plätze müssen voll sein.');
    state.marks = [];
    for (let i = 0; i < TESTS.length; i++) {
      state.test = i;
      story.sound('click');
      await story.wait(0.55);
      const wanted = flagWanted(TESTS[i]);
      state.marks[i] = flagShows(state.slots, TESTS[i]).z === wanted;
      if (state.marks[i]) continue;
      story.sound('wrong');
      return tell(story, 'heizer', wanted ? 'Halt! Hier sind sie sich nicht einig. Die Fahne müsste hoch.' : 'Halt! Hier sind sich alle drei einig. Die Fahne müsste unten bleiben.');
    }
    if (!flagPasses(state.slots)) return;
    state.solved = true;
    story.sound('success');
    await story.wait(1);
    view.close(true);
  };

  return open(story, state, {
    ...carry(state, {
      things: () => tileHomes,
      others: () => [...testSpots, runButton, ...socketSpots.filter((spot) => state.slots[spot.id])],
      take: () => story.sound('pickup'),
      put: (id, point) => {
        const socket = point && socketSpots.find((spot) => Math.abs(spot.x - point.x) < 120 && Math.abs(spot.y - point.y) < 64);
        if (!socket) return;
        state.slots[socket.id] = id;
        state.marks = [];
        story.sound('latch');
      },
      click: (spot, view) => {
        if (spot.id === 'run') return run(view);
        if (spot.i !== undefined) {
          state.test = spot.i;
          return story.sound('click');
        }
        // Plättchen wieder aus dem Steckplatz nehmen
        const { x, y } = view.mouse;
        state.hand = { id: state.slots[spot.id], dx: x - spot.x, dy: y - spot.y, px: x, py: y };
        delete state.slots[spot.id];
        state.marks = [];
        story.sound('pickup');
      },
    }),
    draw: (ctx, view) => drawFlag(ctx, state, handAt(state, view.mouse)),
    update: (dt) => {
      state.time += dt;
      const up = flagShows(state.slots, TESTS[state.test]).z ? 1 : 0;
      state.flag += (up - state.flag) * Math.min(1, dt * 9);
    },
    help: 'Plättchen in die drei Plätze ziehen  ·  Testbild anklicken: ausprobieren  ·  Rechtsklick: zurück',
  });
}

// ============================================================================================
//  Mira: der Bahnsteig
// ============================================================================================
export function platformView(story) {
  const state = (story.pieces.platform ??= { places: {} });
  Object.assign(state, { hand: null, time: 0, train: 0 });
  let from;
  const put = async (who, point, view) => {
    const place = point ? placeAt(point) : from;
    if (place !== undefined) {
      const there = DOLLS.find((other) => state.places[other] === place);
      if (there) {
        if (from === undefined) delete state.places[there];
        else state.places[there] = from;
      }
      state.places[who] = place;
    }
    story.sound('toyClack');
    if (place === 'train' && who !== 'papa') return once(state, 'train', () => tell(story, 'mira', 'Nein. Da fährt keiner weg. Da kommt einer an!'));
    if (who === 'papa' && typeof place === 'number') return once(state, 'papa', () => tell(story, 'mira', 'Papa stand schon mal am Bahnsteig. Dann ist einer zu viel. Wo gehört er diesmal hin?'));
    const now = platformState(state.places);
    if (now === 'clue') {
      story.sound('wrong');
      return tell(story, 'mira', 'Nein, so nicht. Lies noch mal, was ich geschrieben hab.');
    }
    if (now === 'papa') return tell(story, 'mira', 'Ja! Genau so stehen sie. Und Papa?');
    if (now !== 'ok') return;
    state.solved = true;
    story.sound('toyWhistle');
    await tween(state, 0.9, (u) => { state.train = Math.sin(u * Math.PI) * -22; });
    await story.wait(0.9);
    view.close(true);
  };
  return open(story, state, {
    ...carry(state, {
      things: () => DOLLS.map((who) => dollRect(state.places, who)),
      take: (who) => { from = state.places[who]; delete state.places[who]; story.sound('pickup'); },
      put,
    }),
    draw: (ctx, view) => drawPlatform(ctx, state, handAt(state, view.mouse)),
    update: (dt) => { state.time += dt; runTweens(state, dt); },
    help: 'Figuren aufstellen  ·  Rechtsklick: zurück',
  });
}

// ============================================================================================
//  Eine Laterne für sechs
// ============================================================================================
export function lanternView(story) {
  const fresh = () => ({ gate: new Set(), lantern: 'train', ticks: 0, shown: 0, chosen: [], walking: null, locked: false });
  const state = { time: 0, ...fresh() };

  const go = async (view) => {
    const group = [...state.chosen];
    if (!canWalk(state, group)) return;
    const next = walk(state, group), from = state.ticks;
    state.walking = { group, u: 0 };
    state.chosen = [];
    story.sound('footsteps');
    await tween(state, 0.9 + (next.ticks - from) * 0.16, (u) => {
      state.walking.u = u;
      const shown = from + (next.ticks - from) * u;
      if (Math.floor(shown) > Math.floor(state.shown)) story.sound('click');
      state.shown = shown;
    });
    Object.assign(state, next, { shown: next.ticks, walking: null });
    if (state.ticks > LAST_TICK) {
      state.locked = true;
      story.sound('lightsOff');
      await story.say('Dunkel. Bei fünfundzwanzig wird es nicht mehr hell. Noch einmal, alle zurück zum Zug.');
      Object.assign(state, fresh());
      return;
    }
    if (state.gate.size < WALKERS.length) return;
    state.locked = state.solved = true;
    story.sound('success');
    await story.wait(1.4);
    view.close(true);
  };

  return open(story, state, {
    spots: () => (state.walking || state.locked ? [] : [...walkerSpots(state.gate), ...(state.chosen.length ? [goButton] : []), ...(state.ticks ? [againButton] : [])]),
    draw: (ctx) => drawLanternWalk(ctx, state),
    update: (dt) => { state.time += dt; runTweens(state, dt); },
    onClick: ({ id }, view) => {
      if (id === 'go') return go(view);
      if (id === 'again') {
        story.sound('page');
        return void Object.assign(state, fresh());
      }
      if (state.gate.has(id) !== (state.lantern === 'gate')) {
        story.sound('thud');
        return once(state, 'dark', () => story.say('Dort ist gerade kein Licht. Ohne Laterne geht niemand.'));
      }
      story.sound('click');
      if (state.chosen.includes(id)) state.chosen = state.chosen.filter((who) => who !== id);
      else state.chosen = [...state.chosen.slice(-1), id];
    },
    help: 'Einen oder zwei anklicken, dann losgehen  ·  Die Zahl ist ihr Weg in Ticks  ·  Rechtsklick: zurück',
  });
}

// ============================================================================================
//  Zu zweit an der Weiche
// ============================================================================================
export function duoView(story) {
  const done = story.flags.duoRound ?? 0;
  const state = { time: 0, round: done, mine: [], his: [], board: [null, null, null, null], lever: null, pull: 0, raise: 0, shake: 0, cut: null, locked: true };
  const inLoco = () => state.round === DUO.length;
  const begin = async () => {
    Object.assign(state, { lever: null, pull: 0, raise: 0 });
    if (inLoco()) state.mine = LOCO.glasses;
    else Object.assign(state, DUO[state.round]);
    await tween(state, 0.7, (u) => { state.raise = u; });
    state.locked = false;
  };
  const headShake = () => tween(state, 0.9, (u) => { state.shake = Math.sin(u * Math.PI); });
  const pull = (i) => {
    Object.assign(state, { lever: i, locked: true });
    story.sound('lever');
    return tween(state, 0.35, (u) => { state.pull = u; });
  };

  const tryLever = async (i) => {
    await pull(i);
    if (duoLever(state.mine, mirrored(state.his)).lever !== i) {
      story.sound('wrong');
      await headShake();
      await tween(state, 0.35, (u) => { state.pull = 1 - u; });
      state.locked = false;
      return once(state, 'shake', () => story.say('Er schüttelt den Kopf. Falsche Leitung.'));
    }
    story.sound('unlock');
    await story.wait(0.5);
    state.round += 1;
    story.flags.duoRound = state.round;
    if (inLoco()) {
      await tween(state, 0.4, (u) => { state.raise = 1 - u; });
      state.cut = 0;
      await tween(state, 2.4, (u) => { state.cut = u; });
      state.cut = null;
    }
    await begin();
    if (inLoco()) await tell(story, 'conductor', 'Jetzt du für mich, Junge. Ich zeige dir, was meine Gläser zeigen. Du liest von deiner linken Seite.');
  };

  const showBoard = async (view) => {
    if (!state.board.every(Boolean)) return tell(story, 'conductor', 'Die Tafel ist noch nicht voll. Vier Gläser, vier Zeichen.');
    state.locked = true;
    await story.wait(0.4);
    if (state.board.join() !== mirrored(LOCO.glasses).join()) {
      story.sound('wrong');
      await headShake();
      state.locked = false;
      return tell(story, 'conductor', 'Er zieht den falschen Hebel. Er steht mir gegenüber. Was bei mir links ist, ist bei ihm …');
    }
    state.round += 1;
    state.solved = true;
    story.sound('unlock');
    await story.wait(1.1);
    view.close(true);
  };

  begin();
  return open(story, state, {
    spots: () => (state.locked || state.cut !== null ? [] : inLoco() ? [...boardSpots, showButton] : leverSpots),
    draw: (ctx) => {
      if (state.cut !== null) return drawCabCut(ctx, state.cut);
      // nach der vierten Lampe bleibt das Bild der Lok stehen
      drawDuo(ctx, state.round > DUO.length ? { ...state, round: DUO.length, all: true } : state);
    },
    update: (dt) => { state.time += dt; runTweens(state, dt); },
    onClick: ({ id, i }, view) => {
      if (id === 'show') return showBoard(view);
      if (!inLoco()) return tryLever(i);
      state.board[i] = SIGNS[(SIGNS.indexOf(state.board[i]) + 1) % SIGNS.length];
      story.sound('toyClack');
    },
    help: 'Tafel und Dienstbuch lesen, dann handeln  ·  Rechtsklick: zurück',
  });
}

// ============================================================================================
//  Der Bahnhof um 23:46 (ohne Rätsel)
// ============================================================================================
// lines: [[Fenster, Satz], …] – erst gehen die Fenster an, dann sagt Joseph etwas dazu
export async function stationView(story, lines) {
  const state = { time: 0, on: [], lit: [], minute: 46 };
  let showing = true;
  const closed = story.view('picture', {
    ...FULL, state, spots: [], help: '',
    draw: (ctx) => drawStation(ctx, state),
    update: (dt) => {
      state.time += dt;
      for (const i of state.on) state.lit[i] = Math.min(1, (state.lit[i] ?? 0) + dt * 2);
    },
    onMiss: () => story.game.speech.skip(),
  }).then(() => { showing = false; });
  await story.wait(1);
  for (const [windows, line] of lines) {
    for (const i of windows) {
      if (!showing) break;
      state.on.push(i);
      story.tone([523, 587, 659, 784, 880, 1047][i], { duration: 0.9, type: 'sine', gain: 0.03 });
      await story.wait(0.5);
    }
    if (showing && line) await story.say(line);
  }
  await story.wait(showing ? 0.8 : 0);
  if (showing) story.game.views.picture.close(true);
  await closed;
}
