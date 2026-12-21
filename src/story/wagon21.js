import { pipes, traceSteam, turnPipe } from './finalePuzzles.js';
import { drawPipes, pipeSpots } from './art/wagon21Pipes.js';
import { MAX_TURNS, START_PRESSURE, TARGET, VALVES, drawBoiler, drawLockerPhoto, drawWaterGlass, valveSpots } from './art/wagon21.js';
import { FILM_CUES, FILM_LENGTH, drawFilm, prepareFilm, resetFilm } from './art/wagon21Film.js';
import { glow } from './art/common.js';
import { PixelLayer } from '../effects/pixelLayer.js';
import { Beat } from '../effects/beat.js';
import * as steamPuff from '../effects/pixelfx/fx/detective/steam-puff.js';
import * as coalTumble from '../effects/pixelfx/fx/detective/coal-tumble.js';
import { finishWagon, hintFor, inTunnel, roundProgress, skipIntro, tryCode, tunnels, waitForTunnel, wagonIntro } from './wagonCommon.js';

// ============================================================================================
//  TÜR 21 – Der Kesselwagen, mit dem Heizer
// ============================================================================================
//
// DIE RÄTSEL
//   1. Kesseldruck: Das Manometer steht bei 42 bar (rot). Drei Ventile: rot −8, gelb −5, blau +3.
//      Genau 25 bar (grün) einstellen. Jedes Rad hat nur drei Rasten (MAX_TURNS) – „gelb 4×“ geht also nicht.
//      Nur mit Rot und Gelb geht es nie (17 lässt sich aus 8 und 5 nicht zusammensetzen), man braucht Blau:
//      rot 1×, gelb 3×, blau 2× (42 − 8 − 15 + 6) oder rot 2×, gelb 2×, blau 3× (42 − 16 − 10 + 9). Erst dann redet der Heizer.
//   2. Wasserstand: Die Speisepumpe zieht nur, wenn der Zug bergab fährt. Das merkt man daran, dass
//      die Kohlen im Bunker nach vorne rutschen (in der zweiten Hälfte der Runde, kurz). Dann pumpen.
//   3. Spind des Heizers: altes Foto – der Heizer mit einem jungen Schaffner, der aussieht wie Joseph.
//      Dienstnummer am Ärmel: 317 = Türcode.
//
// ERGEBNIS: Der Heizer: „Herr Schaffner, Sie kommen doch jede Runde um halb zwölf hier vorbei,
// mit dem Lok-Schlüssel um den Hals, und gehen nach vorne in die Lok.“ – „Ich bin siebzehn.“
// Jetzt weiß Joseph, wo er den anderen Joseph findet.
//
// ANIMATIONEN (animations-toolkit, 09.12.2026) – Rätsel und Lösungen unverändert, kein Effekt verrät etwas:
//   - pixelfx (src/effects/pixelfx): Dampfstoß am Ventil bei jeder Drehung, die Druck ablässt (alle gleich), und an
//     allen gedrehten Ventilen beim Zurückdrehen (eigener Effekt fx/detective/steam-puff.js); bergab kullern
//     Kohlenbrocken über die Bunkerkante (fx/detective/coal-tumble.js) – genau das Zeichen, auf das der Heizer hinweist.
//   - Manometer-Nahansicht: Der Zeiger federt zum neuen Wert und zittert im roten Bereich, die Räder drehen weich.
//   - Wasserstandsglas im Abteil: ziemlich leer (wie Joseph sagt), nach dem Pumpen steigt es mit Bläschen.
//   - librosa (tools/takt-musik.py 21 → assets/music/wagen-21-takt.json, src/effects/beat.js): Die Glut hinter der Feuertür atmet im
//     Takt der Musik, auf den kräftigsten Schlägen pufft das Dampfrohr oben am Kessel.
//   - Lemo-Opuscar, Stil „Scratch Film“ (src/story/art/wagon21Film.js): Wenn der Heizer das Foto aus dem Spind
//     holt, ritzt sich seine Erinnerung in schwarze Emulsion – alte Lok, Heizer, junger Schaffner, Blitzlicht –
//     und wird zum Foto. Klick überspringt.

const DOWNHILL = [0.62, 0.74]; // Anteil der Runde, in dem es bergab geht

// Pixel-Effekte in der Manometer-Nahansicht; die im Abteil laufen über die ambience der Szene
const pixels = new PixelLayer();
const seed = () => Math.floor(Math.random() * 1e6);
const sceneFx = (story, module, options) => story.scene?.ambience?.pixels?.spawn(module, { scale: 2, seed: seed(), ...options });
const COAL_LIP = { x: 930, y: 412, width: 120 }; // Vorderkante des Kohlenbunkers
const STEAM_PIPE = { x: 348, y: 110 }; // Dampfrohr oben am Kessel
const FIREBOX = { x: 222, y: 492 };

// Takt der Musik (librosa, tools/takt-musik.py 21)
const beat = new Beat(21);
let waterRiseAt = null;
let coalWait = 0;

export const wagon21 = {
  flags: {},
  startItems: ['flashlight', 'paddle'],
  recap: [
    'Der Weihnachtszug ist an Weiche 7 abgebogen. Den Lok-Schlüssel hat der andere Joseph – der mit meiner Mütze.',
    'Mira hat mir eine Kelle geschenkt: „Für Papa. Damit du uns nach Hause bringst.“ Und sie nannte mich Papa. Ich bin siebzehn!',
    'Der Tunnel: einundzwanzig Ticks. Noch vier.',
  ],

  setup(story) {
    beat.load();
    prepareFilm();
    beat.reset();
    waterRiseAt = null;
    story.scene.paintSpot('boiler', (ctx) => {
      const time = story.motion.time;
      const f = story.flags;
      const rise = !f.watered ? 0 : waterRiseAt === null ? 1 : Math.min(1, (time - waterRiseAt) / 2.6);
      drawWaterGlass(ctx, { rise, time });
      // Glut hinter der Feuertür atmet im Takt
      if (beat.glow > 0.02 && !story.isDark) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        glow(ctx, FIREBOX.x, FIREBOX.y, 150, '255, 110, 40', 0.16 * beat.glow);
        ctx.restore();
      }
    });
  },

  async intro(story) {
    await wagonIntro(story, {
      number: 21,
      title: 'Der Kesselwagen',
      lines: [
        'Hitze. Dampf. Ein riesiger Kessel – und ein Mann mit Schaufel.',
        'Der Zeiger am Manometer steht im Roten.',
        'Der Tunnel eben hat einundzwanzig Ticks gedauert. Ich habe mitgezählt.',
      ],
    });
  },

  skipIntro: (story) => skipIntro(story),

  update(story, dt) {
    const f = story.flags;
    const p = roundProgress(story);
    const downhill = p >= DOWNHILL[0] && p <= DOWNHILL[1] && !story.motion.inTunnel;
    updateBeat(story, dt);
    if (downhill) {
      coalWait -= dt;
      if (coalWait <= 0) {
        coalWait = 0.7 + Math.random() * 0.5;
        sceneFx(story, coalTumble, { x: COAL_LIP.x + (Math.random() - 0.5) * 50, y: COAL_LIP.y, scale: 3, width: COAL_LIP.width / 3, count: 2 + Math.floor(Math.random() * 3) });
      }
    }
    if (downhill && !f.downhill) {
      f.downhill = true;
      coalWait = 0.7;
      sceneFx(story, coalTumble, { x: COAL_LIP.x, y: COAL_LIP.y, scale: 3, width: COAL_LIP.width / 3, count: 6 });
      story.sound('slide');
      if (!story.isBusy && f.connected && f.waterAsked && !f.watered) story.respond('Die Kohlen im Bunker rutschen nach vorne! Es geht bergab – jetzt pumpen!');
    }
    if (!downhill) f.downhill = false;
  },

  hotspots: {
    heizer: {
      look: 'Ein kräftiger Mann mit rotem Halstuch und Ruß im Gesicht. Er schaufelt Kohlen und flucht leise.',
      use: (story) => talkToHeizer(story),
    },
    gauge: {
      look: (story) => story.say(story.flags.pressureOk ? 'Genau 25 bar. Grün.' : 'Das Manometer. Der Zeiger zittert im roten Bereich.'),
      use: (story) => setPressure(story),
    },
    valves: { look: 'Drei Ventile: rot, gelb, blau.', use: (story) => setPressure(story) },
    water: {
      use: (story) => findPlan(story),
      look: (story) => story.say(story.flags.watered ? 'Der Wasserstand ist wieder oben.' : 'Das Wasserstandsglas. Ziemlich leer.'),
    },
    pump: {
      look: 'Die Speisepumpe. Ein langer Hebel – damit kommt Wasser in den Kessel.',
      use: (story) => pump(story),
    },
    firebox: { look: 'Die Feuertür. Dahinter glüht es.', use: 'Viel zu heiß.' },
    coal: {
      look: (story) => story.say(story.flags.downhill ? 'Die Kohlen rutschen nach vorne – es geht bergab!' : 'Ein Bunker voller Kohlen.'),
    },
    shovel: { look: 'Die Schaufel des Heizers.', use: 'Das ist seine. Er schaut schon ganz böse.' },
    locker: {
      look: 'Der Spind des Heizers. Abgeschlossen.',
      use: (story) => (story.flags.lockerOpen ? lookPhoto(story) : story.say('Abgeschlossen. Den Schlüssel hat bestimmt der Heizer.')),
    },
    switches: { look: 'Zwei Schalter. Licht.' },
    door: { look: 'Die Tür nach vorne – zur Lok. Ein Zahlenschloss mit drei Rädchen.', use: (story) => tryDoor(story) },
    window: {
      look: (story) => story.say(story.isDark ? 'Tunnel.' : 'Funken fliegen am Fenster vorbei.'),
      use: (story) => waitForTunnel(story),
    },
  },

  items: {
    lockerPhoto: { look: (story) => lookPhoto(story) },
  },

  hint: (story) => hintFor(story, currentGoal(story)),

  onTunnel(story, inside) {
    if (inside) {
      story.flags.tunnels = tunnels(story) + 1;
      story.game.closeViewsInDark();
    }
  },
};

// Im Takt der Musik: Glut atmet mit jedem Schlag, auf den kräftigsten pufft das Dampfrohr
function updateBeat(story, dt) {
  beat.update(dt, story.game.music, {
    onPuff: () => {
      if (!story.isDark && !story.game.view) sceneFx(story, steamPuff, { x: STEAM_PIPE.x, y: STEAM_PIPE.y, scale: 3, aim: -1.9, power: 0.9 });
    },
  });
}

// ============================================================================================
//  Heizer
// ============================================================================================

async function talkToHeizer(story) {
  const f = story.flags;
  if (!f.pressureOk) {
    if (!f.metHeizer) {
      f.metHeizer = true;
      await story.speakAs('heizer', 'Nicht jetzt! Der Kessel fliegt uns gleich um die Ohren!');
      await story.speakAs('heizer', 'Der Druck muss runter auf fünfundzwanzig. Genau fünfundzwanzig! Rot nimmt acht weg, Gelb fünf, Blau gibt drei dazu.');
      story.note('Heizer: Der Kesseldruck muss auf GENAU 25 bar (jetzt 42). Rotes Ventil −8, gelbes −5, blaues +3 je Drehung. Vorher redet er nicht.');
      return;
    }
    return story.speakAs('heizer', 'Erst der Druck! Genau fünfundzwanzig!');
  }
  if (!f.watered) {
    f.waterAsked = true;
    await story.speakAs('heizer', 'Gut gemacht, Junge – äh. Jetzt das Wasser. Der Kessel säuft wie ein Loch.');
    await story.speakAs('heizer', 'Die Pumpe zieht aber nur, wenn wir bergab fahren. Wenn die Kohlen im Bunker nach vorne rutschen, dann – zack – pumpen!');
    if (!f.waterNoted) {
      f.waterNoted = true;
      await story.speakAs('heizer', 'Vorher die Leitung prüfen! Der Plan steckt hinter dem Wasserstandsglas.');
      story.note('Heizer: Die Speisepumpe zieht nur bergab. Wenn die Kohlen im Bunker nach vorne rutschen, sofort pumpen.');
    }
    return;
  }
  if (!f.lockerOpen) {
    f.lockerOpen = true;
    await story.cutscene(async () => {
      story.character('heizer').pose = 'talk';
      await story.speakAs('heizer', 'Ah, das läuft wieder. Danke, Herr Schaffner.');
      await story.say('Herr … Schaffner? Ich bin nicht der Schaffner.');
      await story.speakAs('heizer', 'Na, jetzt machen Sie Witze. Sie kommen doch jede Runde um halb zwölf hier vorbei.');
      await story.speakAs('heizer', 'Mit dem Lok-Schlüssel um den Hals. Und gehen nach vorne in die Lok.');
      await story.say('Ich bin siebzehn!');
      await story.speakAs('heizer', 'Hahaha! Siebzehn! Und ich bin der Weihnachtsmann. Warten Sie, ich zeig Ihnen was.');
      story.sound('creak');
      await story.speakAs('heizer', 'Aus meinem Spind. Sie und ich, damals, vor der alten Lok. Sie waren jung, ja – aber nicht siebzehn.');
      await playFilm(story);
      story.give('lockerPhoto');
      story.character('heizer').pose = 'left';
    });
    story.note('Der Heizer nennt mich „Herr Schaffner“: Der Schaffner kommt jede Runde um halb zwölf hier vorbei, mit dem Lok-Schlüssel um den Hals, und geht nach vorne in die Lok. Dort finde ich den anderen Joseph.');
    await lookPhoto(story);
    return;
  }
  await story.speakAs('heizer', 'Halb zwölf, Herr Schaffner. Wie jede Runde.');
}

// ============================================================================================
//  1. Kesseldruck
// ============================================================================================

async function setPressure(story) {
  const f = story.flags;
  if (f.pressureOk) return story.say('Genau 25 bar. Daran drehe ich nichts mehr.');
  if (inTunnel(story)) return story.say('Im Dunkeln drehe ich womöglich am falschen Rad.');
  const state = { pressure: f.pressure ?? START_PRESSURE, turns: { ...(f.turns ?? {}) } };
  state.needle = state.pressure;
  state.needleSpeed = 0;
  state.spin = { ...state.turns };
  state.time = 0;
  let nextStroke = 0;
  pixels.clear();
  const puff = (valve, power = 1) => pixels.spawn(steamPuff, { x: valve.cx + 8, y: valve.cy - 128, scale: 4, aim: -1.75, power, seed: seed() });
  const done = await story.view('picture', {
    state,
    draw: (ctx, view) => {
      drawBoiler(ctx, view.state);
      pixels.draw(ctx);
    },
    // Zeiger federt zum neuen Wert, Räder drehen weich nach
    update: (dt, view) => {
      const s = view.state;
      s.time += dt;
      if (s.pressure !== TARGET && s.time >= nextStroke) {
        const rate = Math.max(0.5, s.pressure / START_PRESSURE);
        story.tone(65 + s.pressure, { type: 'sine', gain: 0.28, duration: 0.24 });
        story.tone(52, { type: 'sine', gain: 0.16, duration: 0.18, delay: 0.14 });
        nextStroke = s.time + 0.55 / rate;
      }
      s.needleSpeed += ((s.pressure - s.needle) * 90 - s.needleSpeed * 9) * dt;
      s.needle += s.needleSpeed * dt;
      for (const v of VALVES) s.spin[v.id] = (s.spin[v.id] ?? 0) + ((s.turns[v.id] ?? 0) - (s.spin[v.id] ?? 0)) * Math.min(1, dt * 9);
      pixels.update(dt);
    },
    spots: valveSpots(),
    area: { x: 220, y: 50, w: 960, h: 620 },
    help: 'Klicken: Ventil eine Drehung weiter  ·  Rechtsklick: zurück',
    onClick: async (spot, view) => {
      const s = view.state;
      if (spot.id === 'reset') {
        VALVES.forEach((v) => { if (s.turns[v.id]) puff(v, 0.7); });
        s.pressure = START_PRESSURE;
        s.turns = {};
        story.sound('hiss');
        return;
      }
      const valve = VALVES.find((v) => v.id === spot.id);
      if ((s.turns[valve.id] ?? 0) >= MAX_TURNS) {
        story.sound('thud');
        await story.say('Anschlag. Weiter lässt sich das Rad nicht drehen.');
        return;
      }
      s.turns[valve.id] = (s.turns[valve.id] ?? 0) + 1;
      s.pressure += valve.delta;
      story.sound(valve.delta < 0 ? 'hiss' : 'rotate');
      if (valve.delta < 0) puff(valve); // Druck ablassen zischt – bei jedem Rad gleich
      if (s.pressure < 10) {
        await story.say('Zu wenig Druck! Das Feuer geht fast aus.');
        await story.speakAs('heizer', 'Bist du wahnsinnig? Alles zurück!');
        VALVES.forEach((v) => { if (s.turns[v.id]) puff(v, 0.7); });
        story.sound('hiss');
        s.pressure = START_PRESSURE;
        s.turns = {};
        return;
      }
      if (s.pressure === TARGET) {
        await story.wait(0.6);
        view.close(true);
      }
    },
  });
  pixels.clear();
  f.pressure = state.pressure;
  f.turns = state.turns;
  if (!done) return;
  f.pressureOk = true;
  await story.say('Fünfundzwanzig. Genau im Grünen.');
  story.sceneVolume = 0;
  await story.wait(1.6);
  story.sceneVolume = 1;
  await story.speakAs('heizer', 'Danke, Herr Schaffner.');
}

// ============================================================================================
//  2. Wasser
// ============================================================================================

async function findPlan(story) {
  const f = story.flags;
  if (!f.waterAsked) return story.say('Hinter dem Glas klemmt ein Blatt. Ich frage erst den Heizer.');
  if (!f.plan) {
    f.plan = true;
    story.sound('paper');
    story.note('Rohrplan hinter dem Wasserstandsglas: Vom Kessel nach unten, oben über den Bogen zum Schacht C. Leck und Warnpfeife umgehen. Die Rohre an der Pumpe drehen.');
  }
  await story.card({ kind: 'paper', lines: [
    'Speisepumpe · Umleitung',
    'Vom Kessel zuerst eine Reihe hinunter. Über den oberen Bogen in Schacht C, dort senkrecht bis zur unteren Reihe.',
    'Das Leck absperren! Die Warnpfeife darf keinen Dampf bekommen. Nur der Weg zur Pumpe zählt.',
    'Rohrstücke an der Pumpe drehen. Erst prüfen, dann im Gefälle pumpen.',
  ], signature: 'Der Heizer' });
}

async function connectPump(story) {
  const f = story.flags;
  f.pipes ??= [...pipes];
  const state = { grid: f.pipes, path: [], step: 0, progress: 0 };
  const ok = await story.view('picture', {
    state, spots: pipeSpots,
    update: (dt) => { state.progress = Math.min(1, state.progress + dt / 0.24); },
    draw: (ctx) => drawPipes(ctx, state),
    help: 'Rohr antippen zum Drehen  ·  Dampf zum Prüfen aufdrehen',
    onClick: async ({ id }, view) => {
      state.step = 0;
      if (id !== 'test') {
        story.sound('rotate');
        state.grid[id] = turnPipe(state.grid[id], id);
        return;
      }
      const { path, end } = traceSteam(state.grid);
      state.path = path;
      for (const tile of path) {
        if (!view.isOpen || view.state !== state) return;
        state.step++;
        state.progress = 0;
        story.tone(140 + tile * 8, { duration: 0.18, gain: 0.11 });
        await story.wait(0.24);
      }
      if (!view.isOpen || view.state !== state) return;
      if (end === 'Pumpe') return view.close(true);
      if (end === 'Pfeife') story.tone(910, { duration: 0.7, gain: 0.11 });
      else story.sound('hiss');
      await story.say(end === 'offen' ? 'Hier endet der Dampf. Die Anschlüsse müssen sich berühren.' :
        end === 'Leck' ? 'Dampf am Leck! Ich muss oben herum.' : 'Die Warnpfeife! Vor ihr muss der Dampf nach unten.');
    },
  });
  if (!ok) return;
  f.connected = true;
  story.sceneVolume = 0;
  await story.wait(1.2);
  story.sceneVolume = 1;
  story.note('Die Leitung zur Pumpe steht. Im Gefälle pumpen, wenn die Kohlen rutschen.');
  await story.say('Jetzt kommt der Dampf an. Ich warte, bis die Kohlen rutschen.');
}

async function pump(story) {
  const f = story.flags;
  if (f.watered) return story.say('Der Kessel hat genug Wasser.');
  if (!f.pressureOk) return story.say('Erst muss der Druck stimmen, sonst platzt mir hier alles um die Ohren.');
  if (!f.waterAsked) return story.say('Der Hebel klemmt. Erst den Heizer fragen.');
  if (!f.plan) return story.say('Wo war der Rohrplan? Hinter dem Wasserstandsglas.');
  if (!f.connected) return connectPump(story);
  story.sound('creak');
  if (!f.downhill) {
    await story.say('Ich pumpe … die Pumpe zieht nur Luft.');
    return;
  }
  f.watered = true;
  waterRiseAt = story.motion.time;
  story.sound('water');
  await story.say('Jetzt zieht sie! Wasser gluckert in den Kessel. Das Glas füllt sich.');
  await story.speakAs('heizer', 'Bravo! Bergab, genau so.');
  story.note('Wasser im Kessel: bergab gepumpt.');
}

// ============================================================================================
//  3. Foto und Tür
// ============================================================================================

async function lookPhoto(story) {
  await story.card({ draw: drawLockerPhoto });
  if (story.flags.photoSeen) return;
  story.flags.photoSeen = true;
  await story.say('Der Heizer – und ein junger Schaffner. Er sieht aus … wie ich.');
  await story.say('Auf seinem Ärmel ein Abzeichen mit einer Nummer.');
  story.note('Foto aus dem Spind: der Heizer mit einem jungen Schaffner, der aussieht wie ich. Auf seinem Ärmel ein Abzeichen mit seiner Dienstnummer.');
}

async function tryDoor(story) {
  if (!story.flags.photoSeen) return story.say('Drei Ziffern. Vielleicht hat der Heizer einen Hinweis im Spind.');
  const opened = await tryCode(story, {
    id: 'door21', code: '317',
    wrong: 'Falsch. Die Nummer am Ärmel …',
  });
  if (!opened) return;
  await story.cutscene(async () => {
    story.sound('unlock');
    await story.say('Drei, eins, sieben. Offen. Dahinter: die Lok.');
    await story.say('Halb zwölf. Mit dem Lok-Schlüssel um den Hals. Dann warte ich dort auf ihn.');
    story.sound('door');
    await finishWagon(story, {
      number: 21,
      title: 'Ende von Wagen 21',
      lines: ['Der Heizer: „Herr Schaffner, Sie kommen doch jede Runde um halb zwölf hier vorbei.“', 'Joseph weiß jetzt, wo er den anderen Joseph findet.'],
      nextTitle: 'in der Lok',
    });
  });
}

// ============================================================================================
//  Zwischensequenz: die Erinnerung des Heizers (Scratch Film)
// ============================================================================================

async function playFilm(story) {
  let heard = 0;
  resetFilm();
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
}

// ============================================================================================
//  Tipps
// ============================================================================================

function currentGoal(story) {
  const f = story.flags;
  if (!f.pressureOk) {
    return { id: 'pressure', lines: [
      'Der Heizer redet erst, wenn der Druck genau bei 25 bar steht. Von 42 runter auf 25 – also 17 weniger. Jedes Rad geht höchstens dreimal.',
      'Mit 8ern und 5ern allein kommt man nie auf genau 17 – Blau muss mit dazu. Rot einmal und Gelb dreimal sind 23 weniger …',
      'Rot einmal (−8), Gelb dreimal (−15), Blau zweimal (+6) – oder Rot 2×, Gelb 2×, Blau 3×.',
    ] };
  }
  if (!f.waterAsked) return { id: 'talk', lines: ['Jetzt mit dem Heizer reden.', 'Den Heizer anklicken und mit ihm sprechen.'] };
  if (!f.plan && !f.watered) return { id: 'plan', lines: ['Wo prüft der Heizer den Wasserstand?', 'Das Wasserstandsglas über der Pumpe benutzen.'] };
  if (!f.connected && !f.watered) return { id: 'pipes', lines: ['Die Pumpe öffnen und die Rohre drehen. Erst unten herum, dann oben über das Leck.', 'Ab dem ersten Feld: runter, rechts, hoch, rechts, zweimal runter und nach rechts zur Pumpe. Dampf aufdrehen.'] };
  if (!f.watered) {
    return { id: 'water', lines: [
      'Die Pumpe zieht nur bergab. Wenn die Kohlen nach vorne rutschen, sofort die Speisepumpe benutzen.',
      'Neben der Pumpe stehen bleiben und warten. Bergab geht es im letzten Drittel der Runde, eine Weile vor dem Tunnel.',
    ] };
  }
  if (!f.lockerOpen) return { id: 'talk2', lines: ['Noch einmal mit dem Heizer reden.', 'Den Heizer anklicken und mit ihm sprechen.'] };
  if (!f.photoSeen) return { id: 'photo', lines: ['Sieh dir das Spindfoto im Inventar an. Achte auf den Ärmel.'] };
  return { id: 'door', lines: ['Auf dem Foto aus dem Spind – am Ärmel des jungen Schaffners steht eine Nummer. Genau hinsehen.', 'Die Dienstnummer am Ärmel auf dem Foto: 317.'] };
}
