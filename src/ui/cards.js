import { MORSE_DIGITS } from '../effects/morse.js';
import { drawSymbol } from './symbols.js';
import { roundedRect, wrapText } from './text.js';

// Gezeichnete Blätter, die Joseph in die Hand nimmt: die Signaltafel der Ringbahn (auch das Bild
// für das Papierpuzzle), eine Seite aus dem Rätselheft und seine Detektivakte.
//
// Anzeigen als Karte (siehe overlay.js):
//   await story.card({ draw: (ctx) => drawSignalCard(ctx) });

const PRINT = '"Trebuchet MS", "Avenir Next", "Segoe UI", system-ui, sans-serif';
const TYPEWRITER = '"Courier New", "Courier", monospace';
const HAND = '"Noteworthy", "Bradley Hand", "Segoe Print", "Comic Sans MS", cursive';
const INK = '#2b2118';
const BLUE_INK = '#27408f';
const RED_PENCIL = '#b3261e';

// ============================================================================================
//  Signaltafel der Ringbahn (600 × 420) – das Blatt, das zerrissen im Abteil herumliegt
// ============================================================================================
export const SHEET = { width: 600, height: 420 };

// Zeichnet das ganze Blatt mit der linken oberen Ecke bei (0, 0).
export function drawSignalSheet(ctx) {
  const { width, height } = SHEET;
  // Papier: vergilbt, fleckig, mit Knicken
  const paper = ctx.createLinearGradient(0, 0, width, height);
  paper.addColorStop(0, '#efe3c2');
  paper.addColorStop(0.55, '#e6d5a9');
  paper.addColorStop(1, '#d8c391');
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, width, height);
  for (const [x, y, r, a] of [[90, 330, 70, 0.1], [470, 80, 90, 0.07], [330, 250, 50, 0.06], [560, 390, 60, 0.12]]) {
    const stain = ctx.createRadialGradient(x, y, 0, x, y, r);
    stain.addColorStop(0, `rgba(120, 80, 30, ${a})`);
    stain.addColorStop(1, 'rgba(120, 80, 30, 0)');
    ctx.fillStyle = stain;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  ctx.strokeStyle = 'rgba(90, 60, 25, 0.16)';
  ctx.lineWidth = 1.5;
  line(ctx, 300, 0, 304, height);
  line(ctx, 0, 212, width, 208);

  // Kopf
  ctx.fillStyle = INK;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.font = `bold 34px ${PRINT}`;
  ctx.fillText('RINGBAHN', 26, 50);
  ctx.font = `15px ${PRINT}`;
  ctx.fillText('Streckenplan  ·  Fahrplan  ·  Lichtsignale', 214, 48);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 3;
  line(ctx, 26, 62, width - 26, 62);
  ctx.lineWidth = 1;
  line(ctx, 26, 67, width - 26, 67);

  drawRouteMap(ctx, 148, 196, 86);
  drawTimetable(ctx, 16, 354);
  drawSignalTable(ctx, 300, 88, 280, 250);

  // Handschrift (blaue Tinte)
  ctx.fillStyle = BLUE_INK;
  ctx.strokeStyle = BLUE_INK;
  ctx.font = `21px ${HAND}`;
  ctx.save();
  ctx.translate(318, 388);
  ctx.rotate(-0.04);
  ctx.fillText('Der Turm sendet eine Zahl!', 0, 0);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(236, -8);
  ctx.quadraticCurveTo(258, -18, 250, -34);
  ctx.moveTo(243, -27);
  ctx.lineTo(250, -34);
  ctx.lineTo(258, -28);
  ctx.stroke();
  ctx.restore();
}

// Die Strecke von oben: ein Kreis. In der Mitte der Turm, unten der Tunnel, ringsum Laternen.
function drawRouteMap(ctx, cx, cy, radius) {
  ctx.save();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  for (const r of [radius - 4, radius + 4]) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 56; i++) { // Schwellen
    const a = (i / 56) * Math.PI * 2;
    line(ctx, cx + Math.cos(a) * (radius - 8), cy + Math.sin(a) * (radius - 8), cx + Math.cos(a) * (radius + 8), cy + Math.sin(a) * (radius + 8));
  }
  // Tunnel unten: ein Stück der Strecke ist überdacht
  ctx.fillStyle = '#e6d5a9';
  ctx.beginPath();
  ctx.arc(cx, cy, radius, Math.PI * 0.39, Math.PI * 0.61);
  ctx.lineWidth = 22;
  ctx.strokeStyle = INK;
  ctx.stroke();
  drawSymbol(ctx, 'tunnel', cx - 22, cy + radius + 34, 24, INK);
  ctx.fillStyle = INK;
  ctx.font = `bold 11px ${PRINT}`;
  ctx.textAlign = 'left';
  ctx.fillText('TUNNEL', cx - 4, cy + radius + 39);

  // Laternen (kleine Kreise) innen und außen am Gleis
  for (const [angle, inner] of [[-2.7, true], [-2.2, false], [-1.5, true], [-0.9, false], [-0.3, false], [0.5, true], [2.6, true], [3.4, false]]) {
    const r = radius + (inner ? -17 : 17);
    ctx.beginPath();
    ctx.arc(cx + Math.cos(angle) * r, cy + Math.sin(angle) * r, 3.4, 0, Math.PI * 2);
    ctx.fillStyle = INK;
    ctx.fill();
  }
  // Turm in der Mitte
  drawSymbol(ctx, 'tower', cx, cy - 4, 46, INK);
  ctx.beginPath();
  ctx.arc(cx, cy - 19, 4, 0, Math.PI * 2);
  ctx.fillStyle = RED_PENCIL;
  ctx.fill();
  ctx.fillStyle = INK;
  ctx.textAlign = 'center';
  ctx.font = `bold 11px ${PRINT}`;
  ctx.fillText('SIGNALTURM', cx, cy + 36);
  // Fahrtrichtung
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.beginPath();
  ctx.arc(cx, cy, radius + 24, -2.2, -1.5);
  ctx.stroke();
  const ax = cx + Math.cos(-1.5) * (radius + 24), ay = cy + Math.sin(-1.5) * (radius + 24);
  ctx.beginPath();
  ctx.moveTo(ax - 9, ay - 7);
  ctx.lineTo(ax + 2, ay);
  ctx.lineTo(ax - 8, ay + 8);
  ctx.stroke();

  // Jemand hat mit blauer Tinte Kreise um Kreise gemalt
  ctx.strokeStyle = 'rgba(39, 64, 143, 0.75)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i <= 150; i++) {
    const a = (i / 50) * Math.PI * 2 + 0.6;
    const r = radius + 36 + Math.sin(i * 0.9) * 3 + i * 0.04;
    const x = cx + Math.cos(a) * r * 1.04, y = cy + Math.sin(a) * r * 0.98;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

// Der Fahrplan: Abfahrt und Ankunft sind derselbe Bahnhof, alle Zeiten gleich
function drawTimetable(ctx, x, y) {
  ctx.save();
  ctx.fillStyle = INK;
  ctx.strokeStyle = INK;
  ctx.textAlign = 'left';
  ctx.font = `bold 12px ${PRINT}`;
  ctx.fillText('ab', x + 6, y + 15);
  ctx.fillText('an', x + 6, y + 37);
  ctx.font = `13px ${PRINT}`;
  ['Ringbahnhof', 'Ringbahnhof'].forEach((station, i) => ctx.fillText(station, x + 34, y + 15 + i * 22));
  ctx.font = `bold 13px ${TYPEWRITER}`;
  ['00:00', '00:00'].forEach((time, i) => ctx.fillText(time, x + 138, y + 15 + i * 22));
  ctx.font = `11px ${PRINT}`;
  ctx.fillText('Gilt 1 Runde.', x + 197, y + 15);
  ctx.fillText('Kein Halt.', x + 197, y + 37);
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x, y, 276, 46);
  line(ctx, x, y + 23, x + 276, y + 23);
  line(ctx, x + 28, y, x + 28, y + 46);
  line(ctx, x + 130, y, x + 130, y + 46);
  line(ctx, x + 190, y, x + 190, y + 46);
  ctx.restore();
}

// Diese Zeilen der Tabelle sind verwischt (Wasserfleck) – wer die Ziffer des Turms lesen will, muss das
// Muster aus den übrigen Zeilen erschließen (1 = kurz + 4 × lang, 5 = 5 × kurz, 6 = lang + 4 × kurz, 0 = 5 × lang).
const SMEARED_DIGITS = [2, 3, 4, 7, 8, 9];

// Eine verwischte Zeile: graue Schlieren, darunter ahnt man noch Tinte, aber keine Zeichen mehr
function drawSmear(ctx, x, y, seed) {
  ctx.save();
  const stain = ctx.createRadialGradient(x + 40, y, 4, x + 40, y, 62);
  stain.addColorStop(0, 'rgba(92, 70, 40, 0.30)');
  stain.addColorStop(1, 'rgba(92, 70, 40, 0)');
  ctx.fillStyle = stain;
  ctx.fillRect(x - 24, y - 18, 130, 36);
  ctx.fillStyle = 'rgba(40, 30, 20, 0.28)';
  for (let k = 0; k < 5; k++) {
    const dx = ((seed * 37 + k * 23) % 17) - 8;
    ctx.beginPath();
    ctx.ellipse(x + 8 + k * 16 + dx * 0.3, y + ((seed + k) % 3) - 1, 9 + ((seed + k * 5) % 5), 4, 0.15, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(40, 30, 20, 0.22)';
  ctx.lineWidth = 3;
  line(ctx, x - 2, y + 2, x + 92, y - 3);
  ctx.restore();
}

// Die Tabelle: welche Ziffer wie blinkt
function drawSignalTable(ctx, x, y, width, height) {
  ctx.save();
  ctx.fillStyle = 'rgba(255, 250, 230, 0.35)';
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x, y, width, height);
  ctx.fillStyle = INK;
  ctx.fillRect(x, y, width, 30);
  ctx.fillStyle = '#efe3c2';
  ctx.font = `bold 14px ${PRINT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('LICHTSIGNALE DES TURMS', x + width / 2, y + 16);

  const rowHeight = 35;
  const columns = [[1, 2, 3, 4, 5], [6, 7, 8, 9, 0]];
  columns.forEach((digits, column) => {
    const left = x + 12 + column * (width / 2);
    digits.forEach((digit, row) => {
      const cy = y + 54 + row * rowHeight;
      ctx.fillStyle = INK;
      ctx.font = `bold 22px ${PRINT}`;
      ctx.textAlign = 'left';
      ctx.fillText(String(digit), left, cy + 1);
      if (SMEARED_DIGITS.includes(digit)) drawSmear(ctx, left + 26, cy, digit);
      else drawMarks(ctx, MORSE_DIGITS[digit], left + 28, cy, INK);
    });
  });
  ctx.lineWidth = 1;
  line(ctx, x + width / 2, y + 36, x + width / 2, y + 216);
  line(ctx, x + 8, y + 220, x + width - 8, y + 220);
  // Legende
  ctx.fillStyle = INK;
  ctx.font = `12px ${PRINT}`;
  ctx.textAlign = 'left';
  ctx.beginPath();
  ctx.arc(x + 24, y + 235, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillText('kurzes Licht', x + 36, y + 236);
  ctx.fillRect(x + 142, y + 231, 14, 8);
  ctx.fillText('langes Licht', x + 164, y + 236);
  ctx.restore();
}

// Punkte und Striche: '.' = kurz (Punkt), '-' = lang (Balken)
export function drawMarks(ctx, marks, x, y, color, scale = 1) {
  ctx.save();
  ctx.fillStyle = color;
  let cursor = x;
  for (const mark of marks) {
    if (mark === '-') {
      ctx.fillRect(cursor, y - 3.5 * scale, 13 * scale, 7 * scale);
      cursor += 19 * scale;
    } else {
      ctx.beginPath();
      ctx.arc(cursor + 4 * scale, y, 4 * scale, 0, Math.PI * 2);
      ctx.fill();
      cursor += 14 * scale;
    }
  }
  ctx.restore();
}

// Die fertige Signaltafel als Karte, groß in der Bildmitte
export function drawSignalCard(ctx) {
  const scale = 1.45;
  ctx.save();
  ctx.translate(640, 338);
  ctx.rotate(-0.012);
  ctx.scale(scale, scale);
  ctx.translate(-SHEET.width / 2, -SHEET.height / 2);
  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = '#e6d5a9';
  ctx.fillRect(0, 0, SHEET.width, SHEET.height);
  ctx.shadowColor = 'transparent';
  drawSignalSheet(ctx);
  // Risse: Das Blatt ist aus Fetzen zusammengesetzt
  ctx.strokeStyle = 'rgba(70, 45, 20, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.setLineDash([7, 4]);
  line(ctx, 206, 0, 214, SHEET.height);
  line(ctx, 408, 0, 402, SHEET.height);
  line(ctx, 0, 206, SHEET.width, 214);
  ctx.restore();
}

// ============================================================================================
//  Rätselheft: das letzte, halb gelöste Zahlenquadrat
// ============================================================================================
// 0 = leeres Feld. PRINTED = gedruckt, WRITTEN = von Joseph eingetragen, CIRCLES = eingekreiste Felder ①②③.
// 6 × 6, Kästchen 2 Reihen × 3 Spalten. Nur mit „einfachen“ Schlüssen (nur eine Zahl passt hier / diese Zahl
// passt in dieser Reihe nur hierhin) eindeutig lösbar, braucht aber beides.
// Lösung:  2 1 3 6 4 5 / 6 5 4 3 2 1 / 1 4 6 2 5 3 / 3 2 5 1 6 4 / 5 3 2 4 1 6 / 4 6 1 5 3 2   →   ① = 4, ② = 1, ③ = 6
const PRINTED = [
  [2, 0, 0, 0, 0, 5],
  [0, 0, 0, 0, 0, 0],
  [1, 0, 6, 0, 0, 3],
  [0, 0, 0, 1, 0, 4],
  [0, 0, 2, 0, 0, 0],
  [4, 6, 0, 0, 3, 2],
];
const WRITTEN = [
  [0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0],
];
const CIRCLES = [
  { row: 1, column: 2, label: '①' },
  { row: 4, column: 4, label: '②' },
  { row: 0, column: 3, label: '③' },
];
const GRID = 6;
export const SUDOKU_CODE = '416';

export function drawPuzzlePage(ctx) {
  const width = 580, height = 620;
  ctx.save();
  ctx.translate(640, 336);
  ctx.rotate(0.015);
  ctx.translate(-width / 2, -height / 2);
  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 8;
  const paper = ctx.createLinearGradient(0, 0, 0, height);
  paper.addColorStop(0, '#f3ecd8');
  paper.addColorStop(1, '#e2d6b6');
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, width, height);
  ctx.shadowColor = 'transparent';

  // Kopfzeile
  ctx.fillStyle = INK;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.font = `bold 13px ${PRINT}`;
  ctx.fillText('RÄTSELFREUND  ·  Heft für lange Fahrten', 34, 40);
  ctx.textAlign = 'right';
  ctx.fillText('Seite 41', width - 34, 40);
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  line(ctx, 34, 50, width - 34, 50);
  ctx.textAlign = 'left';
  ctx.font = `bold 28px ${PRINT}`;
  ctx.fillText('Zahlenquadrat', 34, 92);
  ctx.font = `14px ${PRINT}`;
  wrapText(ctx, 'In jede Reihe, in jede Spalte und in jedes der sechs dick umrandeten Kästchen gehören die Zahlen 1 bis 6 – jede genau einmal.', width - 68)
    .forEach((row, i) => ctx.fillText(row, 34, 118 + i * 19));

  // Das Quadrat
  const cell = 56, left = 34, top = 176;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.4)';
  ctx.fillRect(left, top, cell * GRID, cell * GRID);
  ctx.strokeStyle = INK;
  for (let i = 0; i <= GRID; i++) {
    ctx.lineWidth = i % 3 === 0 ? 4 : 1.2; // senkrecht: Kästchen sind 3 Spalten breit
    line(ctx, left + i * cell, top, left + i * cell, top + cell * GRID);
    ctx.lineWidth = i % 2 === 0 ? 4 : 1.2; // waagerecht: Kästchen sind 2 Reihen hoch
    line(ctx, left, top + i * cell, left + cell * GRID, top + i * cell);
  }
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let row = 0; row < GRID; row++) {
    for (let column = 0; column < GRID; column++) {
      const x = left + column * cell + cell / 2, y = top + row * cell + cell / 2;
      if (PRINTED[row][column]) {
        ctx.font = `bold 32px ${PRINT}`;
        ctx.fillStyle = INK;
        ctx.fillText(String(PRINTED[row][column]), x, y + 2);
      } else if (WRITTEN[row][column]) {
        ctx.font = `34px ${HAND}`;
        ctx.fillStyle = BLUE_INK;
        ctx.fillText(String(WRITTEN[row][column]), x + 1, y + 1);
      }
    }
  }
  // Eingekreiste Felder (roter Stift, etwas krakelig)
  ctx.strokeStyle = RED_PENCIL;
  ctx.fillStyle = RED_PENCIL;
  for (const { row, column, label } of CIRCLES) {
    const x = left + column * cell + cell / 2, y = top + row * cell + cell / 2;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.ellipse(x, y, 21, 19, 0.3, 0.3, Math.PI * 2 + 0.7);
    ctx.stroke();
    ctx.font = `bold 14px ${PRINT}`;
    ctx.fillText(label, x + 19, y - 19);
  }

  // Rand: Josephs Notizen
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = BLUE_INK;
  ctx.font = `22px ${HAND}`;
  ctx.save();
  ctx.translate(396, 236);
  ctx.rotate(0.05);
  ctx.fillText('Koffer:', 0, 0);
  ctx.restore();
  ctx.fillStyle = RED_PENCIL;
  ctx.font = `bold 26px ${PRINT}`;
  ctx.fillText('① ② ③', 396, 276);
  ctx.fillStyle = BLUE_INK;
  ctx.font = `19px ${HAND}`;
  ['Bin zu müde.', 'Rest später.', '', 'NICHT', 'EINSCHLAFEN!'].forEach((row, i) => ctx.fillText(row, 396, 336 + i * 27));
  ctx.fillStyle = INK;
  ctx.font = `12px ${PRINT}`;
  ctx.fillText('Die Auflösung steht im nächsten Heft.', 34, 566);
  ctx.textAlign = 'right';
  ctx.fillText('– 41 –', width - 34, 590);
  ctx.restore();
}

// ============================================================================================
//  Josephs Detektivakte aus dem Koffer
// ============================================================================================
export function drawCaseFile(ctx) {
  const width = 540, height = 580;
  ctx.save();
  ctx.translate(640, 356);
  ctx.rotate(-0.02);
  ctx.translate(-width / 2, -height / 2);
  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
  ctx.shadowBlur = 26;
  ctx.shadowOffsetY = 8;
  // Aktendeckel mit Reiter
  ctx.fillStyle = '#c9a56a';
  roundedRect(ctx, -14, -12, width + 28, height + 24, 10);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = '#c9a56a';
  roundedRect(ctx, width - 170, -40, 150, 44, 8);
  ctx.fill();
  ctx.fillStyle = '#5a3b16';
  ctx.font = `bold 15px ${PRINT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('NACHTZUG', width - 95, -20);
  // Blatt
  const paper = ctx.createLinearGradient(0, 0, 0, height);
  paper.addColorStop(0, '#f5efe0');
  paper.addColorStop(1, '#e6dcc4');
  ctx.fillStyle = paper;
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `bold 22px ${TYPEWRITER}`;
  ctx.fillText('DETEKTEI  J.', 40, 58);
  ctx.font = `bold 16px ${TYPEWRITER}`;
  ctx.fillText('AKTE Nr. 41', 40, 84);
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  line(ctx, 40, 98, width - 40, 98);

  ctx.font = `16px ${TYPEWRITER}`;
  const typed = [
    ['Fall:', 'Der verschwundene Nachtzug'],
    ['Auftrag:', 'Zug finden. Fahrgäste finden.'],
    ['Stand:', 'Zug gefunden.'],
    ['', 'Ich sitze drin.'],
    ['Fahrgäste:', 'keine. Nur Schritte.'],
    ['Ziel:', 'Ringbahnhof (gibt es nicht)'],
  ];
  typed.forEach(([label, value], i) => {
    ctx.font = `bold 16px ${TYPEWRITER}`;
    ctx.fillText(label, 40, 136 + i * 30);
    ctx.font = `16px ${TYPEWRITER}`;
    ctx.fillText(value, 170, 136 + i * 30);
  });
  line(ctx, 40, 322, width - 40, 322);

  // Stempel
  ctx.save();
  ctx.translate(424, 62);
  ctx.rotate(-0.16);
  ctx.strokeStyle = 'rgba(179, 38, 30, 0.75)';
  ctx.fillStyle = 'rgba(179, 38, 30, 0.75)';
  ctx.lineWidth = 3;
  ctx.strokeRect(-76, -24, 152, 48);
  ctx.font = `bold 24px ${PRINT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('UNGELÖST', 0, 2);
  ctx.restore();

  // Handschrift
  ctx.fillStyle = BLUE_INK;
  ctx.font = `23px ${HAND}`;
  const notes = [
    'Er kommt im Tunnel. Jede Runde.',
    'Ich sehe ihn nie. Ich höre nur seine Schritte.',
    'Im Tunnel hängt eine Kamera – der Verteilerkasten!',
    'Das Fernglas ist für den Turm.',
  ];
  let y = 364;
  for (const note of notes) {
    for (const row of wrapText(ctx, note, width - 90)) {
      ctx.fillText(row, 46, y);
      y += 32;
    }
    y += 10;
  }
  ctx.font = `20px ${HAND}`;
  ctx.textAlign = 'right';
  ctx.fillText('Runde 41?  42?  Ich zähle nicht mehr.', width - 40, height - 30);
  ctx.restore();
}

function line(ctx, x0, y0, x1, y1) {
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}
