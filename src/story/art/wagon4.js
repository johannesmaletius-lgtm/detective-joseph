import {
  HAND, INK, PRINT, RED, SERIF, brassPlate, cached, cachedLayer, contactShadow, glow, fineGrain, line, paper, plank, roundedRect, seeded, sheet, smudge,
  text, vignette,
} from './common.js';

// Gezeichnetes für Wagen 4 (Speisewagen): Tischplan, Namenskärtchen, Tablett mit Gläsern,
// Speisekarte und Rechnung.

// ---------------------------------------------------------------- Tischplan (für die Ordnen-Ansicht)
const COLUMNS = [470, 810];
const ROWS = [236, 386, 536];
export const TABLE_IDS = ['LH', 'LM', 'LV', 'RH', 'RM', 'RV'];
export const SEAT_SLOTS = TABLE_IDS.map((id, i) => {
  const x = COLUMNS[i < 3 ? 0 : 1], y = ROWS[i % 3];
  return { x: x - 64, y: y - 26, w: 128, h: 52, label: `Tisch ${i + 1}` };
});

export function drawSeatingPlan(ctx) {
  ctx.drawImage(cached('w4-plan', 840, 670, paintSeatingPlan), 220, 40);
}

const BRUNO = '#3b2a1a';           // Brunos Bleistift/Tinte
const BRUNO_FONT = (size) => `${size}px ${HAND}`;

// Brunos Tischplan: der Speisewagen von oben, gedeckt für Heiligabend (einmal gezeichnet)
function paintSeatingPlan(c) {
  c.translate(30, 30);
  // Blatt
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.6)';
  c.shadowBlur = 24;
  c.shadowOffsetY = 8;
  const paper = c.createLinearGradient(0, 0, 780, 610);
  paper.addColorStop(0, '#f6ecd2');
  paper.addColorStop(1, '#e2cfa2');
  c.fillStyle = paper;
  c.fillRect(0, 0, 780, 610);
  c.restore();
  fineGrain(c, 0, 0, 780, 610, { seed: 4, count: 0.03, dark: 0.06, light: 0.12, size: 1.2 });
  // Flecken aus der Küche
  smudge(c, 640, 8, 110, 90, 'rgba(150, 100, 50, 0.22)');
  smudge(c, 20, 540, 80, 60, 'rgba(150, 100, 50, 0.18)');
  c.strokeStyle = 'rgba(120, 70, 30, 0.35)';
  c.lineWidth = 3;
  c.beginPath();
  c.arc(712, 52, 34, 0.3, Math.PI * 1.85);
  c.stroke();
  c.lineWidth = 1;
  c.beginPath();
  c.arc(712, 52, 29, 0.6, Math.PI * 1.6);
  c.stroke();
  // Überschrift in Brunos Schrift
  text(c, 'Heiligabend – Tischplan', 390, 40, { font: `bold ${BRUNO_FONT(28)}`, color: BRUNO, align: 'center' });
  c.strokeStyle = BRUNO;
  c.lineWidth = 2;
  c.beginPath();
  for (let x = 240; x <= 540; x += 10) c.lineTo(x, 50 + Math.sin(x * 0.15) * 1.5);
  c.stroke();

  // Wagen: Wände, Fenster, Tür
  const wall = (x, y, w, h) => {
    c.fillStyle = '#8f7c62';
    c.fillRect(x, y, w, h);
    c.strokeStyle = 'rgba(43, 33, 24, 0.85)';
    c.lineWidth = 1.5;
    c.strokeRect(x, y, w, h);
  };
  // Boden mit Dielen
  c.fillStyle = 'rgba(140, 100, 60, 0.12)';
  c.fillRect(110, 70, 560, 510);
  c.strokeStyle = 'rgba(110, 80, 50, 0.16)';
  c.lineWidth = 1;
  for (let y = 86; y < 580; y += 16) line(c, 112, y, 668, y);
  // Teppich im Gang
  c.fillStyle = 'rgba(150, 40, 35, 0.32)';
  c.fillRect(352, 70, 76, 510);
  c.strokeStyle = 'rgba(200, 150, 70, 0.5)';
  c.lineWidth = 2;
  c.strokeRect(358, 70, 64, 510);
  for (let y = 100; y < 580; y += 36) {
    c.fillStyle = 'rgba(200, 150, 70, 0.4)';
    c.beginPath();
    c.moveTo(390, y - 8);
    c.lineTo(398, y);
    c.lineTo(390, y + 8);
    c.lineTo(382, y);
    c.fill();
  }
  wall(102, 62, 228, 10);
  wall(450, 62, 228, 10);
  wall(102, 578, 576, 10);
  wall(102, 62, 10, 526);
  wall(668, 62, 10, 526);
  // Fenster in den Seitenwänden
  for (const y of [138, 288, 438]) {
    for (const x of [102, 668]) {
      const glass = c.createLinearGradient(x, y, x + 10, y + 84);
      glass.addColorStop(0, '#b9d3e8');
      glass.addColorStop(1, '#7fa3c4');
      c.fillStyle = glass;
      c.fillRect(x + 1, y, 8, 84);
      c.strokeStyle = 'rgba(43, 33, 24, 0.8)';
      c.lineWidth = 1.2;
      c.strokeRect(x + 1, y, 8, 84);
      line(c, x + 1, y + 42, x + 9, y + 42);
    }
  }
  text(c, 'Fenster', 94, 334, { font: BRUNO_FONT(16), color: BRUNO, align: 'right' });
  text(c, 'Fenster', 686, 334, { font: BRUNO_FONT(16), color: BRUNO });
  // Tür oben mit Schwenkbogen
  c.strokeStyle = 'rgba(43, 33, 24, 0.7)';
  c.lineWidth = 1.5;
  c.setLineDash([4, 4]);
  c.beginPath();
  c.arc(330, 72, 120, 0, Math.PI / 2);
  c.stroke();
  c.setLineDash([]);
  c.lineWidth = 3;
  line(c, 330, 72, 330, 192);
  text(c, 'Tür', 390, 92, { font: `bold 15px ${PRINT}`, color: 'rgba(43, 33, 24, 0.75)', align: 'center' });
  text(c, '↑ nach vorn', 390, 112, { font: BRUNO_FONT(15), color: BRUNO, align: 'center' });
  // Küche mit Herd, Kasse mit Registrierkasse
  c.fillStyle = 'rgba(120, 100, 80, 0.22)';
  c.fillRect(112, 72, 92, 34);
  c.fillRect(576, 72, 92, 34);
  c.strokeStyle = 'rgba(43, 33, 24, 0.7)';
  c.lineWidth = 1.2;
  c.strokeRect(112, 72, 92, 34);
  c.strokeRect(576, 72, 92, 34);
  for (const x of [126, 148]) {
    c.beginPath();
    c.arc(x, 89, 8, 0, Math.PI * 2);
    c.stroke();
  }
  text(c, 'Küche', 182, 94, { font: `bold 12px ${PRINT}`, color: INK, align: 'center' });
  c.strokeRect(588, 80, 26, 18);
  c.strokeRect(592, 76, 18, 6);
  text(c, 'Kasse', 642, 94, { font: `bold 12px ${PRINT}`, color: INK, align: 'center' });
  // Seiten-Hinweise in Brunos Schrift
  text(c, 'hinten', 94, 172, { font: BRUNO_FONT(16), color: BRUNO, align: 'right' });
  text(c, 'vorne', 94, 482, { font: BRUNO_FONT(16), color: BRUNO, align: 'right' });
  c.save();
  c.translate(390, 336);
  c.rotate(-Math.PI / 2);
  text(c, 'Gang', 0, 6, { font: `bold 15px ${PRINT}`, color: 'rgba(250, 235, 200, 0.75)', align: 'center' });
  c.restore();

  // Die sechs Tische
  for (let i = 0; i < 6; i++) {
    const cx = COLUMNS[i < 3 ? 0 : 1] - 250, cy = ROWS[i % 3] - 70;
    drawTable(c, cx, cy, i);
  }

  // Brunos Randnotizen
  c.save();
  c.translate(724, 210);
  c.rotate(0.06);
  text(c, 'Tisch 6:', 0, 0, { font: BRUNO_FONT(17), color: BRUNO, align: 'center' });
  text(c, 'zwei', 0, 22, { font: BRUNO_FONT(17), color: BRUNO, align: 'center' });
  text(c, 'Gedecke!', 0, 44, { font: BRUNO_FONT(17), color: BRUNO, align: 'center' });
  c.restore();
  c.strokeStyle = BRUNO;
  c.lineWidth = 1.6;
  c.beginPath();
  c.moveTo(724, 266);
  c.quadraticCurveTo(735, 380, 700, 448);
  c.stroke();
  c.beginPath();
  c.moveTo(700, 448);
  c.lineTo(698, 434);
  c.moveTo(700, 448);
  c.lineTo(712, 440);
  c.stroke();
  text(c, 'Kerzen', 724, 530, { font: BRUNO_FONT(16), color: BRUNO, align: 'center' });
  text(c, 'um 22 Uhr', 724, 550, { font: BRUNO_FONT(16), color: BRUNO, align: 'center' });
  text(c, 'Wer hat die Kärtchen vertauscht?!', 390, 604, { font: BRUNO_FONT(21), color: BRUNO, align: 'center' });
  text(c, '– B.', 668, 604, { font: BRUNO_FONT(19), color: BRUNO, align: 'right' });
}

// Ein gedeckter Tisch mit Tischtuch, Stuhl, Gedeck, Kerze und Tannenzweig. Platz in der Mitte bleibt frei
// für das Namenskärtchen, unten für die Beschriftung „Tisch N“.
function drawTable(c, cx, cy, index) {
  const guests = index === 5 ? [-46, 46] : [0];
  // Stühle (nur die Lehne schaut hervor)
  for (const gx of guests) {
    c.fillStyle = '#6b4424';
    roundedRect(c, cx + gx - 22, cy - 60, 44, 14, 5);
    c.fill();
    c.strokeStyle = 'rgba(30, 15, 5, 0.8)';
    c.lineWidth = 1.2;
    c.stroke();
    c.fillStyle = '#9c2f2a';
    roundedRect(c, cx + gx - 17, cy - 57, 34, 8, 3);
    c.fill();
  }
  // Tischtuch mit Schatten
  c.save();
  c.shadowColor = 'rgba(60, 40, 20, 0.35)';
  c.shadowBlur = 8;
  c.shadowOffsetY = 3;
  c.fillStyle = '#fbf8f0';
  roundedRect(c, cx - 92, cy - 50, 184, 102, 8);
  c.fill();
  c.restore();
  c.strokeStyle = 'rgba(160, 40, 35, 0.85)';
  c.lineWidth = 3;
  roundedRect(c, cx - 86, cy - 44, 172, 90, 5);
  c.stroke();
  c.strokeStyle = 'rgba(200, 160, 70, 0.7)';
  c.lineWidth = 1;
  roundedRect(c, cx - 82, cy - 40, 164, 82, 4);
  c.stroke();
  // Faltenwurf
  c.strokeStyle = 'rgba(180, 170, 150, 0.35)';
  line(c, cx - 30, cy - 50, cx - 30, cy + 52);
  line(c, cx + 30, cy - 50, cx + 30, cy + 52);
  // Gedeck(e) oben
  for (const gx of guests) {
    const px = cx + gx, py = cy - 30, small = index === 5 && gx > 0;
    const r = small ? 10 : 12;
    c.fillStyle = '#ffffff';
    c.strokeStyle = 'rgba(120, 110, 95, 0.9)';
    c.lineWidth = 1.2;
    c.beginPath();
    c.arc(px, py, r, 0, Math.PI * 2);
    c.fill();
    c.stroke();
    c.strokeStyle = 'rgba(200, 160, 70, 0.9)';
    c.beginPath();
    c.arc(px, py, r - 3, 0, Math.PI * 2);
    c.stroke();
    // Gabel links, Messer rechts
    c.strokeStyle = '#8a8f94';
    c.lineWidth = 2;
    line(c, px - r - 6, py - 9, px - r - 6, py + 10);
    c.lineWidth = 1;
    for (const d of [-2, 0, 2]) line(c, px - r - 6 + d, py - 12, px - r - 6 + d, py - 7);
    c.lineWidth = 2.5;
    line(c, px + r + 6, py - 11, px + r + 6, py + 10);
    // Glas (Wein) bzw. Tasse (Kakao) – ohne zu verraten, wer was trinkt: nur ein Glas
    c.strokeStyle = 'rgba(110, 140, 170, 0.9)';
    c.lineWidth = 1.3;
    c.fillStyle = 'rgba(200, 225, 240, 0.6)';
    c.beginPath();
    c.arc(px + r + 16, py - 10, 5, 0, Math.PI * 2);
    c.fill();
    c.stroke();
  }
  // Kerze mit Schein (rechts unten) und Tannenzweig (links unten)
  const kx = cx + 70, ky = cy + 30;
  const flame = c.createRadialGradient(kx, ky, 0, kx, ky, 22);
  flame.addColorStop(0, 'rgba(255, 210, 120, 0.6)');
  flame.addColorStop(1, 'rgba(255, 210, 120, 0)');
  c.fillStyle = flame;
  c.fillRect(kx - 22, ky - 22, 44, 44);
  c.fillStyle = '#c83a30';
  c.beginPath();
  c.arc(kx, ky, 5.5, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#ffe9a0';
  c.beginPath();
  c.arc(kx, ky, 2.2, 0, Math.PI * 2);
  c.fill();
  const tx = cx - 70, ty = cy + 30;
  c.strokeStyle = '#3d6b3a';
  c.lineWidth = 1.6;
  line(c, tx - 12, ty + 6, tx + 12, ty - 6);
  for (let k = -10; k <= 10; k += 4) {
    const bx = tx + k, by = ty - k * 0.5;
    line(c, bx, by, bx - 3, by - 6);
    line(c, bx, by, bx + 3, by + 6);
  }
  c.fillStyle = '#c0302a';
  for (const [dx, dy] of [[2, 2], [5, 0], [3, -3]]) {
    c.beginPath();
    c.arc(tx + dx, ty + dy, 2, 0, Math.PI * 2);
    c.fill();
  }
  // Tischnummer in Brunos Schrift (in der Ecke)
  text(c, String(index + 1), cx - 78, cy - 30, { font: `bold ${BRUNO_FONT(18)}`, color: BRUNO, align: 'center' });
}

// Ein Namenskärtchen als kleiner Tischaufsteller (120 × 44): oben die geknickte Rückseite,
// vorn Goldrand mit Eckverzierung, Stechpalmenzweig und der Name in Schönschrift
export function drawNameCard(ctx, token, x, y) {
  const image = cached(`w4-name-${token.label}`, 150, 76, (c) => paintNameCard(c, token.label));
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(((token.label.length * 37) % 7 - 3) * 0.004);
  ctx.drawImage(image, -75, -36);
  ctx.restore();
}

function paintNameCard(c, label) {
  c.translate(75, 36); // Mitte des Kärtchens
  // weicher Schatten auf dem Tischtuch
  c.save();
  c.shadowColor = 'rgba(70, 45, 20, 0.45)';
  c.shadowBlur = 9;
  c.shadowOffsetX = 2;
  c.shadowOffsetY = 6;
  c.fillStyle = '#efe6d0';
  c.fillRect(-60, -22, 120, 44);
  c.restore();
  // Rückseite (oben, hinter dem Knick) – etwas dunkler, schmaler Streifen
  const back = c.createLinearGradient(0, -22, 0, -15);
  back.addColorStop(0, '#d9ccab');
  back.addColorStop(1, '#efe5cc');
  c.fillStyle = back;
  c.fillRect(-60, -22, 120, 7);
  // Knickkante mit Lichtkante
  c.fillStyle = 'rgba(255, 255, 255, 0.9)';
  c.fillRect(-60, -15, 120, 1.2);
  c.fillStyle = 'rgba(120, 95, 50, 0.35)';
  c.fillRect(-60, -13.8, 120, 0.8);
  // Vorderseite: Büttenpapier, unten leicht im Schatten
  const front = c.createLinearGradient(0, -14, 0, 22);
  front.addColorStop(0, '#fffcf3');
  front.addColorStop(0.75, '#f7f0de');
  front.addColorStop(1, '#e8dcbd');
  c.fillStyle = front;
  c.fillRect(-60, -13, 120, 35);
  fineGrain(c, -60, -13, 120, 35, { seed: label.length * 13, count: 0.08, dark: 0.05, light: 0.2, size: 0.9 });
  // Goldrand, doppelt, mit Eckpunkten
  const gold = c.createLinearGradient(-60, -13, 60, 22);
  gold.addColorStop(0, '#e9cf86');
  gold.addColorStop(0.5, '#b88d36');
  gold.addColorStop(1, '#e3c174');
  c.strokeStyle = gold;
  c.lineWidth = 1.6;
  c.strokeRect(-56, -10, 112, 28);
  c.lineWidth = 0.6;
  c.strokeRect(-53.5, -7.5, 107, 23);
  c.fillStyle = gold;
  for (const [cx, cy] of [[-56, -10], [56, -10], [-56, 18], [56, 18]]) {
    c.beginPath();
    c.moveTo(cx, cy - 3);
    c.lineTo(cx + 3, cy);
    c.lineTo(cx, cy + 3);
    c.lineTo(cx - 3, cy);
    c.closePath();
    c.fill();
  }
  // Stechpalme: zwei gezackte Blätter und drei Beeren, links oben über dem Rand
  const leaf = (lx, ly, angle) => {
    c.save();
    c.translate(lx, ly);
    c.rotate(angle);
    const g = c.createLinearGradient(0, -3, 0, 3);
    g.addColorStop(0, '#4f8a4a');
    g.addColorStop(1, '#24502a');
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, 0);
    for (const [px, py] of [[2.5, -2.4], [4.5, -1.6], [6.5, -3], [8.5, -1.8], [10.5, -2.6], [12, 0], [10.5, 2.6], [8.5, 1.8], [6.5, 3], [4.5, 1.6], [2.5, 2.4]]) c.lineTo(px, py);
    c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(200, 230, 180, 0.6)';
    c.lineWidth = 0.5;
    line(c, 1, 0, 11, 0);
    c.restore();
  };
  leaf(-50, -9, -2.6);
  leaf(-50, -9, 0.35);
  for (const [bx, by] of [[-50, -9], [-47, -11], [-47.5, -7]]) {
    const berry = c.createRadialGradient(bx - 0.6, by - 0.6, 0.2, bx, by, 2.2);
    berry.addColorStop(0, '#ff8a7a');
    berry.addColorStop(1, '#a3161a');
    c.fillStyle = berry;
    c.beginPath();
    c.arc(bx, by, 2.1, 0, Math.PI * 2);
    c.fill();
  }
  // Name, mit Tinte geschrieben (leicht gesetzt, damit er auf dem Papier „sitzt“)
  const size = label.length > 12 ? 15 : 20;
  c.font = `${size}px ${HAND}`;
  let fit = size;
  while (c.measureText(label).width > 92 && fit > 11) c.font = `${--fit}px ${HAND}`;
  text(c, label, 3, 10, { font: `${fit}px ${HAND}`, color: 'rgba(255, 255, 255, 0.6)', align: 'center' });
  text(c, label, 3, 9, { font: `${fit}px ${HAND}`, color: '#2a1a0c', align: 'center' });
}

// ---------------------------------------------------------------- Tablett mit Gläsern
// Brunos Durchreiche: vorne die Theke, dahinter (unscharf) seine Küche. Auf der Theke das Silbertablett
// mit den fünf Weingläsern (Nummern-Anhänger am Stiel), daneben die zwei Tassen Kakao. Die Rechnung
// liegt UNTER dem Tablett und schaut vorne ein Stück hervor.
export const GLASS_X = [384, 497, 610, 723, 836];
export const POISON_GLASS = 4; // das vergiftete Glas (gezählt ab 0): Glas 5
export const CUP_X = [1040, 1150];
export const GLASS_BASE = 498;   // Höhe, auf der die Gläser auf dem Tablett stehen
export const BILL_SPOT = { x: 640, y: 566, w: 170, h: 76 };
const TRAY = { cx: 610, cy: 500, rx: 318, ry: 78 };

export function drawTray(ctx, { taken = false, bill = false } = {}) {
  ctx.drawImage(cachedLayer('w4-pass', paintPassThrough), 0, 0, 1280, 720);
  if (bill) drawBillUnderTray(ctx);
  ctx.drawImage(cachedLayer(`w4-tray-${taken ? 'taken' : 'full'}`, (c) => paintTray(c, taken)), 0, 0, 1280, 720);
}

// Theke und Küche dahinter (die Küche unscharf – die Augen bleiben beim Tablett)
function paintPassThrough(c) {
  const kitchen = document.createElement('canvas');
  kitchen.width = 1280;
  kitchen.height = 460;
  paintKitchen(kitchen.getContext('2d'));
  c.save();
  c.filter = 'blur(4px) brightness(0.5) saturate(1.1) sepia(0.25)';
  c.drawImage(kitchen, 0, 0);
  c.restore();
  // Rahmen der Durchreiche: Mahagoni-Balken oben und an den Seiten
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.6)';
  c.shadowBlur = 18;
  c.shadowOffsetY = 6;
  plank(c, 0, 0, 1280, 46, { tone: [92, 46, 22], seed: 47, knots: 0 });
  c.restore();
  plank(c, 0, 0, 44, 460, { tone: [86, 42, 20], seed: 48, vertical: true, knots: 0 });
  plank(c, 1236, 0, 44, 460, { tone: [86, 42, 20], seed: 49, vertical: true, knots: 0 });
  c.strokeStyle = 'rgba(20, 8, 2, 0.8)';
  c.lineWidth = 2;
  line(c, 0, 46, 1280, 46);
  line(c, 44, 46, 44, 460);
  line(c, 1236, 46, 1236, 460);
  c.strokeStyle = 'rgba(255, 210, 150, 0.25)';
  line(c, 0, 44, 1280, 44);

  // Theke: lackiertes Eichenholz in Aufsicht, vorne eine Messingkante
  const top = 430;
  c.save();
  c.beginPath();
  c.moveTo(0, top + 30);
  c.lineTo(1280, top + 30);
  c.lineTo(1280, 720);
  c.lineTo(0, 720);
  c.closePath();
  c.clip();
  plank(c, 0, top, 1280, 290, { tone: [128, 72, 34], seed: 51, knots: 1 });
  const depth = c.createLinearGradient(0, top, 0, 720);
  depth.addColorStop(0, 'rgba(20, 8, 2, 0.55)');
  depth.addColorStop(0.3, 'rgba(20, 8, 2, 0.05)');
  depth.addColorStop(1, 'rgba(20, 8, 2, 0.45)');
  c.fillStyle = depth;
  c.fillRect(0, top, 1280, 290);
  // Spiegelung der Küchenlampe im Lack
  glow(c, 820, 560, 260, '255, 205, 130', 0.22);
  c.restore();
  // hintere Kante der Theke (dort beginnt die Küche)
  c.fillStyle = '#3a1c0c';
  c.fillRect(0, top + 22, 1280, 10);
  c.fillStyle = 'rgba(255, 200, 140, 0.35)';
  c.fillRect(0, top + 31, 1280, 2);
  // Messingkante vorne
  const brass = c.createLinearGradient(0, 694, 0, 720);
  brass.addColorStop(0, '#f2d58a');
  brass.addColorStop(0.4, '#b8862f');
  brass.addColorStop(1, '#5e3c10');
  c.fillStyle = brass;
  c.fillRect(0, 694, 1280, 26);
  c.fillStyle = 'rgba(40, 20, 4, 0.7)';
  c.fillRect(0, 692, 1280, 2);
  for (let x = 60; x < 1280; x += 200) {
    c.fillStyle = '#6e4a14';
    c.beginPath();
    c.arc(x, 707, 3.5, 0, Math.PI * 2);
    c.fill();
  }
  // Dampf aus der Küche, der über die Theke zieht
  c.save();
  c.filter = 'blur(10px)';
  c.fillStyle = 'rgba(255, 245, 230, 0.12)';
  for (const [x, y, r] of [[210, 300, 70], [270, 250, 60], [340, 220, 80], [420, 200, 50]]) {
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
  vignette(c, 0, 0, 1280, 720, 0.55);
}

function paintKitchen(c) {
  // Wand: olivgrünes Blech wie im Wagen, darunter weiße Kacheln hinter Herd und Spüle
  const wall = c.createLinearGradient(0, 0, 0, 460);
  wall.addColorStop(0, '#3e4636');
  wall.addColorStop(1, '#2b3025');
  c.fillStyle = wall;
  c.fillRect(0, 0, 1280, 460);
  c.fillStyle = '#c9b894';
  c.fillRect(0, 250, 1280, 210);
  c.strokeStyle = 'rgba(90, 84, 70, 0.6)';
  c.lineWidth = 2;
  for (let y = 250; y < 460; y += 34) line(c, 0, y, 1280, y);
  for (let y = 250, row = 0; y < 460; y += 34, row++) for (let x = (row % 2) * 24; x < 1280; x += 48) line(c, x, y, x, y + 34);
  fineGrain(c, 0, 250, 1280, 210, { seed: 52, count: 0.004, dark: 0.15, light: 0.1 });
  // Rohre an der Wand
  c.strokeStyle = '#7a3a1e';
  c.lineWidth = 10;
  line(c, 0, 70, 1280, 70);
  c.strokeStyle = '#9a5a2e';
  c.lineWidth = 3;
  line(c, 0, 67, 1280, 67);
  // Bord mit Tellern und Kupfertöpfen
  c.fillStyle = '#5a3418';
  c.fillRect(60, 160, 640, 14);
  c.fillStyle = '#3a200e';
  c.fillRect(60, 174, 640, 6);
  for (let i = 0; i < 4; i++) {
    for (let k = 0; k < 6; k++) {
      c.fillStyle = k % 2 ? '#e8e2d4' : '#f6f2e8';
      c.beginPath();
      c.ellipse(120 + i * 70, 158 - k * 5, 30, 6, 0, 0, Math.PI * 2);
      c.fill();
    }
  }
  for (const [x, r] of [[470, 40], [580, 30], [660, 24]]) {
    const pot = c.createLinearGradient(x - r, 0, x + r, 0);
    pot.addColorStop(0, '#6e2e10');
    pot.addColorStop(0.35, '#e08a4a');
    pot.addColorStop(1, '#5a240c');
    c.fillStyle = pot;
    c.fillRect(x - r, 160 - r * 1.3, r * 2, r * 1.3);
    c.fillStyle = '#3a1406';
    c.beginPath();
    c.ellipse(x, 160 - r * 1.3, r, r * 0.22, 0, 0, Math.PI * 2);
    c.fill();
  }
  // Hängende Kellen und Pfannen
  c.strokeStyle = '#8a6a3a';
  c.lineWidth = 5;
  line(c, 760, 110, 1180, 110);
  for (const [x, len, kind] of [[800, 120, 'ladle'], [860, 150, 'pan'], [960, 110, 'ladle'], [1030, 140, 'whisk'], [1110, 130, 'pan']]) {
    c.strokeStyle = '#b08a52';
    c.lineWidth = 4;
    line(c, x, 110, x, 110 + len);
    if (kind === 'pan') {
      c.fillStyle = '#3a3a3a';
      c.beginPath();
      c.arc(x, 110 + len + 28, 34, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = '#6a6a6a';
      c.lineWidth = 3;
      c.stroke();
    } else if (kind === 'ladle') {
      c.fillStyle = '#c47a40';
      c.beginPath();
      c.arc(x, 110 + len + 12, 16, 0, Math.PI);
      c.fill();
    } else {
      c.strokeStyle = '#c8c8c8';
      c.lineWidth = 2;
      for (const dx of [-10, -4, 4, 10]) {
        c.beginPath();
        c.moveTo(x, 110 + len - 10);
        c.quadraticCurveTo(x + dx * 2, 110 + len + 30, x, 110 + len + 50);
        c.stroke();
      }
    }
  }
  // Herd mit dampfendem Topf
  c.fillStyle = '#1c1a18';
  c.fillRect(70, 360, 420, 100);
  c.fillStyle = '#3a3634';
  c.fillRect(70, 352, 420, 12);
  c.fillStyle = '#d0702a';
  c.fillRect(120, 400, 60, 30);
  c.fillRect(300, 400, 60, 30);
  const pot = c.createLinearGradient(170, 0, 330, 0);
  pot.addColorStop(0, '#5a5e62');
  pot.addColorStop(0.4, '#c8ccd0');
  pot.addColorStop(1, '#4a4e52');
  c.fillStyle = pot;
  c.fillRect(180, 270, 140, 84);
  c.fillStyle = '#2a2c2e';
  c.beginPath();
  c.ellipse(250, 270, 70, 12, 0, 0, Math.PI * 2);
  c.fill();
  // Lampe
  c.strokeStyle = '#2a1a0a';
  c.lineWidth = 3;
  line(c, 820, 0, 820, 40);
  c.fillStyle = '#8a5a24';
  c.beginPath();
  c.moveTo(790, 60);
  c.lineTo(850, 60);
  c.lineTo(836, 38);
  c.lineTo(804, 38);
  c.closePath();
  c.fill();
  glow(c, 820, 70, 340, '255, 200, 120', 0.45);
  glow(c, 820, 64, 40, '255, 240, 200', 0.9);
}

// Die Rechnung: zusammengefaltet unter dem Tablett, vorne schaut eine Ecke mit Brunos Schrift hervor
function drawBillUnderTray(ctx) {
  ctx.save();
  ctx.translate(722, 600);
  ctx.rotate(0.1);
  ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  const paper = ctx.createLinearGradient(-80, -60, 80, 40);
  paper.addColorStop(0, '#f3e8cc');
  paper.addColorStop(1, '#dccaa0');
  ctx.fillStyle = paper;
  ctx.fillRect(-80, -70, 160, 108);
  ctx.shadowColor = 'transparent';
  ctx.strokeStyle = 'rgba(120, 90, 50, 0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(-80, -70, 160, 108);
  // Kopf und erste Zeilen in Brunos Schrift (der Rest liegt unter dem Tablett)
  text(ctx, 'Rechnung', -66, 4, { font: `bold 17px ${HAND}`, color: INK });
  ctx.strokeStyle = 'rgba(43, 33, 24, 0.55)';
  ctx.lineWidth = 1.2;
  line(ctx, -68, 10, 30, 10);
  text(ctx, '6 Tische', -64, 28, { font: `13px ${HAND}`, color: 'rgba(43, 33, 24, 0.8)' });
  // Knick
  ctx.strokeStyle = 'rgba(120, 90, 50, 0.3)';
  line(ctx, 40, -70, 40, 38);
  ctx.restore();
}

// Tablett, Gläser und Tassen (durchsichtiger Hintergrund – darunter liegen Theke und Rechnung)
function paintTray(c, taken) {
  const { cx, cy, rx, ry } = TRAY;
  // Schatten auf der Theke
  c.save();
  c.translate(cx + 14, cy + 22);
  c.scale(1, ry / rx);
  const shadow = c.createRadialGradient(0, 0, rx * 0.6, 0, 0, rx * 1.15);
  shadow.addColorStop(0, 'rgba(20, 8, 2, 0.6)');
  shadow.addColorStop(1, 'rgba(20, 8, 2, 0)');
  c.fillStyle = shadow;
  c.fillRect(-rx * 1.2, -rx * 1.2, rx * 2.4, rx * 2.4);
  c.restore();
  // Griffe an beiden Enden (Silberbügel mit Blattwerk)
  for (const side of [-1, 1]) {
    const hx = cx + side * (rx + 4);
    c.save();
    c.lineCap = 'round';
    c.strokeStyle = '#3e4246';
    c.lineWidth = 12;
    c.beginPath();
    c.moveTo(hx - side * 10, cy - 24);
    c.bezierCurveTo(hx + side * 46, cy - 30, hx + side * 46, cy + 22, hx - side * 10, cy + 18);
    c.stroke();
    const metal = c.createLinearGradient(0, cy - 30, 0, cy + 22);
    metal.addColorStop(0, '#f8fafc');
    metal.addColorStop(0.5, '#a9b0b6');
    metal.addColorStop(1, '#5c6268');
    c.strokeStyle = metal;
    c.lineWidth = 7;
    c.stroke();
    c.fillStyle = '#c8ced4';
    c.beginPath();
    c.ellipse(hx - side * 6, cy - 22, 9, 6, 0, 0, Math.PI * 2);
    c.ellipse(hx - side * 6, cy + 16, 9, 6, 0, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }
  // Rand
  const rim = c.createLinearGradient(0, cy - ry, 0, cy + ry);
  rim.addColorStop(0, '#f6f8fa');
  rim.addColorStop(0.45, '#9aa2a8');
  rim.addColorStop(0.8, '#cfd5da');
  rim.addColorStop(1, '#50565c');
  c.fillStyle = rim;
  c.beginPath();
  c.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = 'rgba(30, 32, 36, 0.8)';
  c.lineWidth = 2;
  c.stroke();
  // Spiegelfläche: gibt die warme Küche und das Thekenholz wieder
  c.save();
  c.beginPath();
  c.ellipse(cx, cy + 3, rx - 20, ry - 14, 0, 0, Math.PI * 2);
  c.clip();
  const plate = c.createLinearGradient(0, cy - ry, 0, cy + ry);
  plate.addColorStop(0, '#6c645a');
  plate.addColorStop(0.35, '#d8d4cc');
  plate.addColorStop(0.6, '#f2efe8');
  plate.addColorStop(1, '#8a7c6a');
  c.fillStyle = plate;
  c.fillRect(cx - rx, cy - ry, rx * 2, ry * 2);
  glow(c, cx + 200, cy - 20, 160, '255, 205, 130', 0.5);
  // Spiegelungen des Weins unter jedem Glas
  GLASS_X.forEach((x, i) => {
    if (taken && i === POISON_GLASS) return;
    glow(c, x + 4, GLASS_BASE + 10, 36, '170, 20, 50', 0.35);
  });
  // feine Schlieren
  c.strokeStyle = 'rgba(255, 255, 255, 0.25)';
  c.lineWidth = 1;
  for (let k = 0; k < 7; k++) {
    c.beginPath();
    c.ellipse(cx, cy + 3, rx - 30 - k * 26, ry - 20 - k * 6, 0, Math.PI * 1.1, Math.PI * 1.5);
    c.stroke();
  }
  c.restore();
  c.strokeStyle = 'rgba(40, 44, 48, 0.55)';
  c.lineWidth = 1.5;
  c.beginPath();
  c.ellipse(cx, cy + 3, rx - 20, ry - 14, 0, 0, Math.PI * 2);
  c.stroke();
  // Perlrand (Gravur)
  c.fillStyle = 'rgba(60, 64, 68, 0.45)';
  for (let k = 0; k < 64; k++) {
    const a = (k / 64) * Math.PI * 2;
    c.beginPath();
    c.arc(cx + Math.cos(a) * (rx - 10), cy + Math.sin(a) * (ry - 6), 1.6, 0, Math.PI * 2);
    c.fill();
  }
  // Gläser – von hinten nach vorne gibt es keine Überschneidung, also der Reihe nach
  GLASS_X.forEach((x, i) => {
    if (taken && i === POISON_GLASS) {
      // feuchter Ring, wo das Glas stand
      c.strokeStyle = 'rgba(120, 20, 40, 0.4)';
      c.lineWidth = 2.5;
      c.beginPath();
      c.ellipse(x, GLASS_BASE - 2, 26, 6, 0, 0, Math.PI * 2);
      c.stroke();
      c.strokeStyle = 'rgba(120, 20, 40, 0.18)';
      c.lineWidth = 5;
      c.beginPath();
      c.ellipse(x + 2, GLASS_BASE - 1, 24, 5, 0, 0.3, 2.4);
      c.stroke();
      return;
    }
    drawWineGlass(c, x, GLASS_BASE, i + 1);
  });
  // Kakao neben dem Tablett auf der Theke
  CUP_X.forEach((x, i) => drawCocoa(c, x, 552 + i * 6));
}

// Weinglas, Fuß bei (x, y). Anhänger mit der Nummer am Stiel.
function drawWineGlass(c, x, y, number) {
  c.save();
  c.translate(x, y);
  contactShadow(c, 8, 2, 34, 8, 0.4);
  const rimY = -176, bottomY = -62;
  const bowl = () => {
    c.beginPath();
    c.moveTo(-38, rimY);
    c.bezierCurveTo(-46, -110, -32, bottomY, 0, bottomY);
    c.bezierCurveTo(32, bottomY, 46, -110, 38, rimY);
  };
  // Glaskörper: Ränder dunkler (Brechung), Mitte klar
  const body = c.createLinearGradient(-44, 0, 44, 0);
  body.addColorStop(0, 'rgba(40, 50, 56, 0.35)');
  body.addColorStop(0.18, 'rgba(220, 235, 240, 0.1)');
  body.addColorStop(0.8, 'rgba(220, 235, 240, 0.06)');
  body.addColorStop(1, 'rgba(40, 50, 56, 0.35)');
  c.fillStyle = body;
  bowl();
  c.closePath();
  c.fill();
  // Wein
  const level = -118;
  c.save();
  bowl();
  c.closePath();
  c.clip();
  const wine = c.createRadialGradient(6, -80, 4, 0, -92, 52);
  wine.addColorStop(0, 'rgba(200, 40, 66, 0.96)');
  wine.addColorStop(0.4, 'rgba(118, 8, 30, 0.98)');
  wine.addColorStop(1, 'rgba(50, 2, 14, 0.98)');
  c.fillStyle = wine;
  c.fillRect(-50, level, 100, 70);
  // Oberfläche mit Meniskus
  c.fillStyle = 'rgba(86, 6, 22, 1)';
  c.beginPath();
  c.ellipse(0, level, 41, 6.5, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = 'rgba(180, 50, 76, 0.5)';
  c.beginPath();
  c.ellipse(-6, level - 1, 30, 3.5, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = 'rgba(255, 200, 210, 0.6)';
  c.lineWidth = 1.2;
  c.beginPath();
  c.ellipse(0, level, 41, 6.5, 0, 0.1, Math.PI - 0.1);
  c.stroke();
  c.restore();
  // Rand: hinten dünn, vorne kräftig
  c.strokeStyle = 'rgba(230, 240, 245, 0.45)';
  c.lineWidth = 1.2;
  c.beginPath();
  c.ellipse(0, rimY, 38, 6, 0, Math.PI, Math.PI * 2);
  c.stroke();
  c.strokeStyle = 'rgba(245, 250, 252, 0.9)';
  c.lineWidth = 2.2;
  c.beginPath();
  c.ellipse(0, rimY, 38, 6, 0, 0, Math.PI);
  c.stroke();
  // Kontur
  c.strokeStyle = 'rgba(30, 36, 40, 0.55)';
  c.lineWidth = 1.6;
  bowl();
  c.stroke();
  c.strokeStyle = 'rgba(240, 248, 252, 0.6)';
  c.lineWidth = 1;
  c.save();
  c.translate(0, 1);
  c.scale(0.95, 1);
  bowl();
  c.stroke();
  c.restore();
  // Stiel
  const stem = c.createLinearGradient(-4, 0, 4, 0);
  stem.addColorStop(0, 'rgba(120, 130, 136, 0.8)');
  stem.addColorStop(0.4, 'rgba(255, 255, 255, 0.95)');
  stem.addColorStop(1, 'rgba(100, 110, 116, 0.7)');
  c.fillStyle = stem;
  c.beginPath();
  c.moveTo(-6, bottomY + 2);
  c.quadraticCurveTo(-2.5, -40, -3, -10);
  c.lineTo(3, -10);
  c.quadraticCurveTo(2.5, -40, 6, bottomY + 2);
  c.closePath();
  c.fill();
  c.strokeStyle = 'rgba(30, 36, 40, 0.45)';
  c.lineWidth = 1;
  c.stroke();
  // Fuß
  const foot = c.createLinearGradient(0, -12, 0, 4);
  foot.addColorStop(0, 'rgba(245, 250, 252, 0.7)');
  foot.addColorStop(1, 'rgba(120, 130, 136, 0.5)');
  c.fillStyle = foot;
  c.beginPath();
  c.ellipse(0, -4, 30, 7.5, 0, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = 'rgba(30, 36, 40, 0.5)';
  c.lineWidth = 1.2;
  c.stroke();
  c.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  c.lineWidth = 1.5;
  c.beginPath();
  c.ellipse(0, -4, 30, 7.5, 0, 0.2, Math.PI - 0.2);
  c.stroke();
  // Glanzlichter
  c.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  c.lineWidth = 3.5;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-29, -164);
  c.bezierCurveTo(-36, -130, -32, -100, -20, -80);
  c.stroke();
  c.lineWidth = 2;
  c.strokeStyle = 'rgba(255, 255, 255, 0.5)';
  line(c, 27, -160, 31, -132);
  c.fillStyle = 'rgba(255, 240, 220, 0.8)';
  c.beginPath();
  c.ellipse(24, -100, 2.5, 6, 0.2, 0, Math.PI * 2);
  c.fill();
  c.lineCap = 'butt';
  // Anhänger: Schnur um den Stiel, Pappschild mit der Nummer
  c.strokeStyle = '#8a1e1e';
  c.lineWidth = 1.4;
  c.beginPath();
  c.ellipse(0, -36, 4.5, 1.8, 0, 0, Math.PI * 2);
  c.stroke();
  c.beginPath();
  c.moveTo(4, -36);
  c.quadraticCurveTo(12, -30, 16, -24);
  c.stroke();
  c.save();
  c.translate(22, -14);
  c.rotate(0.18);
  c.shadowColor = 'rgba(0, 0, 0, 0.4)';
  c.shadowBlur = 3;
  c.shadowOffsetY = 2;
  c.fillStyle = '#efe3c4';
  c.beginPath();
  c.moveTo(-9, -13);
  c.lineTo(9, -13);
  c.lineTo(13, -8);
  c.lineTo(13, 13);
  c.lineTo(-13, 13);
  c.lineTo(-13, -8);
  c.closePath();
  c.fill();
  c.shadowColor = 'transparent';
  c.strokeStyle = 'rgba(90, 70, 40, 0.7)';
  c.lineWidth = 1;
  c.stroke();
  c.fillStyle = '#8a6a3a';
  c.beginPath();
  c.arc(-5, -8, 2, 0, Math.PI * 2);
  c.fill();
  text(c, String(number), 1, 10, { font: `bold 17px ${HAND}`, color: INK, align: 'center' });
  c.restore();
  c.restore();
}

function drawCocoa(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  contactShadow(ctx, 8, 4, 54, 13, 0.5);
  // Untertasse
  const saucer = ctx.createLinearGradient(0, -10, 0, 12);
  saucer.addColorStop(0, '#fbf8f0');
  saucer.addColorStop(1, '#b8af9c');
  ctx.fillStyle = saucer;
  ctx.beginPath();
  ctx.ellipse(0, 0, 50, 12, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(60, 46, 30, 0.6)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.strokeStyle = '#c9a24a';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, -1, 42, 9, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Henkel
  ctx.strokeStyle = 'rgba(60, 46, 30, 0.6)';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.arc(31, -38, 14, -1.3, 1.3);
  ctx.stroke();
  ctx.strokeStyle = '#e6dfcf';
  ctx.lineWidth = 8;
  ctx.stroke();
  // Tasse (Porzellan, gerundet, Goldrand, kleines Stechpalmen-Motiv)
  const cup = ctx.createLinearGradient(-30, 0, 30, 0);
  cup.addColorStop(0, '#b8b0a0');
  cup.addColorStop(0.35, '#fdfaf2');
  cup.addColorStop(1, '#a8a090');
  ctx.fillStyle = cup;
  ctx.beginPath();
  ctx.moveTo(-30, -66);
  ctx.lineTo(30, -66);
  ctx.bezierCurveTo(30, -20, 18, -6, 0, -6);
  ctx.bezierCurveTo(-18, -6, -30, -20, -30, -66);
  ctx.fill();
  ctx.strokeStyle = 'rgba(60, 46, 30, 0.6)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  for (const [lx, ly, a] of [[-6, -34, -0.5], [4, -36, 0.5]]) {
    ctx.fillStyle = '#2f6a34';
    ctx.beginPath();
    ctx.ellipse(lx, ly, 7, 3, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#b3261e';
  for (const [bx, by] of [[-1, -31], [3, -30], [1, -34]]) {
    ctx.beginPath();
    ctx.arc(bx, by, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Kakao mit Schaum
  ctx.fillStyle = '#4a2a14';
  ctx.beginPath();
  ctx.ellipse(0, -66, 30, 7.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(200, 150, 110, 0.6)';
  ctx.beginPath();
  ctx.ellipse(-4, -67, 18, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d6b05a';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.ellipse(0, -66, 30, 7.5, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Dampf
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (const dx of [-9, 8]) {
    ctx.beginPath();
    ctx.moveTo(dx, -78);
    ctx.bezierCurveTo(dx - 12, -96, dx + 12, -108, dx, -128);
    ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- Speisekarte
export function drawMenu(ctx) {
  sheet(ctx, 440, 60, 400, 590, {
    angle: 0.015,
    color: '#f6eedb',
    shade: '#e2d2ab',
    inner: (c) => {
      c.strokeStyle = '#7a1f14';
      c.lineWidth = 3;
      c.strokeRect(16, 16, 368, 558);
      c.lineWidth = 1;
      c.strokeRect(22, 22, 356, 546);
      text(c, 'Speisewagen der Ringbahn', 200, 70, { font: `italic 22px ${SERIF}`, color: '#7a1f14', align: 'center' });
      text(c, 'Weihnachtsmenü', 200, 112, { font: `bold 30px ${SERIF}`, color: INK, align: 'center' });
      const rows = [
        ['Kartoffelsuppe', '3'],
        ['Rinderbraten mit Klößen', '9'],
        ['Vanillepudding', '2'],
        null,
        ['Glas Rotwein', '4'],
        ['Tasse Kakao', '2'],
        ['Tasse Kaffee', '1'],
      ];
      let y = 172;
      for (const row of rows) {
        if (!row) {
          c.strokeStyle = 'rgba(122, 31, 20, 0.5)';
          line(c, 120, y - 12, 280, y - 12);
          y += 26;
          continue;
        }
        text(c, row[0], 46, y, { font: `21px ${SERIF}` });
        text(c, `${row[1]} Mark`, 354, y, { font: `21px ${SERIF}`, align: 'right' });
        c.strokeStyle = 'rgba(43, 33, 24, 0.25)';
        c.setLineDash([2, 5]);
        line(c, 46 + c.measureText(row[0]).width + 50, y - 6, 290, y - 6);
        c.setLineDash([]);
        y += 46;
      }
      text(c, 'Wein nur für Erwachsene.', 200, 506, { font: `italic 17px ${SERIF}`, align: 'center' });
      text(c, 'Wer nicht volljährig ist, bekommt Kakao.', 200, 530, { font: `italic 17px ${SERIF}`, align: 'center' });
    },
  });
}

// ---------------------------------------------------------------- Rechnung (Brunos Schrift)
export function drawBill(ctx) {
  ctx.drawImage(cachedLayer('w4-bill', paintBill), 0, 0, 1280, 720);
}

// Ein Zettel vom Kellnerblock: oben abgerissen, blau liniert, gedruckter Kopf, Brunos Schrift mit
// Bleistift, die Summe mit Rotwein verwischt, ein Glasrand und ein Fettfleck
function paintBill(c) {
  paper(c, 420, 44, 440, 632, {
    angle: -0.025,
    seed: 44,
    tone: [244, 238, 220],
    torn: 'top',
    inner: (k) => {
      // Kopf (gedruckt, rot)
      text(k, 'SPEISEWAGEN', 220, 46, { font: `bold 22px ${SERIF}`, color: '#8a1e16', align: 'center' });
      text(k, 'Ringbahn · Küche & Ausschank', 220, 68, { font: `italic 14px ${SERIF}`, color: '#8a1e16', align: 'center' });
      text(k, 'Rechnung Nr.', 30, 104, { font: `13px ${SERIF}`, color: '#8a1e16' });
      text(k, '24', 120, 104, { font: `20px ${HAND}`, color: '#3a3a3a' });
      text(k, 'Tisch', 300, 104, { font: `13px ${SERIF}`, color: '#8a1e16' });
      text(k, 'alle', 344, 104, { font: `20px ${HAND}`, color: '#3a3a3a' });
      k.strokeStyle = 'rgba(138, 30, 22, 0.75)';
      k.lineWidth = 1.5;
      line(k, 22, 116, 418, 116);
      // Linien und Betragsspalte
      k.strokeStyle = 'rgba(60, 90, 160, 0.3)';
      k.lineWidth = 1;
      for (let y = 150; y < 600; y += 34) line(k, 22, y, 418, y);
      k.strokeStyle = 'rgba(138, 30, 22, 0.4)';
      line(k, 340, 116, 340, 600);
      text(k, 'Mark', 380, 140, { font: `italic 13px ${SERIF}`, color: '#8a1e16', align: 'center' });
      // Brunos Bleistiftschrift
      const pencil = 'rgba(52, 50, 54, 0.9)';
      const lines = [
        'Weihnachtsmenü',
        '6 Tische gedeckt.',
        'An jedem Tisch 1 Gast –',
        'nur an Tisch 6 die Dame',
        '   mit Tochter.',
        'Für jeden: Suppe, Braten,',
        '   Pudding.',
        'Für jeden ein Getränk:',
        'Wein – oder Kakao (s. Karte!)',
      ];
      lines.forEach((value, i) => text(k, value, 30, 177 + i * 34, { font: `${i === 0 ? 'bold ' : ''}21px ${HAND}`, color: pencil }));
      // Summe: verwischt (Rotwein)
      k.strokeStyle = 'rgba(52, 50, 54, 0.8)';
      k.lineWidth = 2;
      line(k, 230, 490, 418, 490);
      line(k, 230, 494, 418, 494);
      text(k, 'Summe', 30, 524, { font: `bold 25px ${HAND}`, color: pencil });
      // verwischte Ziffern: nur noch Schlieren
      k.strokeStyle = 'rgba(52, 50, 54, 0.35)';
      k.lineWidth = 3;
      k.beginPath();
      k.moveTo(352, 520);
      k.bezierCurveTo(362, 500, 372, 530, 384, 512);
      k.bezierCurveTo(392, 502, 400, 526, 410, 516);
      k.stroke();
      const wine = seeded(12);
      for (let i = 0; i < 14; i++) {
        const bx = 330 + wine() * 90, by = 500 + wine() * 36, br = 8 + wine() * 18;
        const g = k.createRadialGradient(bx, by, 0, bx, by, br);
        g.addColorStop(0, `rgba(${110 + wine() * 30 | 0}, 16, 38, ${0.35 + wine() * 0.3})`);
        g.addColorStop(1, 'rgba(110, 16, 38, 0)');
        k.fillStyle = g;
        k.beginPath();
        k.arc(bx, by, br, 0, Math.PI * 2);
        k.fill();
      }
      // Tropfen daneben
      k.fillStyle = 'rgba(120, 18, 40, 0.55)';
      for (const [dx, dy, dr] of [[300, 540, 3], [290, 552, 2], [428, 486, 2.5]]) {
        k.beginPath();
        k.arc(dx, dy, dr, 0, Math.PI * 2);
        k.fill();
      }
      // Weinglasrand
      k.strokeStyle = 'rgba(130, 24, 44, 0.35)';
      k.lineWidth = 3;
      k.beginPath();
      k.arc(330, 300, 44, 0.3, Math.PI * 1.7);
      k.stroke();
      k.lineWidth = 1.2;
      k.beginPath();
      k.arc(331, 301, 40, 0.1, Math.PI * 1.2);
      k.stroke();
      // Fettfleck
      const grease = k.createRadialGradient(80, 590, 2, 80, 590, 30);
      grease.addColorStop(0, 'rgba(200, 170, 90, 0.35)');
      grease.addColorStop(1, 'rgba(200, 170, 90, 0)');
      k.fillStyle = grease;
      k.fillRect(40, 550, 80, 80);
      text(k, 'Die Kasse muss stimmen!', 220, 572, { font: `bold 21px ${HAND}`, color: RED, align: 'center' });
      k.strokeStyle = 'rgba(179, 38, 30, 0.7)';
      k.lineWidth = 1.5;
      k.beginPath();
      k.moveTo(100, 580);
      k.quadraticCurveTo(220, 588, 340, 578);
      k.stroke();
      text(k, '– Bruno', 380, 606, { font: `20px ${HAND}`, color: pencil, align: 'right' });
    },
  });
}

// ---------------------------------------------------------------- Registrierkasse
// Brunos prächtige Messingkasse (wie im Wagen hinten rechts): drei Tastenreihen – Hunderter, Zehner,
// Einer –, oben im Fenster springen die Ziffernfähnchen hoch. Die Kurbel rechts rechnet ab.
// state: { digits: [h, z, e], crank: Drehung 0 … 1, shake, drawer: 0 … 1 }
const REG = { cx: 600 };
const KEY_ROWS = [
  { y: 386, s: 0.84, label: '100' },
  { y: 452, s: 0.92, label: '10' },
  { y: 524, s: 1, label: '1' },
];
export const REGISTER_CRANK = { cx: 922, cy: 352, arm: 96 };

export function registerKeyPos(row, digit) {
  const { y, s } = KEY_ROWS[row];
  return { x: REG.cx + (digit - 4.5) * 50 * s, y, r: 18 * s };
}

export function registerSpots() {
  const spots = [];
  KEY_ROWS.forEach((row, r) => {
    for (let d = 0; d <= 9; d++) {
      const { x, y, r: radius } = registerKeyPos(r, d);
      spots.push({ id: `key${r}${d}`, cx: x, cy: y, r: radius + 4, label: `${['Hunderter', 'Zehner', 'Einer'][r]}: ${d}` });
    }
  });
  spots.push({ id: 'crank', x: REGISTER_CRANK.cx - 40, y: REGISTER_CRANK.cy - 130, w: 170, h: 260, label: 'Kurbel: abrechnen' });
  return spots;
}

// room: das Hintergrundbild des Speisewagens (schon geladen), unscharf dahinter
export function drawRegister(ctx, { digits = [0, 0, 0], crank = 0, shake = 0, drawer = 0 } = {}, room = null) {
  ctx.drawImage(cachedLayer(`w4-register-room-${room ? 1 : 0}`, (c) => paintRegisterRoom(c, room)), 0, 0, 1280, 720);
  ctx.save();
  if (shake > 0) ctx.translate(Math.sin(shake * 40) * 6 * shake, 0);
  ctx.drawImage(cachedLayer('w4-register-body', paintRegisterBody), 0, 0, 1280, 720);
  // Schublade unter dem Tastenfeld (springt beim Abrechnen nach vorne heraus)
  drawRegisterDrawer(ctx, drawer);
  drawRegisterFlags(ctx, digits);
  KEY_ROWS.forEach((row, r) => {
    for (let d = 0; d <= 9; d++) drawRegisterKey(ctx, r, d, digits[r] === d);
  });
  drawRegisterCrank(ctx, crank);
  ctx.restore();
}

function paintRegisterRoom(c, room) {
  // Der Speisewagen dahinter (die rechte Seite mit Fenstern und Tischen), unscharf und dunkel
  c.fillStyle = '#1a0e06';
  c.fillRect(0, 0, 1280, 720);
  if (room) {
    c.save();
    c.filter = 'blur(7px) brightness(0.4) saturate(0.9)';
    c.drawImage(room, -860, -150, 1920, 1280);
    c.restore();
  }
  // Thekenplatte, auf der die Kasse steht
  plank(c, 0, 560, 1280, 160, { tone: [110, 60, 28], seed: 61, knots: 1 });
  const depth = c.createLinearGradient(0, 560, 0, 720);
  depth.addColorStop(0, 'rgba(15, 6, 2, 0.6)');
  depth.addColorStop(0.25, 'rgba(15, 6, 2, 0.1)');
  depth.addColorStop(1, 'rgba(15, 6, 2, 0.55)');
  c.fillStyle = depth;
  c.fillRect(0, 560, 1280, 160);
  c.fillStyle = '#2a1206';
  c.fillRect(0, 556, 1280, 8);
  glow(c, 600, 120, 520, '255, 200, 120', 0.22);
  // Kabel von der Kasse zur Tür (Brunos Vorschrift)
  c.strokeStyle = '#1a1410';
  c.lineWidth = 7;
  c.beginPath();
  c.moveTo(260, 600);
  c.bezierCurveTo(140, 640, 120, 560, 40, 540);
  c.stroke();
  c.strokeStyle = 'rgba(160, 130, 90, 0.35)';
  c.lineWidth = 2;
  c.stroke();
  vignette(c, 0, 0, 1280, 720, 0.6);
}

const BRASS = (c, x0, y0, x1, y1) => {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, '#f6dc8e');
  g.addColorStop(0.3, '#d3a44a');
  g.addColorStop(0.65, '#9a6a22');
  g.addColorStop(1, '#5a3a0e');
  return g;
};
const REG_OUTLINE = '#2a1804';

// Ein Rankenornament (geprägt): dunkle Rinne mit heller Kante darunter
function scrollwork(c, x, y, s, flip = 1) {
  c.save();
  c.translate(x, y);
  c.scale(s * flip, s);
  const path = () => {
    c.beginPath();
    c.moveTo(-40, 10);
    c.bezierCurveTo(-30, -20, 0, -24, 8, -6);
    c.bezierCurveTo(14, 8, -4, 14, -8, 4);
    c.bezierCurveTo(-11, -4, -2, -8, 1, -2);
    c.moveTo(8, -6);
    c.bezierCurveTo(20, -26, 44, -18, 40, 4);
    c.moveTo(-20, 0);
    c.quadraticCurveTo(-26, -14, -14, -16);
  };
  c.lineCap = 'round';
  c.strokeStyle = 'rgba(255, 236, 180, 0.55)';
  c.lineWidth = 3.2 / s;
  c.translate(0.8, 1.2);
  path();
  c.stroke();
  c.translate(-0.8, -1.2);
  c.strokeStyle = 'rgba(60, 34, 6, 0.75)';
  c.lineWidth = 2.6 / s;
  path();
  c.stroke();
  c.restore();
}

function paintRegisterBody(c) {
  const cx = REG.cx;
  // Schatten auf der Theke
  c.save();
  c.filter = 'blur(14px)';
  c.fillStyle = 'rgba(0, 0, 0, 0.7)';
  c.beginPath();
  c.ellipse(cx + 30, 600, 360, 34, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();

  // --- Sockel und Gehäuse (Trapez, unten breiter)
  const body = () => {
    c.beginPath();
    c.moveTo(cx - 250, 300);
    c.lineTo(cx + 250, 300);
    c.lineTo(cx + 300, 560);
    c.lineTo(cx - 300, 560);
    c.closePath();
  };
  c.fillStyle = BRASS(c, cx - 300, 300, cx + 300, 560);
  body();
  c.fill();
  c.strokeStyle = REG_OUTLINE;
  c.lineWidth = 3;
  c.stroke();
  // Tastenfeld: dunkle, schräge Fläche mit Messingrand
  c.save();
  c.beginPath();
  c.moveTo(cx - 236, 348);
  c.lineTo(cx + 236, 348);
  c.lineTo(cx + 272, 556);
  c.lineTo(cx - 272, 556);
  c.closePath();
  const deck = c.createLinearGradient(0, 348, 0, 556);
  deck.addColorStop(0, '#2c1a0c');
  deck.addColorStop(1, '#4a2c14');
  c.fillStyle = deck;
  c.fill();
  c.clip();
  fineGrain(c, cx - 280, 348, 560, 210, { seed: 63, count: 0.01, dark: 0.3, light: 0.06 });
  c.restore();
  c.strokeStyle = REG_OUTLINE;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(cx - 236, 348);
  c.lineTo(cx + 236, 348);
  c.lineTo(cx + 272, 556);
  c.lineTo(cx - 272, 556);
  c.closePath();
  c.stroke();
  // Schienen unter jeder Tastenreihe und Reihenschilder
  KEY_ROWS.forEach((row, r) => {
    const half = 262 * row.s;
    c.fillStyle = 'rgba(0, 0, 0, 0.45)';
    c.fillRect(cx - half, row.y + 16 * row.s, half * 2, 6);
    c.fillStyle = 'rgba(255, 220, 150, 0.18)';
    c.fillRect(cx - half, row.y + 22 * row.s, half * 2, 1.5);
  });
  // Seitenwangen mit Ranken
  for (const side of [-1, 1]) {
    for (let k = 0; k < 3; k++) scrollwork(c, cx + side * (262 + k * 4), 380 + k * 60, 0.55, side);
  }

  // --- Oberteil mit Anzeigefenster
  const top = () => {
    c.beginPath();
    c.moveTo(cx - 230, 300);
    c.lineTo(cx - 230, 170);
    c.bezierCurveTo(cx - 230, 120, cx - 170, 92, cx - 120, 92);
    c.lineTo(cx - 70, 92);
    c.bezierCurveTo(cx - 50, 50, cx + 50, 50, cx + 70, 92);
    c.lineTo(cx + 120, 92);
    c.bezierCurveTo(cx + 170, 92, cx + 230, 120, cx + 230, 170);
    c.lineTo(cx + 230, 300);
    c.closePath();
  };
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.5)';
  c.shadowBlur = 16;
  c.shadowOffsetY = 6;
  c.fillStyle = BRASS(c, cx - 230, 60, cx + 230, 300);
  top();
  c.fill();
  c.restore();
  c.save();
  top();
  c.clip();
  fineGrain(c, cx - 240, 50, 480, 260, { seed: 64, count: 0.03, dark: 0.18, light: 0.14, size: 1.2 });
  // Prägung: Ranken über die ganze Fläche
  for (let row = 0; row < 3; row++) {
    for (let k = 0; k < 6; k++) {
      const x = cx - 200 + k * 80 + (row % 2) * 40, y = 120 + row * 60;
      if (Math.abs(x - cx) < 160 && y > 96 && y < 230) continue; // Fenster frei lassen
      scrollwork(c, x, y, 0.85, k % 2 ? 1 : -1);
    }
  }
  const shine = c.createLinearGradient(cx - 230, 60, cx + 100, 300);
  shine.addColorStop(0, 'rgba(255, 245, 210, 0.35)');
  shine.addColorStop(0.5, 'rgba(255, 245, 210, 0)');
  c.fillStyle = shine;
  c.fillRect(cx - 240, 50, 480, 260);
  c.restore();
  c.strokeStyle = REG_OUTLINE;
  c.lineWidth = 3;
  top();
  c.stroke();
  // Wulst zwischen Oberteil und Tastenfeld
  c.fillStyle = BRASS(c, 0, 292, 0, 312);
  roundedRect(c, cx - 258, 292, 516, 20, 8);
  c.fill();
  c.strokeStyle = REG_OUTLINE;
  c.lineWidth = 2;
  c.stroke();
  // Krone: kleine Kugel und Schild „Speisewagen“
  const ball = c.createRadialGradient(cx - 5, 50, 2, cx, 56, 14);
  ball.addColorStop(0, '#fff2c0');
  ball.addColorStop(1, '#8a5a18');
  c.fillStyle = ball;
  c.beginPath();
  c.arc(cx, 56, 13, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = REG_OUTLINE;
  c.lineWidth = 2;
  c.stroke();

  // Anzeigefenster: dunkle Öffnung mit Rahmen, „MARK“ darunter
  c.fillStyle = '#120a04';
  roundedRect(c, cx - 132, 118, 264, 98, 10);
  c.fill();
  c.strokeStyle = BRASS(c, 0, 112, 0, 222);
  c.lineWidth = 8;
  roundedRect(c, cx - 136, 114, 272, 106, 12);
  c.stroke();
  c.strokeStyle = REG_OUTLINE;
  c.lineWidth = 2;
  roundedRect(c, cx - 141, 109, 282, 116, 14);
  c.stroke();
  roundedRect(c, cx - 132, 118, 264, 98, 10);
  c.stroke();
  brassPlate(c, cx - 70, 234, 140, 32);
  text(c, 'MARK', cx, 257, { font: `bold 20px ${SERIF}`, color: '#3a2408', align: 'center' });
  // Reihenschilder links neben den Tasten
  KEY_ROWS.forEach((row) => {
    const x = cx - 262 * row.s - 34;
    brassPlate(c, x - 22, row.y - 13, 50, 26);
    text(c, row.label, x + 3, row.y + 6, { font: `bold 15px ${SERIF}`, color: '#3a2408', align: 'center' });
  });

  // Seitenwand rechts, an der die Kurbel sitzt (etwas dunkler)
  const side = c.createLinearGradient(cx + 250, 300, cx + 340, 560);
  side.addColorStop(0, '#b8863a');
  side.addColorStop(0.5, '#7e5218');
  side.addColorStop(1, '#4a2e0a');
  c.fillStyle = side;
  c.beginPath();
  c.moveTo(cx + 250, 300);
  c.lineTo(cx + 300, 290);
  c.lineTo(cx + 340, 548);
  c.lineTo(cx + 300, 560);
  c.closePath();
  c.fill();
  c.strokeStyle = REG_OUTLINE;
  c.lineWidth = 2;
  c.stroke();
  for (let k = 0; k < 3; k++) scrollwork(c, cx + 296 + k * 6, 400 + k * 56, 0.42, 1);
  // Füße
  for (const fx of [cx - 280, cx + 280]) {
    c.fillStyle = BRASS(c, fx - 20, 548, fx + 20, 576);
    c.beginPath();
    c.ellipse(fx, 566, 26, 10, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = REG_OUTLINE;
    c.stroke();
  }
}

// Ziffernfähnchen im Fenster: weißes Emaille, schwarze Ziffer, leicht gewölbt
function drawRegisterFlags(ctx, digits) {
  const cx = REG.cx;
  digits.forEach((d, i) => {
    const x = cx - 96 + i * 72, y = 128;
    ctx.save();
    const enamel = ctx.createLinearGradient(x - 30, 0, x + 30, 0);
    enamel.addColorStop(0, '#cfc8b4');
    enamel.addColorStop(0.4, '#fbf8ee');
    enamel.addColorStop(1, '#bdb6a2');
    ctx.fillStyle = enamel;
    roundedRect(ctx, x - 30, y, 60, 78, 6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(40, 30, 10, 0.8)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    text(ctx, String(d), x, y + 60, { font: `bold 54px ${SERIF}`, color: '#1a120a', align: 'center' });
    ctx.restore();
  });
  // Glas davor
  ctx.save();
  ctx.fillStyle = 'rgba(200, 220, 230, 0.08)';
  roundedRect(ctx, cx - 132, 118, 264, 98, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(cx - 120, 205);
  ctx.lineTo(cx - 60, 126);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(cx - 96, 210);
  ctx.lineTo(cx - 42, 136);
  ctx.stroke();
  ctx.restore();
}

// Eine Taste: Messingstößel, Kappe aus Elfenbein mit Ziffer. Gedrückt: tiefer, Kappe rot gerandet.
function drawRegisterKey(ctx, row, digit, down) {
  const { x, y, r } = registerKeyPos(row, digit);
  const dy = down ? 6 * KEY_ROWS[row].s : 0;
  ctx.save();
  // Stößel
  ctx.fillStyle = '#1a0e04';
  ctx.fillRect(x - 3, y + r * 0.3, 6, 14 * KEY_ROWS[row].s - dy);
  // Schatten der Kappe
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.beginPath();
  ctx.ellipse(x + 2, y + r * 0.55 + 4, r * 0.95, r * 0.42, 0, 0, Math.PI * 2);
  ctx.fill();
  // Kappe (leicht schräg von oben gesehen)
  const cy = y + dy;
  const rim = ctx.createLinearGradient(0, cy - r, 0, cy + r);
  rim.addColorStop(0, '#f8de96');
  rim.addColorStop(1, '#7a5218');
  ctx.fillStyle = rim;
  ctx.beginPath();
  ctx.ellipse(x, cy + 3, r, r * 0.86, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = REG_OUTLINE;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  const cap = ctx.createRadialGradient(x - r * 0.3, cy - r * 0.35, 1, x, cy, r * 0.82);
  cap.addColorStop(0, down ? '#fff0e0' : '#fffdf4');
  cap.addColorStop(1, down ? '#d8b8a4' : '#d8cfb8');
  ctx.fillStyle = cap;
  ctx.beginPath();
  ctx.ellipse(x, cy, r * 0.8, r * 0.7, 0, 0, Math.PI * 2);
  ctx.fill();
  if (down) {
    ctx.strokeStyle = RED;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  text(ctx, String(digit), x, cy + r * 0.32, { font: `bold ${Math.round(r * 0.95)}px ${SERIF}`, color: down ? '#7a1a12' : '#1a120a', align: 'center' });
  ctx.restore();
}

// Kurbel an der rechten Seite: Nabe, Arm, Holzgriff. crank 0 … 1 = eine Umdrehung
function drawRegisterCrank(ctx, crank) {
  const { cx, cy, arm } = REGISTER_CRANK;
  const a = -Math.PI / 2 + crank * Math.PI * 2 + 0.5;
  const gx = cx + Math.cos(a) * arm, gy = cy + Math.sin(a) * arm * 0.9;
  ctx.save();
  ctx.lineCap = 'round';
  // Arm
  ctx.strokeStyle = REG_OUTLINE;
  ctx.lineWidth = 16;
  line(ctx, cx, cy, gx, gy);
  ctx.strokeStyle = BRASS(ctx, cx - 40, cy - 40, cx + 40, cy + 40);
  ctx.lineWidth = 11;
  line(ctx, cx, cy, gx, gy);
  // Nabe
  ctx.fillStyle = BRASS(ctx, cx - 26, cy - 26, cx + 26, cy + 26);
  ctx.beginPath();
  ctx.arc(cx, cy, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = REG_OUTLINE;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.fillStyle = '#5a3a0e';
  ctx.beginPath();
  ctx.arc(cx, cy, 8, 0, Math.PI * 2);
  ctx.fill();
  // Holzgriff (zeigt zum Betrachter)
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.beginPath();
  ctx.ellipse(gx + 6, gy + 8, 16, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  const wood = ctx.createLinearGradient(gx - 16, 0, gx + 16, 0);
  wood.addColorStop(0, '#3a1a08');
  wood.addColorStop(0.4, '#8a4a20');
  wood.addColorStop(1, '#2a1004');
  ctx.fillStyle = wood;
  roundedRect(ctx, gx - 15, gy - 30, 30, 50, 14);
  ctx.fill();
  ctx.strokeStyle = REG_OUTLINE;
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 210, 160, 0.4)';
  ctx.lineWidth = 2;
  line(ctx, gx - 6, gy - 22, gx - 6, gy + 10);
  ctx.restore();
}

// Geldschublade unter der Kasse; drawer 0 = zu, 1 = herausgesprungen
function drawRegisterDrawer(ctx, drawer) {
  const cx = REG.cx;
  const out = drawer * 46;
  const y = 560 + out * 0.6;
  ctx.save();
  if (drawer > 0) {
    ctx.fillStyle = '#140a04';
    ctx.fillRect(cx - 262, 560, 524, out * 0.6 + 4);
    // Münzfächer, die herausschauen
    ctx.fillStyle = '#3a2410';
    for (let k = 0; k < 5; k++) ctx.fillRect(cx - 240 + k * 98, 562, 90, out * 0.5);
  }
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.fillRect(cx - 262, y + 50, 524, 8);
  plank(ctx, cx - 270, y, 540, 52, { tone: [92, 48, 22], seed: 66, knots: 0 });
  ctx.strokeStyle = REG_OUTLINE;
  ctx.lineWidth = 2.5;
  ctx.strokeRect(cx - 270, y, 540, 52);
  ctx.fillStyle = 'rgba(255, 210, 150, 0.25)';
  ctx.fillRect(cx - 268, y + 2, 536, 2);
  // Schild
  brassPlate(ctx, cx - 80, y + 11, 160, 30);
  text(ctx, 'SPEISEWAGEN', cx, y + 32, { font: `bold 14px ${SERIF}`, color: '#3a2408', align: 'center' });
  ctx.restore();
}
