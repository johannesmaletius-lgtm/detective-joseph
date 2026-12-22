// Regeln der Rätsel in Tür 24 (ohne Zeichnen, damit tools/finale-check.mjs sie nachrechnen kann).
// Bedienung: wagon24Views.js, Zeichnungen: art/wagon24Views.js.

// Wer noch im Zug sitzt: Wagen und Ticks bis zum Tor
export const PEOPLE = {
  mira: { wagon: 15, ticks: 1 },
  barkeeper: { wagon: 7, ticks: 2 },
  moll: { wagon: 12, ticks: 3 },
  bruno: { wagon: 4, ticks: 4 },
  heizer: { wagon: 21, ticks: 5 },
  ilse: { wagon: 5, ticks: 8 },
};

// ============================================================================================
//  Bruno: das Festessen – drei Flammen, zwölf Felder zu fünf Minuten
// ============================================================================================
export const FIELDS = 12;
export const DISHES = {
  goose: { name: 'Gans', fields: 9, by: 'Heizer', stays: 'Die Gans wird' },
  cabbage: { name: 'Rotkohl', fields: 6, by: 'Oma Ilse', stays: 'Der Rotkohl wird' },
  soup: { name: 'Suppe', fields: 5, by: 'Herr Moll', stays: 'Die Suppe wird' },
  dumplings: { name: 'Klöße', fields: 4, by: 'Mira', stays: 'Die Klöße werden' },
  pudding: { name: 'Pudding', fields: 4, by: 'Mira', stays: 'Der Pudding wird' },
  trout: { name: 'Forelle', fields: 4, by: 'Herr K.', gone: true },
  gravy: { name: 'Soße', fields: 3, by: 'Heizer', stays: 'Die Soße wird' },
  chestnuts: { name: 'Maronen', fields: 3, by: 'Oma Ilse', stays: 'Die Maronen werden' },
  omelette: { name: 'Omelett', fields: 3, by: 'Herr Tick', gone: true },
  wine: { name: 'Glühwein', fields: 2, by: 'Barkeeper', stays: 'Der Glühwein wird' },
};

// plan = { Gericht: { flame, start } oder 'spike' (abgesagt) }. Passt ein Zettel an diese Stelle?
export function canCook(plan, id, flame, start) {
  const end = start + DISHES[id].fields;
  if (start < 0 || end > FIELDS) return false;
  return !Object.entries(plan).some(([other, at]) => other !== id && at.flame === flame && at.start < end && at.start + DISHES[other].fields > start);
}

// Erster Fehler im Kochplan: { rule, id } oder null, wenn alles stimmt
export function menuFault(plan) {
  const cancelled = Object.keys(DISHES).find((id) => plan[id] === 'spike' && !DISHES[id].gone);
  if (cancelled) return { rule: 'cancelled', id: cancelled };
  const open = Object.keys(DISHES).find((id) => !plan[id]);
  if (open) return { rule: 'open', id: open };
  const end = (id) => plan[id].start + DISHES[id].fields;
  const cooked = Object.keys(DISHES).filter((id) => plan[id] !== 'spike');
  if (plan.gravy.flame !== plan.goose.flame || plan.gravy.start !== end('goose')) return { rule: 'gravy', id: 'gravy' };
  if (cooked.some((id) => id !== 'pudding' && end(id) <= end('pudding'))) return { rule: 'pudding', id: 'pudding' };
  if (end('chestnuts') > end('cabbage') || end('chestnuts') < end('cabbage') - 3) return { rule: 'chestnuts', id: 'chestnuts' };
  const cold = ['dumplings', 'wine'].find((id) => end(id) !== FIELDS);
  return cold ? { rule: 'hot', id: cold } : null;
}

// ============================================================================================
//  Oma Ilse: das Strickmuster – Zahlen am Rand nennen die roten Maschen, die hintereinander liegen
// ============================================================================================
export const PATTERN = [
  '....##....', '...####.#.', '..#######.', '.########.', '##########',
  '.#..##..#.', '.#..##..#.', '.########.', '.###..###.', '.###..###.',
];
const runs = (stitches) => stitches.split('.').map((run) => run.length).filter(Boolean);
const columnOf = (rows, c) => rows.map((row) => row[c]).join('');
export const ROW_CLUES = PATTERN.map(runs);
export const COLUMN_CLUES = PATTERN.map((_, c) => runs(columnOf(PATTERN, c)));

// Welche Reihen und Spalten stimmen schon? red = Set der roten Maschen (Reihe × 10 + Spalte)
export function knitState(red) {
  const rows = PATTERN.map((row, r) => [...row].map((_, c) => (red.has(r * 10 + c) ? '#' : '.')).join(''));
  const same = (a, b) => a.join() === b.join();
  const rowsRight = rows.map((row, r) => same(runs(row), ROW_CLUES[r]));
  const columnsRight = rows.map((_, c) => same(runs(columnOf(rows, c)), COLUMN_CLUES[c]));
  return { rowsRight, columnsRight, done: [...rowsRight, ...columnsRight].every(Boolean) };
}

// ============================================================================================
//  Der Barkeeper: der letzte Fall – fünf Lücken, zu jeder ein Wort und ein Bierdeckel als Beleg
// ============================================================================================
export const WORDS = ['Richtung', 'Jahre', 'Teil', 'Schlafen', 'Paar', 'Vergessen', 'Uhrzeit', 'Runden', 'Ganzes', 'Erinnerungen', 'Doppelgänger', 'Warten'];
export const COASTERS = {
  clock: { title: 'Die Uhr', note: 'Herr Tick am Ausgang. Vorher, nachher. Sein Alter kommt zurück.' },
  halves: { title: 'Ein Mensch, zwei Teile', note: 'Zwei Hälften einer Gestalt. Beide müssen gleichzeitig ziehen. Und dann?' },
  station: { title: 'Der Bahnhof', note: 'Zwei Runden, zwei Stempel, zweimal 23:47. Wer hinausgeht, steht um 23:47 am Bahnsteig.' },
  page: { title: 'Die leere Seite', note: 'Wer bleibt, vergisst. Das Vergessen nimmt die Jahre.' },
  faces: { title: 'Zwei Gesichter', note: '„Ein Teil von mir hat alles vergessen. Der Teil bist du.“' },
};
export const REPORT = [
  { word: 'Jahre', coaster: 'clock' },
  { word: 'Vergessen', coaster: 'page' },
  { word: 'Teil', coaster: 'faces' },
  { word: 'Uhrzeit', coaster: 'station' },
  { word: 'Ganzes', coaster: 'halves' },
];
// gaps = [{ word, coaster }, …] → je Lücke, was falsch ist
export function reportFaults(gaps) {
  return REPORT.map((right, i) => ({ word: gaps[i].word !== right.word, coaster: gaps[i].coaster !== right.coaster }));
}

// ============================================================================================
//  Herr Moll: das letzte Blatt – vier gelochte Blätter, Licht kommt nur durch, wo alle ein Loch haben
// ============================================================================================
export const HOLES = 9;   // 9 × 9
export const CANDLE_LIGHTS = 28; // so viele Lichter bleiben am Ende übrig
// So liegen sie richtig. Das erste ist festgesteckt, die anderen drei lassen sich drehen und wenden.
export const SHEETS = [
  '..###.... .#.###..# ##.##.... ....#.... ...###... ...###.#. #.####.## ##.###.## #########',
  '.##.#..## #..##...# ...###... #.#.#...# #.######. ...###..# ..####.## #.####### .########',
  '#####..#. ...##.##. ##.##..#. .#.##...# ..#####.. ..#####.# .#.###.## #.####### ########.',
  '##..#..## ##.###### ..####.#. #.###.##. ...#####. .#######. ..####.## ..#####.# ########.',
].map((sheet) => [...sheet.replaceAll(' ', '')].map((ch) => ch === '#'));
export const SHEET_START = [{ turn: 1, flip: true }, { turn: 2, flip: false }, { turn: 3, flip: true }];

// Welches Loch liegt an Stelle i, wenn das Blatt erst gewendet und dann turn-mal nach rechts gedreht ist?
export function sheetHole(sheet, { turn, flip }, i) {
  let r = Math.floor(i / HOLES), c = i % HOLES;
  for (let k = 0; k < turn; k++) [r, c] = [HOLES - 1 - c, r];
  if (flip) c = HOLES - 1 - c;
  return sheet[r * HOLES + c];
}

// Wo kommt Licht durch? lying = Lage der drei losen Blätter, null = liegt daneben
export function lightsThrough(lying) {
  return SHEETS[0].map((hole, i) => hole && lying.every((way, k) => !way || sheetHole(SHEETS[k + 1], way, i)));
}
export const isCandle = (lying) => lying.every(Boolean) && lightsThrough(lying).filter(Boolean).length === CANDLE_LIGHTS;

// ============================================================================================
//  Der Heizer: die Warnfahne – drei Steckplätze, vier Regelplättchen
// ============================================================================================
export const TILES = {
  both: { name: 'beide hell', rule: (a, b) => a && b },
  any: { name: 'mindestens eins hell', rule: (a, b) => a || b },
  one: { name: 'genau eins hell', rule: (a, b) => a !== b },
  same: { name: 'beide gleich', rule: (a, b) => a === b },
};
export const TESTS = Array.from({ length: 8 }, (_, i) => [4, 2, 1].map((bit) => Boolean(i & bit)));
export const flagWanted = ([a, b, c]) => !(a === b && b === c);
// slots = { x, y, z } → was X, Y und die Fahne melden (undefined, solange ein Plättchen fehlt)
export function flagShows(slots, [a, b, c]) {
  const x = slots.x && TILES[slots.x].rule(a, b), y = slots.y && TILES[slots.y].rule(b, c);
  const known = typeof x === 'boolean' && typeof y === 'boolean' && slots.z;
  return { x, y, z: known ? TILES[slots.z].rule(x, y) : undefined };
}
export const flagPasses = (slots) => TESTS.every((test) => flagShows(slots, test).z === flagWanted(test));

// ============================================================================================
//  Mira: der Bahnsteig – sechs Plätze, 0 = ganz vorne am Zug. Papa gehört in den Zug.
// ============================================================================================
export const PLATFORM = ['mama', 'k', 'mira', 'ilse', 'bruno', 'moll'];
export const PLATFORM_CLUES = [
  { say: 'Mama steht ganz vorne. Und Herr K. hält ihr den Schirm.', ok: (at) => at('mama') === 0 && Math.abs(at('k') - at('mama')) === 1 },
  { say: 'Oma steht zwischen mir und Bruno, sonst nascht er.', ok: (at) => Math.abs(at('ilse') - at('mira')) === 1 && Math.abs(at('ilse') - at('bruno')) === 1 },
  { say: 'Ich bin weiter vorne als Bruno.', ok: (at) => at('mira') < at('bruno') },
  { say: 'Herr K. nicht neben Herrn Moll. Die haben sich gestritten.', ok: (at) => Math.abs(at('k') - at('moll')) !== 1 },
];
// places = { Figur: 0…5 oder 'train' } → 'open' (es fehlt jemand), 'clue' (ein Satz stimmt nicht), 'papa' (Papa fehlt noch), 'ok'
export function platformState(places) {
  if (PLATFORM.some((who) => typeof places[who] !== 'number')) return 'open';
  if (!PLATFORM_CLUES.every(({ ok }) => ok((who) => places[who]))) return 'clue';
  return places.papa === 'train' ? 'ok' : 'papa';
}

// ============================================================================================
//  Eine Laterne für sechs – höchstens zwei gehen zusammen, die Laterne muss immer mit
// ============================================================================================
export const LAST_TICK = 24; // bei 25 wird es nicht mehr hell
// state = { gate: Set (wer schon am Tor ist), lantern: 'train' | 'gate', ticks }
export function canWalk(state, group) {
  return group.length >= 1 && group.length <= 2 && group.every((who) => state.gate.has(who) === (state.lantern === 'gate'));
}
export function walk(state, group) {
  const gate = new Set(state.gate);
  for (const who of group) if (!gate.delete(who)) gate.add(who);
  return { gate, lantern: state.lantern === 'train' ? 'gate' : 'train', ticks: state.ticks + Math.max(...group.map((who) => PEOPLE[who].ticks)) };
}

// ============================================================================================
//  Zu zweit an der Weiche – vier Gläser und vier Hebel, vorne und hinten auf denselben Leitungen
// ============================================================================================
// mine = Josephs Gläser, his = die Tafel des anderen, von SEINER linken Seite aus gelesen
export const DUO = [
  { mine: ['lantern', 'bell', 'tunnel', 'tower'], his: ['tunnel', 'tunnel', 'lantern', 'tower'] },
  { mine: ['tunnel', 'tower', 'lantern', 'bell'], his: ['tunnel', 'bell', 'bell', 'lantern'] },
  { mine: ['bell', 'tunnel', 'lantern', 'tower'], his: ['tunnel', 'bell', 'tower', 'lantern'] },
];
// Runde 4 aus der Lok: Der Junge spiegelt nicht mehr – die Tafel muss so liegen, wie er sie sieht.
export const LOCO = { glasses: ['bell', 'lantern', 'tunnel', 'tower'], boy: ['bell', 'tunnel', 'tower', 'lantern'] };
export const SIGNS = ['tunnel', 'lantern', 'bell', 'tower'];
export const mirrored = (list) => [...list].reverse();

// Dienstbuch, Seite 7: Es gilt die erste Regel, die passt. wires = die Gläser der Lok in Josephs Reihenfolge
export function duoLever(mine, wires) {
  const same = mine.findIndex((sign, i) => sign === wires[i]);
  if (same >= 0) return { rule: 1, lever: same };
  const twice = SIGNS.find((sign) => wires.filter((s) => s === sign).length === 2);
  if (twice) return { rule: 2, lever: mine.indexOf(twice) };
  return { rule: 3, lever: wires.indexOf('tower') };
}
