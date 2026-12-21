import { tenderResult } from './finalePuzzles.js';
import { OUT_SPOTS, STRIP_SPOTS, drawEvidence, drawStrip, drawTender } from './art/wagon22.js';
import { FILM_CUES, FILM_LENGTH, drawCapFilm, prepareCapFilm } from './art/wagon22Film.js';
import { glow } from './art/common.js';
import { Beat } from '../effects/beat.js';
import { PixelLayer } from '../effects/pixelLayer.js';
import * as steamPuff from '../effects/pixelfx/fx/detective/steam-puff.js';
import * as fallingDust from '../effects/pixelfx/fx/detective/falling-dust.js';
import { finishWagon, hintFor, inTunnel, skipIntro, tryCode, tunnels, waitForTunnel, wagonIntro } from './wagonCommon.js';

// ============================================================================================
//  TÜR 22 – Die Lok (Führerstand), mit dem anderen Joseph
// ============================================================================================
//
// DIE RÄTSEL
//   1. Fahrtenschreiber: Der Papierstreifen der Unglücksnacht. Darauf stehen nur volle Kilometer mit
//      Uhrzeit (km 24 = 23:43, km 25 = 23:44), konstant 60 km/h, ein Kästchen = 100 m. Weiche 7 liegt bei
//      Kilometer 24,7 (Tunnelfoto, Wagen 19 – hier sagt es niemand mehr) → 23:43 und 42 Sekunden → Luke 2343.
//   2. Tür und Schlüssel unterscheiden und den Mann am Pult abpassen.
//   3. Drei Aussagen in beliebiger Reihenfolge mit je einem Beweis widerlegen.
//
// ERGEBNIS: Er nimmt die Mütze ab – der Schaffner, älter, mit Schnurrbart. „Ich bin du. Der Tunnel ist
// kein Ende, er ist der Ausgang. Und du holst sie mir jede Runde zurück.“ – „Du lügst.“ Er geht.
//
// ANIMATIONEN (animations-toolkit, 09.12.2026) – Rätsel und Lösungen unverändert, kein Effekt verrät etwas:
//   - Lemo-Opuscar, Stil „Double Exposure“ (src/story/art/wagon22Film.js): Wenn er die Mütze abnimmt, steht er als
//     Umriss im Schneedunst, darin das Pressefoto; die Mütze hebt sich ab, der Umriss des Schaffners legt sich
//     darüber, darin das Familienfoto mit den Kerzen; er geht hinaus und lässt es zurück. Klick überspringt.
//   - Fahrtenschreiber: Der Streifen rollt weich, die Rollen drehen sich mit, der Schreibstift zittert.
//   - pixelfx: Kohlenstaub steigt aus der Luke, wenn sie aufgeht (fx/detective/falling-dust.js); im Tender fällt um
//     23:30 Licht durch den Spalt und ein Dampfstoß zieht vorbei (fx/detective/steam-puff.js) – zur selben Zeit wie
//     die Tür, die man schon hört.
//   - librosa (tools/takt-musik.py 22, src/effects/beat.js): Die Glut der Feuerbüchse atmet im Takt der Musik,
//     auf den kräftigsten Schlägen pufft Dampf aus dem Rohr oben links.

const HATCH_CODE = '2343';

const beat = new Beat(22);
const pixels = new PixelLayer(); // Effekte in der Tender-Ansicht
const seed = () => Math.floor(Math.random() * 1e6);
const sceneFx = (story, module, options) => story.scene?.ambience?.pixels?.spawn(module, { scale: 2, seed: seed(), ...options });
const FIREBOX = { x: 640, y: 385 };
const STEAM_PIPE = { x: 470, y: 118 };
const CLAIMS = {
  press: ['„In jener Nacht war ich nie am Bahnsteig.“', 'Ich brauche eine Aufnahme aus genau dieser Nacht.', 'Und das bist du am Bahnsteig. In der Nacht, als der Zug nicht kam.'],
  card: ['„Mira wollte, dass wir für immer im Zug bleiben.“', 'Was hat Mira selbst geschrieben?', '„Für Papa. Damit du uns nach Hause bringst.“ Von Mira.'],
  family: ['„Mit Martha und Mira habe ich nie Weihnachten gefeiert.“', 'Wer steht mit ihm unter dem Baum?', 'Das bist du. Mit deiner Frau und deiner Tochter. Vor dem Weihnachtsbaum.'],
};
const EVIDENCE = { family: 'Das Familienfoto', press: 'Das Pressefoto', card: 'Miras Karte' };

export const wagon22 = {
  flags: {},
  startItems: ['flashlight', 'paddle', 'familyPhoto', 'pressPhoto'],
  recap: [
    'Der Weihnachtszug ist an Weiche 7 abgebogen – das Tunnelfoto aus dem Fotolabor. Den Lok-Schlüssel hat der andere Joseph.',
    'Der Heizer: „Herr Schaffner, Sie kommen doch jede Runde um halb zwölf hier vorbei, mit dem Lok-Schlüssel um den Hals, und gehen nach vorne in die Lok.“',
    'Beweise: das Familienfoto aus der Kapelle, das Pressefoto vom Bahnsteig, Miras Karte.',
    'Der Tunnel: zweiundzwanzig Ticks. Noch drei.',
  ],

  setup(story) {
    beat.load();
    beat.reset();
    prepareCapFilm();
    story.scene.paintSpot('beat', (ctx) => {
      if (beat.glow < 0.02 || story.isDark) return;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      glow(ctx, FIREBOX.x, FIREBOX.y, 170, '255, 110, 40', 0.15 * beat.glow);
      ctx.restore();
    });
  },

  update(story, dt) {
    beat.update(dt, story.game.music, {
      onPuff: () => {
        if (!story.isDark && !story.game.view) sceneFx(story, steamPuff, { x: STEAM_PIPE.x, y: STEAM_PIPE.y, scale: 3, aim: -1.8, power: 0.8 });
      },
    });
  },

  async intro(story) {
    await wagonIntro(story, {
      number: 22,
      title: 'Die Lok',
      lines: [
        'Der Führerstand. Ganz vorne. Weiter geht es nicht.',
        'Um halb zwölf kommt er hierher. Ich muss mich verstecken.',
        'Zweiundzwanzig Ticks Dunkelheit. Noch drei, dann wird es nicht mehr hell.',
      ],
    });
  },

  skipIntro: (story) => skipIntro(story),

  hotspots: {
    recorder: {
      look: 'Ein Fahrtenschreiber. Er zeichnet Geschwindigkeit und Zeit auf – ein langer Papierstreifen.',
      use: (story) => readStrip(story),
    },
    hatch: {
      look: (story) => story.say(story.flags.hatchOpen ? 'Die Luke zum Kohlentender ist offen.' : 'Eine Bodenluke – darunter der Kohlentender. Ein Zahlenschloss mit vier Rädchen.'),
      use: (story) => openHatch(story),
    },
    desk: {
      look: 'Das Fahrpult. Hebel, Ventile, ein Schlüsselloch.',
      use: 'Ohne Lok-Schlüssel rührt sich hier nichts.',
    },
    keyhole: {
      look: 'Das Schlüsselloch für den Lok-Schlüssel. Leer.',
      use: 'Ohne Lok-Schlüssel geht hier gar nichts.',
    },
    clock: { look: 'Eine kleine Uhr im Führerstand. Es ist kurz nach elf.' },
    firebox: { look: 'Die Feuerbüchse. Sie glüht.', use: 'Viel zu heiß.' },
    waterGlass: { look: 'Der Wasserstand. Halb voll.' },
    other: { look: 'Er. Mit meiner Mütze, meiner Brille, meinem Schal.', use: (story) => confront(story) },
    conductor: { look: 'Der Schaffner. Älter. Mit Schnurrbart. Er sieht aus wie ich – in zwanzig Jahren.', use: (story) => story.say('Er sieht mich nur an.') },
    window: {
      look: (story) => story.say(story.isDark ? 'Tunnel.' : 'Die Schienen glänzen im Mondlicht. Ganz vorne.'),
      use: (story) => waitForTunnel(story),
    },
  },

  items: {
    familyPhoto: { look: (story) => story.card({ draw: (ctx) => drawEvidence(ctx, 'family') }) },
    pressPhoto: { look: (story) => story.card({ draw: (ctx) => drawEvidence(ctx, 'press') }) },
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
//  1. Fahrtenschreiber und Luke
// ============================================================================================

async function readStrip(story) {
  if (inTunnel(story)) return story.say('Im Dunkeln sehe ich die Linie nicht.');
  const state = { offset: 0, shown: 0, time: 0 };
  await story.view('picture', {
    state,
    draw: (ctx, view) => drawStrip(ctx, { offset: view.state.shown, time: view.state.time }),
    // Der Streifen rollt weich zur neuen Stellung
    update: (dt, view) => {
      const s = view.state;
      s.time += dt;
      s.shown += (s.offset - s.shown) * Math.min(1, dt * 7);
    },
    spots: STRIP_SPOTS,
    area: { x: 120, y: 90, w: 1040, h: 560 },
    help: 'Pfeile: Streifen rollen  ·  Rechtsklick: zurück',
    onClick: async (spot, view) => {
      const s = view.state;
      s.offset = Math.max(0, Math.min(4, s.offset + (spot.id === 'forward' ? 1 : -1)));
      if (s.offset >= 3) s.weiche = true;
      story.sound('paper');
    },
  });
  if (story.flags.stripRead) return;
  if (!state.weiche) return story.say('Weiterrollen. Ich muss die Marken für Kilometer 24 und 25 zusammen sehen.');
  story.flags.stripRead = true;
  await story.say('Der Streifen aus der Weihnachtsnacht. Die Geschwindigkeit bleibt die ganze Zeit oben – niemand hat gebremst.');
  story.note('Fahrtenschreiber vom 24.12.: konstant 60 km/h, niemand hat gebremst. Uhrzeiten stehen nur bei den vollen Kilometern.');
}

async function openHatch(story) {
  const f = story.flags;
  if (f.hatchOpen) return hide(story);
  if (!f.stripRead) return story.say('„Zeit an Weiche 7“. Ich brauche den Streifen vom Fahrtenschreiber. Weiche 7 liegt bei Kilometer 24,7.');
  const opened = await tryCode(story, {
    id: 'hatch22', code: HATCH_CODE, style: 'steel',
    wrong: (s) => (s.flags.stripRead ? 'Falsch. Wann genau war der Zug an Weiche 7?' : 'Falsch. Vier Ziffern – eine Uhrzeit?'),
  });
  if (!opened) return;
  f.hatchOpen = true;
  story.sound('creak');
  sceneFx(story, fallingDust, { x: 190, y: 650, width: 120, count: 26, rise: true, palette: ['#1e1814', '#3a3028', '#5a4e42', '#867868'] });
  await story.say('Dreiundzwanzig Uhr dreiundvierzig. Genau da ist der Zug an Weiche 7 abgebogen. Die Luke ist auf.');
  await hide(story);
}

// ============================================================================================
//  2. Warten im Tender
// ============================================================================================

async function hide(story) {
  const f = story.flags;
  if (f.caught) return story.say('Ich muss mich nicht mehr verstecken.');
  await story.say('Ich klettere in den Tender und ziehe die Luke fast zu. Durch den Spalt sehe ich den Führerstand.');
  await story.say('An der Tür sieht er mich. Ich muss dort hoch, wo er den Schlüssel dreht. Erst wenn das Schloss klickt.');
  const state = { minute: f.timingNoted ? 28 : 24, seconds: 0 };
  pixels.clear();
  const result = await story.view('picture', {
    state,
    backdrop: 1,
    draw: (ctx, view) => {
      drawTender(ctx, { ...view.state, background: story.scene.background });
      pixels.draw(ctx);
    },
    spots: OUT_SPOTS,
    help: 'Den Ausstieg wählen, sobald das Schloss klickt  ·  Rechtsklick: zurück',
    update: (dt, view) => {
      const s = view.state;
      s.seconds += dt * 30; // eine Minute alle zwei Sekunden
      pixels.update(dt);
      if (s.seconds >= 60) {
        s.seconds -= 60;
        s.minute += 1;
        if (s.minute === 30) {
          story.sound('door');
          pixels.spawn(steamPuff, { x: 330, y: 330, scale: 4, aim: -0.35, power: 1.2, seed: seed() }); // Luftzug durch die offene Tür
        }
        if (s.minute === 31) story.sound('key');
        if (s.minute === 32) story.sound('footsteps');
        if (s.minute >= 33) view.close('late');
      }
    },
    onClick: (spot, view) => {
      view.close(tenderResult(view.state.minute, spot.id));
    },
  });
  pixels.clear();
  if (result === false) return story.say('Ich klettere wieder hinaus. Noch ist es nicht so weit.');
  if (result !== 'ok') return missed(story, result);
  f.caught = true;
  f.otherHere = true;
  story.player.x = 560;
  story.player.y = 640;
  story.player.facing = 'right';
  await story.cutscene(async () => {
    await story.say('Halb zwölf. Er steckt den Schlüssel ins Schloss – jetzt!');
    story.sound('creak');
    await story.say('Stehen bleiben!');
    story.character('other').pose = 'left';
    await story.speakAs('other', '…');
    await story.say('Ich weiß, wer du bist. Oder – ich weiß, was du tust. Du holst sie. Einen nach dem anderen.');
  });
  story.note('In der Lok: Um halb zwölf kam er mit dem Lok-Schlüssel. Ich habe ihn erwischt. Welche seiner Aussagen widerlegen die Fotos und Miras Karte?');
  await confront(story);
}

async function missed(story, how) {
  await story.cutscene(async () => {
    if (how === 'place') {
      await story.say('Der richtige Moment, aber hier knarrt das Brett. Direkt unter dem Fahrpult wäre ich nah genug.');
    } else if (how === 'early') {
      await story.say('Ich klettere hinaus – zu früh! Die Tür geht auf, er sieht mich …');
      await story.say('… und weg ist er. Zurück in den Zug.');
    } else {
      await story.say('Zu spät! Er hat den Schlüssel schon wieder abgezogen und ist fort.');
    }
    await story.fadeOut(1);
    story.motion.skipToTunnel(1);
    await story.wait(2.2);
    story.fadeIn(1);
    await story.say('Neue Runde. Gleiche Zeit. Noch einmal – erst wenn rechts am Pult der Schlüssel klickt.');
  });
  if (!story.flags.timingNoted) {
    story.flags.timingNoted = true;
    story.note('Im Tender warten: Um 23:30 kommt er herein, um 23:31 steckt er den Schlüssel ins Pult. Dann herauskommen – nicht früher, aber auch nicht viel später.');
  }
}

// ============================================================================================
//  3. Die Beweise
// ============================================================================================

async function confront(story) {
  const f = story.flags;
  if (!f.caught || f.revealed) return;
  const refuted = f.refuted ??= [];
  while (refuted.length < Object.keys(CLAIMS).length) {
    const open = Object.keys(CLAIMS).filter((id) => !refuted.includes(id));
    await story.say('Welche Aussage kann ich widerlegen?');
    const claim = open[await story.choose(open.map((id) => CLAIMS[id][0]))];
    if (!claim) return;
    const [line, hint, reply] = CLAIMS[claim];
    await story.speakAs('other', line);
    const ids = Object.keys(EVIDENCE);
    const proof = ids[await story.choose(ids.map((id) => EVIDENCE[id] + ' vorlegen.'))];
    if (!proof) return;
    await story.card({ draw: (ctx) => drawEvidence(ctx, proof) });
    if (proof !== claim) {
      await story.say('Das beweist es nicht. ' + hint);
      continue;
    }
    await story.say(reply);
    refuted.push(claim);
    story.note(line + ' Widerlegt durch: ' + EVIDENCE[proof] + '.');
  }
  await reveal(story);
}

async function reveal(story) {
  const f = story.flags;
  f.revealed = true;
  await story.cutscene(async () => {
    await story.wait(0.6);
    story.sound('dread');
    await story.say('Er hebt langsam die Hand … und nimmt die Mütze ab.');
    f.otherHere = false;
    f.capOff = true;
    await playFilm(story);
    await story.wait(0.4);
    await story.say('Graue Schläfen. Ein Schnurrbart. Ein älteres Gesicht. Das Gesicht vom Familienfoto.');
    await story.say('Als er die Mütze sinken lässt, rutscht sein Ärmel hoch.');
    // Dasselbe Bild wie beim Erwachen in Wagen 1. Der Spieler bestimmt die Länge der Pause.
    story.sceneVolume = 0;
    await story.card({ kind: 'hand' });
    await story.wait(0.65);
    story.sceneVolume = 1;
    await story.say('„Nicht einschlafen.“ Selbst der Strich darunter … Das ist meine Schrift.');
    await story.say('Der Schaffner.');
    await story.speakAs('conductor', 'Ich bin du, Junge.');
    await story.say('Das ist unmöglich. Ich bin siebzehn!');
    await story.speakAs('conductor', 'Wer in dieser Nacht bleibt, vergisst. Und das Vergessen nimmt einem die Jahre. Frag Herrn Tick.');
    await story.speakAs('conductor', 'Ich bin seit der ersten Runde hier. Ein Teil von mir hat alles vergessen – bis zurück zu dem Jungen, der Detektiv werden wollte.');
    await story.speakAs('conductor', 'Der Teil bist du. Der, der alle retten will. Der, der nicht loslassen kann.');
    await story.speakAs('conductor', 'Der Tunnel ist kein Ende. Er ist der Ausgang. Wer durchgeht, bekommt seine Jahre zurück und steht um 23:47 am Bahnsteig. So, wie der Zug ankommen sollte.');
    await story.speakAs('conductor', 'Martha wartet dort. Seit der ersten Runde. Und K. ist jetzt bei ihr.');
    await story.speakAs('conductor', 'Das Glas im Speisewagen war kein Gift. Ein Schlaftrunk. Für die, die Angst haben.');
    await story.speakAs('conductor', 'Und du holst sie mir jede Runde zurück. Während der Tunnel wächst.');
    await story.say('Warum hast du es mir nicht einfach gesagt?');
    await story.speakAs('conductor', 'Hättest du mir geglaubt? Du musstest es selbst herausfinden. Deshalb die Akte. Die Briefe. Die Zeichen.');
    await story.say('… Du lügst.');
    await story.speakAs('conductor', 'Halb zwölf. Wie jede Runde.');
    story.sound('key');
    await story.say('Er zieht den Lok-Schlüssel ab, steckt ihn ein – und geht an mir vorbei. Einfach so.');
    await walkOut(story, story.character('conductor'), () => { f.capOff = false; });
    story.sound('door');
    story.note('Er nahm die Mütze ab: der Schaffner, älter, mit Schnurrbart. „Ich bin du. Wer hier bleibt, vergisst – und das Vergessen nimmt einem die Jahre. Ein Teil von mir hat alles vergessen, bis zu dem Jungen, der Detektiv werden wollte. Das bist du.“ Der Tunnel ist der Ausgang: Wer durchgeht, bekommt seine Jahre zurück und steht um 23:47 am Bahnsteig. Martha wartet dort. Das „Gift“ war ein Schlaftrunk. „Und du holst sie mir jede Runde zurück.“ Ich sagte: „Du lügst.“ Er ging mit dem Lok-Schlüssel.');
    await finishWagon(story, {
      number: 22,
      title: 'Ende von Wagen 22',
      lines: ['„Ich bin du. Der Tunnel ist kein Ende, er ist der Ausgang. Und du holst sie mir jede Runde zurück.“', '„Du lügst.“'],
      nextTitle: 'im Wartungsgang',
    });
  });
}

// ============================================================================================
//  Zwischensequenz: die Mütze (Double Exposure)
// ============================================================================================

async function playFilm(story) {
  let heard = 0;
  await prepareCapFilm();
  await story.view('picture', {
    opaque: true,
    staysInDark: true,
    backdrop: 1,
    spots: [],
    draw: (ctx, view) => drawCapFilm(ctx, view.age),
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
  if (!f.hatchOpen) {
    return { id: 'hatch', lines: [
      'Am Fahrtenschreiber bis km 24 und 25 weiterrollen. Die Luke will vier Ziffern. Der Fahrtenschreiber zeigt Kilometer und Uhrzeiten aus jener Nacht – wann war der Zug an Weiche 7?',
      'Weiche 7 lag bei Kilometer 24,7 (das Tunnelfoto im Fotolabor). Auf dem Streifen stehen nur volle Kilometer: km 24 um 23:43, km 25 um 23:44.',
      '60 km/h sind ein Kilometer pro Minute: 24,7 ist 42 Sekunden nach 23:43 – es ist noch 23:43 → 2343.',
    ] };
  }
  if (!f.caught) {
    return { id: 'wait', lines: [
      'Im Tender verstecken und warten: Er kommt um halb zwölf.',
      'Um 23:30 geht die Tür auf, um 23:31 steckt er den Schlüssel ins Pult. Nur um 23:31 am Fahrpult herauskommen. Um 23:32 geht er schon.',
    ] };
  }
  return { id: 'evidence', lines: [
    'Wähle eine Behauptung und dann den Beweis, der sie widerlegt. Schon entkräftete Aussagen bleiben gestrichen.',
    'Bahnsteig → Pressefoto. Miras Wunsch → Karte. Weihnachten → Familienfoto.',
  ] };
}

// Er geht an Joseph vorbei (vorne entlang) nach links hinaus, zurück in den Zug. hide() blendet ihn über
// den Merker aus; danach steht er unsichtbar wieder an seinem Platz – für die nächste Runde.
async function walkOut(story, figure, hide) {
  await figure.moveTo(700, 700, 0.7);
  const going = figure.moveTo(-90, 700, 3.4);
  await story.wait(2.9);
  await figure.fade(0, 0.5);
  await going;
  hide();
  figure.moveTo(figure.data.x, figure.data.y, 0);
  figure.pose = figure.data.pose ?? 'front';
  figure.alpha = 1;
}
