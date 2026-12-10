import { BLUE_INK, HAND, INK, PRINT, SERIF, cachedLayer, contactShadow, line, paper, rrect, seeded, text } from './common.js';

// Wagen 10: das Weihnachtskreuzworträtsel aus der Zeitungsbeilage. Es liegt auf dem Tisch beim Mikrofon.
// Die Kästchen 1–5 ergeben das Kennwort für die Kette am Tonbandregal: SPULE.
// Dazu im Abteil: das gefaltete Blatt auf dem Tisch und die Kette mit Buchstabenschloss vor dem Regal.

// ---------------------------------------------------------------- Das Gitter (13 Zeilen × 15 Spalten)
// [Wort, Zeile, Spalte, Richtung (A = waagerecht, D = senkrecht), Frage]
const WORDS = [
  ['STERN', 0, 7, 'D', 'Er leuchtet ganz oben auf der Spitze des Baums.'],
  ['SCHNEE', 0, 2, 'D', 'Liegt draußen vor jedem Fenster dieses Zuges.'],
  ['LICHTERKETTE', 1, 5, 'D', 'Viele kleine Birnchen an einem langen Kabel.'],
  ['KRIPPENSPIEL', 1, 9, 'D', 'Theater mit Maria, Josef, Ochs und Esel.'],
  ['SCHLEIFE', 2, 0, 'A', 'Wird zum Schluss aus dem Geschenkband gebunden.'],
  ['GESCHENKPAPIER', 4, 1, 'A', 'Bunt bedruckt – am Heiligabend wird es zerrissen.'],
  ['EIS', 4, 13, 'D', 'Gefrorenes Wasser, auch innen an den Scheiben.'],
  ['TANNENBAUM', 11, 5, 'A', 'Wird mit Kugeln und Lametta geschmückt.'],
  ['WOLLE', 12, 1, 'A', 'Daraus strickt man Schals und Socken.'],
];
export const CW_ROWS = 13;
export const CW_COLS = 15;
// Die Kästchen 1–5 (Zeile, Spalte) → S P U L E
const KEYS = [[6, 13], [9, 9], [11, 13], [12, 3], [5, 2]];
export const CW_SOLUTION = 'SPULE';

// Lösung je Feld und die Wörter mit Nummern (wie im Kreuzworträtsel üblich: Zeile für Zeile durchgezählt)
export const CW_CELLS = {};
for (const [word, r, c, d] of WORDS) {
  [...word].forEach((ch, i) => { CW_CELLS[d === 'A' ? `${r},${c + i}` : `${r + i},${c}`] = ch; });
}
const starts = [...new Set(WORDS.map(([, r, c]) => `${r},${c}`))].sort((a, b) => {
  const [ra, ca] = a.split(',').map(Number);
  const [rb, cb] = b.split(',').map(Number);
  return ra - rb || ca - cb;
});
export const CW_WORDS = WORDS.map(([word, r, c, d, clue]) => ({
  word, r, c, d, clue,
  number: starts.indexOf(`${r},${c}`) + 1,
  cells: [...word].map((_, i) => (d === 'A' ? `${r},${c + i}` : `${r + i},${c}`)),
}));

// Kennwort aus dem, was gerade in den Kästchen 1–5 steht
export function cwKeyWord(fill) {
  return KEYS.map(([r, c]) => fill[`${r},${c}`] ?? '_').join('');
}
export const cwSolved = (fill) => Object.entries(CW_CELLS).every(([key, ch]) => fill[key] === ch);
export const cwFull = (fill) => Object.keys(CW_CELLS).every((key) => fill[key]);

// ---------------------------------------------------------------- Lage auf dem Bildschirm
const CELL = 31;
const GX = 128, GY = 128;           // linke obere Ecke des Gitters
const SHEET = { x: 84, y: 42, w: 1112, h: 630 };
const KEY_W = 64, KEY_H = 42, KEY_GAP = 5;
const KEY_ROWS = ['ABCDEFGHIJKLMN', 'OPQRSTUVWXYZ⌫'];
const keyX = (row, i) => 640 - (KEY_ROWS[row].length * (KEY_W + KEY_GAP) - KEY_GAP) / 2 + i * (KEY_W + KEY_GAP);
const keyY = (row) => 556 + row * (KEY_H + KEY_GAP);

export function cwCellRect(key) {
  const [r, c] = key.split(',').map(Number);
  return { x: GX + c * CELL, y: GY + r * CELL, w: CELL, h: CELL };
}

// Klickflächen: jedes Feld und jede Taste der kleinen Buchstabenleiste (für den Finger auf dem iPad)
export function crosswordSpots() {
  const cells = Object.keys(CW_CELLS).map((key) => ({ id: `cell:${key}`, key, ...cwCellRect(key), label: '', quiet: true }));
  const keys = KEY_ROWS.flatMap((row, r) => [...row].map((ch, i) => ({
    id: `key:${ch}`, letter: ch, x: keyX(r, i), y: keyY(r), w: KEY_W, h: KEY_H, label: '', quiet: true,
  })));
  return [...cells, ...keys];
}

// ---------------------------------------------------------------- Zeichnen
// state: { fill, cursor: 'r,c', dir: 'A' | 'D', hover: spot, solvedAt }
export function drawCrossword(ctx, state, time) {
  ctx.drawImage(cachedLayer('w10-crossword', paintSheet), 0, 0, 1280, 720);
  const word = activeWord(state);
  // gewähltes Wort hellblau, das Feld mit dem Schreibstift kräftiger
  if (word && !state.solvedAt) {
    ctx.fillStyle = 'rgba(110, 160, 220, 0.22)';
    for (const key of word.cells) {
      const r = cwCellRect(key);
      ctx.fillRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
    }
    const r = cwCellRect(state.cursor);
    ctx.fillStyle = `rgba(70, 120, 200, ${0.3 + 0.08 * Math.sin(time * 4)})`;
    ctx.fillRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);
  }
  // Buchstaben in Bleistift-Blau
  for (const [key, ch] of Object.entries(state.fill)) {
    if (!ch) continue;
    const r = cwCellRect(key);
    text(ctx, ch, r.x + r.w / 2, r.y + r.h - 7, { font: `bold 20px ${HAND}`, color: BLUE_INK, align: 'center' });
  }
  // Gelöst: die Kästchen 1–5 leuchten nacheinander auf
  if (state.solvedAt) {
    KEYS.forEach(([row, col], i) => {
      const t = time - state.solvedAt - i * 0.18;
      if (t <= 0) return;
      const r = cwCellRect(`${row},${col}`);
      ctx.strokeStyle = `rgba(200, 120, 20, ${Math.min(1, t * 3)})`;
      ctx.lineWidth = 3;
      ctx.strokeRect(r.x + 1.5, r.y + 1.5, r.w - 3, r.h - 3);
    });
  }
  // Taste unter dem Finger/der Maus
  const hover = state.hover;
  if (hover?.letter) {
    ctx.fillStyle = 'rgba(255, 230, 160, 0.35)';
    rrect(ctx, hover.x, hover.y, hover.w, hover.h, 6);
    ctx.fill();
  } else if (hover?.key) {
    ctx.strokeStyle = 'rgba(70, 120, 200, 0.7)';
    ctx.lineWidth = 2;
    ctx.strokeRect(hover.x + 1, hover.y + 1, hover.w - 2, hover.h - 2);
  }
}

export function activeWord(state) {
  if (!state.cursor) return null;
  return CW_WORDS.find((w) => w.d === state.dir && w.cells.includes(state.cursor))
    ?? CW_WORDS.find((w) => w.cells.includes(state.cursor));
}

function paintSheet(ctx) {
  const { x, y, w, h } = SHEET;
  paper(ctx, x, y, w, h, {
    angle: -0.004, tone: [238, 230, 206], seed: 1012, folds: { v: [0.5] },
    inner: (c) => {
      // Kopf der Beilage
      text(c, 'RINGBAHN-KURIER · Beilage zum Fest', w / 2, 30, { font: `bold 13px ${PRINT}`, color: 'rgba(60, 40, 20, 0.7)', align: 'center' });
      c.strokeStyle = 'rgba(60, 40, 20, 0.5)';
      c.lineWidth = 1;
      line(c, 40, 40, w - 40, 40);
      line(c, 40, 43, w - 40, 43);
      text(c, 'Das große Weihnachtsrätsel', w / 2, 74, { font: `bold 28px ${SERIF}`, color: INK, align: 'center' });
      // kleine Sterne links und rechts vom Titel
      for (const sx of [w / 2 - 230, w / 2 + 230]) star(c, sx, 64, 8, '#a8862e');
    },
  });

  // Gitter
  ctx.save();
  // Schatten unter den Feldern
  ctx.fillStyle = 'rgba(60, 40, 20, 0.12)';
  for (const key of Object.keys(CW_CELLS)) {
    const r = cwCellRect(key);
    ctx.fillRect(r.x + 2, r.y + 2, r.w, r.h);
  }
  const keyIndex = Object.fromEntries(KEYS.map(([r, c], i) => [`${r},${c}`, i + 1]));
  const numbers = {};
  for (const word of CW_WORDS) numbers[word.cells[0]] = word.number;
  for (const key of Object.keys(CW_CELLS)) {
    const r = cwCellRect(key);
    ctx.fillStyle = keyIndex[key] ? '#f3dc9a' : '#fbf6e6';
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(r.x + 0.5, r.y + 0.5, r.w - 1, r.h - 1);
    if (numbers[key]) text(ctx, String(numbers[key]), r.x + 3, r.y + 10, { font: `9px ${PRINT}`, color: INK });
    if (keyIndex[key]) {
      // Kreis mit der Nummer des Kennwort-Buchstabens, unten rechts im Feld
      ctx.strokeStyle = '#8a4a12';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(r.x + r.w - 7, r.y + r.h - 7, 5.5, 0, Math.PI * 2);
      ctx.stroke();
      text(ctx, String(keyIndex[key]), r.x + r.w - 7, r.y + r.h - 4, { font: `bold 8px ${PRINT}`, color: '#8a4a12', align: 'center' });
    }
  }
  ctx.restore();

  // Fragen
  const cx = 640;
  let cy = 142;
  for (const [title, d] of [['Waagerecht', 'A'], ['Senkrecht', 'D']]) {
    text(ctx, title, cx, cy, { font: `bold 19px ${SERIF}`, color: INK });
    cy += 27;
    for (const word of CW_WORDS.filter((w) => w.d === d).sort((a, b) => a.number - b.number)) {
      text(ctx, `${word.number}`, cx + 8, cy, { font: `bold 16px ${SERIF}`, color: INK, align: 'right' });
      text(ctx, word.clue, cx + 18, cy, { font: `16px ${SERIF}`, color: INK });
      text(ctx, `(${word.word.length})`, 1160, cy, { font: `14px ${SERIF}`, color: 'rgba(43, 33, 24, 0.6)', align: 'right' });
      cy += 25;
    }
    cy += 16;
  }

  // Bleistiftnotiz des Sprechers am Rand
  ctx.save();
  ctx.translate(840, 486);
  ctx.rotate(-0.035);
  text(ctx, 'Kennwort fürs Bandarchiv =', 0, 0, { font: `19px ${HAND}`, color: 'rgba(70, 60, 55, 0.88)' });
  text(ctx, 'Kästchen 1 bis 5!', 0, 25, { font: `19px ${HAND}`, color: 'rgba(70, 60, 55, 0.88)' });
  ctx.strokeStyle = 'rgba(70, 60, 55, 0.6)';
  ctx.lineWidth = 1.3;
  line(ctx, 0, 33, 150, 31);
  ctx.restore();

  // Buchstabenleiste zum Antippen
  KEY_ROWS.forEach((row, r) => [...row].forEach((ch, i) => {
    const kx = keyX(r, i), ky = keyY(r);
    rrect(ctx, kx + 1, ky + 2, KEY_W, KEY_H, 6);
    ctx.fillStyle = 'rgba(60, 40, 20, 0.25)';
    ctx.fill();
    rrect(ctx, kx, ky, KEY_W, KEY_H, 6);
    const g = ctx.createLinearGradient(0, ky, 0, ky + KEY_H);
    g.addColorStop(0, '#f8f0da');
    g.addColorStop(1, '#e2d3ad');
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(90, 64, 30, 0.7)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    text(ctx, ch, kx + KEY_W / 2, ky + 29, { font: `bold 20px ${SERIF}`, color: INK, align: 'center' });
  }));
}

function star(ctx, x, y, r, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const rr = i % 2 ? r * 0.45 : r;
    ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

// Beim Laden des Wagens einmal vorzeichnen, damit das erste Öffnen nicht hakt
export function prepareCrossword() {
  cachedLayer('w10-crossword', paintSheet);
  cachedLayer('w10-desk-paper', paintDeskPaper, 80, 50);
  cachedLayer('w10-shelf-chain', paintShelfChain, 240, 220);
}

// ---------------------------------------------------------------- Im Abteil
// Das gefaltete Rätselblatt auf dem Tisch links vom Mikrofon
export const PAPER_SPOT = { x: 802, y: 388, w: 60, h: 40 };
export function drawDeskPaper(ctx) {
  ctx.drawImage(cachedLayer('w10-desk-paper', paintDeskPaper, 80, 50), 795, 382, 80, 50);
}
function paintDeskPaper(ctx) {
  ctx.translate(-795, -382);
  // Die Beilage liegt auf der Tischkante links vom Mikrofonständer: oben flach, vorne hängt die Hälfte
  // mit dem Rätselgitter über die Kante herunter.
  const top = [[845, 395], [866, 393], [867, 405], [846, 407]];
  const flap = [[846, 407], [867, 405], [866, 423], [847, 426]];
  const fill = (points, from, to) => {
    ctx.beginPath();
    points.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
    ctx.closePath();
    const g = ctx.createLinearGradient(points[0][0], points[0][1], points[2][0], points[2][1]);
    g.addColorStop(0, from);
    g.addColorStop(1, to);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(50, 34, 18, 0.8)';
    ctx.lineWidth = 0.9;
    ctx.stroke();
  };
  ctx.fillStyle = 'rgba(0, 0, 0, 0.3)';
  ctx.fillRect(848, 425, 18, 3);
  fill(top, '#f6eed6', '#e2d4b0');
  fill(flap, '#e8dcbc', '#bfae86');
  // Zeilen oben, Gitter vorne
  ctx.strokeStyle = 'rgba(40, 30, 20, 0.45)';
  ctx.lineWidth = 0.6;
  for (let i = 0; i < 3; i++) line(ctx, 848, 398 + i * 3, 863, 396.5 + i * 3);
  ctx.strokeStyle = 'rgba(40, 30, 20, 0.6)';
  for (let i = 0; i < 5; i++) {
    line(ctx, 849 + i * 3.6, 409 - i * 0.3, 849.5 + i * 3.6, 423 - i * 0.3);
    line(ctx, 848, 410 + i * 3.2, 864, 408.5 + i * 3.2);
  }
  // Bleistift oben quer
  ctx.lineCap = 'round';
  ctx.strokeStyle = '#2b2118';
  ctx.lineWidth = 2.6;
  line(ctx, 841, 403, 862, 397);
  ctx.strokeStyle = '#c99a3a';
  ctx.lineWidth = 1.7;
  line(ctx, 841.5, 402.8, 860, 397.6);
  ctx.strokeStyle = '#e8d2a6';
  line(ctx, 860, 397.6, 862, 397);
}

// Kette mit Buchstabenschloss quer vor dem Regal (solange es verschlossen ist)
export function drawShelfChain(ctx) {
  ctx.drawImage(cachedLayer('w10-shelf-chain', paintShelfChain, 240, 220), 230, 270, 240, 220);
}
function paintShelfChain(ctx) {
  ctx.translate(-230, -270);
  // zwei Ketten: vor dem oberen und vor dem unteren Fach, vom vorderen Pfosten zum hinteren
  chain(ctx, [266, 322], [350, 342], [436, 296]);
  chain(ctx, [266, 462], [350, 476], [436, 424]);
  // senkrechtes Kettenstück am Pfosten, an dem beide hängen, mit dem Schloss
  chain(ctx, [262, 330], [258, 395], [262, 456]);
  letterPadlock(ctx, 268, 396);
}
function chain(ctx, a, mid, b) {
  // Kettenglieder entlang einer Kurve (quadratische Bezierkurve durch den Mittelpunkt)
  const cpx = 2 * mid[0] - (a[0] + b[0]) / 2, cpy = 2 * mid[1] - (a[1] + b[1]) / 2;
  const point = (t) => [
    (1 - t) ** 2 * a[0] + 2 * (1 - t) * t * cpx + t ** 2 * b[0],
    (1 - t) ** 2 * a[1] + 2 * (1 - t) * t * cpy + t ** 2 * b[1],
  ];
  const length = Math.hypot(b[0] - a[0], b[1] - a[1]) * 1.08;
  const n = Math.round(length / 7);
  for (let i = 0; i <= n; i++) {
    const [x, y] = point(i / n);
    const [x2, y2] = point(Math.min(1, (i + 1) / n));
    const angle = Math.atan2(y2 - y, x2 - x);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    const flat = i % 2 === 0;
    ctx.strokeStyle = '#1e1a16';
    ctx.lineWidth = flat ? 3.6 : 4.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 5, flat ? 3 : 0.9, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = flat ? '#9a958c' : '#6f6a62';
    ctx.lineWidth = flat ? 2 : 2.4;
    ctx.stroke();
    if (flat) {
      ctx.strokeStyle = 'rgba(255, 250, 235, 0.6)';
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      ctx.ellipse(0, 0, 5, 3, 0, Math.PI * 1.1, Math.PI * 1.6);
      ctx.stroke();
    }
    ctx.restore();
  }
}
function letterPadlock(ctx, x, y) {
  const random = seeded(77);
  ctx.save();
  ctx.translate(x, y);
  contactShadow(ctx, 3, 34, 14, 3, 0.35);
  // Bügel
  ctx.strokeStyle = '#2a2018';
  ctx.lineWidth = 5.5;
  ctx.beginPath();
  ctx.moveTo(-7, 6);
  ctx.lineTo(-7, -2);
  ctx.arc(0, -2, 7, Math.PI, 0);
  ctx.lineTo(7, 6);
  ctx.stroke();
  ctx.strokeStyle = '#b9b2a4';
  ctx.lineWidth = 3;
  ctx.stroke();
  // Körper aus Messing mit fünf Buchstabenrädchen
  rrect(ctx, -13, 4, 28, 30, 4);
  const g = ctx.createLinearGradient(-13, 4, 15, 34);
  g.addColorStop(0, '#e8c97c');
  g.addColorStop(0.5, '#b88a3a');
  g.addColorStop(1, '#6b4a1c');
  ctx.fillStyle = g;
  ctx.fill();
  ctx.strokeStyle = '#3a2610';
  ctx.lineWidth = 1.4;
  ctx.stroke();
  ctx.fillStyle = '#2a1d0c';
  rrect(ctx, -10, 13, 22, 11, 2);
  ctx.fill();
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = '#e9dcb8';
    ctx.fillRect(-9 + i * 4.2, 14.5, 3.4, 8);
    ctx.fillStyle = 'rgba(40, 30, 20, 0.8)';
    ctx.fillRect(-8.4 + i * 4.2, 17 + random() * 2, 2.2, 1.2);
  }
  ctx.restore();
}
