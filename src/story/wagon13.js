import {
  CANDLE_SYMBOLS, LANTERN_WORD, PLAQUE_LINES, bellHook, candleFlame, candleSpots, drawBellNote, drawBells, drawChapelLight,
  drawFamilyPhoto, drawGlassLight, drawRubbing, drawSootyPlaque, drawStainedGlass, drawWreathCard, rubSpots,
} from './art/wagon13.js';
import { glow } from './art/common.js';
import { PixelLayer } from '../effects/pixelLayer.js';
import * as hitSpark from '../effects/pixelfx/fx/impacts/hit-spark.js';
import * as collectBurst from '../effects/pixelfx/fx/pickups/collect-burst.js';
import * as candleSmoke from '../effects/pixelfx/fx/detective/candle-smoke.js';
import * as fallingDust from '../effects/pixelfx/fx/detective/falling-dust.js';
import { NOTES } from './art/wagon12.js';
import { LETTERS, finishWagon, hintFor, inTunnel, skipIntro, tryCode, tunnels, waitForTunnel, wagonIntro } from './wagonCommon.js';

// ============================================================================================
//  WAGEN 13 – Die Kapelle (3. Advent, niemand da)
// ============================================================================================
//
// DIE RÄTSEL
//   1. Adventskranz mit zwölf Kerzen, auf jeder ein Zeichen für einen Wagen (Bank, Koffer, Brief,
//      Weinglas, Bett, Schirm, Whisky, Film, Spiegel, Trichter, Uhr, Note). „Zünde sie an in der
//      Reihenfolge deines Weges“ → Wagen 1 bis 12. Falsch → ein Luftzug, alle aus.
//      Dann springt die Schublade im Altar auf: Papier und Bleistift.
//   2. Die verrußte Gedenktafel abreiben: „Zum Gedenken an den Weihnachtszug vom 24. Dezember, der
//      seinen Bahnhof nie erreichte.“ Namen: Bruno, Ilse, K., Tick, Moll, Lokführer, Funker, Mira …
//      und J.
//   3. Die Laterne vom Ständer am Kranz anzünden und über den Abrieb halten: Durch winzige Löcher im
//      roten Glas fallen vier Lichtpunkte auf H – E – I – M (Joseph liest das Wort nicht vor).
//   4. Opferstock: Buchstabenschloss HEIM → das Familienfoto des Schaffners.
//   5. Drei Glocken (groß = G, links klein = H, rechts klein = A) im Anfang von Molls Lied:
//      G – A – H → die Tür geht auf. Die Töne stehen nicht mehr im Rückblick: Im Notizbuch steht nur der
//      Schluss aus Wagen 12 (D – H – A – G), der Anfang ist derselbe rückwärts.
//
// ANIMATIONEN (animations-toolkit, Skill wagen-aufwerten)
//   - pixelfx (src/effects/pixelfx): Streichholzfunke an jeder Kerze, beim Luftzug Rauchfäden aus allen
//     brennenden Kerzen (eigener Effekt fx/detective/candle-smoke.js), goldenes Funkeln und warmes
//     Aufglühen, wenn alle zwölf brennen; Graphitkrümel beim Abreiben, roter Funke beim Anzünden der
//     Laterne, Staub aus dem Opferstock, Staub vom Glockenbalken bei jedem Läuten (fx/detective/falling-dust.js).
//   - Die Glocken schwingen beim Läuten (ausgeschnitten mit tools/cut-bells.py, art/wagon13.js drawBells).
//   - Buntes Licht: Fährt draußen ein Licht vorbei, wandern farbige Flecken der Fenster über Bänke und
//     Boden (drawGlassLight), im Tunnel nicht.
//   Alles nur gemalt: Klickflächen, Rätsel und Lösungen sind unverändert, kein Effekt hängt an der Lösung.

const BELL_SONG = ['G', 'A', 'H'];

// Pixel-Effekte in den Nahansichten; die im Wagen laufen über die ambience der Szene.
const pixels = new PixelLayer();
const WARM = ['#2a1206', '#8a3a10', '#e0791c', '#ffb43a', '#ffe48a', '#fff6c8', '#ffffff'];
const RED = ['#1a0404', '#5a0a0a', '#b01a14', '#f04a2a', '#ff9a6a', '#ffd8c0', '#ffffff'];
const GOLD = ['#2a1d08', '#7a5a1c', '#c99a3a', '#f2cf72', '#fff0b8', '#fffbe8', '#ffffff'];
const GRAPHITE = ['#2a2a2e', '#3c3c42', '#55555c', '#6e6e76'];
const DUST = ['#3e3428', '#6a5a46', '#8c7a60', '#a89478'];
const seed = () => Math.floor(Math.random() * 1e6);
const sceneFx = (story, module, options) => story.scene?.ambience?.pixels?.spawn(module, { scale: 2, seed: seed(), ...options });
const swings = {}; // welche Glocke seit wann schwingt (Szenenzeit)
let wreathLitAt = null;

export const wagon13 = {
  flags: {},
  startItems: ['flashlight', 'gear'],
  recap: [
    'In jedem Tunnel springt alles zurück – nur was ich bei mir trage, bleibt. Jede Runde verschwindet ein Fahrgast.',
    'Eine Gestalt mit meinen Sachen führt die Fahrgäste in den Tunnel. Der Schaffner ruft sie. Herrn Tick habe ich gerettet.',
    'Musiksalon: Herr Moll hat sein Lied an einem Weihnachtsabend hier im Zug gespielt – für die Frau und die kleine Tochter des Schaffners. „Seitdem fährt der Zug im Kreis.“',
    'Der Tunnel dauert jetzt dreizehn Ticks. Er wird jede Runde länger.',
  ],

  setup(story) {
    const f = story.flags;
    f.lit ??= [];
    f.rubbed ??= PLAQUE_LINES.map(() => false);
    f.rings ??= [];
    wreathLitAt = null;
    for (const note of Object.keys(swings)) delete swings[note];
    story.scene.paintSpot('glass', (ctx) => drawStainedGlass(ctx));
    story.scene.paintSpot('light', (ctx) => {
      const time = story.motion.time;
      if (!story.isDark) drawGlassLight(ctx, time);
      drawChapelLight(ctx, {
        lit: f.lit.length, lanternLit: false, lanternTaken: f.lanternTaken, time,
        doneAge: wreathLitAt === null ? -1 : time - wreathLitAt,
      });
      drawBells(ctx, swings, time);
    });
  },

  async intro(story) {
    await wagonIntro(story, {
      number: 13,
      title: 'Die Kapelle',
      lines: [
        'Eine Kapelle. Mitten im Zug.',
        'Ein Adventskranz, drei Glocken … und eine Tafel voller Ruß.',
      ],
    });
  },

  skipIntro: (story) => skipIntro(story),

  hotspots: {
    wreath: {
      look: (story) => story.say(story.flags.wreathDone ? 'Alle zwölf Kerzen brennen.' : 'Ein Adventskranz mit zwölf Kerzen. Auf jeder ist ein kleines Zeichen eingeritzt.'),
      use: (story) => lightCandles(story),
      items: {
        lantern: (story) => lightLantern(story),
        litLantern: 'Die Laterne brennt schon.',
      },
    },
    bellG: bell('G', 'Die große Glocke.'),
    bellH: bell('H', 'Eine kleine Glocke, links.'),
    bellA: bell('A', 'Eine kleine Glocke, rechts.'),
    beam: { look: (story) => readBellNote(story) },
    plaque: {
      look: (story) => lookPlaque(story),
      use: (story) => (story.has('paperPencil') || story.flags.rubbingDone ? rubPlaque(story) : lookPlaque(story)),
      items: {
        paperPencil: (story) => rubPlaque(story),
        litLantern: (story) => lanternOnRubbing(story),
        lantern: 'Erst muss die Laterne brennen.',
        rubbing: (story) => readRubbing(story),
      },
    },
    altar: {
      look: (story) => story.say(story.flags.drawerOpen ? 'Der Altar. Die kleine Schublade ist offen.' : 'Ein Altar mit weißem Tuch. Darunter eine kleine Schublade ohne Griff.'),
      use: (story) => openAltar(story),
    },
    cross: { look: 'Ein schlichtes Holzkreuz.' },
    lilies: { look: 'Weiße Lilien. Sie duften, obwohl sie aus Wachs sind.' },
    offering: {
      look: (story) => story.say(story.flags.offeringOpen ? 'Der Opferstock ist offen.' : 'Ein Opferstock. Statt eines Schlitzes für Münzen: ein Schloss mit vier Buchstaben-Rädchen.'),
      use: (story) => openOffering(story),
    },
    lantern: {
      look: 'Eine Laterne mit Scheiben aus Buntglas. Sie brennt nicht.',
      use: async (story) => {
        story.flags.lanternTaken = true;
        story.give('lantern');
        await story.say('Ich nehme die Laterne. Im roten Glas sind winzige Löcher, wie Nadelstiche.');
      },
    },
    stand: { look: (story) => story.say(story.flags.lanternTaken ? 'Der Ständer. Die Laterne habe ich.' : 'Ein schmiedeeiserner Laternenständer.') },
    wallLamp: { look: 'Eine Wandlaterne. Fest angeschraubt.' },
    pews: {
      look: 'Hölzerne Kirchenbänke.',
      use: (story) => waitForTunnel(story, 'Ich setze mich in die Bank und warte auf den Tunnel …'),
    },
    stained: {
      look: (story) => story.say(story.isDark ? 'Im Tunnel ist das Buntglas schwarz.' : 'Buntglasfenster. Rot, gelb, blau, grün.'),
    },
    door: {
      look: (story) => story.say(story.flags.doorOpen ? 'Die Tür ist offen.' : 'Die Tür nach vorne. Darüber hängen die drei Glocken.'),
      use: (story) => (story.flags.doorOpen ? leaveWagon(story) : story.say('Zu. Kein Schloss, kein Griff. Nur die Glocken darüber.')),
    },
  },

  items: {
    rubbing: { look: (story) => readRubbing(story) },
    familyPhoto: { look: (story) => showPhoto(story) },
  },

  hint: (story) => hintFor(story, currentGoal(story)),

  async onTunnel(story, inside) {
    if (inside) {
      story.flags.tunnels = tunnels(story) + 1;
      story.game.closeViewsInDark();
    }
  },
};

// ============================================================================================
//  Adventskranz
// ============================================================================================

async function lightCandles(story) {
  const f = story.flags;
  if (f.wreathDone) return story.say('Alle zwölf brennen. Schön.');
  if (inTunnel(story)) return story.say('Im Dunkeln sehe ich die Zeichen nicht.');
  pixels.clear();
  let doneAt = null;
  const solved = await story.view('picture', {
    draw: (ctx, view) => {
      drawWreathCard(ctx, f.lit, view.age);
      if (doneAt !== null) {
        const k = Math.sin(Math.min(1, (view.age - doneAt) / 1.6) * Math.PI);
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        glow(ctx, 640, 380, 520, '255, 196, 110', 0.35 * k);
        ctx.restore();
      }
      pixels.draw(ctx);
    },
    update: (dt) => pixels.update(dt),
    spots: () => candleSpots().filter((spot) => !f.lit.includes(spot.wagon)),
    area: { x: 160, y: 60, w: 960, h: 620 },
    help: 'Kerze anklicken: anzünden  ·  Rechtsklick: zurück',
    onClick: async (spot, view) => {
      story.sound('match');
      const flame = candleFlame(spot.slot);
      pixels.spawn(hitSpark, { x: flame.x, y: flame.y, scale: 2, aim: -Math.PI / 2, height: 4, palette: WARM, seed: seed() });
      if (spot.wagon !== f.lit.length) {
        f.lit.push(spot.wagon);
        await story.wait(0.5);
        // Luftzug: aus jeder Kerze, die eben noch brannte, steigt ein Rauchfaden
        for (const wagon of f.lit) {
          const slot = candleSpots().find((s) => s.wagon === wagon).slot;
          const at = candleFlame(slot);
          pixels.spawn(candleSmoke, { x: at.x, y: at.y, scale: 2, drift: 10 + Math.random() * 10, seed: seed() });
        }
        f.lit = [];
        story.sound('sniff');
        await story.say(f.failedCandles ? 'Wieder ein Luftzug. Alle aus.' : 'Ein Luftzug – und alle Kerzen sind aus. Die Reihenfolge stimmt nicht.');
        f.failedCandles = true;
        return;
      }
      f.lit.push(spot.wagon);
      if (f.lit.length === 12) {
        story.sound('success');
        doneAt = view.age;
        pixels.spawn(collectBurst, { x: 640, y: 420, scale: 3, palette: GOLD, seed: 12 });
        await story.wait(1.6);
        view.close(true);
      }
    },
  });
  if (!solved) {
    if (!f.wreathSeen && !inTunnel(story)) {
      f.wreathSeen = true;
      await story.say('Auf jeder Kerze ein Zeichen: eine Bank, ein Koffer, ein Brief, ein Glas … Am Kranz hängt ein Kärtchen.');
      story.note('Adventskranz: zwölf Kerzen, jede mit einem Zeichen (Bank, Koffer, Brief, Weinglas, Bett, Schirm, Whisky, Film, Spiegel, Trichter, Uhr, Note). „Zünde sie an in der Reihenfolge deines Weges.“');
    }
    return;
  }
  f.wreathDone = true;
  wreathLitAt = story.motion.time;
  await story.say('Abteil, Gepäckwagen, Postwagen, Speisewagen … bis zum Musiksalon. Mein ganzer Weg.');
  story.sound('drawer');
  await story.say('Am Altar ist etwas aufgesprungen.');
  story.note('Die zwölf Kerzen brennen – in der Reihenfolge meines Weges, Wagen 1 bis 12. Am Altar ist eine Schublade aufgesprungen.');
}

async function openAltar(story) {
  const f = story.flags;
  if (!f.wreathDone) return story.say('Die Schublade hat keinen Griff. Sie geht nicht auf.');
  if (f.drawerOpen) return story.say('Die Schublade ist leer.');
  f.drawerOpen = true;
  story.give('paperPencil');
  await story.say('In der Schublade: dünnes Papier und ein weicher Bleistift. Ein Zettel: „Für die Tafel.“');
}

// ============================================================================================
//  Gedenktafel
// ============================================================================================

async function lookPlaque(story) {
  const f = story.flags;
  if (inTunnel(story)) return story.say('Im Dunkeln sehe ich nur Schwarz.');
  if (f.rubbingDone) return readRubbing(story);
  await story.card({ draw: drawSootyPlaque });
  if (!f.plaqueSeen) {
    f.plaqueSeen = true;
    await story.say('Eine Gedenktafel. Völlig verrußt. Darunter sind Buchstaben eingraviert, aber ich kann sie nicht lesen.');
    story.note('Die Gedenktafel in der Kapelle ist verrußt. Darunter sind Zeilen eingraviert.');
  }
}

async function rubPlaque(story) {
  const f = story.flags;
  if (f.rubbingDone) return readRubbing(story);
  if (inTunnel(story)) return story.say('Im Dunkeln wird das nichts.');
  pixels.clear();
  const solved = await story.view('picture', {
    draw: (ctx) => {
      drawRubbing(ctx, f.rubbed);
      pixels.draw(ctx);
    },
    update: (dt) => pixels.update(dt),
    spots: () => rubSpots().filter((spot) => !f.rubbed[spot.band]),
    area: { x: 200, y: 110, w: 880, h: 500 },
    help: 'Über die Zeilen reiben (anklicken)  ·  Rechtsklick: zurück',
    onClick: async (spot, view) => {
      f.rubbed[spot.band] = true;
      story.sound('rub');
      // Graphitkrümel fallen vom Papier
      pixels.spawn(fallingDust, { x: spot.x + 100 + Math.random() * (spot.w - 200), y: spot.y + spot.h * 0.7, scale: 2, width: 110, count: 20, puff: false, palette: GRAPHITE, seed: seed() });
      if (f.rubbed.every(Boolean)) {
        await story.wait(0.8);
        view.close(true);
      }
      return null;
    },
  });
  if (!solved) return;
  f.rubbingDone = true;
  story.remove('paperPencil');
  story.give('rubbing');
  await story.cutscene(async () => {
    await story.say('„Zum Gedenken an den Weihnachtszug vom 24. Dezember, der seinen Bahnhof nie erreichte.“');
    await story.say('Bruno. Ilse. K. Tick. Moll. Der Lokführer, der Funker. Mira …');
    story.sound('dread');
    await story.say('… und J.');
    await story.say('J. Wie in den Briefen an mich. Wie … Joseph?');
    await story.say('Alle, die ich hier getroffen habe, saßen in jener Nacht in diesem Zug. Und ich auch?');
  });
  story.note('Abrieb der Gedenktafel: „Zum Gedenken an den Weihnachtszug vom 24. Dezember, der seinen Bahnhof nie erreichte.“ Namen: Bruno, Ilse, K., Tick, Moll, der Lokführer, der Funker, Mira … und J.');
}

async function readRubbing(story) {
  const f = story.flags;
  if (inTunnel(story)) return story.say('Im Dunkeln kann ich es nicht lesen.');
  story.sound('paper');
  await story.card({ draw: (ctx, card) => drawRubbing(ctx, PLAQUE_LINES.map(() => true), { dots: f.dotsSeen, time: card.age ?? 0 }) });
}

// ============================================================================================
//  Laterne
// ============================================================================================

async function lightLantern(story) {
  const f = story.flags;
  if (!f.wreathDone) return story.say('Der Kranz brennt ja noch nicht.');
  story.game.inventory.replace('lantern', 'litLantern');
  story.sound('match');
  sceneFx(story, hitSpark, { x: 640, y: 100, aim: -Math.PI / 2, height: 6, palette: RED });
  await story.say('An einer Kerze angezündet. Die Laterne brennt – und durch die Löcher im roten Glas fallen winzige rote Lichtpunkte.');
}

async function lanternOnRubbing(story) {
  const f = story.flags;
  if (!f.rubbingDone) return story.say('Rote Punkte auf Ruß. Erst müsste ich die Schrift sichtbar machen.');
  if (inTunnel(story)) return story.say('Jetzt im Dunkeln? Lieber nach dem Tunnel.');
  f.dotsSeen = true;
  story.sound('paper');
  await story.card({ draw: (ctx, card) => drawRubbing(ctx, PLAQUE_LINES.map(() => true), { dots: true, time: card.age ?? 0 }) });
  if (!f.wordFound) {
    f.wordFound = true;
    await story.say('Ich halte die Laterne über den Abrieb … vier rote Punkte. Auf genau vier Buchstaben.');
    story.note('Die Laterne über dem Abrieb: Vier rote Lichtpunkte fallen auf vier Buchstaben der Inschrift.');
  }
}

// ============================================================================================
//  Opferstock und Familienfoto
// ============================================================================================

async function openOffering(story) {
  const f = story.flags;
  if (f.offeringOpen) return story.say('Leer. Das Foto habe ich.');
  const opened = await tryCode(story, {
    id: 'offering',
    code: LANTERN_WORD,
    alphabet: LETTERS,
    style: 'steel',
    dark: 'Im Dunkeln sehe ich die Buchstaben nicht.',
    wrong: (s) => (s.flags.wordFound ? 'Falsch. Welche Buchstaben haben die roten Punkte getroffen – von oben nach unten?' : 'Falsch. Vier Buchstaben.'),
  });
  if (!opened) return;
  f.offeringOpen = true;
  story.sound('unlock');
  sceneFx(story, fallingDust, { x: 1072, y: 526, width: 50, count: 10, rise: true, palette: ['#6a5a46', '#9c8a72', '#c9b79a', '#e6dac0'] });
  await story.say('HEIM. Der Opferstock ist offen. Darin liegt ein Foto.');
  story.give('familyPhoto');
  await showPhoto(story);
}

async function showPhoto(story) {
  const f = story.flags;
  story.sound('paper');
  await story.card({ draw: drawFamilyPhoto });
  if (f.photoSeen) return;
  f.photoSeen = true;
  await story.cutscene(async () => {
    await story.say('Ein junger Schaffner. Seine Frau. Eine kleine Tochter mit einem Stoffhasen. Vor einem Weihnachtsbaum.');
    await story.say('Ein Hase … wie im Lied von Herrn Moll.');
    await story.say('Und der Schaffner … er sieht aus wie ich. Nur älter.');
  });
  story.note('Im Opferstock (HEIM): ein Familienfoto. Ein junger Schaffner mit seiner Frau und seiner kleinen Tochter (mit Stoffhasen) vor dem Weihnachtsbaum. Der Schaffner sieht mir seltsam ähnlich.');
}

// ============================================================================================
//  Glocken und Tür
// ============================================================================================

function bell(note, look) {
  return {
    look,
    use: (story) => ringBell(story, note),
  };
}

async function readBellNote(story) {
  if (inTunnel(story)) return story.say('Im Dunkeln sehe ich den Zettel nicht.');
  story.sound('paper');
  await story.card({ draw: drawBellNote });
  if (!story.flags.bellNote) {
    story.flags.bellNote = true;
    story.note('Zettel am Glockenbalken: „Lasst sie klingen wie das Lied der Feier.“ Darunter: „(groß · klein · klein)“.');
  }
}

async function ringBell(story, note) {
  const f = story.flags;
  const pitch = NOTES[note].freq / 2;
  story.tone(pitch, { duration: 2.4, type: 'sine', gain: 0.18 });
  story.tone(pitch * 2, { duration: 1.4, type: 'sine', gain: 0.06 });
  swings[note] = story.motion.time;
  const hook = bellHook(note);
  sceneFx(story, fallingDust, { x: hook.x, y: hook.y, width: hook.width, count: note === 'G' ? 16 : 10, palette: DUST });
  if (f.doorOpen) return;
  f.rings.push(note);
  if (f.rings.length > 3) f.rings.shift();
  if (f.rings.join('') === BELL_SONG.join('')) {
    f.doorOpen = true;
    await story.wait(1.2);
    story.sound('unlock');
    await story.say('Der Anfang von Herrn Molls Lied! … Und die Tür springt auf.');
    story.note('Die drei Glocken in Molls Melodie geläutet: G (groß) – A (rechts) – H (links). Die Tür ist offen.');
    return;
  }
  if (!f.bellTried) {
    f.bellTried = true;
    await story.say('Ein tiefer, voller Ton. Jede Glocke klingt anders.');
  }
}

async function leaveWagon(story) {
  if (!story.flags.photoSeen) return story.say('Erst will ich wissen, was im Opferstock liegt.');
  await story.cutscene(async () => {
    story.sound('door');
    await story.say('Alle Fahrgäste haben in jener Weihnachtsnacht in diesem Zug gesessen.');
    await story.say('Und auf der Tafel steht auch J.');
    await finishWagon(story, {
      number: 13,
      title: 'Ende von Wagen 13',
      lines: ['„Zum Gedenken an den Weihnachtszug vom 24. Dezember, der seinen Bahnhof nie erreichte.“', '… und J.'],
      nextTitle: 'im Zeitungswagen',
    });
  });
}

// ============================================================================================
//  Tipps
// ============================================================================================

function currentGoal(story) {
  const f = story.flags;
  if (!f.wreathDone) {
    return { id: 'candles', lines: [
      'Der Adventskranz: Auf jeder Kerze ist ein Zeichen. „Zünde sie an in der Reihenfolge deines Weges.“',
      'Jedes Zeichen gehört zu einem Wagen, durch den Joseph gekommen ist: die Bank zum Abteil, der Koffer zum Gepäckwagen, der Brief zum Postwagen …',
      `Reihenfolge: ${CANDLE_SYMBOLS.map((s) => ({ bench: 'Bank', suitcase: 'Koffer', letter: 'Brief', glass: 'Weinglas', bed: 'Bett', umbrella: 'Schirm', whisky: 'Whiskyglas', film: 'Filmrolle', mirror: 'Spiegel', horn: 'Trichter', clock: 'Uhr', note: 'Note' })[s]).join(', ')}.`,
    ] };
  }
  if (!f.drawerOpen) return { id: 'altar', lines: ['Am Altar ist eine Schublade aufgesprungen.', 'Zum Altar gehen und die Schublade ansehen.'] };
  if (!f.rubbingDone) return { id: 'rub', lines: ['Die Gedenktafel ist verrußt. Lesen kann man sie so nicht – aber vielleicht abpausen.', 'Papier und Bleistift „für die Tafel“: Papier und Bleistift an der verrußten Gedenktafel benutzen und über alle Zeilen reiben.'] };
  if (!f.wordFound) {
    if (!story.has('litLantern')) {
      return { id: 'lantern', lines: [
        'Die Laterne rechts auf dem Ständer hat winzige Löcher im roten Glas.',
        'Die Laterne nehmen und an den brennenden Kerzen des Kranzes anzünden (Laterne auf den Kranz).',
      ] };
    }
    return { id: 'dots', lines: ['Auf dem Abrieb fehlt noch etwas. Vielleicht sieht man es erst mit Licht.', 'Die brennende Laterne an der Tafel benutzen – über dem Abrieb.'] };
  }
  if (!f.offeringOpen) return { id: 'offering', lines: ['Die roten Punkte treffen vier Buchstaben – von oben nach unten gelesen ein Wort. Wo passt ein Wort mit vier Buchstaben?', 'Die roten Punkte ergeben HEIM. Der Opferstock hat ein Schloss mit vier Buchstaben.'] };
  if (!f.doorOpen) {
    return { id: 'bells', lines: [
      'Am Glockenbalken hängt ein Zettel: „Lasst sie klingen wie das Lied der Feier.“ Herrn Molls Lied endete mit D – H – A – G – und es endet, wie es anfängt, nur rückwärts.',
      'Der Anfang ist G – A – H.',
      'Die große Glocke ist die tiefste (G). Von den kleinen ist die rechte A, die linke H. Also: groß, rechts, links.',
    ] };
  }
  return { id: 'door', lines: ['Die Tür ist offen.', 'Einfach durch die Tür nach vorne gehen.'] };
}
