import { HAND, PRINT, SERIF, cachedLayer, fineGrain, glow, line, paper, paragraph, plank, roundedRect, screw, seeded, text } from './common.js';
import { drawDoll } from './dolls.js';
import { OUTLINE, PALE, TAU, WARM, drawButton, heading, ironPlate, small, stage } from './viewKit.js';
import {
  CANDLE_LIGHTS, COASTERS, COLUMN_CLUES, DISHES, FIELDS, HOLES, PLATFORM, PLATFORM_CLUES, ROW_CLUES, SHEETS, TESTS, TILES, WORDS,
  canCook, flagShows, knitState, lightsThrough, sheetHole,
} from '../wagon24Puzzles.js';

// Gezeichnetes für die sechs Fahrgäste in Tür 24: Kochplan, Strickmuster, letzter Bericht, Lochblätter,
// Warnfahne und Miras Bahnsteig. Regeln: ../wagon24Puzzles.js, Bedienung: ../wagon24Views.js.

const room = (n) => `assets/scenes/wagon-${String(n).padStart(2, '0')}/background.webp`;
const INKY = '#2b1a0c', RUST = '#a4381f';
const inside = (ctx, path) => { ctx.save(); path(); ctx.clip(); };

// ============================================================================================
//  Bruno: der Kochplan
// ============================================================================================
export const GRID = { x: 152, y: 116, field: 56, row: 96, h: 82 };
const TRAY_FIELD = 42;
const TRAY = [['goose', 'trout', 'cabbage', 'wine'], ['soup', 'omelette', 'dumplings', 'chestnuts', 'pudding', 'gravy']];
export const spikeSpot = { x: 1062, y: 438, w: 190, h: 206 };
const TINTS = { goose: '#c98a3c', cabbage: '#8a3a5c', soup: '#c9772f', dumplings: '#d9c48e', pudding: '#7a4a2a', trout: '#7f98a0', gravy: '#6b3f1e', chestnuts: '#8f5a30', omelette: '#e0b53c', wine: '#96242c' };

const trayPlace = {};
TRAY.forEach((row, r) => {
  let x = 40;
  for (const id of row) {
    trayPlace[id] = { x, y: 448 + r * 98, w: DISHES[id].fields * TRAY_FIELD, h: GRID.h };
    x += DISHES[id].fields * TRAY_FIELD + 12;
  }
});

// Wo liegt ein Zettel gerade? (Ablage, Flamme oder Spieß)
export function slipRect(plan, id) {
  const at = plan[id];
  if (at === 'spike') {
    const n = Object.keys(DISHES).filter((other) => plan[other] === 'spike').indexOf(id);
    return { x: spikeSpot.x + 14 + (n % 2) * 6, y: spikeSpot.y + 122 - n * 20, w: 156, h: 40 };
  }
  if (at) return { x: GRID.x + at.start * GRID.field, y: GRID.y + at.flame * GRID.row, w: DISHES[id].fields * GRID.field, h: GRID.h };
  return trayPlace[id];
}
// Über welchem Platz schwebt der Zettel? Ein Feld daneben rastet noch ein.
export function flameAt({ x, y }, id) {
  const flame = Math.round((y - GRID.y) / GRID.row), start = Math.round((x - GRID.x) / GRID.field), last = FIELDS - DISHES[id].fields;
  if (flame < 0 || flame > 2 || Math.abs(y - GRID.y - flame * GRID.row) > 47 || start < -1 || start > last + 1) return null;
  return { flame, start: Math.max(0, Math.min(last, start)) };
}
// In der Hand ist ein Zettel schon so breit wie auf der Flamme
export const heldWidth = (id) => DISHES[id].fields * GRID.field;
export const overSpike = ({ x, y }, id) => x + heldWidth(id) / 2 > spikeSpot.x - 40 && y + 40 > spikeSpot.y - 10;

export function drawMenu(ctx, state, hand) {
  stage(ctx, 'w24-menu', room(4), menuTable);
  const held = state.hand?.id;
  if (held) {
    const target = flameAt(hand, held);
    if (target) {
      const ok = canCook(state.plan, held, target.flame, target.start);
      ctx.fillStyle = ok ? 'rgba(255, 207, 107, 0.32)' : 'rgba(210, 60, 40, 0.3)';
      ctx.fillRect(GRID.x + target.start * GRID.field, GRID.y + target.flame * GRID.row, DISHES[held].fields * GRID.field, GRID.h);
    }
  }
  for (let i = 0; i < 3; i++) flame(ctx, 98, GRID.y + i * GRID.row + 44, state.time * 6 + i * 2, Object.values(state.plan).some((at) => at.flame === i));
  for (const id of Object.keys(DISHES)) if (id !== held) slip(ctx, id, slipRect(state.plan, id), { spiked: state.plan[id] === 'spike', wrong: state.wrong === id });
  if (held) slip(ctx, held, { ...hand, w: heldWidth(held), h: GRID.h }, { lifted: true });
}

function menuTable(ctx) {
  ironPlate(ctx, 36, 66, 806, 346, { tone: [46, 42, 40], seed: 24, rivets: 8 });
  heading(ctx, 'Das Festessen', 46);
  for (let f = 0; f < 3; f++) {
    const y = GRID.y + f * GRID.row;
    ctx.fillStyle = 'rgba(12, 8, 6, 0.72)';
    ctx.fillRect(GRID.x, y, FIELDS * GRID.field, GRID.h);
    for (let i = 0; i <= FIELDS; i++) {
      ctx.strokeStyle = i % 3 ? 'rgba(255, 230, 176, 0.13)' : 'rgba(255, 230, 176, 0.42)';
      ctx.lineWidth = i % 3 ? 1.5 : 2;
      line(ctx, GRID.x + i * GRID.field, y, GRID.x + i * GRID.field, y + GRID.h);
    }
  }
  ['22:47', '23:02', '23:17', '23:32', '23:47'].forEach((time, i) => text(ctx, time, GRID.x + i * 3 * GRID.field - (i === 4 ? 14 : 0), 107, { font: `bold 17px ${PRINT}`, color: i === 4 ? '#ffcf6b' : PALE, align: 'center' }));
  paper(ctx, 866, 66, 386, 346, { seed: 31, tone: [244, 234, 208] });
  text(ctx, 'In meiner Küche gilt:', 892, 106, { font: `bold 23px ${HAND}`, color: RUST });
  let y = 140;
  for (const rule of [
    'Soße: gleich nach der Gans, auf derselben Flamme. Sie braucht den Bratensaft.',
    'Pudding: ist vor allem anderen fertig. Er muss abkühlen.',
    'Maronen: höchstens 3 Felder vor dem Rotkohl fertig, aber nie nach ihm.',
    'Klöße und Glühwein: beide enden genau um 23:47.',
  ]) y = paragraph(ctx, '•  ' + rule, 892, y, 338, { font: `17px ${PRINT}`, color: INKY, lineHeight: 22 }) + 10;
  text(ctx, 'Ein Feld sind fünf Minuten.', 892, 396, { font: `15px ${PRINT}`, color: 'rgba(43, 26, 12, 0.7)' });
  // Zettelspieß: Holzfuß und Nagel
  const cx = spikeSpot.x + spikeSpot.w / 2;
  plank(ctx, spikeSpot.x + 20, spikeSpot.y + 164, spikeSpot.w - 40, 34, { seed: 9 });
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 9;
  line(ctx, cx, spikeSpot.y + 164, cx, spikeSpot.y + 16);
  ctx.strokeStyle = '#c8c2b8';
  ctx.lineWidth = 4;
  line(ctx, cx, spikeSpot.y + 164, cx, spikeSpot.y + 18);
  small(ctx, 'Abbestellt', cx, spikeSpot.y + 220, { size: 18 });
}

function flame(ctx, x, y, t, on) {
  roundedRect(ctx, x - 34, y + 12, 68, 12, 5);
  ctx.fillStyle = '#1a1412';
  ctx.fill();
  for (let i = -2; i <= 2; i++) {
    const h = (on ? 26 : 12) + Math.sin(t + i * 1.9) * 3;
    ctx.beginPath();
    ctx.moveTo(x + i * 12 - 6, y + 12);
    ctx.quadraticCurveTo(x + i * 12 - 5, y + 12 - h * 0.5, x + i * 12, y + 12 - h);
    ctx.quadraticCurveTo(x + i * 12 + 5, y + 12 - h * 0.5, x + i * 12 + 6, y + 12);
    ctx.fillStyle = on ? '#ffb040' : '#5a8fd8';
    ctx.fill();
  }
}

function slip(ctx, id, { x, y, w, h }, { lifted, spiked, wrong } = {}) {
  const { name, by, fields } = DISHES[id];
  ctx.save();
  if (spiked) {
    ctx.translate(x + w / 2, y + h / 2);
    ctx.rotate(-0.05);
    ctx.translate(-x - w / 2, -y - h / 2);
  }
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.fillRect(x + (lifted ? 9 : 3), y + (lifted ? 12 : 4), w, h);
  ctx.fillStyle = '#f3e7c8';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = TINTS[id];
  ctx.fillRect(x, y, w, 9);
  ctx.lineWidth = wrong ? 4 : 2.5;
  ctx.strokeStyle = wrong ? '#d2452c' : OUTLINE;
  ctx.strokeRect(x, y, w, h);
  text(ctx, name, x + 10, y + (spiked ? 29 : 35), { font: `bold ${w < 100 ? 16 : 20}px ${SERIF}`, color: INKY });
  if (spiked) text(ctx, by, x + w - 8, y + 29, { font: `14px ${PRINT}`, color: 'rgba(43, 26, 12, 0.75)', align: 'right' });
  else {
    text(ctx, w < 120 ? by : 'für ' + (by === 'Heizer' || by === 'Barkeeper' ? 'den ' + by : by.replace('Herr ', 'Herrn ')), x + 10, y + 56, { font: `14px ${PRINT}`, color: 'rgba(43, 26, 12, 0.8)' });
    for (let i = 0; i < fields; i++) {
      ctx.fillStyle = 'rgba(43, 26, 12, 0.55)';
      ctx.fillRect(x + 10 + i * 11, y + h - 15, 8, 7);
    }
  }
  ctx.restore();
}

// ============================================================================================
//  Oma Ilse: das Strickmuster
// ============================================================================================
const KNIT = { x: 456, y: 172, cell: 45 };
export const stitchSpots = Array.from({ length: 100 }, (_, i) => ({ id: i, x: KNIT.x + (i % 10) * KNIT.cell, y: KNIT.y + Math.floor(i / 10) * KNIT.cell, w: KNIT.cell, h: KNIT.cell, quiet: true }));
export const crossButton = { id: 'cross', x: 978, y: 540, w: 250, h: 52 };

export function drawKnit(ctx, state) {
  stage(ctx, 'w24-knit', room(5), knitTable);
  const { rowsRight, columnsRight } = knitState(state.red);
  const { x, y, cell } = KNIT;
  for (const i of state.red) ctx.drawImage(cachedLayer('w24-red', (c) => stitch(c, '#b9302a', '#7c1a18', '#e0665a'), cell, cell), x + (i % 10) * cell, y + Math.floor(i / 10) * cell, cell, cell);
  ctx.strokeStyle = 'rgba(90, 60, 34, 0.75)';
  ctx.lineWidth = 3;
  for (const i of state.crosses) {
    const cx = x + (i % 10 + 0.5) * cell, cy = y + (Math.floor(i / 10) + 0.5) * cell;
    line(ctx, cx - 7, cy - 7, cx + 7, cy + 7);
    line(ctx, cx + 7, cy - 7, cx - 7, cy + 7);
  }
  if (state.glow) {
    // Im fertigen Haus geht in den Fenstern das Licht an
    ctx.save();
    ctx.globalAlpha *= state.glow;
    for (const c of [2, 6]) {
      ctx.fillStyle = '#ffd873';
      ctx.fillRect(x + c * cell + 3, y + 5 * cell + 3, cell * 2 - 6, cell * 2 - 6);
      ctx.strokeStyle = '#7c1a18';
      ctx.lineWidth = 5;
      line(ctx, x + (c + 1) * cell, y + 5 * cell + 3, x + (c + 1) * cell, y + 7 * cell - 3);
      line(ctx, x + c * cell + 3, y + 6 * cell, x + (c + 2) * cell - 3, y + 6 * cell);
      glow(ctx, x + (c + 1) * cell, y + 6 * cell, 120, WARM, 0.5);
    }
    ctx.restore();
  }
  const clue = (value, cx, cy, right) => text(ctx, value, cx, cy, { font: `bold 22px ${PRINT}`, color: right ? 'rgba(255, 230, 176, 0.36)' : PALE, align: 'center' });
  ROW_CLUES.forEach((clues, r) => clues.forEach((value, k) => clue(value, x - 26 - (clues.length - 1 - k) * 28, y + r * cell + 31, rowsRight[r])));
  COLUMN_CLUES.forEach((clues, c) => clues.forEach((value, k) => clue(value, x + (c + 0.5) * cell, y - 16 - (clues.length - 1 - k) * 27, columnsRight[c])));
  if (!state.glow) drawButton(ctx, { ...crossButton, text: 'Leer ankreuzen: ' + (state.crossing ? 'an' : 'aus') }, state.crossing);
}

function stitch(ctx, wool, dark, light) {
  const c = KNIT.cell;
  ctx.fillStyle = dark;
  ctx.fillRect(0, 0, c, c);
  ctx.lineCap = 'round';
  for (const [w, color] of [[15, wool], [4, light]]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(c / 2 + s * 13, 7);
      ctx.quadraticCurveTo(c / 2 + s * 11, 24, c / 2 + s * 4, c - 8);
      ctx.stroke();
    }
  }
}

function knitTable(ctx) {
  heading(ctx, 'Das Strickmuster', 46);
  const { x, y, cell } = KNIT, size = cell * 10;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(x - 6, y + 6, size + 18, size + 14);
  const wool = cachedLayer('w24-cream', (c) => stitch(c, '#e2d3ae', '#b9a57c', '#f4ead0'), cell, cell);
  for (let i = 0; i < 100; i++) ctx.drawImage(wool, x + (i % 10) * cell, y + Math.floor(i / 10) * cell, cell, cell);
  for (let i = 0; i <= 10; i++) {
    ctx.strokeStyle = i % 5 ? 'rgba(80, 50, 26, 0.3)' : 'rgba(60, 34, 16, 0.75)';
    ctx.lineWidth = i % 5 ? 1.5 : 3;
    line(ctx, x + i * cell, y, x + i * cell, y + size);
    line(ctx, x, y + i * cell, x + size, y + i * cell);
  }
  paper(ctx, 40, 176, 300, 330, { seed: 12, tone: [244, 234, 208] });
  text(ctx, 'So geht das Muster', 66, 220, { font: `bold 22px ${HAND}`, color: RUST });
  let ty = 254;
  for (const rule of ['Jede Zahl: so viele rote Maschen direkt hintereinander.', '3 3 heißt: drei rote, mindestens eine helle, wieder drei rote.', 'Die Zahlen stehen in der richtigen Reihenfolge.']) ty = paragraph(ctx, rule, 66, ty, 252, { font: `18px ${PRINT}`, color: INKY, lineHeight: 24 }) + 12;
  // Wollknäuel mit zwei Nadeln
  ctx.save();
  ctx.translate(1100, 330);
  ctx.lineCap = 'round';
  for (const s of [-1, 1]) for (const [w, color] of [[13, OUTLINE], [7, '#c99a58']]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    line(ctx, s * -96, 92, s * 92, -128);
  }
  ctx.beginPath();
  ctx.arc(0, 0, 88, 0, TAU);
  ctx.fillStyle = '#b9302a';
  ctx.fill();
  ctx.save();
  ctx.clip();
  const random = seeded(8);
  for (let k = 0; k < 4; k++) for (let i = -9; i < 10; i++) {
    ctx.strokeStyle = ['#8f1f1d', '#d2524a', '#a52824', '#7c1a18'][Math.floor(random() * 4)];
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.ellipse(0, 0, 92, Math.abs(i) * 10 + 4, k * 0.8, i < 0 ? 0 : Math.PI, i < 0 ? Math.PI : TAU);
    ctx.stroke();
  }
  ctx.restore();
  ctx.lineWidth = 5;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  ctx.restore();
}

// ============================================================================================
//  Der Barkeeper: der letzte Bericht
// ============================================================================================
const SENTENCES = [
  'Ticks Gesicht wurde älter, weil der Ausgang ihm seine verlorenen # zurückgab.',
  'Im Zug verlor er sie durch das # .',
  'Der Siebzehnjährige ist ein # des Schaffners und kein eigenständiger Fahrgast.',
  'Hinter dem Tunnel gilt für beide immer dieselbe # , egal in welcher Runde sie hinausgehen.',
  'Wenn beide gleichzeitig die Schleife verlassen, könnte aus ihnen wieder ein # werden.',
];
const REPORT_FONT = `20px ${SERIF}`;
const GAP_W = 146;
let laid = null;
// Text mit Lücken setzen: { words: [[Wort, x, y]], gaps: [{x, y, w, h}] }
function layReport() {
  if (laid) return laid;
  const ctx = document.createElement('canvas').getContext('2d');
  ctx.font = REPORT_FONT;
  const words = [], gaps = [];
  SENTENCES.forEach((sentence, i) => {
    let x = 146, y = 128 + i * 84;
    for (const part of sentence.split(' ')) {
      const w = part === '#' ? GAP_W : ctx.measureText(part).width;
      if (x + w > 762) { x = 146; y += 36; }
      if (part === '#') gaps.push({ x, y: y - 25, w, h: 34 });
      else words.push([part, /^[,.]/.test(part) ? x - 3 : x, y]);
      x += w + 6;
    }
  });
  return (laid = { words, gaps });
}
export const gapRect = (i) => layReport().gaps[i];
export const seatRect = (i) => ({ x: 62, y: 104 + i * 84, w: 68, h: 68 });
export const wordHome = (word) => { const i = WORDS.indexOf(word); return { x: 40 + (i % 6) * 202, y: 562 + Math.floor(i / 6) * 56, w: 190, h: 44 }; };
export const coasterHome = (id) => { const i = Object.keys(COASTERS).indexOf(id); return { x: [814, 964, 1114, 889, 1039][i], y: i < 3 ? 78 : 222, w: 132, h: 132 }; };
export const readButton = { id: 'read', x: 846, y: 486, w: 370, h: 50, text: 'Bericht vorlesen' };

export function drawReport(ctx, state, hand) {
  stage(ctx, 'w24-report', room(7), reportTable);
  const held = state.hand?.id;
  state.gaps.forEach((gap, i) => {
    const seat = seatRect(i), box = gapRect(i), fixed = state.fixed[i];
    if (gap.word && held !== gap.word) {
      if (!fixed) wordCard(ctx, gap.word, box, { wrong: state.wrong?.[i]?.word });
      else text(ctx, gap.word, box.x + box.w / 2, box.y + 25, { font: `bold 22px ${HAND}`, color: '#27408f', align: 'center' });
    }
    if (gap.coaster && held !== gap.coaster) coaster(ctx, gap.coaster, seat, { wrong: !fixed && state.wrong?.[i]?.coaster });
  });
  for (const word of WORDS) if (word !== held && !state.gaps.some((gap) => gap.word === word)) wordCard(ctx, word, wordHome(word));
  for (const id of Object.keys(COASTERS)) if (id !== held && !state.gaps.some((gap) => gap.coaster === id)) coaster(ctx, id, coasterHome(id));
  const { title, note } = COASTERS[state.reading] ?? { title: 'Fünf Bierdeckel', note: 'Zu jeder Lücke gehören ein Wort und der Deckel, der es belegt.' };
  text(ctx, title, 842, 396, { font: `bold 20px ${SERIF}`, color: RUST });
  paragraph(ctx, note, 842, 422, 384, { font: `17px ${PRINT}`, color: INKY, lineHeight: 22 });
  drawButton(ctx, readButton, state.gaps.every((gap) => gap.word && gap.coaster));
  if (!held) return;
  if (COASTERS[held]) coaster(ctx, held, { ...hand, w: 132, h: 132 }, { lifted: true });
  else wordCard(ctx, held, { ...wordHome(held), ...hand }, { lifted: true });
}

function reportTable(ctx) {
  heading(ctx, 'Der letzte Fall', 46);
  paper(ctx, 40, 66, 744, 478, { seed: 17, tone: [243, 233, 206] });
  const { words, gaps } = layReport();
  for (const [word, x, y] of words) text(ctx, word, x, y, { font: REPORT_FONT, color: INKY });
  gaps.forEach(({ x, y, w, h }, i) => {
    ctx.fillStyle = 'rgba(150, 110, 60, 0.16)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(43, 26, 12, 0.65)';
    ctx.lineWidth = 2;
    line(ctx, x, y + h, x + w, y + h);
    const seat = seatRect(i);
    ctx.setLineDash([5, 5]);
    ctx.beginPath();
    ctx.arc(seat.x + 34, seat.y + 34, 33, 0, TAU);
    ctx.stroke();
    ctx.setLineDash([]);
  });
  paper(ctx, 820, 366, 430, 108, { seed: 6, tone: [238, 226, 196], curl: false });
}

function wordCard(ctx, word, { x, y, w, h }, { lifted, wrong } = {}) {
  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  ctx.fillRect(x + (lifted ? 7 : 3), y + (lifted ? 10 : 4), w, h);
  ctx.fillStyle = wrong ? '#f0c3ab' : '#fbf3dc';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = wrong ? '#c23a22' : OUTLINE;
  ctx.lineWidth = wrong ? 3 : 2;
  ctx.strokeRect(x, y, w, h);
  text(ctx, word, x + w / 2, y + h / 2 + 7, { font: `bold ${w < 160 ? 18 : 21}px ${HAND}`, color: '#27408f', align: 'center' });
}

function coaster(ctx, id, { x, y, w }, { lifted, wrong } = {}) {
  const r = w / 2;
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.beginPath();
  ctx.arc(x + r + (lifted ? 8 : 3), y + r + (lifted ? 12 : 4), r - 1, 0, TAU);
  ctx.fill();
  ctx.drawImage(cachedLayer('w24-coaster-' + id, (c) => paintCoaster(c, id), 132, 132), x, y, w, w);
  if (!wrong) return;
  ctx.strokeStyle = '#c23a22';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x + r, y + r, r - 2, 0, TAU);
  ctx.stroke();
}

const DECK = {
  clock(c) {
    c.beginPath(); c.arc(-26, 2, 18, 0, TAU); c.stroke();
    line(c, -26, 2, -26, -10); line(c, -26, 2, -35, -3);
    line(c, -4, 2, 8, 2); line(c, 3, -4, 9, 2); line(c, 3, 8, 9, 2);
    c.beginPath(); c.arc(28, -4, 13, 0, TAU); c.stroke();
    c.beginPath(); c.moveTo(18, 0); c.quadraticCurveTo(28, 32, 38, 0); c.stroke(); // jetzt mit Bart
    line(c, 23, 9, 27, 18); line(c, 33, 9, 29, 18);
  },
  halves(c) {
    for (const s of [-1, 1]) {
      c.beginPath(); c.arc(s * 5, -22, 11, s > 0 ? -Math.PI / 2 : Math.PI / 2, s > 0 ? Math.PI / 2 : Math.PI * 1.5); c.closePath(); c.stroke();
      c.beginPath(); c.moveTo(s * 5, -8); c.quadraticCurveTo(s * 26, -4, s * 24, 32); c.lineTo(s * 5, 32); c.closePath(); c.stroke();
    }
    text(c, '?', 38, 4, { font: `bold 30px ${SERIF}`, color: RUST, align: 'center' });
  },
  station(c) {
    c.beginPath(); c.moveTo(-34, -6); c.lineTo(0, -30); c.lineTo(34, -6); c.closePath(); c.stroke();
    c.strokeRect(-28, -6, 56, 14);
    for (const [x, y, a] of [[-18, 24, -0.12], [22, 28, 0.1]]) {
      c.save(); c.translate(x, y); c.rotate(a); c.strokeStyle = RUST; c.strokeRect(-20, -9, 40, 18);
      text(c, '23:47', 0, 5, { font: `bold 13px ${PRINT}`, color: RUST, align: 'center' }); c.restore();
    }
  },
  page(c) {
    for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, -20); c.quadraticCurveTo(s * 20, -30, s * 38, -20); c.lineTo(s * 38, 24); c.quadraticCurveTo(s * 20, 14, 0, 24); c.closePath(); c.stroke(); }
    for (let i = 0; i < 4; i++) { c.globalAlpha = 0.85 - i * 0.24; line(c, -30, -10 + i * 9, -8, -10 + i * 9); }
  },
  faces(c) {
    for (const s of [-1, 1]) { c.beginPath(); c.arc(s * 19, -10, 15, 0, TAU); c.stroke(); c.beginPath(); c.arc(s * 19, 36, 24, Math.PI * 1.12, Math.PI * 1.88); c.stroke(); for (const e of [-5, 5]) { c.beginPath(); c.arc(s * 19 + e, -12, 1.6, 0, TAU); c.stroke(); } }
    c.lineWidth = 5; c.beginPath(); c.moveTo(10, -4); c.quadraticCurveTo(19, -10, 28, -4); c.stroke(); // nur einer trägt Schnurrbart
  },
};
function paintCoaster(ctx, id) {
  ctx.translate(66, 66);
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.arc(0, 0, 63, 0, TAU);
  ctx.fillStyle = '#e8d6ac';
  ctx.fill();
  inside(ctx, () => { ctx.beginPath(); ctx.arc(0, 0, 63, 0, TAU); });
  fineGrain(ctx, -64, -64, 128, 128, { seed: id.length * 7, count: 0.02, dark: 0.12 });
  ctx.restore();
  ctx.lineWidth = 4;
  ctx.strokeStyle = OUTLINE;
  ctx.beginPath();
  ctx.arc(0, 0, 63, 0, TAU);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(150, 60, 36, 0.7)';
  ctx.beginPath();
  ctx.arc(0, 0, 55, 0, TAU);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#3a2616';
  DECK[id](ctx);
}

// ============================================================================================
//  Herr Moll: die Lochblätter
// ============================================================================================
const DESK = { x: 336, y: 96, cell: 57 };
export const sheetSpots = [0, 1, 2].flatMap((k) => {
  const y = 96 + k * 176;
  return [
    { id: 'on' + k, x: 888, y, w: 140, h: 140, k, label: 'auflegen / wegnehmen' },
    { id: 'turn' + k, x: 1050, y: y + 14, w: 176, h: 50, k, text: 'drehen' },
    { id: 'flip' + k, x: 1050, y: y + 78, w: 176, h: 50, k, text: 'wenden' },
  ];
});
const lying = (sheets) => sheets.map((sheet) => (sheet.on ? sheet : null));

export function drawSheets(ctx, state) {
  stage(ctx, 'w24-desk', room(12), deskTable, 0.3);
  const { x, y, cell } = DESK;
  const lit = lightsThrough(lying(state.sheets));
  const top = [...state.sheets.keys()].filter((k) => state.sheets[k].on).at(-1) ?? -1;
  const back = top >= 0 && state.sheets[top].flip;
  ctx.globalAlpha = 1;
  ctx.drawImage(cachedLayer('w24-notes' + (back ? '-back' : ''), (c) => notePaper(c, back), 513, 513), x, y, 513, 513);
  ctx.fillStyle = `rgba(24, 12, 6, ${0.42 + 0.34 * (state.glow ?? 0)})`; // die Lampe steht dahinter, vorne ist es dunkel
  ctx.fillRect(x, y, 513, 513);
  const shine = cachedLayer('w24-shine', lightSpot, 120, 120);
  const flicker = 1 + Math.sin(state.time * 9) * 0.04 + Math.sin(state.time * 23) * 0.02;
  for (const on of [false, true]) { // alle Löcher einer Farbe in einem Zug malen
    ctx.beginPath();
    for (let i = 0; i < HOLES * HOLES; i++) {
      const hole = top < 0 ? SHEETS[0][i] : sheetHole(SHEETS[top + 1], state.sheets[top], i);
      if (!hole || Boolean(lit[i]) !== on) continue;
      const cx = x + (i % HOLES + 0.5) * cell, cy = y + (Math.floor(i / HOLES) + 0.5) * cell;
      ctx.moveTo(cx + 15, cy);
      ctx.arc(cx, cy, 15, 0, TAU);
    }
    ctx.fillStyle = on ? '#fff3c0' : '#4a3520';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = 'rgba(60, 36, 16, 0.6)';
    ctx.stroke();
  }
  ctx.globalCompositeOperation = 'lighter';
  lit.forEach((on, i) => { if (on) ctx.drawImage(shine, x + (i % HOLES + 0.5) * cell - 60 * flicker, y + (Math.floor(i / HOLES) + 0.5) * cell - 60 * flicker, 120 * flicker, 120 * flicker); });
  ctx.globalCompositeOperation = 'source-over';
  if (state.glow) glow(ctx, x + 256, y + 100, 330, WARM, 0.55 * state.glow * flicker);
  const count = lit.filter(Boolean).length;
  text(ctx, String(count), 170, 236, { font: `bold 74px ${SERIF}`, color: '#ffcf6b', align: 'center' });
  small(ctx, 'Lichter kommen durch', 170, 270, { size: 18 });
  state.sheets.forEach((sheet, k) => {
    const spot = sheetSpots[k * 3];
    ctx.save();
    ctx.globalAlpha *= sheet.on ? 1 : 0.5;
    ctx.drawImage(cachedLayer(`w24-mini-${k}-${sheet.turn}-${sheet.flip ? 1 : 0}`, (c) => smallSheet(c, k, { ...sheet }, spot), spot.w, spot.h), spot.x, spot.y, spot.w, spot.h);
    ctx.restore();
    ctx.lineWidth = sheet.on ? 4 : 2;
    ctx.strokeStyle = sheet.on ? '#ffcf6b' : 'rgba(255, 230, 176, 0.4)';
    ctx.strokeRect(spot.x, spot.y, spot.w, spot.h);
    small(ctx, sheet.on ? 'liegt auf' : 'liegt daneben', spot.x + 70, spot.y + 160, { size: 15, color: sheet.on ? '#ffcf6b' : 'rgba(255, 235, 200, 0.6)' });
    if (!state.glow) for (const button of sheetSpots.slice(k * 3 + 1, k * 3 + 3)) drawButton(ctx, button);
  });
}

function smallSheet(ctx, k, sheet, { w, h }) {
  ctx.drawImage(cachedLayer('w24-notes' + (sheet.flip ? '-back' : ''), (c) => notePaper(c, sheet.flip), 513, 513), 0, 0, w, h);
  ctx.fillStyle = '#2a1a10';
  for (let i = 0; i < HOLES * HOLES; i++) if (sheetHole(SHEETS[k + 1], sheet, i)) ctx.fillRect(7 + (i % HOLES) * 14.2, 7 + Math.floor(i / HOLES) * 14.2, 11, 11);
}

function lightSpot(ctx) {
  const g = ctx.createRadialGradient(60, 60, 4, 60, 60, 58);
  g.addColorStop(0, 'rgba(255, 214, 130, 0.5)');
  g.addColorStop(0.35, 'rgba(255, 170, 70, 0.2)');
  g.addColorStop(1, 'rgba(255, 150, 50, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 120, 120);
}

function notePaper(ctx, back) {
  ctx.fillStyle = back ? '#cdb98d' : '#e9dcb8';
  ctx.fillRect(0, 0, 513, 513);
  fineGrain(ctx, 0, 0, 513, 513, { seed: back ? 5 : 3, count: 0.01, dark: 0.1 });
  if (!back) {
    ctx.strokeStyle = 'rgba(70, 44, 20, 0.24)';
    ctx.lineWidth = 1.5;
    for (let s = 0; s < 5; s++) for (let k = 0; k < 5; k++) line(ctx, 10, 28 + s * 102 + k * 11, 503, 28 + s * 102 + k * 11);
  }
  ctx.lineWidth = 4;
  ctx.strokeStyle = OUTLINE;
  ctx.strokeRect(2, 2, 509, 509);
}

function deskTable(ctx) {
  heading(ctx, 'Das letzte Blatt', 46);
  plank(ctx, DESK.x - 26, DESK.y - 22, 565, 557, { tone: [66, 36, 22], seed: 14 });
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 4;
  ctx.strokeRect(DESK.x - 26, DESK.y - 22, 565, 557);
  plank(ctx, DESK.x - 44, DESK.y + 520, 601, 30, { tone: [96, 52, 30], seed: 4 });
  ctx.strokeRect(DESK.x - 44, DESK.y + 520, 601, 30);
  paper(ctx, 40, 316, 262, 236, { seed: 22, tone: [240, 228, 198] });
  text(ctx, 'Hinten steht, klein:', 62, 358, { font: `bold 18px ${PRINT}`, color: RUST });
  paragraph(ctx, `„Alle vier zusammen gestanzt. Bleiben ${CANDLE_LIGHTS} Lichter, liegt jedes richtig.“`, 62, 390, 222, { font: `21px ${HAND}`, color: INKY, lineHeight: 29 });
}

// ============================================================================================
//  Der Heizer: die Warnfahne
// ============================================================================================
const GLASS = [{ x: 128, y: 172 }, { x: 128, y: 302 }, { x: 128, y: 432 }];
export const socketSpots = [
  { id: 'x', x: 300, y: 196, w: 200, h: 82 }, { id: 'y', x: 300, y: 326, w: 200, h: 82 }, { id: 'z', x: 590, y: 261, w: 200, h: 82 },
];
export const tileHomes = Object.keys(TILES).map((id, i) => ({ id, x: 1040, y: 98 + i * 102, w: 200, h: 82 }));
export const testSpots = TESTS.map((_, i) => ({ id: 'test' + i, i, x: 40 + i * 124, y: 556, w: 112, h: 82, label: 'Testbild' }));
export const runButton = { id: 'run', x: 1050, y: 566, w: 190, h: 62, text: 'Alles prüfen' };

export function drawFlag(ctx, state, hand) {
  stage(ctx, 'w24-flag', room(21), flagTable);
  const test = TESTS[state.test], shows = flagShows(state.slots, test), held = state.hand?.id;
  const [x, y, z] = socketSpots;
  const wire = (points, on) => {
    ctx.lineJoin = 'round';
    for (const [w, color] of [[11, OUTLINE], [5, on ? '#ffcf5a' : '#5b4a3a']]) {
      ctx.lineWidth = w;
      ctx.strokeStyle = color;
      ctx.beginPath();
      points.forEach(([px, py], i) => (i ? ctx.lineTo(px, py) : ctx.moveTo(px, py)));
      ctx.stroke();
    }
  };
  wire([[176, 172], [230, 172], [230, x.y + 24], [x.x, x.y + 24]], test[0]);
  wire([[176, 302], [256, 302], [256, x.y + 58], [x.x, x.y + 58]], test[1]);
  wire([[256, 302], [256, y.y + 24], [y.x, y.y + 24]], test[1]);
  wire([[176, 432], [230, 432], [230, y.y + 58], [y.x, y.y + 58]], test[2]);
  wire([[x.x + 200, x.y + 41], [545, x.y + 41], [545, z.y + 24], [z.x, z.y + 24]], shows.x);
  wire([[y.x + 200, y.y + 41], [545, y.y + 41], [545, z.y + 58], [z.x, z.y + 58]], shows.y);
  wire([[z.x + 200, z.y + 41], [858, z.y + 41]], shows.z);
  GLASS.forEach((g, i) => lampGlass(ctx, g.x, g.y, 44, test[i], 'ABC'[i]));
  for (const spot of socketSpots) {
    const id = state.slots[spot.id];
    roundedRect(ctx, spot.x, spot.y, spot.w, spot.h, 10);
    ctx.fillStyle = '#17110e';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
    if (id) tile(ctx, id, spot);
    else text(ctx, spot.id.toUpperCase(), spot.x + 100, spot.y + 54, { font: `bold 34px ${SERIF}`, color: 'rgba(255, 230, 176, 0.35)', align: 'center' });
  }
  for (const home of tileHomes) tile(ctx, home.id, home);
  // Fahne: der Mast steht, das Tuch geht hoch oder runter
  const up = state.flag;
  const fy = 372 - up * 176;
  ctx.fillStyle = '#c23a22';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(884, fy);
  for (let i = 1; i <= 6; i++) ctx.lineTo(884 + i * 16, fy + Math.sin(state.time * 5 + i) * 4 * up + i);
  for (let i = 6; i >= 0; i--) ctx.lineTo(884 + i * 16, fy + 62 + Math.sin(state.time * 5 + i) * 4 * up - i);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  TESTS.forEach((lamps, i) => {
    const spot = testSpots[i], mark = state.marks[i];
    roundedRect(ctx, spot.x, spot.y, spot.w, spot.h, 9);
    ctx.fillStyle = i === state.test ? '#f7e8bf' : '#cdbb92';
    ctx.fill();
    ctx.lineWidth = i === state.test ? 5 : 2.5;
    ctx.strokeStyle = i === state.test ? '#ffcf6b' : OUTLINE;
    ctx.stroke();
    lamps.forEach((on, k) => {
      ctx.beginPath();
      ctx.arc(spot.x + 24 + k * 32, spot.y + 28, 11, 0, TAU);
      ctx.fillStyle = on ? '#ffc23a' : '#3b3028';
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = OUTLINE;
      ctx.stroke();
    });
    if (mark !== undefined) text(ctx, mark ? 'stimmt' : 'falsch', spot.x + spot.w / 2, spot.y + 66, { font: `bold 17px ${PRINT}`, color: mark ? '#2f6b34' : '#b3261e', align: 'center' });
  });
  drawButton(ctx, runButton, Object.keys(state.slots).length === 3);
  if (held) tile(ctx, held, { ...hand, w: 200, h: 82 }, true);
}

function flagTable(ctx) {
  heading(ctx, 'Die Warnfahne', 46);
  ironPlate(ctx, 40, 66, 962, 454, { tone: [62, 48, 40], seed: 33, rivets: 9 });
  small(ctx, 'Die Fahne soll nur hoch, wenn A, B und C sich nicht einig sind.', 520, 122, { size: 21, color: PALE });
  small(ctx, 'Plättchen', 1140, 86, { size: 18 });
  small(ctx, 'Alle gleich, hell oder dunkel: Fahne unten.', 520, 486, { size: 18, color: 'rgba(255, 235, 200, 0.7)' });
  // Mast
  ctx.lineCap = 'round';
  for (const [w, color] of [[15, OUTLINE], [8, '#b98a4a']]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    line(ctx, 878, 448, 878, 176);
  }
}

function lampGlass(ctx, x, y, r, on, name) {
  if (on) glow(ctx, x, y, r * 2.4, '255, 200, 90', 0.55);
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = '#8a6a36';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  const g = ctx.createRadialGradient(x - 8, y - 10, 3, x, y, r - 8);
  g.addColorStop(0, on ? '#fffbe0' : '#5a4f48');
  g.addColorStop(1, on ? '#f0a02c' : '#201916');
  ctx.beginPath();
  ctx.arc(x, y, r - 9, 0, TAU);
  ctx.fillStyle = g;
  ctx.fill();
  ctx.stroke();
  text(ctx, name, x, y + 10, { font: `bold 28px ${SERIF}`, color: on ? '#4a2a08' : 'rgba(255, 230, 176, 0.75)', align: 'center' });
}

const PIPS = { both: [[1, 1]], any: [[1, 0], [0, 1], [1, 1]], one: [[1, 0], [0, 1]], same: [[1, 1], [0, 0]] };
function tile(ctx, id, { x, y, w, h }, lifted) {
  roundedRect(ctx, x + (lifted ? 8 : 2), y + (lifted ? 11 : 4), w, h, 10);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.fill();
  ctx.drawImage(cachedLayer('w24-tile-' + id, (c) => {
    const brass = c.createLinearGradient(0, 0, 60, 82);
    brass.addColorStop(0, '#f0cf82');
    brass.addColorStop(1, '#a9762f');
    roundedRect(c, 2, 2, 196, 78, 9);
    c.fillStyle = brass;
    c.fill();
    c.lineWidth = 4;
    c.strokeStyle = OUTLINE;
    c.stroke();
    text(c, TILES[id].name, 100, 33, { font: `bold 17px ${PRINT}`, color: INKY, align: 'center' });
    const groups = PIPS[id];
    groups.forEach((pair, g) => pair.forEach((on, k) => {
      c.beginPath();
      c.arc(100 + (g - (groups.length - 1) / 2) * 56 + (k ? 11 : -11), 56, 9, 0, TAU);
      c.fillStyle = on ? '#fff0b0' : '#3b3028';
      c.fill();
      c.lineWidth = 2;
      c.stroke();
    }));
    for (const sx of [12, 188]) screw(c, sx, 68, 4);
  }, 200, 82), x, y, w, h);
}

// ============================================================================================
//  Mira: der Bahnsteig
// ============================================================================================
export const PEOPLE_NAMES = { mama: 'Mama', k: 'Herr K.', mira: 'Mira', ilse: 'Oma Ilse', bruno: 'Bruno', moll: 'Herr Moll', papa: 'Papa' };
export const DOLLS = ['moll', 'mira', 'papa', 'ilse', 'k', 'mama', 'bruno'];
const DOLL = 148;
export const placePoint = (place) => (place === 'train' ? { x: 270, y: 418 } : { x: 462 + place * 134, y: 446 });
const trayPoint = (who) => ({ x: 270 + DOLLS.indexOf(who) * 124, y: 654 });
export const dollPoint = (places, who) => (places[who] === undefined ? trayPoint(who) : placePoint(places[who]));
export const dollRect = (places, who) => { const { x, y } = dollPoint(places, who); return { id: who, x: x - 46, y: y - DOLL + 8, w: 92, h: DOLL, label: PEOPLE_NAMES[who], quiet: true }; };
export function placeAt({ x, y }) {
  const foot = { x: x + 46, y: y + DOLL - 8 };
  return ['train', 0, 1, 2, 3, 4, 5].find((place) => { const p = placePoint(place); return Math.abs(p.x - foot.x) < 66 && Math.abs(p.y - foot.y) < 100; });
}

export function drawPlatform(ctx, state, hand) {
  stage(ctx, 'w24-platform', room(15), platformTable);
  const held = state.hand?.id;
  if (held) {
    const place = placeAt(hand);
    if (place !== undefined) { const p = placePoint(place); glow(ctx, p.x, p.y - 20, 74, WARM, 0.5); }
  }
  for (const who of DOLLS) {
    if (who === held) continue;
    const { x, y } = dollPoint(state.places, who);
    if (state.places[who] === 'train') continue;
    drawDoll(ctx, who, x, y, { size: DOLL });
  }
  const rider = DOLLS.find((who) => state.places[who] === 'train' && who !== held);
  ctx.save();
  ctx.translate(state.train ?? 0, 0);
  toyCoach(ctx, rider);
  ctx.restore();
  if (held) drawDoll(ctx, held, hand.x + 46, hand.y + DOLL - 8, { size: DOLL * 1.08, tilt: Math.sin(state.time * 6) * 0.05 });
}

function platformTable(ctx) {
  heading(ctx, 'Der Bahnsteig', 46);
  paper(ctx, 300, 66, 800, 196, { seed: 15, tone: [246, 238, 216] });
  PLATFORM_CLUES.forEach(({ say }, i) => text(ctx, '„' + say + '“', 336, 108 + i * 41, { font: `21px ${HAND}`, color: ['#a4381f', '#27408f', '#2f6b34', '#7a3a7a'][i] }));
  // Bahnsteigkante aus Holz, sechs runde Plätze, vorne ist da, wo der Zug hält
  plank(ctx, 386, 408, 836, 74, { tone: [150, 96, 52], seed: 7 });
  plank(ctx, 386, 482, 836, 22, { tone: [104, 62, 32], seed: 8 });
  ctx.lineWidth = 4;
  ctx.strokeStyle = OUTLINE;
  ctx.strokeRect(386, 408, 836, 96);
  for (let i = 0; i < PLATFORM.length; i++) {
    const { x, y } = placePoint(i);
    ctx.beginPath();
    ctx.ellipse(x, y - 6, 48, 14, 0, 0, TAU);
    ctx.fillStyle = 'rgba(50, 26, 12, 0.5)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  text(ctx, 'vorne', 440, 499, { font: `bold 17px ${PRINT}`, color: PALE, align: 'center' });
  text(ctx, 'hinten', 1160, 499, { font: `bold 17px ${PRINT}`, color: PALE, align: 'center' });
  plank(ctx, 196, 632, 888, 34, { tone: [92, 56, 30], seed: 3 });
  ctx.strokeRect(196, 632, 888, 34);
  // Schienen
  for (let i = 0; i < 9; i++) { ctx.fillStyle = '#4a2c16'; ctx.fillRect(18 + i * 42, 470, 24, 16); }
  ctx.strokeStyle = '#b8b0a4';
  ctx.lineWidth = 6;
  line(ctx, 0, 468, 384, 468);
}

// Der Spielzeugwagen: ein Abteil mit offener Tür, darin ist Platz für einen
function toyCoach(ctx, rider) {
  ctx.save();
  ctx.lineWidth = 5;
  ctx.strokeStyle = OUTLINE;
  roundedRect(ctx, 26, 272, 338, 172, 16);
  ctx.fillStyle = '#a2332a';
  ctx.fill();
  ctx.stroke();
  roundedRect(ctx, 14, 252, 362, 30, 13);
  ctx.fillStyle = '#e0b04a';
  ctx.fill();
  ctx.stroke();
  for (const x of [52, 126]) {
    roundedRect(ctx, x, 304, 58, 62, 9);
    ctx.fillStyle = '#ffd98a';
    ctx.fill();
    ctx.stroke();
  }
  roundedRect(ctx, 212, 292, 116, 146, 10);
  ctx.fillStyle = '#3a1c14';
  ctx.fill();
  ctx.save();
  ctx.clip();
  glow(ctx, 270, 330, 100, WARM, 0.5);
  if (rider) drawDoll(ctx, rider, 270, 442, { size: DOLL });
  ctx.restore();
  roundedRect(ctx, 212, 292, 116, 146, 10);
  ctx.stroke();
  for (const x of [84, 306]) {
    ctx.beginPath();
    ctx.arc(x, 448, 23, 0, TAU);
    ctx.fillStyle = '#e0b04a';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, 448, 6, 0, TAU);
    ctx.fillStyle = OUTLINE;
    ctx.fill();
  }
  ctx.restore();
}
