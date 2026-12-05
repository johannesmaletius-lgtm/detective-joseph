import { drawSymbol } from '../../ui/symbols.js';
import {
  HAND, INK, PRINT, SERIF, cachedLayer, contactShadow, drawPicture, fineGrain, glow, line, paper, plank, sheet, smudge, text, vignette,
} from './common.js';

// Gezeichnetes für Wagen 7 (Barwagen): Flaschenregal mit Gläsern, Bierdeckel, Zeitung.

// ---------------------------------------------------------------- Flaschen
// level = Füllstand in Strichen (voll = 10, „ein Strich, ein Glas“), color = Inhalt.
// Bernsteinfarben: Whisky und Rum. Drei Striche fehlen: Rotwein, Kirschwasser, Whisky → nur Whisky passt zu beidem.
export const BOTTLES = [
  { id: 'redwine', name: 'Rotwein', label: 'ROTWEIN', color: 'rgba(110, 14, 34, 0.95)', level: 7, glass: '#26331f' },
  { id: 'herbal', name: 'Kräuterlikör', label: 'KRÄUTER', color: 'rgba(40, 70, 30, 0.95)', level: 9, glass: '#1d2a18' },
  { id: 'kirsch', name: 'Kirschwasser', label: 'KIRSCH', color: 'rgba(230, 240, 245, 0.35)', level: 7, glass: '#8aa0a8' },
  { id: 'whisky', name: 'Whisky', label: 'WHISKY', color: 'rgba(196, 118, 32, 0.92)', level: 7, glass: '#6e5a3a' },
  { id: 'rum', name: 'Rum', label: 'RUM', color: 'rgba(178, 98, 30, 0.92)', level: 8, glass: '#5a3a24' },
  { id: 'eggnog', name: 'Eierlikör', label: 'EIERLIKÖR', color: 'rgba(240, 210, 90, 0.97)', level: 4, glass: '#c9b98a' },
];
const BOTTLE_X = (i) => 230 + i * 150;
export const BOTTLE_SPOTS = [
  ...BOTTLES.map((bottle, i) => ({ id: bottle.id, x: BOTTLE_X(i) - 48, y: 150, w: 96, h: 330, label: bottle.name })),
  { id: 'emptyGlasses', x: 380, y: 520, w: 520, h: 120, label: 'Drei leere Gläser' },
];

export function drawBottles(ctx) {
  // Rückwand der Bar: der Barwagen unscharf dahinter, darüber warmes Licht
  ctx.save();
  ctx.beginPath();
  ctx.rect(110, 90, 1060, 580);
  ctx.clip();
  ctx.filter = 'blur(4px) brightness(0.4)';
  drawPicture(ctx, 'assets/scenes/wagon-07/background.webp', -120, -80, 1520, 860);
  ctx.filter = 'none';
  // Spiegel hinter den Flaschen
  const mirror = ctx.createLinearGradient(0, 120, 0, 480);
  mirror.addColorStop(0, 'rgba(120, 140, 150, 0.22)');
  mirror.addColorStop(1, 'rgba(40, 50, 55, 0.35)');
  ctx.fillStyle = mirror;
  ctx.fillRect(150, 120, 980, 360);
  ctx.strokeStyle = '#8a6a2a';
  ctx.lineWidth = 6;
  ctx.strokeRect(150, 120, 980, 360);
  glow(ctx, 640, 100, 560, '255, 200, 120', 0.25);
  ctx.restore();
  // Regalbretter
  shelf(ctx, 480);
  shelf(ctx, 640);
  BOTTLES.forEach((bottle, i) => drawBottle(ctx, BOTTLE_X(i), 480, bottle));
  brassPlate(ctx, 1095, 512, 'Ein Strich', 'ein Glas');
  // drei leere Gläser (Tumbler) mit bernsteinfarbenem Rest
  for (let i = 0; i < 3; i++) tumbler(ctx, 480 + i * 160, 640);
  ctx.strokeStyle = '#2a160a';
  ctx.lineWidth = 6;
  ctx.strokeRect(110, 90, 1060, 580);
}

// Messingschild unter dem Regal: wie der Barkeeper ausschenkt
function brassPlate(ctx, x, y, top, bottom) {
  ctx.save();
  ctx.strokeStyle = '#3a2410';
  ctx.lineWidth = 2;
  line(ctx, x - 34, y - 26, x - 26, y - 8);
  line(ctx, x + 34, y - 26, x + 26, y - 8);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fillRect(x - 58, y - 4, 120, 56);
  const g = ctx.createLinearGradient(0, y - 8, 0, y + 48);
  g.addColorStop(0, '#f1d58a');
  g.addColorStop(0.45, '#c9a24c');
  g.addColorStop(1, '#8a6a2a');
  ctx.fillStyle = g;
  ctx.fillRect(x - 60, y - 8, 120, 56);
  ctx.strokeStyle = '#5a3e14';
  ctx.lineWidth = 2;
  ctx.strokeRect(x - 55, y - 3, 110, 46);
  for (const [sx, sy] of [[x - 52, y], [x + 52, y], [x - 52, y + 40], [x + 52, y + 40]]) {
    ctx.fillStyle = '#6a4a1a';
    ctx.beginPath();
    ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, top, x, y + 15, { font: `bold 15px ${SERIF}`, color: '#2a1806', align: 'center' });
  text(ctx, bottom, x, y + 35, { font: `bold 15px ${SERIF}`, color: '#2a1806', align: 'center' });
  ctx.restore();
}

function shelf(ctx, y) {
  const g = ctx.createLinearGradient(0, y, 0, y + 26);
  g.addColorStop(0, '#7a4a24');
  g.addColorStop(1, '#3a1e0c');
  ctx.fillStyle = g;
  ctx.fillRect(110, y, 1060, 26);
  ctx.fillStyle = 'rgba(255, 220, 160, 0.35)';
  ctx.fillRect(110, y, 1060, 2);
  ctx.fillStyle = '#c9a24c';
  ctx.fillRect(110, y + 22, 1060, 3);
}

function tumbler(ctx, x, y) {
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x + 4, y + 2, 46, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Glas
  const glass = ctx.createLinearGradient(x - 44, 0, x + 44, 0);
  glass.addColorStop(0, 'rgba(220, 235, 240, 0.35)');
  glass.addColorStop(0.3, 'rgba(220, 235, 240, 0.08)');
  glass.addColorStop(0.7, 'rgba(220, 235, 240, 0.06)');
  glass.addColorStop(1, 'rgba(220, 235, 240, 0.3)');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(x - 44, y - 100);
  ctx.lineTo(x - 40, y - 2);
  ctx.lineTo(x + 40, y - 2);
  ctx.lineTo(x + 44, y - 100);
  ctx.closePath();
  ctx.fill();
  // bernsteinfarbener Rest
  const rest = ctx.createLinearGradient(0, y - 24, 0, y - 8);
  rest.addColorStop(0, 'rgba(230, 150, 50, 0.8)');
  rest.addColorStop(1, 'rgba(150, 80, 20, 0.85)');
  ctx.fillStyle = rest;
  ctx.beginPath();
  ctx.ellipse(x, y - 22, 39, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x - 39, y - 22, 78, 12);
  // dicker Glasboden
  ctx.fillStyle = 'rgba(210, 225, 230, 0.45)';
  ctx.fillRect(x - 40, y - 10, 80, 8);
  ctx.strokeStyle = 'rgba(235, 245, 250, 0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y - 100, 44, 6, 0, 0, Math.PI * 2);
  ctx.stroke();
  line(ctx, x - 44, y - 100, x - 40, y - 2);
  line(ctx, x + 44, y - 100, x + 40, y - 2);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.lineWidth = 3;
  line(ctx, x - 32, y - 90, x - 30, y - 30);
  ctx.restore();
}

function bottlePath(ctx, x, top, base, width) {
  ctx.beginPath();
  ctx.moveTo(x - 13, top);
  ctx.lineTo(x + 13, top);
  ctx.lineTo(x + 13, top + 70);
  ctx.quadraticCurveTo(x + width / 2, top + 88, x + width / 2, top + 122);
  ctx.lineTo(x + width / 2, base - 10);
  ctx.quadraticCurveTo(x + width / 2, base - 2, x + width / 2 - 8, base - 2);
  ctx.lineTo(x - width / 2 + 8, base - 2);
  ctx.quadraticCurveTo(x - width / 2, base - 2, x - width / 2, base - 10);
  ctx.lineTo(x - width / 2, top + 122);
  ctx.quadraticCurveTo(x - width / 2, top + 88, x - 13, top + 70);
  ctx.closePath();
}

function drawBottle(ctx, x, base, bottle) {
  const height = 300, width = 84;
  const top = base - height;
  ctx.save();
  // Schatten auf dem Brett
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.beginPath();
  ctx.ellipse(x + 6, base + 2, 46, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // Glas (dunkel am Rand, heller in der Mitte)
  bottlePath(ctx, x, top, base, width);
  const glass = ctx.createLinearGradient(x - width / 2, 0, x + width / 2, 0);
  glass.addColorStop(0, bottle.glass);
  glass.addColorStop(0.45, 'rgba(255, 255, 255, 0.12)');
  glass.addColorStop(1, bottle.glass);
  ctx.globalAlpha = 0.7;
  ctx.fillStyle = bottle.glass;
  ctx.fill();
  ctx.globalAlpha = 0.5;
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.globalAlpha = 1;
  // Inhalt: Füllstand in Strichen (10 = bis zur Schulter)
  const bodyTop = top + 124, bodyBottom = base - 8;
  const step = (bodyBottom - bodyTop) / 10;
  const liquidTop = bodyBottom - bottle.level * step;
  ctx.save();
  bottlePath(ctx, x, top, base, width - 6);
  ctx.clip();
  ctx.fillStyle = bottle.color;
  ctx.fillRect(x - width / 2, liquidTop, width, bodyBottom - liquidTop + 6);
  const depth = ctx.createLinearGradient(x - width / 2, 0, x + width / 2, 0);
  depth.addColorStop(0, 'rgba(0, 0, 0, 0.35)');
  depth.addColorStop(0.5, 'rgba(255, 230, 180, 0.12)');
  depth.addColorStop(1, 'rgba(0, 0, 0, 0.4)');
  ctx.fillStyle = depth;
  ctx.fillRect(x - width / 2, liquidTop, width, bodyBottom - liquidTop + 6);
  // Oberfläche
  ctx.fillStyle = 'rgba(255, 240, 210, 0.35)';
  ctx.beginPath();
  ctx.ellipse(x, liquidTop, width / 2 - 4, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // Etikett mit Rahmen
  // Etikett unten am Bauch – unterhalb des niedrigsten Pegels, damit jeder Füllstand frei sichtbar bleibt
  // (etwas nach links gerückt, damit die Messstriche rechts frei bleiben)
  const lh = 40, ly = base - 58, lx = x - 9, lw = 60; // ganz auf dem Glas, rechts bleibt Platz für die Striche
  const label = ctx.createLinearGradient(0, ly, 0, ly + lh);
  label.addColorStop(0, '#f6ecd0');
  label.addColorStop(1, '#dccb9e');
  ctx.fillStyle = label;
  ctx.fillRect(lx - lw / 2, ly, lw, lh);
  ctx.strokeStyle = '#8a6a2a';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(lx - lw / 2 + 3, ly + 3, lw - 6, lh - 6);
  // Schrift so groß wie möglich, lange Namen schmaler gesetzt (wie auf echten Etiketten)
  const size = bottle.label.length > 5 ? 13 : 15;
  ctx.font = `bold ${size}px ${SERIF}`;
  const squeeze = Math.min(1, (lw - 16) / ctx.measureText(bottle.label).width);
  ctx.save();
  ctx.translate(lx, ly + 20 + size * 0.35);
  ctx.scale(squeeze, 1);
  text(ctx, bottle.label, 0, 0, { font: `bold ${size}px ${SERIF}`, align: 'center' });
  ctx.restore();
  // Messstriche am Glas (1 bis 10, der oberste an der Schulter = voll), dunkel unterlegt, damit man sie überall zählen kann
  for (let i = 1; i <= 10; i++) {
    const ty = bodyBottom - i * step;
    ctx.strokeStyle = 'rgba(20, 10, 4, 0.7)';
    ctx.lineWidth = 4;
    line(ctx, x + width / 2 - 18, ty, x + width / 2 - 2, ty);
    ctx.strokeStyle = 'rgba(255, 250, 235, 0.95)';
    ctx.lineWidth = 2;
    line(ctx, x + width / 2 - 17, ty, x + width / 2 - 3, ty);
  }
  // Glanzlichter
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  line(ctx, x - width / 2 + 11, top + 132, x - width / 2 + 11, base - 34);
  ctx.lineWidth = 2;
  line(ctx, x - 7, top + 8, x - 7, top + 62);
  // Kapsel und Korken
  ctx.fillStyle = '#9a6b3c';
  ctx.fillRect(x - 11, top - 20, 22, 24);
  const foil = ctx.createLinearGradient(x - 14, 0, x + 14, 0);
  foil.addColorStop(0, '#6a1a14');
  foil.addColorStop(0.5, '#c9443a');
  foil.addColorStop(1, '#6a1a14');
  ctx.fillStyle = bottle.id === 'whisky' || bottle.id === 'rum' ? '#c9a24c' : foil;
  ctx.fillRect(x - 14, top - 4, 28, 26);
  ctx.restore();
}

// ---------------------------------------------------------------- Bierdeckel mit Strichliste
// Herr K. hat mit den Zeichen vom Türschloss aus Wagen 1 gezählt.
export const COASTER_TALLY = [
  { symbol: 'tunnel', count: 2 },
  { symbol: 'lanternLeft', count: 6 },
  { symbol: 'lanternRight', count: 9 },
  { symbol: 'tower', count: 1 },
];
export const DOOR_SYMBOLS = ['tower', 'lanternRight', 'tunnel', 'lanternLeft'];

function paintBarCounter(c) {
  // Tresen aus Mahagoni, poliert, mit Lichtspiegelung
  plank(c, 0, 0, 1280, 720, { tone: [92, 36, 22], seed: 71, knots: 1 });
  for (let k = 1; k < 5; k++) {
    c.fillStyle = 'rgba(20, 6, 2, 0.45)';
    c.fillRect(0, k * 150 - 6, 1280, 2);
  }
  glow(c, 820, 140, 520, '255, 220, 170', 0.18);
  vignette(c, 0, 0, 1280, 720, 0.7);
  // Alte Glasränder auf dem Holz
  for (const [x, y, r] of [[230, 180, 60], [1080, 560, 70], [1010, 150, 52]]) {
    c.strokeStyle = 'rgba(255, 230, 200, 0.07)';
    c.lineWidth = 5;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.stroke();
  }
  // Der Bierdeckel: Pappe mit Kante und Schatten
  const cx = 640, cy = 360, r = 270;
  contactShadow(c, cx + 14, cy + 22, r + 20, r + 10, 0.6);
  c.fillStyle = '#b8a47a';
  c.beginPath();
  c.arc(cx + 2, cy + 5, r, 0, Math.PI * 2);
  c.fill();
  const card = c.createRadialGradient(cx - 80, cy - 90, 40, cx, cy, r);
  card.addColorStop(0, '#f3e6c2');
  card.addColorStop(1, '#ddc99a');
  c.fillStyle = card;
  c.beginPath();
  c.arc(cx, cy, r, 0, Math.PI * 2);
  c.fill();
  c.save();
  c.beginPath();
  c.arc(cx, cy, r, 0, Math.PI * 2);
  c.clip();
  fineGrain(c, cx - r, cy - r, r * 2, r * 2, { seed: 72, count: 0.006, dark: 0.12, light: 0.1, size: 1.8 });
  // Wasserflecken und angestoßene Kante
  smudge(c, cx + 120, cy + 80, 110, 90, 'rgba(150, 110, 60, 0.18)');
  smudge(c, cx - 200, cy - 40, 60, 60, 'rgba(150, 110, 60, 0.12)');
  c.restore();
  // Geprägter Zackenrand
  c.strokeStyle = 'rgba(120, 90, 50, 0.35)';
  c.lineWidth = 2;
  c.beginPath();
  for (let i = 0; i <= 120; i++) {
    const a = (i / 120) * Math.PI * 2, rr = r - 6 - (i % 2) * 4;
    c.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  c.stroke();
  c.strokeStyle = '#8f2b1d';
  c.lineWidth = 8;
  c.beginPath();
  c.arc(cx, cy, r - 22, 0, Math.PI * 2);
  c.stroke();
  c.lineWidth = 2;
  c.beginPath();
  c.arc(cx, cy, r - 32, 0, Math.PI * 2);
  c.stroke();
}

// Ein nasser Glasrand genau über der Strichliste der Laterne rechts: Die Tinte ist verlaufen.
const RING = { x: 612, y: 414, r: 74 }; // berührt die Strichliste darüber (Laterne links) nicht
function paintWetRing(ctx) {
  ctx.save();
  // durchgeweichte Pappe
  smudge(ctx, RING.x, RING.y, RING.r + 6, RING.r - 10, 'rgba(150, 105, 50, 0.22)');
  ctx.beginPath();
  ctx.arc(RING.x, RING.y, RING.r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(160, 110, 50, 0.14)';
  ctx.fill();
  // verlaufene Tinte: dieselben Striche, aber zerflossen zu einem Fleck
  ctx.beginPath();
  ctx.arc(RING.x, RING.y, RING.r - 6, 0, Math.PI * 2);
  ctx.clip();
  ctx.filter = 'blur(7px)';
  ctx.globalAlpha = 0.6;
  drawTally(ctx, 540, RING.y, 9, 'rgba(38, 36, 52, 1)', 9);
  ctx.filter = 'blur(18px)';
  ctx.globalAlpha = 0.38;
  ctx.fillStyle = 'rgba(44, 42, 64, 0.8)';
  ctx.beginPath();
  ctx.ellipse(RING.x + 6, RING.y + 4, 60, 26, 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  // der Rand selbst: dunkler Ring mit einer kleinen Nase, wo das Glas verrutscht ist
  ctx.save();
  ctx.strokeStyle = 'rgba(120, 72, 28, 0.42)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(RING.x, RING.y, RING.r, 0.15, Math.PI * 1.9);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(120, 72, 28, 0.2)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(RING.x - 5, RING.y + 4, RING.r - 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

export function drawCoaster(ctx) {
  const cx = 640, cy = 360;
  ctx.drawImage(cachedLayer('w7-coaster', paintBarCounter), 0, 0, 1280, 720);
  text(ctx, 'BARWAGEN · RINGBAHN', cx, cy - 184, { font: `bold 22px ${SERIF}`, color: '#8f2b1d', align: 'center' });
  COASTER_TALLY.forEach(({ symbol, count }, i) => {
    const y = cy - 110 + i * 78;
    drawSymbol(ctx, symbol, cx - 150, y, 52, INK);
    if (symbol !== 'lanternRight') drawTally(ctx, cx - 100, y, count);
  });
  paintWetRing(ctx);
  text(ctx, 'K.', cx + 170, cy + 200, { font: `32px ${HAND}`, color: INK, align: 'center' });
}

function drawTally(ctx, x, y, count, color = INK, width = 4) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  let px = x;
  for (let group = 0; group < Math.ceil(count / 5); group++) {
    const n = Math.min(5, count - group * 5);
    const start = px;
    for (let i = 0; i < Math.min(n, 4); i++) {
      line(ctx, px, y - 22, px + 2, y + 22);
      px += 16;
    }
    if (n === 5) line(ctx, start - 8, y + 16, px - 4, y - 16); // der fünfte Strich quer durch
    px += 26;
  }
}

// ---------------------------------------------------------------- Zeitung
// Gefaltete Zeitung, einmal gemalt: Zeitungskopf mit Zierlinien, Datumsleiste, zwei Spalten, Pressefoto
export function drawPaper(ctx) {
  ctx.drawImage(cachedLayer('w7-paper', paintNewspaper), 0, 0, 1280, 720);
}

function paintNewspaper(ctx) {
  paper(ctx, 300, 46, 680, 628, {
    tone: [236, 228, 208],
    seed: 47,
    angle: -0.012,
    folds: { h: [0.5], v: [] },
    inner: (c) => {
      const W = 680;
      // Zeitungskopf
      c.strokeStyle = INK;
      c.lineWidth = 1;
      line(c, 26, 22, W - 26, 22);
      text(c, 'Unabhängiges Blatt für alle Fahrgäste', 34, 38, { font: `italic 12px ${SERIF}`, color: 'rgba(43,33,24,0.75)' });
      text(c, 'Preis: 10 Pf', W - 34, 38, { font: `italic 12px ${SERIF}`, color: 'rgba(43,33,24,0.75)', align: 'right' });
      text(c, 'Ringbahn-Kurier', W / 2, 92, { font: `bold 54px "Old English Text MT", "UnifrakturMaguntia", ${SERIF}`, align: 'center' });
      // kleine Lok-Vignetten neben dem Titel
      for (const vx of [58, W - 58]) {
        c.save();
        c.translate(vx, 74);
        c.fillStyle = INK;
        c.fillRect(-18, -4, 30, 12);
        c.fillRect(-14, -12, 10, 8);
        c.fillRect(6, -10, 6, 6);
        for (const wx of [-12, -2, 8]) {
          c.beginPath();
          c.arc(wx, 10, 4, 0, Math.PI * 2);
          c.fill();
        }
        c.restore();
      }
      c.lineWidth = 3;
      line(c, 26, 108, W - 26, 108);
      c.lineWidth = 1;
      line(c, 26, 113, W - 26, 113);
      text(c, 'Nr. 24', 34, 130, { font: `12px ${SERIF}` });
      text(c, 'Ausgabe Runde 108', W / 2, 131, { font: `italic 18px ${SERIF}`, align: 'center' });
      text(c, '24. Dezember', W - 34, 130, { font: `12px ${SERIF}`, align: 'right' });
      line(c, 26, 140, W - 26, 140);
      // Schlagzeile
      text(c, 'Wieder ein Fahrgast fort', W / 2, 186, { font: `bold 38px ${SERIF}`, align: 'center' });
      c.lineWidth = 0.8;
      line(c, W / 2 - 120, 200, W / 2 + 120, 200);
      // Spalten
      const lines = [
        'Auch in dieser Runde wird ein Fahrgast den Tunnel',
        'nicht verlassen. Der Schaffner bittet um Ruhe:',
        '„Wer gerufen wird, möge ohne Gepäck kommen.“',
      ];
      lines.forEach((value, i) => text(c, value, 40, 236 + i * 30, { font: `20px ${SERIF}` }));
      line(c, 26, 330, W - 26, 330);
      text(c, 'Kurz gemeldet', 40, 356, { font: `bold 15px ${SERIF}` });
      text(c, 'Barwagen: Musikbox defekt – nimmt nur noch Münzen.', 40, 386, { font: `19px ${SERIF}` });
      text(c, 'Speisewagen: Weihnachtsmenü wie jede Runde.', 40, 414, { font: `19px ${SERIF}` });
      line(c, 26, 432, W - 26, 432);
      // Pressefoto mit Bildunterschrift
      newsPhoto(c, 40, 448, 300, 150);
      text(c, 'Zug 24 vor dem Tunnel. Archivbild.', 40, 614, { font: `italic 11px ${SERIF}`, color: 'rgba(43,33,24,0.75)' });
      // rechte Spalte: Wetter und kleine Anzeigen
      c.lineWidth = 0.8;
      line(c, 360, 446, 360, 612);
      text(c, 'Wetter auf der Strecke:', 500, 476, { font: `italic 18px ${SERIF}`, align: 'center', color: 'rgba(43,33,24,0.85)' });
      text(c, 'Schnee, wie jede Runde.', 500, 504, { font: `italic 18px ${SERIF}`, align: 'center', color: 'rgba(43,33,24,0.85)' });
      c.strokeStyle = 'rgba(43,33,24,0.7)';
      c.strokeRect(384, 528, 232, 78);
      text(c, 'ANZEIGE', 500, 546, { font: `bold 11px ${PRINT}`, align: 'center', color: 'rgba(43,33,24,0.7)' });
      text(c, 'Fundbüro im Zug', 500, 570, { font: `bold 17px ${SERIF}`, align: 'center' });
      text(c, 'Nur gegen Fundschein.', 500, 592, { font: `italic 14px ${SERIF}`, align: 'center' });
      // Druck: leicht ungleichmäßige Schwärze
      c.fillStyle = 'rgba(236, 228, 208, 0.12)';
      for (let i = 0; i < 40; i++) c.fillRect(30 + ((i * 97) % 620), 140 + ((i * 53) % 470), 60, 2);
    },
  });
}

// Zeitungsfoto in Graustufen: der Zug vor dem Tunnel im Schnee, daneben der Turm
function newsPhoto(c, x, y, w, h) {
  c.save();
  c.beginPath();
  c.rect(x, y, w, h);
  c.clip();
  const sky = c.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, '#6e6a64');
  sky.addColorStop(0.6, '#a9a49b');
  sky.addColorStop(1, '#cfcac0');
  c.fillStyle = sky;
  c.fillRect(x, y, w, h);
  // Hügel mit Tunnelportal
  c.fillStyle = '#4c4842';
  c.beginPath();
  c.moveTo(x + 120, y + h);
  c.quadraticCurveTo(x + 190, y + 18, x + w + 10, y + 40);
  c.lineTo(x + w, y + h);
  c.closePath();
  c.fill();
  c.fillStyle = '#d8d3c9';
  c.beginPath();
  c.moveTo(x + 150, y + 62);
  c.quadraticCurveTo(x + 200, y + 22, x + w, y + 44);
  c.lineTo(x + w, y + 52);
  c.quadraticCurveTo(x + 205, y + 34, x + 150, y + 62);
  c.fill();
  c.fillStyle = '#1e1c19';
  c.beginPath();
  c.moveTo(x + 196, y + h - 22);
  c.lineTo(x + 196, y + 82);
  c.arc(x + 222, y + 82, 26, Math.PI, 0);
  c.lineTo(x + 248, y + h - 22);
  c.closePath();
  c.fill();
  // Turm links
  c.strokeStyle = '#3a3732';
  c.lineWidth = 2;
  line(c, x + 40, y + h - 30, x + 52, y + 26);
  line(c, x + 64, y + h - 30, x + 52, y + 26);
  line(c, x + 44, y + 80, x + 60, y + 80);
  line(c, x + 42, y + 96, x + 62, y + 96);
  // Schneefeld, Gleis und Zug
  c.fillStyle = '#e4e0d6';
  c.fillRect(x, y + h - 26, w, 26);
  c.strokeStyle = '#55514a';
  c.lineWidth = 1.5;
  line(c, x, y + h - 14, x + w, y + h - 14);
  c.fillStyle = '#2c2a26';
  c.fillRect(x + 92, y + h - 44, 104, 26);
  c.fillRect(x + 100, y + h - 58, 26, 14);
  c.fillRect(x + 106, y + h - 70, 8, 12);
  c.fillStyle = '#bdb8ad';
  for (let i = 0; i < 4; i++) c.fillRect(x + 134 + i * 15, y + h - 39, 9, 8);
  c.fillStyle = 'rgba(200, 196, 188, 0.7)';
  c.beginPath();
  c.ellipse(x + 112, y + h - 82, 16, 9, 0, 0, Math.PI * 2);
  c.ellipse(x + 98, y + h - 96, 12, 7, 0, 0, Math.PI * 2);
  c.fill();
  // Tannen im Schnee
  c.fillStyle = '#3a3631';
  for (const [tx, ty, ts] of [[x + 10, y + h - 24, 18], [x + 26, y + h - 22, 24], [x + 76, y + h - 26, 16], [x + w - 20, y + h - 24, 20]]) {
    c.beginPath();
    c.moveTo(tx, ty - ts * 2);
    c.lineTo(tx + ts * 0.55, ty);
    c.lineTo(tx - ts * 0.55, ty);
    c.fill();
  }
  // Steinbogen ums Portal
  c.strokeStyle = '#8a857b';
  c.lineWidth = 4;
  c.beginPath();
  c.arc(x + 222, y + 82, 30, Math.PI, 0);
  c.stroke();
  // Druckraster: feine Punkte, wie in einer alten Zeitung
  c.fillStyle = 'rgba(30, 28, 24, 0.12)';
  for (let py = y + 2; py < y + h; py += 4) for (let px = x + ((py / 4) % 2) * 2; px < x + w; px += 4) c.fillRect(px, py, 1, 1);
  c.restore();
  c.strokeStyle = 'rgba(43, 33, 24, 0.6)';
  c.lineWidth = 1;
  c.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
}
