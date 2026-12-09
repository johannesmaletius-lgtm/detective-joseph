import {
  HAND, INK, PRINT, SERIF, cachedLayer, contactShadow, drawPicture, fineGrain, glow, line, plank, rivet, roundedRect, sheet, text, vignette,
} from './common.js';

// Gezeichnetes für Wagen 11 (Uhrenwagen): die Wand voller Uhren (eine geht mit dem Mond),
// die Rundenuhr, Standuhr und Kuckucksuhr zum Stellen.

export const CALL_MINUTE = 50;  // so weit ist die Rundenuhr, wenn der Ruf kommt (von 60)
export const RATES = { grandfather: 1.5, cuckoo: 0.5 }; // Minuten je Rundenminute
export const TARGET = { grandfather: 45, cuckoo: 35 };  // so müssen sie beim Verlassen des Tunnels stehen

// ---------------------------------------------------------------- Wand voller Uhren
const KINDS = ['stopped', 'ticking', 'moon', 'backward', 'stopped', 'fast', 'ticking', 'stopped', 'backward'];
const STOPPED = [[10, 10], [3, 40], [7, 25]];

export function clockSpots() {
  return KINDS.map((kind, i) => ({
    id: `c${i}`, kind,
    cx: [381, 639, 896][i % 3], cy: [153, 364, 578][Math.floor(i / 3)], r: 74, // Zifferblätter im Bild uhrenwand.webp
    label: 'Uhr',
  }));
}

export function drawClockWall(ctx, { progress, age }) {
  drawPicture(ctx, 'assets/closeups/uhrenwand.webp', 0, 0, 1280, 720);
  let stoppedIndex = 0;
  for (const spot of clockSpots()) {
    const { cx, cy, r, kind } = spot;
    // Von außen sieht die Rundenuhr aus wie die anderen: nur ein einzelner Zeiger, der ganz langsam wandert
    // (einmal herum pro Runde). Eine stehen gebliebene Uhr hat auch nur noch einen Zeiger – genau hinsehen!
    if (kind === 'moon' || (kind === 'stopped' && stoppedIndex === 0)) {
      if (kind === 'stopped') stoppedIndex++;
      ticks(ctx, cx, cy, r);
      const angle = kind === 'moon' ? progress * Math.PI * 2 - Math.PI / 2 : 0.35 * Math.PI * 2 - Math.PI / 2;
      ctx.strokeStyle = INK;
      ctx.lineCap = 'round';
      ctx.lineWidth = 4;
      line(ctx, cx, cy, cx + Math.cos(angle) * r * 0.8, cy + Math.sin(angle) * r * 0.8);
      ctx.fillStyle = INK;
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fill();
      continue;
    }
    ticks(ctx, cx, cy, r);
    let hour, minute, second = null;
    if (kind === 'stopped') {
      [hour, minute] = STOPPED[stoppedIndex++ % STOPPED.length];
    } else if (kind === 'ticking') {
      hour = 11; minute = 40 + age / 60; second = Math.floor(age) % 60;
    } else if (kind === 'backward') {
      hour = 4; minute = 30 - age * 2; second = (60 - (Math.floor(age * 2) % 60)) % 60;
    } else {
      hour = (age * 0.5) % 12; minute = (age * 6) % 60;
    }
    hands(ctx, cx, cy, r, hour, minute, second);
  }
  // Die Frage („Welche geht mit dem Mond?“) steht in der Hilfezeile ganz unten – sonst lägen zwei Zeilen übereinander.
}

function ticks(ctx, cx, cy, r, color = INK) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    line(ctx, cx + Math.cos(a) * r * 0.82, cy + Math.sin(a) * r * 0.82, cx + Math.cos(a) * r * 0.94, cy + Math.sin(a) * r * 0.94);
  }
}

function face(ctx, cx, cy, r, color = '#efe3c2') {
  ctx.fillStyle = '#5a3416';
  ctx.beginPath();
  ctx.arc(cx, cy, r + 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    line(ctx, cx + Math.cos(a) * r * 0.82, cy + Math.sin(a) * r * 0.82, cx + Math.cos(a) * r * 0.94, cy + Math.sin(a) * r * 0.94);
  }
}

function hands(ctx, cx, cy, r, hour, minute, second) {
  const ha = ((hour % 12) + minute / 60) / 12 * Math.PI * 2 - Math.PI / 2;
  const ma = (minute / 60) * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = INK;
  ctx.lineCap = 'round';
  ctx.lineWidth = 6;
  line(ctx, cx, cy, cx + Math.cos(ha) * r * 0.5, cy + Math.sin(ha) * r * 0.5);
  ctx.lineWidth = 4;
  line(ctx, cx, cy, cx + Math.cos(ma) * r * 0.78, cy + Math.sin(ma) * r * 0.78);
  if (second !== null) {
    const sa = (second / 60) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = '#a12218';
    ctx.lineWidth = 2;
    line(ctx, cx, cy, cx + Math.cos(sa) * r * 0.86, cy + Math.sin(sa) * r * 0.86);
  }
  ctx.fillStyle = INK;
  ctx.beginPath();
  ctx.arc(cx, cy, 5, 0, Math.PI * 2);
  ctx.fill();
}

// Die Rundenuhr: ein Zeiger, einmal herum pro Runde. Oben „Tunnel“, roter Strich beim Ruf.
export function drawRoundClock(ctx, cx, cy, r, progress, { big = false, bare = false, labelGap = 18 } = {}) {
  if (bare) ticks(ctx, cx, cy, r, '#d9c88a');
  else face(ctx, cx, cy, r, '#d9d2c0');
  if (!bare) {
  ctx.save();
  // Nachthimmel im Zifferblatt
  ctx.fillStyle = '#1c2340';
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f4ecc8';
  for (let i = 0; i < 14; i++) ctx.fillRect(cx + Math.cos(i * 2.3) * r * 0.55, cy + Math.sin(i * 1.7) * r * 0.5, 2, 2);
  ctx.restore();
  }
  // Tunnel oben
  ctx.fillStyle = '#20160e';
  ctx.beginPath();
  ctx.arc(cx, cy - r * 0.84, r * 0.13, Math.PI, 0);
  ctx.fill();
  // Ruf-Strich
  const ca = (CALL_MINUTE / 60) * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = '#c0281e';
  ctx.lineWidth = big ? 8 : 5;
  line(ctx, cx + Math.cos(ca) * r * 0.74, cy + Math.sin(ca) * r * 0.74, cx + Math.cos(ca) * r * 0.98, cy + Math.sin(ca) * r * 0.98);
  if (big) {
    text(ctx, 'Tunnel', cx, cy - r - labelGap, { font: `bold 20px ${PRINT}`, color: '#f3e2b4', align: 'center' });
    text(ctx, 'Ruf', cx + Math.cos(ca) * (r + labelGap + 16), cy + Math.sin(ca) * (r + labelGap + 16) + 6, { font: `bold 20px ${HAND}`, color: '#ff8a70', align: 'center' });
    for (let m = 10; m < 60; m += 10) {
      const a = (m / 60) * Math.PI * 2 - Math.PI / 2;
      text(ctx, String(m), cx + Math.cos(a) * r * 0.62, cy + Math.sin(a) * r * 0.62 + 6, { font: `16px ${SERIF}`, color: '#e9dfc0', align: 'center' });
    }
  }
  // der Zeiger mit dem Mond
  const a = progress * Math.PI * 2 - Math.PI / 2;
  ctx.strokeStyle = '#e8d9a8';
  ctx.lineWidth = 4;
  line(ctx, cx, cy, cx + Math.cos(a) * r * 0.7, cy + Math.sin(a) * r * 0.7);
  ctx.fillStyle = '#f7f0cf';
  ctx.beginPath();
  ctx.arc(cx + Math.cos(a) * r * 0.7, cy + Math.sin(a) * r * 0.7, r * 0.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1c2340';
  ctx.beginPath();
  ctx.arc(cx + Math.cos(a) * r * 0.7 + r * 0.04, cy + Math.sin(a) * r * 0.7 - r * 0.02, r * 0.08, 0, Math.PI * 2);
  ctx.fill();
}

// Wand mit Holzvertäfelung für die Nahansichten der Uhren
function wall(c, seed) {
  plank(c, 0, 0, 1280, 720, { tone: [74, 42, 22], seed, vertical: true, knots: 0 });
  for (let x = 30; x < 1280; x += 140) {
    c.fillStyle = 'rgba(0, 0, 0, 0.3)';
    c.fillRect(x, 0, 3, 720);
  }
  glow(c, 640, 120, 600, '255, 210, 140', 0.12);
  vignette(c, 0, 0, 1280, 720, 0.7);
}

// Messinglünette mit Glasscheibe (Glanz) um ein Zifferblatt
function bezel(c, cx, cy, r, width = 20) {
  c.save();
  c.shadowColor = 'rgba(0, 0, 0, 0.7)';
  c.shadowBlur = 30;
  c.shadowOffsetY = 12;
  const g = c.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  g.addColorStop(0, '#fbe6a4');
  g.addColorStop(0.4, '#c49a40');
  g.addColorStop(0.7, '#8a6420');
  g.addColorStop(1, '#4a3008');
  c.fillStyle = g;
  c.beginPath();
  c.arc(cx, cy, r + width, 0, Math.PI * 2);
  c.fill();
  c.restore();
  c.strokeStyle = 'rgba(255, 240, 190, 0.6)';
  c.lineWidth = 2;
  c.beginPath();
  c.arc(cx, cy, r + width - 3, Math.PI * 0.9, Math.PI * 1.6);
  c.stroke();
  c.strokeStyle = 'rgba(40, 24, 4, 0.7)';
  c.beginPath();
  c.arc(cx, cy, r + 4, 0, Math.PI * 2);
  c.stroke();
}

function glassGlare(c, cx, cy, r) {
  c.save();
  c.beginPath();
  c.arc(cx, cy, r, 0, Math.PI * 2);
  c.clip();
  const g = c.createLinearGradient(cx - r, cy - r, cx + r * 0.2, cy + r * 0.2);
  g.addColorStop(0, 'rgba(255, 255, 255, 0.16)');
  g.addColorStop(0.5, 'rgba(255, 255, 255, 0.04)');
  g.addColorStop(0.51, 'rgba(255, 255, 255, 0)');
  c.fillStyle = g;
  c.fillRect(cx - r, cy - r, r * 2, r * 2);
  c.restore();
}

function paintRoundClockCard(c) {
  wall(c, 111);
  bezel(c, 640, 350, 218, 24);
  for (let i = 0; i < 4; i++) rivet(c, 640 + Math.cos(i * Math.PI / 2 + Math.PI / 4) * 230, 350 + Math.sin(i * Math.PI / 2 + Math.PI / 4) * 230, 4, [150, 120, 50]);
}

export function drawRoundClockCard(ctx, progress) {
  ctx.drawImage(cachedLayer('w11-roundcard', paintRoundClockCard), 0, 0, 1280, 720);
  drawRoundClock(ctx, 640, 350, 210, progress, { big: true, labelGap: 50 });
  glassGlare(ctx, 640, 350, 218);
  text(ctx, 'Ein Zeiger, einmal herum pro Runde. Oben der Tunnel.', 640, 630, { font: `16px ${PRINT}`, color: '#e9d8b0', align: 'center' });
}

// ---------------------------------------------------------------- Standuhr / Kuckucksuhr stellen
export const SET_SPOTS = [
  { id: 'plus', x: 760, y: 560, w: 120, h: 70, label: 'Minutenzeiger vor (5 Minuten)' },
  { id: 'minus', x: 400, y: 560, w: 120, h: 70, label: 'Minutenzeiger zurück (5 Minuten)' },
];

function paintSetClock(c, cuckoo) {
  wall(c, cuckoo ? 112 : 113);
  contactShadow(c, 640, 676, 300, 22, 0.6);
  if (cuckoo) {
    // Kuckucksuhr: geschnitztes Häuschen mit Dach, Laub und Vogeltürchen
    c.save();
    c.shadowColor = 'rgba(0, 0, 0, 0.7)';
    c.shadowBlur = 30;
    c.shadowOffsetY = 12;
    c.fillStyle = '#4a2810';
    c.fillRect(420, 150, 440, 520);
    c.restore();
    plank(c, 420, 150, 440, 520, { tone: [128, 76, 36], seed: 114, vertical: true, knots: 2 });
    // Dach mit Schindeln
    c.save();
    c.beginPath();
    c.moveTo(370, 226); c.lineTo(640, 46); c.lineTo(910, 226); c.lineTo(880, 240); c.lineTo(640, 80); c.lineTo(400, 240); c.closePath();
    c.shadowColor = 'rgba(0, 0, 0, 0.6)';
    c.shadowBlur = 14;
    c.shadowOffsetY = 6;
    c.fillStyle = '#5c2e12';
    c.fill();
    c.restore();
    c.save();
    c.beginPath();
    c.moveTo(370, 226); c.lineTo(640, 46); c.lineTo(910, 226); c.lineTo(880, 240); c.lineTo(640, 80); c.lineTo(400, 240); c.closePath();
    c.clip();
    for (let k = 0; k < 40; k++) {
      c.strokeStyle = 'rgba(30, 12, 2, 0.5)';
      c.lineWidth = 1.5;
      line(c, 360 + k * 14, 60, 360 + k * 14 - 30, 260);
    }
    c.restore();
    c.fillStyle = 'rgba(255, 210, 150, 0.25)';
    c.beginPath();
    c.moveTo(370, 226); c.lineTo(640, 46); c.lineTo(644, 52); c.lineTo(376, 230); c.closePath();
    c.fill();
    // Giebelfeld mit Türchen und Kuckuck
    c.fillStyle = '#6a3a18';
    c.beginPath();
    c.moveTo(420, 230); c.lineTo(640, 82); c.lineTo(860, 230); c.closePath();
    c.fill();
    c.fillStyle = '#1e1008';
    roundedRect(c, 614, 98, 52, 50, 6);
    c.fill();
    c.fillStyle = '#7a4a1e';
    c.fillRect(590, 100, 22, 46);
    c.fillStyle = '#e7c23a';
    c.beginPath();
    c.ellipse(640, 124, 15, 12, 0, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#b8842a';
    c.beginPath();
    c.moveTo(653, 120); c.lineTo(668, 125); c.lineTo(653, 130); c.closePath();
    c.fill();
    c.fillStyle = '#1e1008';
    c.beginPath();
    c.arc(645, 120, 2.5, 0, Math.PI * 2);
    c.fill();
    // Geschnitztes Laub links und rechts
    for (const side of [-1, 1]) {
      for (let k = 0; k < 6; k++) {
        const lx = 640 + side * (240 + (k % 2) * 16), ly = 270 + k * 62;
        c.save();
        c.translate(lx, ly);
        c.rotate(side * (0.5 + (k % 3) * 0.3));
        c.fillStyle = k % 2 ? '#6a3c16' : '#7e4a1c';
        c.beginPath();
        c.ellipse(0, 0, 30, 14, 0, 0, Math.PI * 2);
        c.fill();
        c.strokeStyle = 'rgba(30, 12, 2, 0.6)';
        c.lineWidth = 1.5;
        line(c, -26, 0, 26, 0);
        c.restore();
      }
    }
  } else {
    // Standuhr: Haube mit Säulen, Mahagoni
    c.save();
    c.shadowColor = 'rgba(0, 0, 0, 0.7)';
    c.shadowBlur = 30;
    c.shadowOffsetY = 12;
    c.fillStyle = '#2a1408';
    c.fillRect(400, 60, 480, 620);
    c.restore();
    plank(c, 400, 60, 480, 620, { tone: [96, 40, 22], seed: 115, vertical: true, knots: 1 });
    // Bogen oben
    c.fillStyle = '#5a2410';
    c.beginPath();
    c.moveTo(380, 120); c.quadraticCurveTo(640, 10, 900, 120); c.lineTo(900, 136); c.lineTo(380, 136); c.closePath();
    c.fill();
    c.fillStyle = 'rgba(255, 210, 160, 0.25)';
    c.fillRect(380, 134, 520, 2);
    // Säulen mit Messingkapitellen
    for (const x of [420, 860]) {
      const col = c.createLinearGradient(x - 14, 0, x + 14, 0);
      col.addColorStop(0, '#3a160a');
      col.addColorStop(0.4, '#8a3a1c');
      col.addColorStop(1, '#2a0e06');
      c.fillStyle = col;
      c.fillRect(x - 14, 150, 28, 400);
      for (const y of [140, 550]) {
        const cap = c.createLinearGradient(0, y, 0, y + 14);
        cap.addColorStop(0, '#f2d98c');
        cap.addColorStop(1, '#7a5a1a');
        c.fillStyle = cap;
        c.fillRect(x - 20, y, 40, 14);
      }
    }
  }
}

// Zifferblatt: Emaille mit Minutenkranz und Messingrand
function fancyFace(ctx, cx, cy, r) {
  bezel(ctx, cx, cy, r, 18);
  const dial = ctx.createRadialGradient(cx - r * 0.2, cy - r * 0.2, r * 0.1, cx, cy, r);
  dial.addColorStop(0, '#fbf4de');
  dial.addColorStop(1, '#dccfa8');
  ctx.fillStyle = dial;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
  fineGrain(ctx, cx - r, cy - r, r * 2, r * 2, { seed: 11, count: 0.002, dark: 0.08, light: 0.04 });
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.94, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.86, 0, Math.PI * 2);
  ctx.stroke();
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2;
    ctx.lineWidth = i % 5 ? 1.2 : 3.5;
    const inner = i % 5 ? 0.88 : 0.84;
    line(ctx, cx + Math.cos(a) * r * inner, cy + Math.sin(a) * r * inner, cx + Math.cos(a) * r * 0.94, cy + Math.sin(a) * r * 0.94);
  }
}

// Zeiger aus gebläutem Stahl
function fancyHands(ctx, cx, cy, r, hour, minute) {
  const ha = ((hour % 12) + minute / 60) / 12 * Math.PI * 2;
  const ma = (minute / 60) * Math.PI * 2;
  const hand = (angle, length, width) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetX = 3;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = '#1c2236';
    ctx.beginPath();
    ctx.moveTo(-width * 0.4, r * 0.12);
    ctx.lineTo(-width * 0.4, -length * 0.62);
    ctx.quadraticCurveTo(-width * 1.6, -length * 0.74, 0, -length);
    ctx.quadraticCurveTo(width * 1.6, -length * 0.74, width * 0.4, -length * 0.62);
    ctx.lineTo(width * 0.4, r * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  hand(ha, r * 0.52, 8);
  hand(ma, r * 0.8, 6);
  const g = ctx.createRadialGradient(cx - 2, cy - 2, 1, cx, cy, 9);
  g.addColorStop(0, '#fbe6a4');
  g.addColorStop(1, '#7a5a1a');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, 9, 0, Math.PI * 2);
  ctx.fill();
}

// Messing-Druckknopf mit Gravur
function brassButton(ctx, spot, label) {
  const { x, y, w, h } = spot;
  ctx.save();
  ctx.shadowColor = 'rgba(0, 0, 0, 0.6)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 5;
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#f6de94');
  g.addColorStop(0.5, '#c49a40');
  g.addColorStop(1, '#6a4a14');
  ctx.fillStyle = g;
  roundedRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(60, 40, 8, 0.7)';
  ctx.lineWidth = 2;
  roundedRect(ctx, x + 5, y + 5, w - 10, h - 10, 9);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255, 248, 220, 0.35)';
  ctx.fillRect(x + 12, y + 4, w - 24, 2);
  text(ctx, label, x + w / 2, y + 44, { font: `bold 22px ${PRINT}`, color: 'rgba(255, 240, 200, 0.6)', align: 'center' });
  text(ctx, label, x + w / 2 - 1, y + 43, { font: `bold 22px ${PRINT}`, color: '#3a2608', align: 'center' });
}

export function drawSetClock(ctx, which, minute, running) {
  const cuckoo = which === 'cuckoo';
  ctx.drawImage(cachedLayer(`w11-set-${which}`, (c) => paintSetClock(c, cuckoo)), 0, 0, 1280, 720);
  fancyFace(ctx, 640, 340, 170);
  // Minutenzahlen
  for (let m = 0; m < 60; m += 15) {
    const a = (m / 60) * Math.PI * 2 - Math.PI / 2;
    text(ctx, m === 0 ? '12' : String(m / 5), 640 + Math.cos(a) * 118, 340 + Math.sin(a) * 118 + 10, { font: `bold 30px ${SERIF}`, color: INK, align: 'center' });
  }
  fancyHands(ctx, 640, 340, 170, cuckoo ? 11 : 2, minute);
  glassGlare(ctx, 640, 340, 170);
  for (const spot of SET_SPOTS) brassButton(ctx, spot, spot.id === 'plus' ? '⟳ vor' : '⟲ zurück');
  // Anzeige der Minuten in einem kleinen Emailleschild
  ctx.fillStyle = '#efe6cf';
  roundedRect(ctx, 584, 568, 112, 50, 8);
  ctx.fill();
  ctx.strokeStyle = '#1c2a52';
  ctx.lineWidth = 2;
  roundedRect(ctx, 588, 572, 104, 42, 6);
  ctx.stroke();
  text(ctx, `:${String(minute).padStart(2, '0')}`, 640, 604, { font: `bold 30px ${PRINT}`, color: '#1c2a52', align: 'center' });
  text(ctx, cuckoo ? 'Kuckucksuhr – geht nur halb so schnell' : 'Standuhr – geht anderthalbmal so schnell', 640, 656, { font: `16px ${PRINT}`, color: '#f3e2b4', align: 'center' });
  if (running) text(ctx, 'läuft erst nach dem nächsten Tunnel von hier los', 640, 30, { font: `italic 16px ${SERIF}`, color: '#f3e2b4', align: 'center' });
}

// Alle Nahansichten einmal unsichtbar vorzeichnen, damit beim ersten Öffnen nichts hakt
// (Bilder entpacken, Zwischenspeicher füllen)
export function warmUpWagon11() {
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  const ctx = canvas.getContext('2d');
  drawSetClock(ctx, 'grandfather', 0, false);
  drawSetClock(ctx, 'cuckoo', 0, false);
  drawClockWall(ctx, { progress: 0, age: 1 });
  drawRoundClockCard(ctx, 0);
  drawTickNote(ctx);
}

export function drawTickNote(ctx) {
  sheet(ctx, 380, 150, 520, 400, {
    angle: 0.02,
    inner: (c) => {
      text(c, 'Meine Uhren – nicht vergessen!', 260, 54, { font: `bold 24px ${HAND}`, align: 'center' });
      const rows = [
        'Standuhr: 1½-mal so schnell.',
        'Kuckucksuhr: halb so schnell.',
        'Beide schlagen zur vollen Stunde.',
        'Sie laufen los, wenn wir aus',
        'dem Tunnel kommen. Vorher stehen sie.',
        'Der Ruf: Rundenuhr auf dem roten Strich.',
      ];
      rows.forEach((row, i) => text(c, row, 36, 112 + i * 44, { font: `21px ${HAND}` }));
    },
  });
}

// Pendel der Standuhr – schwingt, wenn sie läuft
// ---------------------------------------------------------------- Uhren im Wagen (bewegt)
// Alle Maße in Pixeln des Hintergrundbilds (1536 × 1024), genau auf die gemalten Uhren vermessen;
// inImage() rechnet sie in den Spielausschnitt um (wie background() in wagonKit.js).
const GF = { x: 339.5, y: 205.5, rx: 42, ry: 49, colors: ['#eec270', '#fbca6c', '#f1bd66'] }; // Standuhr
const CK = { x: 1274, y: 211.5, rx: 30, ry: 35, colors: ['#e6bb72', '#f8c66e', '#eebe74'] };   // Kuckucksuhr
const PENDULUM = { x: 333, y: 300, length: 140, bob: 22 };

function inImage(ctx, paint) {
  ctx.save();
  ctx.translate(0, -40);
  ctx.scale(1280 / 1536, 1280 / 1536);
  paint();
  ctx.restore();
}

// Bildpunkt → Spielpunkt (für Effekte, die nicht mitskaliert werden)
export function clockPoint(which) {
  const c = which === 'cuckoo' ? CK : GF;
  return { x: c.x * 1280 / 1536, y: c.y * 1280 / 1536 - 40 };
}

// Zifferblatt genau über das gemalte (leicht oval), mit eigenen Zeigern
function wallDial(ctx, c, minute, hour) {
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.scale(1, c.ry / c.rx);
  const r = c.rx;
  const paper = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  paper.addColorStop(0, c.colors[0]);
  paper.addColorStop(0.85, c.colors[1]);
  paper.addColorStop(1, c.colors[2]);
  ctx.fillStyle = paper;
  ctx.beginPath();
  ctx.arc(0, 0, r + 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2b1a0c';
  for (let i = 0; i < 12; i++) {
    ctx.lineWidth = r * (i % 3 ? 0.05 : 0.065);
    for (const offset of i === 0 ? [-r * 0.05, r * 0.05] : [0]) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 6);
      line(ctx, offset, -r * 0.72, offset, -r * 0.88);
      ctx.restore();
    }
  }
  const hand = (angle, length, width) => {
    ctx.save();
    ctx.rotate(angle);
    ctx.fillStyle = '#22140a';
    ctx.beginPath();
    ctx.moveTo(-width, length * 0.12);
    ctx.lineTo(-width * 0.8, -length * 0.7);
    ctx.lineTo(0, -length);
    ctx.lineTo(width * 0.8, -length * 0.7);
    ctx.lineTo(width, length * 0.12);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  hand(((hour % 12) + minute / 60) * Math.PI / 6, r * 0.52, r * 0.07);
  hand((minute * Math.PI) / 30, r * 0.78, r * 0.05);
  const hub = ctx.createRadialGradient(-r * 0.03, -r * 0.03, 0, 0, 0, r * 0.1);
  hub.addColorStop(0, '#e9c46a');
  hub.addColorStop(1, '#5a3a10');
  ctx.fillStyle = hub;
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.09, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Pendel der Standuhr: das gemalte Fenster wird überdeckt und das Pendel neu gezeichnet
function pendulum(ctx, angle) {
  ctx.save();
  ctx.fillStyle = '#2a1a10';
  ctx.beginPath();
  ctx.moveTo(302, 320);
  ctx.quadraticCurveTo(333, 288, 364, 320);
  ctx.lineTo(364, 480);
  ctx.lineTo(302, 480);
  ctx.closePath();
  ctx.fill();
  ctx.clip();
  const { x, y, length, bob } = PENDULUM;
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.strokeStyle = '#c9952f';
  ctx.lineWidth = 5;
  line(ctx, 0, 0, 0, length);
  const brass = ctx.createRadialGradient(-6, length - 6, 2, 0, length, bob);
  brass.addColorStop(0, '#fff2a8');
  brass.addColorStop(0.4, '#e2b23a');
  brass.addColorStop(1, '#7a5410');
  ctx.fillStyle = brass;
  ctx.beginPath();
  ctx.arc(0, length, bob, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#5a3c0a';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
  // Glas des Uhrkastens
  const glare = ctx.createLinearGradient(302, 0, 364, 0);
  glare.addColorStop(0, 'rgba(255,255,255,0)');
  glare.addColorStop(0.3, 'rgba(255,255,255,0.06)');
  glare.addColorStop(0.5, 'rgba(255,255,255,0)');
  ctx.fillStyle = glare;
  ctx.fillRect(302, 290, 62, 190);
}

// Der Kuckuck kommt aus der gemalten Türöffnung (out: 0 drinnen … 1 ganz draußen)
function cuckooBird(ctx, out) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(1255, 158);
  ctx.lineTo(1255, 133);
  ctx.arc(1270, 133, 15, Math.PI, 0);
  ctx.lineTo(1285, 158);
  ctx.closePath();
  const inside = ctx.createLinearGradient(0, 118, 0, 158);
  inside.addColorStop(0, '#0e0603');
  inside.addColorStop(1, '#2a1408');
  ctx.fillStyle = inside;
  ctx.fill();
  ctx.restore();
  const scale = 1 + out * 0.45;
  ctx.save();
  ctx.translate(1268 - out * 20, 146 + out * 2);
  ctx.scale(scale, scale);
  ctx.strokeStyle = '#5a3208';
  ctx.lineWidth = 1.2;
  ctx.fillStyle = '#b8861c';
  ctx.beginPath();
  ctx.moveTo(8, 2);
  ctx.lineTo(17, -2);
  ctx.lineTo(16, 6);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  const body = ctx.createRadialGradient(-3, -2, 1, 0, 2, 12);
  body.addColorStop(0, '#ffe680');
  body.addColorStop(1, '#e0a61e');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(1, 3, 11, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#c99320';
  ctx.beginPath();
  ctx.ellipse(4, 3, 6, 4, 0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffe070';
  ctx.beginPath();
  ctx.arc(-7, -5, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  const open = Math.sin(out * Math.PI) * 2;
  ctx.fillStyle = '#e06a20';
  ctx.beginPath();
  ctx.moveTo(-12, -6);
  ctx.lineTo(-19, -6 - open);
  ctx.lineTo(-12, -4);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-12, -4);
  ctx.lineTo(-18, -3 + open);
  ctx.lineTo(-12, -3);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#1a0e06';
  ctx.beginPath();
  ctx.arc(-8.5, -6.5, 1.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Standuhr und Kuckucksuhr im Wagen: { swing (Pendelwinkel), grandfather, cuckoo (Minuten), bird (0…1) }
export function drawWagonClocks(ctx, { swing, grandfather, cuckoo, bird }) {
  inImage(ctx, () => {
    pendulum(ctx, swing);
    wallDial(ctx, GF, grandfather, 11 + grandfather / 60);
    wallDial(ctx, CK, cuckoo, 11 + cuckoo / 60);
    if (bird > 0) cuckooBird(ctx, bird);
  });
}

// ---------------------------------------------------------------- Der Schlag beim Ruf (Ebene über allem)
const CALL = '„Fahrgast Tick, bitte zum Tunnel …“';

// fx: { freeze, strikes: [Zeitpunkte], call, gear } – alles Zeitpunkte (Sekunden) auf der Uhr time
export function drawStrike(ctx, fx, time) {
  // Erstarren kurz vor dem Ruf: Farbe weicht, schwarze Balken
  const since = (at) => (at == null ? -1 : time - at);
  const freeze = since(fx.freeze);
  let bars = 0;
  if (freeze >= 0) bars = Math.min(1, freeze / 0.7);
  if (fx.release != null) bars *= Math.max(0, 1 - since(fx.release) / 0.6);
  if (bars > 0) {
    ctx.save();
    ctx.globalAlpha = bars * 0.35; // graubrauner Schleier statt Entsättigen (Mischmodus kostet viel)
    ctx.fillStyle = '#4a4540';
    ctx.fillRect(0, 0, 1280, 720);
    ctx.restore();
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, 1280, 64 * bars);
    ctx.fillRect(0, 720 - 64 * bars, 1280, 64 * bars);
  }
  // Schläge: Lichtblitz und Schallringe um beide Uhren
  for (const at of fx.strikes ?? []) {
    const age = since(at);
    if (age < 0 || age > 1.4) continue;
    if (age < 0.25) {
      ctx.fillStyle = `rgba(255, 240, 200, ${(1 - age / 0.25) * 0.45})`;
      ctx.fillRect(0, 0, 1280, 720);
    }
    for (const which of ['grandfather', 'cuckoo']) {
      const { x, y } = clockPoint(which);
      for (let k = 0; k < 3; k++) {
        const a = age - k * 0.12;
        if (a < 0 || a > 1.2) continue;
        ctx.strokeStyle = `rgba(255, 220, 140, ${(1 - a / 1.2) * 0.8})`;
        ctx.lineWidth = 5 * (1 - a / 1.2) + 1;
        ctx.beginPath();
        ctx.arc(x, y, 34 + a * 220, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
  }
  // Der Ruf zerfällt Buchstabe für Buchstabe
  const call = since(fx.call);
  if (call >= 0 && call < 2.6) {
    ctx.save();
    ctx.font = `italic 34px ${SERIF}`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    let x = 640 - ctx.measureText(CALL).width / 2;
    for (let i = 0; i < CALL.length; i++) {
      const ch = CALL[i];
      const width = ctx.measureText(ch).width;
      const r = Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
      const fall = Math.max(0, call / 2.6 - 0.25 - r * 0.2) * 2;
      ctx.globalAlpha = Math.max(0, Math.min(1, Math.min(call * 4, 1 - fall * 1.3))) * 0.9;
      const lx = x + (r - 0.5) * fall * 140, ly = 120 + fall * fall * 240 + Math.sin(i) * fall * 30;
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.75)'; // Umriss statt Weichzeichner-Schatten
      ctx.lineWidth = 4;
      ctx.strokeText(ch, lx, ly);
      ctx.fillStyle = '#cfdcff';
      ctx.fillText(ch, lx, ly);
      x += width;
    }
    ctx.restore();
  }
  // Das Zahnrad: steigt bei Herrn Tick auf und glänzt
  const gearAge = since(fx.gear);
  if (fx.gear != null && gearAge >= 0 && gearAge < 3) {
    const fadeIn = Math.min(1, gearAge / 0.8);
    const fadeOut = Math.min(1, (3 - gearAge) / 0.5);
    const a = Math.min(fadeIn, fadeOut);
    const gx = fx.gearAt.x;
    const gy = fx.gearAt.y - fadeIn * 25;
    ctx.save();
    ctx.globalAlpha = a;
    const halo = ctx.createRadialGradient(gx, gy, 6, gx, gy, 110);
    halo.addColorStop(0, 'rgba(255, 220, 130, 0.5)');
    halo.addColorStop(1, 'rgba(255, 220, 130, 0)');
    ctx.fillStyle = halo;
    ctx.fillRect(gx - 120, gy - 120, 240, 240);
    gearShape(ctx, gx, gy, 28, gearAge * 0.8);
    const glint = gearAge > 1 ? Math.max(0, Math.sin((gearAge - 1) * 2.4)) : 0;
    if (glint > 0) {
      ctx.globalAlpha = a * glint;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const ang = (i * Math.PI) / 4, rr = i % 2 ? 3 : 16;
        ctx.lineTo(gx + 14 + Math.cos(ang) * rr, gy - 14 + Math.sin(ang) * rr);
      }
      ctx.fill();
    }
    ctx.restore();
  }
}

function gearShape(ctx, x, y, r, rotation) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  const n = 14, inner = r * 0.84, step = Math.PI / n;
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const a = (i * 2 * Math.PI) / n;
    ctx.lineTo(Math.cos(a - step * 0.55) * inner, Math.sin(a - step * 0.55) * inner);
    ctx.lineTo(Math.cos(a - step * 0.32) * r, Math.sin(a - step * 0.32) * r);
    ctx.lineTo(Math.cos(a + step * 0.32) * r, Math.sin(a + step * 0.32) * r);
    ctx.lineTo(Math.cos(a + step * 0.55) * inner, Math.sin(a + step * 0.55) * inner);
  }
  ctx.closePath();
  for (let i = 0; i < 4; i++) {
    const a0 = (i * Math.PI) / 2 + 0.22, a1 = ((i + 1) * Math.PI) / 2 - 0.22;
    ctx.moveTo(Math.cos(a0) * r * 0.66, Math.sin(a0) * r * 0.66);
    ctx.arc(0, 0, r * 0.66, a0, a1);
    ctx.arc(0, 0, r * 0.3, a1 - 0.1, a0 + 0.1, true);
    ctx.closePath();
  }
  const brass = ctx.createLinearGradient(-r, -r, r, r);
  brass.addColorStop(0, '#fff0a0');
  brass.addColorStop(0.35, '#e2b443');
  brass.addColorStop(0.7, '#b07d1c');
  brass.addColorStop(1, '#6e4a0c');
  ctx.fillStyle = brass;
  ctx.fill('evenodd');
  ctx.strokeStyle = '#4a300a';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#8a5e14';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2a1a0e';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
