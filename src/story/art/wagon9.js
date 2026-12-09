import { loadImage } from '../../core/assets.js';
import { STAND_MIRRORS, WALL_MIRRORS } from '../../scene/mirrorCar.js';
import { HAND, PRINT, SERIF, cachedLayer, drawPart, filteredCanvas, fineGrain, glow, grain, line, plank, rivet, rrect, seeded, smudge, text, vignette } from './common.js';

// Gezeichnetes für Wagen 9 (Spiegelwagen): was in den Spiegeln zu sehen ist, die Hebel,
// die Kratzer (Spiegelschrift) und der Lichtplan mit den vier Standspiegeln.

let joseph = null;
loadImage('assets/characters/joseph/front.png').then((image) => { joseph = image; });

export const SCRATCH_TEXT = ['ER IST', 'EINE RUNDE', 'ZU SPÄT'];

// ---------------------------------------------------------------- Spiegel
// Echte Spiegel: Jeder Spiegel zeigt den Raum seitenverkehrt (das Hintergrundbild, gespiegelt und
// kleiner, weil weiter weg). In den Wandspiegeln läuft Joseph live mit – sein aktuelles Bild,
// gespiegelt und an der Stelle, an die der gespiegelte Raum ihn setzt. Die Standspiegel zeigen nur
// den Raum (sie gehören dem Lichtstrahl).
// figures: [{ mirror: 'wall0' | 'standA' …, alpha, dark, offset }] – erzählte Spiegelbilder (Rätsel);
//   wo eins steht, ersetzt es das Live-Bild.
// room: das Hintergrundbild; live: { image, x, y, height } – Joseph, wie er gerade gezeichnet wird.
const ROOM_SCALE = 0.62;   // so viel kleiner erscheint der gespiegelte Raum
const STAND_SCALE = 0.5;

export function drawMirrors(ctx, { figures = [], time = 0, room = null, live = null } = {}) {
  const all = [
    ...WALL_MIRRORS.map((m, i) => ({ ...m, key: `wall${i}`, wall: true })),
    ...STAND_MIRRORS.map((m) => ({ ...m, key: `stand${m.id}` })),
  ];
  // Glas und gespiegelter Raum bewegen sich nicht: alle Spiegel zusammen einmal gemalt, dann wiederverwendet
  // (vorher wurde der ganze Raum in jedem Bild neunmal verkleinert gezeichnet)
  // (nur die Spiegelflächen daraus, nicht die ganze, fast leere Ebene)
  if (room) {
    const glass = glassLayer(all, room);
    for (const m of all) drawPart(ctx, glass, 0, 0, 1280, 720, m.from - 2, m.top - 2, m.to - m.from + 4, m.bottom - m.top + 4);
  }
  for (const m of all) {
    const w = m.to - m.from, h = m.bottom - m.top;
    ctx.save();
    ctx.beginPath();
    ctx.rect(m.from - 2, m.top - 2, w + 4, h + 4);
    ctx.clip();
    const view = mirrorView(m);
    const told = figures.filter((f) => f.mirror === m.key);
    if (m.wall && live?.image && !told.length) drawLive(ctx, view, live);
    // Spiegelglas schluckt etwas Licht und färbt warm
    ctx.fillStyle = 'rgba(28, 16, 8, 0.32)';
    ctx.fillRect(m.from - 2, m.top - 2, w + 4, h + 4);
    glow(ctx, m.from + w * 0.25, m.top + h * 0.3, Math.max(w, h) * 0.35, '255, 190, 110', 0.16 + 0.04 * Math.sin(time * 3 + m.from));
    for (const figure of told) drawReflection(ctx, m, figure);
    // Glanzstreifen
    ctx.fillStyle = 'rgba(255, 245, 230, 0.10)';
    ctx.beginPath();
    ctx.moveTo(m.from + w * 0.15, m.top);
    ctx.lineTo(m.from + w * 0.35, m.top);
    ctx.lineTo(m.from + w * 0.05, m.bottom);
    ctx.lineTo(m.from - w * 0.15, m.bottom);
    ctx.fill();
    ctx.restore();
  }
}

// Dunkles, warmes Glas als Grund, darin der gespiegelte Raum – für alle Spiegel in einer Ebene
let glassCache = null;
function glassLayer(all, room) {
  if (glassCache?.room === room) return glassCache.canvas;
  const mirrored = roomLayer(room);
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const c = canvas.getContext('2d');
  for (const m of all) {
    const w = m.to - m.from, h = m.bottom - m.top;
    c.save();
    c.beginPath();
    c.rect(m.from - 2, m.top - 2, w + 4, h + 4);
    c.clip();
    const glass = c.createLinearGradient(m.from, m.top, m.to, m.bottom);
    glass.addColorStop(0, '#3a2a1e');
    glass.addColorStop(0.5, '#5b4330');
    glass.addColorStop(1, '#231811');
    c.fillStyle = glass;
    c.fillRect(m.from - 2, m.top - 2, w + 4, h + 4);
    const view = mirrorView(m);
    c.translate(view.x, view.y);
    c.scale(view.s, view.s);
    c.drawImage(mirrored, -view.ax, -view.ay, 1280, 720);
    c.restore();
  }
  glassCache = { room, canvas };
  return canvas;
}

// Wie ein Spiegel den gespiegelten Raum zeigt: Der Punkt (ax, ay) des gespiegelten Raums liegt in
// der Mitte des Spiegels (x, y), verkleinert um s. Ein Wandspiegel blickt schräg auf die
// gegenüberliegende Wand, weiter hinten Richtung Tür – steht Joseph rechts, sieht man ihn links.
// Standspiegel blicken schräg auf den Boden davor.
function mirrorView(m) {
  const cx = (m.from + m.to) / 2, cy = (m.top + m.bottom) / 2;
  if (m.id) return { x: cx, y: cy, s: STAND_SCALE, ax: cx, ay: cy + 150 };
  return { x: cx, y: cy, s: ROOM_SCALE, ax: cx + (640 - cx) * 0.4, ay: cy + 40 };
}

// Hintergrund seitenverkehrt, die durchsichtigen Spiegelflächen darin mit dunklem Glas gefüllt
let roomCache = null;
function roomLayer(room) {
  if (roomCache?.room === room) return roomCache.canvas;
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const c = canvas.getContext('2d');
  c.fillStyle = '#2a1d14';
  c.fillRect(0, 0, 1280, 720);
  c.translate(1280, 0);
  c.scale(-1, 1);
  c.drawImage(room, 0, 0, 1280, 720);
  roomCache = { room, canvas };
  return canvas;
}

// Joseph live im Spiegel: dieselbe Abbildung wie der Raum, also gespiegelt und verkleinert
function drawLive(ctx, view, { image, x, y, height }) {
  const fx = 1280 - x;
  const px = view.x + (fx - view.ax) * view.s;
  const py = view.y + (y - view.ay) * view.s;
  const dh = height * view.s;
  const dw = (image.width / image.height) * dh;
  ctx.save();
  ctx.globalAlpha = 0.9;
  ctx.translate(px, py);
  ctx.scale(-1, 1);
  ctx.drawImage(image, -dw / 2, -dh, dw, dh);
  ctx.restore();
}

function drawReflection(ctx, m, { alpha = 0.8, dark = 0.45, offset = 0, scale = 1 }) {
  if (!joseph) return;
  const w = m.to - m.from, h = m.bottom - m.top;
  const height = h * 0.78 * scale;
  const width = (joseph.width / joseph.height) * height;
  const x = m.from + w / 2 - width / 2 + offset * w;
  const y = m.bottom - height + h * 0.04;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x + width, y);
  ctx.scale(-1, 1); // spiegelverkehrt
  ctx.drawImage(joseph, 0, 0, width, height);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillStyle = `rgba(10, 6, 4, ${dark})`;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

// ---------------------------------------------------------------- Hebel
// Im Hintergrundbild stehen beide Hebel oben. Das Spiel zeichnet sie immer selbst: Der alte Griff wird mit
// Wand aus dem Hintergrundbild daneben überdeckt, die Messingplatte neu gemalt, darauf der Hebel.
// Gezogen schwenkt der Griff über die eingravierte Kulisse nach außen und unten und steht dabei aus der Wand
// heraus (kürzer, Kugel näher) – so zeigt er weg von Joseph, der davor steht.
const LEVERS = {
  left: { pivot: [414, 229], knob: [446, 172], plate: [387, 199, 64, 57], up: -1.03, down: -3.89, sample: 40 },
  right: { pivot: [875, 229], knob: [842, 172], plate: [837, 199, 64, 57], up: -2.07, down: 0.92, sample: -40 },
};
const LEVER_LENGTH = 65, PULLED_LENGTH = 46;
const PLATE_MARGIN = 24; // so weit reichen Schatten und Kulisse über die Platte hinaus
const OUTLINE = '#2a1806';

export function drawLevers(ctx, { left = 0, right = 0 } = {}, room = null) {
  drawLever(ctx, LEVERS.left, left, room);
  drawLever(ctx, LEVERS.right, right, room);
}

// down: 0 = oben, 1 = ganz unten (gezogen)
function drawLever(ctx, lever, down, room) {
  if (!room) return; // ohne Hintergrundbild nichts übermalen – dann bleibt der gemalte Hebel stehen
  const [px, py] = lever.pivot;
  const [kx, ky] = lever.knob;
  const [bx, by, bw, bh] = lever.plate;
  ctx.save();
  // 1) alten Griff (Kugel und Stange über der Platte) mit Wand von nebenan überdecken
  ctx.beginPath();
  ctx.arc(kx, ky, 16, 0, Math.PI * 2);
  const nx = -(ky - py), ny = kx - px, nl = Math.hypot(nx, ny);
  const w = 11;
  ctx.moveTo(kx + nx / nl * w, ky + ny / nl * w);
  const cx = px + (kx - px) * (py - by - 4) / (py - ky); // wo die Stange die Platte trifft
  ctx.lineTo(cx + nx / nl * w, by + 4);
  ctx.lineTo(cx - nx / nl * w, by + 4);
  ctx.lineTo(kx - nx / nl * w, ky - ny / nl * w);
  ctx.closePath();
  ctx.clip();
  // neben dem Hebel ist die Wand etwas heller als unter ihm (Filter einmal vorbereitet, nicht in jedem Bild;
  // gemalt wird nur der Ausschnitt um den alten Griff, nicht das ganze Bild)
  const wall = filteredCanvas(room, 'blur(0.6px) brightness(0.87)', 1280, 853);
  if (wall) {
    const x0 = Math.min(kx - 16, cx - w) - 4, x1 = Math.max(kx + 16, cx + w) + 4;
    const y0 = Math.min(ky - 16, by + 4) - 4, y1 = Math.max(ky + 16, by + 4) + 4;
    drawPart(ctx, wall, -lever.sample, -40, 1280, 853, x0, y0, x1 - x0, y1 - y0);
  }
  ctx.restore();

  // 2) Messingplatte mit Kulisse (nur ihr Ausschnitt aus der vorbereiteten Ebene)
  drawPart(ctx, cachedLayer(`w9-plate-${px}`, (c) => paintLeverPlate(c, lever)), 0, 0, 1280, 720, bx - PLATE_MARGIN, by - PLATE_MARGIN, bw + 2 * PLATE_MARGIN, bh + 2 * PLATE_MARGIN);

  // 3) Hebel: Winkel und Länge je nach Stellung
  const e = down * down * (3 - 2 * down);
  const a = lever.up + (lever.down - lever.up) * e;
  const length = LEVER_LENGTH + (PULLED_LENGTH - LEVER_LENGTH) * e;
  const knobR = 11 + 3 * e;
  const tip = { x: px + Math.cos(a) * length, y: py + Math.sin(a) * length };
  // Schatten auf Wand und Platte (gezogen weiter weg, weil der Griff aus der Wand steht)
  ctx.save();
  ctx.globalAlpha = 0.3; // ohne Weichzeichner (der kostete in jedem Bild viel Zeit)
  const so = 4 + 6 * e;
  drawRod(ctx, px + so * 0.6, py + so, tip.x + so * 0.9, tip.y + so * 1.3, knobR, true);
  ctx.restore();
  drawRod(ctx, px, py, tip.x, tip.y, knobR, false);
  // Nabe
  hub(ctx, px, py);
}

function drawRod(ctx, x0, y0, x1, y1, knobR, shadow) {
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1;
  const nx = -dy / l, ny = dx / l;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x0 + nx * 6.5, y0 + ny * 6.5);
  ctx.lineTo(x1 + nx * 4.2, y1 + ny * 4.2);
  ctx.lineTo(x1 - nx * 4.2, y1 - ny * 4.2);
  ctx.lineTo(x0 - nx * 6.5, y0 - ny * 6.5);
  ctx.closePath();
  if (shadow) {
    ctx.fillStyle = '#000';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(x1, y1, knobR, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }
  const rod = ctx.createLinearGradient(x0 + nx * 6, y0 + ny * 6, x0 - nx * 6, y0 - ny * 6);
  rod.addColorStop(0, '#f4d27a');
  rod.addColorStop(0.35, '#cf9534');
  rod.addColorStop(1, '#6e3e0e');
  ctx.fillStyle = rod;
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.8;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 245, 210, 0.75)';
  ctx.lineWidth = 1.4;
  line(ctx, x0 + nx * 3.2 + dx * 0.15, y0 + ny * 3.2 + dy * 0.15, x1 + nx * 2 - dx * 0.12, y1 + ny * 2 - dy * 0.12);
  // Kugelgriff
  const g = ctx.createRadialGradient(x1 - knobR * 0.4, y1 - knobR * 0.45, knobR * 0.1, x1, y1, knobR);
  g.addColorStop(0, '#fff2c4');
  g.addColorStop(0.35, '#e3b452');
  g.addColorStop(1, '#7a4a12');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x1, y1, knobR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 255, 240, 0.85)';
  ctx.beginPath();
  ctx.ellipse(x1 - knobR * 0.38, y1 - knobR * 0.42, knobR * 0.28, knobR * 0.18, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function hub(ctx, x, y) {
  ctx.save();
  const outer = ctx.createRadialGradient(x - 4, y - 4, 2, x, y, 13);
  outer.addColorStop(0, '#f0cd74');
  outer.addColorStop(1, '#8a5818');
  ctx.fillStyle = outer;
  ctx.beginPath();
  ctx.arc(x, y, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 2;
  ctx.stroke();
  const inner = ctx.createRadialGradient(x - 2, y - 2, 1, x, y, 7);
  inner.addColorStop(0, '#fbe6a2');
  inner.addColorStop(1, '#a8701e');
  ctx.fillStyle = inner;
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(42, 24, 6, 0.8)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  ctx.restore();
}

// Messingplatte (wie im Hintergrundbild): Rand, vier Nieten, Kulisse für den Weg des Griffs mit Rasten
function paintLeverPlate(c, lever) {
  const [x, y, w, h] = lever.plate;
  const [px, py] = lever.pivot;
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.55)';
  c.shadowBlur = 5;
  c.shadowOffsetX = 2;
  c.shadowOffsetY = 4;
  c.fillStyle = '#7a4414';
  rrect(c, x, y, w, h, 5);
  c.fill();
  c.restore();
  const g = c.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, '#b8742a');
  g.addColorStop(0.5, '#93561a');
  g.addColorStop(1, '#663810');
  c.fillStyle = g;
  rrect(c, x, y, w, h, 5);
  c.fill();
  c.save();
  rrect(c, x, y, w, h, 5);
  c.clip();
  fineGrain(c, x, y, w, h, { seed: px, count: 0.08, dark: 0.22, light: 0.14, size: 1.2 });
  const shine = c.createLinearGradient(x, y, x + w * 0.6, y + h * 0.6);
  shine.addColorStop(0, 'rgba(255, 215, 140, 0.3)');
  shine.addColorStop(1, 'rgba(255, 235, 170, 0)');
  c.fillStyle = shine;
  c.fillRect(x, y, w, h);
  c.restore();
  c.strokeStyle = OUTLINE;
  c.lineWidth = 2;
  rrect(c, x, y, w, h, 5);
  c.stroke();
  c.strokeStyle = 'rgba(255, 205, 130, 0.4)';
  c.lineWidth = 1;
  rrect(c, x + 2.5, y + 2.5, w - 5, h - 5, 3);
  c.stroke();
  // Kulisse: eingravierter Bogen vom oberen zum unteren Anschlag, mit Rasten an beiden Enden
  const ccw = lever.down < lever.up;
  c.lineCap = 'round';
  c.strokeStyle = 'rgba(40, 22, 4, 0.85)';
  c.lineWidth = 3.5;
  c.beginPath();
  c.arc(px, py, 22, lever.up, lever.down, ccw);
  c.stroke();
  c.strokeStyle = 'rgba(255, 220, 150, 0.45)';
  c.lineWidth = 1;
  c.beginPath();
  c.arc(px, py, 24.5, lever.up, lever.down, ccw);
  c.stroke();
  for (const end of [lever.up, lever.down]) {
    c.strokeStyle = 'rgba(40, 22, 4, 0.85)';
    c.lineWidth = 2;
    line(c, px + Math.cos(end) * 17, py + Math.sin(end) * 17, px + Math.cos(end) * 27, py + Math.sin(end) * 27);
  }
  c.lineCap = 'butt';
  for (const [rx, ry] of [[x + 7, y + 7], [x + w - 7, y + 7], [x + 7, y + h - 7], [x + w - 7, y + h - 7]]) rivet(c, rx, ry, 3, [150, 100, 40]);
}

// Lichtschein am Glasauge der Tür
export function drawEyeGlow(ctx, strength, time) {
  if (strength <= 0) return;
  glow(ctx, 680, 266, 70, '255, 240, 190', strength * (0.6 + 0.1 * Math.sin(time * 8)));
}

// ---------------------------------------------------------------- Kratzer
// mirrored = true: so wie sie in der Wand stehen (Spiegelschrift); false: im Spiegel gelesen
// Ritzschrift: jeder Buchstabe als Striche (wie mit einem Messer gezogen), Kasten 0 … w × 0 … 1
const GLYPHS = {
  E: { w: 0.58, s: [[[0.58, 0], [0, 0.02], [0.02, 1], [0.6, 0.98]], [[0.01, 0.5], [0.44, 0.48]]] },
  R: { w: 0.6, s: [[[0.02, 1], [0, 0], [0.44, 0.02], [0.6, 0.16], [0.58, 0.36], [0.42, 0.5], [0.02, 0.5]], [[0.3, 0.5], [0.62, 1]]] },
  I: { w: 0.1, s: [[[0.05, 0], [0.06, 1]]] },
  S: { w: 0.58, s: [[[0.58, 0.12], [0.44, 0], [0.14, 0.01], [0, 0.16], [0.02, 0.36], [0.16, 0.49], [0.44, 0.52], [0.6, 0.66], [0.58, 0.86], [0.44, 1], [0.12, 0.99], [0, 0.88]]] },
  T: { w: 0.66, s: [[[0, 0.01], [0.66, 0]], [[0.34, 0], [0.33, 1]]] },
  N: { w: 0.6, s: [[[0, 1], [0.01, 0], [0.59, 1], [0.6, 0]]] },
  U: { w: 0.6, s: [[[0, 0], [0.01, 0.8], [0.16, 1], [0.44, 1], [0.6, 0.8], [0.6, 0]]] },
  D: { w: 0.6, s: [[[0.01, 0], [0, 1], [0.34, 0.99], [0.6, 0.76], [0.6, 0.24], [0.34, 0.01], [0.01, 0]]] },
  Z: { w: 0.6, s: [[[0, 0.01], [0.6, 0], [0, 1], [0.62, 0.99]]] },
  P: { w: 0.58, s: [[[0.01, 1], [0, 0], [0.42, 0.01], [0.58, 0.15], [0.57, 0.35], [0.42, 0.5], [0.01, 0.5]]] },
  Ä: { w: 0.64, s: [[[0, 1], [0.32, 0], [0.64, 1]], [[0.13, 0.62], [0.52, 0.61]], [[0.17, -0.24], [0.2, -0.13]], [[0.44, -0.24], [0.47, -0.13]]] },
  ' ': { w: 0.32, s: [] },
};
const LETTER_GAP = 0.26;

// Breite einer Zeile (in Buchstabenhöhen)
function scratchWidth(row) {
  return [...row].reduce((sum, ch) => sum + (GLYPHS[ch]?.w ?? 0.5) + LETTER_GAP, -LETTER_GAP);
}

// Eine Kerbe entlang der Punkte: tiefe dunkle Rinne, helles Holz an der Kante, Nachritzer, Splitter an den Enden
function gouge(ctx, points, random, size) {
  const jitter = (p, a) => [p[0] + (random() - 0.5) * a, p[1] + (random() - 0.5) * a];
  const path = (pts) => {
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  };
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  // Schatten der Kerbe (Tiefe)
  ctx.strokeStyle = 'rgba(18, 6, 0, 0.8)';
  ctx.lineWidth = size * 0.11;
  path(points.map((p) => [p[0] + size * 0.02, p[1] + size * 0.03]));
  ctx.stroke();
  // frisches helles Holz am Grund
  ctx.strokeStyle = 'rgba(236, 196, 140, 0.9)';
  ctx.lineWidth = size * 0.045;
  path(points);
  ctx.stroke();
  // zwei, drei schnelle Nachritzer daneben – nicht ganz parallel
  for (let k = 0; k < 2; k++) {
    ctx.strokeStyle = `rgba(250, 222, 176, ${0.35 + random() * 0.3})`;
    ctx.lineWidth = size * (0.012 + random() * 0.012);
    path(points.map((p) => jitter(p, size * 0.06)));
    ctx.stroke();
  }
  // Splitter an Anfang und Ende
  for (const [p, q] of [[points[0], points[1]], [points.at(-1), points.at(-2)]]) {
    const dx = p[0] - q[0], dy = p[1] - q[1], l = Math.hypot(dx, dy) || 1;
    for (let k = 0; k < 2; k++) {
      const a = Math.atan2(dy, dx) + (random() - 0.5) * 1.4;
      const len = size * (0.05 + random() * 0.08);
      ctx.strokeStyle = 'rgba(240, 210, 160, 0.6)';
      ctx.lineWidth = size * 0.012;
      ctx.beginPath();
      ctx.moveTo(p[0], p[1]);
      ctx.lineTo(p[0] + Math.cos(a) * len, p[1] + Math.sin(a) * len);
      ctx.stroke();
    }
    void l;
  }
}

// Eine Zeile Ritzschrift, Mitte bei (0, 0), Buchstabenhöhe size
function scratchRow(ctx, row, size, random) {
  let x = -scratchWidth(row) * size / 2;
  for (const ch of row) {
    const glyph = GLYPHS[ch] ?? GLYPHS[' '];
    const tilt = (random() - 0.5) * 0.08;
    for (const stroke of glyph.s) {
      const pts = stroke.map(([gx, gy]) => [x + (gx + gy * tilt) * size + (random() - 0.5) * size * 0.03, (gy - 0.5) * size + (random() - 0.5) * size * 0.03]);
      gouge(ctx, pts, random, size);
    }
    x += (glyph.w + LETTER_GAP) * size;
  }
}


function paintScratchWall(c, mirrored) {
  plank(c, 0, 0, 1280, 720, { tone: [46, 28, 18], seed: 91, vertical: true, knots: 0 });
  vignette(c, 0, 0, 1280, 720, 0.7);
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.7)';
  c.shadowBlur = 30;
  c.shadowOffsetY = 12;
  c.fillStyle = '#3a2410';
  c.fillRect(330, 150, 620, 420);
  c.restore();
  // Wandbretter (senkrecht)
  for (let k = 0; k < 5; k++) plank(c, 340 + k * 120, 160, 120, 400, { tone: [118, 70, 34], seed: 92 + k, vertical: true, knots: 1 });
  for (let k = 1; k < 5; k++) {
    c.fillStyle = 'rgba(30, 14, 4, 0.6)';
    c.fillRect(340 + k * 120, 160, 2, 400);
  }
  fineGrain(c, 340, 160, 600, 400, { seed: 97, count: 0.003 });
  // die Ritzschrift (an der Wand in Spiegelschrift, im Spiegel richtig herum)
  c.save();
  c.beginPath();
  c.rect(340, 160, 600, 400);
  c.clip();
  c.translate(640, 0);
  if (mirrored) c.scale(-1, 1);
  const random = seeded(404);
  SCRATCH_TEXT.forEach((row, i) => {
    c.save();
    c.translate((random() - 0.5) * 30, 262 + i * 104);
    c.rotate(-0.05 + i * 0.035);
    scratchRow(c, row, 66, random);
    c.restore();
  });
  // ein paar wilde Striche, wie im Zorn gezogen
  for (let i = 0; i < 6; i++) {
    const x = -270 + random() * 540, y = 190 + random() * 340, len = 30 + random() * 50, a = -0.9 + random() * 0.5;
    gouge(c, [[x, y], [x + Math.cos(a) * len * 0.5, y + Math.sin(a) * len * 0.5 + 2], [x + Math.cos(a) * len, y + Math.sin(a) * len]], random, 40);
  }
  c.restore();
  if (!mirrored) {
    paintMirrorGlass(c, 340, 160, 600, 400);
    paintBaroqueFrame(c, 340, 160, 600, 400);
  } else {
    vignette(c, 340, 160, 600, 400, 0.35);
  }
}

// Altes Spiegelglas: leicht kühl, Glanzstreifen, blinde, fleckige Ränder
function paintMirrorGlass(c, x, y, w, h) {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  c.fillStyle = 'rgba(150, 180, 200, 0.14)';
  c.fillRect(x, y, w, h);
  const sheen = c.createLinearGradient(x, y, x + 360, y + 400);
  sheen.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
  sheen.addColorStop(0.3, 'rgba(255, 255, 255, 0)');
  sheen.addColorStop(0.6, 'rgba(255, 255, 255, 0.07)');
  sheen.addColorStop(0.7, 'rgba(255, 255, 255, 0)');
  c.fillStyle = sheen;
  c.fillRect(x, y, w, h);
  // blinde Stellen am Rand (Silberschicht löst sich)
  const r = seeded(77);
  for (let i = 0; i < 26; i++) {
    const edge = r() * 4 | 0;
    const px = edge === 0 ? x + r() * w : edge === 1 ? x + w - r() * 30 : edge === 2 ? x + r() * w : x + r() * 30;
    const py = edge === 0 ? y + r() * 30 : edge === 2 ? y + h - r() * 30 : y + r() * h;
    const g = c.createRadialGradient(px, py, 0, px, py, 10 + r() * 26);
    g.addColorStop(0, 'rgba(60, 56, 44, 0.45)');
    g.addColorStop(1, 'rgba(60, 56, 44, 0)');
    c.fillStyle = g;
    c.fillRect(px - 40, py - 40, 80, 80);
  }
  vignette(c, x, y, w, h, 0.4);
  c.restore();
}

// Goldfarbener Strich mit dunkler Kontur und Glanzkante (für Ranken und Leisten)
function goldStroke(c, path, width) {
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.strokeStyle = '#3a2404';
  c.lineWidth = width + 4;
  path();
  c.stroke();
  c.strokeStyle = '#b8862c';
  c.lineWidth = width;
  path();
  c.stroke();
  c.save();
  c.translate(-width * 0.18, -width * 0.22);
  c.strokeStyle = 'rgba(255, 236, 170, 0.85)';
  c.lineWidth = Math.max(1, width * 0.3);
  path();
  c.stroke();
  c.restore();
}

// Barockrahmen: profilierte Goldleiste mit Perlstab, Eckranken, Muschelkrone oben, Kartusche unten
function paintBaroqueFrame(c, x, y, w, h) {
  const cx = x + w / 2, cy = y + h / 2;
  // Leiste: mehrere Profilstufen
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.7)';
  c.shadowBlur = 22;
  c.shadowOffsetY = 10;
  c.strokeStyle = '#6a4a12';
  c.lineWidth = 40;
  c.strokeRect(x - 20, y - 20, w + 40, h + 40);
  c.restore();
  const band = (inset, width, stops) => {
    const g = c.createLinearGradient(x - 40, y - 40, x + w + 40, y + h + 40);
    stops.forEach(([o, col]) => g.addColorStop(o, col));
    c.strokeStyle = g;
    c.lineWidth = width;
    c.strokeRect(x - inset, y - inset, w + inset * 2, h + inset * 2);
  };
  band(33, 14, [[0, '#f4d98a'], [0.5, '#a8782a'], [1, '#5a3a0c']]);
  band(20, 12, [[0, '#7a5414'], [0.5, '#d9ae52'], [1, '#6a4610']]);
  band(8, 10, [[0, '#f8e4a0'], [0.5, '#b88a34'], [1, '#5e3e0e']]);
  c.strokeStyle = '#2e1c04';
  c.lineWidth = 2;
  for (const inset of [40, 26, 13, 2]) c.strokeRect(x - inset, y - inset, w + inset * 2, h + inset * 2);
  // Perlstab auf der mittleren Stufe
  const bead = (px, py) => {
    const g = c.createRadialGradient(px - 1.5, py - 1.5, 0.5, px, py, 4);
    g.addColorStop(0, '#fff2c0');
    g.addColorStop(1, '#8a5e18');
    c.fillStyle = g;
    c.beginPath();
    c.arc(px, py, 3.6, 0, Math.PI * 2);
    c.fill();
  };
  for (let px = x - 18; px <= x + w + 18; px += 11) { bead(px, y - 20); bead(px, y + h + 20); }
  for (let py = y - 18; py <= y + h + 18; py += 11) { bead(x - 20, py); bead(x + w + 20, py); }

  // Ecken: große C-Ranken mit Akanthusblatt (eine Ecke zeichnen, dreimal gespiegelt)
  const corner = () => {
    goldStroke(c, () => {
      c.beginPath();
      c.moveTo(0, 70);
      c.bezierCurveTo(-30, 40, -40, -10, -10, -30);
      c.bezierCurveTo(14, -44, 30, -20, 14, -8);
      c.bezierCurveTo(4, 0, -6, -10, 2, -16);
    }, 9);
    goldStroke(c, () => {
      c.beginPath();
      c.moveTo(70, 0);
      c.bezierCurveTo(40, -30, -10, -40, -30, -10);
    }, 9);
    // Akanthusblatt
    goldStroke(c, () => {
      c.beginPath();
      c.moveTo(-6, -6);
      c.bezierCurveTo(-30, -20, -44, -44, -30, -58);
      c.moveTo(-6, -6);
      c.bezierCurveTo(-20, -30, -14, -54, 0, -60);
      c.moveTo(-6, -6);
      c.bezierCurveTo(-34, -10, -56, -22, -60, -36);
    }, 6);
    // Rosette
    const g = c.createRadialGradient(-4, -4, 1, 0, 0, 11);
    g.addColorStop(0, '#fff0b8');
    g.addColorStop(1, '#7a5214');
    c.fillStyle = g;
    c.beginPath();
    c.arc(0, 0, 11, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#2e1c04';
    c.lineWidth = 2;
    c.stroke();
  };
  for (const [sx, sy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
    c.save();
    c.translate(cx + sx * (w / 2 + 26), cy + sy * (h / 2 + 26));
    c.scale(-sx, -sy);
    corner();
    c.restore();
  }
  // Muschelkrone oben
  c.save();
  c.translate(cx, y - 40);
  c.scale(1.35, 1.35);
  const shell = c.createLinearGradient(0, -80, 0, 0);
  shell.addColorStop(0, '#fbe6a2');
  shell.addColorStop(1, '#8a5e18');
  c.fillStyle = shell;
  c.strokeStyle = '#2e1c04';
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(-46, 0);
  for (let k = 0; k <= 8; k++) {
    const a = Math.PI + (k / 8) * Math.PI;
    const r = k % 2 ? 66 : 58;
    c.lineTo(Math.cos(a) * r * 0.9, Math.sin(a) * r);
  }
  c.lineTo(46, 0);
  c.closePath();
  c.fill();
  c.stroke();
  c.strokeStyle = 'rgba(70, 44, 8, 0.8)';
  c.lineWidth = 2;
  for (let k = 1; k < 8; k++) {
    const a = Math.PI + (k / 8) * Math.PI;
    line(c, 0, -4, Math.cos(a) * 50, Math.sin(a) * 52);
  }
  for (const side of [-1, 1]) {
    goldStroke(c, () => {
      c.beginPath();
      c.moveTo(side * 44, -4);
      c.bezierCurveTo(side * 80, -10, side * 110, 10, side * 130, 8);
      c.bezierCurveTo(side * 150, 6, side * 150, -16, side * 134, -14);
    }, 7);
  }
  c.restore();
  // Kartusche unten
  c.save();
  c.translate(cx, y + h + 40);
  for (const side of [-1, 1]) {
    goldStroke(c, () => {
      c.beginPath();
      c.moveTo(0, 22);
      c.bezierCurveTo(side * 30, 30, side * 60, 10, side * 90, 2);
      c.bezierCurveTo(side * 110, -2, side * 110, 18, side * 96, 18);
    }, 7);
  }
  const k = c.createRadialGradient(-4, 4, 2, 0, 10, 22);
  k.addColorStop(0, '#fff0b8');
  k.addColorStop(1, '#7a5214');
  c.fillStyle = k;
  c.beginPath();
  c.ellipse(0, 12, 20, 16, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = '#2e1c04';
  c.lineWidth = 2;
  c.stroke();
  c.restore();
  // seitliche Ranken in der Mitte
  for (const side of [-1, 1]) {
    c.save();
    c.translate(side < 0 ? x - 40 : x + w + 40, cy);
    c.scale(side, 1);
    goldStroke(c, () => {
      c.beginPath();
      c.moveTo(0, -40);
      c.bezierCurveTo(22, -30, 24, -6, 10, 0);
      c.bezierCurveTo(24, 6, 22, 30, 0, 40);
    }, 6);
    c.restore();
  }
}

export function drawScratches(ctx, mirrored) {
  ctx.drawImage(cachedLayer(`w9-scratch-${mirrored ? 'wall' : 'mirror'}`, (c) => paintScratchWall(c, mirrored)), 0, 0, 1280, 720);
  text(ctx, mirrored ? 'Tief in die Holzwand geritzt.' : 'Im Spiegel gegenüber: die Kratzer, richtig herum.', 640, 690, { font: `18px ${PRINT}`, color: '#e9d8b0', align: 'center' });
}

// ---------------------------------------------------------------- Lichtplan
// Der Wagen von oben: Die Lampe über der Tür wirft ihren Strahl in den Wagen hinein; über die vier
// Standspiegel soll er zurück ins Glasauge der Tür. Gitter 5 × 5, Zeile 0 = an der Tür.
// '/' und '\' = Stellung des Spiegels. Lösung: A /, B \, C /, D / (Lampe → C → B → A → D → Auge;
// der Strahl kreuzt dabei seinen eigenen Weg).
// Den Strahl selbst sieht man im Plan nicht – nur den Lichtfleck, wo er landet. Erst wenn er das
// Auge trifft, leuchtet der ganze Weg auf.
export const GRID = { x: 390, y: 112, cell: 100, cols: 5, rows: 5 };
export const PLAN_MIRRORS = [
  { id: 'A', col: 0, row: 1 },
  { id: 'B', col: 0, row: 3 },
  { id: 'C', col: 2, row: 3 },
  { id: 'D', col: 3, row: 1 },
];
export const PLAN_START = { col: 2, row: 0, dx: 0, dy: 1 }; // die Lampe über der Tür strahlt in den Wagen
export const PLAN_EYE = { col: 3, row: -1 };

// Verfolgt den Strahl. Ergebnis: Punkte (Mitten der Zellen) und ob er das Auge trifft.
export function traceBeam(turns) {
  const points = [{ col: PLAN_START.col, row: PLAN_START.row - 0.72 }];
  let { col, row, dx, dy } = PLAN_START;
  for (let steps = 0; steps < 40; steps++) {
    if (row < 0) {
      points.push({ col, row: -0.4 });
      return { points, hit: col === PLAN_EYE.col, end: true };
    }
    if (col < 0 || col >= GRID.cols || row >= GRID.rows) {
      points.push({ col: col - dx * 0.4, row: row - dy * 0.4 });
      return { points, hit: false, end: true };
    }
    const mirror = PLAN_MIRRORS.find((m) => m.col === col && m.row === row);
    if (mirror) {
      points.push({ col, row });
      const slash = turns[mirror.id] === '/';
      [dx, dy] = slash ? [-dy, -dx] : [dy, dx];
    }
    col += dx;
    row += dy;
  }
  return { points, hit: false, end: false };
}

const cellCenter = (col, row) => ({ x: GRID.x + (col + 0.5) * GRID.cell, y: GRID.y + (row + 0.5) * GRID.cell });

export function planSpots() {
  return PLAN_MIRRORS.map((m) => {
    const c = cellCenter(m.col, m.row);
    return { id: m.id, cx: c.x, cy: c.y, r: 40, label: `Standspiegel ${m.id} drehen` };
  });
}

// Der Plan hängt gerahmt im Wagen: vergilbtes Papier, Tusche und Wasserfarbe, Grundriss von oben.
const SEPIA = '#4a2e18';

export function drawPlan(ctx, turns, { lit = true, time = 0 } = {}) {
  const { x, y, cell, cols, rows } = GRID;
  const W = cols * cell, H = rows * cell;
  ctx.drawImage(cachedLayer('w9-plan', paintPlanPaper), 0, 0, 1280, 720);
  const eye = cellCenter(PLAN_EYE.col, 0);

  // Strahl: Zu sehen ist nur der Schein unter der Lampe und der Lichtfleck, wo er landet.
  // Trifft er das Auge, leuchtet der ganze Weg auf.
  const beam = traceBeam(turns);
  const pts = beam.points.map((p) => cellCenter(p.col, p.row));
  const lamp = pts[0];
  if (lit && beam.hit) {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const [width, color] of [[26, 'rgba(255, 200, 90, 0.16)'], [12, 'rgba(255, 214, 120, 0.35)'], [5, 'rgba(255, 236, 180, 0.9)'], [2, '#fffbea']]) {
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.beginPath();
      pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
      ctx.stroke();
    }
    // Staub, der im Licht tanzt
    let total = 0;
    const lengths = pts.slice(1).map((p, i) => {
      const d = Math.hypot(p.x - pts[i].x, p.y - pts[i].y);
      total += d;
      return d;
    });
    for (let k = 0; k < 26; k++) {
      let along = ((k / 26) * total + time * 40) % total;
      let seg = 0;
      while (seg < lengths.length - 1 && along > lengths[seg]) along -= lengths[seg++];
      const a = pts[seg], b = pts[seg + 1];
      const t = along / (lengths[seg] || 1);
      const wobble = Math.sin(time * 2 + k * 1.7) * 4;
      ctx.fillStyle = `rgba(255, 250, 225, ${0.5 + 0.4 * Math.sin(time * 3 + k)})`;
      ctx.beginPath();
      ctx.arc(a.x + (b.x - a.x) * t + wobble, a.y + (b.y - a.y) * t - wobble, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    glow(ctx, eye.x, y - 22, 70, '255, 245, 200', 0.6 + 0.2 * Math.sin(time * 6));
  } else if (lit) {
    // Schein unter der Lampe: ein kurzer, schnell verblassender Kegel in den Wagen hinein
    ctx.save();
    const cone = ctx.createLinearGradient(lamp.x, lamp.y, lamp.x, lamp.y + 70);
    cone.addColorStop(0, 'rgba(255, 226, 150, 0.55)');
    cone.addColorStop(1, 'rgba(255, 226, 150, 0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(lamp.x - 7, lamp.y);
    ctx.lineTo(lamp.x + 7, lamp.y);
    ctx.lineTo(lamp.x + 16, lamp.y + 70);
    ctx.lineTo(lamp.x - 16, lamp.y + 70);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    // der Lichtfleck, wo der Strahl auf Wand, Tür oder Boden trifft
    if (beam.end) {
      const spot = pts[pts.length - 1];
      const pulse = 0.85 + 0.15 * Math.sin(time * 4);
      glow(ctx, spot.x, spot.y, 60, '255, 196, 90', 0.75 * pulse);
      glow(ctx, spot.x, spot.y, 26, '255, 244, 200', 1);
      ctx.fillStyle = '#fffbea';
      ctx.beginPath();
      ctx.arc(spot.x, spot.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = `rgba(200, 120, 30, ${0.6 * pulse})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(spot.x, spot.y, 14 + 3 * Math.sin(time * 4), 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Standspiegel von oben: Messingfuß mit drei Beinen, darauf der drehbare Spiegel
  for (const m of PLAN_MIRRORS) drawStandMirror(ctx, m, turns[m.id] === '/');
  return beam;
}

function drawStandMirror(ctx, m, slash) {
  const c = cellCenter(m.col, m.row);
  ctx.save();
  ctx.translate(c.x, c.y);
  // Schatten
  ctx.fillStyle = 'rgba(60, 36, 16, 0.22)';
  ctx.beginPath();
  ctx.ellipse(5, 6, 38, 36, 0, 0, Math.PI * 2);
  ctx.fill();
  // drei Beine mit Kugelfüßen
  ctx.strokeStyle = SEPIA;
  ctx.lineWidth = 3;
  for (let k = 0; k < 3; k++) {
    const a = -Math.PI / 2 + (k * Math.PI * 2) / 3 + 0.3;
    line(ctx, Math.cos(a) * 14, Math.sin(a) * 14, Math.cos(a) * 36, Math.sin(a) * 36);
    ctx.fillStyle = '#c99a3c';
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 37, Math.sin(a) * 37, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  // Drehteller mit Gradteilung
  const plate = ctx.createRadialGradient(-6, -6, 2, 0, 0, 24);
  plate.addColorStop(0, '#f5dc96');
  plate.addColorStop(0.7, '#c08a30');
  plate.addColorStop(1, '#7a5218');
  ctx.fillStyle = plate;
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = SEPIA;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  for (let k = 0; k < 24; k++) {
    const a = (k * Math.PI * 2) / 24;
    const r0 = k % 6 ? 20 : 16;
    line(ctx, Math.cos(a) * r0, Math.sin(a) * r0, Math.cos(a) * 23, Math.sin(a) * 23);
  }
  // Drehpfeil
  ctx.strokeStyle = 'rgba(74, 46, 24, 0.55)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 44, -2.6, -1.4);
  ctx.stroke();
  ctx.fillStyle = 'rgba(74, 46, 24, 0.55)';
  ctx.beginPath();
  const ax = Math.cos(-1.4) * 44, ay = Math.sin(-1.4) * 44;
  ctx.moveTo(ax + 6, ay - 1);
  ctx.lineTo(ax - 3, ay - 5);
  ctx.lineTo(ax - 2, ay + 4);
  ctx.fill();
  // Spiegel: Glas mit Goldrahmen, beidseitig verspiegelt
  ctx.rotate(slash ? -Math.PI / 4 : Math.PI / 4);
  ctx.shadowColor = 'rgba(40, 20, 6, 0.45)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = '#a8762a';
  rrect(ctx, -38, -7, 76, 14, 5);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  const glass = ctx.createLinearGradient(-34, -4, 34, 4);
  glass.addColorStop(0, '#cfe4ea');
  glass.addColorStop(0.45, '#ffffff');
  glass.addColorStop(0.55, '#b5d2da');
  glass.addColorStop(1, '#e6f2f4');
  ctx.fillStyle = glass;
  ctx.fillRect(-33, -3.5, 66, 7);
  ctx.strokeStyle = SEPIA;
  ctx.lineWidth = 1.2;
  rrect(ctx, -38, -7, 76, 14, 5);
  ctx.stroke();
  for (const ex of [-38, 38]) {
    ctx.fillStyle = '#e8c467';
    ctx.beginPath();
    ctx.arc(ex, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
  // Buchstabe im kleinen Schild
  const lx = c.x + 34, ly = c.y - 32;
  ctx.fillStyle = '#f3e6c4';
  ctx.strokeStyle = SEPIA;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(lx, ly, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  text(ctx, m.id, lx, ly + 6, { font: `bold 16px ${SERIF}`, color: SEPIA, align: 'center' });
}

function paintPlanPaper(ctx) {
  const { x, y, cell, cols, rows } = GRID;
  const W = cols * cell, H = rows * cell;
  const PX = 322, PY = 48, PW = 636, PH = 636;
  // Goldrahmen
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
  ctx.shadowBlur = 30;
  ctx.shadowOffsetY = 12;
  const frame = ctx.createLinearGradient(PX - 24, PY - 24, PX + PW + 24, PY + PH + 24);
  frame.addColorStop(0, '#f2d27a');
  frame.addColorStop(0.3, '#9a6a1e');
  frame.addColorStop(0.55, '#e8c060');
  frame.addColorStop(1, '#6a4410');
  ctx.fillStyle = frame;
  ctx.fillRect(PX - 24, PY - 24, PW + 48, PH + 48);
  ctx.restore();
  ctx.strokeStyle = 'rgba(60, 36, 8, 0.7)';
  ctx.lineWidth = 2;
  ctx.strokeRect(PX - 16, PY - 16, PW + 32, PH + 32);
  ctx.strokeStyle = 'rgba(255, 240, 190, 0.6)';
  ctx.setLineDash([2, 4]);
  ctx.strokeRect(PX - 10, PY - 10, PW + 20, PH + 20);
  ctx.setLineDash([]);
  for (const [cx, cy] of [[PX - 12, PY - 12], [PX + PW + 12, PY - 12], [PX - 12, PY + PH + 12], [PX + PW + 12, PY + PH + 12]]) {
    const rosette = ctx.createRadialGradient(cx - 3, cy - 3, 1, cx, cy, 14);
    rosette.addColorStop(0, '#fff0b8');
    rosette.addColorStop(1, '#8a5a14');
    ctx.fillStyle = rosette;
    ctx.beginPath();
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI) / 8;
      const r = k % 2 ? 8 : 15;
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    ctx.fill();
  }
  // Papier: vergilbt, Ränder dunkler, Stockflecken, Faltlinien
  const paper = ctx.createRadialGradient(640, 360, 120, 640, 360, 480);
  paper.addColorStop(0, '#f1e4c2');
  paper.addColorStop(0.75, '#e2cf9e');
  paper.addColorStop(1, '#c4a46a');
  ctx.fillStyle = paper;
  ctx.fillRect(PX, PY, PW, PH);
  grain(ctx, PX, PY, PW, PH, { seed: 9, count: 2600, alpha: 0.12 });
  const random = seeded(99);
  for (let i = 0; i < 18; i++) smudge(ctx, PX + random() * PW, PY + random() * PH, 6 + random() * 18, 6 + random() * 18, 'rgba(150, 100, 40, 0.22)');
  ctx.strokeStyle = 'rgba(120, 90, 50, 0.18)';
  ctx.lineWidth = 2;
  line(ctx, PX, PY + PH / 2, PX + PW, PY + PH / 2);
  line(ctx, PX + PW / 2, PY, PX + PW / 2, PY + PH);
  ctx.strokeStyle = 'rgba(255, 250, 230, 0.25)';
  ctx.lineWidth = 1;
  line(ctx, PX, PY + PH / 2 + 2, PX + PW, PY + PH / 2 + 2);
  // Zeichenrand
  ctx.strokeStyle = SEPIA;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(PX + 12, PY + 12, PW - 24, PH - 24);
  ctx.lineWidth = 0.8;
  ctx.strokeRect(PX + 16, PY + 16, PW - 32, PH - 32);

  // Boden: Dielen längs, mit Tusche schraffiert und braun laviert
  ctx.fillStyle = 'rgba(150, 96, 50, 0.32)';
  ctx.fillRect(x, y, W, H);
  ctx.strokeStyle = 'rgba(74, 46, 24, 0.28)';
  ctx.lineWidth = 1;
  for (let px = x + 25; px < x + W; px += 25) line(ctx, px, y, px, y + H);
  const r2 = seeded(5);
  for (let px = x; px < x + W; px += 25) {
    for (let py = y + r2() * 80; py < y + H; py += 70 + r2() * 90) line(ctx, px, py, px + 25, py);
  }
  // Läufer: rote Lasur, Bordüre mit Rauten
  const rx = x + cell * 1.6, rw = cell * 1.8;
  ctx.fillStyle = 'rgba(168, 40, 30, 0.42)';
  ctx.fillRect(rx, y, rw, H);
  ctx.strokeStyle = 'rgba(200, 150, 50, 0.85)';
  ctx.lineWidth = 2;
  line(ctx, rx + 8, y, rx + 8, y + H);
  line(ctx, rx + rw - 8, y, rx + rw - 8, y + H);
  ctx.fillStyle = 'rgba(210, 160, 60, 0.7)';
  for (let py = y + 14; py < y + H; py += 22) {
    for (const bx of [rx + 8, rx + rw - 8]) {
      ctx.beginPath();
      ctx.moveTo(bx, py - 5);
      ctx.lineTo(bx + 4, py);
      ctx.lineTo(bx, py + 5);
      ctx.lineTo(bx - 4, py);
      ctx.fill();
    }
  }
  ctx.strokeStyle = 'rgba(120, 30, 20, 0.35)';
  ctx.lineWidth = 1;
  for (let py = y + 40; py < y + H; py += 80) {
    ctx.beginPath();
    ctx.ellipse(rx + rw / 2, py, 20, 12, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Rasterlinien in Bleistift, Koordinaten am Rand
  ctx.strokeStyle = 'rgba(80, 70, 60, 0.22)';
  ctx.setLineDash([3, 5]);
  for (let i = 1; i < cols; i++) line(ctx, x + i * cell, y, x + i * cell, y + H);
  for (let i = 1; i < rows; i++) line(ctx, x, y + i * cell, x + W, y + i * cell);
  ctx.setLineDash([]);
  // Wände: doppelt gezogen und schraffiert
  const wall = (wx, wy, ww, wh) => {
    ctx.fillStyle = 'rgba(74, 46, 24, 0.18)';
    ctx.fillRect(wx, wy, ww, wh);
    ctx.save();
    ctx.beginPath();
    ctx.rect(wx, wy, ww, wh);
    ctx.clip();
    ctx.strokeStyle = 'rgba(74, 46, 24, 0.55)';
    ctx.lineWidth = 1;
    for (let k = -wh; k < ww + wh; k += 6) line(ctx, wx + k, wy, wx + k + wh, wy + wh);
    ctx.restore();
    ctx.strokeStyle = SEPIA;
    ctx.lineWidth = 2;
    ctx.strokeRect(wx, wy, ww, wh);
  };
  wall(x - 16, y - 16, 16, H + 32);
  wall(x + W, y - 16, 16, H + 32);
  wall(x, y + H, W, 16);
  wall(x, y - 16, cell * 1.95, 16);
  wall(x + cell * 4.05, y - 16, cell * 0.95, 16);
  // Wandspiegel: ovale Rahmen an beiden Längswänden, dazwischen Kerzenleuchter
  for (const side of [0, 1]) {
    const wx = side ? x + W : x;
    for (const row of [0.9, 2.5, 4.1]) {
      const wy = y + row * cell;
      ctx.fillStyle = '#d8b25a';
      ctx.strokeStyle = SEPIA;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.ellipse(wx + (side ? -3 : 3), wy, 5, 34, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e3f0f2';
      ctx.beginPath();
      ctx.ellipse(wx + (side ? -3 : 3), wy, 2, 28, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const row of [1.7, 3.3]) {
      const wy = y + row * cell;
      const sx = wx + (side ? -10 : 10);
      ctx.strokeStyle = SEPIA;
      ctx.lineWidth = 1.2;
      line(ctx, wx, wy, sx, wy);
      ctx.fillStyle = 'rgba(255, 190, 80, 0.45)';
      ctx.beginPath();
      ctx.arc(sx, wy, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#c0392b';
      ctx.beginPath();
      ctx.arc(sx, wy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Tür (zwei Flügel) mit Glasauge rechts, darüber links die Lampe – von dort kommt der Strahl
  const eye = cellCenter(PLAN_EYE.col, 0);
  const doorX = x + cell * 2 + 4, doorW = cell * 2 - 8;
  ctx.strokeStyle = SEPIA;
  ctx.lineWidth = 2;
  ctx.fillStyle = 'rgba(110, 74, 40, 0.55)';
  ctx.fillRect(doorX, y - 40, doorW, 30);
  ctx.strokeRect(doorX, y - 40, doorW, 30);
  ctx.lineWidth = 1;
  line(ctx, x + cell * 3, y - 40, x + cell * 3, y - 10);
  const lens = ctx.createRadialGradient(eye.x - 3, y - 25, 1, eye.x, y - 22, 13);
  lens.addColorStop(0, '#ffffff');
  lens.addColorStop(0.5, '#9fd6c8');
  lens.addColorStop(1, '#1f6a5a');
  ctx.fillStyle = '#c99a3c';
  ctx.beginPath();
  ctx.arc(eye.x, y - 22, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = lens;
  ctx.beginPath();
  ctx.arc(eye.x, y - 22, 11, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, '← Glasauge', x + cell * 4 + 14, y - 34, { font: `italic 15px ${SERIF}`, color: SEPIA });
  const lampX = cellCenter(PLAN_START.col, 0).x, lampY = y - 22;
  ctx.fillStyle = '#c99a3c';
  ctx.strokeStyle = SEPIA;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let k = 0; k < 8; k++) {
    const a = (k * Math.PI) / 4 + Math.PI / 8;
    ctx.lineTo(lampX + Math.cos(a) * 13, lampY + Math.sin(a) * 13);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff3c8';
  ctx.beginPath();
  ctx.arc(lampX, lampY, 6, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'Lampe →', x + cell * 2 - 10, y - 34, { font: `italic 15px ${SERIF}`, color: SEPIA, align: 'right' });
  text(ctx, 'Licht sieht man nur, wo es auftrifft.', x + W / 2, y + H + 44, { font: `italic 15px ${SERIF}`, color: SEPIA, align: 'center' });
  // Titelschild
  ctx.save();
  ctx.translate(PX + 104, PY + 44);
  ctx.fillStyle = 'rgba(245, 232, 200, 0.9)';
  ctx.strokeStyle = SEPIA;
  ctx.lineWidth = 1.2;
  rrect(ctx, -80, -24, 160, 46, 6);
  ctx.fill();
  ctx.stroke();
  text(ctx, 'SPIEGELWAGEN', 0, -3, { font: `bold 15px ${SERIF}`, color: SEPIA, align: 'center' });
  text(ctx, 'Grundriss · Lichtführung', 0, 14, { font: `italic 11px ${SERIF}`, color: SEPIA, align: 'center' });
  ctx.restore();
  // Maßstab
  const sx = PX + 40, sy = PY + PH - 34;
  ctx.strokeStyle = SEPIA;
  ctx.lineWidth = 1;
  for (let k = 0; k < 4; k++) {
    ctx.fillStyle = k % 2 ? 'rgba(245, 232, 200, 0.9)' : SEPIA;
    ctx.fillRect(sx + k * 22, sy, 22, 5);
    ctx.strokeRect(sx + k * 22, sy, 22, 5);
  }
  text(ctx, '0', sx, sy - 4, { font: `10px ${SERIF}`, color: SEPIA, align: 'center' });
  text(ctx, '2 m', sx + 88, sy - 4, { font: `10px ${SERIF}`, color: SEPIA, align: 'center' });
  // Stempel der Werkstatt
  ctx.save();
  ctx.translate(PX + PW - 74, PY + PH - 44);
  ctx.rotate(-0.2);
  ctx.scale(0.8, 0.8);
  ctx.strokeStyle = 'rgba(170, 40, 30, 0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 28, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.stroke();
  text(ctx, 'RINGBAHN', 0, -4, { font: `bold 9px ${SERIF}`, color: 'rgba(170, 40, 30, 0.7)', align: 'center' });
  text(ctx, 'Werkstatt', 0, 9, { font: `italic 9px ${SERIF}`, color: 'rgba(170, 40, 30, 0.7)', align: 'center' });
  ctx.restore();
}
