import {
  BOARD, HATCH, LAYER, PARCEL_SLOTS, RIBBONS, STENCIL_SPOTS, cells, checkNames, crateSpots, drawCrates, drawFairyLights, drawGiftBox,
  drawNameTag, drawPaddleAndCard, drawParcels, drawStencil, hatchFree, nameTokens, ribbonSpots, startCrates, stencilAligned, stencilStars,
} from './art/wagon20.js';
import { PixelLayer } from '../effects/pixelLayer.js';
import * as collectBurst from '../effects/pixelfx/fx/pickups/collect-burst.js';
import * as dustPuff from '../effects/pixelfx/fx/detective/dust-puff.js';
import * as drawerDust from '../effects/pixelfx/fx/detective/drawer-dust.js';
import * as fallingDust from '../effects/pixelfx/fx/detective/falling-dust.js';
import { finishWagon, hintFor, inTunnel, skipIntro, tryCode, tunnels, waitForTunnel, wagonIntro } from './wagonCommon.js';

// ============================================================================================
//  TÜR 20 – Der Packwagen (4. Advent), mit Mira
// ============================================================================================
//
// DIE RÄTSEL
//   1. Geschenkeberg: sechs Pakete ohne Anhänger den Fahrgästen zuordnen (tickt = Tick, klappert wie
//      Löffel = Bruno, Wolle = Ilse, Papier = Moll, Hutschachtel = K., gluckert = Barkeeper).
//      Erst dann redet Mira über ihr eigenes Paket – „das für Papa“. Es ist nicht im Berg.
//   2. Sternen-Geschenkpapier als Schablone auf die Frachtliste legen und richtig verschieben →
//      „Paket für Papa – unter dem Boden“.
//   3. Kisten von der Bodenluke schieben (Schiebepuzzle). Darunter: Miras Paket.
//   4. Fünf Bänder übereinander – nur das oberste lässt sich lösen (rot, gold, blau, weiß, grün).
//      Darin: eine selbstgebastelte Schaffnerkelle und eine Karte mit P. S. „Am ersten Weihnachtstag sind wir
//      alle zu Hause!“ → erster Weihnachtstag = 25. 12. → Türcode 2512 (Joseph sagt die Zahl nicht vor).
//
// ERGEBNIS: „Frohe Weihnachten, Papa.“ – „Ich bin siebzehn. Die Kleine ist verrückt.“
// Joseph behält die Kelle (für den 24.).
//
// ANIMATIONEN (animations-toolkit, Skill wagen-aufwerten)
//   - Lichterketten im Takt: Die Birnchen unter der Decke blitzen abwechselnd auf jeden Schlag der Wagen-Musik
//     (Takt vorab mit librosa: tools/music-beats.py → assets/music/wagen-20.beats.json; Music.position()).
//     Ohne Musik funkeln sie leise durcheinander, im Tunnel sind sie aus.
//   - pixelfx: Papierstaub bei jedem Anhänger, der unter ein Paket fällt (egal ob richtig), goldenes Funkeln über
//     allen Paketen erst, wenn alle stimmen; Papierstaub beim Verschieben der Schablone, Funkeln aus den
//     Sternlöchern, wenn sie liegt; Staub bei jeder geschobenen Kiste, Holzstaub beim Anstoßen, Staub aus der
//     offenen Luke (Nahansicht und Wagen); Glitzer in der Farbe jedes gelösten Bandes, goldenes Funkeln, wenn
//     das Paket offen ist.
//   Alles erst nach der Handlung: Klickflächen, Rätsel und Lösungen sind unverändert, kein Effekt verrät etwas.

// Pixel-Effekte in den Nahansichten; die im Wagen laufen über die ambience der Szene.
const pixels = new PixelLayer();
const GOLD = ['#2a1d08', '#7a5a1c', '#c99a3a', '#f2cf72', '#fff0b8', '#fffbe8', '#ffffff'];
const PAPER_DUST = ['#4a4034', '#6e6250', '#968a74', '#c2b79e', '#efe6cc'];
const WOOD_DUST = ['#4a3420', '#7a5a3a', '#a8865c', '#d2b88c'];
const seed = () => Math.floor(Math.random() * 1e6);
const sceneFx = (story, module, options) => story.scene?.ambience?.pixels?.spawn(module, { scale: 2, seed: seed(), ...options });
const HATCH_IN_WAGON = { x: 845, y: 455 }; // Bodenluke unter den Kisten im Hintergrundbild

// Glitzer in der Farbe eines Bandes (dunkel → hell, zuletzt weiß)
function ribbonPalette(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const mix = (k, to) => `rgb(${[r, g, b].map((v) => Math.round(v + (to - v) * k)).join(', ')})`;
  return [mix(0.75, 0), mix(0.5, 0), mix(0.25, 0), hex, mix(0.35, 255), mix(0.7, 255), '#ffffff'];
}

// Takt der Wagen-Musik (librosa, tools/music-beats.py) – wird einmal geladen
let beats = null;
function loadBeats() {
  beats ??= fetch('assets/music/wagen-20.beats.json').then((res) => (res.ok ? res.json() : null)).then((data) => { beats = data; }).catch(() => null);
}

// Letzter Schlag vor der aktuellen Musikstelle: { index, age, strength } oder null (keine Musik)
function currentBeat(story) {
  const at = story.game?.music?.position?.();
  const list = beats?.beats;
  if (at === null || at === undefined || !list?.length) return null;
  let lo = 0, hi = list.length - 1;
  if (at < list[0][0]) return { index: 0, age: 1, strength: 0 };
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (list[mid][0] <= at) lo = mid;
    else hi = mid - 1;
  }
  return { index: lo, age: at - list[lo][0], strength: list[lo][1] };
}

export const wagon20 = {
  flags: {},
  startItems: ['flashlight'],
  recap: [
    'Der Weihnachtszug ist nicht verunglückt – er ist an Weiche 7 abgebogen. Im Führerstand stand jemand mit meiner Mütze.',
    'Den Lok-Schlüssel hat der andere Joseph.',
    'Mira, die Tochter des Schaffners, ist nicht älter geworden. Sie will nicht ohne ihren Papa nach Hause.',
    'Der Tunnel: zwanzig Ticks. Noch fünf.',
  ],

  setup(story) {
    loadBeats();
    story.scene.paintSpot('lights', (ctx) => {
      if (story.isDark) return;
      drawFairyLights(ctx, story.motion.time, currentBeat(story));
    });
  },

  async intro(story) {
    await wagonIntro(story, {
      number: 20,
      title: 'Der Packwagen',
      lines: [
        'Geschenke! Ein ganzer Berg. Keins davon ausgepackt.',
        'Und da steht Mira.',
      ],
    });
  },

  skipIntro: (story) => skipIntro(story),

  hotspots: {
    mira: {
      look: 'Mira. Sie hält ihren Stoffhasen fest und sieht mich an, als würde sie auf etwas warten.',
      use: (story) => talkToMira(story),
    },
    gifts: {
      look: 'Ein Berg Geschenke. Die Anhänger sind abgefallen – sie liegen vorne auf dem Boden.',
      use: (story) => sortParcels(story),
    },
    tags: { look: 'Lose Anhänger mit Namen: Tick, Bruno, Ilse, Moll, K. … und der Barkeeper.', use: (story) => sortParcels(story) },
    lectern: {
      look: 'Die Frachtliste auf dem Pult. Lauter Buchstaben – Kürzel, Nummern, Namen.',
      use: (story) => readList(story, false),
      items: { starPaper: (story) => readList(story, true) },
    },
    paper: {
      look: 'Eine Rolle Geschenkpapier. Mit ausgestanzten Sternen.',
      use: async (story) => {
        if (story.has('starPaper')) return story.say('Ein Stück habe ich schon.');
        story.give('starPaper');
        await story.say('Ich reiße ein Stück ab. Die Sterne sind richtige Löcher.');
      },
    },
    crates: {
      look: (story) => story.say(story.flags.hatchOpen ? 'Die Kisten stehen jetzt neben der Luke.' : 'Kisten, eng nebeneinander. Darunter sehe ich den Rand einer Bodenluke.'),
      use: (story) => moveCrates(story),
    },
    speaker: { look: 'Ein Lautsprecher. Still.' },
    door: { look: 'Die Tür nach vorne. Ein Zahlenschloss mit vier Rädchen.', use: (story) => tryDoor(story) },
    window: {
      look: (story) => story.say(story.isDark ? 'Tunnel.' : 'Lichterketten spiegeln sich im Fenster.'),
      use: (story) => waitForTunnel(story),
    },
  },

  items: {
    giftBox: { look: (story) => untie(story) },
    paddle: { look: (story) => story.card({ draw: drawPaddleAndCard }) },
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
//  Mira
// ============================================================================================

async function talkToMira(story) {
  const f = story.flags;
  if (f.opened) {
    await story.speakAs('mira', 'Frohe Weihnachten, Papa.');
    return;
  }
  if (!f.parcelsSorted) {
    if (!f.metMira) {
      f.metMira = true;
      await story.speakAs('mira', 'Da bist du ja endlich!');
      await story.say('Ich? Kennen wir uns?');
      await story.speakAs('mira', 'Alle haben ihre Anhänger verloren. Jetzt weiß keiner mehr, welches Geschenk wem gehört.');
      await story.speakAs('mira', 'Wenn alle wieder ihr Geschenk haben, zeig ich dir meins. Versprochen.');
      story.note('Mira im Packwagen: Die Anhänger der Geschenke sind abgefallen. Wenn jedes Paket wieder seinen Namen hat, zeigt sie mir ihr eigenes Geschenk.');
      return;
    }
    await story.speakAs('mira', 'Erst die Anhänger! Du hast es versprochen.');
    return;
  }
  if (!f.miraTold) {
    f.miraTold = true;
    await story.speakAs('mira', 'Jetzt hat jeder wieder seins. Danke!');
    await story.speakAs('mira', 'Meins ist nicht da oben. Ich hab es versteckt, damit es keiner aufmacht. Es ist für Papa.');
    await story.speakAs('mira', 'Wo, steht auf der Frachtliste. Aber nur, wenn man mit Sternen guckt.');
    story.note('Miras Geschenk „für Papa“ ist versteckt. Wo, steht auf der Frachtliste – „wenn man mit Sternen guckt“.');
    return;
  }
  await story.speakAs('mira', f.hatchOpen ? 'Mach es auf! Aber vorsichtig – die Bänder!' : 'Mit Sternen gucken!');
}

// ============================================================================================
//  1. Pakete
// ============================================================================================

async function sortParcels(story) {
  const f = story.flags;
  if (f.parcelsSorted) return story.say('Jedes Paket hat wieder seinen Anhänger.');
  if (inTunnel(story)) return story.say('Im Dunkeln lese ich keine Namen.');
  pixels.clear();
  let last = null, glint = false;
  const solved = await story.view('arrange', {
    id: 'parcels20',
    title: 'Wem gehört welches Paket?',
    slots: PARCEL_SLOTS,
    tokens: nameTokens(),
    drawBackground: drawParcels,
    drawToken: drawNameTag,
    check: checkNames,
    // Jeder Anhänger, der unter ein Paket fällt, staubt ein wenig (ob richtig oder nicht);
    // erst wenn alle stimmen, funkelt es über allen Paketen
    update: (dt, view) => {
      const now = view.placement();
      (last ??= now).forEach((id, i) => {
        if (now[i] && now[i] !== id) {
          const slot = PARCEL_SLOTS[i];
          pixels.spawn(drawerDust, { x: slot.x + slot.w / 2, y: slot.y + slot.h, scale: 2, width: 50, palette: PAPER_DUST.slice(1).concat('#fffaf0'), seed: seed() });
        }
      });
      last = now;
      if (view.solved && !glint) {
        glint = true;
        PARCEL_SLOTS.forEach((slot, i) => pixels.spawn(collectBurst, { x: slot.x + slot.w / 2, y: slot.y - 30, scale: 3, palette: GOLD, seed: 20 + i }));
        story.sound('shimmer');
      }
      pixels.update(dt);
    },
    drawOver: (ctx) => pixels.draw(ctx),
    help: 'Anhänger unter die Pakete ziehen (oder anklicken, dann Platz anklicken)  ·  Rechtsklick: zurück',
  });
  if (!solved) return;
  f.parcelsSorted = true;
  await story.say('Tick tickt, Brunos Paket klappert, Ilses ist weich, Molls raschelt, K.s ist eine Hutschachtel, und beim Barkeeper gluckert es.');
  await story.speakAs('mira', 'Richtig! Alle!');
  await story.speakAs('mira', 'In Omas weichem Paket sind Handschuhe für mich. Letztes Jahr hat sie Papa einen Schal gestrickt. Einen weißen.');
  await story.say('Einen weißen Schal. … So wie meiner.');
  story.note('Alle Pakete haben wieder ihre Anhänger. Mira will mir jetzt ihr Geschenk zeigen.');
}

// ============================================================================================
//  2. Frachtliste und Schablone
// ============================================================================================

async function readList(story, withStencil) {
  const f = story.flags;
  if (inTunnel(story)) return story.say('Im Dunkeln kann ich nicht lesen.');
  if (f.listRead) return story.say('„Paket für Papa – unter dem Boden.“');
  const state = { dx: 0, dy: 0, laid: withStencil };
  pixels.clear();
  await story.view('picture', {
    state,
    draw: (ctx, view) => {
      drawStencil(ctx, view.state);
      pixels.draw(ctx);
    },
    update: (dt) => pixels.update(dt),
    spots: () => (state.laid ? STENCIL_SPOTS : []),
    area: { x: 170, y: 70, w: 940, h: 560 },
    help: state.laid ? 'Pfeile: Schablone verschieben  ·  Rechtsklick: zurück' : 'Rechtsklick: zurück',
    onClick: async (spot, view) => {
      const s = view.state;
      if (spot.id === 'left') s.dx = Math.max(-1, s.dx - 1);
      if (spot.id === 'right') s.dx = Math.min(1, s.dx + 1);
      if (spot.id === 'up') s.dy = Math.max(-1, s.dy - 1);
      if (spot.id === 'down') s.dy = Math.min(1, s.dy + 1);
      story.sound('paper');
      pixels.spawn(dustPuff, { x: spot.x + spot.w / 2, y: spot.y + spot.h / 2 + 12, scale: 2, width: 30, palette: PAPER_DUST.slice(1), seed: seed() });
      if (stencilAligned(s)) {
        // die Sterne funkeln nacheinander auf – erst, wenn die Schablone schon richtig liegt
        stencilStars(s).filter((_, i) => i % 3 === 0).forEach((at, i) => setTimeout(() => {
          if (view.isOpen) pixels.spawn(collectBurst, { x: at.x, y: at.y + 30, scale: 2, palette: GOLD, seed: 60 + i });
        }, i * 70));
        story.sound('shimmer');
        await story.wait(1.1);
        await story.say('Jetzt! Durch die Sterne: „Paket für Papa – unter dem Boden.“');
        f.listRead = true;
        story.note('Sternen-Schablone auf der Frachtliste: „PAKET FÜR PAPA – UNTER DEM BODEN“.');
        view.close(true);
      }
    },
  });
  if (!withStencil && !f.listRead) {
    await story.say(f.miraTold ? 'Buchstabensalat. „Mit Sternen gucken“, hat Mira gesagt …' : 'Buchstabensalat. Daraus werde ich nicht schlau.');
  }
}

// ============================================================================================
//  3. Kisten über der Luke
// ============================================================================================

async function moveCrates(story) {
  const f = story.flags;
  if (f.hatchOpen) return story.say(story.has('giftBox') || f.opened ? 'Die Luke ist leer.' : 'Die Luke ist frei.');
  if (inTunnel(story)) return story.say('Im Dunkeln quetsche ich mir die Finger.');
  if (!f.listRead) return story.say('Schwere Kisten. Warum sollte ich die herumschieben?');
  f.crates ??= startCrates();
  const state = { crates: f.crates };
  pixels.clear();
  const { x: bx, y: by, cell } = BOARD;
  const done = await story.view('picture', {
    state,
    draw: (ctx, view) => {
      drawCrates(ctx, view.state);
      pixels.draw(ctx);
    },
    update: (dt) => pixels.update(dt),
    spots: () => crateSpots(state.crates),
    area: { x: BOARD.x - 30, y: BOARD.y - 30, w: BOARD.cell * 5 + 60, h: BOARD.cell * 5 + 90 },
    help: 'Klicken: Kiste schieben  ·  Rechtsklick: zurück',
    onClick: async (spot, view) => {
      const crate = view.state.crates.find((c) => c.id === spot.id);
      const mouse = view.mouse;
      const forward = crate.dir === 'h' ? mouse.x > spot.x + spot.w / 2 : mouse.y > spot.y + spot.h / 2;
      const step = forward ? 1 : -1;
      const moved = { ...crate, col: crate.col + (crate.dir === 'h' ? step : 0), row: crate.row + (crate.dir === 'v' ? step : 0) };
      const inside = cells(moved).every(([x, y]) => x >= 0 && y >= 0 && x < 5 && y < 5);
      const free = cells(moved).every(([x, y]) => !view.state.crates.some((c) => c !== crate && cells(c).some(([cx, cy]) => cx === x && cy === y)));
      if (!inside || !free) {
        story.sound('thud');
        // Holzstaub an der Kante, an die die Kiste stößt
        const edge = crate.dir === 'h'
          ? { x: spot.x + (forward ? spot.w : 0), y: spot.y + spot.h / 2 + 20 }
          : { x: spot.x + spot.w / 2, y: spot.y + (forward ? spot.h : 0) + 20 };
        pixels.spawn(dustPuff, { ...edge, scale: 2, width: 24, palette: WOOD_DUST, seed: seed() });
        return;
      }
      // Staub auf dem Feld, das die Kiste eben frei gemacht hat
      const [vx, vy] = forward ? cells(crate)[0] : cells(crate)[crate.len - 1];
      Object.assign(crate, moved);
      story.sound('slide');
      pixels.spawn(drawerDust, { x: bx + (vx + 0.5) * cell, y: by + (vy + 0.8) * cell, scale: 2, width: 40, palette: WOOD_DUST.concat('#efe2c4'), seed: seed() });
      if (hatchFree(view.state.crates)) {
        // Staub steigt aus den Ritzen der frei gewordenen Luke
        const hx = bx + (HATCH[0][0] + 1) * cell, hy = by + (HATCH[0][1] + 0.6) * cell;
        pixels.spawn(fallingDust, { x: hx, y: hy, scale: 2, width: 150, count: 18, puff: true, rise: true, palette: PAPER_DUST.slice(0, 4), seed: seed() });
        await story.wait(0.9);
        view.close(true);
      }
    },
  });
  if (!done) return;
  f.hatchOpen = true;
  story.sound('creak');
  sceneFx(story, drawerDust, { ...HATCH_IN_WAGON, width: 60, palette: PAPER_DUST });
  await story.say('Die Luke ist frei! Ich ziehe sie auf …');
  story.give('giftBox');
  await story.say('Ein kleines Paket. „Für Papa“. Mit fünf bunten Bändern.');
  await story.speakAs('mira', 'Das ist meins! Mach es auf!');
}

// ============================================================================================
//  4. Die Bänder
// ============================================================================================

async function untie(story) {
  const f = story.flags;
  if (f.opened) return story.say('Leer. Die Kelle und die Karte habe ich.');
  f.ribbons ??= [...LAYER];
  const state = { left: f.ribbons };
  pixels.clear();
  const done = await story.view('picture', {
    state,
    draw: (ctx, view) => {
      drawGiftBox(ctx, view.state);
      pixels.draw(ctx);
    },
    update: (dt) => pixels.update(dt),
    spots: () => ribbonSpots(state.left),
    area: { x: 280, y: 90, w: 720, h: 560 },
    help: 'Klicken: Band lösen (nur das oberste geht)  ·  Rechtsklick: zurück',
    onClick: async (spot, view) => {
      const s = view.state;
      if (s.left[0] !== spot.id) {
        story.sound('wrong');
        await story.say('Es klemmt. Da liegt noch ein anderes Band drüber.');
        return;
      }
      s.left.shift();
      story.sound('paper');
      // Glitzer in der Farbe des gelösten Bandes, dort, wo es eben gelöst wurde
      const ribbon = RIBBONS.find((r) => r.id === spot.id);
      pixels.spawn(collectBurst, { x: spot.cx, y: spot.cy + 30, scale: 2, palette: ribbonPalette(ribbon.color), seed: seed() });
      if (!s.left.length) {
        pixels.spawn(collectBurst, { x: 640, y: 400, scale: 3, palette: GOLD, seed: 7 });
        story.sound('shimmer');
        await story.wait(1.2);
        view.close(true);
      }
    },
  });
  if (!done) return;
  f.opened = true;
  story.remove('giftBox');
  story.give('paddle');
  await story.say('Alle fünf Bänder ab. Darin: eine Kelle aus Pappe, rot und weiß. Und eine Karte.');
  await story.card({ draw: drawPaddleAndCard });
  await story.cutscene(async () => {
    await story.say('„Für Papa. Damit du uns nach Hause bringst. Deine Mira.“');
    await story.say('Und unten auf der Karte noch ein P. S., ganz klein geschrieben.');
    await story.speakAs('mira', 'Frohe Weihnachten, Papa.');
    await story.say('Papa? Ich bin siebzehn. Ich kann niemandes Vater sein.');
    await story.say('Die Kleine ist verrückt.');
    await story.say('… Aber warum tut es dann so weh, wenn sie das sagt?');
    await story.speakAs('mira', 'Behalt sie. Du brauchst sie noch.');
  });
  story.note('In Miras Paket: eine selbstgebastelte Schaffnerkelle und eine Karte: „Für Papa. Damit du uns nach Hause bringst. Deine Mira.“ P. S. „Am ersten Weihnachtstag sind wir alle zu Hause!“ Sie hat „Frohe Weihnachten, Papa“ zu mir gesagt. Ich behalte die Kelle.');
}

// ============================================================================================
//  Tür und Ende
// ============================================================================================

async function tryDoor(story) {
  const opened = await tryCode(story, {
    id: 'door20', code: '2512',
    wrong: (s) => (s.flags.opened ? 'Falsch. Vier Ziffern … steht auf Miras Karte ein Tag?' : 'Falsch. Vier Ziffern.'),
  });
  if (!opened) return;
  await story.cutscene(async () => {
    story.sound('unlock');
    await story.say('Zwei, fünf, eins, zwei. Der fünfundzwanzigste Zwölfte. Der erste Weihnachtstag – da wollten sie zusammen zu Hause sein.');
    await story.speakAs('mira', 'Bis bald, Papa!');
    story.sound('door');
    await finishWagon(story, {
      number: 20,
      title: 'Ende von Wagen 20',
      lines: ['Mira: „Frohe Weihnachten, Papa.“ Joseph: „Ich bin siebzehn. Die Kleine ist verrückt.“', 'Er behält Miras Kelle.'],
      nextTitle: 'im Kesselwagen',
    });
  });
}

// ============================================================================================
//  Tipps
// ============================================================================================

function currentGoal(story) {
  const f = story.flags;
  if (!f.metMira) return { id: 'mira', lines: ['Mit Mira reden.', 'Mira anklicken und mit ihr sprechen.'] };
  if (!f.parcelsSorted) {
    return { id: 'parcels', lines: [
      'Die Anhänger unter die passenden Pakete. Wer hat mir unterwegs was gezeigt? Uhren, Löffel, Wolle, Noten, ein Hut, Flaschen …',
      'Genau hinsehen: ein Kästchen mit Aufziehloch, eine Löffelspitze, ein grüner Wollfaden, Notenlinien an der Ecke, eine runde Schachtel, ein Flaschenhals. Ein Anhänger bleibt übrig.',
      'Aufziehloch = Herr Tick, Löffel = Bruno, Wolle = Ilse, Notenblatt = Moll, Hutschachtel = Herr K., Flasche = Barkeeper. Der Heizer bekommt hier nichts.',
    ] };
  }
  if (!f.miraTold) return { id: 'mira2', lines: ['Vielleicht hat Mira jetzt mehr zu erzählen.', 'Mira noch einmal ansprechen.'] };
  if (!f.listRead) {
    return { id: 'stencil', lines: [
      '„Mit Sternen gucken“: Die Rolle Geschenkpapier rechts hat ausgestanzte Sterne.',
      'Ein Stück Sternenpapier nehmen und auf die Frachtliste am Pult legen (Papier anklicken, dann das Pult). Dann verschieben, bis Wörter erscheinen.',
      'Die Schablone um eins nach rechts schieben.',
    ] };
  }
  if (!f.hatchOpen) {
    return { id: 'crates', lines: [
      'Unter dem Boden: Unter den Kisten rechts ist eine Bodenluke. Die Kisten müssen von der Luke weg.',
      'Die lange Kiste auf der Luke muss nach rechts – dafür muss die stehende Kiste daneben nach oben. Und dafür muss erst Platz darüber sein.',
      'Die stehende Kiste ganz links oben nach oben, die liegende in der Mitte nach links, die stehende über der Luke-Kiste zweimal nach oben, dann die Kiste auf der Luke zweimal nach rechts.',
    ] };
  }
  if (!f.opened) return { id: 'ribbons', lines: ['Miras Paket ist mit Bändern verschnürt. Sie gehen nur in einer bestimmten Reihenfolge ab.', 'Miras Paket ansehen (Rechtsklick im Inventar). Nur das oberste Band geht ab: rot, dann gold, blau, weiß, grün.'] };
  return { id: 'door', lines: ['Miras Karte noch einmal lesen (Rechtsklick auf die Kelle im Inventar) – das P. S. nennt einen Tag.', 'Der erste Weihnachtstag ist der 25. Dezember: Tag und Monat → 2512.'] };
}
