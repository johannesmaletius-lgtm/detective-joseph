import { drawMap, openSpots } from './art/wagon23Map.js';
import { fitsRoute, fragments } from './finalePuzzles.js';
import { prepareViews } from './art/wagon23Views.js';
import { bridgeView, chamberView, gearView, handView, shoeView, strokeView, trailView, turntableView } from './wagon23Views.js';
import { offerCheckpoint, saveCheckpoint } from '../advent/checkpoint.js';
import { WalkArea } from '../navigation/walkArea.js';
import { DARK_JUNCTION, SMUDGED, TICK_SPOT, floorFor } from '../scene/serviceTunnel.js';
import { prepareTunnel } from './art/wagon23Tunnel.js';
import { finishWagon, hintFor, skipIntro, tunnels, wagonIntro } from './wagonCommon.js';
import { createExit, prepareExit } from './art/wagon23Exit.js';
import * as radioStatic from '../effects/pixelfx/fx/detective/radio-static.js';
import * as fallingDust from '../effects/pixelfx/fx/detective/falling-dust.js';
import * as hitSpark from '../effects/pixelfx/fx/impacts/hit-spark.js';

// ============================================================================================
//  TÜR 23 – Der Wartungsgang im Tunnel, mit Herrn Tick
// ============================================================================================
//
// DIE RÄTSEL
//   1. Diesmal hört Herr Tick den Ruf und geht wie im Schlaf in den Wartungsgang. Wer ihm ohne
//      Kopfhörer (aus dem Funkraum) folgt, gerät selbst in den Bann → Kopfhörer aufsetzen.
//   2. Der dunkle Gang verzweigt sich. An jeder Abzweigung hat der andere Joseph ein Kreidezeichen
//      hinterlassen – die vier Zeichen vom Türschloss aus Wagen 1:
//      Laterne links = links, Tunnel = geradeaus, Laterne rechts = rechts, Turm = am Ziel (das Tor).
//      Joseph deutet die Zeichen nicht – man sieht sie an der Wand. An zwei Abzweigungen (SMUDGED) hat
//      Herr Tick sie mit der Schulter verwischt: Dann hilft nur, was man schon weiß – auf dem richtigen
//      Weg hängen die Lampen in festen Abständen (wie auf den Filmbildern, Wagen 8), sonst unregelmäßig.
//      Bei einer Sackgasse geht es zur letzten Abzweigung zurück.
//   3. An fast jeder Abzweigung ist zuerst etwas im Weg (BLOCKS, Regeln in wagon23Puzzles.js):
//      0 Wasser      Herrn Ticks Spur über Steinplatten: links, rechts, beide Schuhe (er schaut auf die Uhr).
//                    Auf der Insel hört sie auf. Weiter geht es, wo jemand hin UND zurück gegangen ist –
//                    und sein Schuh passt Joseph genau.
//      1 Schranke    Rillenschloss: Haus vom Nikolaus, Doppelhaus, Weihnachtsbaum in einem Zug. In der vierten
//                    Gravur fehlt eine Rille, das lose Stück muss erst an die richtige Stelle (BD).
//      2 Kasten      Drei Lichtkammern (Light Up): alles hell, keine zwei Laternen leuchten sich an.
//      4 Steg        morsche Bohlen (wie Minesweeper).
//      5 Scheibe     Loren umrangieren, bis die Draisine mit Herrn Tick auf Gleis 12 steht.
//   4. Am Gittertor: Herrn Ticks Zahnrad aus Wagen 11 („Das wirst du vorne brauchen“) und das Doppelrad 20/10
//      auf die beiden oberen Achsen – viermal rechts, dann einmal links.
//   5. Joseph führt Herrn Tick an der Hand zur Schwelle. Weiter geht es erst, wenn er loslässt.
//   Kein Rätsel hat mit Hören zu tun. Nach jeder Abzweigung wird ein Zwischenstand gemerkt.
//
// ERGEBNIS: Draußen Schnee und Bahnhofslichter. Herr Tick geht hinaus, wird mit jedem Schritt älter
// und lächelt: „Danke, Junge.“ Joseph versteht: Der Tunnel ist wirklich der Ausgang.
//
// ANIMATIONEN (animations-toolkit, Stand 09.12.2026):
//   - pixelfx: Wassertropfen fallen von der Gewölbedecke in Pfützen (fx/detective/water-drip.js, Ambience der
//     Szene – an allen Abzweigungen gleich, weit weg von den Lampen, die ein Hinweis sind); Rauschen-Knistern
//     an Josephs Ohren beim Aufsetzen der Kopfhörer (radio-static); Funken und Staub, wenn das Zahnrad ins
//     Tor greift (hit-spark, falling-dust).
//   - Der Ruf: blasse grüne Schallringe ziehen von oben zu Herrn Tick (beim Ruf) bzw. zu Joseph (wenn er ohne
//     Kopfhörer losgeht) – paintSpot 'voice'.
//   - Höhepunkt: Statt der starren Ausgangskarte lebt das Bild, während Joseph erzählt (art/wagon23Exit.js):
//     Gitter hebt sich, Schnee weht herein, Herr Tick geht als Gegenlicht-Gestalt die Spur entlang, wird
//     krummer und weißhaarig und verschwindet zwischen den Flocken; die Bahnhofsuhr (23:47) glimmt.

const PATH = ['archLeft', 'ahead', 'archRight', 'ahead', 'archLeft', 'archRight']; // die sechs Abzweigungen vor dem Tor
const GATE = PATH.length; // nach der letzten Abzweigung steht man vor dem Tor
const BLOCKS = ['water', 'barrier', 'box', null, 'bridge', 'turntable']; // was an der Abzweigung im Weg ist
const AT = { water: 'atWater', barrier: 'atBarrier', box: 'atBox', bridge: 'atBridge', turntable: 'atTurntable' };
const VOICE = '#a6f0b6';
const CALL = '… Fahrgast Tick … bitte zum Tunnel …';
const CALL_FROM = { x: 640, y: 120 };
const GEAR = { x: 580, y: 300 };

const seed = () => Math.floor(Math.random() * 1e6);
const sceneFx = (story, module, options) => story.scene?.ambience?.pixels?.spawn(module, { scale: 2, seed: seed(), ...options });

// Schallringe der Stimme: von oben zu einem Ziel (Herr Tick oder Joseph), solange `until` nicht vorbei ist
const rings = { age: 0, until: 0, target: null };
function callRings(story, target, seconds) {
  rings.target = target;
  rings.until = rings.age + seconds;
}
function josephHead(story) {
  const p = story.player;
  return { x: p.x, y: p.y - story.scene.characterHeightAt(p.y) * 0.9 };
}
function tickChest(story) {
  const tick = story.character('tick');
  const head = tick.head(story.scene);
  return { x: head.x, y: head.y + 70 };
}

export const wagon23 = {
  flags: { junction: 0 },
  startItems: ['flashlight', 'paddle', 'gear', 'headphones'],
  recap: [
    'Der andere Joseph ist der Schaffner – älter, mit Schnurrbart. „Ich bin du. Der Tunnel ist kein Ende, er ist der Ausgang. Und du holst sie mir jede Runde zurück.“',
    'Ich habe ihm gesagt, dass er lügt.',
    'Herr Tick hat mir ein Zahnrad gegeben: „Das wirst du vorne brauchen.“ Aus dem Funkraum habe ich Kopfhörer.',
    'Der Tunnel: dreiundzwanzig Ticks. Noch zwei.',
  ],

  async intro(story) {
    if (await offerCheckpoint(story)) return resume(story);
    await wagonIntro(story, {
      number: 23,
      title: 'Der Wartungsgang',
      lines: ['Dreiundzwanzig Ticks Dunkelheit. Noch zwei.', 'Die Ticks zählen die Dunkelheit auf dem Weg zum Tor. Nicht die Minuten, die hier vergehen.'],
      firstTunnelIn: 140,
    });
    await theCall(story);
  },

  async skipIntro(story) {
    if (await offerCheckpoint(story)) return resume(story);
    skipIntro(story, 140);
    await theCall(story);
  },

  setup(story) {
    prepareExit();
    prepareViews();
    prepareTunnel();
    rings.age = 0;
    rings.until = 0;
    story.pieces = {}; // angefangene Rätsel bleiben stehen, wenn man die Nahansicht schließt
    setBlock(story);
    story.scene.paintSpot('voice', (ctx) => drawRings(ctx, story));
    story.scene.paintSpot('dark', (ctx) => drawDarkness(ctx, story));
  },

  update(story, dt) {
    rings.age += dt;
    if (story.flags.block !== 'box' && darkness > 0) darkness = Math.max(0, darkness - dt * 0.7);
    // Die vorhandene Durchsage wiederholt sich nur in Gesprächspausen.
    const { voices, speech } = story.game;
    if (story.flags.barrierLift) story.flags.barrierLift = Math.min(1, story.flags.barrierLift + dt / 1.6);
    if (story.flags.trolleyRoll) story.flags.trolleyRoll = Math.min(1, story.flags.trolleyRoll + dt / 5);
    if (!story.flags.headphonesOn && rings.age >= story.nextCall && !speech.line && !voices.playing) {
      voices.play(CALL);
      callRings(story, () => josephHead(story), 3.2);
      story.nextCall = rings.age + 9;
    }
  },

  hotspots: {
    tick: {
      look: 'Herr Tick. Er geht wie im Schlaf. Seine Augen sind offen, aber er sieht nichts.',
      use: async (story) => {
        await story.say('Herr Tick! Hören Sie mich?');
        await story.speakAs('tick', '… nach Hause … ich komme …');
      },
    },
    chalk: {
      look: (story) => story.say(signLine(story)),
      use: (story) => routeMap(story),
      items: { flashlight: (story) => lightChalk(story) },
    },
    archLeft: { look: (story) => story.say(archLine(story, 'Ein Seitengang nach links. Weiter hinten brennen Lampen.')), use: (story) => go(story, 'archLeft') },
    archRight: { look: (story) => story.say(archLine(story, 'Ein Seitengang nach rechts. Weiter hinten brennen Lampen.')), use: (story) => go(story, 'archRight') },
    ahead: { look: (story) => story.say(story.flags.junction >= GATE ? 'Hier ist das Tor. Weiter geht es nur hindurch.' : 'Der Hauptgang führt weiter geradeaus.'), use: (story) => go(story, 'ahead') },
    lamps: { look: 'Tunnellampen. Auf den Filmbildern im Kino hingen sie in festen Abständen.' },
    gate: {
      look: (story) => story.say(story.flags.junction >= GATE ? 'Ein Gittertor. Dahinter – Schnee? Im Mechanismus fehlt ein Zahnrad.' : 'Ganz hinten ein Gittertor. Aber dazwischen liegen noch Abzweigungen.'),
      use: (story) => (story.flags.junction >= GATE ? openGate(story) : go(story, 'ahead')),
      items: { gear: (story) => insertGear(story) },
    },
    water: {
      look: 'Der Gang ist überflutet. Nur Steinplatten schauen heraus. Auf jeder ist ein Schuhabdruck.',
      use: (story) => clear(story, crossWater),
    },
    barrier: {
      look: 'Eine Schranke. Im Schloss sind Rillen, darin läuft eine Stahlkugel. Die Form kenne ich doch …',
      use: (story) => clear(story, openBarrier),
    },
    box: {
      look: 'Ein Kasten mit einem Plan vom Gang. Drei Kammern, alle dunkel. Und ein Haufen kleiner Laternen zum Einstecken.',
      use: (story) => clear(story, lightTunnel),
    },
    bridge: {
      look: 'Ein Holzsteg über einem tiefen Schacht. Manche Bohlen sind morsch, und das sieht man ihnen nicht an.',
      use: (story) => clear(story, crossBridge),
    },
    turntable: {
      look: 'Eine Drehscheibe, überall stehen Loren. Und auf der Draisine sitzt Herr Tick und schläft.',
      use: (story) => clear(story, freeTrolley),
    },
    gearGap: {
      look: 'Eine leere Achse. Hier fehlt ein Zahnrad.',
      use: (story) => (story.flags.junction >= GATE ? openGate(story) : story.say('Hier gehört ein Zahnrad hin.')),
      items: { gear: (story) => insertGear(story) },
    },
  },

  items: {
    headphones: {
      look: (story) => putOnHeadphones(story),
    },
  },

  hint: (story) => hintFor(story, currentGoal(story)),

  onTunnel(story, inside) {
    if (inside) story.flags.tunnels = tunnels(story) + 1;
  },
};

// ============================================================================================
//  Der Ruf und die Kopfhörer
// ============================================================================================

async function theCall(story) {
  const f = story.flags;
  // Herr Tick ist schon drüben: Er kommt gerade von der letzten Steinplatte und geht am anderen Ufer weiter.
  // (Seine Abdrücke auf den Platten sind das erste Rätsel.)
  const tick = story.character('tick');
  const spot = [TICK_SPOT.x, TICK_SPOT.water];
  tick.moveTo(622, TICK_SPOT.water, 0);
  tick.alpha = 0;
  f.tickHere = true;
  tick.fade(1, 0.8);
  await story.cutscene(async () => {
    story.sound('speaker');
    const walking = tick.moveTo(...spot, 3);
    callRings(story, () => tickChest(story), 6);
    await story.speak(CALL, { at: { x: 640, y: 120 }, color: VOICE });
    await story.say('Nein! Herr Tick hat den Ruf gehört. Er geht einfach los – hier in den Wartungsgang.');
    await walking;
    tick.pose = 'front';
    await story.speakAs('tick', '… ich komme …');
    await story.say('Und die Stimme … sie zieht auch an mir. Meine Füße werden schwer …');
  });
  story.nextCall = rings.age + 0.6;
  story.note('Herr Tick hat den Ruf gehört und geht wie im Schlaf durch den Wartungsgang. Die Stimme zieht auch an mir.');
}

async function putOnHeadphones(story) {
  const f = story.flags;
  if (f.headphonesOn) return story.say('Die Kopfhörer sitzen. Ich höre nur noch Rauschen.');
  f.headphonesOn = true;
  story.game.voices.stop();
  story.sound('static');
  story.sound('footsteps');
  rings.until = Math.min(rings.until, rings.age);
  const head = josephHead(story);
  sceneFx(story, radioStatic, { x: head.x - 34, y: head.y + 30, scale: 3 });
  setTimeout(() => sceneFx(story, radioStatic, { x: head.x + 34, y: head.y + 28, scale: 3 }), 260);
  setTimeout(() => sceneFx(story, radioStatic, { x: head.x - 30, y: head.y + 34, scale: 3 }), 620);
  await story.say('Ich setze die Kopfhörer aus dem Funkraum auf. Rauschen – und die Stimme ist weg.');
  await story.say('Jetzt kann ich ihm folgen, ohne selbst einzuschlafen.');
  story.note('Kopfhörer auf: Die Stimme erreicht mich nicht mehr. An jedem zweiten Kreidezeichen die Karte ergänzen. Gleichmäßige Lampen zeigen den Weg.');
  saveCheckpoint(story);
  await story.say('Papierfetzen unter der Kreide! Ein Wartungsplan. Ich sollte mir die Zeichen an der Wand ansehen.');
}

// ============================================================================================
//  Die Abzweigungen
// ============================================================================================

async function routeMap(story) {
  const f = story.flags;
  if (f.block === 'box') return story.say('Zu dunkel. Erst brauche ich Licht im Gang.');
  if (!f.headphonesOn || f.junction >= GATE) return story.say(signLine(story));
  const route = f.route ??= [];
  const section = Math.floor(f.junction / 2);
  if (route.length > section) return story.say(fragments[route[section]].marks + '. ' + signLine(story));
  const id = await story.view('picture', {
    spots: openSpots(route), draw: (ctx) => drawMap(ctx, route),
    help: 'Klicken: das passende Kartenstück  ·  Rechtsklick: zurück',
    onClick: async (spot, view) => {
      if (fitsRoute(route, spot.id)) return view.close(spot.id);
      await story.say('Der Anfang muss zum letzten Ziel passen. Und jedes Loch steht für einen Schritt.');
    },
  });
  if (id === false) return;
  route.push(id);
  const piece = fragments[id];
  story.note(piece.from + ' → ' + piece.to + ': ' + piece.marks + '. Bei „Lampen“ dem gleichmäßigen Abstand folgen.');
  saveCheckpoint(story);
  await story.say(piece.marks + '. Zwei Abzweigungen, dann brauche ich das nächste Stück.');
}

function signLine(story) {
  const n = story.flags.junction;
  if (story.flags.block === 'box') return 'Hier ist alles dunkel. Ich sehe die Wand kaum.';
  if (n >= GATE) return 'Wieder ein Kreidezeichen. Ein anderes als bisher.';
  if (n === DARK_JUNCTION && story.flags.chalkLit !== n) return 'Hier ist die Lampe kaputt. Die Wand ist stockdunkel – ich sehe kein Zeichen.';
  if (SMUDGED[n] === 'all') return 'Verwischt. Herr Tick ist mit der Schulter an der Wand entlanggestreift.';
  if (SMUDGED[n]) return 'Halb verwischt. Die Laterne erkenne ich noch – aber der Rest ist weg.';
  if (n === 0) return 'Ein Kreidezeichen. Eins von den Zeichen vom Türschloss in Wagen 1!';
  return 'Wieder ein Kreidezeichen.';
}

async function lightChalk(story) {
  const f = story.flags;
  if (f.junction === DARK_JUNCTION) {
    f.chalkLit = f.junction;
    story.sound('click');
    await story.say('Taschenlampe an … da ist es!');
  }
  await story.say(signLine(story));
}

async function go(story, way) {
  const f = story.flags;
  if (!f.headphonesOn) {
    await story.cutscene(async () => {
      callRings(story, () => josephHead(story), 3.2);
      await story.say('Ich gehe ihm nach … die Stimme … so müde …');
      await story.fadeOut(1.2);
      await story.wait(0.8);
      story.player.x = 640;
      story.player.y = 680;
      f.junction = 0;
      story.fadeIn(1);
      await story.say('Wo bin ich? … Ich saß auf dem Boden. Fast wäre ich eingeschlafen. Ich brauche etwas gegen diese Stimme.');
    });
    if (!f.voiceNoted) {
      f.voiceNoted = true;
      story.note('Ohne Schutz vor der Stimme schlafe ich ein. Die Kopfhörer aus dem Funkraum!');
    }
    return;
  }
  if (f.junction >= GATE) {
    if (way === 'ahead') return story.say('Hier ist das Tor. Weiter geht es nur hindurch.');
    return story.say('Nein. Das Turmzeichen – hier ist das Ziel. Das Tor.');
  }
  if (f.block) return story.say(way === 'ahead' || !BEHIND[f.block] ? IN_THE_WAY[f.block] : BEHIND_LINE);
  if ((f.route?.length ?? 0) <= Math.floor(f.junction / 2)) {
    return story.say('Mir fehlt das nächste Kartenstück. Ich sehe unter dem Kreidezeichen links nach.');
  }
  if (f.junction === DARK_JUNCTION && f.chalkLit !== f.junction) return story.say('Ich muss die Wand mit der Taschenlampe beleuchten.');
  if (way !== PATH[f.junction]) {
    await story.cutscene(async () => {
      await story.say('Hier entlang …');
      await story.fadeOut(0.8);
      await story.wait(0.6);
      story.player.x = 640;
      story.player.y = 680;
      // Zurück an dieselbe Abzweigung. Karte und Licht bleiben erhalten.
      story.fadeIn(0.8);
      await story.say('Sackgasse. Und die Lampen hingen ganz unregelmäßig. Zurück zur letzten Abzweigung.');
    });
    if (!f.lostNoted) {
      f.lostNoted = true;
      story.note('Im Wartungsgang falsch abgebogen – in der Sackgasse hingen die Lampen ganz unregelmäßig. Die Kreidezeichen des anderen Joseph zeigen den Weg – es sind die Zeichen vom Türschloss aus Wagen 1.');
    }
    return;
  }
  await story.cutscene(async () => {
    story.sound('footsteps');
    await story.fadeOut(0.7);
    f.junction += 1;
    setBlock(story);
    saveCheckpoint(story);
    story.player.x = f.block ? 470 : 640; // das Hindernis nicht verdecken
    story.player.y = 680;
    story.player.facing = 'back';
    await story.wait(0.5);
    story.fadeIn(0.7);
    await story.say(f.junction >= GATE ? 'Da vorne ist Herr Tick – am Gittertor! Und an der Wand: wieder ein Zeichen.'
      : ARRIVAL[f.block] ? ARRIVAL[f.block]
      : f.junction === DARK_JUNCTION ? 'Herr Tick ist noch vor mir. Hier ist es dunkel – die Lampe an dieser Abzweigung ist kaputt.'
        : 'Herr Tick ist noch vor mir. Die nächste Abzweigung. Wieder ein Zeichen an der Wand.');
  });
}

// ============================================================================================
//  Was im Weg ist
// ============================================================================================

const IN_THE_WAY = {
  water: 'Hier komme ich nicht weiter, der Gang steht unter Wasser. Nur über die Steinplatten.',
  barrier: 'Erst muss die Schranke auf.',
  box: 'Im Dunkeln laufe ich nirgendwohin. An der Wand rechts glimmt ein Kasten.',
  bridge: 'Zwischen mir und dem Gang liegt ein Schacht. Ich muss über den Steg.',
  turntable: 'Die Loren versperren alles. Und Herrn Tick lasse ich hier nicht sitzen.',
};
// Die Seitengänge vorne sind trocken und frei. Joseph geht trotzdem nicht hinein, solange Herr Tick drüben steht.
const BEHIND = { water: true, barrier: true, bridge: true };
const BEHIND_LINE = 'Herr Tick ist da drüben. Erst muss ich zu ihm.';
// Am Tor brennen in den Seitengängen keine Lampen mehr, im Dunkeln sieht man nichts
function archLine(story, line) {
  const f = story.flags;
  if (f.junction >= GATE) return 'Nein. Das Turmzeichen – hier ist das Ziel. Das Tor.';
  return f.block === 'box' ? IN_THE_WAY.box : line;
}
const ARRIVAL = {
  box: 'Hier ist alles dunkel. Nur rechts an der Wand glimmt ein Kasten.',
  bridge: 'Ein Schacht. Der Steg darüber sieht nicht gut aus. Herr Tick ist trotzdem schon drüben.',
  turntable: 'Eine Drehscheibe. Da sitzt Herr Tick auf einer Draisine und schläft!',
};

let darkness = 0; // 0 … 1, solange der Verteilerkasten nicht stimmt

function setBlock(story) {
  const f = story.flags;
  const name = f.cleared === f.junction ? null : BLOCKS[f.junction] ?? null;
  f.block = name;
  // Die drei neuen Kammern zeigen kein Zahnradtor; im vertrauten Gang bleibt es anklickbar.
  f.gateVisible = !['water', 'bridge', 'turntable'].includes(name);
  for (const [key, flag] of Object.entries(AT)) f[flag] = key === name;
  f.puddles = name !== 'bridge'; // über dem Schacht gibt es keine Pfützen
  f.barrierLift = f.trolleyRoll = 0;
  // An der Drehscheibe sitzt er auf der Draisine (gemalt) und rollt danach voraus zum Tor
  f.tickHere = Boolean(f.headphonesOn || f.tickHere) && f.junction !== BLOCKS.indexOf('turntable') && name !== 'box';
  story.character('tick').moveTo(TICK_SPOT.x, TICK_SPOT[name] ?? TICK_SPOT.y, 0);
  if (name === 'box') darkness = 1;
  story.scene.walkArea = new WalkArea({ outline: floorFor(name) });
}

// Ein Hindernis angehen: erst die Kopfhörer, dann das Rätsel. solve() liefert true, wenn der Weg frei ist.
async function clear(story, solve) {
  const f = story.flags;
  if (!f.headphonesOn) return go(story, 'ahead');
  if (!(await solve(story))) return;
  const crossed = f.block === 'water' || f.block === 'bridge';
  const transition = crossed || f.block === 'turntable';
  await story.cutscene(async () => {
    f.cleared = f.junction;
    saveCheckpoint(story);
    await LEAVING[f.block]?.(story);
    if (transition) await story.fadeOut(0.6);
    setBlock(story);
    saveCheckpoint(story);
    if (crossed) {
      story.player.x = 640;
      story.player.y = 680;
      story.player.facing = 'back';
    }
    if (transition) story.fadeIn(0.8);
    await AFTER[BLOCKS[f.junction]]?.(story);
  });
}

// Was man noch am Hindernis selbst sieht, bevor der Weg frei ist
const LEAVING = {
  barrier: async (story) => {
    story.sound('creak');
    story.flags.barrierLift = 0.01;
    await Promise.all([story.say('Die Schranke geht hoch. Weiter.'), story.wait(1.7)]);
  },
  turntable: async (story) => {
    story.sound('chain');
    story.flags.trolleyRoll = 0.01;
    await story.say('Freie Fahrt. Die Draisine rollt von allein los.');
    await story.speakAs('tick', '… und einen hat sie mitgezählt, der noch gar nicht da war … meinen …');
    story.note('Herr Tick murmelt: „Einen Zug hat sie mitgezählt, der noch gar nicht da war. Meinen.“');
  },
};

// Herr Tick murmelt im Schlaf – drei Stücke von derselben Erinnerung
const AFTER = {
  water: async (story) => {
    await story.speakAs('tick', '… rote Schuhe … sie wollte immer nur die roten …');
    story.note('Herr Tick murmelt im Schlaf: „Rote Schuhe. Sie wollte immer nur die roten.“');
  },
  box: async (story) => {
    story.sound('power');
    await story.wait(1.2);
    await story.say('Licht! Bis ganz nach hinten. Und da steht er.');
    await story.speakAs('tick', '… jeden Abend am Fenster … sie hat die Züge gezählt …');
    story.note('Herr Tick murmelt: „Jeden Abend am Fenster. Sie hat die Züge gezählt.“');
  },
  bridge: async (story) => {
    await story.say('Drüben. Nicht nach unten sehen.');
  },
};

async function crossWater(story) {
  const f = story.flags;
  if (!f.island) {
    if (!(await trailView(story, 'tick'))) return false;
    f.island = true;
    saveCheckpoint(story);
    story.note('Herrn Ticks Spur über das Wasser: links, rechts, beide Schuhe – er bleibt immer stehen und schaut auf die Uhr. In der Mitte ist eine Insel.');
    await story.say('Eine Insel. Und hier hört Herrn Ticks Spur einfach auf.');
    await story.say('Daneben fängt eine andere an. Mit einer Kerbe im Absatz. Jemand hat ihn hinübergeführt.');
  }
  if (!f.shore) {
    if (!(await trailView(story, 'other'))) return false;
    f.shore = true;
    saveCheckpoint(story);
  }
  if (!(await shoeView(story))) return false;
  await story.say('Gleiche Größe. Gleiche Kerbe.');
  await story.say('Das sind meine Schuhe.');
  story.note('Die zweite Spur führt hin und zurück, immer wieder. Mein Schuh passt genau hinein, sogar die Kerbe im Absatz.');
  return true;
}

async function openBarrier(story) {
  if (!(await strokeView(story))) return false;
  story.note('Das Rillenschloss: Jede Rille genau einmal. Das Haus vom Nikolaus … Das habe ich mal jemandem beigebracht.');
  return true;
}

const lightTunnel = (story) => chamberView(story);
const crossBridge = (story) => bridgeView(story);
const freeTrolley = (story) => turntableView(story);

// Ohne die Laternen liegt der ganze Gang im Dunkeln, nur der Kasten glimmt
function drawDarkness(ctx, story) {
  if (darkness <= 0 || story.game.view) return;
  // beim Einschalten springt das Licht in Stufen an, wie eine Lampe nach der anderen
  const level = story.flags.block === 'box' ? 1 : Math.ceil(darkness * 5) / 5;
  const shade = ctx.createRadialGradient(984, 340, 40, 984, 340, 520);
  shade.addColorStop(0, `rgba(5, 4, 9, ${0.08 * level})`);
  shade.addColorStop(0.28, `rgba(5, 4, 9, ${0.7 * level})`);
  shade.addColorStop(1, `rgba(5, 4, 9, ${0.9 * level})`);
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 1280, 720);
}

// Zurück aus einem Zwischenstand
async function resume(story) {
  const started = story.flags.startedAt;
  skipIntro(story, 140);
  setBlock(story);
  story.flags.startedAt = started;
  await story.say('Wo war ich? Ach ja. Im Wartungsgang.');
}

// ============================================================================================
//  Das Tor
// ============================================================================================

async function openGate(story) {
  const f = story.flags;
  if (!(await gearView(story, Boolean(f.tickGear)))) {
    if (!f.tickGear) await story.say('In der Kiste ist kein Rad, das hier passt. Ich hatte doch eins dabei …');
    return;
  }
  await gateOpens(story);
}

async function insertGear(story) {
  const f = story.flags;
  if (f.junction < GATE) return story.say('So weit bin ich noch nicht.');
  if (!f.tickGear) {
    f.tickGear = true;
    story.remove('gear');
    story.sound('click');
    saveCheckpoint(story);
    await story.say('Herrn Ticks Zahnrad. Sechzehn Zähne. Mal sehen, wohin es gehört.');
  }
  await openGate(story);
}

async function gateOpens(story) {
  const f = story.flags;
  f.gearIn = true;
  await story.cutscene(async () => {
    await story.say('„Das wirst du vorne brauchen.“ Herrn Ticks Zahnrad. Es passt genau.');
    story.sound('chain');
    for (let i = 0; i < 30; i++) {
      f.gearTurn = (f.gearTurn ?? 0) + 0.1;
      // wo die Zähne ins Torrad greifen, sprühen Funken
      if (i % 8 === 2) sceneFx(story, hitSpark, { x: GEAR.x + 30, y: GEAR.y - 4, scale: 1, aim: -0.6 - Math.random() * 0.6 });
      await story.wait(0.04);
    }
    story.sound('creak');
    // das Tor ruckt: Staub rieselt vom Gitter
    sceneFx(story, fallingDust, { x: 640, y: 190, width: 110, count: 30 });
    setTimeout(() => sceneFx(story, fallingDust, { x: 560, y: 210, width: 60, count: 14 }), 300);
    setTimeout(() => sceneFx(story, fallingDust, { x: 720, y: 205, width: 60, count: 14 }), 500);
    await story.say('Die Zahnräder greifen ineinander – das Gitter hebt sich!');
    await story.say('Herr Tick schläft im Stehen. Ich nehme seine Hand.');
    await story.fadeOut(0.8);
    await handView(story);
    await story.fadeOut(0.6);
    await exitScene(story, [
      () => story.say('Schnee. Ein Feld. Und weit hinten die Lichter eines Bahnhofs.'),
      () => story.speakAs('tick', 'Ach … wie die Luft riecht. Nach Schnee.'),
      () => story.say('Herr Tick geht hinaus. Mit jedem Schritt wird er ein bisschen älter. Sein Rücken krümmt sich, seine Haare werden weiß. Er bekommt seine Jahre zurück.'),
      () => story.speakAs('tick', 'Jetzt weiß ich es wieder. Meine Tochter. Sie wartet am Bahnsteig. Sie hat immer gewartet.'),
      () => story.say('Weit hinten, über dem Bahnhof, leuchtet eine Uhr. Dreiundzwanzig Uhr siebenundvierzig.'),
      () => story.speakAs('tick', 'Danke, Junge.'),
      () => story.say('Er lächelt. Und dann ist er zwischen den Schneeflocken verschwunden.'),
      () => story.say('Der Tunnel ist wirklich der Ausgang. Ich habe niemanden gerettet. Ich habe sie festgehalten.'),
      () => story.say('Und die anderen sitzen noch im Zug.'),
    ]);
    story.note('Hinter dem Tor: Schnee und die Lichter eines Bahnhofs. Herr Tick ging hinaus, wurde mit jedem Schritt älter – er bekam seine Jahre zurück – und erinnerte sich: Seine Tochter wartet am Bahnsteig. Die Bahnhofsuhr zeigte 23:47. „Danke, Junge.“ Der Tunnel ist der Ausgang. Ich habe niemanden gerettet – ich habe sie festgehalten. Die anderen sitzen noch im Zug.');
    // Am Tor steckt ein Brief des anderen Joseph: warum es am Ende Weiche 7 braucht
    story.sound('paper');
    await story.card({
      kind: 'paper', wide: true,
      lines: [
        'Joseph. Jetzt hast du es gesehen. Der Tunnel ist der Ausgang.',
        'Wer ruft, muss bleiben. Nicht wegen des Knopfes: Ich habe versprochen, alle nach Hause zu bringen. Solange wir an dieser Fahrt festhalten, hält sie uns beide fest.',
        'Wer durch das Tor geht, steht um 23:47 am Bahnhof. Die vergessenen Lebensjahre kommen zurück, nicht die Jahre im Ring. Keiner muss wieder hinein.',
        'Wenn alle draußen sind, bleiben nur wir zwei. Dann muss der leere Zug aus dem Ring: Weiche 7. Danach holt die Nacht niemanden mehr.',
        'Allein habe ich es hundertmal versucht. Sie springt nur um, wenn vorne und hinten gleichzeitig gezogen wird.',
        'Morgen. Ruf sie hinaus. Dann der rote Hebel. Bei 24,7.',
      ],
      signature: '– J.',
    });
    story.note('Brief am Tor, in meiner Schrift: „Wer ruft, muss bleiben.“ Der Schaffner hat versprochen, alle heimzubringen. Wer durchs Tor geht, kommt um 23:47 an und erhält seine vergessenen Lebensjahre zurück. Wenn alle draußen sind, bleiben nur er und ich. Dann muss der Zug selbst aus dem Ring – Weiche 7, vorne in der Lok und hinten am roten Hebel gleichzeitig. Danach holt die Nacht niemanden mehr. „Morgen. Ruf sie hinaus. Bei 24,7.“');
    await finishWagon(story, {
      number: 23,
      title: 'Ende von Wagen 23',
      lines: ['Herr Tick ist hinausgegangen: „Danke, Junge.“', 'Der Tunnel ist wirklich der Ausgang – aber die anderen sitzen noch im Zug.'],
      nextTitle: 'an Heiligabend',
    });
  });
}

// Der Ausgang lebt (art/wagon23Exit.js), während die Sätze kommen: Satz n = Abschnitt n.
// Klick überspringt den Satz (wie sonst auch); danach wird es dunkel und das Bild schließt sich.
async function exitScene(story, lines) {
  await prepareExit();
  const exit = createExit();
  let close = null;
  const closed = story.view('picture', {
    opaque: true,
    staysInDark: true,
    stays: true, // Esc überspringt nur den Satz, sonst redet Herr Tick ohne Bild weiter
    backdrop: 1,
    spots: [],
    draw: (ctx) => exit.draw(ctx),
    update: (dt, view) => {
      exit.update(dt);
      close ??= () => view.close(true);
    },
    onMiss: () => story.game.speech.skip(),
    help: '',
  });
  story.fadeIn(1);
  story.sceneVolume = 0.18;
  for (const [i, line] of lines.entries()) {
    exit.stage(i);
    if (i === 2) await story.wait(2.4); // Tick geht erst ein paar Schritte in der Stille.
    await line();
  }
  await story.fadeOut(1);
  story.sceneVolume = 1;
  close?.();
  await closed;
}

// Blasse grüne Schallringe: wandern von oben zum Ziel und werden dabei größer und blasser
function drawRings(ctx, story) {
  const left = rings.until - rings.age;
  if (left <= 0 || !rings.target || story.game.view) return;
  const to = rings.target();
  const fade = Math.min(1, left / 0.8);
  ctx.save();
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i++) {
    const u = (rings.age * 0.45 + i / 4) % 1;
    const x = CALL_FROM.x + (to.x - CALL_FROM.x) * u, y = CALL_FROM.y + (to.y - CALL_FROM.y) * u;
    const r = 14 + u * 34;
    const a = 0.55 * Math.sin(u * Math.PI) * fade;
    if (a < 0.01) continue;
    const angle = Math.atan2(to.y - CALL_FROM.y, to.x - CALL_FROM.x);
    ctx.strokeStyle = `rgba(166, 240, 182, ${a})`;
    ctx.beginPath();
    ctx.arc(x, y, r, angle - 0.8, angle + 0.8);
    ctx.stroke();
    ctx.strokeStyle = `rgba(166, 240, 182, ${a * 0.4})`;
    ctx.beginPath();
    ctx.arc(x - Math.cos(angle) * 6, y - Math.sin(angle) * 6, r * 0.8, angle - 0.7, angle + 0.7);
    ctx.stroke();
  }
  ctx.restore();
}

// ============================================================================================
//  Tipps
// ============================================================================================

function currentGoal(story) {
  const f = story.flags;
  if (!f.headphonesOn) return { id: 'phones', lines: ['Die Stimme im Tunnel zieht an mir. Ich muss sie irgendwie ausblenden.', 'Die Stimme zieht auch an mir. Etwas, das die Ohren zuhält … die Kopfhörer aus dem Funkraum (Rechtsklick im Inventar).'] };
  if (f.block) return blockGoal(story);
  if (f.junction < GATE && (f.route?.length ?? 0) <= Math.floor(f.junction / 2)) {
    return { id: 'map' + f.junction, lines: ['Kreide links antippen. Am letzten Ziel ansetzen. Und unter der Kreide sind Abdrücke, so viele Löcher hat das richtige Stück.', 'Lok mit zwei Löchern, Brücke mit drei, Rad mit drei. Nach jeweils zwei Abzweigungen das nächste Stück wählen.'] };
  }
  if (f.junction < GATE) {
    return { id: 'maze', lines: [
      'An jeder Abzweigung ist ein Kreidezeichen an der linken Wand – die Zeichen vom Türschloss aus Wagen 1. Wo es verwischt ist: Wie hingen die Lampen auf den Filmbildern im Kino?',
      'Laterne links: links abbiegen. Tunnel: geradeaus. Laterne rechts: rechts abbiegen. Wo die Lampe kaputt ist: Taschenlampe auf die Wand. Verwischt: der Gang, in dem die Lampen in gleichen Abständen hängen (in den falschen hängen sie unregelmäßig oder sind kaputt).',
      'Der ganze Weg: links, geradeaus, rechts, geradeaus, links, rechts.',
    ] };
  }
  if (!f.tickGear) return { id: 'gear', lines: ['Das Gittertor hat einen Zahnradmechanismus. Fehlt da etwas?', 'Im Tor fehlt ein Zahnrad. Herrn Ticks Zahnrad im Inventar anklicken, dann die leere Achse.'] };
  return { id: 'gears', lines: [
    'Zwei Räder greifen nur, wenn sich ihre Zähne genau berühren. Herrn Ticks Rad gehört direkt neben die Kurbel, auf die obere Achse.',
    'Das Riegelrad liegt weiter vorne als die Kurbel. Dazwischen braucht es ein doppeltes Rad: zwanzig Zähne hinten, zehn vorne, auf die zweite obere Achse. Die unteren Achsen bleiben leer.',
  ] };
}

const CHAMBER_HINTS = [
  ['Fang bei der Null an: Daneben steht keine Laterne. Also überall ein Kreuz. Und wo eine Zahl nur noch so viele freie Nachbarn hat, stehen dort lauter Laternen.', 'Neben der Zwei ganz rechts sind nur zwei Felder frei. Auf beide gehört eine Laterne: darüber und links daneben.'],
  ['Die Drei oben hat nur drei freie Nachbarn. Und neben die Null kommt keine.', 'Wenn ein dunkles Feld nur noch von einer einzigen Stelle aus hell werden kann, muss dort eine Laterne hin.'],
  ['Zwei Felder liegen ganz allein zwischen Mauern: oben links und unten rechts. Die macht nur eine eigene Laterne hell. Und neben die Null kommt keine.', 'Wenn nichts mehr sicher ist: Stell probeweise eine Laterne hin. Bleibt dann irgendwo ein Feld für immer dunkel, war es falsch. Rückgängig, Kreuz drauf.'],
];

function blockGoal(story) {
  const f = story.flags;
  if (f.block === 'water') {
    if (!f.island) return { id: 'trail1', lines: ['Unten am Ufer sieht man, wie Herr Tick läuft. Er macht nicht nur links, rechts.', 'Links, rechts, beide Schuhe nebeneinander, und wieder von vorn. Unten rechts anfangen: Dort führt nur ein linker Schuh weiter.'] };
    return { id: 'trail2', lines: ['Wer jede Runde hinübergeht, muss auch wieder zurück.', 'Nur Platten betreten, auf denen Abdrücke in beide Richtungen zeigen. Los geht es auf der fünften Platte von links.'] };
  }
  if (f.block === 'barrier') return { id: 'stroke', lines: ['Zähl an jedem Punkt die Rillen. Wo es ungerade viele sind, muss man anfangen oder aufhören.', 'Beim Haus und beim Doppelhaus unten in einer Ecke anfangen, beim Weihnachtsbaum an einer der beiden mittleren Astspitzen. Im Tunnel dürfen nur Laterne und Tor ungerade sein: Das lose Stück gehört senkrecht zwischen den Punkt oben links und den Punkt genau darunter.'] };
  if (f.block === 'box') return { id: 'chamber' + (f.chambers ?? 0), lines: CHAMBER_HINTS[f.chambers ?? 0] };
  if (f.block === 'bridge') return { id: 'bridge', lines: ['Such eine Zahl, neben der genau so viele Bohlen noch zu sind. Die sind dann alle morsch: Kreuz drauf.', 'Hat eine Zahl schon alle ihre Kreuze, sind die übrigen Bohlen ringsum fest. So geht es ohne Raten bis zum Ende.'] };
  return { id: 'turntable', lines: ['Gleis vier und acht sind zum Zwischenparken da. Auf der vier darf Kohle stehen, aber nur kurz.', 'Kohle von zwei auf vier, Stein von zwei auf acht, Kohle von vier zurück auf zwei. Danach Gleis sechs genauso aufräumen.'] };
}
