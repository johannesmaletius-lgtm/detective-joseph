import { loadImage } from '../../core/assets.js';
import {
  HAND, INK, PRINT, RED, SERIF, TYPEWRITER, brassPlate, cached, cachedLayer, drawPicture, grain, glow, fineGrain, line, paper, plank, rivet, roundedRect, seeded, sheet,
  text, vignette,
} from './common.js';

// Gezeichnetes für Wagen 6 (Fundbüro): Karteikarten, Regal-Suchbild, Schließfächer, Taschenuhr.

let shelfImage = null;
loadImage('assets/scenes/wagon-06/regal.webp').then((image) => { shelfImage = image; });

// ---------------------------------------------------------------- Karteikarten
// Nur eine Karte nennt Herrn K. beim Namen. Die anderen beschreiben ihn so, wie Joseph ihn aus den
// Wagen 4 und 5 kennt: Tisch 3 im Speisewagen, Abteil 4 im Schlafwagen, der Freund des Schaffners (Foto).
export const INDEX_CARDS = [
  { id: 'hat', thing: 'Hut, grau', owner: 'Herr K.', round: 109, place: 'Barwagen', shelf: 7 },
  { id: 'scarf', thing: 'Schal, rot', owner: 'Schlafwagen, Abt. 4', round: 110, place: 'Tunnel', shelf: 2 },
  { id: 'glasses', thing: 'Brille, rund', owner: 'Speisewagen, Tisch 3', round: 112, place: 'Schlafwagen', shelf: 4 },
  { id: 'cane', thing: 'Spazierstock', owner: 'Freund des Schaffners', round: 115, place: 'Bordkino', shelf: 9 },
  { id: 'needle', thing: 'Stricknadel', owner: 'Schlafwagen, Abt. 3', round: 108, place: 'Schlafwagen', shelf: 1 },
  { id: 'teddy', thing: 'Teddybär', owner: 'ein Kind?', round: 99, place: 'Spielzimmer', shelf: 6 },
];
export const K_ORDER = ['hat', 'scarf', 'glasses', 'cane'];
export const CARD_SLOTS = [0, 1, 2, 3].map((i) => ({ x: 160 + i * 250, y: 150, w: 210, h: 130, label: `${i + 1}.` }));
export const CARD_HOMES = [
  { x: 330, y: 470 }, { x: 640, y: 560 }, { x: 950, y: 470 }, { x: 330, y: 610 }, { x: 950, y: 610 }, { x: 640, y: 410 },
];

export function drawCardBoard(ctx) {
  ctx.drawImage(cached('w6-board', 1100, 600, paintCardBoard), 90, 70);
}

// Schreibtisch im Fundbüro mit Korkbrett, Karteikasten, Stempel und Stempelkissen (einmal gezeichnet)
function paintCardBoard(c) {
  // Tischplatte aus Brettern
  for (let i = 0; i < 6; i++) plank(c, 0, 250 + i * 60, 1100, 60, { tone: [104, 64, 32], seed: 40 + i, knots: 2 });
  c.fillStyle = 'rgba(20, 10, 4, 0.55)';
  for (let i = 1; i < 6; i++) c.fillRect(0, 250 + i * 60 - 1, 1100, 2);
  // Wand hinter dem Brett
  const wall = c.createLinearGradient(0, 0, 0, 260);
  wall.addColorStop(0, '#3a2c22');
  wall.addColorStop(1, '#2a1f17');
  c.fillStyle = wall;
  c.fillRect(0, 0, 1100, 260);
  // Korkbrett mit Holzrahmen
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.6)';
  c.shadowBlur = 20;
  c.shadowOffsetY = 8;
  c.fillStyle = '#5a3a1e';
  c.fillRect(20, 12, 1060, 244);
  c.restore();
  plank(c, 20, 12, 1060, 16, { tone: [110, 70, 36], seed: 3, knots: 0 });
  plank(c, 20, 240, 1060, 16, { tone: [100, 62, 32], seed: 4, knots: 0 });
  plank(c, 20, 12, 16, 244, { tone: [104, 66, 34], seed: 5, vertical: true, knots: 0 });
  plank(c, 1064, 12, 16, 244, { tone: [104, 66, 34], seed: 6, vertical: true, knots: 0 });
  c.strokeStyle = 'rgba(255, 220, 170, 0.25)';
  c.lineWidth = 1;
  c.strokeRect(20.5, 12.5, 1059, 243);
  c.strokeStyle = 'rgba(20, 10, 4, 0.7)';
  c.strokeRect(35.5, 27.5, 1029, 213);
  // Kork
  c.fillStyle = '#b48552';
  c.fillRect(36, 28, 1028, 212);
  const rnd = seeded(11);
  for (let i = 0; i < 9000; i++) {
    const tone = rnd();
    c.fillStyle = tone < 0.45 ? `rgba(90, 52, 22, ${0.25 + rnd() * 0.35})` : tone < 0.8 ? `rgba(214, 170, 110, ${0.2 + rnd() * 0.3})` : `rgba(60, 34, 14, ${0.3 + rnd() * 0.3})`;
    const s = 1 + rnd() * 2.4;
    c.beginPath();
    c.ellipse(36 + rnd() * 1028, 28 + rnd() * 212, s, s * (0.5 + rnd() * 0.6), rnd() * 3, 0, Math.PI * 2);
    c.fill();
  }
  const light = c.createRadialGradient(550, 40, 40, 550, 120, 620);
  light.addColorStop(0, 'rgba(255, 220, 150, 0.18)');
  light.addColorStop(1, 'rgba(0, 0, 0, 0.35)');
  c.fillStyle = light;
  c.fillRect(36, 28, 1028, 212);
  // Messingschild oben
  const plate = c.createLinearGradient(0, 30, 0, 70);
  plate.addColorStop(0, '#e9c977');
  plate.addColorStop(0.45, '#c79a43');
  plate.addColorStop(1, '#8e6522');
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.5)';
  c.shadowBlur = 6;
  c.shadowOffsetY = 3;
  roundedRect(c, 250, 31, 600, 42, 6);
  c.fillStyle = plate;
  c.fill();
  c.restore();
  c.strokeStyle = 'rgba(70, 45, 10, 0.8)';
  c.lineWidth = 1.5;
  roundedRect(c, 255, 35, 590, 34, 4);
  c.stroke();
  for (const x of [264, 836]) rivet(c, x, 52, 3.5, [170, 130, 60]);
  text(c, 'Fundsachen „Herr K.“ – der Reihe nach, wie sie gefunden werden', 550, 58, { font: `bold 17px ${PRINT}`, color: '#3d2708', align: 'center' });
  // Plätze für die Karten: hellere Abdrücke im Kork, Messingecken, Reißzwecke
  CARD_SLOTS.forEach((slot, i) => {
    const x = slot.x - 90, y = slot.y - 70;
    c.fillStyle = 'rgba(232, 200, 150, 0.22)';
    c.fillRect(x + 4, y + 4, slot.w - 8, slot.h - 8);
    c.strokeStyle = 'rgba(70, 40, 15, 0.35)';
    c.lineWidth = 1.5;
    c.setLineDash([3, 4]);
    c.strokeRect(x + 4.5, y + 4.5, slot.w - 9, slot.h - 9);
    c.setLineDash([]);
    for (const [cx, cy, sx, sy] of [[x, y, 1, 1], [x + slot.w, y, -1, 1], [x, y + slot.h, 1, -1], [x + slot.w, y + slot.h, -1, -1]]) {
      const g = c.createLinearGradient(cx, cy, cx + sx * 22, cy + sy * 22);
      g.addColorStop(0, '#f0d488');
      g.addColorStop(1, '#a07a2c');
      c.fillStyle = 'rgba(0, 0, 0, 0.35)';
      c.beginPath();
      c.moveTo(cx + 2, cy + 3);
      c.lineTo(cx + sx * 24 + 2, cy + 3);
      c.lineTo(cx + 2, cy + sy * 24 + 3);
      c.fill();
      c.fillStyle = g;
      c.beginPath();
      c.moveTo(cx, cy);
      c.lineTo(cx + sx * 24, cy);
      c.lineTo(cx, cy + sy * 24);
      c.closePath();
      c.fill();
    }
    // große Nummer im Kork, mit Kreide
    text(c, String(i + 1), x + slot.w / 2, y + slot.h / 2 + 26, { font: `bold 72px ${SERIF}`, color: 'rgba(255, 245, 225, 0.16)', align: 'center' });
  });
  // ein paar lose Reißzwecken
  const pins = seeded(21);
  for (const [px, py] of [[52, 46], [1046, 220], [1040, 48], [56, 214], [302, 226], [810, 230]]) {
    const hue = ['#b3261e', '#2f5a9a', '#d6a640', '#2f7a44'][Math.floor(pins() * 4)];
    pushPin(c, px, py, hue);
  }
  // Karteikasten links (von vorn, Karten schauen oben heraus)
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.6)';
  c.shadowBlur = 16;
  c.shadowOffsetY = 8;
  c.fillStyle = '#3a2210';
  c.fillRect(12, 478, 118, 108);
  c.restore();
  for (let i = 0; i < 8; i++) {
    const cy = 462 + i * 3;
    c.fillStyle = i % 2 ? '#efe5cb' : '#f7f0dc';
    c.fillRect(22, cy, 98, 30);
    c.strokeStyle = 'rgba(90, 70, 40, 0.45)';
    c.lineWidth = 1;
    c.strokeRect(22.5, cy + 0.5, 97, 29);
    if (i === 1 || i === 4 || i === 6) {
      c.fillStyle = { 1: '#c0392b', 4: '#2f6aa0', 6: '#d6a640' }[i];
      c.fillRect(28 + i * 11, cy - 6, 20, 7);
    }
  }
  plank(c, 12, 490, 118, 96, { tone: [112, 68, 32], seed: 77, knots: 1 });
  c.strokeStyle = 'rgba(25, 12, 4, 0.7)';
  c.lineWidth = 2;
  c.strokeRect(13, 491, 116, 94);
  const handle = c.createLinearGradient(0, 524, 0, 540);
  handle.addColorStop(0, '#e9c977');
  handle.addColorStop(1, '#7a5418');
  c.fillStyle = handle;
  roundedRect(c, 48, 524, 46, 14, 4);
  c.fill();
  c.fillStyle = '#f3ead4';
  c.fillRect(51, 548, 40, 20);
  c.strokeStyle = '#a07a2c';
  c.strokeRect(50.5, 547.5, 41, 21);
  text(c, 'A – K', 71, 563, { font: `bold 12px ${TYPEWRITER}`, color: INK, align: 'center' });
  // Stempelkissen und Stempel rechts
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.55)';
  c.shadowBlur = 12;
  c.shadowOffsetY = 6;
  const tin = c.createLinearGradient(0, 510, 0, 580);
  tin.addColorStop(0, '#5a6066');
  tin.addColorStop(1, '#2c3034');
  c.fillStyle = tin;
  roundedRect(c, 975, 520, 110, 64, 8);
  c.fill();
  c.restore();
  c.fillStyle = '#3b2a5c';
  roundedRect(c, 984, 528, 92, 48, 5);
  c.fill();
  c.fillStyle = 'rgba(140, 110, 200, 0.25)';
  c.fillRect(990, 532, 60, 10);
  text(c, 'STEMPEL', 1030, 596, { font: `bold 10px ${PRINT}`, color: 'rgba(240, 225, 190, 0.5)', align: 'center' });
  // Stempel (von oben): Gummiplatte und runder Holzgriff
  c.fillStyle = 'rgba(0, 0, 0, 0.4)';
  c.beginPath();
  c.ellipse(1040, 478, 34, 24, 0, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = '#2a2a2a';
  roundedRect(c, 1004, 452, 64, 36, 4);
  c.fill();
  c.fillStyle = '#6f757a';
  c.fillRect(1004, 452, 64, 6);
  const knob = c.createRadialGradient(1028, 462, 2, 1034, 468, 22);
  knob.addColorStop(0, '#c98a4c');
  knob.addColorStop(0.6, '#7a4418');
  knob.addColorStop(1, '#3a1d08');
  c.fillStyle = knob;
  c.beginPath();
  c.arc(1036, 468, 20, 0, Math.PI * 2);
  c.fill();
  // Lampenschein von oben links, Rand abdunkeln
  const lamp = c.createRadialGradient(560, 300, 60, 560, 380, 700);
  lamp.addColorStop(0, 'rgba(255, 215, 150, 0.12)');
  lamp.addColorStop(1, 'rgba(0, 0, 0, 0.45)');
  c.fillStyle = lamp;
  c.fillRect(0, 256, 1100, 344);
  vignette(c, 0, 0, 1100, 600, 0.35);
}

function pushPin(c, x, y, color) {
  c.fillStyle = 'rgba(0, 0, 0, 0.35)';
  c.beginPath();
  c.ellipse(x + 4, y + 5, 7, 5, 0, 0, Math.PI * 2);
  c.fill();
  const g = c.createRadialGradient(x - 2, y - 3, 1, x, y, 8);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.25, color);
  g.addColorStop(1, 'rgba(0, 0, 0, 0.6)');
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, 7, 0, Math.PI * 2);
  c.fill();
  c.fillStyle = g;
  c.globalAlpha = 0.7;
  c.fill();
  c.globalAlpha = 1;
}

// Eine Karteikarte (200 × 124), einmal je Karte gezeichnet und leicht schräg hingelegt
export function drawIndexCard(ctx, token, x, y) {
  const card = INDEX_CARDS.find((c) => c.id === token.id);
  const index = INDEX_CARDS.indexOf(card);
  const image = cached(`w6-card-${card.id}`, 216, 140, (c) => paintIndexCard(c, card, index));
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate([-0.018, 0.012, -0.008, 0.02, -0.014, 0.009][index] ?? 0);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
  ctx.fillRect(-98, -58, 204, 128);
  ctx.drawImage(image, -108, -70);
  ctx.restore();
}

function paintIndexCard(c, card, index) {
  c.translate(8, 8);
  const paper = c.createLinearGradient(0, 0, 200, 124);
  paper.addColorStop(0, '#fbf5e4');
  paper.addColorStop(1, '#eadfc2');
  c.fillStyle = paper;
  // Eselsohr unten rechts
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(200, 0);
  c.lineTo(200, 110);
  c.lineTo(186, 124);
  c.lineTo(0, 124);
  c.closePath();
  c.fill();
  c.fillStyle = '#d8caa4';
  c.beginPath();
  c.moveTo(200, 110);
  c.lineTo(186, 110);
  c.lineTo(186, 124);
  c.closePath();
  c.fill();
  c.save();
  c.clip();
  fineGrain(c, 0, 0, 200, 124, { seed: 90 + index, count: 0.05, dark: 0.08, light: 0.15, size: 1 });
  c.restore();
  // Linien
  c.strokeStyle = 'rgba(179, 38, 30, 0.65)';
  c.lineWidth = 1.6;
  line(c, 0, 27, 200, 27);
  c.strokeStyle = 'rgba(60, 90, 160, 0.28)';
  c.lineWidth = 1;
  for (let i = 1; i < 5; i++) line(c, 0, 27 + i * 22, 196, 27 + i * 22);
  // Kopf
  text(c, 'FUNDBÜRO', 8, 18, { font: `bold 10px ${PRINT}`, color: RED });
  // Lagerstempel (violett, schräg)
  c.save();
  c.translate(162, 14);
  c.rotate(-0.08);
  c.strokeStyle = 'rgba(88, 52, 140, 0.85)';
  c.lineWidth = 1.8;
  roundedRect(c, -34, -11, 68, 22, 3);
  c.stroke();
  text(c, `LAGER ${card.shelf}`, 0, 6, { font: `bold 14px ${TYPEWRITER}`, color: 'rgba(88, 52, 140, 0.92)', align: 'center' });
  c.restore();
  // Inhalt
  text(c, card.thing, 10, 45, { font: `bold 15px ${TYPEWRITER}`, color: INK });
  const field = (label, value, y) => {
    text(c, label, 10, y, { font: `9px ${PRINT}`, color: 'rgba(60, 50, 40, 0.7)' });
    // lange Angaben etwas schmaler, damit sie auf die Karte passen
    text(c, value, 66, y, { font: `${value.length > 16 ? 10.5 : 13}px ${TYPEWRITER}`, color: INK });
  };
  field('BESITZER', card.owner, 67);
  field('GEFUNDEN', `Runde ${card.round}`, 89);
  field('ORT', card.place, 111);
  // Lochung unten
  c.fillStyle = 'rgba(40, 25, 12, 0.85)';
  c.beginPath();
  c.arc(100, 118, 4, 0, Math.PI * 2);
  c.fill();
}

// ---------------------------------------------------------------- Regal als Suchbild
// Herr K.s acht Sachen – und Dinge, die nicht ihm gehören. Koordinaten im 1280 × 720-Bild.
export const SHELF_SPOTS = [
  { id: 'scarf', x: 570, y: 576, w: 232, h: 122, label: 'Roter Schal', mine: true },
  { id: 'hat', x: 640, y: 58, w: 210, h: 93, label: 'Hut', mine: true },
  { id: 'glasses', x: 433, y: 239, w: 155, h: 58, label: 'Brille', mine: true },
  { id: 'umbrella', x: 367, y: 337, w: 436, h: 70, label: 'Regenschirm', mine: true },
  { id: 'gloves', x: 209, y: 448, w: 175, h: 99, label: 'Handschuhe', mine: true },
  { id: 'parcel', x: 669, y: 454, w: 105, h: 87, label: 'Päckchen', mine: true },
  { id: 'pipe', x: 797, y: 471, w: 111, h: 70, label: 'Pfeife', mine: true },
  { id: 'cane', x: 221, y: 576, w: 348, h: 110, label: 'Spazierstock', mine: true },
  { id: 'clock', x: 855, y: 70, w: 82, h: 81, label: 'Wecker' },
  { id: 'teddy', x: 1088, y: 169, w: 140, h: 128, label: 'Teddybär' },
  { id: 'camera', x: 244, y: 337, w: 105, h: 70, label: 'Kamera' },
  { id: 'shoes', x: 960, y: 326, w: 186, h: 81, label: 'Schuhe' },
  { id: 'snowglobe', x: 1146, y: 436, w: 93, h: 111, label: 'Schneekugel' },
  { id: 'lantern', x: 76, y: 163, w: 99, h: 134, label: 'Laterne' },
  { id: 'teacup', x: 1047, y: 99, w: 99, h: 52, label: 'Teetasse' },
  { id: 'notebook', x: 832, y: 599, w: 116, h: 87, label: 'Notizbuch' },
];

export const FOUND_SLIP = [
  ['hat', 'Was er zum Gruß lüftete'],
  ['glasses', 'Womit er die Welt scharf sah'],
  ['umbrella', 'Was ihn bei Regen trocken hielt'],
  ['gloves', 'Was ihm im Winter die Finger wärmte'],
  ['pipe', 'Woraus nach dem Essen Rauch aufstieg'],
  ['cane', 'Worauf er sich stützte, wenn die Beine müde wurden'],
  ['scarf', 'Was rot um seinen Hals lag'],
  ['parcel', 'Sein Weihnachtsgeschenk für einen alten Freund – mit rotem Siegel'],
];

export function drawShelf(ctx, found) {
  if (shelfImage) ctx.drawImage(shelfImage, 0, 0, 1280, 720);
  for (const spot of SHELF_SPOTS) {
    if (!found.includes(spot.id)) continue;
    ctx.save();
    ctx.strokeStyle = 'rgba(140, 255, 160, 0.85)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(spot.x + spot.w / 2, spot.y + spot.h / 2, spot.w / 2 + 4, spot.h / 2 + 4, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  const count = found.filter((id) => SHELF_SPOTS.find((s) => s.id === id)?.mine).length;
  ctx.fillStyle = 'rgba(12, 7, 4, 0.78)';
  ctx.fillRect(16, 14, 300, 40);
  text(ctx, `Fundschein: ${count} von 8 gefunden`, 166, 41, { font: `bold 19px ${PRINT}`, color: '#f6e7c1', align: 'center' });
}

// Der Fundschein als Blatt (zum Nachlesen)
export function drawFoundSlip(ctx, found = []) {
  // das Formular selbst bleibt gleich (einmal gemalt), die Haken kommen darüber
  ctx.drawImage(cachedLayer('w6-found-slip', paintFoundSlip), 0, 0, 1280, 720);
  ctx.save();
  ctx.translate(SLIP.x + SLIP.w / 2, SLIP.y + SLIP.h / 2);
  ctx.rotate(SLIP.angle);
  ctx.translate(-SLIP.w / 2, -SLIP.h / 2);
  FOUND_SLIP.forEach(([id], i) => {
    if (!found.includes(id)) return;
    const y = SLIP_ROW0 + i * SLIP_ROW;
    // Haken mit dem Bleistift, etwas über das Kästchen hinaus
    ctx.strokeStyle = 'rgba(50, 48, 56, 0.9)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(38, y - 9);
    ctx.lineTo(45, y);
    ctx.quadraticCurveTo(52, y - 18, 64, y - 26);
    ctx.stroke();
  });
  ctx.restore();
}

const SLIP = { x: 340, y: 46, w: 600, h: 628, angle: 0.012 };
const SLIP_ROW0 = 214, SLIP_ROW = 44;

function paintFoundSlip(c) {
  paper(c, SLIP.x, SLIP.y, SLIP.w, SLIP.h, {
    angle: SLIP.angle,
    seed: 61,
    tone: [246, 228, 222],
    folds: { h: [0.5] },
    inner: (k) => {
      const red = '#9b2b1e';
      // Lochrand links (zum Abheften)
      for (const hy of [150, 470]) {
        k.fillStyle = 'rgba(40, 24, 14, 0.85)';
        k.beginPath();
        k.arc(16, hy, 7, 0, Math.PI * 2);
        k.fill();
        k.strokeStyle = 'rgba(255, 255, 255, 0.4)';
        k.lineWidth = 1;
        k.beginPath();
        k.arc(16, hy, 8.5, 0.3, 2.6);
        k.stroke();
      }
      // Kopf: gedruckt, rot
      k.strokeStyle = red;
      k.lineWidth = 2.5;
      k.strokeRect(30, 22, 540, 64);
      k.lineWidth = 1;
      k.strokeRect(35, 27, 530, 54);
      text(k, 'FUNDSCHEIN', 300, 57, { font: `bold 30px ${SERIF}`, color: red, align: 'center' });
      text(k, 'Ringbahn · Fundbüro', 300, 75, { font: `italic 13px ${SERIF}`, color: red, align: 'center' });
      text(k, 'Nr. 4471', 556, 46, { font: `13px ${TYPEWRITER}`, color: red, align: 'right' });
      // Feld: Besitzer (getippt)
      text(k, 'Verlierer:', 36, 122, { font: `14px ${SERIF}`, color: red });
      k.strokeStyle = 'rgba(155, 43, 30, 0.5)';
      line(k, 110, 126, 566, 126);
      text(k, 'Herr K., Schlafwagen Abteil 4', 116, 120, { font: `18px ${TYPEWRITER}`, color: '#26221e' });
      text(k, 'Verlorene Gegenstände (vom Fahrgast selbst beschrieben):', 36, 160, { font: `italic 14px ${SERIF}`, color: red });
      // Tabelle
      k.strokeStyle = 'rgba(155, 43, 30, 0.55)';
      k.lineWidth = 1;
      const top = SLIP_ROW0 - SLIP_ROW + 14;
      for (let i = 0; i <= FOUND_SLIP.length; i++) line(k, 30, top + i * SLIP_ROW, 570, top + i * SLIP_ROW);
      line(k, 74, top, 74, top + FOUND_SLIP.length * SLIP_ROW);
      text(k, 'gef.', 52, top - 6, { font: `11px ${SERIF}`, color: red, align: 'center' });
      text(k, 'Beschreibung', 86, top - 6, { font: `11px ${SERIF}`, color: red });
      FOUND_SLIP.forEach(([, description], i) => {
        const y = SLIP_ROW0 + i * SLIP_ROW;
        k.strokeStyle = red;
        k.lineWidth = 1.4;
        k.strokeRect(42, y - 18, 20, 20);
        // lange Zeilen etwas kleiner schreiben, damit sie auf dem Zettel bleiben
        let size = 21;
        k.font = `${size}px ${HAND}`;
        while (size > 15 && k.measureText(description).width > 476) k.font = `${--size}px ${HAND}`;
        text(k, description, 86, y, { font: `${size}px ${HAND}`, color: '#1f2f6e' });
      });
      // Fußzeile und Abriss-Abschnitt
      text(k, 'Bitte am Regal ankreuzen und an der Glocke abgeben.', 300, 570, { font: `italic 14px ${SERIF}`, color: red, align: 'center' });
      k.setLineDash([3, 5]);
      k.strokeStyle = 'rgba(155, 43, 30, 0.6)';
      line(k, 10, 588, 590, 588);
      k.setLineDash([]);
      text(k, '✂', 22, 593, { font: `14px ${SERIF}`, color: red });
      text(k, 'Abschnitt für den Fahrgast · Nr. 4471', 300, 612, { font: `12px ${SERIF}`, color: red, align: 'center' });
    },
  });
}

// ---------------------------------------------------------------- Schließfächer
// Alte Gepäckschließfächer: grün emailliertes Blech mit Abplatzern, Messingschild mit Nummer,
// Münzeinwurf, Schlüsselschild, gepresste Lüftungsschlitze. Fach 12 steht nach dem Aufschließen einen
// Spalt offen (drinnen schimmert Gold); ist die Uhr genommen, steht die Tür weit offen.
export const LOCKER_SPOTS = Array.from({ length: 12 }, (_, i) => ({
  id: `locker${i + 1}`,
  x: 380 + (i % 3) * 180,
  y: 70 + Math.floor(i / 3) * 150,
  w: 160,
  h: 136,
  label: `Schließfach ${i + 1}`,
}));
const LOCKER_OUTLINE = '#141a14';

function paintLockerWall(c) {
  plank(c, 0, 0, 1280, 720, { tone: [74, 44, 24], seed: 61, vertical: true, knots: 1 });
  // Sockelleiste
  c.fillStyle = '#2a170a';
  c.fillRect(0, 676, 1280, 44);
  c.fillStyle = 'rgba(255, 210, 150, 0.15)';
  c.fillRect(0, 676, 1280, 2);
  // Wandlampe links oben mit warmem Schein
  glow(c, 250, 110, 420, '255, 196, 110', 0.35);
  c.fillStyle = '#2a1a0a';
  c.fillRect(244, 40, 12, 40);
  c.fillStyle = '#b8862f';
  c.beginPath();
  c.moveTo(214, 112);
  c.lineTo(286, 112);
  c.lineTo(268, 78);
  c.lineTo(232, 78);
  c.closePath();
  c.fill();
  c.strokeStyle = '#3a2408';
  c.lineWidth = 2;
  c.stroke();
  glow(c, 250, 118, 60, '255, 236, 190', 0.9);
  // Emailleschild rechts
  c.save();
  c.translate(1090, 150);
  c.rotate(0.02);
  c.shadowColor = 'rgba(0, 0, 0, 0.6)';
  c.shadowBlur = 12;
  c.shadowOffsetY = 5;
  c.fillStyle = '#1f3c6e';
  roundedRect(c, -120, -60, 240, 120, 10);
  c.fill();
  c.restore();
  c.save();
  c.translate(1090, 150);
  c.rotate(0.02);
  c.strokeStyle = '#f2ead8';
  c.lineWidth = 4;
  roundedRect(c, -110, -50, 220, 100, 7);
  c.stroke();
  text(c, 'GEPÄCK-', 0, -14, { font: `bold 24px ${SERIF}`, color: '#f2ead8', align: 'center' });
  text(c, 'SCHLIESSFÄCHER', 0, 14, { font: `bold 22px ${SERIF}`, color: '#f2ead8', align: 'center' });
  text(c, 'Einwurf 10 Pf', 0, 38, { font: `italic 15px ${SERIF}`, color: '#c9d4e6', align: 'center' });
  // abgeplatzte Emaille
  c.fillStyle = '#2a2a2a';
  c.beginPath();
  c.arc(98, -44, 5, 0, Math.PI * 2);
  c.arc(-104, 40, 4, 0, Math.PI * 2);
  c.fill();
  c.restore();
  vignette(c, 0, 0, 1280, 720, 0.65);

  // Schrank: dunkelgrünes Stahlgehäuse mit Nieten
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.8)';
  c.shadowBlur = 36;
  c.shadowOffsetX = 8;
  c.shadowOffsetY = 16;
  c.fillStyle = '#1e2a20';
  c.fillRect(356, 46, 568, 628);
  c.restore();
  const body = c.createLinearGradient(356, 46, 924, 674);
  body.addColorStop(0, '#34483a');
  body.addColorStop(0.5, '#25362b');
  body.addColorStop(1, '#18241c');
  c.fillStyle = body;
  c.fillRect(356, 46, 568, 628);
  fineGrain(c, 356, 46, 568, 628, { seed: 62, count: 0.006, dark: 0.25, light: 0.06 });
  c.strokeStyle = LOCKER_OUTLINE;
  c.lineWidth = 3;
  c.strokeRect(356, 46, 568, 628);
  c.fillStyle = 'rgba(255, 240, 200, 0.18)';
  c.fillRect(358, 48, 564, 2);
  for (let i = 0; i <= 8; i++) for (const y of [57, 663]) rivet(c, 366 + i * 68.5, y, 3, [120, 130, 118]);
  // Nischen (dunkle Rahmenöffnungen)
  for (const spot of LOCKER_SPOTS) {
    c.fillStyle = '#0a0c0a';
    c.fillRect(spot.x - 3, spot.y - 3, spot.w + 6, spot.h + 6);
  }
  // Licht der Lampe von links oben
  const light = c.createLinearGradient(356, 46, 924, 674);
  light.addColorStop(0, 'rgba(255, 200, 120, 0.12)');
  light.addColorStop(1, 'rgba(0, 0, 0, 0.2)');
  c.fillStyle = light;
  c.fillRect(356, 46, 568, 628);
}

// Das Innere von Fach 12: Rückwand, Seitenwände in Perspektive, Staub – wo die Uhr lag, ein sauberer Fleck
function paintLockerInside(c, spot, empty) {
  const { x, y, w, h } = spot;
  c.fillStyle = '#121410';
  c.fillRect(x, y, w, h);
  const inset = 26;
  // Rückwand
  const back = c.createLinearGradient(0, y + inset, 0, y + h - inset);
  back.addColorStop(0, '#1c201a');
  back.addColorStop(1, '#2c3028');
  c.fillStyle = back;
  c.fillRect(x + inset, y + inset * 0.8, w - inset * 2, h - inset * 1.6);
  // Boden
  c.fillStyle = '#3a3c34';
  c.beginPath();
  c.moveTo(x, y + h);
  c.lineTo(x + w, y + h);
  c.lineTo(x + w - inset, y + h - inset * 0.8);
  c.lineTo(x + inset, y + h - inset * 0.8);
  c.closePath();
  c.fill();
  // Seitenwände
  c.fillStyle = '#20241e';
  c.beginPath();
  c.moveTo(x + w, y);
  c.lineTo(x + w, y + h);
  c.lineTo(x + w - inset, y + h - inset * 0.8);
  c.lineTo(x + w - inset, y + inset * 0.8);
  c.closePath();
  c.fill();
  c.fillStyle = '#161914';
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(x + w, y);
  c.lineTo(x + w - inset, y + inset * 0.8);
  c.lineTo(x + inset, y + inset * 0.8);
  c.closePath();
  c.fill();
  // Staub auf dem Boden
  grain(c, x + 6, y + h - inset, w - 12, inset - 2, { seed: 91, count: 120, alpha: 0.35, light: true, size: 1.2 });
  if (empty) {
    // sauberer Abdruck von Uhr und Kette im Staub
    c.fillStyle = 'rgba(10, 10, 8, 0.6)';
    c.beginPath();
    c.ellipse(x + w / 2, y + h - inset * 0.45, 22, 6, 0, 0, Math.PI * 2);
    c.fill();
    c.strokeStyle = 'rgba(10, 10, 8, 0.55)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(x + w / 2 + 20, y + h - inset * 0.45);
    c.bezierCurveTo(x + w / 2 + 40, y + h - inset * 0.2, x + w / 2 + 54, y + h - inset * 0.6, x + w / 2 + 62, y + h - inset * 0.4);
    c.stroke();
  } else {
    // die Uhr liegt noch drin: Gold blitzt
    glow(c, x + w / 2, y + h - inset * 0.5, 40, '255, 210, 110', 0.7);
    c.fillStyle = '#d9a441';
    c.beginPath();
    c.ellipse(x + w / 2, y + h - inset * 0.5, 20, 6, 0, 0, Math.PI * 2);
    c.fill();
  }
  // Schatten von oben
  const shade = c.createLinearGradient(0, y, 0, y + h);
  shade.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
  shade.addColorStop(0.5, 'rgba(0, 0, 0, 0.1)');
  shade.addColorStop(1, 'rgba(0, 0, 0, 0)');
  c.fillStyle = shade;
  c.fillRect(x, y, w, h);
}

// Vorderseite einer Tür (Ursprung oben links, Breite w, Höhe h)
function lockerFace(c, w, h, n) {
  const r = seeded(n * 31 + 7);
  const paint = c.createLinearGradient(0, 0, w, h);
  paint.addColorStop(0, '#5e7a62');
  paint.addColorStop(0.5, '#4a6450');
  paint.addColorStop(1, '#33483a');
  c.fillStyle = paint;
  roundedRect(c, 0, 0, w, h, 3);
  c.fill();
  c.save();
  roundedRect(c, 0, 0, w, h, 3);
  c.clip();
  fineGrain(c, 0, 0, w, h, { seed: n * 5, count: 0.02, dark: 0.18, light: 0.08, size: 1.2 });
  // eingeprägtes Feld
  c.strokeStyle = 'rgba(255, 255, 230, 0.22)';
  c.lineWidth = 2;
  roundedRect(c, 9, 9, w - 18, h - 18, 3);
  c.stroke();
  c.strokeStyle = 'rgba(0, 0, 0, 0.35)';
  roundedRect(c, 11, 11, w - 18, h - 18, 3);
  c.stroke();
  // Abplatzer: blankes Blech mit dunklem Rand
  for (let k = 0; k < 4; k++) {
    const px = 8 + r() * (w - 16), py = 8 + r() * (h - 16), s = 1.5 + r() * 3.5;
    c.fillStyle = 'rgba(20, 26, 20, 0.7)';
    c.beginPath();
    for (let a = 0; a < 6; a++) {
      const ang = (a / 6) * Math.PI * 2, rr = s * (0.6 + r() * 0.6);
      c.lineTo(px + Math.cos(ang) * (rr + 1), py + Math.sin(ang) * (rr + 1));
    }
    c.closePath();
    c.fill();
    c.fillStyle = '#7c847a';
    c.beginPath();
    for (let a = 0; a < 6; a++) {
      const ang = (a / 6) * Math.PI * 2, rr = s * (0.5 + r() * 0.5);
      c.lineTo(px + Math.cos(ang) * rr, py + Math.sin(ang) * rr);
    }
    c.closePath();
    c.fill();
  }
  // Roststreifen unten
  for (let k = 0; k < 2; k++) {
    const rx = 20 + r() * (w - 40);
    const rust = c.createLinearGradient(0, h - 30, 0, h);
    rust.addColorStop(0, 'rgba(140, 70, 20, 0)');
    rust.addColorStop(1, 'rgba(130, 64, 18, 0.4)');
    c.fillStyle = rust;
    c.fillRect(rx, h - 34, 3 + r() * 4, 34);
  }
  // Licht von oben links
  const sheen = c.createLinearGradient(0, 0, w * 0.6, h * 0.6);
  sheen.addColorStop(0, 'rgba(255, 230, 180, 0.22)');
  sheen.addColorStop(1, 'rgba(255, 230, 180, 0)');
  c.fillStyle = sheen;
  c.fillRect(0, 0, w, h);
  c.restore();
  c.strokeStyle = LOCKER_OUTLINE;
  c.lineWidth = 2;
  roundedRect(c, 0, 0, w, h, 3);
  c.stroke();
  // Lüftungsschlitze (gepresst): Schatten oben, Licht unten
  for (let k = 0; k < 5; k++) {
    const ly = h - 58 + k * 9;
    c.fillStyle = 'rgba(10, 14, 10, 0.85)';
    roundedRect(c, 24, ly, w - 48, 4, 2);
    c.fill();
    c.fillStyle = 'rgba(255, 250, 220, 0.25)';
    c.fillRect(26, ly + 4.5, w - 52, 1);
  }
  // Nummernschild (Messing, oval, geprägte Ziffer)
  const plate = c.createLinearGradient(0, 14, 0, 46);
  plate.addColorStop(0, '#f4d98a');
  plate.addColorStop(0.5, '#c49a40');
  plate.addColorStop(1, '#7a5418');
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.55)';
  c.shadowBlur = 4;
  c.shadowOffsetY = 2;
  c.fillStyle = plate;
  c.beginPath();
  c.ellipse(46, 32, 30, 18, 0, 0, Math.PI * 2);
  c.fill();
  c.restore();
  c.strokeStyle = '#4a3008';
  c.lineWidth = 1.5;
  c.beginPath();
  c.ellipse(46, 32, 30, 18, 0, 0, Math.PI * 2);
  c.stroke();
  c.beginPath();
  c.ellipse(46, 32, 25, 14, 0, 0, Math.PI * 2);
  c.stroke();
  text(c, String(n), 47, 40, { font: `bold 21px ${SERIF}`, color: 'rgba(255, 240, 190, 0.6)', align: 'center' });
  text(c, String(n), 46, 39, { font: `bold 21px ${SERIF}`, color: '#2a1a04', align: 'center' });
  // Münzeinwurf und Schlüsselschild rechts
  const mx = w - 34;
  const box = c.createLinearGradient(mx - 16, 0, mx + 16, 0);
  box.addColorStop(0, '#d8b25c');
  box.addColorStop(1, '#6a4612');
  c.fillStyle = box;
  roundedRect(c, mx - 16, 14, 32, 54, 4);
  c.fill();
  c.strokeStyle = '#3a2406';
  c.lineWidth = 1.5;
  c.stroke();
  c.fillStyle = '#140c02';
  c.fillRect(mx - 8, 22, 16, 3);
  text(c, '10', mx, 38, { font: `bold 10px ${SERIF}`, color: '#3a2406', align: 'center' });
  c.fillStyle = '#140c02';
  c.beginPath();
  c.arc(mx, 50, 3.4, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.moveTo(mx - 2, 51);
  c.lineTo(mx + 2, 51);
  c.lineTo(mx + 3, 60);
  c.lineTo(mx - 3, 60);
  c.closePath();
  c.fill();
  // Scharniere links
  for (const hy of [16, h - 32]) {
    const hinge = c.createLinearGradient(-4, 0, 4, 0);
    hinge.addColorStop(0, '#2a302a');
    hinge.addColorStop(0.5, '#8a948a');
    hinge.addColorStop(1, '#2a302a');
    c.fillStyle = hinge;
    roundedRect(c, -4, hy, 8, 16, 3);
    c.fill();
  }
}

// Innenseite der Tür (blankes Blech mit Riegel) für die weit offene Tür
function lockerInnerFace(c, x, y, w, h) {
  c.save();
  // Trapez: Gelenkkante rechts (am Fach), freie Kante links näher am Betrachter (größer)
  c.beginPath();
  c.moveTo(x + w, y);
  c.lineTo(x + w, y + h);
  c.lineTo(x, y + h + 14);
  c.lineTo(x, y - 14);
  c.closePath();
  const g = c.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, '#6a726a');
  g.addColorStop(1, '#3a403a');
  c.shadowColor = 'rgba(0, 0, 0, 0.6)';
  c.shadowBlur = 14;
  c.shadowOffsetX = -6;
  c.fillStyle = g;
  c.fill();
  c.shadowColor = 'transparent';
  c.strokeStyle = LOCKER_OUTLINE;
  c.lineWidth = 2;
  c.stroke();
  // Schlossriegel und Kasten
  c.fillStyle = '#2a2e2a';
  c.fillRect(x + 6, y + 28, 22, 34);
  c.fillStyle = '#9aa29a';
  c.fillRect(x - 2, y + 40, 12, 8);
  c.restore();
}

// open: Fächer, deren Tür weit offen steht; ajar: Fächer, deren Tür einen Spalt offen steht
export function drawLockers(ctx, open = [], ajar = []) {
  const key = `w6-lockers-${open.join('.')}-${ajar.join('.')}`;
  ctx.drawImage(cachedLayer(key, (c) => {
    paintLockerWall(c);
    for (const spot of LOCKER_SPOTS) {
      const n = Number(spot.id.slice(6));
      if (open.includes(n)) {
        paintLockerInside(c, spot, true);
        lockerInnerFace(c, spot.x - 46, spot.y, 46, spot.h);
        continue;
      }
      if (ajar.includes(n)) {
        paintLockerInside(c, spot, false);
        // Tür einen Spalt auf: etwas schmaler, die freie Kante steht vor
        c.save();
        c.translate(spot.x, spot.y);
        c.scale(0.86, 1);
        c.shadowColor = 'rgba(0, 0, 0, 0.6)';
        c.shadowBlur = 10;
        c.shadowOffsetX = 8;
        lockerFace(c, spot.w, spot.h, n);
        c.restore();
        continue;
      }
      c.save();
      c.translate(spot.x, spot.y);
      lockerFace(c, spot.w, spot.h, n);
      c.restore();
    }
  }), 0, 0, 1280, 720);
}

// ---------------------------------------------------------------- Taschenuhr
export const WATCH = { x: 494, y: 393, r: 184 }; // Zifferblatt im Bild taschenuhr.webp
const LID = { x: 145, y: 390 };                   // Innenseite des Deckels
export const WATCH_SPOTS = [
  { id: 'hours', cx: 900, cy: 300, r: 56, label: 'Stundenrad' },
  { id: 'minutes', cx: 900, cy: 470, r: 56, label: 'Minutenrad' },
];

export function drawWatch(ctx, { hours, minutes, open, code }) {
  const { x, y, r } = WATCH;
  drawPicture(ctx, 'assets/closeups/taschenuhr.webp', 0, 0, 1280, 720);
  // Gravur im Deckel – und wenn das Fach aufspringt, der Türcode
  text(ctx, 'Für K.', LID.x, LID.y - 80, { font: `italic bold 30px ${SERIF}`, color: '#3e2606', align: 'center' });
  text(ctx, '– dein Schaffner', LID.x, LID.y - 46, { font: `italic bold 20px ${SERIF}`, color: '#3e2606', align: 'center' });
  if (open) {
    glow(ctx, LID.x, LID.y + 30, 120, '255, 230, 150', 0.35);
    text(ctx, 'Tür', LID.x, LID.y + 20, { font: `italic 22px ${SERIF}`, color: '#6b4a15', align: 'center' });
    text(ctx, code.split('').join(' '), LID.x, LID.y + 70, { font: `bold 34px ${SERIF}`, color: '#5a3a0d', align: 'center' });
  }
  // Zeiger (gebläuter Stahl, Breguet-Form) – erst der lange Minutenzeiger, darüber der Stundenzeiger
  const hourAngle = (((hours % 12) + minutes / 60) / 12) * Math.PI * 2;
  const minuteAngle = (minutes / 60) * Math.PI * 2;
  watchHand(ctx, x, y, minuteAngle, r * 0.8, 3.2, 0);
  watchHand(ctx, x, y, hourAngle, r * 0.52, 5, r * 0.36);
  const cap = ctx.createRadialGradient(x - 3, y - 3, 1, x, y, 11);
  cap.addColorStop(0, '#f8e7b0');
  cap.addColorStop(0.6, '#b98a36');
  cap.addColorStop(1, '#5a3a10');
  ctx.fillStyle = cap;
  ctx.beginPath();
  ctx.arc(x, y, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c2236';
  ctx.beginPath();
  ctx.arc(x, y, 3.5, 0, Math.PI * 2);
  ctx.fill();
  if (open) return; // aufgesprungen: nichts mehr zu stellen
  // Stellräder: gerändelte Messingkronen auf grünem Samt
  for (const spot of WATCH_SPOTS) {
    ctx.drawImage(cached('w6-crown', 160, 160, paintCrown), spot.cx - 80, spot.cy - 80);
    const label = spot.id === 'hours' ? 'Stunde' : 'Minute';
    brassPlate(ctx, spot.cx - 46, spot.cy + spot.r + 10, 92, 24);
    text(ctx, label, spot.cx, spot.cy + spot.r + 27, { font: `bold 14px ${SERIF}`, color: '#3a2508', align: 'center' });
  }
  text(ctx, 'Klick aufs Rad: weiterdrehen', 900, 640, { font: `italic 16px ${SERIF}`, color: '#e9d8b0', align: 'center' });
}

// Ein Uhrzeiger: schlanker Stiel, bei Stundenzeiger mit hohlem Apfel kurz vor der Spitze
function watchHand(ctx, x, y, angle, length, width, apple) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.shadowColor = 'rgba(40, 20, 0, 0.45)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetX = 2;
  ctx.shadowOffsetY = 3;
  const steel = ctx.createLinearGradient(-width, 0, width, 0);
  steel.addColorStop(0, '#0e1430');
  steel.addColorStop(0.5, '#3a4a86');
  steel.addColorStop(1, '#0e1430');
  ctx.fillStyle = steel;
  ctx.beginPath();
  ctx.moveTo(-width, 18);
  ctx.lineTo(-width * 0.55, -length + 8);
  ctx.lineTo(0, -length);
  ctx.lineTo(width * 0.55, -length + 8);
  ctx.lineTo(width, 18);
  ctx.closePath();
  ctx.fill();
  if (apple) {
    ctx.beginPath();
    ctx.arc(0, -apple, width * 2.6, 0, Math.PI * 2);
    ctx.arc(0, -apple, width * 1.5, 0, Math.PI * 2, true);
    ctx.fill('evenodd');
  }
  ctx.restore();
}

// Gerändelte Krone, einmal gemalt (160 × 160, Mitte 80/80, Radius 56)
function paintCrown(c) {
  const cx = 80, cy = 80, r = 56;
  c.fillStyle = 'rgba(0, 0, 0, 0.45)';
  c.beginPath();
  c.ellipse(cx + 5, cy + 8, r + 2, r, 0, 0, Math.PI * 2);
  c.fill();
  // Rändelung
  for (let i = 0; i < 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const light = 0.5 + 0.5 * Math.cos(a + 2.3);
    c.fillStyle = `rgb(${110 + light * 120}, ${78 + light * 100}, ${24 + light * 60})`;
    c.beginPath();
    c.moveTo(cx + Math.cos(a - 0.05) * (r - 8), cy + Math.sin(a - 0.05) * (r - 8));
    c.lineTo(cx + Math.cos(a - 0.04) * r, cy + Math.sin(a - 0.04) * r);
    c.lineTo(cx + Math.cos(a + 0.04) * r, cy + Math.sin(a + 0.04) * r);
    c.lineTo(cx + Math.cos(a + 0.05) * (r - 8), cy + Math.sin(a + 0.05) * (r - 8));
    c.fill();
  }
  // Deckfläche
  const face = c.createRadialGradient(cx - 16, cy - 18, 4, cx, cy, r - 6);
  face.addColorStop(0, '#fbe9b4');
  face.addColorStop(0.45, '#d5a74e');
  face.addColorStop(1, '#7a5418');
  c.fillStyle = face;
  c.beginPath();
  c.arc(cx, cy, r - 9, 0, Math.PI * 2);
  c.fill();
  // eingedrehte Kreise
  c.strokeStyle = 'rgba(90, 60, 15, 0.35)';
  c.lineWidth = 1;
  for (let k = 10; k < r - 10; k += 5) {
    c.beginPath();
    c.arc(cx, cy, k, 0, Math.PI * 2);
    c.stroke();
  }
  // Pfeil zum Drehen
  c.strokeStyle = 'rgba(60, 36, 8, 0.85)';
  c.lineWidth = 3;
  c.lineCap = 'round';
  c.beginPath();
  c.arc(cx, cy, 22, -2.4, 0.5);
  c.stroke();
  const ea = 0.5;
  const ex = cx + Math.cos(ea) * 22, ey = cy + Math.sin(ea) * 22;
  c.fillStyle = 'rgba(60, 36, 8, 0.85)';
  c.beginPath();
  c.moveTo(ex + 7, ey - 4);
  c.lineTo(ex - 6, ey - 4);
  c.lineTo(ex + 1, ey + 8);
  c.fill();
  c.fillStyle = 'rgba(255, 248, 220, 0.6)';
  c.beginPath();
  c.ellipse(cx - 18, cy - 22, 12, 6, -0.6, 0, Math.PI * 2);
  c.fill();
}
