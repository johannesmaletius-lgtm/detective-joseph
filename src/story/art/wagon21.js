import { PRINT, RED, SERIF, drawPicture, glow, line, photoCard, picture, text } from './common.js';

// Gezeichnetes für Wagen 21 (Kesselwagen): Manometer mit drei Ventilen, Wasserstand und Pumpe,
// das Spind-Foto (ChatGPT-Bild) mit der Dienstnummer am Ärmel.

// ---------------------------------------------------------------- Kesseldruck
// Jede Drehung: rot −8, gelb −5, blau +3 (bar). Ziel: genau 25 (grüner Strich).
// Die Werte stehen auch oben links im Bild und im Satz des Heizers (wagon21.js) – immer alle drei mitändern.
export const VALVES = [
  { id: 'red', name: 'rotes Ventil', delta: -8, color: '#c0302a', cx: 337, cy: 565 },
  { id: 'yellow', name: 'gelbes Ventil', delta: -5, color: '#d6a020', cx: 635, cy: 565 },
  { id: 'blue', name: 'blaues Ventil', delta: 3, color: '#3a6ab0', cx: 938, cy: 565 },
];
export const START_PRESSURE = 42;
export const MAX_TURNS = 3; // jedes Rad hat nur drei Rasten
export const TARGET = 25;

export function valveSpots() {
  return [
    ...VALVES.map((v) => ({ id: v.id, cx: v.cx, cy: v.cy, r: 112, label: `${v.name[0].toUpperCase()}${v.name.slice(1)} drehen` })),
    { id: 'reset', x: 1100, y: 640, w: 150, h: 46, label: 'Alle Ventile zurück' },
  ];
}

const BOILER = 'assets/closeups/kessel.webp';
// needle/spin/time (optional, aus der Nahansicht): wo der Zeiger gerade federt, wie weit jedes Rad schon gedreht ist,
// Sekunden seit dem Öffnen – im roten Bereich zittert der Zeiger.
export function drawBoiler(ctx, { pressure, turns, needle = pressure, spin = {}, time = 0 }) {
  drawPicture(ctx, BOILER, 0, 0, 1280, 720);
  const image = picture(BOILER);
  // Manometer 0 … 50 im leeren Zifferblatt des Bilds
  const cx = 635, cy = 184, r = 130;
  const angle = (bar) => (-225 + (bar / 50) * 270) * Math.PI / 180;
  const zone = (from, to, color) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 20;
    ctx.beginPath();
    ctx.arc(cx, cy, r - 16, angle(from), angle(to));
    ctx.stroke();
  };
  zone(0, 24.5, '#d8c890');
  zone(24.5, 25.5, '#2a9a3a');
  zone(25.5, 35, '#d8c890');
  zone(35, 50, '#c0392b');
  ctx.strokeStyle = '#2b2118';
  for (let bar = 0; bar <= 50; bar += 5) {
    const a = angle(bar);
    ctx.lineWidth = 3;
    line(ctx, cx + Math.cos(a) * (r - 28), cy + Math.sin(a) * (r - 28), cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4));
    text(ctx, String(bar), cx + Math.cos(a) * (r - 46), cy + Math.sin(a) * (r - 46) + 6, { font: `bold 15px ${PRINT}`, align: 'center' });
  }
  const shake = needle > 35 ? (needle - 35) / 15 * 0.9 * (Math.sin(time * 41) * 0.6 + Math.sin(time * 67 + 1) * 0.4) : 0;
  const a = angle(Math.max(-1, Math.min(51, needle + shake)));
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth = 6;
  line(ctx, cx, cy, cx + Math.cos(a) * (r - 24), cy + Math.sin(a) * (r - 24));
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(cx, cy, 9, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, `${pressure} bar`, cx, cy + 62, { font: `bold 24px ${PRINT}`, align: 'center' });
  text(ctx, 'Grün: genau 25', cx, cy + 86, { font: `14px ${PRINT}`, color: '#2a6a2a', align: 'center' });
  // Ventilräder drehen sich mit jeder Drehung ein Stück weiter
  VALVES.forEach((v) => {
    const t = turns[v.id] ?? 0;
    const turned = spin[v.id] ?? t;
    if (turned > 0.001 && image.complete && image.naturalWidth) {
      const k = image.naturalWidth / 1280, rr = 118;
      ctx.save();
      ctx.beginPath();
      ctx.arc(v.cx, v.cy, rr, 0, Math.PI * 2);
      ctx.clip();
      ctx.translate(v.cx, v.cy);
      ctx.rotate(turned * 0.5);
      ctx.drawImage(image, (v.cx - rr) * k, (v.cy - rr) * k, rr * 2 * k, rr * 2 * k, -rr, -rr, rr * 2, rr * 2);
      ctx.restore();
    }
    // Rasten rechts unten neben dem Rad: drei Kerben, jede Drehung füllt eine (ganz unten steht die Hilfezeile)
    ctx.fillStyle = 'rgba(20, 10, 4, 0.78)';
    ctx.fillRect(v.cx + 74, v.cy + 78, 68, 26);
    for (let k = 0; k < MAX_TURNS; k++) {
      ctx.fillStyle = k < t ? v.color : 'rgba(241, 224, 184, 0.25)';
      ctx.beginPath();
      ctx.arc(v.cx + 90 + k * 18, v.cy + 91, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(241, 224, 184, 0.8)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  });
  ctx.fillStyle = 'rgba(20, 10, 4, 0.75)';
  ctx.fillRect(20, 20, 400, 58);
  const step = (v) => `${v.delta > 0 ? '+' : '−'}${Math.abs(v.delta)}`;
  text(ctx, `Rot: ${step(VALVES[0])} · Gelb: ${step(VALVES[1])} · Blau: ${step(VALVES[2])} (je Drehung)`, 220, 44, { font: `italic 18px ${SERIF}`, color: '#f1e0b8', align: 'center' });
  text(ctx, `Jedes Rad: höchstens ${MAX_TURNS} Rasten`, 220, 68, { font: `italic 16px ${SERIF}`, color: 'rgba(241, 224, 184, 0.8)', align: 'center' });
  ctx.fillStyle = '#4a3420';
  ctx.fillRect(1100, 640, 150, 46);
  text(ctx, 'zurückdrehen', 1175, 670, { font: `bold 16px ${PRINT}`, color: '#f1e0b8', align: 'center' });
}

// ---------------------------------------------------------------- Wasserstandsglas im Abteil
// Innenraum des Glases im Hintergrundbild (vermessen). Das Bild zeigt es halb voll – das Spiel malt den
// Stand darüber: ziemlich leer, bis gepumpt ist; dann steigt das Wasser mit Bläschen (rise 0 … 1).
const GLASS = { x: 397, y: 182, w: 26, h: 122 };
const LOW = 0.14, HIGH = 0.78;
export function drawWaterGlass(ctx, { rise = 0, time = 0 }) {
  const { x, y, w, h } = GLASS;
  const level = LOW + (HIGH - LOW) * rise;
  const top = y + h * (1 - level);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, [9, 9, 3, 3]);
  ctx.clip();
  // leeres Glas: warm, oben dunkler
  const empty = ctx.createLinearGradient(0, y, 0, top);
  empty.addColorStop(0, '#9a6a48');
  empty.addColorStop(0.25, '#d9965a');
  empty.addColorStop(1, '#e3a463');
  ctx.fillStyle = empty;
  ctx.fillRect(x, y, w, top - y);
  // Wasser: wie im Bild, mit leicht schwappender Oberfläche (der Zug fährt)
  const wobble = (k) => Math.sin(time * 3.1 + k * 0.35) * (rise > 0 && rise < 1 ? 1.6 : 0.8);
  ctx.fillStyle = '#2f7896';
  ctx.beginPath();
  ctx.moveTo(x, top + wobble(0));
  for (let k = 0; k <= w; k += 2) ctx.lineTo(x + k, top + wobble(k) - (k / w - 0.5) * 1.2);
  ctx.lineTo(x + w, y + h);
  ctx.lineTo(x, y + h);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(80, 150, 175, 0.85)';
  ctx.fillRect(x + 5, top + 3, 9, y + h - top - 3);
  ctx.fillStyle = 'rgba(190, 230, 240, 0.7)';
  ctx.fillRect(x, top + wobble(0) - 0.5, w, 1.5);
  // Bläschen, solange das Wasser steigt
  if (rise > 0 && rise < 1) {
    ctx.strokeStyle = 'rgba(220, 245, 255, 0.8)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 7; i++) {
      const by = y + h - ((time * (40 + i * 9) + i * 37) % (y + h - top));
      ctx.beginPath();
      ctx.arc(x + 5 + ((i * 7) % (w - 9)), by, 1.2 + (i % 3) * 0.6, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  // Glanzstreifen wie im Bild
  ctx.fillStyle = 'rgba(255, 250, 235, 0.55)';
  ctx.fillRect(x + 17, y + 6, 2, h - 12);
  ctx.restore();
}

// ---------------------------------------------------------------- Spind-Foto
// Dienstnummer am Ärmelabzeichen des jungen Schaffners: 317
export function drawLockerPhoto(ctx) {
  const w = 860, h = 645, cx = 640, cy = 360;
  photoCard(ctx, 'assets/photos/spindfoto.webp', cx, cy, w * 0.92, h * 0.92, -0.015);
  ctx.save();
  ctx.translate(cx + (0.684 - 0.5) * w * 0.92, cy + (0.318 - 0.5) * h * 0.92);
  ctx.rotate(-0.25);
  text(ctx, '317', 0, 5, { font: `bold 15px ${SERIF}`, color: '#3a2412', align: 'center' });
  ctx.restore();
  return RED;
}
