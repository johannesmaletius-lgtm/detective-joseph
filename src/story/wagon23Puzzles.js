// Die Rätsel im Wartungsgang (Tür 23) – nur Regeln und Aufgaben, ohne Grafik.
// Alle Aufgaben sind in tools/finale-check.mjs nachgerechnet (node --test tools/finale-check.mjs).

// ============================================================================================
//  1. Die Spuren – Steinplatten im Wasser
// ============================================================================================
// Von oben gesehen: unten geht es los, oben ist das andere Ufer. Schritte nur auf Nachbarplatten.
//   Herr Tick: L linker Schuh, R rechter Schuh, B beide (er bleibt stehen und schaut auf die Uhr)
//   die andere Spur: D hin und zurück, H nur hin, Z nur zurück, F fremder Schuh
export const TRAILS = {
  tick: { order: 'LRB', rows: ['RLBRRLRB', 'RLBLRRRL', 'BRRRLBLB', 'BBLBBBRR', 'RLLLRLLL', 'LLLRRLRB'] },
  other: { order: 'D', rows: ['DDFZFHDD', 'DZDDDDHF', 'DDDHZDDD', 'HHZDDDHD', 'FDDZDHDF'] },
};

export const SHORE = { shore: true }; // das Ufer unten, von der ersten Platte aus der Weg zurück

// Was passiert beim Schritt auf Platte { r, c } oder ans Ufer? 'step', 'back' (einen Schritt zurück),
// 'wrong' (Platte kippt) oder null (zu weit weg oder schon betreten)
export function tryStep({ order, rows }, path, { r, c, shore }) {
  if (shore) return path.length === 1 ? 'back' : null;
  const kind = rows[r]?.[c];
  if (!kind) return null;
  if (!path.length) {
    if (r !== rows.length - 1) return null;
  } else {
    const at = path.at(-1), before = path.at(-2);
    if (before && before.r === r && before.c === c) return 'back';
    if (Math.abs(at.r - r) + Math.abs(at.c - c) !== 1 || path.some((p) => p.r === r && p.c === c)) return null;
  }
  return kind === order[path.length % order.length] ? 'step' : 'wrong';
}

// ============================================================================================
//  2. Das Rillenschloss – alles in einem Zug
// ============================================================================================
// Der Stift muss durch jede Rille, durch keine zweimal. Eine Rille = zwei Buchstaben.
export const FIGURES = [
  {
    // Das Haus vom Nikolaus: acht Striche, acht Silben
    points: { A: [-0.62, 0.9], B: [0.62, 0.9], C: [-0.62, -0.25], D: [0.62, -0.25], E: [0, -1] },
    grooves: ['AB', 'AC', 'AD', 'BC', 'BD', 'CD', 'CE', 'DE'],
    words: ['Das ', 'ist ', 'das ', 'Haus ', 'vom ', 'Ni-', 'ko-', 'laus'],
  },
  {
    // … und nebenan vom Weihnachtsmann: die Wand in der Mitte ist doppelt
    points: { A: [-1.24, 0.9], B: [0, 0.9], C: [-1.24, -0.25], D: [0, -0.25], E: [-0.62, -1], F: [1.24, 0.9], G: [1.24, -0.25], H: [0.62, -1] },
    grooves: ['AB', 'AC', 'AD', 'BC', 'BD', 'CD', 'CE', 'DE', 'BF', 'DB', 'BG', 'DF', 'DG', 'FG', 'DH', 'GH'],
    words: ['Das ', 'ist ', 'das ', 'Haus ', 'vom ', 'Ni-', 'ko-', 'laus', 'und ', 'ne-', 'ben-', 'an ', 'vom ', 'Weih-', 'nachts-', 'mann'],
  },
  {
    // Der Weihnachtsbaum: Anfang und Ende liegen in der Mitte, nicht an der Spitze
    points: { S: [0, -1.3], A: [-0.42, -0.6], B: [0.42, -0.6], C: [-0.8, 0.12], D: [0.8, 0.12], E: [-1.15, 0.86], F: [1.15, 0.86], G: [-0.28, 1.2], H: [0.28, 1.2] },
    grooves: ['SA', 'SB', 'AB', 'AC', 'BD', 'CD', 'AD', 'BC', 'CE', 'DF', 'EF', 'CF', 'DE', 'EG', 'FH', 'GH'],
  },
  {
    // Der Tunnel: Eine Rille fehlt. Erst muss das lose Stück an die richtige Stelle, dann geht es von der Laterne
    // zum Tor. Nur BD passt: Sonst bleibt man an einem Punkt mit ungerade vielen Rillen stecken.
    points: { A: [-1.38, 0.8], B: [-0.6, 0.8], C: [0, -0.1], D: [-0.6, -0.92], E: [0.5, 0.8], F: [1.38, 0.8], G: [0.8, -0.42] },
    grooves: ['AB', 'BC', 'CD', 'EF', 'BE', 'CE', 'EG', 'GC'],
    start: 'A',
    gaps: ['BD', 'AD', 'CF', 'DG'],
  },
];

// Die Gravur mit eingesetztem Stück (gap = 'BD' … oder null)
export const withPiece = (figure, gap) => (gap ? { ...figure, grooves: [...figure.grooves, gap] } : figure);

// Welche Rillen hat der Stift auf seinem Weg (Liste von Punkten) schon benutzt?
export function usedGrooves({ grooves }, trail) {
  const used = [];
  for (let i = 1; i < trail.length; i++) {
    const pair = [trail[i - 1], trail[i]];
    used.push(grooves.findIndex((groove, id) => !used.includes(id) && pair.every((p) => groove.includes(p))));
  }
  return used;
}

export function canSlide(figure, trail, to) {
  if (!trail.length) return !figure.start || to === figure.start;
  const used = usedGrooves(figure, trail);
  return figure.grooves.some((groove, id) => !used.includes(id) && to !== trail.at(-1) && groove.includes(to) && groove.includes(trail.at(-1)));
}

export const isTraced = (figure, trail) => trail.length === figure.grooves.length + 1;
export const isStuck = (figure, trail) => trail.length > 0 && !isTraced(figure, trail) && !Object.keys(figure.points).some((p) => canSlide(figure, trail, p));

// ============================================================================================
//  3. Die Lichtkammern
// ============================================================================================
// . freies Feld, Ziffer = Wand, an der genau so viele Laternen stehen, # Wand ohne Zahl.
// Eine Laterne leuchtet waagerecht und senkrecht bis zur nächsten Wand. Jedes freie Feld soll hell sein,
// keine zwei Laternen dürfen sich anleuchten. Jede Kammer hat genau eine Lösung (Felder reihenweise gezählt).
export const CHAMBERS = [
  ['.....', '01..2', '..1.1', '..1..', '1....'],
  ['.3....', '......', '.2....', '..2..1', '02...0'],
  ['.2...2..', '#.....#.', '..0....#', '#....1..', '.1.....1', '..1...2.'],
];
const SIDES = [[0, 1], [1, 0], [0, -1], [-1, 0]];

// Welche Felder erreicht eine Laterne auf diesem Feld? [[Feld, Abstand], …], sie selbst zuerst
export function beams(rows, id) {
  const columns = rows[0].length, list = [[id, 0]];
  for (const [down, right] of SIDES) {
    let r = Math.floor(id / columns) + down, c = (id % columns) + right;
    for (let far = 1; rows[r]?.[c] === '.'; far++, r += down, c += right) list.push([r * columns + c, far]);
  }
  return list;
}

// Wie steht es? dark = noch dunkle Felder, clash = Laternen, die sich anleuchten, counts = { Wandfeld: Laternen daneben }
export function lookAround(rows, lamps) {
  const columns = rows[0].length, lit = new Set(), clash = new Set(), counts = {};
  for (const lamp of lamps) {
    for (const [id] of beams(rows, lamp)) {
      lit.add(id);
      if (id !== lamp && lamps.has(id)) clash.add(id);
    }
  }
  let dark = 0;
  rows.forEach((row, r) => [...row].forEach((kind, c) => {
    if (kind === '.') dark += lit.has(r * columns + c) ? 0 : 1;
    else if (kind !== '#') counts[r * columns + c] = SIDES.filter(([down, right]) => rows[r + down]?.[c + right] === '.' && lamps.has((r + down) * columns + c + right)).length;
  }));
  return { lit, dark, clash, counts };
}

export function chamberBright(rows, lamps) {
  const { dark, clash, counts } = lookAround(rows, lamps), kinds = rows.join('');
  return dark === 0 && clash.size === 0 && Object.entries(counts).every(([id, n]) => n === Number(kinds[id]));
}

// ============================================================================================
//  4. Die morschen Bohlen – 9 × 6, die Zahl nennt die morschen Bohlen ringsum
// ============================================================================================
export const BRIDGE_COLUMNS = 9, BRIDGE_ROWS = 6, BRIDGE_START = 49; // unten in der Mitte
// Wo es morsch ist. Ohne Raten lösbar. Eine durchgebrochene Bohle bleibt als Loch liegen, sonst geht nichts verloren.
export const BRIDGE = [1, 3, 5, 7, 14, 18, 19, 24, 26, 31, 52];

export function around(id) {
  const r = Math.floor(id / BRIDGE_COLUMNS), c = id % BRIDGE_COLUMNS, list = [];
  for (let y = r - 1; y <= r + 1; y++) {
    for (let x = c - 1; x <= c + 1; x++) {
      if ((y !== r || x !== c) && y >= 0 && x >= 0 && y < BRIDGE_ROWS && x < BRIDGE_COLUMNS) list.push(y * BRIDGE_COLUMNS + x);
    }
  }
  return list;
}

export const rottenAround = (bridge, id) => around(id).filter((i) => bridge.includes(i)).length;

// Betritt eine feste Bohle. Steht dort eine Null, sind auch alle ringsum sicher.
export function treadOn(bridge, open, id) {
  if (open.has(id) || bridge.includes(id)) return;
  open.add(id);
  if (rottenAround(bridge, id) === 0) for (const next of around(id)) treadOn(bridge, open, next);
}

export const bridgeDone = (bridge, open) => open.size === BRIDGE_COLUMNS * BRIDGE_ROWS - bridge.length;

// ============================================================================================
//  5. Die Drehscheibe – sechs Gleise wie auf einer Uhr
// ============================================================================================
// Ein Gleis ist ein Text, das letzte Zeichen steht vorne an der Scheibe.
// S Stein, K Kohle, F Fass, H Holz, D die Draisine mit Herrn Tick
export const TRACK_ROOM = { 2: 2, 4: 1, 6: 2, 8: 2, 10: 1, 12: 2 };
export const TRACK_START = { 2: 'SK', 4: '', 6: 'KS', 8: '', 10: 'D', 12: 'FH' };
const TOO_HEAVY = { S: ['4', '10'], K: ['10'] };

// Darf der Wagen auf dieses Gleis? 'ok', 'full' oder 'heavy'
export function canPark(tracks, track, car) {
  if (TOO_HEAVY[car]?.includes(String(track))) return 'heavy';
  return tracks[track].length < TRACK_ROOM[track] ? 'ok' : 'full';
}

export const tracksRight = (tracks) => tracks[12] === 'D' && tracks[2] === 'KK' && tracks[6] === 'SS';

// ============================================================================================
//  6. Das Torgetriebe
// ============================================================================================
// Maße in halben Zähnen: Ein Rad mit 16 Zähnen hat den Radius 8. Zwei Räder greifen, wenn ihr Abstand
// genau die Summe der Radien ist. Doppelräder haben ein großes Rad hinten und ein kleines vorne.
const from = (p, r, degrees) => ({ x: p.x + r * Math.cos((degrees * Math.PI) / 180), y: p.y + r * Math.sin((degrees * Math.PI) / 180) });
const crank = { x: 0, y: 0 };
const upper1 = from(crank, 13, -35), upper2 = from(upper1, 18, 25), bolt = from(upper2, 15, -20);
const lower1 = from(crank, 11, 50), lower2 = from(lower1, 18, 10);
export const AXLES = { crank, bolt, upper1, upper2, lower1, lower2 };
export const FREE_AXLES = ['upper1', 'upper2', 'lower1', 'lower2'];
export const CRANK_TEETH = 10, BOLT_TEETH = 20;
export const GEARS = { // [hinten, vorne]
  g12: [12], g14: [14], tick: [16], g24: [24], d20: [20, 10], d24: [24, 12], d18: [18, 9],
};
const NEAR = 0.6; // so genau müssen die Zähne sitzen

function gearNodes(placed) {
  return [
    { id: 'crank', p: AXLES.crank, z: [CRANK_TEETH] },
    { id: 'bolt', p: AXLES.bolt, z: [undefined, BOLT_TEETH] },
    ...Object.entries(placed).map(([axle, gear]) => ({ id: axle, p: AXLES[axle], z: GEARS[gear] })),
  ];
}

const gapBetween = (a, b, level) => Math.hypot(a.p.x - b.p.x, a.p.y - b.p.y) - (a.z[level] + b.z[level]) / 2;

// Passt das Rad auf die Achse, ohne an ein anderes zu stoßen? placed = { upper1: 'tick', … }
export function gearFits(placed, axle, gear) {
  const nodes = gearNodes({ ...placed, [axle]: gear }), mine = nodes.find((n) => n.id === axle);
  return nodes.every((n) => n === mine || [0, 1].every((level) => !n.z[level] || !mine.z[level] || gapBetween(n, mine, level) >= -NEAR));
}

// Wie schnell drehen sich die Räder, wenn die Kurbel sich einmal rechts herum dreht? { crank: 1, upper1: -0.625, … }
export function gearSpeeds(placed) {
  const nodes = gearNodes(placed), speed = { crank: 1 }, open = [nodes[0]];
  while (open.length) {
    const a = open.pop();
    for (const b of nodes) {
      if (speed[b.id] !== undefined) continue;
      const level = [0, 1].find((l) => a.z[l] && b.z[l] && Math.abs(gapBetween(a, b, l)) < NEAR);
      if (level === undefined) continue;
      speed[b.id] = (-speed[a.id] * a.z[level]) / b.z[level];
      open.push(b);
    }
  }
  return speed;
}

// „Viermal rechts herum, dann einmal links“
export const gateTurns = (placed) => Math.abs((gearSpeeds(placed).bolt ?? 0) + 0.25) < 1e-6;
