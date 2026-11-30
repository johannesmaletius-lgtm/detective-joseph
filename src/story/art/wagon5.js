import { loadImage } from '../../core/assets.js';
import { HAND, INK, PRINT, SERIF, cachedLayer, drawPicture, fineGrain, glow, line, roundedRect, sheet, text } from './common.js';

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
  // Dinge, die es nur im Spiel gibt (nicht im gemalten Bild)
  // Brille auf dem Bücherstapel
  ctx.save();
  ctx.strokeStyle = '#2a2420';
  ctx.lineWidth = 3;
  for (const x of [388, 420]) {
    ctx.beginPath();
    ctx.ellipse(x, 372, 13, 11, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(200, 230, 255, 0.35)';
    ctx.fill();
  }
  line(ctx, 401, 370, 407, 370);
  line(ctx, 375, 370, 362, 364);
  line(ctx, 433, 370, 446, 364);
  // Fahrschein, der aus der Zeitung schaut
  ctx.translate(480, 432);
  ctx.rotate(-0.25);
  ctx.fillStyle = '#efe0b4';
  ctx.fillRect(-38, -14, 76, 28);
  ctx.fillStyle = '#9b2b1e';
  ctx.fillRect(-38, -14, 76, 7);
  ctx.strokeStyle = 'rgba(43, 33, 24, 0.5)';
  ctx.lineWidth = 1.5;
  line(ctx, -30, 2, 30, 2);
  line(ctx, -30, 8, 18, 8);
  ctx.restore();
  // Messingknopf auf dem Boden
  ctx.save();
  ctx.fillStyle = '#c99a3a';
  ctx.beginPath();
  ctx.arc(680, 666, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7a5418';
  ctx.lineWidth = 2;
  ctx.stroke();
  glow(ctx, 677, 662, 10, '255, 240, 190', 0.5);
  ctx.restore();
  // feuchte Fußspuren (Socken), vom Bett bis unters Fenster
  ctx.save();
  ctx.fillStyle = 'rgba(30, 22, 18, 0.5)';
  const steps = [[790, 700, -0.1], [840, 690, -0.3], [880, 668, -0.7], [898, 640, -1.1], [912, 612, -1.3], [922, 584, -1.4]];
  for (const [x, y, a] of steps) {
    ctx.beginPath();
    ctx.ellipse(x, y, 17, 8, a, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(200, 220, 255, 0.12)'; // nass glänzend
    ctx.beginPath();
    ctx.ellipse(x - 3, y - 3, 7, 3, a, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(30, 22, 18, 0.5)';
  }
  ctx.restore();
  drawOpenWindow(ctx);
  // Gefundenes markieren
  for (const spot of COMPARTMENT_SPOTS) {
    if (!found.includes(spot.id)) continue;
    ctx.save();
    ctx.strokeStyle = 'rgba(140, 255, 160, 0.8)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(spot.x + spot.w / 2, spot.y + spot.h / 2, spot.w / 2 + 6, spot.h / 2 + 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  // Zähler
  const count = COMPARTMENT_SPOTS.filter((spot) => spot.clue && found.includes(spot.id)).length;
  ctx.fillStyle = 'rgba(12, 7, 4, 0.75)';
  ctx.fillRect(20, 18, 250, 42);
  text(ctx, `Spuren: ${count} von ${COMPARTMENT_SPOTS.filter((spot) => spot.clue).length}`, 145, 46, { font: `bold 20px ${PRINT}`, color: '#f6e7c1', align: 'center' });
}

// Das Fenster steht einen Spalt offen (oben ein schwarzer Spalt, die Scheibe ein Stück heruntergeschoben),
// der Riegel oben am Rahmen ist nach außen verbogen.
function drawOpenWindow(ctx) {
  ctx.save();
  // Spalt oben: Nachtluft
  ctx.fillStyle = '#000000';
  ctx.beginPath();
  ctx.roundRect(650, 161, 270, 22, [14, 14, 0, 0]);
  ctx.fill();
  // die Scheibe darunter spiegelt etwas (damit man sieht: hier ist Glas, oben nicht)
  ctx.fillStyle = 'rgba(190, 210, 240, 0.13)';
  ctx.beginPath();
  ctx.roundRect(650, 183, 270, 116, [0, 0, 14, 14]);
  ctx.fill();
  // Oberkante der heruntergeschobenen Scheibe
  ctx.fillStyle = '#8a6a32';
  ctx.fillRect(650, 182, 270, 7);
  ctx.fillStyle = 'rgba(255, 230, 170, 0.6)';
  ctx.fillRect(650, 182, 270, 2);
  // kalter Luftzug
  ctx.strokeStyle = 'rgba(210, 230, 255, 0.35)';
  ctx.lineWidth = 2;
  for (const [x, y] of [[700, 192], [770, 198], [850, 190]]) {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.bezierCurveTo(x + 10, y + 10, x - 10, y + 20, x + 4, y + 32);
    ctx.stroke();
  }
  // verbogener Riegel: Halter am Rahmen, Riegel nach außen (in den Spalt) geknickt
  ctx.fillStyle = '#b8862e';
  ctx.strokeStyle = '#5e3f12';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(770, 144, 30, 16, 3);
  ctx.fill();
  ctx.stroke();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#3a2508';
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(785, 154);
  ctx.lineTo(791, 170);
  ctx.lineTo(806, 162);
  ctx.lineTo(822, 174);
  ctx.stroke();
  ctx.strokeStyle = '#e8b850';
  ctx.lineWidth = 5;
  ctx.stroke();
  glow(ctx, 812, 168, 10, '255, 240, 190', 0.5);
  ctx.restore();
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

