import { HAND } from './common.js';

// Wagen 15: Miras Zeichnung entsteht – kurzer Film im Stil „Crayon Picture Book“ aus Lemo-Opuscar
// (github.com/lemomo-ai/lemo-opuscar, styles/crayon-book/STYLE.md, MIT). Nur die Regeln des Stils sind
// übernommen, der Code ist eigen (Canvas 2D statt WebGL, damit es auf dem iPad flüssig läuft).
//
// Regeln aus dem Stil, hier übernommen:
// - Eine Bilderbuchseite wird vor unseren Augen gemalt: Wachsmalstift auf warmem, körnigem Papier.
// - Kleine Stiftschachtel (gut zehn Farben), Umrisse in Dunkelbraun/Indigo, nie Schwarz – Schwarz nur, weil
//   Mira den Tunnel damit ausmalt. Weiß ist für den „Wachs-Trick“ reserviert.
// - Ausmalen = Zickzack-Schraffur mit Lücken, malt über den Rand hinaus.
// - Alles Gezeichnete läuft mit 12 Bildern/s und „kocht“ (jeder Strich zittert alle zwei Bilder ein wenig).
// - Linien entstehen entlang ihrer Länge, Text Buchstabe für Buchstabe; Kinderlogik, Figuren ohne Zwischenbilder.
// - Höchstens EINE Wasserfarbe: Ultramarin für die Nacht. Sie wird vom Wachs abgestoßen – was vorher mit
//   weißem Wachs fast unsichtbar gemalt war (der Schal, „PAPA“), taucht erst auf, wenn die Farbe darüberzieht.
// - Kein Überblenden: Am Ende zieht die Kamera zurück, die Seite wird zu Miras Zeichnung im Spiel (Karte).
//
// Sparsam für das iPad: fertige Striche werden einmal in eine Fläche gebacken, nur Figuren und gerade
// entstehende Striche werden jedes Bild neu gezeichnet. Keine Weichzeichner, keine Filter.

export const FILM_LENGTH = 11.2;

// Zeitpunkte (Sekunden), an denen das Drehbuch Geräusche spielt
export const FILM_CUES = [
  { at: 0.5, sound: 'crayon' },
  { at: 1.5, sound: 'crayon' },
  { at: 2.3, sound: 'crayon' },
  { at: 3.3, sound: 'crayon' },
  { at: 4.2, sound: 'crayon' },
  { at: 5.5, sound: 'crayon' },
  { at: 6.4, sound: 'crayon' },
  { at: 7.7, sound: 'wash' },
  { at: 8.55, sound: 'musicBox' },
  { at: 10.1, sound: 'paper' },
];

// Seite in Bild-Koordinaten wie Miras Zeichnung (1024 × 768)
const PW = 1024, PH = 768;
const PAPER = '#f4efe3';
const LINE = '#3b2a4a';     // Umriss: dunkles Pflaumen-Indigo
const C = {
  brown: '#7a4a24', black: '#1d1a22', blue: '#2f56b8', sky: '#3b62c4', yellow: '#f4cf2e', green: '#4f9a3a',
  red: '#d6382c', pink: '#e45a9a', teal: '#2a9aa6', skin: '#f2c29a', cheek: '#ef8a8a', white: '#f8f3e8', // weißes Wachs: auf dem Papier fast unsichtbar
  rail: '#8a5a32', wood: '#c48a4a',
};

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const span = (t, a, b) => clamp((t - a) / (b - a));
const ease = (v) => v * v * (3 - 2 * v);
// kleiner fester Zufall (gleiches seed = gleiches Zittern)
const rnd = (n) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

// ---------------------------------------------------------------- Stift

// Ein Wachsmalstrich entlang von Punkten: Kern + zwei dünne Streifen, Hand-Wackeln, Ende verjüngt.
// reveal 0…1 = wie weit der Strich schon gemalt ist; boil = Zittern (seed wechselt alle zwei Bilder).
function stroke(ctx, pts, { color = LINE, width = 5, reveal = 1, boil = 0, seed = 1, alpha = 0.92 } = {}) {
  if (reveal <= 0 || pts.length < 2) return;
  const path = wobble(pts, seed, boil);
  let total = 0;
  const lens = [0];
  for (let i = 1; i < path.length; i++) lens.push(total += Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const stop = total * reveal;
  const cut = [path[0]];
  for (let i = 1; i < path.length; i++) {
    if (lens[i] <= stop) { cut.push(path[i]); continue; }
    const u = (stop - lens[i - 1]) / (lens[i] - lens[i - 1] || 1);
    cut.push([path[i - 1][0] + (path[i][0] - path[i - 1][0]) * u, path[i - 1][1] + (path[i][1] - path[i - 1][1]) * u]);
    break;
  }
  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = color;
  ctx.globalAlpha = alpha;
  ctx.lineWidth = width;
  trace(ctx, cut, 0);
  ctx.stroke();
  // zwei dünne Streifen, leicht versetzt: das Korn des Stifts
  ctx.globalAlpha = alpha * 0.55;
  ctx.lineWidth = width * 0.35;
  trace(ctx, cut, width * 0.38);
  ctx.stroke();
  ctx.restore();
}

function trace(ctx, pts, offset) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0] + offset, pts[0][1] - offset * 0.6);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0] + offset, pts[i][1] - offset * 0.6);
}

// Punkte unterteilen und mit einem langsamen Hand-Wackeln versehen (+ Kochen)
function wobble(pts, seed, boil) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, ay] = pts[i], [bx, by] = pts[i + 1];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / 18));
    for (let k = 0; k < n; k++) out.push([ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n]);
  }
  out.push(pts[pts.length - 1]);
  return out.map(([x, y], i) => [
    x + Math.sin(i * 0.7 + seed) * 1.4 + (rnd(seed * 13 + i + boil * 7) - 0.5) * 1.6 * (boil ? 1 : 0),
    y + Math.cos(i * 0.9 + seed * 2) * 1.4 + (rnd(seed * 17 + i + boil * 11) - 0.5) * 1.6 * (boil ? 1 : 0),
  ]);
}

// Ausmalen: Zickzack-Schraffur in einer Form (clip), etwas über den Rand hinaus, Zeile für Zeile.
// shape(ctx) legt den Pfad an; box = [x, y, w, h]; reveal = wie viele Zeilen schon da sind.
function hatch(ctx, shape, box, { color, reveal = 1, gap = 7, angle = -0.5, pressure = 0.8, seed = 1, boil = 0, width = 5 } = {}) {
  if (reveal <= 0) return;
  const [bx, by, bw, bh] = box;
  ctx.save();
  // über den Rand malen: Form leicht vergrößert als Ausschnitt
  const cx = bx + bw / 2, cy = by + bh / 2;
  ctx.translate(cx, cy);
  ctx.scale(1 + 6 / bw, 1 + 6 / bh);
  ctx.translate(-cx, -cy);
  ctx.beginPath();
  shape(ctx);
  ctx.clip();
  ctx.translate(cx, cy);
  ctx.scale(1 / (1 + 6 / bw), 1 / (1 + 6 / bh));
  ctx.rotate(angle);
  const r = Math.hypot(bw, bh) / 2 + 8;
  const rows = Math.ceil((2 * r) / gap);
  const shown = Math.ceil(rows * reveal);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.globalAlpha = pressure;
  ctx.beginPath();
  for (let i = 0; i < shown; i++) {
    const y = -r + i * gap + (rnd(seed + i * 3 + boil) - 0.5) * 2;
    const x = i % 2 ? r : -r;
    if (i === 0) ctx.moveTo(-x, y);
    ctx.lineTo(x + (rnd(seed + i) - 0.5) * 10, y + gap * 0.5);
  }
  ctx.stroke();
  ctx.restore();
}

const circle = (x, y, r) => (ctx) => ctx.arc(x, y, r, 0, Math.PI * 2);
const poly = (pts) => (ctx) => { ctx.moveTo(pts[0][0], pts[0][1]); for (const p of pts.slice(1)) ctx.lineTo(p[0], p[1]); ctx.closePath(); };
const ring = (x, y, rx, ry = rx, n = 20) => Array.from({ length: n + 1 }, (_, i) => [x + Math.cos((i / n) * Math.PI * 2) * rx, y + Math.sin((i / n) * Math.PI * 2) * ry]);
const boxOf = (pts) => {
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
};

// ---------------------------------------------------------------- Die Seite (Hintergrund, wird gebacken)

const RAIL_A = [[0, 700], [180, 690], [380, 676], [560, 650], [720, 612], [830, 578], [880, 560]];
const RAIL_B = [[0, 748], [200, 740], [420, 724], [600, 696], [760, 650], [870, 606], [930, 572]];
const HILL = [[640, 590], [660, 470], [700, 380], [760, 300], [840, 230], [930, 180], [1010, 160], [1024, 162], [1024, 600]];
const TUNNEL = [[760, 580], [758, 440], [775, 370], [815, 330], [860, 318], [905, 330], [940, 370], [956, 440], [954, 575]];
const STARS = [[70, 275, 26], [390, 268, 24], [700, 212, 22], [520, 190, 14], [250, 360, 12]];

function starPts(x, y, r) {
  const pts = [];
  for (let i = 0; i <= 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.42 : r;
    pts.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]);
  }
  return pts;
}

// Elemente der Seite: [start, ende, zeichnen(ctx, fortschritt, boil)]. Nach dem Ende werden sie gebacken.
const PAGE = [
  // Schienen
  [0.4, 1.0, (c, p, b) => { stroke(c, RAIL_A, { color: C.rail, width: 6, reveal: p, boil: b, seed: 3 }); }],
  [0.7, 1.3, (c, p, b) => { stroke(c, RAIL_B, { color: C.rail, width: 6, reveal: p, boil: b, seed: 5 }); }],
  [1.1, 1.7, (c, p) => {
    const n = 13;
    for (let i = 0; i < Math.ceil(n * p); i++) {
      const u = i / (n - 1), a = at(RAIL_A, u), b2 = at(RAIL_B, u);
      stroke(c, [[a[0] - 4, a[1] - 6], [b2[0] + 4, b2[1] + 6]], { color: C.wood, width: 9 - u * 4, seed: 40 + i });
    }
  }],
  // Berg und Tunnel
  [1.4, 2.0, (c, p, b) => stroke(c, HILL.slice(0, 8), { color: C.brown, width: 6, reveal: p, boil: b, seed: 9 })],
  [1.9, 2.5, (c, p, b) => hatch(c, poly(HILL), boxOf(HILL), { color: C.brown, reveal: p, gap: 8, angle: -0.9, pressure: 0.75, seed: 11, boil: b, width: 6 })],
  [2.4, 2.8, (c, p, b) => stroke(c, TUNNEL, { color: C.black, width: 6, reveal: p, boil: b, seed: 13 })],
  [2.7, 3.2, (c, p, b) => hatch(c, poly(TUNNEL), boxOf(TUNNEL), { color: C.black, reveal: p, gap: 5, angle: 0.4, pressure: 0.95, seed: 15, boil: b, width: 7 })],
  // Gras
  [3.0, 3.5, (c, p, b) => {
    const grass = [[0, 600], [300, 610], [640, 590], [1024, 600], [1024, 768], [0, 768]];
    hatch(c, poly(grass), boxOf(grass), { color: C.green, reveal: p, gap: 9, angle: -1.35, pressure: 0.6, seed: 17, boil: b, width: 4 });
  }],
  // Mond und Sterne
  [3.4, 3.9, (c, p, b) => {
    stroke(c, ring(190, 245, 72), { color: '#d9a81c', width: 5, reveal: p, boil: b, seed: 19 });
    hatch(c, circle(190, 245, 72), [118, 173, 144, 144], { color: C.yellow, reveal: p, gap: 6, angle: 0.6, pressure: 0.9, seed: 21, boil: b, width: 6 });
  }],
  [3.8, 4.2, (c, p, b) => {
    STARS.slice(0, Math.ceil(STARS.length * p)).forEach(([x, y, r], i) => {
      hatch(c, poly(starPts(x, y, r)), [x - r, y - r, 2 * r, 2 * r], { color: C.yellow, gap: 4, pressure: 0.95, seed: 23 + i, boil: b, width: 4 });
    });
  }],
  // „PAPA“ in weißem Wachs – fast unsichtbar, bis die Nacht darüberzieht
  [5.2, 5.6, (c, p) => writeText(c, 'PAPA', 560, 262, p, { color: C.white, size: 40, seed: 7 })],
];

// Punkt auf einem Linienzug bei u = 0…1 (nach Punkten, reicht hier)
function at(pts, u) {
  const f = u * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), k = f - i;
  return [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k];
}

// Handschrift, Buchstabe für Buchstabe, jeder leicht gekippt
function writeText(ctx, str, x, y, p, { color, size, seed = 1, boil = 0 }) {
  const shown = Math.floor(str.length * p + 0.001);
  if (!shown) return;
  ctx.save();
  ctx.font = `bold ${size}px ${HAND}`;
  ctx.fillStyle = color;
  ctx.textBaseline = 'alphabetic';
  const total = ctx.measureText(str).width;
  let cx = x - total / 2;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i], w = ctx.measureText(ch).width;
    if (i < shown && ch !== ' ') {
      ctx.save();
      ctx.translate(cx + w / 2, y + (rnd(seed + i) - 0.5) * 6);
      ctx.rotate((rnd(seed * 3 + i + boil) - 0.5) * 0.16);
      ctx.fillText(ch, -w / 2, 0);
      ctx.restore();
    }
    cx += w;
  }
  ctx.restore();
}

// ---------------------------------------------------------------- Figuren (immer live: sie kochen)

// Ein Kinderbild-Mensch. f = { x (Mitte), foot (Fußlinie), head, r, body, ... }, p = wie weit gemalt (0…1),
// step = 0/1 (zwei Schrittbilder im Wechsel), b = Kochen
function person(ctx, f, p, step, b) {
  if (p <= 0) return;
  const line = clamp(p * 1.7), fill = span(p, 0.45, 1);
  const { x, foot, hy, r } = f;
  const s = f.seed;
  const hip = foot - f.leg, shoulder = hy + r + 6;
  // Beine (zwei Schrittbilder)
  const spread = step ? 14 : 6;
  for (const side of [-1, 1]) {
    const k = side * (step ? 1 : -1);
    const fx = x + side * spread + k * 6;
    stroke(ctx, [[x + side * 7, hip], [fx, foot]], { color: f.legs ?? C.brown, width: 9, reveal: line, boil: b, seed: s + side });
    if (fill > 0) stroke(ctx, [[fx - 2, foot + 2], [fx + 12, foot + 3]], { color: LINE, width: 9, boil: b, seed: s + 5 + side });
  }
  // Körper: Kleid (Dreieck) oder Mantel (Viereck)
  const body = f.dress
    ? [[x - 10, shoulder], [x + 10, shoulder], [x + f.w / 2, hip + 4], [x - f.w / 2, hip + 4]]
    : [[x - f.w / 2, shoulder], [x + f.w / 2, shoulder], [x + f.w / 2 + 3, hip + 4], [x - f.w / 2 - 3, hip + 4]];
  hatch(ctx, poly(body), boxOf(body), { color: f.color, reveal: fill, gap: 6, angle: -0.6, pressure: 0.85, seed: s + 9, boil: b, width: 6 });
  stroke(ctx, [...body, body[0]], { color: LINE, width: 4, reveal: line, boil: b, seed: s + 11 });
  // Arme: von den Schultern zu den Händen (Händchen halten mit dem Nachbarn)
  const hands = f.hands ?? [[x - f.w / 2 - 18, shoulder + 52], [x + f.w / 2 + 18, shoulder + 52]];
  hands.forEach((hand, i) => {
    const side = i ? 1 : -1;
    stroke(ctx, [[x + side * (f.dress ? 10 : f.w / 2 - 6), shoulder + 8], hand], { color: f.color, width: 8, reveal: line, boil: b, seed: s + 20 + i });
    if (fill > 0) {
      ctx.fillStyle = C.skin;
      ctx.beginPath();
      ctx.arc(hand[0], hand[1], 6, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  // Kopf
  hatch(ctx, circle(x, hy, r), [x - r, hy - r, 2 * r, 2 * r], { color: C.skin, reveal: fill, gap: 5, angle: 0.3, pressure: 0.7, seed: s + 30, boil: b, width: 5 });
  stroke(ctx, ring(x, hy, r, r, 16), { color: LINE, width: 4, reveal: line, boil: b, seed: s + 31 });
  if (fill > 0.3) {
    ctx.fillStyle = LINE;
    ctx.fillRect(x - r * 0.38 - 2, hy - 5, 5, 6);
    ctx.fillRect(x + r * 0.32 - 2, hy - 5, 5, 6);
    ctx.fillStyle = C.cheek;
    ctx.globalAlpha = 0.7;
    ctx.fillRect(x - r * 0.62, hy + 5, 8, 5);
    ctx.fillRect(x + r * 0.5, hy + 5, 8, 5);
    ctx.globalAlpha = 1;
    stroke(ctx, [[x - r * 0.3, hy + r * 0.38], [x, hy + r * 0.55], [x + r * 0.3, hy + r * 0.38]], { color: C.red, width: 3, boil: b, seed: s + 32 });
  }
  if (fill > 0.5) f.extra?.(ctx, b, span(fill, 0.5, 1));
}

// Die Figuren wie auf Miras Zeichnung, von hinten nach vorne
const PAPA = {
  x: 560, foot: 640, hy: 352, r: 42, leg: 92, w: 92, color: C.blue, legs: C.brown, seed: 100,
  hands: [[452, 560], [690, 392]], // links hält er den alten Herrn an der Hand
  extra: (ctx, b, p) => {
    // Mütze mit Brille
    const cap = [[512, 345], [520, 312], [560, 296], [604, 312], [612, 340], [626, 346]];
    hatch(ctx, poly(cap), boxOf(cap), { color: C.brown, reveal: p, gap: 5, seed: 140, boil: b, width: 6 });
    stroke(ctx, cap, { color: LINE, width: 4, boil: b, seed: 141 });
    stroke(ctx, ring(548, 318, 11, 9, 10), { color: '#6aa8c8', width: 4, boil: b, seed: 142 });
    stroke(ctx, ring(576, 316, 11, 9, 10), { color: '#6aa8c8', width: 4, boil: b, seed: 143 });
    // Laterne mit Schein
    if (p > 0.5) {
      const lx = 700, ly = 420;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + (rnd(i) - 0.5) * 0.3, r1 = 34, r2 = 58 + (i % 2) * 14;
        stroke(ctx, [[lx + Math.cos(a) * r1, ly + Math.sin(a) * r1], [lx + Math.cos(a) * r2, ly + Math.sin(a) * r2]], { color: C.yellow, width: 5, boil: b, seed: 150 + i });
      }
      const lamp = [[680, 400], [720, 400], [724, 452], [676, 452]];
      hatch(ctx, poly(lamp), boxOf(lamp), { color: '#ffe27a', gap: 5, seed: 160, boil: b, width: 6 });
      stroke(ctx, [...lamp, lamp[0]], { color: LINE, width: 4, boil: b, seed: 161 });
      stroke(ctx, [[684, 400], [700, 382], [716, 400]], { color: LINE, width: 4, boil: b, seed: 162 });
    }
  },
};

// Der Schal in weißem Wachs: auf dem Papier kaum zu sehen, bis die Wasserfarbe darüberzieht
const SCARF = (ctx, b, p) => {
  const scarf = [[524, 398], [600, 398], [596, 418], [520, 422], [470, 418], [420, 410], [372, 398], [380, 384], [430, 388], [478, 394]];
  hatch(ctx, poly(scarf), boxOf(scarf), { color: C.white, reveal: p, gap: 4, angle: 0.1, pressure: 0.9, seed: 170, boil: b, width: 7 });
  stroke(ctx, [[600, 420], [604, 470]], { color: C.white, width: 14, reveal: p, boil: b, seed: 171 });
};

const PEOPLE = [
  { x: 395, foot: 648, hy: 478, r: 32, leg: 70, w: 64, color: C.green, legs: C.brown, seed: 200, start: 5.4,
    extra: (ctx, b) => {
      const hat = [[356, 470], [368, 448], [395, 438], [422, 448], [434, 470]];
      hatch(ctx, poly(hat), boxOf(hat), { color: C.brown, gap: 5, seed: 210, boil: b, width: 6 });
      stroke(ctx, [[350, 468], [440, 466]], { color: LINE, width: 5, boil: b, seed: 211 });
      // weißer Bart (auch weißes Wachs) und Stock
      hatch(ctx, poly([[378, 494], [412, 494], [404, 520], [386, 520]]), [378, 494, 34, 26], { color: C.white, gap: 4, seed: 212, boil: b, width: 5 });
      stroke(ctx, [[448, 560], [462, 648]], { color: C.brown, width: 6, boil: b, seed: 213 });
    } },
  { x: 272, foot: 652, hy: 444, r: 34, leg: 34, w: 112, dress: true, color: C.pink, legs: C.skin, seed: 300, start: 5.9,
    extra: (ctx, b) => {
      hatch(ctx, circle(262, 404, 20), [242, 384, 40, 40], { color: '#b5652a', gap: 5, seed: 310, boil: b, width: 6 });
      stroke(ctx, [[240, 440], [246, 420], [272, 410], [300, 420], [306, 444]], { color: '#b5652a', width: 9, boil: b, seed: 311 });
    } },
  { x: 168, foot: 662, hy: 508, r: 29, leg: 30, w: 84, dress: true, color: C.red, legs: C.skin, seed: 400, start: 6.4,
    extra: (ctx, b) => {
      stroke(ctx, [[140, 512], [142, 490], [168, 478], [194, 490], [196, 512]], { color: '#6b3b1a', width: 10, boil: b, seed: 410 });
    } },
  { x: 64, foot: 668, hy: 528, r: 27, leg: 52, w: 54, color: C.teal, legs: '#2f56b8', seed: 500, start: 6.9,
    extra: (ctx, b) => {
      stroke(ctx, [[40, 526], [46, 506], [66, 498], [86, 506], [90, 522]], { color: '#6b3b1a', width: 10, boil: b, seed: 510 });
    } },
];

function drawFigures(ctx, t, b) {
  const walking = t > 5.4 && t < WASH_START;
  const step = walking ? Math.floor(t * 3) % 2 : 0;
  // Händchen halten: kurze Arme zwischen den Figuren
  for (let i = PEOPLE.length - 1; i >= 0; i--) {
    const f = PEOPLE[i];
    person(ctx, f, span(t, f.start, f.start + 0.55), (step + i) % 2, b);
  }
  person(ctx, PAPA, span(t, 4.0, 5.0), step, b);
  SCARF(ctx, b, span(t, 4.8, 5.2));
}

// ---------------------------------------------------------------- Die Nacht (Wasserfarbe)

const WASH_START = 7.6, WASH_END = 9.4;
const NIGHT = [[0, 128], [1024, 128], [1024, 610], [640, 600], [300, 616], [0, 606]];

function paintWash(ctx, t) {
  const sweep = (a, b, color, seed) => {
    const u = ease(span(t, a, b));
    if (u <= 0) return;
    const edge = -60 + u * (PW + 120);
    ctx.save();
    ctx.beginPath();
    poly(NIGHT)(ctx);
    ctx.clip();
    // Pinselband mit welliger Vorderkante
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-10, 100);
    for (let y = 100; y <= 640; y += 20) ctx.lineTo(edge + Math.sin(y * 0.05 + seed) * 10 + (rnd(seed + y) - 0.5) * 8, y);
    ctx.lineTo(-10, 640);
    ctx.closePath();
    ctx.fill();
    // nasse, dunklere Vorderkante, solange der Pinsel zieht
    if (u < 1) {
      ctx.strokeStyle = 'rgba(20, 28, 110, 0.35)';
      ctx.lineWidth = 10;
      ctx.stroke();
    }
    // Pigment sammelt sich am Rand: dunkler Saum oben
    ctx.globalAlpha = 0.25;
    ctx.fillRect(-10, 128, edge + 10, 14);
    ctx.restore();
  };
  sweep(WASH_START, WASH_START + 1.1, 'rgba(46, 70, 190, 0.62)', 1);
  sweep(WASH_START + 0.6, WASH_END, 'rgba(26, 34, 120, 0.45)', 4);
}

// ---------------------------------------------------------------- Der Film

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

// Papier mit Korn (einmal angelegt)
function makePaper() {
  const c = canvas(PW, PH), ctx = c.getContext('2d');
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, PW, PH);
  for (let i = 0; i < 2600; i++) {
    const x = rnd(i) * PW, y = rnd(i + 9000) * PH, d = rnd(i + 7000);
    ctx.fillStyle = d > 0.5 ? 'rgba(120, 95, 60, 0.07)' : 'rgba(255, 255, 255, 0.35)';
    ctx.fillRect(x, y, 2 + d * 3, 1 + d);
  }
  // waagrechte Fasern
  ctx.strokeStyle = 'rgba(140, 115, 80, 0.05)';
  for (let y = 4; y < PH; y += 7) {
    ctx.beginPath();
    ctx.moveTo(0, y + rnd(y) * 3);
    ctx.lineTo(PW, y + rnd(y + 1) * 3);
    ctx.stroke();
  }
  // warme Vignette (einfach: dunklere Ränder)
  const g = ctx.createRadialGradient(PW / 2, PH / 2, PH * 0.4, PW / 2, PH / 2, PW * 0.7);
  g.addColorStop(0, 'rgba(120, 80, 40, 0)');
  g.addColorStop(1, 'rgba(120, 80, 40, 0.16)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, PW, PH);
  return c;
}

// Papierkorn, in das das Wachs nicht reicht: helle Pünktchen über allem (als Muster, einmal angelegt)
function makeTooth() {
  const c = canvas(128, 128), ctx = c.getContext('2d');
  for (let i = 0; i < 520; i++) {
    ctx.fillStyle = `rgba(250, 244, 228, ${0.35 + rnd(i + 3) * 0.4})`;
    ctx.fillRect(Math.floor(rnd(i + 50) * 128), Math.floor(rnd(i + 99) * 128), 1 + Math.floor(rnd(i) * 2), 1);
  }
  return c;
}

// Neuer Film (für jedes Abspielen): draw(ctx, sekunden)
export function createFilm() {
  const paper = makePaper();
  const bake = canvas(PW, PH), bakeCtx = bake.getContext('2d');
  const wash = canvas(PW / 2, PH / 2), washCtx = wash.getContext('2d'); // Wasserfarbe ist weich: halbe Auflösung reicht
  const tooth = makeTooth();
  let toothPattern = null;
  let baked = 0;
  let washFrozen = false;
  let washFrame = -1;

  function draw(ctx, t) {
    const frame = Math.floor(t * 12); // alles Gezeichnete: 12 Bilder/s
    const tt = frame / 12;
    const calm = tt > WASH_END ? 2 : 1;
    const boil = Math.floor(frame / (2 * calm)) + 1;
    // fertige Striche einbacken (in Drehbuch-Reihenfolge)
    while (baked < PAGE.length && PAGE[baked][1] <= tt) {
      PAGE[baked][2](bakeCtx, 1, 0);
      baked++;
    }
    // Nacht: Wasserfarbe, vom Wachs abgestoßen (danach eingefroren)
    if (tt >= WASH_START && !washFrozen && frame !== washFrame) { // nur bei neuem Bild (12/s)
      washFrame = frame;
      washCtx.setTransform(0.5, 0, 0, 0.5, 0, 0);
      washCtx.clearRect(0, 0, PW, PH);
      paintWash(washCtx, tt);
      washCtx.globalCompositeOperation = 'destination-out';
      washCtx.globalAlpha = 0.92;
      washCtx.drawImage(bake, 0, 0);
      drawFigures(washCtx, tt, 0);
      washCtx.globalAlpha = 1;
      washCtx.globalCompositeOperation = 'source-over';
      if (tt > WASH_END) washFrozen = true;
    }

    // Kamera: die Seite füllt das Bild, am Ende zieht sie zurück und wird zur Karte (Miras Zeichnung)
    const out = ease(span(t, 9.9, 11.0));
    const k = 0.885 + (0.664 - 0.885) * out;
    const cx = 640, cy = 360 + (357 - 360) * out;
    ctx.save();
    ctx.fillStyle = '#17110c';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.translate(cx, cy);
    ctx.rotate(0.02 * out);
    ctx.scale(k, k);
    ctx.translate(-PW / 2, -PH / 2);
    if (out > 0) {
      ctx.fillStyle = `rgba(0, 0, 0, ${0.5 * out})`;
      ctx.fillRect(-6, 10, PW + 12, PH + 6); // Schatten unter dem Blatt
    }
    ctx.drawImage(paper, 0, 0);
    if (tt >= WASH_START) {
      ctx.globalCompositeOperation = 'multiply';
      ctx.drawImage(wash, 0, 0, PW, PH);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.drawImage(bake, 0, 0);
    // was gerade gemalt wird
    for (let i = baked; i < PAGE.length; i++) {
      const [a, b, paint] = PAGE[i];
      if (tt >= a) paint(ctx, span(tt, a, b), boil);
    }
    drawFigures(ctx, tt, boil);
    // Überschrift wie auf Miras Zeichnung, Buchstabe für Buchstabe
    writeText(ctx, 'Er bringt alle nach Hause', 512, 92, span(tt, 6.0, 7.4), { color: C.red, size: 46, seed: 3, boil: tt > WASH_END ? 0 : boil });
    // Papierkorn über allem
    toothPattern ??= ctx.createPattern(tooth, 'repeat');
    ctx.fillStyle = toothPattern;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(0, 0, PW, PH);
    ctx.globalAlpha = 1;
    ctx.restore();
  }

  return { draw };
}
