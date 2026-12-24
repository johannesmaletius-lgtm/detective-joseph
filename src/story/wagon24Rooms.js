import { barCar } from '../scene/barCar.js';
import { boilerCar } from '../scene/boilerCar.js';
import { diningCar } from '../scene/diningCar.js';
import { musicSalon } from '../scene/musicSalon.js';
import { playroom } from '../scene/playroom.js';
import { sleepingCar } from '../scene/sleepingCar.js';
import { save24 } from './wagon24Progress.js';
import { cachedLayer } from './art/common.js';
import { ROOM_PROPS } from './art/wagon24RoomProps.js';
import { darkAround } from './art/viewKit.js';
import { clamp, ease } from './viewTools.js';
import { inTunnel } from './wagonCommon.js';
import { flagView, knitView, menuView, platformView, reportView, sheetsView, VOICES } from './wagon24Views.js';

// Tür 24: der Rundgang. Joseph geht noch einmal in die sechs Wagen, in denen jemand geblieben ist.
// Jeder hält sich an einer Sache fest. Ist sie gelöst, gibt er Joseph eine Kerze, macht das Licht aus und geht.
// Die Räume sind die alten Szenen mit nur noch den Stellen, die jetzt etwas bedeuten.

export const TOUR = ['bruno', 'ilse', 'barkeeper', 'moll', 'mira', 'heizer'];
const ILSE = { x: 380, y: 270 };

let dark = null; // { at: Zugzeit, zu der das Licht ausging } – malt die Dunkelheit über den Raum

// place: wo jemand heute steht, names: andere Namen für Stellen
const room = (base, keep, { who, place, names = {} }) => ({
  ...base,
  id: base.id + '24',
  train: { ...base.train, lightsOutInTunnel: false },
  characters: (base.characters ?? []).filter((c) => TOUR.includes(c.id)).map((c) => ({ ...c, ...place })),
  props: [...(base.props ?? []), ...(ROOM_PROPS[who] ?? [])],
  animations: [{ id: 'lightsOut', layer: 'over', x: 0, y: 0, width: 1280, height: 720 }],
  hotspots: base.hotspots.filter((h) => keep.includes(h.id)).map((h) => ({ ...h, name: h.id === 'door' ? 'Zum Wagenplan' : names[h.id] ?? h.name })),
});

// Vor den Fenstern: Fährt der Zug gerade durch den Tunnel, sieht man keinen Schnee
const SNOW = (story) => story.say(inTunnel(story) ? 'Draußen der Tunnel. Schwarz.' : 'Schnee.');

// Was in den Wagen zu sagen ist. problem: beim ersten Ansprechen, again: jedes weitere Mal
export const ROOMS = {
  bruno: {
    wagon: 4, name: 'Bruno', view: menuView, exit: [640, 424, 1.6],
    scene: room(diningCar, ['kitchen', 'register', 'tray', 'goggles', 'scarf', 'tableLV', 'tableRV', 'door', 'window'], { who: 'bruno' }),
    arrive: 'Es riecht nach Gans. Und nach Rotkohl. Und nach allem anderen auch.',
    problem: async (story) => {
      await story.speakAs('bruno', 'Herr Schaffner! Zehn Bestellungen, drei Flammen, eine Stunde. Es geht nie auf!');
      await story.speakAs('bruno', 'Jede Runde fange ich von vorn an. Erst wenn alles auf dem Tisch steht, kann ich hier weg.');
      await story.say('Zeigen Sie mir die Zettel.');
    },
    solved: async (story) => {
      await story.speakAs('bruno', 'Acht. Es sind nur noch acht.');
      await story.speakAs('bruno', 'Herr K. und Herr Tick … die essen längst zu Hause.');
      await story.speakAs('bruno', 'Und ich habe jede Runde für sie mitgekocht. Deshalb ging es nie auf.');
      await story.say('Dann ist jetzt alles auf dem Tisch.');
    },
    candle: 'Die stand auf Tisch sechs. Nehmen Sie sie mit. Der Abwasch bleibt stehen. Zum ersten Mal!',
    note: 'Bruno hat für zwei mitgekocht, die schon zu Hause sind. Jetzt geht der Kochplan auf. Er hat mir die Kerze von Tisch sechs gegeben.',
    tips: [
      'Zählen hilft: Drei Flammen mit je zwölf Feldern sind 36 Felder. Alle zehn Zettel brauchen mehr. Wer hat bestellt, und wer sitzt gar nicht mehr im Zug?',
      'Die Zettel von Herrn K. und Herrn Tick auf den Spieß. Dann mit der Gans anfangen: Sie füllt mit der Soße genau eine Flamme. Der Pudding kommt ganz nach vorn.',
    ],
    look: { kitchen: 'Drei Flammen. Jede brennt.', register: 'Die Kasse. Heute zahlt niemand mehr.', tray: 'Acht Gläser. Mehr braucht er nicht.', goggles: 'Die Fliegerbrille des jungen J. Meine.', scarf: 'Der grüne Schal. Liegen geblieben.', tableLV: 'Hier saß Herr K. Sein Stuhl ist leer.', tableRV: 'Tisch sechs. Hier saßen eine Dame und ein kleines Mädchen.', window: SNOW },
  },

  ilse: {
    wagon: 5, name: 'Oma Ilse', view: knitView,
    scene: room(sleepingCar, ['ilse', 'drawer', 'book', 'cup', 'lamp', 'door1', 'door2', 'door4', 'door', 'window'], { who: 'ilse' }),
    arrive: 'Hier ist es still. Nur zwei Nadeln klappern.',
    problem: async (story) => {
      await story.speak('… zwei rechts … zwei links … und dann … wie ging das Muster …', { at: ILSE, color: VOICES.ilse });
      await story.say('Sie schläft. Aber unter der Decke stricken ihre Hände weiter. Immer dieselbe Reihe.');
      await story.say('Neben ihr liegt das Muster. Darauf stehen nur Zahlen. Wenn sie wüsste, was es wird …');
    },
    solved: async (story) => {
      await story.say('Ein Dach. Ein Schornstein. Zwei Fenster, und in beiden brennt Licht.');
      await story.speak('Das ist unser Haus.', { at: ILSE, color: VOICES.ilse });
      story.flags.ilseAwake = true;
      await story.say('Sie hat die Augen offen. Zum ersten Mal.');
      await story.speak('Jetzt weiß ich, wo ich hinwill.', { at: ILSE, color: VOICES.ilse });
    },
    candle: 'Vom Nachttisch, Junge. Ich brauche sie nicht mehr. Ich bin wach.',
    note: 'Oma Ilses Strickmuster ist ein Haus: unseres. Sie ist aufgewacht. Von ihr habe ich die Kerze vom Nachttisch.',
    tips: [
      'Mit den großen Zahlen anfangen. Die Reihe mit der 10 ist ganz rot. In einer Reihe mit der 8 sind die mittleren sechs Maschen sicher rot, egal wo sie beginnt.',
      'Die Spalte mit der 9 und die beiden Spalten mit der 8 in der Mitte verraten fast die ganze obere Hälfte. Was sicher hell ist, ankreuzen.',
    ],
    look: { drawer: 'Ihre Wolle. Rote ist noch da, die grüne ist leer.', book: 'Das Fahrgastbuch. Abteil 3: „Bitte nicht wecken.“', cup: 'Kalter Tee.', lamp: 'Die Lampe summt leise.', door1: 'Abteil 1. Leer.', door2: 'Abteil 2. Leer.', door4: 'Abteil 4. Herr K. hat hier gewohnt. Das Bett ist gemacht.', window: SNOW },
  },

  barkeeper: {
    wagon: 7, name: 'Barkeeper', view: reportView,
    scene: room(barCar, ['coaster', 'glasses', 'bottles', 'jukebox', 'backTable', 'frontTable', 'door', 'window'], { who: 'barkeeper', names: { glasses: 'Drei Gläser', coaster: 'Zwei Bierdeckel' } }),
    arrive: 'Die Bar ist leer. Nur einer steht noch da und poliert Gläser.',
    problem: async (story) => {
      await story.speakAs('barkeeper', 'Zwei Gläser sind noch voll. Auf dem einen Deckel steht „Joseph“. Auf dem anderen „ich“.');
      await story.speakAs('barkeeper', 'Beides ist Ihre Schrift. Und ich mache keine Bar zu, solange ein Fall offen ist.');
      await story.speakAs('barkeeper', 'Was in diesem Zug geredet wurde, habe ich auf Deckel geschrieben. Schreiben Sie Ihren letzten Bericht, Herr Detektiv.');
    },
    solved: async (story) => {
      await story.say('Zwei, die gleichzeitig hinausgehen. Und dann vielleicht nur noch einer.');
      story.sound('clink');
      await story.say('Er schiebt die beiden Gläser zusammen, bis sie sich berühren.');
      await story.speakAs('barkeeper', 'Dann fehlt ja nur noch der Beweis.');
    },
    candle: 'Vom hinteren Tisch. Da hat Herr K. immer gewartet. Sie wird nicht mehr gebraucht.',
    note: 'Der letzte Bericht: Gehen der andere Joseph und ich gleichzeitig hinaus, könnte aus uns wieder ein Ganzes werden. Beweisen kann ich es noch nicht. Der Barkeeper gab mir die Kerze vom hinteren Tisch.',
    tips: [
      'Welche Veränderung hast du mit eigenen Augen gesehen? Damit fängt der Bericht an.',
      'Für die ersten vier Lücken gibt es je einen Deckel, auf dem es fast wörtlich steht. Der fünfte verbindet beide.',
    ],
    look: { coaster: 'Ein Bierdeckel. Meine Schrift. Beide Male.', glasses: 'Zwei davon sind noch voll. Niemand hat sie angerührt.', bottles: 'Alle Flaschen stehen gerade. Er hat aufgeräumt.', jukebox: 'Sie leuchtet noch. Aber sie spielt nichts mehr.', backTable: 'Hier hat Herr K. gewartet. Jede Runde.', frontTable: 'Ein leerer Tisch, eine Laterne.', window: SNOW },
  },

  moll: {
    wagon: 12, name: 'Herr Moll', view: sheetsView, exit: [650, 440, 2.6],
    scene: room(musicSalon, ['stand', 'keys', 'flowers', 'gramophone', 'chandelier', 'sofa', 'door', 'window'], { who: 'moll', place: { x: 486, y: 520, pose: 'left', walkTo: [600, 560], facing: 'left' } }), // am Klavier, nicht mehr am Sofa
    arrive: 'Er steht am Klavier und bewegt die Finger in der Luft.',
    problem: async (story) => {
      await story.speakAs('moll', 'Ich kann nicht aufhören, Junge. Auf dem letzten Blatt steht kein Schluss.');
      await story.speakAs('moll', 'Vier dünne Blätter. Keine Noten, nur Löcher. So etwas hat das Klavier früher allein gespielt.');
      await story.say('Legen wir sie übereinander. Und stellen eine Lampe dahinter.');
    },
    solved: async (story) => {
      await story.say('Das sind keine Noten. Das ist ein Bild.');
      await story.speakAs('moll', 'Eine Kerze. Und sie brennt.');
      await story.speakAs('moll', 'Da steht kein Schluss. Da steht: Mach das Licht aus und geh nach Hause.');
      story.sound('thud');
      story.flags.lidClosed = true;
      await story.say('Er klappt den Deckel zu.');
    },
    candle: 'Vom Klavier. Sie hat mir lange genug geleuchtet.',
    note: 'Herrn Molls letztes Blatt war kein Lied, sondern eine Kerze aus Löchern. Er hat den Klavierdeckel zugeklappt und mir seine Kerze gegeben.',
    tips: [
      'Jedes Loch, das nicht zusammenpasst, schluckt Licht. Erst nur EIN Blatt auflegen und in allen acht Lagen schauen, wann am meisten Lichter durchkommen.',
      'Vier Drehungen, dann wenden, noch vier Drehungen. Die Lage mit den meisten Lichtern ist die richtige. Das Blatt wieder wegnehmen und mit den anderen beiden genauso.',
    ],
    look: { stand: 'Vier dünne Blätter mit Löchern.', keys: 'Der Deckel ist offen. Noch.', flowers: 'Frische Blumen. Jede Runde dieselben.', gramophone: 'Die Platte ist zu Ende.', chandelier: 'Sechs Kerzen, die nie herunterbrennen.', sofa: 'Hier hat ihm nie jemand zugehört.', window: SNOW },
  },

  heizer: {
    wagon: 21, name: 'Heizer', view: flagView, exit: [646, 510, 2.2],
    scene: room(boilerCar, ['switches', 'gauge', 'valves', 'firebox', 'coal', 'shovel', 'locker', 'door', 'window'], { who: 'heizer', names: { switches: 'Kasten für die Warnfahne' } }),
    arrive: 'Heiß hier. Der Heizer steht da und hält mit beiden Händen eine Schnur fest.',
    problem: async (story) => {
      await story.speakAs('heizer', 'Weg kann ich hier nicht, Chef. Einer muss die Warnfahne halten!');
      await story.speakAs('heizer', 'Drei Schaugläser. Sind die sich nicht einig, muss die Fahne hoch. Das mache ich von Hand. Tag und Nacht.');
      await story.speakAs('heizer', 'Der Kasten da könnte das allein. Aber mir hat nie einer gezeigt, wie die Plättchen gehören.');
    },
    solved: async (story) => {
      await story.speakAs('heizer', 'Und jetzt … nehme ich die Hände weg.');
      await story.wait(1.8);
      await story.speakAs('heizer', 'Nichts passiert.');
      await story.speakAs('heizer', 'Der braucht mich gar nicht.');
      await story.say('Er sieht seine Hände an, als hätte er sie lange nicht gesehen.');
    },
    candle: 'Für die Nachtschicht. Die ist jetzt vorbei.',
    note: 'Die Warnfahne prüft jetzt allein. Der Heizer hat losgelassen und mir die Kerze für die Nachtschicht gegeben. Bis Kilometer 24,7 fährt der Zug auch ohne ihn.',
    tips: [
      'Drei Gläser auf einmal vergleicht kein Plättchen. Aber zwei Nachbarn schon: erst A mit B und B mit C.',
      'Platz X und Platz Y sollen melden, wenn ihre beiden Gläser verschieden sind. Für die Fahne reicht dann eine einzige Meldung.',
    ],
    look: { switches: 'Der kleine Kasten für die Warnfahne. Drei Plätze, alle leer.', gauge: 'Der Druck steht ruhig bei fünfundzwanzig.', valves: 'Rot, Gelb, Blau. Alles zu.', firebox: 'Die Glut reicht noch für ein paar Kilometer.', coal: 'Ein Bunker voller Kohlen.', shovel: 'Der Griff ist ganz blank.', locker: 'Innen hängt das Foto: er und ich vor der alten Lok.', window: SNOW },
  },

  mira: {
    wagon: 15, name: 'Mira', view: platformView, exit: [650, 440, 2.4],
    scene: room(playroom, ['dollhouse', 'railway', 'horse', 'dolls', 'teddy', 'desk', 'boxes', 'door', 'window'], { who: 'mira' }),
    arrive: 'Mira steht neben dem Puppenhaus-Bahnhof und wartet.',
    problem: async (story) => {
      await story.speakAs('mira', 'Ich kann noch nicht. Ich warte auf Papa.');
      await story.speakAs('mira', 'Wenn der Zug ankommt, stehen alle am Bahnsteig. Ich hab aufgeschrieben, wer wo steht.');
      await story.speakAs('mira', 'Aber einer bleibt immer übrig.');
    },
    solved: async (story) => {
      await story.speakAs('mira', 'Papa wartet gar nicht. Papa kommt an!');
      await story.speakAs('mira', 'Diesmal kommst du mit.');
      await story.say('… Ja. Diesmal komme ich mit.');
    },
    candle: 'Die ist vom Puppenhaus. Die ist ganz klein. Geht das?',
    after: (story) => story.say('Die ist genau richtig.'),
    note: 'Auf Miras Bahnsteig ist kein Platz für Papa, weil er im Zug sitzt, der ankommt. „Diesmal kommst du mit.“ Sie hat mir die winzige Kerze aus dem Puppenhaus gegeben.',
    tips: [
      'Mama steht auf dem Platz direkt am Zug, Herr K. daneben. Oma hat links und rechts jemanden: Mira und Bruno.',
      'Sechs Plätze, sieben Figuren. Der Zug auf dem Bild hat eine offene Tür. Wer kommt da an?',
    ],
    look: { dollhouse: 'Der Puppenhaus-Bahnhof. Die Uhr steht auf 23:47.', railway: 'Die kleine Bahn. Sie ist vor dem Tunnel stehen geblieben.', horse: 'Ein Schaukelpferd mit roter Satteldecke.', dolls: 'Die Puppen sitzen in einer Reihe.', teddy: 'Der Bär passt auf.', desk: 'Buntstifte. Auf dem Papier: ein Zug.', boxes: 'Fast alles eingeräumt.', window: SNOW },
  },
};
export const wagonOf = (who) => ROOMS[who].wagon;
export const waiting = (story) => TOUR.filter((who) => !(story.flags.helped ?? []).includes(who));

// In den Wagen gehen. leave() bringt Joseph zurück an den Wagenplan.
export async function visit(story, who, leave) {
  const { scene, look, arrive } = ROOMS[who];
  dark = null;
  story.flags.room = who;
  await story.fadeOut(0.5);
  story.sound('door');
  await story.game.enterRoom(scene, hotspotsOf(who, look, leave));
  story.scene.paintSpot('lightsOut', (ctx) => drawDark(ctx, story));
  story.fadeIn(0.8);
  await story.wait(0.5);
  const seen = (story.flags.seen ??= []);
  if (seen.includes(who)) return;
  seen.push(who);
  await story.cutscene(() => story.say(arrive));
}

const TOUCH = { bruno: ['kitchen'], ilse: [], barkeeper: ['coaster', 'glasses'], moll: ['stand', 'keys'], heizer: ['switches'], mira: ['dollhouse'] }; // Dinge, die zum Rätsel führen
function hotspotsOf(who, look, leave) {
  const talk = (story) => help(story, who, leave);
  const spots = Object.fromEntries(Object.entries(look).map(([id, line]) => [id, { look: line, use: TOUCH[who].includes(id) ? talk : line }]));
  return {
    ...spots,
    [who]: { look: ROOMS[who].name + '.', use: talk },
    door: { look: 'Zurück zum Wagenplan.', use: (story) => leave(story) },
  };
}

// Ansprechen → Rätsel → Kerze → Licht aus
async function help(story, who, leave) {
  const { problem, view, solved, candle, after, note, exit } = ROOMS[who];
  const f = story.flags;
  // Schon gegangen: Die Kerze gibt es nur einmal, auch wenn man seine Sachen noch einmal anklickt
  if (f.helped?.includes(who)) return leave(story);
  const asked = (f.asked ??= []);
  if (!asked.includes(who)) {
    asked.push(who);
    await story.cutscene(() => problem(story));
  }
  if (!(await view(story))) return;
  f.helped = [...(f.helped ?? []), who];
  await story.cutscene(async () => {
    await story.wait(0.3);
    await solved(story);
    const say = (line) => (who === 'ilse' ? story.speak(line, { at: ILSE, color: VOICES.ilse }) : story.speakAs(who, line));
    story.sound('match');
    await say(candle);
    await after?.(story);
    const count = f.helped.length;
    await story.say(count === 6 ? 'Die sechste Kerze. Die Laterne ist voll.' : `Ich stecke die Kerze in die Laterne. ${['', 'Eine', 'Zwei', 'Drei', 'Vier', 'Fünf'][count]} von sechs.`);
    story.note(note);
    if (who === 'ilse') {
      // Sie ist Teil des Hintergrundbilds: Im Dunkeln steht sie auf und geht
      await story.fadeOut(0.6);
      dark = { at: -9 };
      story.sound('footsteps');
      await story.wait(1.1);
      await story.fadeIn(0.9);
      await story.say('Sie macht hinter sich das Licht aus.');
    } else {
      const figure = story.character(who);
      const going = exit && figure.moveTo(...exit);
      if (exit) await story.wait(Math.max(0.2, exit[2] - 0.5));
      await figure.fade(0, 0.6);
      await going;
      story.sound('click');
      story.sound('lightsOff');
      dark = { at: story.motion.time };
      await story.wait(1.6);
    }
    save24(story);
  });
  await leave(story);
}

// Licht aus: Nur Josephs Laterne leuchtet noch, mit jeder Kerze etwas weiter
function drawDark(ctx, story) {
  if (story.flags.room === 'ilse' && story.flags.ilseAwake) {
    if (dark) ctx.drawImage(cachedLayer('w24-curtain', bunkCurtain), 0, 0, 1280, 720);
    else openEyes(ctx, story.motion.time);
  }
  if (!dark) return;
  const u = ease(clamp((story.motion.time - dark.at) / 0.9));
  const { x, y } = story.player;
  const candles = story.flags.helped?.length ?? 1;
  const r = 230 + candles * 34 + Math.sin(story.motion.time * 7) * 4;
  darkAround(ctx, 'w24-dark', [[0, '30, 14, 4', 0.13], [0.36, '24, 11, 5', 0.29], [0.68, '12, 7, 8', 0.73], [1, '5, 5, 14', 1]], x, y - 130, r, 0.9 * u);
}

// Oma Ilse ist Teil des Hintergrundbilds: offene Augen und, wenn sie weg ist, ein zugezogener Vorhang
function openEyes(ctx, time) {
  const blink = time % 4.3 < 0.14 ? 0.15 : 1;
  for (const [x, y] of [[347.5, 320], [366.5, 321.5]]) {
    ctx.beginPath();
    ctx.ellipse(x, y, 7.5, 5.4, 0.08, 0, Math.PI * 2);
    ctx.fillStyle = '#c9855a';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, y, 5.6, 3.6 * blink, 0.08, 0, Math.PI * 2);
    ctx.fillStyle = '#fff3dc';
    ctx.fill();
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = '#2b1609';
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(x + 1.6, y, 2.1, 2.6 * blink, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#2b1609';
    ctx.fill();
  }
}

function bunkCurtain(ctx) {
  const left = 318, right = 429;
  const top = (x) => 142 + (x - left) * 0.29, bottom = (x) => 466 - (x - left) * 0.24;
  ctx.beginPath();
  ctx.moveTo(left, top(left));
  ctx.lineTo(right, top(right));
  ctx.lineTo(right, bottom(right));
  ctx.lineTo(left, bottom(left));
  ctx.closePath();
  ctx.fillStyle = '#8f1a14';
  ctx.fill();
  ctx.save();
  ctx.clip();
  for (let i = 0; i < 9; i++) { // Falten
    const x = left + 4 + i * 12.6;
    const fold = ctx.createLinearGradient(x, 0, x + 12.6, 0);
    fold.addColorStop(0, 'rgba(40, 4, 6, 0.75)');
    fold.addColorStop(0.45, 'rgba(214, 62, 38, 0.55)');
    fold.addColorStop(1, 'rgba(40, 4, 6, 0.1)');
    ctx.fillStyle = fold;
    ctx.fillRect(x, 130, 12.6, 350);
  }
  ctx.restore();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#1c0a06';
  ctx.stroke();
}

export function roomTips(who) {
  return { id: 'room-' + who, lines: ROOMS[who].tips };
}
