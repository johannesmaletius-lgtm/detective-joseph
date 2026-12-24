import { inSight } from './finalePuzzles.js';
import { button, label } from './art/finalePanel.js';
import { drawCab, prepareCab } from './art/wagon24Cab.js';
import { ENDING } from '../audio/music.js';
import {
  CANDLE_SPOT, STONE_EVERY, KICKS, LAST_CHANCE, PRACTICE_TARGET, FINAL_TARGET, MIRA_WAGONS, OCCUPIED, PADDLE_SPOT, TREE_STAR, TREE_TOP, drawDoorPasses, drawFinal, drawPanel, drawSnow, prepareHands, drawStubeLife, drawWindowRun,
  panelSpots, panelSwitch, stoneAt, signalResult, visibleMarker,
} from './art/wagon24.js';
import { createProcessionFilm, prepareProcessionFilm } from './art/wagon24Film.js';
import { createCreditsFilm, prepareCreditsFilm } from './art/wagon24Credits.js';
import { PixelLayer } from '../effects/pixelLayer.js';
import * as hitSpark from '../effects/pixelfx/fx/impacts/hit-spark.js';
import * as collectBurst from '../effects/pixelfx/fx/pickups/collect-burst.js';
import * as dustPuff from '../effects/pixelfx/fx/detective/dust-puff.js';
import * as fallingDust from '../effects/pixelfx/fx/detective/falling-dust.js';
import { offerCheckpoint } from '../advent/checkpoint.js';
import { restore24, save24 } from './wagon24Progress.js';
import { preloadConductorCap } from '../player/conductorCap.js';
import { finale as conductorRoom } from '../scene/finale.js';
import { drawCandles, prepareStation } from './art/wagon24Tunnel.js';
import { duoView, lanternView, stationView } from './wagon24Views.js';
import { drawNoSeal, prepareRoomProps } from './art/wagon24RoomProps.js';
import { ROOMS, roomTips, visit, wagonOf, waiting } from './wagon24Rooms.js';
import { playAusgang, preloadAusgang } from './ausgang3d.js';
import { finishWagon, hintFor, inTunnel, skipIntro, tunnels, wagonIntro } from './wagonCommon.js';
import { showThanks } from '../ui/thanks.js';

// ============================================================================================
//  TÜR 24 – Heiligabend (Finale): Schaffnerabteil, zu zweit mit dem anderen Joseph in der Lok
// ============================================================================================
//
// DIE RÄTSEL
//   1. Mütze aufsetzen (die Mütze des Schaffners an der Garderobe).
//   2. Letzte Durchsage: an der Lautsprecheranlage nur die Wagen einschalten, in denen noch jemand
//      sitzt – Bruno (4), Ilse (5), Barkeeper (7, Herr K. ist schon fort), Moll (12), Mira (15 oder 20),
//      Heizer (21) – und dann selbst den Ruf sprechen. Joseph sagt nur, OB etwas nicht stimmt, nicht was.
//      Niemand kommt: Jeden hält noch eine Sache fest. Das Pult ist ab jetzt der Wagenplan (trainMap).
//   3. Der Rundgang (wagon24Rooms.js), Reihenfolge frei. Jeder gibt am Ende eine Kerze und macht das Licht aus:
//        Bruno: Kochplan · Oma Ilse: Strickmuster (Nonogramm) · Barkeeper: der letzte Bericht ·
//        Herr Moll: vier Lochblätter · Heizer: Warnfahne · Mira: der Bahnsteig.
//   4. Eine Laterne für sechs: alle in 24 Ticks bis vor das Tor. Die zwei Langsamsten gehen zusammen.
//      Danach Abschiede und der Bahnhof um 23:46, für jeden geht ein Fenster an.
//   5. Die Plombe am roten Hebel („Sicherung gegen Fehlbedienung“) mit der Lochzange vom Schreibtisch öffnen.
//      Dahinter: zu zweit an der Weiche, viermal dieselbe Leitung treffen. Sein Links ist Josephs Rechts.
//      Die Regeln stehen in wagon24Puzzles.js, die Bedienung in wagon24Views.js, die Bilder in art/wagon24Views.js
//      und art/wagon24Tunnel.js. Nach jedem Abschnitt wird ein Zwischenstand gemerkt.
//   6. Am Fenster die Kilometersteine zählen (Zahlen nur an den vollen Kilometern, dazwischen alle 100 m eine
//      Tafel ohne Zahl – die siebte nach „24“) und genau bei 24,7 Miras Kelle heben und gleichzeitig ins
//      Mikrofon der Lautsprecheranlage „Jetzt!“ rufen – der andere Joseph sieht vorne keinen Stein (die
//      Stirnlampe der Lok ist im Tunnel aus), er hört den Ruf in der Lok. Vorne zieht er, hinten Joseph –
//      der leere Ringzug zerbricht.
//   7. Schluss: warme Stube, Joseph ist der Schaffner, Mira: „Papa, du bist ja wach!“
//      Sechs Kerzen brennen schon am Baum, die siebte zündet er an. Die Wanduhr zeigt eine spätere Uhrzeit und tickt.
//
// ANIMATIONEN (animations-toolkit, Paket „Abschied“ + „Ankunft“; Rätsel und Lösungen unverändert)
//   - Schaffnerstimme UND Josephs eigene Durchsage kommen aus dem Lautsprecher: es knistert am Trichter
//     (pixelfx radio-static, Merker speakerLive, Ambience aus src/scene/conductorCar.js), das Licht flackert.
//   - Mütze: Messingglanz am leeren Haken. Pult: Messingfunke an JEDEM umgelegten Schalter (verrät nichts);
//     erst nach der richtigen Durchsage leuchten die eingeschalteten Lämpchen nacheinander grün auf.
//   - Die Fahrgäste gehen: Schattenrisse im warmen Licht hinter dem Türfenster (drawDoorPasses), dann ein
//     Schattentheater-Film (Lemo-Opuscar „Shadow Puppetry“, art/wagon24Film.js): Bruno, der Barkeeper,
//     Herr Moll und der Heizer steigen aus und gehen ins Licht des Tunnels, der Heizer dreht sich um und
//     winkt. Danach geht Oma Ilse am Türfenster vorbei. Klick = Satz weiter, Rechtsklick = Film aus.
//   - Plombe: der rote Hebel zittert, Metallfunke und Staub. Entgleisen: harte Stöße, Funken an den Rädern
//     (pixelfx), Staub von der Decke, Tunnellampen gehen eine nach der anderen aus, Glassplitter fliegen ins
//     Abteil (kleine eigene Wurfphysik – die Idee aus React Three Rapier, ohne Bibliothek).
//   - Stube: die Baumkerzen flackern und leuchten im Takt der Schlussmusik (librosa: tools/music-beats.py ende
//     → assets/music/ende.beats.json), draußen schneit es; die letzte Kerze: Funke am Docht, ein goldener
//     Schein läuft den Baum hinunter, der Strohstern glitzert.
//   - Abspann (Lemo-Opuscar „Firefly Pointillism“, art/wagon24Credits.js): die Kerze wird zum führenden
//     Licht, Schnee wird zum Ring mit 24 Wagen, die nacheinander aufleuchten, der Ring wird zur Bahnhofsuhr
//     (23:47), der Zug fährt ein: „Alle sind angekommen.“ Klick überspringt.
//   - Danke von Johannes (ui/thanks.js) mit Knopf zur Jo Arcade (arcade/), nach der Endkarte.

const VOICE = '#a6f0b6';
const SPEAKER = { x: 420, y: 120 };

// Eine Stimme aus dem Lautsprecher (der Schaffner oder Josephs eigene Durchsage): es knistert am Trichter,
// das Licht im Abteil flackert (wie in Wagen 18)
async function overSpeaker(story, line) {
  story.flags.speakerLive = true;
  story.motion.flickerNow();
  let talking = true;
  (async () => {
    while (talking) {
      await story.wait(0.5 + Math.random() * 0.9);
      if (talking) story.motion.flickerNow();
    }
  })();
  try {
    await story.speak(line, { at: SPEAKER, color: VOICE });
  } finally {
    talking = false;
    story.flags.speakerLive = false;
  }
}

const sceneFx = (story, module, options) => story.scene?.ambience?.pixels?.spawn(module, { scale: 2, seed: Math.floor(Math.random() * 1e6), ...options });
const BRASS_SPARK = ['#3a2408', '#8a5a1a', '#c9902e', '#f0c060', '#ffe6a0', '#fff6d8', '#ffffff'];
const BRASS_GLINT = ['#1a1006', '#3a2408', '#6a4a14', '#a8822e', '#e8cc7c', '#f6e2a8', '#fff6d8', '#ffffff'];
const GREEN_GLINT = ['#06140a', '#0e3a1a', '#1a6a30', '#2ea84a', '#62e07a', '#a8f5b4', '#dcffe2', '#ffffff'];
const GOLD_GLINT = ['#2a1404', '#6a3a0a', '#b8701a', '#f0a830', '#ffd270', '#ffeaa8', '#fff8e0', '#ffffff'];
const STEEL_SPARK = ['#202428', '#5a6470', '#a8b4c0', '#dfe6ee', '#ffffff', '#ffffff', '#ffffff'];
const WHEEL_SPARK = ['#4a1a08', '#a8401a', '#f07a20', '#ffb040', '#ffe080', '#fff4c0', '#ffffff'];

// Der rote Hebel zittert (Ausschnitt des Hintergrundbilds, wird nur gemalt, solange er zittert)
let shakeUntil = 0;
function paintLever(story) {
  return (ctx, x, y, w, h) => {
    const left = shakeUntil - story.motion.time;
    if (left <= 0) return;
    const scene = story.scene;
    const source = scene.scaledBackground?.canvas ?? scene.background;
    if (!source) return;
    const bg = scene.data.background;
    const kx = source.width / bg.width, ky = source.height / bg.height;
    const a = Math.min(1, left / 0.7);
    const dx = Math.sin(story.motion.time * 70) * 2.2 * a;
    const dy = Math.sin(story.motion.time * 53) * 0.8 * a;
    ctx.drawImage(source, (x - bg.x) * kx, (y - bg.y) * ky, w * kx, h * ky, x + dx, y + dy, w, h);
    if (!story.flags.sealCut) return;
    ctx.save();
    ctx.translate(dx, dy);
    drawNoSeal(ctx);
    ctx.restore();
  };
}

// Fahrgäste hinter dem Türfenster: { start (story.motion.time), kind }
let passes = [];
function passBy(story, kind, delay = 0) {
  passes.push({ start: story.motion.time + delay, kind });
}

// Takt der Schlussmusik (librosa, tools/music-beats.py ende) – wird einmal geladen
let beats = null;
let ausgang = null; // der 3D-Ausgang nach dem Entgleisen (src/story/ausgang3d.js), lädt unsichtbar im Hintergrund
function loadBeats() {
  beats ??= fetch('assets/music/ende.beats.json').then((res) => (res.ok ? res.json() : null)).then((data) => { beats = data; }).catch(() => null);
}
function currentBeat(story) {
  const at = story.game?.music?.position?.();
  const list = beats?.beats;
  if (at === null || at === undefined || !list?.length) return null;
  if (at < list[0][0]) return { index: 0, age: 1, strength: 0 };
  let lo = 0, hi = list.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (list[mid][0] <= at) lo = mid;
    else hi = mid - 1;
  }
  return { index: lo, age: at - list[lo][0], strength: list[lo][1] };
}

// Was im Schaffnerabteil selbst gemalt wird (auch nach jeder Rückkehr aus einem anderen Wagen)
function setupCar(story) {
  shakeUntil = 0;
  passes = [];
  story.scene.paintSpot('redLever', paintLever(story));
  story.scene.paintSpot('doorPasses', (ctx) => drawDoorPasses(ctx, passes, story.motion.time));
}

export const wagon24 = {
  flags: {},
  startItems: ['flashlight', 'paddle'],

  setup(story) {
    story.flags.speakerLive = false;
    story.pieces = {}; // angefangene Rätsel bleiben stehen, wenn man die Nahansicht schließt
    setupCar(story);
    ausgang?.dispose();
    ausgang = preloadAusgang(); // lädt und backt schon jetzt, während der Spieler die Rätsel löst
    prepareCab();
    prepareStation();
    prepareRoomProps();
    prepareHands();
    prepareProcessionFilm();
    prepareCreditsFilm();
    loadBeats();
  },
  recap: [
    'Der Tunnel ist kein Ende, er ist der Ausgang. Herr Tick ging hinaus in den Schnee und sagte: „Danke, Junge.“',
    'Ich habe niemanden gerettet. Ich habe sie festgehalten. Die anderen sitzen noch im Zug.',
    'Der andere Joseph ist der Schaffner – ich, nur älter. Weiche 7 braucht zwei Hebel gleichzeitig: vorne in der Lok (mit dem Lok-Schlüssel) und hier den roten – „Sicherung gegen Fehlbedienung“.',
    'Sein Brief am Tor: „Wer ruft, muss bleiben.“ Wenn alle draußen sind, muss der Zug selbst aus dem Ring – Weiche 7, zu zweit, bei 24,7. Danach holt die Nacht niemanden mehr.',
    'Miras Kelle: „Damit du uns nach Hause bringst.“',
    'Der Tunnel: vierundzwanzig Ticks. Bei fünfundzwanzig wird es nicht mehr hell. Es ist so weit.',
  ],

  async intro(story) {
    if (await offerCheckpoint(story)) return resume(story);
    await wagonIntro(story, {
      number: 24,
      title: 'Heiligabend',
      lines: [
        'Zurück im Schaffnerabteil. Heiligabend.',
        'Vierundzwanzig Ticks im Tunnel. Viel Zeit bleibt nicht mehr.',
        'Diesmal weiß ich, was zu tun ist.',
      ],
      firstTunnelIn: 140,
    });
    await story.cutscene(async () => {
      story.sound('speaker');
      await overSpeaker(story, 'Bist du so weit, Junge? Ich stehe in der Lok. Der Schlüssel steckt.');
      await story.say('Ja. Ich bin so weit.');
    });
  },

  async skipIntro(story) {
    if (await offerCheckpoint(story)) return resume(story);
    skipIntro(story, 140);
  },

  hotspots: {
    coat: {
      look: (story) => story.say(story.flags.capOn ? 'Der Mantel des Schaffners. Die Mütze habe ich auf.' : 'Der Mantel des Schaffners. Und seine Mütze.'),
      use: (story) => putOnCap(story),
    },
    speaker: {
      look: 'Die Lautsprecheranlage. Von hier ruft man die Fahrgäste.',
      use: (story) => (touring(story) ? trainMap(story) : announce(story)),
    },
    book: { look: 'Das Dienstbuch. Am 24. Dezember: getauscht.' },
    keyboard: { look: 'Das Schlüsselbrett. Der Haken „Lok“ ist leer – der Schlüssel steckt vorne.' },
    plan: { look: 'Der Gleisplan. Weiche 7 – der Weg aus dem Ring.' },
    punch: {
      look: 'Die Lochzange vom Schreibtisch.',
      use: async (story) => {
        if (story.has('punch') || story.flags.sealCut) return story.say('Die habe ich schon benutzt.');
        story.give('punch');
        await story.say('Die Lochzange. Damit bekomme ich die Plombe auf.');
      },
    },
    redLever: {
      look: (story) => story.say(story.flags.sealCut ? 'Der rote Hebel für Weiche 7. Die Plombe ist ab.' : 'Der rote Hebel für Weiche 7. Verplombt.'),
      use: (story) => pullRed(story),
      items: { punch: (story) => cutSeal(story), paddle: (story) => pullRed(story) },
    },
    window: {
      look: (story) => story.say(inTunnel(story) ? 'Draußen der Tunnel. Und Kilometersteine, einer nach dem anderen.' : 'Draußen Schnee. Und Kilometersteine, einer nach dem anderen.'),
      use: (story) => watchStones(story),
      items: { paddle: (story) => watchStones(story) },
    },
    door: {
      look: (story) => story.say(story.flags.farewell ? 'Sie sind alle gegangen. Der Zug ist leer.' : 'Die Tür nach hinten. Dort sitzen die anderen.'),
      use: (story) => (touring(story) ? trainMap(story) : story.say('Ich bleibe hier. Hier werde ich gebraucht.')),
    },
    mira: { look: 'Mira.', use: (story) => story.speakAs('mira', 'Kommst du nach, Papa?') },
  },

  hint: (story) => hintFor(story, currentGoal(story)),

  onTunnel(story, inside) {
    if (inside) story.flags.tunnels = tunnels(story) + 1;
  },
};

// ============================================================================================
//  1. Mütze
// ============================================================================================

async function putOnCap(story) {
  const f = story.flags;
  if (f.capOn) return story.say('Die Mütze sitzt.');
  preloadConductorCap();
  f.capOn = true;
  story.sound('pickup');
  sceneFx(story, collectBurst, { x: 850, y: 168 + 60, palette: BRASS_GLINT }); // Ursprung des Effekts liegt 60 px unter seiner Mitte
  await story.say('Ich setze die Mütze des Schaffners auf. Sie passt. Natürlich passt sie.');
  story.note('Ich trage die Mütze des Schaffners.');
  save24(story);
}

// ============================================================================================
//  2. Die letzte Durchsage
// ============================================================================================

async function announce(story) {
  const f = story.flags;
  if (f.farewell) return story.say('Sie sind alle gegangen. Der Zug ist leer.');
  if (!f.capOn) return story.say('Erst die Mütze. Wenn ich sie rufe, dann als Schaffner.');
  f.on ??= [];
  const state = { on: f.on };
  const pixels = new PixelLayer();
  const result = await story.view('picture', {
    state,
    opaque: true,
    draw: (ctx, view) => {
      drawPanel(ctx, view.state);
      pixels.draw(ctx);
    },
    update: (dt) => pixels.update(dt),
    spots: panelSpots(),
    area: { x: 150, y: 70, w: 980, h: 600 },
    help: 'Klicken: Wagen ein- oder ausschalten, dann Durchsage sprechen  ·  Rechtsklick: zurück',
    onClick: async (spot, view) => {
      const s = view.state;
      if (spot.id === 'speak') {
        const missing = OCCUPIED.some((n) => !s.on.includes(n)) || !MIRA_WAGONS.some((n) => s.on.includes(n));
        const wrong = s.on.some((n) => !OCCUPIED.includes(n) && !MIRA_WAGONS.includes(n));
        if (MIRA_WAGONS.filter((n) => s.on.includes(n)).length > 1) return story.say('Mira kann nicht gleichzeitig in zwei Wagen sitzen.');
        if (!s.on.length) return story.say('Erst die Wagen einschalten, in denen noch jemand sitzt.');
        if (wrong) {
          story.sound('wrong');
          return story.say('Nein. In einem dieser Wagen sitzt niemand mehr.');
        }
        if (missing) {
          story.sound('wrong');
          return story.say('Es fehlt noch jemand. Ich darf niemanden zurücklassen.');
        }
        // richtig: die eingeschalteten Lämpchen leuchten nacheinander grün auf, dann geht die Durchsage raus
        story.sound('power');
        const lamps = [...s.on].sort((a, b) => a - b);
        for (const n of lamps) {
          const lamp = panelSwitch(n);
          pixels.spawn(collectBurst, { x: lamp.x + 30, y: lamp.y - 30 + 60, scale: 2, palette: GREEN_GLINT, seed: n * 13 });
          story.tone(520 + lamps.indexOf(n) * 70, { duration: 0.25, type: 'sine', gain: 0.03 });
          await story.wait(0.12);
        }
        await story.wait(0.5);
        view.close(true);
        return;
      }
      const n = Number(spot.id.slice(1));
      s.on = s.on.includes(n) ? s.on.filter((m) => m !== n) : [...s.on, n];
      f.on = s.on;
      save24(story);
      story.sound('click');
      // Messingfunke am Kippschalter – bei jedem, ob richtig oder nicht
      const sw = panelSwitch(n);
      pixels.spawn(hitSpark, { x: sw.x - 6, y: sw.y + 6, scale: 1, aim: -1.4, height: 5, palette: BRASS_SPARK, seed: Math.floor(Math.random() * 1e6) });
    },
  });
  pixels.clear();
  if (result !== true) return;
  f.announced = true;
  await theCall(story);
}

// Niemand kommt. Aus jedem Wagen antwortet jemand, warum es gerade nicht geht.
const REASONS = [
  'Bruno: „Unmöglich! Um 23:47 muss alles auf dem Tisch stehen.“',
  'Heizer: „Und wer hält dann die Warnfahne?“',
  'Herr Moll: „Ich kann nicht aufhören. Hier steht kein Schluss.“',
  'Der Barkeeper: „Zwei Gläser sind noch voll.“',
  'Oma Ilse: „… nur noch diese eine Reihe …“',
  'Mira: „Ich warte auf Papa.“',
];

async function theCall(story) {
  await story.cutscene(async () => {
    story.sound('speaker');
    await story.say('Ich drücke den Knopf und spreche:');
    await overSpeaker(story, '„Liebe Fahrgäste. Hier spricht der Schaffner.“');
    await overSpeaker(story, '„Bruno. Ilse. Herr Moll. Mira. Und alle anderen. Bitte zum Tunnel.“');
    await overSpeaker(story, '„Es ist Zeit, nach Hause zu gehen.“');
    await story.wait(2.2);
    await story.say('Nichts. Niemand kommt.');
    for (const reason of REASONS) {
      story.sound('speaker');
      await overSpeaker(story, reason);
    }
    await story.say('Die Tür steht offen, und keiner geht hindurch. Jeden hält noch etwas fest.');
    await story.say('Dann rufe ich nicht mehr. Dann gehe ich hin.');
    await story.say('Eine leere Laterne nehme ich mit. Der Weg durch den Tunnel ist dunkel. Ein Licht für sechs.');
  });
  story.note('Niemand kommt zum Tunnel. Jeden hält noch eine Sache fest. Ich gehe zu jedem hin. Die Lautsprecheranlage ist mein Wagenplan: Wo eine Lampe leuchtet, sitzt noch jemand.');
  save24(story);
  await trainMap(story);
}

// ============================================================================================
//  3. Der Rundgang: das Pult ist der Wagenplan
// ============================================================================================

const touring = (story) => Boolean(story.flags.announced && !story.flags.farewell);

async function trainMap(story) {
  const f = story.flags;
  const names = Object.fromEntries(waiting(story).map((who) => [wagonOf(who), who]));
  const everybody = !waiting(story).length;
  const on = [...Object.keys(names).map(Number), ...(everybody ? [23] : [])];
  const spots = panelSpots().flatMap((spot) => {
    const n = Number(spot.id.slice(1));
    if (names[n]) return [{ ...spot, who: names[n], label: `Wagen ${n}: ${ROOMS[names[n]].name}` }];
    if (n === 23 && everybody) return [{ ...spot, who: 'tunnel', label: 'Wagen 23: Wartungsgang' }];
    return n === 18 && f.room ? [{ ...spot, who: 'back', label: 'Zurück ins Schaffnerabteil' }] : [];
  });
  const state = { time: 0 };
  const where = await story.view('picture', {
    state, opaque: true, staysInDark: true, spots,
    draw: (ctx) => {
      drawPanel(ctx, { on });
      drawCandles(ctx, f.helped?.length ?? 0, state.time);
    },
    update: (dt) => { state.time += dt; },
    onClick: ({ who }, view) => { story.sound('click'); view.close(who); },
    onMiss: () => {},
    help: everybody ? 'Alle Lampen sind aus. Weiter geht es im Wartungsgang (23)' : 'Lampe anklicken: hingehen  ·  Rechtsklick: zurück',
  });
  if (where === 'back') return backToCar(story);
  if (where === 'tunnel') return oneLantern(story);
  if (where && where !== f.room) return visit(story, where, trainMap);
}

async function backToCar(story) {
  if (!story.flags.room) return;
  await story.fadeOut(0.5);
  story.sound('door');
  story.flags.room = null;
  await story.game.enterRoom(conductorRoom, wagon24.hotspots);
  setupCar(story);
  await story.fadeIn(0.7);
}

// Zwischenstand laden: Es geht immer im Schaffnerabteil weiter
async function resume(story) {
  const f = story.flags;
  const started = f.startedAt;
  skipIntro(story, 140);
  Object.assign(f, { startedAt: started, room: null, miraHere: false, speakerLive: false });
  if (f.capOn) preloadConductorCap();
  restore24(story);
  if (f.signalDone) return finale(story);
  const left = waiting(story).length;
  if (!f.announced) return story.say('Wo war ich? Ach ja. Die letzte Durchsage.');
  await story.say(f.farewell ? 'Wo war ich? Ach ja. Im leeren Zug.' : left ? `Wo war ich? Ach ja. ${['', 'Einer sitzt', 'Zwei sitzen', 'Drei sitzen', 'Vier sitzen', 'Fünf sitzen', 'Alle sechs sitzen'][left]} noch im Zug.` : 'Wo war ich? Ach ja. Alle sechs sind bereit für den Tunnel.');
}

// ============================================================================================
//  4. Eine Laterne für sechs, die Abschiede und der Bahnhof
// ============================================================================================

// Mira: in der Tür (hinten) und gleich davor
const MIRA_DOOR = [648, 410];
const MIRA_SPOT = [700, 452];

async function oneLantern(story) {
  const f = story.flags;
  await backToCar(story);
  if (!f.gathered) {
    await story.cutscene(async () => {
      story.sound('footsteps');
      passBy(story, 'plain', 0.3);
      passBy(story, 'hat', 1.5);
      passBy(story, 'plain', 2.9);
      await story.wait(0.8);
      await story.say('Schritte im ganzen Zug. Ruhige Schritte. Einer nach dem anderen gehen sie nach hinten, zum Tunnel.');
      story.sound('footsteps');
      passBy(story, 'bun', 0);
      await story.wait(0.6);
      await story.say('Oma Ilse mit ihrem Strickzeug. Im Vorbeigehen zupft sie mir den Schal zurecht: „Steht dir immer noch, Junge.“');
      // Mira kommt durch die Tür herein und bleibt dort stehen
      const mira = story.character('mira');
      await story.walkTo(600, 610, 'right');
      mira.moveTo(...MIRA_DOOR, 0);
      mira.alpha = 0;
      f.miraHere = true;
      story.sound('door');
      mira.fade(1, 0.5);
      await mira.moveTo(...MIRA_SPOT, 1);
      mira.pose = 'front';
      story.faceToward(mira);
      await story.say('Mira bleibt an der Tür stehen. Die anderen warten mit der Laterne.');
      await story.speakAs('mira', 'Papa?');
      await story.speakAs('mira', 'Kommst du nach, Papa?');
      await story.say('Papa. Zum ersten Mal klingt das Wort nicht falsch.');
      await story.say('… Ja, Mira. Ich komme nach. Versprochen.');
      await story.speakAs('mira', 'Dann geh ich schon mal vor. Mama wartet.');
      // Sie geht zu den anderen zurück, bevor die gemeinsame Tunnelpassage beginnt.
      const going = mira.moveTo(...MIRA_DOOR, 1.2);
      await story.wait(0.7);
      await mira.fade(0, 0.6);
      await going;
      f.miraHere = false;
      mira.alpha = 1;
      mira.pose = 'front';
      await story.say('Sechs Leute, eine Laterne. Der Wartungsgang ist so eng, dass nur zwei zusammen gehen können. Und das Licht reicht für vierundzwanzig Ticks.');
      await story.say('Bis vor das Gittertor. Erst danach gehen sie hinaus. Wer draußen ist, kommt nicht zurück.');
    });
    f.gathered = true;
    save24(story);
  }
  if (!(await lanternView(story))) return;
  await farewells(story);
}

async function farewells(story) {
  const f = story.flags;
  await story.cutscene(async () => {
    await story.say('Alle sechs stehen vor dem Tor. Beim vierundzwanzigsten Tick. Kein einziger zu viel.');
    await procession(story, 'Bruno mit seiner Schürze. Der Barkeeper. Herr Moll. Der Heizer, der mir zuzwinkert.');
    await story.say('Durchs Fenster sehe ich den Bahnhof. Zum ersten Mal hält der Nebel nicht dagegen.');
    await stationView(story, [
      [[], 'Martha wartet. Neben ihr Herr K. Und Herr Tick mit einem kleinen Mädchen an der Hand.'],
      [[0], 'Bruno ist da. Im Bahnhof geht ein Fenster an.'],
      [[1, 2, 3], 'Der Barkeeper. Herr Moll. Der Heizer.'],
      [[4], 'Oma Ilse.'],
      [[5], 'Und Mira.'],
      [[], 'Sechs Fenster sind hell. Die Bahnhofsuhr zeigt 23:47. Genau wie bei Herrn Tick. Jetzt fehlen nur noch wir zwei.'],
    ]);
  });
  f.farewell = true;
  story.note('Alle Fahrgäste sind draußen. Miras Abschied vor dem gemeinsamen Weg: „Kommst du nach, Papa?“ – „Ja. Versprochen.“ Die Bahnhofsuhr zeigt 23:47. Jetzt muss der Zug selbst aus dem Ring: Weiche 7, der rote Hebel.');
  save24(story);
}

// Der Schattentheater-Film (art/wagon24Film.js): die Fahrgäste gehen ins Licht des Tunnels. Josephs Satz
// kommt, sobald Bruno aus dem Zug steigt. Klick = Satz weiter, Rechtsklick = Film aus.
async function procession(story, line) {
  const film = createProcessionFilm({
    onLamp: () => story.sound('match'),
    onStep: () => { story.sound('clapper'); story.sound('footsteps'); },
    onLeave: (i) => story.tone([523, 659, 784, 1047][i], { duration: 1.4, type: 'sine', gain: 0.035 }),
  });
  let open = true;
  const closed = story.view('picture', {
    opaque: true,
    staysInDark: true,
    backdrop: 1,
    spots: [],
    draw: (ctx) => film.draw(ctx),
    update: (dt, view) => {
      film.update(dt);
      if (film.finished) view.close(true);
    },
    onMiss: () => story.game.speech.skip(),
    help: '',
  }).then(() => { open = false; });
  await story.wait(1.4);
  if (open) await story.say(line);
  await closed;
}

// ============================================================================================
//  5. Plombe und Weiche zu zweit, 6. Kilometerstein und Kelle
// ============================================================================================

async function cutSeal(story) {
  const f = story.flags;
  if (!f.farewell) return story.say('Erst müssen alle aus dem Zug. Vorher stelle ich keine Weiche.');
  f.sealCut = true;
  story.remove('punch');
  story.sound('snap');
  shakeUntil = story.motion.time + 0.6;
  sceneFx(story, hitSpark, { x: 1144, y: 494, scale: 1, aim: -0.6, height: 5, palette: STEEL_SPARK });
  sceneFx(story, dustPuff, { x: 1150, y: 560, width: 30 });
  await story.say('Knips. Der Draht ist durch, das Bleisiegel fällt zu Boden.');
  await story.say('Unter dem Hebel klappt ein Kasten auf. Vier Gläser, vier kleine Hebel. Und Seite 7 aus dem Dienstbuch.');
  story.sound('speaker');
  await overSpeaker(story, 'Hier vorne hängt derselbe Kasten, Junge. Weiche 7 gibt erst nach, wenn wir viermal dieselbe Leitung treffen. In der Kurve siehst du mich am Fenster. Ich halte dir Tafeln hoch.');
  story.note('Plombe ab. Dahinter ein Kasten mit vier Gläsern und vier Hebeln, in der Lok hängt der gleiche. Er hält mir Tafeln hoch: seine Gläser, von links nach rechts, so wie er sie sieht.');
  save24(story);
  await switchBox(story);
}

const pullRed = (story) => (story.flags.sealCut ? switchBox(story) : story.say('Die Plombe hält ihn fest. Ich brauche etwas, um den Draht durchzuknipsen.'));

// Der rote Hebel: erst der Kasten zu zweit, dann der Blick auf die Kilometersteine
async function switchBox(story) {
  const f = story.flags;
  if (f.duoDone) return watchStones(story);
  if (!(await duoView(story))) return;
  f.duoDone = true;
  story.sound('chain');
  shakeUntil = story.motion.time + 0.6;
  await story.say('Viermal dieselbe Leitung. Tief unter dem Boden löst sich etwas Schweres.');
  await overSpeaker(story, 'Damals, bei Kilometer vierundzwanzig Komma sieben, bog der Zug falsch ab. Seitdem wiederholt er die letzte Fahrt. Ich habe versucht, dich festzuhalten, anstatt dir zu vertrauen.');
  await story.say('Wer ruft, muss bleiben. Wir wollten die Fahrt festhalten, um die anderen zu retten. Stattdessen haben wir sie gefangen gehalten. Darum können wir nicht einfach durch die Tür gehen wie sie.');
  await overSpeaker(story, 'Jetzt sind alle in Sicherheit. Nur noch der Ring hält uns beide fest. Wenn wir beide loslassen, könnte er endlich enden.');
  await story.say('Die Zeitung vom nächsten Tag. Das war die Zukunft, in der wir verschwunden blieben. Aber jetzt können wir es anders machen.');
  await story.say('Diesmal zusammen.');
  story.sound('speaker');
  await overSpeaker(story, 'Ich bin bereit. Von hier vorne sehe ich keinen Stein – die Stirnlampe der Lok ist aus. Heb die Kelle und ruf „Jetzt!“ ins Mikrofon, dann ziehe ich. Bei 24,7 – nicht früher, nicht später.');
  story.note('Weiche 7 ist entriegelt. Vorne in der Lok sieht er keinen Stein – die Stirnlampe ist aus. Genau bei Kilometer 24,7 hebe ich die Kelle und rufe ins Mikrofon der Lautsprecheranlage „Jetzt!“. Dann zieht er.');
  save24(story);
}

// Dieselbe Fensterfahrt und derselbe Takt wie später. Die Probe betätigt keinen Hebel.
async function rehearsal(story) {
  const f = story.flags;
  const start = { ...PADDLE_SPOT, label: 'Probe starten' };
  const signal = { ...PADDLE_SPOT, label: 'Zeichen geben' };
  const state = { t: 0, running: false, lastCue: null, feedback: 'Nach dem Stein 23 die dritte kleine Tafel treffen.' };
  const retry = (message) => {
    state.running = false;
    state.feedback = message;
    state.t = 0;
    state.lastCue = null;
  };
  const ok = await story.view('picture', {
    state, backdrop: 1, staysInDark: true, opaque: true,
    spots: () => [state.running ? signal : start],
    help: 'Nur zur Probe  ·  Der Hebel bleibt gesperrt',
    draw: (ctx) => {
      drawWindowRun(ctx, state);
      const { phase, full } = stoneAt(state.t);
      const visible = state.running && !full && inSight(phase);
      ctx.fillStyle = '#171c21';
      ctx.fillRect(0, 554, 1280, 166);
      label(ctx, 'PROBELAUF   ·   23,3', 640, 119, 30);
      const count = Math.floor(state.t / STONE_EVERY);
      label(ctx, state.running ? (full ? 'Stein 23' : 'Tafel ' + count + (visible ? '  ·  im Sichtfenster' : '  ·  am Rand')) : state.feedback, 505, 620, 25);
      button(ctx, state.running ? signal : start, visible);
    },
    update: (dt) => {
      if (!state.running) return;
      state.t += dt;
      const count = stoneAt(state.t).index;
      if (count > PRACTICE_TARGET) retry('Die dritte Tafel ist vorbei. Noch einmal.');
      else tickMarker(story, state);
    },
    onClick: (spot, view) => {
      if (!state.running) { state.running = true; return; }
      const result = signalResult(state.t, PRACTICE_TARGET);
      if (result === 'early') return retry('Zu früh. Erst die dritte kleine Tafel nach Stein 23.');
      if (result === 'late') return retry('Die dritte Tafel ist vorbei. Noch einmal.');
      if (result !== 'ok') return retry('Richtige Tafel, aber zu nah am Rand. In der Mitte antippen.');
      view.close(true);
    },
  });
  if (!ok) return;
  f.rehearsed = true;
  save24(story);
  story.note('Probe geschafft. Im Ernstfall nach Stein 24 sieben Tafeln zählen. Erst wenn die siebte im Fenster steht, die Kelle heben.');
  await story.say('Das war die Probe. Beim nächsten Blick aus dem Fenster gilt es. Sieben Tafeln nach der 24.');
}

// Ein Klick pro Tafel im Sichtfenster, in Probe und Ernstfall identisch, ohne Lösungs-Ton.
function tickMarker(story, state) {
  const marker = visibleMarker(state.t);
  if (marker === null || marker === state.lastCue) return;
  state.lastCue = marker;
  story.sound('click');
}

async function watchStones(story) {
  const f = story.flags;
  if (!f.farewell) return story.say('Erst müssen alle Fahrgäste aus dem Zug.');
  if (!f.sealCut) return story.say('Der rote Hebel ist noch verplombt. Erst die Plombe ab.');
  if (!f.duoDone) return story.say('Erst der Kasten unter dem roten Hebel. Weiche 7 ist noch verriegelt.');
  if (!f.rehearsed) return rehearsal(story);
  const state = { t: 0, raised: false, derail: null, lastCue: null };
  const sounds = new Set();
  const once = (name, at) => {
    if (state.derail >= at && !sounds.has(name + at)) {
      sounds.add(name + at);
      story.sound(name);
    }
  };
  const pixels = new PixelLayer();
  const result = await story.view('picture', {
    state,
    backdrop: 1,
    opaque: true,
    staysInDark: true,
    draw: (ctx, view) => {
      if (state.derail !== null && state.derail < 1.15) return drawCab(ctx, state.derail);
      drawWindowRun(ctx, view.state);
      pixels.draw(ctx);
    },
    spots: () => (state.raised ? [] : [PADDLE_SPOT]),
    help: 'Kilometersteine zählen – bei 24,7 die Kelle heben und „Jetzt!“ rufen  ·  Rechtsklick: zurück',
    update: (dt, view) => {
      const s = view.state;
      // Die erste Tafel darf nicht während der Einblendung vorbeiziehen.
      if (view.fadeIn >= 1 || s.derail !== null) s.t += dt;
      pixels.update(dt);
      if (s.derail !== null) {
        // Das Entgleisen: Hebel, Bremsen, Krachen – dann weißer Blitz und Stille
        const before = s.derail;
        s.derail += dt;
        // Funken an den Rädern (immer wieder, immer mehr), bei jedem Stoß Staub von der Decke
        if (Math.floor(s.derail * (6 + s.derail * 4)) !== Math.floor(before * (6 + before * 4)) && s.derail < 2.6) {
          pixels.spawn(hitSpark, { x: 200 + Math.random() * 880, y: 500, scale: 2, aim: -Math.PI / 2 + (Math.random() - 0.5) * 1.4, height: 10, palette: WHEEL_SPARK, seed: Math.floor(Math.random() * 1e6) });
        }
        for (const [at] of KICKS.slice(2)) {
          if (before < at && s.derail >= at) for (const x of [260, 640, 1020]) pixels.spawn(fallingDust, { x, y: 30, scale: 2, width: 90, count: 26, seed: Math.floor(Math.random() * 1e6) });
        }
        if (before < 1.62 && s.derail >= 1.62) story.sound('shatter');
        once('lever', 0.62);
        if (state.derail < 0.1) story.game.music.stop(1.2);
        if (story.game.effects.hasSample('derail')) once('derail', 0.3); // Bremsen, Kreischen, Krachen (Datei)
        else {
          once('brake', 0.5);
          once('crash', 1.4);
          once('crash', 2.3);
        }
        if (s.derail > 3.3) view.close('ok');
        return;
      }
      if (s.t > LAST_CHANCE && !s.raised) view.close('missed');
      else tickMarker(story, s);
    },
    onClick: async (spot, view) => {
      const s = view.state;
      if (s.raised) return;
      s.raised = true;
      const signal = signalResult(s.t, FINAL_TARGET);
      if (signal !== 'ok') {
        view.close(signal === 'early' || signal === 'edgeEarly' ? 'wrong:early' : 'wrong:late');
        return;
      }
      s.derail = 0;
      f.signalDone = true;
      save24(story);
      story.sound('speaker'); // „Jetzt!“ geht über das Mikrofon nach vorne in die Lok
      view.help = '';
      await story.speak('Jetzt!');
      while (view.isOpen && s.derail < 1.15) await story.wait(0.05);
      if (view.isOpen) await story.say('Der Ring bricht auseinander!');
    },
  });
  // Ein Rechtsklick mitten im Entgleisen hält es nicht mehr auf
  if (state.derail !== null) return finale(story);
  if (result === false) return;
  story.sound('wrong');
  await story.say(result === 'missed' ? 'Zu spät! Der Stein ist vorbei.' : `Falsch! Ich habe zu ${result === 'wrong:early' ? 'früh' : 'spät'} „Jetzt!“ gerufen.`);
  story.sound('speaker');
  await overSpeaker(story, 'Ruhig, Junge. Noch wird es hell. Noch eine Runde. Bei 24,7.');
}

// ============================================================================================
//  7. Schluss
// ============================================================================================

async function finale(story) {
  const f = story.flags;
  // Stille, Schnee – und langsam die Lichter draußen
  story.game.speech.finish();
  story.game.music.stop(1.5);
  story.sceneVolume = 0;
  // Erst der Gang durch den zerstörten Wagen bis zur Tür (3D). Klappt etwas nicht, geht es wie bisher mit der Stille weiter.
  if (!f.arrivalReached) {
    const walked = await playAusgang(ausgang);
    const snow = { time: 0, handAt: null };
    const falling = story.view('picture', {
      state: snow,
      backdrop: 1,
      opaque: true,
      staysInDark: true,
      draw: (ctx, view) => drawSnow(ctx, view.state),
      spots: [],
      help: '',
      update: (dt, view) => {
        view.state.time += dt;
      },
      onMiss: () => story.game.speech.skip(),
    });
    story.game.views.picture.age = 1; // sofort ganz zeigen – sonst blitzt kurz das Abteil zwischen Weiß und Schnee auf
    ausgang?.dispose(walked === 'fertig' ? 2.2 : 0); // das Weiß der Tür löst sich langsam in die dunkle Stille auf
    ausgang = null;
    story.scenes += 1; // wie eine Zwischensequenz: Joseph läuft nicht los
    try {
      await story.wait(1.8);
      if (story.game.views.picture.isOpen) await story.say('Stille.');
      await story.wait(0.8);
      if (story.game.views.picture.isOpen) await story.say('Schnee.');
      await story.wait(1.2);
      snow.handAt = snow.time;
      if (story.game.views.picture.isOpen) await story.say('Irgendwo in der Stille greift eine Hand nach meiner. Eine ältere Hand. Sie fühlt sich an wie meine eigene.');
      await story.wait(1.8);
    } finally {
      story.scenes -= 1;
    }
    // schwarz zwischen Schnee und Stube (sonst blitzt beim Wechsel kurz das Abteil auf)
    story.game.overlay.fade = 1;
    story.game.views.picture.close();
    await falling;
    f.arrivalReached = true;
    save24(story);
  } else {
    ausgang?.dispose();
    ausgang = null;
    story.game.overlay.fade = 1;
  }
  // Erst erzählt Joseph, wo er aufgewacht ist – danach lässt sich die letzte Kerze anzünden.
  // (Früher kamen diese Sätze nur bei einem Klick neben die Kerze und gingen leicht verloren.)
  const state = { lit: Boolean(f.candleLit), time: 0, ready: false, readyAt: null, litAt: null, beat: null, hour: 0, minute: 12 };
  let chooseCandle;
  const candleChosen = new Promise((resolve) => { chooseCandle = resolve; });
  const pixels = new PixelLayer();
  const room = {
    state,
    backdrop: 1,
    opaque: true,
    staysInDark: true,
    draw: (ctx, view) => {
      drawFinal(ctx, view.state);
      drawStubeLife(ctx, view.state);
      pixels.draw(ctx);
    },
    spots: () => (state.lit || !state.ready ? [] : [CANDLE_SPOT]),
    update: (dt, view) => {
      view.state.time += dt;
      view.state.beat = currentBeat(story);
      pixels.update(dt);
      // der goldene Schein erreicht den Strohstern: er glitzert
      const since = state.litAt === null ? -1 : state.time - state.litAt;
      if (since >= 0.48 && !state.starGlint) {
        state.starGlint = true;
        pixels.spawn(collectBurst, { x: TREE_STAR[0], y: TREE_STAR[1] + 60, scale: 2, palette: GOLD_GLINT, seed: 24 });
      }
    },
    help: '',
    onClick: (spot, view) => {
      if (!state.ready || state.lit) return;
      state.lit = true;
      f.candleLit = true;
      save24(story);
      state.litAt = state.time;
      room.help = '';
      view.help = '';
      pixels.spawn(hitSpark, { x: TREE_TOP[0] - 4, y: TREE_TOP[1] + 12, scale: 1, aim: -Math.PI / 2, height: 6, palette: GOLD_GLINT.slice(1), seed: 7 });
      story.sound('match');
      story.sound('shimmer');
      // Die Wahl einmalig festhalten. Der folgende Abschied hängt NICHT an dieser View-Instanz.
      chooseCandle();
    },
    onMiss: () => {
      story.game.speech.skip();
    },
  };
  // Esc, Rechtsklick und das X dürfen weder die Kerze noch Miras Abschied überspringen.
  // Wird die Nahansicht geschlossen, öffnet sie sich mit DEMSELBEN Zustand wieder.
  // Nur der eigentliche Ablauf (unten) beendet sie: kein alter Klick-Callback schließt eine neue View.
  let roomFinished = false;
  const shown = (async () => {
    let reopened = false;
    while (!roomFinished) {
      const shownAgain = story.view('picture', room);
      if (reopened) story.game.views.picture.age = 1;
      await shownAgain;
      reopened = true;
    }
  })();
  story.sceneVolume = 1;
  story.fadeIn(1.2);
  story.game.music.play(ENDING, 1.5); // warme Musik, Kaminfeuer
  await story.wait(1.6);
  if (!f.finalSaid) {
    for (const line of [
      'Später. Zu Hause.',
      'Eine warme Stube. Ein Weihnachtsbaum. Und ich – in meinem Sessel, mit Schnurrbart.',
      'Ich erinnere mich. An alles. An Martha, an Mira, an die Nacht am Bahnsteig. Ich bin nicht mehr zwei.',
      'Wir waren beide am richtigen Ort, im richtigen Moment. Endlich ging die Zeit wieder weiter.',
      'Mira: „Papa, du bist ja wach!“ Und in der Tür steht Martha und lacht.',
      'Mira nimmt meine Hand. „Weißt du noch, Papa? Das Haus vom Nikolaus!“ Natürlich weiß ich es noch.',
      'Aus der Küche ruft Oma Ilse, die Plätzchen sind fertig. Am Haken hängt meine Uniform.',
      'Am Baum brennen sechs Kerzen. Ich weiß genau, von wem jede einzelne ist.',
      'Oben auf dem Baum brennt eine Kerze noch nicht.',
    ]) {
      await story.say(line);
    }
    f.finalSaid = true;
    save24(story);
  }
  state.ready = true;
  state.readyAt = state.time;
  room.help = f.candleLit ? '' : 'Klicken: die letzte Kerze anzünden';
  story.game.views.picture.help = room.help;
  if (!f.candleLit) await candleChosen;
  await story.wait(1.5);
  await story.say('Die Wanduhr tickt. Schon nach Mitternacht. Zum ersten Mal seit einer Ewigkeit vergeht die Zeit.');
  await story.speak('Frohe Weihnachten, Papa.', { color: '#ffdfa6' });
  await story.wait(1.5);
  roomFinished = true;
  story.game.views.picture.close(true);
  await shown;
  pixels.clear();
  await credits(story);
  story.note('Ich bin zu Hause – und nicht mehr zwei. Mira, Martha, Oma Ilse, der Weihnachtsbaum. Am Bahnhof war es 23:47. Zu Hause geht die Uhr endlich weiter. Frohe Weihnachten.');
  await story.cutscene(async () => {
    await finishWagon(story, {
      number: 24,
      title: 'Frohe Weihnachten',
      lines: ['Die Ringbahn ist angekommen – um 23:47 Uhr, am Heiligabend.'],
      after: () => showThanks({ name: story.game.account.name }), // Johannes sagt Danke, dann geht es zur Arcade
    });
  });
}

// Abspann aus Lichtpunkten (art/wagon24Credits.js). Klick überspringt. Die Schlussmusik läuft weiter.
async function credits(story) {
  const notes = [523, 587, 659, 784, 880]; // Pentatonik, steigt mit jedem Wagen
  const film = createCreditsFilm({
    onGather: () => story.sound('shimmer'),
    onWagon: (k) => story.tone(notes[k % 5] * (Math.floor(k / 5) % 2 ? 2 : 1), { duration: 0.9, type: 'sine', gain: 0.03 }),
    onFlash: () => story.sound('shimmer'),
    onClock: () => story.sound('chime'),
    onTitle: () => story.sound('musicBox'),
  });
  story.scenes += 1; // wie eine Zwischensequenz: Joseph läuft nicht los
  try {
    await story.view('picture', {
      opaque: true,
      staysInDark: true,
      backdrop: 1,
      spots: [],
      draw: (ctx) => film.draw(ctx),
      update: (dt, view) => {
        film.update(dt);
        if (film.finished) view.close(true);
      },
      onMiss: (point, view) => view.close(true),
      help: '',
    });
  } finally {
    story.scenes -= 1;
    story.game.overlay.fade = 1; // bis zur Endkarte schwarz bleiben (kein Abteil dazwischen)
  }
}

// ============================================================================================
//  Tipps
// ============================================================================================

function currentGoal(story) {
  const f = story.flags;
  if (!f.capOn) return { id: 'cap', lines: ['Die Mütze des Schaffners hängt an der Garderobe.', 'Die Mütze von der Garderobe nehmen und aufsetzen.'] };
  if (!f.announced) {
    return { id: 'announce', lines: [
      'An der Lautsprecheranlage (der Trichter oben links) nur die Wagen einschalten, in denen noch jemand sitzt.',
      'Wer ist noch im Zug? Koch Bruno, Oma Ilse, der Barkeeper, Herr Moll, Mira und der Heizer. Herr K. und Herr Tick sind schon draußen.',
      'Wagen 4, 5, 7, 12, 15 (oder 20) und 21.',
    ] };
  }
  if (!f.farewell) {
    if (f.room && !(f.helped ?? []).includes(f.room)) return roomTips(f.room);
    if (waiting(story).length) return { id: 'tour', lines: ['An der Lautsprecheranlage (oder durch die Tür) komme ich zum Wagenplan. Wo eine Lampe leuchtet, sitzt noch jemand. Die Reihenfolge ist egal.', `Noch im Zug: ${waiting(story).map((who) => `${ROOMS[who].name} (${wagonOf(who)})`).join(', ')}.`] };
    return { id: 'lantern', lines: [
      'Auf dem Wagenplan leuchtet jetzt die 23. Mira ist die Schnellste. Aber wenn sie jeden einzeln begleitet, sind es 26 Ticks.',
      'Die zwei Langsamsten kosten nur einmal viel Zeit, wenn sie zusammen gehen. Dafür muss auf der anderen Seite schon jemand Schnelles stehen, der die Laterne zurückbringt.',
    ] };
  }
  if (!f.sealCut) return { id: 'seal', lines: ['Weiche 7 braucht zwei Hebel gleichzeitig – den in der Lok stellt der andere Joseph, den roten hier ich. Erst muss die Plombe ab.', 'Die Plombe am roten Hebel: Die Lochzange liegt auf dem Schreibtisch. Lochzange nehmen, dann auf den Hebel anwenden.'] };
  if (!f.duoDone) return { id: 'duo', lines: [
    'Am roten Hebel: Der andere Joseph steht mir gegenüber. Auf Seite 7 ist gezeichnet, wie die Leitungen laufen. Wo ist bei mir das, was bei ihm links ist?',
    'Seine Tafel von rechts nach links lesen. Dann liegt jedes Zeichen über meinem Glas mit derselben Leitung. In der Lok ist es genauso: Die Tafel ist die Spiegelung meiner Gläser.',
  ] };
  if (!f.rehearsed) return { id: 'practice', lines: ['Am Fenster erst den Probelauf starten. Der Hebel bleibt dabei gesperrt.', 'In der Probe bei der dritten kleinen Tafel nach 23 auf „Zeichen geben“ tippen, wenn „im Sichtfenster“ erscheint.'] };
  return { id: 'paddle', lines: [
    'Bei Kilometer 24,7 liegt Weiche 7. Vorne in der Lok sieht er die Steine nicht – die Stirnlampe ist aus. Ich muss ihm Bescheid geben.',
    'Am Fenster: Nur an den vollen Kilometern steht eine Zahl. Die kleinen Tafeln dazwischen stehen alle 100 Meter – von 23 bis 24 sind es neun.',
    'Nach dem Stein „24“ die kleinen Tafeln zählen: Bei der siebten die Kelle heben.',
  ] };
}
