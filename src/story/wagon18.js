import {
  KEY_SLOTS, NODES, SWITCH_NAMES, checkKeys, drawDutyBook, drawInterlocking, drawRouteRunner, drawKeyBoard, drawKeyToken, drawTelegram, keyTokens, routeFrom, switchSpots,
} from './art/wagon18.js';
import { PixelLayer } from '../effects/pixelLayer.js';
import * as hitSpark from '../effects/pixelfx/fx/impacts/hit-spark.js';
import * as collectBurst from '../effects/pixelfx/fx/pickups/collect-burst.js';
import * as dustPuff from '../effects/pixelfx/fx/detective/dust-puff.js';
import { LETTERS, finishWagon, hintFor, inTunnel, skipIntro, tryCode, tunnels, waitForTunnel, wagonIntro } from './wagonCommon.js';

// ============================================================================================
//  TÜR 18 – Das Schaffnerabteil (der Schaffner nur als Stimme)
// ============================================================================================
//
// DIE RÄTSEL
//   1. Dienstbuch: Schichtplan der Weihnachtswoche mit Tauschvermerken – durcheinander eingetragen,
//      nach Datum ordnen, einer ist durchgestrichen. Am 24. hätte J. (der Schaffner) fahren sollen,
//      gab den Dienst aber an Moser ab (18.12.), und Moser gab ihn weiter an Kern (21.12.) → KERN.
//      Das ist das Wort fürs Buchstabenschloss der Schublade. Darin: Telegramm der Familie und ein
//      Bund mit sieben Schlüsseln.
//   2. Schlüsselbrett: Sieben Schlüssel nach der Form ihres Griffs den acht Umrissen zuordnen.
//      Ein Umriss bleibt leer: „Lok“. Erst wenn alle Schlüssel hängen, ist das Stellwerk frei.
//   3. Stellwerk: Weichen 1–6 so stellen, dass die Fahrstraße aus dem Ring bis Weiche 7 führt
//      (z. B. 1 nach oben, 2 nach rechts, 4 nach rechts, 6 nach rechts). Dann ist die Tür entriegelt.
//   4. Der rote Hebel für Weiche 7 ist verplombt („Sicherung gegen Fehlbedienung“). Weiche 7 braucht
//      zwei Hebel gleichzeitig: diesen und den in der Lok (nur mit dem Lok-Schlüssel). Der fehlt.
//
// ERGEBNIS: Der Schaffner hatte getauscht, um zu Hause Weihnachten vorzubereiten. Weiche 7 braucht
// zwei Hebel gleichzeitig – den roten hier und den in der Lok. Und der Lok-Schlüssel fehlt.
//
// ANIMATIONEN (animations-toolkit, Paket „Stimmung“)
//   - Ambience (src/scene/conductorCar.js): Die Schreibtischlampe glimmt. Solange der Schaffner durch den
//     Lautsprecher spricht, knistert es am Trichter (pixelfx radio-static in Messingfarben, Merker
//     speakerLive) und das Licht im Abteil flackert (motion.flickerNow).
//   - pixelfx: Messingfunke bei JEDEM eingehängten Schlüssel (richtig oder falsch – verrät nichts); wenn alle
//     hängen, glitzert der leere Haken „Lok“. Im Stellwerk läuft nach jedem Umstellen ein Lichtpunkt die
//     gestellte Fahrstraße entlang (zeigt nur, was die Lämpchen ohnehin zeigen); steht sie bis Weiche 7,
//     funkelt es grün an Weiche 7. Am roten Hebel: Metallfunke und Staub an der Plombe, der Hebel zittert
//     (Ausschnitt des Hintergrundbilds, nur solange er zittert).

const VOICE = '#a6f0b6';
const SPEAKER = { x: 420, y: 120 };

// Der Schaffner spricht durch den Lautsprecher: es knistert am Trichter, das Licht flackert
async function conductor(story, line) {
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

// Der rote Hebel zittert (Ausschnitt des Hintergrundbilds, wird nur gemalt, solange er zittert)
let shakeUntil = 0;
function paintLever(story) {
  return (ctx, x, y, w, h) => {
    const left = shakeUntil - story.motion.time;
    if (left <= 0) return;
    const scene = story.scene;
    const source = scene.scaledBackground?.canvas ?? scene.background;
    if (!source) return;
    const bg = scene.data.background; // Bild liegt bei (bg.x, bg.y) in der Größe bg.width × bg.height
    const kx = source.width / bg.width, ky = source.height / bg.height;
    const a = Math.min(1, left / 0.7);
    const dx = Math.sin(story.motion.time * 70) * 2.2 * a;
    const dy = Math.sin(story.motion.time * 53) * 0.8 * a;
    ctx.drawImage(source, (x - bg.x) * kx, (y - bg.y) * ky, w * kx, h * ky, x + dx, y + dy, w, h);
  };
}

const sceneFx = (story, module, options) => story.scene?.ambience?.pixels?.spawn(module, { scale: 2, seed: Math.floor(Math.random() * 1e6), ...options });
const BRASS_SPARK = ['#3a2408', '#8a5a1a', '#c9902e', '#f0c060', '#ffe6a0', '#fff6d8', '#ffffff'];
const GREEN_GLINT = ['#06140a', '#0e3a1a', '#1a6a30', '#2ea84a', '#62e07a', '#a8f5b4', '#dcffe2', '#ffffff'];
const BRASS_GLINT = ['#1a1006', '#3a2408', '#6a4a14', '#a8822e', '#e8cc7c', '#f6e2a8', '#fff6d8', '#ffffff'];

export const wagon18 = {
  flags: {},
  startItems: ['flashlight'],

  setup(story) {
    story.flags.speakerLive = false;
    shakeUntil = 0;
    story.scene.paintSpot('redLever', paintLever(story));
  },
  recap: [
    'Der Zug ist der Weihnachtszug vom 24. Dezember. Frau und Tochter des Schaffners saßen darin; er selbst wartete am Bahnsteig.',
    'Im Funkraum: Der Schaffner hatte gewarnt – „Weiche 7 falsch“ –, aber niemand im Zug hörte es.',
    'Im Gewächshaus fand ich die Liste des anderen Joseph: „Der Letzte ist J. Dann sind alle wieder zusammen.“',
    'Der Tunnel: achtzehn Ticks. Im Notizbuch des anderen Joseph steht: „Bei fünfundzwanzig wird es nicht mehr hell.“',
  ],

  async intro(story) {
    await wagonIntro(story, {
      number: 18,
      title: 'Das Schaffnerabteil',
      lines: ['Das Abteil des Schaffners. Sein Mantel hängt hier. Seine Mütze.'],
    });
    await story.cutscene(async () => {
      story.sound('speaker');
      await conductor(story, 'Wer ist da in meinem Abteil? …');
      await conductor(story, 'Ach. Du bist es. Du bist früh dran, Junge. Sieh dich ruhig um.');
      await story.say('Er weiß, wer ich bin. Woher?');
    });
  },

  skipIntro: (story) => skipIntro(story),

  hotspots: {
    book: {
      look: 'Das Dienstbuch des Zugpersonals. Aufgeschlagen bei der Weihnachtswoche.',
      use: (story) => readBook(story),
    },
    drawer: {
      look: (story) => story.say(story.flags.drawerOpen ? 'Die Schublade ist offen.' : 'Eine Schublade mit Buchstabenschloss. Vier Rädchen.'),
      use: (story) => openDrawer(story),
    },
    keyboard: {
      look: (story) => story.say(story.flags.keysHung ? 'Alle Schlüssel hängen. Nur der Haken „Lok“ ist leer.' : 'Ein Schlüsselbrett mit acht Umrissen. Kein einziger Schlüssel hängt daran.'),
      use: (story) => hangKeys(story),
      items: { keyRing: (story) => hangKeys(story) },
    },
    punch: { look: 'Eine schwere Lochzange. Damit knipst der Schaffner Fahrkarten.', use: 'Klick. Ein Loch in die Luft.' },
    lamp: { look: 'Eine grüne Schreibtischlampe.' },
    coat: {
      look: 'Der Mantel des Schaffners. Und seine Mütze …',
      use: async (story) => {
        await story.say('Ich halte mir die Mütze an. Sie passt wie angegossen.');
        await story.say('Merkwürdig. Als wäre es meine.');
      },
    },
    plan: { look: 'Ein Gleisplan unter Glas. Der Ring, Abzweige, Prellböcke – und Weiche 7, der Weg hinaus.', use: (story) => setRoute(story) },
    levers: { look: 'Sechs Weichenhebel. Daneben ein Schild: „Stellwerk“.', use: (story) => setRoute(story) },
    redLever: {
      look: 'Ein großer roter Hebel. Weiche 7. Er ist verplombt – mit Draht und einem Bleisiegel.',
      use: (story) => tryRedLever(story),
    },
    speaker: {
      look: 'Der Lautsprecher. Aus dem ruft er.',
      use: async (story) => {
        story.sound('speaker');
        await story.say('Hallo? Wer sind Sie? Wo sind Sie?');
        await conductor(story, 'Näher, als du denkst, Junge.');
      },
    },
    bin: { look: 'Ein Papierkorb. Leer bis auf eine zerknüllte Fahrkarte nach „Ringstadt“.' },
    door: {
      look: (story) => story.say(story.flags.routeSet ? 'Die Tür ist entriegelt.' : 'Die Tür nach vorne. Verriegelt – sie hängt am Stellwerk.'),
      use: (story) => (story.flags.routeSet ? ending(story) : story.say('Verriegelt. Das Stellwerk gibt sie nicht frei.')),
    },
    window: {
      look: (story) => story.say(story.isDark ? 'Tunnel.' : 'Schnee. Der Turm.'),
      use: (story) => waitForTunnel(story),
    },
  },

  items: {
    telegram: { look: (story) => readTelegram(story) },
  },

  hint: (story) => hintFor(story, currentGoal(story)),

  onTunnel(story, inside) {
    if (inside) {
      story.flags.tunnels = tunnels(story) + 1;
      story.game.closeViewsInDark();
    }
  },
};

// ============================================================================================
//  1. Dienstbuch und Schublade
// ============================================================================================

async function readBook(story) {
  if (inTunnel(story)) return story.say('Im Dunkeln kann ich nicht lesen.');
  story.sound('page');
  await story.card({ draw: drawDutyBook });
  if (story.flags.bookRead) return;
  story.flags.bookRead = true;
  await story.say('Am 24. sollte „J.“ fahren. Aber dann wurde getauscht … und noch einmal.');
  story.note('Dienstbuch: Am 24.12. sollte J. (der Schaffner) fahren. Dann wurde mehrmals getauscht – die Vermerke stehen durcheinander. Wer fuhr am 24. wirklich? Der Name öffnet die Schublade.');
}

async function openDrawer(story) {
  const f = story.flags;
  if (f.drawerOpen) return story.say('Leer.');
  const opened = await tryCode(story, {
    id: 'drawer18', code: 'KERN', alphabet: LETTERS, style: 'brass',
    wrong: (s) => (s.flags.bookRead ? 'Falsch. Wer hat den 24. am Ende wirklich gefahren?' : 'Falsch. Vier Buchstaben – ein Name?'),
  });
  if (!opened) return;
  f.drawerOpen = true;
  story.sound('drawer');
  await story.say('K-E-R-N. Auf!');
  await story.say('Kern … K. – Herr K.! ER hatte in jener Nacht Dienst. Er hätte am Funk sitzen müssen.');
  await story.say('„Einmal hab ich ihn im Stich gelassen“, hat er gesagt. Deshalb ist er freiwillig gegangen.');
  story.note('Am 24.12. fuhr Kern – Herr K.! Er hatte den Dienst seines Freundes übernommen (seine letzte Weihnachtsfahrt vor der Rente) und saß bei der Feier statt am Funk. „Einmal hab ich ihn im Stich gelassen.“');
  story.give('telegram');
  story.give('keyRing');
  await story.say('Ein Telegramm. Und ein Bund mit sieben Schlüsseln.');
  await readTelegram(story);
}

async function readTelegram(story) {
  story.sound('paper');
  await story.card({ draw: drawTelegram });
  if (story.flags.telegramRead) return;
  story.flags.telegramRead = true;
  await story.say('„Warte am Bahnsteig auf uns. Deine Martha und Mira.“');
  await story.say('Er hat getauscht, um zu Hause alles vorzubereiten. Und seine Familie sollte mit diesem Zug nachkommen.');
  story.note('Telegramm an Schaffner J.: Frau Martha und Tochter Mira nehmen den Weihnachtszug am 24.12., Ankunft 23:47. „Warte am Bahnsteig auf uns.“ Er hatte seinen Dienst getauscht, um Weihnachten vorzubereiten.');
}

// ============================================================================================
//  2. Schlüsselbrett
// ============================================================================================

async function hangKeys(story) {
  const f = story.flags;
  if (f.keysHung) return story.say('Alle Schlüssel hängen. Der Haken „Lok“ bleibt leer.');
  if (inTunnel(story)) return story.say('Im Dunkeln finde ich die Umrisse nicht.');
  if (!story.has('keyRing')) return story.say('Acht leere Umrisse. Wo sind die Schlüssel?');
  const pixels = new PixelLayer();
  let glinted = false;
  let primed = false;
  const solved = await story.view('arrange', {
    id: 'keys18',
    title: 'Schlüsselbrett',
    slots: KEY_SLOTS,
    tokens: keyTokens(),
    partial: true,
    drawBackground: drawKeyBoard,
    drawToken: drawKeyToken,
    check: checkKeys,
    // Messingfunke bei jedem eingehängten Schlüssel – egal ob richtig (verrät nichts)
    update: (dt, view) => {
      const moving = (view.drag ?? view.carry)?.token;
      for (const token of view.tokens) {
        const slot = token === moving ? null : token.place.slot;
        if (primed && slot !== null && token.sparkSlot !== slot) {
          const s = KEY_SLOTS[slot];
          pixels.spawn(hitSpark, { x: s.x + s.w / 2 - 10, y: s.y + s.h / 2 - 56, scale: 2, aim: -1.4, height: 6, palette: BRASS_SPARK, seed: Math.floor(Math.random() * 1e6) });
        }
        token.sparkSlot = slot;
      }
      primed = true; // was beim Öffnen schon hängt, funkt nicht
      // alle hängen: der leere Haken „Lok“ glitzert
      if (view.solved && !glinted) {
        glinted = true;
        const empty = KEY_SLOTS.find((slot) => slot.shape === 'loco');
        pixels.spawn(collectBurst, { x: empty.x + empty.w / 2, y: empty.y + empty.h / 2, scale: 2, palette: BRASS_GLINT, seed: 18 });
      }
      pixels.update(dt);
    },
    drawOver: (ctx) => pixels.draw(ctx),
    help: 'Schlüssel auf den passenden Umriss ziehen (oder anklicken, dann Umriss anklicken)  ·  Rechtsklick: zurück',
  });
  pixels.clear();
  if (!solved) return;
  f.keysHung = true;
  story.remove('keyRing');
  story.sound('latch');
  await story.say('Alle sieben hängen. Klack – irgendwo hinter dem Brett löst sich eine Sperre.');
  await story.say('Nur ein Umriss ist leer. Darunter steht: „Lok“.');
  story.note('Schlüsselbrett: Alle Schlüssel hängen, das Stellwerk ist frei. Nur der Haken „Lok“ ist leer – der Lok-Schlüssel fehlt.');
}

// ============================================================================================
//  3. Stellwerk
// ============================================================================================

async function setRoute(story) {
  const f = story.flags;
  if (f.routeSet) return story.say('Die Fahrstraße bis Weiche 7 steht.');
  if (inTunnel(story)) return story.say('Im Dunkeln sehe ich den Plan nicht.');
  if (!f.keysHung) {
    story.sound('locked');
    return story.say('Die Hebel lassen sich nicht bewegen. Ein Schild: „Gesperrt, solange Schlüssel fehlen.“');
  }
  f.settings ??= { W1: 1, W2: 0, W3: 1, W4: 1, W5: 0, W6: 1 };
  const state = { settings: f.settings, changed: 0.3 };
  const pixels = new PixelLayer();
  const done = await story.view('picture', {
    state,
    draw: (ctx, view) => {
      drawInterlocking(ctx, view.state);
      drawRouteRunner(ctx, view.state.settings, view.age - view.state.changed);
      pixels.draw(ctx);
    },
    update: (dt) => pixels.update(dt),
    spots: switchSpots(),
    area: { x: 140, y: 70, w: 1000, h: 580 },
    help: 'Klicken: Weiche umstellen  ·  Rechtsklick: zurück',
    onClick: async (spot, view) => {
      view.state.settings[spot.id] = 1 - view.state.settings[spot.id];
      view.state.changed = view.age;
      story.sound('lever');
      if (routeFrom(view.state.settings).end === 'W7') {
        await story.wait(0.75); // bis das Lauflicht an Weiche 7 ankommt
        pixels.spawn(collectBurst, { x: NODES.W7.x, y: NODES.W7.y, scale: 2, palette: GREEN_GLINT, seed: 7 });
        await story.wait(0.9);
        view.close(true);
      }
    },
  });
  pixels.clear();
  if (!done) return;
  f.routeSet = true;
  story.sound('unlock');
  await story.say('Die Fahrstraße steht – vom Ring bis an Weiche 7. Die Tür ist entriegelt.');
  await story.say('Jetzt fehlt nur noch Weiche 7 selbst. Der rote Hebel.');
  story.note(`Stellwerk: Fahrstraße aus dem Ring bis Weiche 7 gestellt (Weichen: ${SWITCH_NAMES.map((id, i) => `${i + 1}=${f.settings[id] ? 'b' : 'a'}`).join(', ')}). Die Tür ist entriegelt.`);
}

async function tryRedLever(story) {
  const f = story.flags;
  story.sound('locked');
  // der Hebel ruckt, die Plombe hält: Zittern, ein Metallfunke am Draht, Staub
  shakeUntil = story.motion.time + 0.7;
  if (!story.isDark) {
    sceneFx(story, hitSpark, { x: 1144, y: 494, scale: 1, aim: -0.6, height: 5, palette: ['#202428', '#5a6470', '#a8b4c0', '#dfe6ee', '#ffffff', '#ffffff', '#ffffff'] });
    sceneFx(story, dustPuff, { x: 1150, y: 520, width: 30 });
  }
  await story.say('Ich ziehe – der Hebel rührt sich nicht. Die Plombe hält ihn fest.');
  await story.say('Auf dem Siegel steht: „Weiche 7 – Sicherung gegen Fehlbedienung. Nur gleichzeitig mit dem Hebel in der Lok.“');
  await story.say('Zwei Hebel also: dieser hier und einer vorne in der Lok. Und den in der Lok stellt man nur mit dem Lok-Schlüssel.');
  if (!f.sealNoted) {
    f.sealNoted = true;
    story.note('Der rote Hebel für Weiche 7 ist verplombt: „Sicherung gegen Fehlbedienung.“ Weiche 7 braucht zwei Hebel gleichzeitig – diesen hier und den in der Lok. Für den in der Lok braucht man den Lok-Schlüssel.');
  }
}

// ============================================================================================
//  Ende
// ============================================================================================

async function ending(story) {
  await story.cutscene(async () => {
    if (!story.flags.sealNoted) await tryRedLever(story);
    story.sound('speaker');
    await conductor(story, 'Weiche sieben stellt man nicht allein, Junge. Und nicht ohne Schlüssel.');
    await story.say('Wo ist der Lok-Schlüssel?');
    await conductor(story, 'Da, wo er immer ist.');
    story.sound('door');
    await finishWagon(story, {
      number: 18,
      title: 'Ende von Wagen 18',
      lines: ['Der Schaffner hatte seinen Dienst getauscht – seine Familie sollte mit diesem Zug nachkommen.', 'Weiche 7 braucht zwei Hebel gleichzeitig: den roten hier und den in der Lok. Der Lok-Schlüssel fehlt.'],
      nextTitle: 'im Fotolabor',
    });
  });
}

// ============================================================================================
//  Tipps
// ============================================================================================

function currentGoal(story) {
  const f = story.flags;
  if (!f.drawerOpen) {
    if (!f.bookRead) return { id: 'book', lines: ['Die Schublade will einen Namen. Auf dem Schreibtisch liegt das Dienstbuch.', 'Das Dienstbuch lesen – die Tauschvermerke im Schichtplan führen zu einem Namen.'] };
    return { id: 'drawer', lines: [
      'Die Tauschvermerke stehen durcheinander. Nach Datum ordnen (18., 19., 21., 22.) und dem 24. folgen: Wer hatte ihn am Ende?',
      '18.12.: J. gibt den 24. an Moser. 19.12.: an Brandt – durchgestrichen. 21.12.: Moser gibt den 24. an Kern. Der 22.12. betrifft nur den 25.',
      'KERN.',
    ] };
  }
  if (!f.keysHung) {
    return { id: 'keys', lines: [
      'Die sieben Schlüssel gehören ans Schlüsselbrett – jeder auf den Umriss, der zur Form seines Griffs passt.',
      'Ring zu Ring, Kleeblatt zu Kleeblatt, Herz zu Herz … ein Umriss bleibt leer.',
    ] };
  }
  if (!f.routeSet) {
    return { id: 'route', lines: [
      'Am Gleisplan: Die Fahrstraße muss vom Ring bis zu Weiche 7 führen – nicht an den Prellbock, nicht zurück in den Ring.',
      'Weiche 1 nach oben, Weiche 2 nach rechts, Weiche 4 nach rechts, Weiche 6 nach rechts.',
    ] };
  }
  return { id: 'door', lines: ['Die Tür ist entriegelt.', 'Einfach durch die Tür nach vorne gehen.'] };
}
