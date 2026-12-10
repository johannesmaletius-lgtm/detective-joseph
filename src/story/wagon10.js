import {
  FUSES, FUSE_HOMES, FUSE_ORDER, FUSE_SLOTS, RECORDER_SPOTS, SPEEDS, drawCabinet, drawFuse, drawFuseBox, drawPower,
  drawRecorder, drawTapeShelf, prepareArt, roman, tapeSpots,
} from './art/wagon10.js';
import { FILM_CUES, FILM_LENGTH, drawFilm } from './art/wagon10Film.js';
import {
  CW_CELLS, CW_SOLUTION, CW_WORDS, activeWord, crosswordSpots, cwCellRect, cwFull, cwKeyWord, cwSolved, drawCrossword, drawDeskPaper,
  drawShelfChain, prepareCrossword,
} from './art/wagon10Crossword.js';
import { LETTERS, finishWagon, hintFor, inTunnel, skipIntro, tryCode, tunnels, waitForTunnel, wagonIntro } from './wagonCommon.js';
import { PixelLayer } from '../effects/pixelLayer.js';
import * as hitSpark from '../effects/pixelfx/fx/impacts/hit-spark.js';
import * as collectBurst from '../effects/pixelfx/fx/pickups/collect-burst.js';
import * as fuseSmoke from '../effects/pixelfx/fx/detective/fuse-smoke.js';

// ============================================================================================
//  WAGEN 10 – Der Lautsprecherwagen (der Schaffner nur als Stimme)
// ============================================================================================
//
// Von hier aus spricht der Schaffner. Hier liegen die Tonbänder aller Runden.
//
// DIE RÄTSEL
//   1. Kein Strom: Die fünf Sicherungen liegen lose daneben. Nur die Schilder am dünnsten (1 mm²) und
//      am dicksten Kabel (6 mm²) sind lesbar, der Zettel nennt nur 1 → 6 A und 1,5 → 10 A. Die drei
//      abgegriffenen Kabel nach Dicke ordnen (1 → 6 A, 1,5 → 10 A, 2,5 → 16 A, 4 → 20 A, 6 → 25 A).
//   2. Das Regal ist mit einer Kette und einem Buchstabenschloss gesichert. Auf dem Tisch beim Mikrofon liegt das
//      Weihnachtskreuzworträtsel aus der Zeitungsbeilage (art/wagon10Crossword.js), am Rand die Notiz des Sprechers:
//      „Kennwort fürs Bandarchiv = Kästchen 1 bis 5!“ Tannenbaum, Lichterkette, Schnee, Wolle, Krippenspiel,
//      Geschenkpapier, Schleife, Stern, Eis → SPULE.
//   2b. Das Tonband der Runde, in der Herr K. verschwand: 108 (Filmrand im Bordkino). Das Archiv ist
//      römisch beschriftet (wie die Fächer im Postwagen): CVIII – daneben stehen CIII und CVII.
//   3. Tonbandgerät: Auf der Hülle: „Ruf K. – doppelt so schnell aufgenommen. Nachsatz wie immer.“
//      Schild am Gerät: „Durchsagen stets mit 9½ cm/s aufnehmen“. Also vorwärts bei 19:
//      „Fahrgast K., bitte zum Tunnel …“ – am Ende Gebrabbel „… nerednA eid eiw …“ (rückwärts; die Elf
//      hört man erst, wenn der Nachsatz richtig läuft). Der Nachsatz wurde normal aufgenommen:
//      rückwärts bei 9½ → „… wie die anderen. Elf ist der Nächste.“
//   4. Schrank unter dem Mischpult (Regler je Wagen 1–24): Vorhängeschloss mit zwei Ziffern → 11.
//
// ANIMATIONEN (animations-toolkit)
//   - Beim Betreten: kurze Zwischensequenz im Lemo-Opuscar-Stil „Oscilloscope Math“ (art/wagon10Film.js):
//     die Durchsage des Schaffners als Leuchtstrahl, STOP, der Strahl formt sich zum Totenkopf, Bild aus.
//   - pixelfx (src/effects/pixelfx): Funken am leeren Sicherungskasten, Kurzschluss mit Rauch bei falsch
//     gesetzten Sicherungen, Funken beim Einrasten, Glitzern beim Herausziehen des Tonbands, Funken am
//     Türschalter. Dazu flackert das Licht, wenn Strom kommt und wenn der Schaffner live spricht.

const CABINET_CODE = '11';
const CALL_SPEED = 2;  // 19 cm/s – der Ruf: doppelt so schnell wie Durchsagen sonst
const CODA_SPEED = 1;  // 9½ cm/s – der Nachsatz: „wie immer“

// Pixel-Effekte in den Nahansichten (Funken, Rauch, Glitzern). Die im Abteil laufen über die ambience der Szene.
const pixels = new PixelLayer();
const SPARK_PALETTE = ['#2a1206', '#8a3a10', '#e0791c', '#ffb43a', '#ffe48a', '#fff6c8', '#ffffff'];
const BLUE_PALETTE = ['#10243a', '#1f5a8a', '#3aa0e0', '#8fd8ff', '#d8f4ff', '#f4fcff', '#ffffff'];
const GLINT_PALETTE = ['#2a1d08', '#7a5a1c', '#c99a3a', '#f2cf72', '#fff0b8', '#fffbe8', '#ffffff'];
const FUSE_BOX = { x: 148, y: 300 };   // Sicherungskasten im Abteil
const CABINET = { x: 1136, y: 600 };   // Schrank unter dem Mischpult
const DOOR_LOCK = { x: 700, y: 270 };  // Türschloss
let fuseLast = null; // welche Sicherung zuletzt wo saß (für den Funken beim Einrasten)
const sceneFx = (story, module, options) => story.scene?.ambience?.pixels?.spawn(module, { scale: 2, seed: Math.floor(Math.random() * 1e6), ...options });

export const wagon10 = {
  flags: {},
  startItems: ['flashlight'],
  recap: [
    'In jedem Tunnel springt alles zurück – nur was ich bei mir trage, bleibt. Jede Runde verschwindet ein Fahrgast.',
    'Herr K. ist in Runde 108 im Tunnel verschwunden. Er ging freiwillig, als der Schaffner ihn über den Lautsprecher rief.',
    'Der Film im Bordkino zeigt eine Gestalt mit meiner Mütze, die Herrn K. in den Tunnel führt.',
    'Spiegelwagen: Im Spiegel stand für einen Augenblick jemand hinter mir. Es gibt zwei von mir.',
  ],

  async setup(story) {
    await prepareArt();
    prepareCrossword();
    warmUpEffects();
    const f = story.flags;
    f.recorder ??= { speed: 0, direction: 'forward', playing: false, loaded: false, power: false };
    f.crossword ??= {};
    story.scene.paintSpot('lights', (ctx) => {
      drawPower(ctx, f.power, story.motion.time);
      drawDeskPaper(ctx);
      if (!f.archiveOpen) drawShelfChain(ctx);
      if (f.cabinetOpen) drawCabinet(ctx, f.doorOpen);
    });
  },

  async intro(story) {
    await playFilm(story);
    await wagonIntro(story, {
      number: 10,
      title: 'Der Lautsprecherwagen',
      lines: [
        'Lautsprecher. Mikrofon. Tonbänder.',
        'Von hier aus spricht er also – der Schaffner.',
        'Wenn er Herrn K. gerufen hat, dann gibt es davon vielleicht eine Aufnahme.',
      ],
    });
  },

  skipIntro: (story) => skipIntro(story),

  hotspots: {
    fuses: {
      look: (story) => story.say(story.flags.power ? 'Alle fünf Sicherungen sitzen. Strom ist da.' : 'Der Sicherungskasten ist offen. Fünf leere Fassungen, die Sicherungen liegen lose daneben.'),
      use: (story) => fuseBox(story),
    },
    tapes: {
      look: (story) => story.say(story.flags.archiveOpen
        ? 'Ein Regal voller Tonbänder. Auf jeder Hülle steht eine Runde – in römischen Zahlen.'
        : 'Ein Regal voller Tonbänder. Davor eine Kette mit einem Schloss – fünf Buchstabenrädchen.'),
      use: (story) => (story.flags.archiveOpen ? tapeShelf(story) : openArchive(story)),
    },
    crossword: {
      look: 'Ein Kreuzworträtsel aus einer Zeitungsbeilage. Daneben ein Bleistift.',
      use: (story) => crossword(story),
    },
    boxes: { look: 'Kisten mit Ersatzröhren und Kabeln.' },
    recorder: {
      look: (story) => story.say(story.flags.power ? 'Ein großes Tonbandgerät. Die Lämpchen leuchten.' : 'Ein großes Tonbandgerät. Ohne Strom tut es nichts.'),
      use: (story) => recorder(story),
      items: { tape108: (story) => loadTape(story) },
    },
    mic: {
      look: 'Das Mikrofon für die Durchsagen.',
      use: (story) => speakIntoMic(story),
    },
    mixer: {
      look: 'Ein Mischpult mit Reglern für jeden Wagen. Wagen 1, 2, 3 … bis 24. Die Regler sind alle unten.',
      use: 'Die Regler bewegen sich nicht. Gesperrt – unten am Schrank hängt ein Vorhängeschloss.',
    },
    cabinet: {
      look: (story) => story.say(story.flags.cabinetOpen ? 'Der Schrank ist offen. Drin: ein einzelner großer Schalter mit der Aufschrift „Tür“.' : 'Ein Schrank unter dem Mischpult. Ein Vorhängeschloss mit zwei Rädchen.'),
      use: (story) => openCabinet(story),
    },
    monitor: {
      look: (story) => story.say(story.flags.power ? 'Der Totenkopf auf dem Bildschirm leuchtet grün. Wie in meinem Abteil. Er hört überall mit.' : 'Ein Bildschirm mit einem Totenkopf. Wie in meinem Abteil.'),
    },
    door: {
      look: 'Die Tür nach vorne. Kein Schloss, kein Griff – nur ein Schild: „Öffnung über Mischpult“.',
      use: (story) => (story.flags.doorOpen ? leaveWagon(story) : story.say('Sie geht nicht auf. „Öffnung über Mischpult“.')),
    },
    horn: { look: 'Ein Lautsprechertrichter. Davon gibt es in jedem Wagen einen.' },
    panel: { look: 'Schalter: „Durchsage“, „Alle Wagen“, „Ruf“. Der Ruf-Schalter ist verplombt.' },
    window: {
      look: (story) => story.say(story.isDark ? 'Tunnelwand.' : 'Draußen Schnee und der Turm.'),
      use: (story) => waitForTunnel(story, 'Ich warte am Fenster auf den Tunnel …'),
    },
  },

  hint: (story) => hintFor(story, currentGoal(story)),

  async onTunnel(story, inside) {
    if (inside) {
      story.flags.tunnels = tunnels(story) + 1;
      story.game.closeViewsInDark();
    }
  },

  update(story) {
    announce(story);
  },
};

// Kurz vor jedem Tunnel spricht der Schaffner – aus allen Trichtern
async function announce(story) {
  const f = story.flags;
  const lap = story.lap;
  if (story.motion.tunnelAhead > 16 || story.motion.tunnelAhead < 14 || f.announced === lap) return;
  f.announced = lap;
  if (story.inCutscene || story.game.view) return;
  story.sound('speaker');
  await story.speak(f.power ? '„Nächster Halt: der Tunnel. Bitte bleiben Sie ruhig sitzen.“' : '„Krrrz … Halt … Tunnel … krrz …“', { at: { x: 640, y: 150 } });
}

// ============================================================================================
//  Sicherungen
// ============================================================================================

async function fuseBox(story) {
  const f = story.flags;
  if (f.power) return story.say('Strom ist da. Lieber nichts mehr anfassen.');
  if (inTunnel(story)) return story.say('Im Dunkeln fasse ich da nicht hinein.');
  const solved = await story.view('arrange', {
    id: 'fuses',
    title: 'Sicherungskasten',
    slots: FUSE_SLOTS,
    tokens: FUSES.map((fuse, i) => ({ id: fuse.id, label: `Sicherung ${fuse.amp} A`, w: 168, h: 52, home: FUSE_HOMES[i] })),
    drawBackground: drawFuseBox,
    drawToken: drawFuse,
    check: (placement) => placement.every((id, i) => id === FUSE_ORDER[i]),
    // Jede Sicherung rastet mit einem Funken ein; sind alle drin und es stimmt nicht: Kurzschluss mit Rauch
    update: (dt, view) => {
      const now = view.placement();
      (fuseLast ??= now).forEach((id, i) => {
        if (now[i] && now[i] !== id) {
          const slot = FUSE_SLOTS[i];
          pixels.spawn(hitSpark, { x: slot.x + 12, y: slot.y + slot.h / 2 + 18, scale: 2, aim: Math.PI + 0.25, height: 8, palette: SPARK_PALETTE, seed: i * 31 + Math.floor(view.age * 10) });
        }
      });
      fuseLast = now;
      pixels.update(dt);
    },
    drawOver: (ctx) => pixels.draw(ctx),
    onWrong: () => shortCircuit(story),
    help: 'Sicherungen in die Fassungen ziehen (oder anklicken, dann Fassung anklicken)  ·  Rechtsklick: zurück',
  });
  if (!solved) {
    if (!f.fusesSeen && !inTunnel(story)) {
      f.fusesSeen = true;
      await story.say('Fünf Kabel, alle verschieden dick. Und fünf Sicherungen von 6 bis 25 Ampere.');
      story.note('Sicherungskasten: Fünf Kabel verschiedener Dicke, fünf lose Sicherungen. Zettel (halb abgerissen): „1 mm² → 6 A, 1,5 mm² → 10 A …“ Drei Kabelschilder sind abgegriffen.');
    }
    return;
  }
  f.power = true;
  f.recorder.power = true;
  pixels.clear();
  story.sound('power');
  // Strom: Funken springen aus dem Kasten, das Licht flackert, dann brennt es ruhig
  sceneFx(story, hitSpark, { ...FUSE_BOX, aim: -0.4, height: 6, palette: SPARK_PALETTE });
  story.motion.flickerNow();
  await story.wait(0.45);
  sceneFx(story, hitSpark, { x: FUSE_BOX.x + 20, y: FUSE_BOX.y + 70, aim: 0.3, height: 6, palette: SPARK_PALETTE });
  story.motion.flickerNow();
  await story.say('Klack – Strom! Überall gehen kleine Lämpchen an.');
  await story.say('Und der Totenkopf auf dem Bildschirm leuchtet grün. Er hört mit.');
  story.note('Die Sicherungen sitzen (dünnes Kabel, kleine Sicherung). Im Lautsprecherwagen ist Strom.');
}

// Alle Fassungen voll, aber falsch: Es knallt, der Kasten raucht. Verrät nicht, welche Sicherung falsch sitzt.
let lastShort = -99;
function shortCircuit(story) {
  pixels.spawn(fuseSmoke, { x: 650, y: 440, scale: 3, width: 44, seed: Math.floor(Math.random() * 1e6) });
  story.sound('wrong');
  story.sound('static');
  const now = performance.now() / 1000;
  if (now - lastShort > 8) {
    lastShort = now;
    story.say(story.flags.shorted ? 'Pfff … wieder Rauch. So nicht.' : 'Pfff! Es knallt und raucht. Irgendeine sitzt an der falschen Stelle.');
  }
  story.flags.shorted = true;
}

// ============================================================================================
//  Kreuzworträtsel und Kette am Regal
// ============================================================================================

async function crossword(story) {
  const f = story.flags;
  if (inTunnel(story)) return story.say('Im Dunkeln kann ich nichts lesen.');
  const fill = f.crossword;
  const state = { fill, cursor: CW_WORDS[0].cells[0], dir: CW_WORDS[0].d, hover: null, solvedAt: f.crosswordSolved ? -99 : 0 };
  // beim Wiederöffnen beim ersten noch leeren Feld weitermachen
  const firstEmpty = CW_WORDS.flatMap((w) => w.cells.map((key) => [key, w.d])).find(([key]) => !fill[key]);
  if (firstEmpty) [state.cursor, state.dir] = firstEmpty;
  let time = 0;
  let solving = null; // Joseph liest das Kennwort vor, sobald alles stimmt

  const step = (delta) => {
    const word = activeWord(state);
    const i = word.cells.indexOf(state.cursor) + delta;
    if (i >= 0 && i < word.cells.length) state.cursor = word.cells[i];
  };
  const write = (letter) => {
    if (state.solvedAt) return;
    fill[state.cursor] = letter;
    story.sound('crayon');
    step(1);
    if (cwSolved(fill)) {
      f.crosswordSolved = true;
      state.solvedAt = time;
      story.sound('shimmer');
      solving = true;
    } else if (cwFull(fill) && !f.crosswordFullWrong) {
      f.crosswordFullWrong = true;
      story.say('Alles voll … aber irgendwo passt etwas noch nicht zusammen.');
    }
  };
  const erase = () => {
    if (state.solvedAt) return;
    if (!fill[state.cursor]) step(-1);
    delete fill[state.cursor];
  };
  const move = (dr, dc) => {
    const [r, c] = state.cursor.split(',').map(Number);
    for (let k = 1; k < 15; k++) {
      const key = `${r + dr * k},${c + dc * k}`;
      if (CW_CELLS[key]) {
        state.cursor = key;
        state.dir = dr ? 'D' : 'A';
        if (!activeWord(state).cells.includes(key) || activeWord(state).d !== state.dir) state.dir = activeWord(state).d;
        return;
      }
    }
  };

  await story.view('picture', {
    draw: (ctx, view) => {
      state.hover = view.running ? null : view.spotAt(view.mouse);
      drawCrossword(ctx, state, time);
    },
    update: (dt, view) => {
      time += dt;
      if (solving && time - state.solvedAt > 1.1) {
        solving = null;
        view.close(true);
      }
    },
    spots: crosswordSpots(),
    area: { x: 84, y: 42, w: 1112, h: 630 },
    help: 'Feld anklicken, dann Buchstaben tippen (oder unten antippen)  ·  Rechtsklick: zurück',
    onKey: (key) => {
      if (/^[a-z]$/.test(key)) write(key.toUpperCase());
      else if (key === 'ä' || key === 'ö' || key === 'ü') write({ ä: 'Ä', ö: 'Ö', ü: 'Ü' }[key]);
      else if (key === 'backspace' || key === 'delete') erase();
      else if (key === 'arrowleft') move(0, -1);
      else if (key === 'arrowright') move(0, 1);
      else if (key === 'arrowup') move(-1, 0);
      else if (key === 'arrowdown') move(1, 0);
      else return false;
      return true;
    },
    onClick: (spot) => {
      if (spot.letter) {
        if (spot.letter === '⌫') erase();
        else write(spot.letter);
        return null;
      }
      // Feld: erst auswählen; ein zweiter Klick auf dasselbe Feld wechselt zwischen waagerecht und senkrecht
      if (spot.key === state.cursor) {
        const other = CW_WORDS.find((w) => w.d !== state.dir && w.cells.includes(spot.key));
        if (other) state.dir = other.d;
      } else {
        state.cursor = spot.key;
        const same = CW_WORDS.find((w) => w.d === state.dir && w.cells.includes(spot.key));
        if (!same) state.dir = activeWord(state).d;
      }
      story.sound('click');
      return null;
    },
  });
  if (!f.crosswordSeen && !inTunnel(story)) {
    f.crosswordSeen = true;
    story.note('Auf dem Tisch beim Mikrofon: das Weihnachtskreuzworträtsel aus der Zeitungsbeilage. Am Rand in Bleistift: „Kennwort fürs Bandarchiv = Kästchen 1 bis 5!“');
  }
  if (f.crosswordSolved && !f.crosswordRead) {
    f.crosswordRead = true;
    await story.say(`Kästchen eins bis fünf: ${[...CW_SOLUTION].join(' – ')}. ${CW_SOLUTION}.`);
    await story.say('Spule. Wie bei einem Tonband. Das Kennwort fürs Archiv.');
    story.note(`Kreuzworträtsel gelöst. Kästchen 1 bis 5: ${CW_SOLUTION} – das Kennwort fürs Bandarchiv.`);
  }
}

async function openArchive(story) {
  const f = story.flags;
  if (!f.chainSeen && !inTunnel(story)) {
    f.chainSeen = true;
    story.note('Tonbandregal: Eine Kette liegt quer davor, mit einem Buchstabenschloss (fünf Buchstaben).');
  }
  const opened = await tryCode(story, {
    id: 'archive10',
    code: CW_SOLUTION,
    alphabet: LETTERS,
    style: 'brass',
    dark: 'Im Dunkeln sehe ich die Buchstaben nicht.',
    wrong: (s) => (s.flags.crosswordSeen ? 'Falsch. Das Kennwort fürs Bandarchiv …' : 'Falsch. Fünf Buchstaben – irgendein Kennwort.'),
  });
  if (!opened) return;
  f.archiveOpen = true;
  story.sound('chain');
  sceneFx(story, hitSpark, { x: 268, y: 410, aim: -1.4, height: 5, palette: GLINT_PALETTE });
  await story.say('Klick. Die Kette rasselt herunter.');
  await tapeShelf(story);
}

// ============================================================================================
//  Tonbänder
// ============================================================================================

async function tapeShelf(story) {
  const f = story.flags;
  if (inTunnel(story)) return story.say('Im Dunkeln kann ich die Nummern nicht lesen.');
  await story.view('picture', {
    draw: (ctx) => {
      drawTapeShelf(ctx, f.tapeTaken);
      pixels.draw(ctx);
    },
    update: (dt) => pixels.update(dt),
    spots: () => tapeSpots().filter((spot) => !(f.tapeTaken && spot.round === 108)),
    area: { x: 170, y: 110, w: 940, h: 560 },
    help: 'Band anklicken: nehmen  ·  Rechtsklick: zurück',
    onClick: async (spot, view) => {
      if (spot.round === 108) {
        f.tapeTaken = true;
        story.give('tape108');
        story.sound('pickup');
        story.sound('shimmer');
        // Glitzern, wo das Band herausgezogen wurde
        pixels.spawn(collectBurst, { x: spot.x + spot.w / 2, y: spot.y + spot.h / 2 + 40, scale: 3, palette: GLINT_PALETTE, seed: 108 });
        await story.wait(0.9);
        view.close(true);
        await story.say('C, V, drei I – hundertacht. Die Runde, in der Herr K. verschwand.');
        story.note('Im Regal (römisch beschriftet): das Tonband „CVIII“ – Runde 108.');
        return;
      }
      if (spot.round === 110) return story.say('Eine leere Spule. Noch nicht aufgenommen.');
      if (spot.round < 100) return story.say('So lange fährt dieser Zug schon im Kreis …');
      return story.say(`„${roman(spot.round)}“ … Nein. Nicht die, die ich suche.`);
    },
  });
  if (!f.shelfSeen && !f.tapeTaken && !inTunnel(story)) {
    f.shelfSeen = true;
    story.note('Tonbandregal: ein Band für jede Runde, die Nummern in römischen Zahlen. Welche Runde suche ich?');
  }
}

// ============================================================================================
//  Tonbandgerät
// ============================================================================================

async function loadTape(story) {
  const f = story.flags;
  story.remove('tape108');
  f.recorder.loaded = true;
  story.sound('snap');
  await story.say('Eingelegt. Auf die Hülle hat jemand etwas geschrieben.');
  story.note('Tonband CVIII liegt im Gerät. Auf der Hülle: „Ruf K. – doppelt so schnell aufgenommen. Nachsatz wie immer.“');
  await recorder(story);
}

async function recorder(story) {
  const f = story.flags;
  const r = f.recorder;
  if (inTunnel(story)) return story.say('Im Dunkeln finde ich die Knöpfe nicht.');
  if (f.reversedHeard) return story.say('Ich habe es gehört. „Elf ist der Nächste.“');
  await story.view('picture', {
    draw: (ctx, view) => drawRecorder(ctx, r, view.age),
    spots: RECORDER_SPOTS,
    area: { x: 250, y: 110, w: 780, h: 600 },
    help: 'Regler anklicken: umstellen  ·  Rechtsklick: zurück',
    onClick: async (spot, view) => {
      if (spot.id === 'speed') {
        r.speed = (r.speed + 1) % SPEEDS.length;
        story.sound('click');
        return;
      }
      if (spot.id === 'direction') {
        r.direction = r.direction === 'back' ? 'forward' : 'back';
        story.sound('click');
        return;
      }
      if (!f.power) return story.say('Nichts. Kein Strom.');
      if (!r.loaded) return story.say('Es ist kein Band eingelegt.');
      await playTape(story, view);
    },
  });
}

async function playTape(story, view) {
  const f = story.flags;
  const r = f.recorder;
  const voice = (text) => story.speak(text, { color: '#f5d7a1' });
  r.playing = true;
  story.sound('tape');
  try {
    if (r.direction === 'back') {
      await story.wait(0.6);
      if (r.speed === 0) {
        await voice('„… uuuhhh … wwwoooo …“');
        await story.say('Rückwärts – und viel zu langsam.');
        return;
      }
      if (r.speed === CALL_SPEED) {
        await voice('„… uh … wo … ni …“');
        await story.say('Der Ruf läuft verdreht – und das Ende rauscht nur so vorbei.');
        return;
      }
      if (!f.forwardHeard) {
        await voice('„… wie die anderen.“');
        await story.say('Wie die anderen? Ich sollte mir das Band erst einmal richtig herum anhören.');
        return;
      }
      await voice('„… wie die anderen.“');
      story.sound('dread');
      await voice('„Elf ist der Nächste.“');
      r.playing = false;
      f.reversedHeard = true;
      view.close(true);
      // Als Zwischensequenz: Der Schaffner spricht live – kein Klick ins Abteil soll dazwischenreden
      await story.cutscene(async () => {
        await story.say('„Wie die anderen.“ Herr K. war nicht der Erste. Und er ist nicht der Letzte.');
        await story.say('Und das ist SEINE Stimme. Die Stimme des Schaffners. Er ruft sie.');
        await story.wait(0.6);
        story.sound('speaker');
        story.motion.flickerNow();
        flickerWhile(story, 4.5);
        await story.speak('„Lass die Bänder liegen, Junge.“', { at: { x: 640, y: 150 }, color: '#f5d7a1' });
        await story.speak('„Du verstehst das noch nicht. Geh zurück in dein Abteil und schlaf.“', { at: { x: 640, y: 150 }, color: '#f5d7a1' });
        story.sound('dread');
        await story.say('Das war kein Band. Das war jetzt. Er sieht mich.');
      });
      story.note('Tonband CVIII, der Nachsatz rückwärts: „… wie die anderen. Elf ist der Nächste.“ Der Schaffner ruft die Fahrgäste. Dann sprach er live aus den Trichtern – zu mir: „Lass die Bänder liegen, Junge. Geh zurück in dein Abteil und schlaf.“');
      return;
    }
    await story.wait(0.6);
    if (r.speed === 0) {
      await voice('„Fffffaaaaaaahhhhrrrr … gggaaaaaasssst …“');
      await story.say('Viel zu langsam. Wie ein Brummbär.');
      return;
    }
    if (r.speed === CODA_SPEED) {
      await voice('„Faaahrgaaast Kaaa … biiitte …“');
      await story.say('Immer noch zu langsam.');
      return;
    }
    await voice('„Fahrgast K., bitte zum Tunnel. Fahrgast K., bitte zum Tunnel.“');
    await voice('„Haben Sie keine Angst. Sie kommen nach Hause …“');
    await voice('„… nerednA eid eiw …“');
    if (!f.forwardHeard) {
      f.forwardHeard = true;
      await story.say('„Fahrgast K., bitte zum Tunnel.“ Das ist der Ruf, dem Herr K. gefolgt ist.');
      await story.say('Und dieses Gebrabbel am Ende … was soll das sein?');
      story.note('Tonband CVIII bei 19 cm/s: „Fahrgast K., bitte zum Tunnel … Haben Sie keine Angst. Sie kommen nach Hause.“ Am Ende ein Nachsatz, nur Gebrabbel: „… nerednA eid eiw …“');
    }
  } finally {
    r.playing = false;
  }
}

// ============================================================================================
//  Mikrofon, Schrank, Tür
// ============================================================================================

async function speakIntoMic(story) {
  if (!story.flags.power) return story.say('Ohne Strom bleibt es stumm.');
  await story.say('Hallo? … Ist da jemand?');
  story.sound('speaker');
  await story.speak('„Hallo? … Ist da jemand?“', { at: { x: 640, y: 150 }, color: '#f2e6c4' });
  await story.say('Meine eigene Stimme aus allen Trichtern. Gruselig.');
  if (story.flags.reversedHeard && !story.flags.micAnswered) {
    story.flags.micAnswered = true;
    await story.wait(0.8);
    flickerWhile(story, 2.5);
    await story.speak('„Ich bin da, Junge. Ich bin immer da.“', { at: { x: 640, y: 150 }, color: '#f5d7a1' });
  }
}

async function openCabinet(story) {
  const f = story.flags;
  if (f.cabinetOpen) return flipDoorSwitch(story);
  const opened = await tryCode(story, {
    id: 'cabinet10',
    code: CABINET_CODE,
    style: 'steel',
    housing: 'hasp',
    dark: 'Im Dunkeln sehe ich die Rädchen nicht.',
    wrong: (s) => (s.flags.reversedHeard ? 'Falsch. Wer ist der Nächste?' : 'Falsch. Zwei Ziffern …'),
  });
  if (!opened) return;
  f.cabinetOpen = true;
  sceneFx(story, collectBurst, { ...CABINET, scale: 2, palette: GLINT_PALETTE });
  await story.say('Elf! Das Schloss ist auf.');
  await story.say('Im Schrank: ein großer Schalter. Darauf steht „Tür“.');
  await flipDoorSwitch(story);
}

async function flipDoorSwitch(story) {
  const f = story.flags;
  if (f.doorOpen) return story.say('Der Schalter steht auf „offen“.');
  if (!f.power) return story.say('Ich lege den Schalter um … nichts. Kein Strom.');
  f.doorOpen = true;
  story.sound('lever');
  // Blauer Funke am Schalter, dann springt vorne an der Tür einer über
  sceneFx(story, hitSpark, { ...CABINET, aim: -1.2, height: 6, palette: BLUE_PALETTE });
  story.sound('static');
  await story.wait(0.4);
  sceneFx(story, hitSpark, { ...DOOR_LOCK, aim: Math.PI, height: 4, palette: BLUE_PALETTE });
  story.sound('unlock');
  await story.say('Klack. Vorne an der Tür klickt es.');
  story.note('Im Schrank unter dem Mischpult (Code 11): der Schalter „Tür“. Die Tür ist offen.');
}

async function leaveWagon(story) {
  if (!story.flags.reversedHeard) return story.say('Erst will ich wissen, was auf dem Band ist.');
  await story.cutscene(async () => {
    story.sound('door');
    await story.say('Der Schaffner ruft die Fahrgäste. Und wer den Ruf hört, geht.');
    await story.say('Elf ist der Nächste. Diesmal bin ich vorher da.');
    await finishWagon(story, {
      number: 10,
      title: 'Ende von Wagen 10',
      lines: ['„… wie die anderen. Elf ist der Nächste.“'],
      nextTitle: 'im Uhrenwagen',
    });
  });
}

// ============================================================================================
//  Zwischensequenz beim Betreten und Lichtflackern
// ============================================================================================

// Die Durchsage als Leuchtstrahl (art/wagon10Film.js). Klick überspringt.
async function playFilm(story) {
  const overlay = story.game.overlay;
  overlay.fade = 0;
  let heard = 0;
  await story.cutscene(async () => {
    await story.view('picture', {
      opaque: true,
      staysInDark: true,
      backdrop: 1,
      spots: [],
      draw: (ctx, view) => drawFilm(ctx, view.age),
      update: (dt, view) => {
        while (heard < FILM_CUES.length && view.age >= FILM_CUES[heard].at) story.sound(FILM_CUES[heard++].sound);
        if (view.age >= FILM_LENGTH) view.close(true);
      },
      onMiss: (point, view) => view.close(true),
      help: '',
    });
  });
  overlay.fade = 1;
}

// Jeder Effekt läuft beim Laden einmal unsichtbar durch: Zeichenflächen liegen bereit, der Browser hat den
// Code schon übersetzt – der erste echte Funke hakt dann nicht.
function warmUpEffects() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 8;
  const ctx = canvas.getContext('2d');
  for (const module of [hitSpark, collectBurst, fuseSmoke]) {
    const item = pixels.spawn(module, { x: -999, y: -999 });
    for (let i = 0; i < 6; i++) {
      item.fx.update(0.05);
      pixels.draw(ctx);
    }
  }
  pixels.clear();
}

// Solange der Schaffner live spricht, flackern die Lampen unruhig
async function flickerWhile(story, seconds) {
  const end = performance.now() + seconds * 1000;
  while (performance.now() < end) {
    story.motion.flickerNow();
    await story.wait(0.35 + Math.random() * 0.6);
  }
}

// ============================================================================================
//  Tipps
// ============================================================================================

function currentGoal(story) {
  const f = story.flags;
  if (!f.power) {
    return { id: 'fuses', lines: [
      'Hier ist nirgends Strom. Im Sicherungskasten links sind die Kabel verschieden dick – und der Zettel zeigt, wie es losgeht.',
      'Dünnstes Kabel – kleinste Sicherung, dickstes Kabel – größte. Die drei abgegriffenen Kabel dazwischen nach ihrer Dicke ordnen.',
    ] };
  }
  if (!f.archiveOpen) {
    if (!f.crosswordSolved) {
      return { id: 'crossword', lines: [
        'Vor dem Tonbandregal hängt eine Kette mit Buchstabenschloss. Auf dem Tisch beim Mikrofon liegt ein Kreuzworträtsel – am Rand steht, was es mit dem Schloss zu tun hat.',
        'Lauter Weihnachtswörter. Am besten mit dem längsten anfangen (14 Buchstaben: Geschenkpapier), die Kreuzungen helfen weiter. Die Kästchen 1 bis 5 sind das Kennwort.',
      ] };
    }
    return { id: 'archive', lines: [
      'Das Kennwort aus dem Kreuzworträtsel gehört an das Schloss der Kette vor dem Regal.',
      `Kästchen 1 bis 5: ${CW_SOLUTION}. Am Schloss einstellen und den Bügel anklicken.`,
    ] };
  }
  if (!f.tapeTaken) {
    return { id: 'tape', lines: [
      'Im Regal liegt für jede Runde ein Tonband, römisch beschriftet – wie die Fächer im Postwagen. Welche Runde ist wichtig?',
      'Herr K. verschwand in Runde 108. Römisch: C = 100, V = 5, I = 1.',
    ] };
  }
  if (!f.recorder.loaded) return { id: 'load', lines: ['Ein Tonband allein nützt nichts. Ich brauche etwas, das es abspielt.', 'Das Tonband ins Tonbandgerät rechts einlegen: Band im Inventar anklicken, dann das Gerät.'] };
  if (!f.forwardHeard) {
    return { id: 'speed', lines: [
      'Auf der Hülle steht, wie der Ruf aufgenommen wurde. Und am Gerät steht, wie schnell Durchsagen sonst laufen.',
      'Durchsagen laufen mit 9½ cm/s, der Ruf doppelt so schnell. Richtung „vor“.',
    ] };
  }
  if (!f.reversedHeard) {
    return { id: 'reverse', lines: [
      'Lies das Gebrabbel am Ende einmal von hinten. Und auf der Hülle steht, wie der Nachsatz aufgenommen wurde.',
      'Der Nachsatz läuft rückwärts – und „wie immer“ heißt: wie alle Durchsagen, nicht doppelt so schnell.',
    ] };
  }
  if (!f.cabinetOpen) return { id: 'cabinet', lines: ['Der Schrank unter dem Mischpult will zwei Ziffern. Auf dem Mischpult hat jeder Wagen seine Nummer.', 'Wer ist der Nächste? Der Nachsatz auf dem Band hat es gesagt.'] };
  return { id: 'door', lines: ['Der Schalter im Schrank öffnet die Tür. Dann hindurch.', 'Auf den Schalter im offenen Schrank klicken, dann zur Tür gehen.'] };
}
