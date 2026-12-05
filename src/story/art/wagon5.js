import { loadImage } from '../../core/assets.js';
import {
  HAND, INK, PRINT, SERIF, brassPlate, cachedLayer, contactShadow, drawPicture, fineGrain, glow, line, roundedRect, seeded, sheet, text,
} from './common.js';

// Gezeichnetes für Wagen 5 (Schlafwagen): Fahrgastbuch, Abteil 4 als Suchbild, das Foto.

let compartment = null;
loadImage('assets/scenes/wagon-05/abteil-k.webp').then((image) => { compartment = image; });

// ---------------------------------------------------------------- Fahrgastbuch
// Ein aufgeschlagenes Kontorbuch: links Abteil, Fahrgast, Tag des Zustiegs, rechts die Bemerkungen
// und der eingeklebte Hinweis des Schaffners. Dahinter viele leere Seiten (dicker Seitenblock rechts).
const BOOK_ROWS = [
  { room: '1', name: '— frei —' },
  { room: '2', name: '— frei —' },
  { room: '3', name: 'Frau Ilse', since: '21. 12.', note: 'bitte nicht wecken!' },
  { room: '4', name: 'Herr K.', since: '23. 12., abends', note: 'Weckruf: niemals' },
];
const BOOK_INK = '#1f2f6e';

export function drawGuestBook(ctx) {
  ctx.drawImage(cachedLayer('w5-guestbook', paintGuestBook), 0, 0, 1280, 720);
}

function paintGuestBook(c) {
  const L = { x: 178, y: 92, w: 460, h: 540 };   // linke Seite
  const R = { x: 642, y: 92, w: 460, h: 540 };   // rechte Seite
  // Einband: dunkelgrünes Leder mit Prägerand, darunter weicher Schatten
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.75)';
  c.shadowBlur = 40;
  c.shadowOffsetY = 18;
  c.fillStyle = '#1f3a2c';
  roundedRect(c, 150, 70, 980, 588, 16);
  c.fill();
  c.restore();
  const cover = c.createLinearGradient(150, 70, 1130, 658);
  cover.addColorStop(0, '#2f5440');
  cover.addColorStop(1, '#16291f');
  c.fillStyle = cover;
  roundedRect(c, 150, 70, 980, 588, 16);
  c.fill();
  c.save();
  roundedRect(c, 150, 70, 980, 588, 16);
  c.clip();
  fineGrain(c, 150, 70, 980, 588, { seed: 71, count: 0.03, dark: 0.3, light: 0.08, size: 1.4 });
  c.restore();
  c.strokeStyle = 'rgba(214, 178, 92, 0.55)';
  c.lineWidth = 2;
  roundedRect(c, 160, 80, 960, 568, 12);
  c.stroke();
  // Seitenblock (viele leere Seiten rechts, wenige links)
  for (let k = 7; k >= 1; k--) {
    c.fillStyle = k % 2 ? '#d9cba6' : '#e8dcbc';
    roundedRect(c, R.x, R.y + k * 1.4, R.w + k * 1.6, R.h + k * 0.6, 3);
    c.fill();
  }
  for (let k = 3; k >= 1; k--) {
    c.fillStyle = k % 2 ? '#d9cba6' : '#e8dcbc';
    roundedRect(c, L.x - k * 1.6, L.y + k * 1.4, L.w + k * 1.6, L.h + k * 0.6, 3);
    c.fill();
  }
  // die beiden aufgeschlagenen Seiten
  for (const [page, toSpine] of [[L, 1], [R, -1]]) {
    const paper = c.createLinearGradient(page.x, 0, page.x + page.w, 0);
    if (toSpine > 0) {
      paper.addColorStop(0, '#efe5cb');
      paper.addColorStop(0.85, '#f3ead3');
      paper.addColorStop(1, '#bfae86');
    } else {
      paper.addColorStop(0, '#bfae86');
      paper.addColorStop(0.15, '#f3ead3');
      paper.addColorStop(1, '#ece1c4');
    }
    c.fillStyle = paper;
    c.beginPath();
    c.moveTo(page.x, page.y + 6);
    c.quadraticCurveTo(page.x + page.w / 2, page.y - 6, page.x + page.w, page.y + 6);
    c.lineTo(page.x + page.w, page.y + page.h);
    c.quadraticCurveTo(page.x + page.w / 2, page.y + page.h - 8, page.x, page.y + page.h);
    c.closePath();
    c.fill();
    c.save();
    c.clip();
    fineGrain(c, page.x, page.y - 6, page.w, page.h + 12, { seed: page.x, count: 0.012, dark: 0.08, light: 0.1, size: 1.2 });
    // leichte Stockflecken
    for (const [fx, fy, fr] of toSpine > 0 ? [[230, 600, 30], [560, 130, 22]] : [[1060, 590, 34]]) {
      const spot = c.createRadialGradient(fx, fy, 2, fx, fy, fr);
      spot.addColorStop(0, 'rgba(150, 110, 50, 0.12)');
      spot.addColorStop(1, 'rgba(150, 110, 50, 0)');
      c.fillStyle = spot;
      c.fillRect(fx - fr, fy - fr, fr * 2, fr * 2);
    }
    c.restore();
  }
  // Falz
  const spine = c.createLinearGradient(620, 0, 660, 0);
  spine.addColorStop(0, 'rgba(60, 40, 10, 0)');
  spine.addColorStop(0.5, 'rgba(60, 40, 10, 0.45)');
  spine.addColorStop(1, 'rgba(60, 40, 10, 0)');
  c.fillStyle = spine;
  c.fillRect(620, 86, 40, 552);

  // ---- linke Seite: Kopf und Tabelle
  text(c, 'R I N G B A H N', L.x + L.w / 2, 136, { font: `bold 13px ${SERIF}`, color: '#7a2a18', align: 'center' });
  text(c, 'Fahrgastbuch · Schlafwagen', L.x + L.w / 2, 168, { font: `bold 25px ${SERIF}`, color: INK, align: 'center' });
  const head = 214, rowH = 72, top = head + 8;  // Kopfzeile, darunter vier Zeilen
  const cols = { room: L.x + 22, name: L.x + 80, since: L.x + 282, note: R.x + 44 };
  const bottom = top + rowH * 4;
  // Linien: Spalten rot, Zeilen blau (wie im Kontorbuch)
  c.strokeStyle = 'rgba(170, 40, 40, 0.5)';
  c.lineWidth = 1.2;
  for (const x of [cols.name - 12, cols.since - 12, cols.note - 14]) line(c, x, head - 22, x, bottom + 4);
  c.strokeStyle = 'rgba(40, 70, 140, 0.35)';
  c.lineWidth = 1;
  for (let k = 1; k <= 4; k++) {
    const y = top + rowH * k;
    line(c, L.x + 14, y, L.x + L.w - 10, y);
    line(c, R.x + 10, y, R.x + R.w - 14, y);
  }
  c.strokeStyle = 'rgba(43, 33, 24, 0.75)';
  c.lineWidth = 1.6;
  line(c, L.x + 14, top, L.x + L.w - 10, top);
  line(c, R.x + 10, top, R.x + R.w - 14, top);
  const th = { font: `italic bold 16px ${SERIF}`, color: '#4a3a28' };
  text(c, 'Abt.', cols.room, head, th);
  text(c, 'Fahrgast', cols.name, head, th);
  text(c, 'zugestiegen am', cols.since, head, th);
  text(c, 'Bemerkung', cols.note, head, th);
  BOOK_ROWS.forEach((row, i) => {
    const y = top + rowH * i + rowH * 0.64;
    text(c, row.room, cols.room + 10, y, { font: `bold 26px ${SERIF}`, color: INK, align: 'center' });
    const free = !row.since;
    text(c, row.name, cols.name, y, { font: `${free ? 22 : 27}px ${HAND}`, color: free ? 'rgba(31, 47, 110, 0.6)' : BOOK_INK });
    if (row.since) text(c, row.since, cols.since, y, { font: `25px ${HAND}`, color: BOOK_INK });
    if (row.note) text(c, row.note, cols.note, y, { font: `25px ${HAND}`, color: BOOK_INK });
  });
  const first = top + rowH; // für den Klecks unten
  // Tintenklecks und Löschspur neben Herrn K.
  c.fillStyle = 'rgba(31, 47, 110, 0.75)';
  c.beginPath();
  c.ellipse(R.x + 330, first + rowH * 2 + 40, 7, 5, 0.4, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.arc(R.x + 342, first + rowH * 2 + 46, 2.2, 0, Math.PI * 2);
  c.arc(R.x + 321, first + rowH * 2 + 33, 1.6, 0, Math.PI * 2);
  c.fill();

  // ---- rechte Seite: eingeklebter Hinweis des Schaffners
  c.save();
  c.translate(R.x + 232, 572);
  c.rotate(-0.025);
  c.shadowColor = 'rgba(60, 40, 10, 0.35)';
  c.shadowBlur = 6;
  c.shadowOffsetY = 2;
  c.fillStyle = '#f6eed2';
  c.fillRect(-196, -52, 392, 104);
  c.shadowColor = 'transparent';
  c.fillStyle = 'rgba(200, 170, 90, 0.18)'; // Leimrand
  c.fillRect(-196, -52, 392, 9);
  c.strokeStyle = 'rgba(122, 42, 24, 0.7)';
  c.lineWidth = 1.5;
  c.strokeRect(-188, -42, 376, 86);
  text(c, 'Hinweis des Schaffners', 0, -18, { font: `bold italic 18px ${SERIF}`, color: '#7a2a18', align: 'center' });
  text(c, 'Die Notbremse ist außer Betrieb.', 0, 8, { font: `17px ${SERIF}`, color: INK, align: 'center' });
  text(c, 'Wer einen Fahrgast weckt, trägt die Verantwortung.', 0, 31, { font: `17px ${SERIF}`, color: INK, align: 'center' });
  // Stempel
  c.strokeStyle = 'rgba(160, 30, 30, 0.55)';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(158, -20, 18, 0, Math.PI * 2);
  c.stroke();
  c.beginPath();
  c.arc(158, -20, 14, 0, Math.PI * 2);
  c.stroke();
  text(c, 'RB', 158, -15, { font: `bold 12px ${SERIF}`, color: 'rgba(160, 30, 30, 0.6)', align: 'center' });
  c.restore();

  // Lesebändchen (rot) aus dem Falz über die rechte Seite nach unten
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.35)';
  c.shadowBlur = 4;
  c.shadowOffsetX = 2;
  const ribbon = c.createLinearGradient(648, 0, 664, 0);
  ribbon.addColorStop(0, '#7a1410');
  ribbon.addColorStop(0.5, '#b3261e');
  ribbon.addColorStop(1, '#6a100c');
  c.fillStyle = ribbon;
  c.beginPath();
  c.moveTo(643, 88);
  c.bezierCurveTo(646, 300, 640, 480, 652, 664);
  c.lineTo(666, 678);
  c.lineTo(666, 662);
  c.bezierCurveTo(654, 480, 660, 300, 657, 88);
  c.closePath();
  c.fill();
  c.restore();

  // Füllfederhalter quer über der unteren rechten Ecke
  c.save();
  c.translate(1040, 640);
  c.rotate(-0.5);
  c.shadowColor = 'rgba(0, 0, 0, 0.55)';
  c.shadowBlur = 10;
  c.shadowOffsetY = 8;
  const pen = c.createLinearGradient(0, -9, 0, 9);
  pen.addColorStop(0, '#5a1a14');
  pen.addColorStop(0.4, '#9a3a2a');
  pen.addColorStop(1, '#2a0806');
  c.fillStyle = pen;
  roundedRect(c, -110, -9, 170, 18, 9);
  c.fill();
  c.shadowColor = 'transparent';
  c.fillStyle = '#d9b25a';
  c.fillRect(-6, -9, 8, 18);
  c.fillRect(-100, -3, 70, 3);
  c.fillStyle = '#c9c2b0';
  c.beginPath();
  c.moveTo(60, -7);
  c.lineTo(92, 0);
  c.lineTo(60, 7);
  c.closePath();
  c.fill();
  c.strokeStyle = '#3a3428';
  c.lineWidth = 1;
  line(c, 64, 0, 90, 0);
  c.restore();
}

// ---------------------------------------------------------------- Abteil 4 als Suchbild
// Spuren: id, Rechteck, Name. clue = zählt zu den sieben Spuren.
export const COMPARTMENT_SPOTS = [
  { id: 'hatbox', x: 712, y: 510, w: 148, h: 128, label: 'Hutschachtel', clue: true },
  { id: 'glasses', x: 362, y: 352, w: 84, h: 40, label: 'Brille', clue: true },
  { id: 'shoes', x: 928, y: 490, w: 128, h: 82, label: 'Schuhe', clue: true },
  { id: 'footprints', x: 760, y: 566, w: 190, h: 150, label: 'Fußspuren', clue: true },
  { id: 'button', x: 656, y: 646, w: 48, h: 40, label: 'Knopf', clue: true },
  { id: 'ticket', x: 438, y: 410, w: 86, h: 44, label: 'Fahrschein', clue: true },
  { id: 'coat', x: 384, y: 160, w: 116, h: 220, label: 'Mantel' },
  { id: 'cup', x: 894, y: 346, w: 52, h: 46, label: 'Tasse' },
  { id: 'bedDrawer', x: 350, y: 578, w: 268, h: 62, label: 'Bettkasten' },
  { id: 'window', x: 640, y: 140, w: 290, h: 170, label: 'Fenster', clue: true },
];

export function drawCompartment(ctx, found) {
  if (compartment) ctx.drawImage(compartment, 0, 0, 1280, 721);
  // Dinge, die es nur im Spiel gibt (nicht im gemalten Bild) – einmal gemalt, dann wiederverwendet
  ctx.drawImage(cachedLayer('w5-clues', paintClues), 0, 0, 1280, 720);
  // Markierungen und Zähler ändern sich nur, wenn eine Spur dazukommt – deshalb zwischengespeichert
  // (mit Weichzeichner jedes Bild neu gemalt, ruckelte es auf schwächeren Rechnern)
  ctx.drawImage(cachedLayer(`w5-found-${found.join(',')}`, (c) => paintFound(c, found)), 0, 0, 1280, 720);
}

function paintFound(ctx, found) {
  // Gefundenes markieren: warmer, weicher Kreideschein statt harter Ringe
  for (const spot of COMPARTMENT_SPOTS) {
    if (!found.includes(spot.id)) continue;
    const cx = spot.x + spot.w / 2, cy = spot.y + spot.h / 2;
    const rx = spot.w / 2 + 2, ry = Math.min(spot.h / 2 + 2, 718 - 34 - cy);
    ctx.save();
    ctx.shadowColor = 'rgba(255, 214, 120, 0.9)';
    ctx.shadowBlur = 10;
    ctx.strokeStyle = 'rgba(255, 226, 150, 0.85)';
    ctx.lineWidth = 2.5;
    ctx.setLineDash([10, 6]);
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
    // kleiner Haken oben rechts am Ring
    ctx.save();
    ctx.strokeStyle = '#ffe3a0';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    const hx = cx + rx * 0.72, hy = cy - ry * 0.72;
    ctx.beginPath();
    ctx.moveTo(hx - 6, hy);
    ctx.lineTo(hx - 1, hy + 5);
    ctx.lineTo(hx + 8, hy - 6);
    ctx.stroke();
    ctx.restore();
  }
  // Zähler: kleines Messingschild
  const count = COMPARTMENT_SPOTS.filter((spot) => spot.clue && found.includes(spot.id)).length;
  brassPlate(ctx, 22, 18, 236, 40);
  text(ctx, `Spuren: ${count} von ${COMPARTMENT_SPOTS.filter((spot) => spot.clue).length}`, 140, 45, { font: `bold 19px ${SERIF}`, color: '#3a2508', align: 'center' });
}

function paintClues(c) {
  paintGlasses(c);
  paintFootprints(c);
  paintTicket(c);
  paintButton(c);
  paintOpenWindow(c);
}

// Runde Nickelbrille auf dem Bücherstapel
function paintGlasses(c) {
  c.save();
  contactShadow(c, 404, 381, 40, 6, 0.4);
  for (const x of [388, 420]) {
    const lens = c.createRadialGradient(x - 4, 367, 1, x, 372, 13);
    lens.addColorStop(0, 'rgba(255, 250, 230, 0.55)');
    lens.addColorStop(0.5, 'rgba(190, 215, 235, 0.22)');
    lens.addColorStop(1, 'rgba(120, 150, 170, 0.35)');
    c.fillStyle = lens;
    c.beginPath();
    c.ellipse(x, 372, 13, 11, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = '#3b2f22';
    c.lineWidth = 3.2;
    c.stroke();
    c.strokeStyle = 'rgba(230, 210, 170, 0.7)';
    c.lineWidth = 1;
    c.beginPath();
    c.ellipse(x, 372, 12, 10, 0, Math.PI * 1.1, Math.PI * 1.5);
    c.stroke();
  }
  c.strokeStyle = '#3b2f22';
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(401, 370);
  c.quadraticCurveTo(404, 366, 407, 370);
  c.stroke();
  // Bügel nach hinten
  c.lineWidth = 2.2;
  line(c, 375, 369, 360, 362);
  line(c, 433, 369, 448, 362);
  c.restore();
}

// Feuchte Sockenabdrücke vom Bett bis unters Fenster: dunkler Rand, nasser Glanz, Ferse und Ballen
function paintFootprints(c) {
  const steps = [[790, 700, -0.1, 1], [842, 688, -0.3, -1], [880, 666, -0.7, 1], [900, 638, -1.05, -1], [914, 610, -1.25, 1], [924, 584, -1.4, -1]];
  for (const [x, y, a, side] of steps) {
    c.save();
    c.translate(x, y);
    c.rotate(a);
    c.translate(0, side * 4);
    const wet = c.createRadialGradient(0, 0, 2, 0, 0, 20);
    wet.addColorStop(0, 'rgba(24, 14, 8, 0.55)');
    wet.addColorStop(0.7, 'rgba(30, 18, 10, 0.42)');
    wet.addColorStop(1, 'rgba(30, 18, 10, 0)');
    c.fillStyle = wet;
    // Ballen und Ferse als eine weiche Sohle
    c.beginPath();
    c.ellipse(5, 0, 11, 8.5, 0, 0, Math.PI * 2);
    c.ellipse(-11, 0, 7, 6.5, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = 'rgba(26, 16, 9, 0.35)';
    c.beginPath();
    c.ellipse(-3, 0, 9, 5.5, 0, 0, Math.PI * 2);
    c.fill();
    // nasser Rand und Glanz
    c.strokeStyle = 'rgba(15, 8, 4, 0.35)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.ellipse(5, 0, 11, 8.5, 0, -1.2, 1.2);
    c.stroke();
    c.fillStyle = 'rgba(210, 225, 245, 0.22)';
    c.beginPath();
    c.ellipse(6, -3, 5, 2, -0.2, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  // ein paar Tropfen dazwischen
  c.fillStyle = 'rgba(25, 15, 8, 0.45)';
  for (const [x, y, r] of [[815, 694, 2], [862, 677, 1.6], [892, 652, 2.2], [907, 624, 1.5], [930, 570, 1.8]]) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
}

// Fahrschein mit rotem Kopf, Perforation und Lochung, halb in der Zeitung
function paintTicket(c) {
  c.save();
  c.translate(480, 432);
  c.rotate(-0.25);
  c.shadowColor = 'rgba(0, 0, 0, 0.45)';
  c.shadowBlur = 5;
  c.shadowOffsetY = 2;
  const card = c.createLinearGradient(0, -15, 0, 15);
  card.addColorStop(0, '#f3e4bb');
  card.addColorStop(1, '#d9c38e');
  c.fillStyle = card;
  roundedRect(c, -40, -15, 80, 30, 2);
  c.fill();
  c.shadowColor = 'transparent';
  c.fillStyle = '#9b2b1e';
  c.fillRect(-40, -15, 80, 8);
  text(c, 'RINGBAHN', -16, -9, { font: `bold 6px ${PRINT}`, color: '#f3e4bb', align: 'center' });
  text(c, 'Runde 108', -2, 6, { font: `bold 9px ${SERIF}`, color: '#3a2a1a', align: 'center' });
  // Stempel und Lochung
  c.strokeStyle = 'rgba(120, 40, 120, 0.6)';
  c.lineWidth = 1.2;
  c.beginPath();
  c.arc(26, -1, 6, 0, Math.PI * 2);
  c.stroke();
  c.fillStyle = '#2a1e14';
  c.beginPath();
  c.arc(-33, 9, 2.2, 0, Math.PI * 2);
  c.fill();
  // Perforation rechts
  c.fillStyle = 'rgba(60, 40, 20, 0.5)';
  for (let y = -12; y <= 12; y += 4) c.fillRect(33, y, 1.5, 1.5);
  // Zeitung, die vorn drüberliegt (eine Kante)
  c.restore();
  c.save();
  c.translate(480, 432);
  c.rotate(-0.25);
  c.fillStyle = 'rgba(40, 30, 20, 0.18)';
  c.fillRect(-40, 12, 80, 4);
  c.restore();
}

// Messingknopf einer Schaffneruniform mit Flügelrad
function paintButton(c) {
  contactShadow(c, 683, 674, 14, 5, 0.55);
  const g = c.createRadialGradient(676, 660, 1, 680, 665, 11);
  g.addColorStop(0, '#fff0c0');
  g.addColorStop(0.35, '#e0b45a');
  g.addColorStop(0.8, '#9a6e24');
  g.addColorStop(1, '#5e3f12');
  c.fillStyle = g;
  c.beginPath();
  c.arc(680, 665, 10, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = 'rgba(70, 45, 10, 0.9)';
  c.lineWidth = 1.2;
  c.stroke();
  // Flügelrad
  c.strokeStyle = 'rgba(90, 58, 14, 0.85)';
  c.lineWidth = 1.3;
  c.beginPath();
  c.arc(680, 665, 3.2, 0, Math.PI * 2);
  c.stroke();
  for (const side of [-1, 1]) {
    c.beginPath();
    c.moveTo(680 + side * 3, 664);
    c.quadraticCurveTo(680 + side * 7, 660, 680 + side * 8.5, 662);
    c.moveTo(680 + side * 3, 666);
    c.quadraticCurveTo(680 + side * 7, 664, 680 + side * 8, 666);
    c.stroke();
  }
  c.fillStyle = 'rgba(255, 250, 220, 0.85)';
  c.beginPath();
  c.ellipse(676, 660, 2.4, 1.4, -0.6, 0, Math.PI * 2);
  c.fill();
}

// Das Fenster steht einen Spalt offen: draußen Mondnacht über verschneitem Wald, die Scheibe ist ein Stück
// heruntergeschoben (Glas mit Spiegelung und Eisblumen), oben ein Spalt ohne Glas, durch den Schnee
// hereinweht. Der Riegel oben am Rahmen ist nach außen verbogen, mit frischen Kratzern.
const WIN = { x: 646, y: 162, w: 276, h: 140 };
const GAP = 26;
function paintOpenWindow(c) {
  const { x, y, w, h } = WIN;
  c.save();
  c.beginPath();
  c.roundRect(x, y, w, h, 16);
  c.clip();
  // Himmel
  const sky = c.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, '#0b1230');
  sky.addColorStop(0.6, '#1f2f5c');
  sky.addColorStop(1, '#3a4d7c');
  c.fillStyle = sky;
  c.fillRect(x, y, w, h);
  glow(c, x + w * 0.8, y + 56, 70, '210, 225, 255', 0.35);
  // Mond
  c.fillStyle = '#f2f0dc';
  c.beginPath();
  c.arc(x + w * 0.8, y + 56, 11, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = 'rgba(180, 180, 160, 0.35)';
  c.beginPath();
  c.arc(x + w * 0.8 - 3, y + 53, 3, 0, Math.PI * 2);
  c.arc(x + w * 0.8 + 4, y + 59, 2, 0, Math.PI * 2);
  c.fill();
  // Sterne
  const random = seeded(55);
  for (let i = 0; i < 45; i++) {
    c.fillStyle = `rgba(255, 255, 240, ${0.3 + random() * 0.6})`;
    c.fillRect(x + random() * w, y + random() * h * 0.55, 1.3, 1.3);
  }
  // ferne Hügel und Tannen
  c.fillStyle = '#2b3b62';
  c.beginPath();
  c.moveTo(x, y + 98);
  c.quadraticCurveTo(x + 70, y + 80, x + 140, y + 94);
  c.quadraticCurveTo(x + 210, y + 84, x + w, y + 92);
  c.lineTo(x + w, y + h);
  c.lineTo(x, y + h);
  c.fill();
  const tree = (tx, ty, s, color) => {
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(tx, ty - s * 2.6);
    for (let k = 0; k < 3; k++) {
      const yy = ty - s * 2.6 + (k + 1) * s * 0.85;
      c.lineTo(tx + s * (0.45 + k * 0.25), yy);
      c.lineTo(tx + s * 0.2, yy - s * 0.15);
    }
    c.lineTo(tx + s * 0.1, ty);
    c.lineTo(tx - s * 0.1, ty);
    for (let k = 2; k >= 0; k--) {
      const yy = ty - s * 2.6 + (k + 1) * s * 0.85;
      c.lineTo(tx - s * 0.2, yy - s * 0.15);
      c.lineTo(tx - s * (0.45 + k * 0.25), yy);
    }
    c.closePath();
    c.fill();
    c.fillStyle = 'rgba(225, 235, 255, 0.55)';
    c.fillRect(tx - s * 0.3, ty - s * 1.9, s * 0.35, 1.5);
  };
  for (let i = 0; i < 16; i++) tree(x + 8 + i * 18 + random() * 8, y + 100 + random() * 6, 9 + random() * 6, '#14203d');
  for (let i = 0; i < 7; i++) tree(x + 14 + i * 42 + random() * 10, y + 116 + random() * 5, 14 + random() * 6, '#0d1529');
  // Schnee im Vordergrund mit Mondlicht
  const snow = c.createLinearGradient(0, y + 112, 0, y + h);
  snow.addColorStop(0, '#c9d6f0');
  snow.addColorStop(1, '#8fa2cc');
  c.fillStyle = snow;
  c.beginPath();
  c.moveTo(x, y + 120);
  c.quadraticCurveTo(x + 90, y + 108, x + 170, y + 120);
  c.quadraticCurveTo(x + 230, y + 112, x + w, y + 118);
  c.lineTo(x + w, y + h);
  c.lineTo(x, y + h);
  c.fill();
  // ---- heruntergeschobene Scheibe: alles unterhalb des Spalts liegt hinter Glas
  const gy = y + GAP;
  c.fillStyle = 'rgba(120, 150, 190, 0.16)';
  c.fillRect(x, gy, w, h - GAP);
  // Spiegelung (zwei schräge Lichtbahnen)
  c.globalCompositeOperation = 'screen';
  for (const [sx, sw] of [[x + 40, 26], [x + 92, 10]]) {
    const r = c.createLinearGradient(sx, gy, sx + sw + 40, y + h);
    r.addColorStop(0, 'rgba(255, 230, 190, 0)');
    r.addColorStop(0.5, 'rgba(255, 230, 190, 0.16)');
    r.addColorStop(1, 'rgba(255, 230, 190, 0)');
    c.fillStyle = r;
    c.beginPath();
    c.moveTo(sx, gy);
    c.lineTo(sx + sw, gy);
    c.lineTo(sx + sw + 50, y + h);
    c.lineTo(sx + 50, y + h);
    c.fill();
  }
  c.globalCompositeOperation = 'source-over';
  // Eisblumen in den unteren Ecken
  const frost = (fx, fy, dir) => {
    const f = c.createRadialGradient(fx, fy, 2, fx, fy, 46);
    f.addColorStop(0, 'rgba(235, 245, 255, 0.55)');
    f.addColorStop(1, 'rgba(235, 245, 255, 0)');
    c.fillStyle = f;
    c.fillRect(fx - 50, fy - 50, 100, 100);
    c.strokeStyle = 'rgba(245, 250, 255, 0.5)';
    c.lineWidth = 0.8;
    const rr = seeded(fx);
    for (let i = 0; i < 9; i++) {
      const a = -Math.PI / 2 + dir * (rr() * 1.4);
      const len = 14 + rr() * 26;
      const ex = fx + Math.cos(a) * len * dir, ey = fy + Math.sin(a) * len;
      line(c, fx, fy, ex, ey);
      line(c, (fx + ex) / 2, (fy + ey) / 2, (fx + ex) / 2 + 5 * dir, (fy + ey) / 2 - 4);
    }
  };
  frost(x + 4, y + h - 2, 1);
  frost(x + w - 4, y + h - 2, -1);
  // Oberkante der Scheibe: Holzleiste mit Messingbeschlag und Schatten nach unten
  c.fillStyle = 'rgba(0, 0, 0, 0.35)';
  c.fillRect(x, gy + 8, w, 5);
  const rail = c.createLinearGradient(0, gy - 1, 0, gy + 9);
  rail.addColorStop(0, '#e6bf6a');
  rail.addColorStop(0.4, '#a87a2c');
  rail.addColorStop(1, '#5a3c12');
  c.fillStyle = rail;
  c.fillRect(x, gy - 1, w, 10);
  c.fillStyle = 'rgba(255, 245, 210, 0.7)';
  c.fillRect(x, gy - 1, w, 1.5);
  for (const gx of [x + 60, x + w - 60]) {
    c.fillStyle = '#4a3110';
    c.fillRect(gx - 9, gy + 1, 18, 6);
    c.fillStyle = '#d8b062';
    c.fillRect(gx - 8, gy + 1, 16, 2);
  }
  // Schneeflocken, die durch den Spalt hereinwehen
  for (let i = 0; i < 22; i++) {
    const fx = x + 20 + random() * (w - 40);
    const fy = y + 4 + random() * 60;
    const r = 0.8 + random() * 1.6;
    c.fillStyle = `rgba(255, 255, 255, ${0.55 + random() * 0.4})`;
    c.beginPath();
    c.arc(fx, fy, r, 0, Math.PI * 2);
    c.fill();
  }
  // kalter Luftzug: zarte Schleier
  c.strokeStyle = 'rgba(220, 235, 255, 0.22)';
  c.lineWidth = 3;
  c.lineCap = 'round';
  for (const [ax, ay] of [[x + 60, y + 34], [x + 140, y + 40], [x + 210, y + 32]]) {
    c.beginPath();
    c.moveTo(ax, ay);
    c.bezierCurveTo(ax + 18, ay + 14, ax - 14, ay + 26, ax + 6, ay + 44);
    c.stroke();
  }
  c.restore();

  // Riegel oben am Rahmen: Schließblech am Rahmen, Riegel nach außen verbogen, frische Kratzer
  c.save();
  const bx = 785, by = 152;
  // Kratzer im Lack des Rahmens (hell, frisch)
  c.strokeStyle = 'rgba(255, 225, 170, 0.75)';
  c.lineWidth = 1.2;
  for (const [a, b, cc, d] of [[760, 146, 778, 156], [764, 150, 776, 158], [806, 148, 822, 160], [810, 145, 826, 154]]) line(c, a, b, cc, d);
  // Schließblech
  const plate = c.createLinearGradient(0, by - 10, 0, by + 10);
  plate.addColorStop(0, '#efcd80');
  plate.addColorStop(1, '#8c6322');
  c.shadowColor = 'rgba(0, 0, 0, 0.5)';
  c.shadowBlur = 4;
  c.shadowOffsetY = 2;
  c.fillStyle = plate;
  roundedRect(c, bx - 20, by - 9, 40, 16, 3);
  c.fill();
  c.shadowColor = 'transparent';
  c.strokeStyle = '#4e3410';
  c.lineWidth = 1.2;
  c.stroke();
  rivetDot(c, bx - 14, by - 1);
  rivetDot(c, bx + 14, by - 1);
  // verbogener Riegel: dicker Messingstab, der nach außen (zum Spalt hin) abknickt
  c.lineCap = 'round';
  c.lineJoin = 'round';
  const path = () => {
    c.beginPath();
    c.moveTo(bx - 4, by);
    c.lineTo(bx + 2, by + 9);
    c.quadraticCurveTo(bx + 6, by + 16, bx + 16, by + 14);
    c.lineTo(bx + 30, by + 22);
  };
  c.strokeStyle = 'rgba(0, 0, 0, 0.45)';
  c.lineWidth = 9;
  c.save();
  c.translate(2, 3);
  path();
  c.stroke();
  c.restore();
  c.strokeStyle = '#5e3f12';
  c.lineWidth = 8;
  path();
  c.stroke();
  c.strokeStyle = '#c99a3a';
  c.lineWidth = 5.5;
  path();
  c.stroke();
  c.strokeStyle = 'rgba(255, 240, 200, 0.85)';
  c.lineWidth = 1.6;
  c.save();
  c.translate(-1, -1.5);
  path();
  c.stroke();
  c.restore();
  // Knauf am Ende
  const knob = c.createRadialGradient(bx + 29, by + 20, 1, bx + 31, by + 22, 6);
  knob.addColorStop(0, '#fff0c0');
  knob.addColorStop(1, '#7a5418');
  c.fillStyle = knob;
  c.beginPath();
  c.arc(bx + 31, by + 22, 5.5, 0, Math.PI * 2);
  c.fill();
  c.restore();
}

function rivetDot(c, x, y) {
  const g = c.createRadialGradient(x - 1, y - 1, 0.3, x, y, 2.6);
  g.addColorStop(0, '#fff2c8');
  g.addColorStop(1, '#6a4a14');
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, 2.6, 0, Math.PI * 2);
  c.fill();
}

// ---------------------------------------------------------------- Das Foto (Vorder- und Rückseite)
export function drawPhoto(ctx) {
  // Vorderseite (Foto mit eigenem gezacktem Rand)
  ctx.save();
  ctx.translate(390, 340);
  ctx.rotate(-0.04);
  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 8;
  drawPicture(ctx, 'assets/photos/k-schaffner.webp', -300, -225, 600, 450);
  ctx.restore();

  // Rückseite
  sheet(ctx, 700, 190, 400, 300, {
    angle: 0.05,
    color: '#efe6d2',
    shade: '#dcccaa',
    inner: (c) => {
      text(c, 'K. und ich', 30, 70, { font: `30px ${HAND}`, color: '#27408f' });
      text(c, 'Weihnachtsfeier im Speisewagen –', 30, 120, { font: `24px ${HAND}`, color: '#27408f' });
      text(c, 'an deinem zweiten Abend im Zug', 30, 160, { font: `24px ${HAND}`, color: '#27408f' });
      text(c, '– dein Schaffner', 370, 250, { font: `24px ${HAND}`, color: '#27408f', align: 'right' });
      c.strokeStyle = 'rgba(120, 90, 50, 0.4)';
      c.lineWidth = 1;
      line(c, 20, 200, 380, 200);
    },
  });
  text(ctx, 'Vorderseite', 390, 600, { font: `16px ${PRINT}`, color: '#e9d8b0', align: 'center' });
  text(ctx, 'Rückseite', 900, 540, { font: `16px ${PRINT}`, color: '#e9d8b0', align: 'center' });
}

