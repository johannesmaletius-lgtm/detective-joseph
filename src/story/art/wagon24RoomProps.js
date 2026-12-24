import { cachedLayer, picture, roundedRect, seeded } from './common.js';

// Wagen 24, Rundgang: Kleinigkeiten, von denen in den Räumen gesprochen wird und die im Hintergrundbild
// fehlen – acht Gläser bei Bruno, zwei volle Gläser an der Bar, offene Tasten und Löcher in den Blättern
// bei Herrn Moll, Schnur und Kasten beim Heizer, die Uhr und das gemalte Blatt bei Mira.

const INK = '#1c0d06';
const TAU = Math.PI * 2;
const DINING = 'assets/scenes/wagon-04/background.webp', BAR = 'assets/scenes/wagon-07/background.webp', CONDUCTOR = 'assets/scenes/wagon-18/background.webp';
const ready = (src) => { const img = picture(src); return img.complete && img.naturalWidth > 0; };

// Ein Stück aus dem Hintergrundbild (in Spielkoordinaten) noch einmal hinstellen
function copy(ctx, src, x, y, w, h, toX, toY) {
  const k = 1536 / 1280;
  ctx.drawImage(picture(src), x * k, (y + 40) * k, w * k, h * k, toX, toY, w, h);
}

function outline(ctx, points) {
  ctx.beginPath();
  points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
}

// ---------------------------------------------------------------- Bruno: acht Gläser auf dem Tablett

function eightGlasses(ctx) {
  const glass = (from, x, y) => {
    ctx.save();
    outline(ctx, [[x, y], [x + 17, y], [x + 15, y + 24], [x + 2, y + 24]]);
    ctx.clip();
    copy(ctx, DINING, from, 263, 17, 25, x, y);
    ctx.restore();
  };
  for (const x of [439, 458.5, 477.5, 496.5]) glass(448.8, x, 256); // hintere Reihe
  for (const [from, x] of [[448.8, 448.8], [468, 468], [487, 487]]) glass(from, x, 263);
  glass(487, 506, 263);
}

// ---------------------------------------------------------------- Barkeeper: zwei volle Gläser, zwei Deckel

function fullGlasses(ctx) {
  for (const x of [1084, 1127]) {
    const top = 342, bottom = 367;
    outline(ctx, [[x + 3.4, top], [x + 34.6, top], [x + 31.6, bottom], [x + 6.2, bottom]]);
    const drink = ctx.createLinearGradient(0, top, 0, bottom);
    drink.addColorStop(0, 'rgba(232, 150, 44, 0.86)');
    drink.addColorStop(1, 'rgba(146, 66, 14, 0.92)');
    ctx.fillStyle = drink;
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x + 19, top, 15.6, 2.7, 0, 0, TAU);
    ctx.fillStyle = '#f3bd66';
    ctx.fill();
    ctx.lineWidth = 0.9;
    ctx.strokeStyle = '#6d3209';
    ctx.stroke();
    ctx.fillStyle = 'rgba(255, 236, 190, 0.5)'; // Lichtkante im Glas
    ctx.fillRect(x + 9, top + 4, 2.2, bottom - top - 8);
  }
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(1082, 396, 34, 12.6, 0, 0, TAU);
  ctx.clip();
  copy(ctx, BAR, 1122, 381, 69, 27, 1047.5, 382.5);
  ctx.restore();
}

// ---------------------------------------------------------------- Herr Moll: offene Tasten, Löcher in den Blättern

function openKeys(ctx) {
  // Ecken der Klappe im Bild: hinten links, hinten rechts, vorne rechts, vorne links
  const [bl, br, fr, fl] = [[138, 452], [366, 391], [404, 402], [199, 472]];
  const at = (u, v) => {
    const back = [bl[0] + (br[0] - bl[0]) * u, bl[1] + (br[1] - bl[1]) * u], front = [fl[0] + (fr[0] - fl[0]) * u, fl[1] + (fr[1] - fl[1]) * u];
    return [back[0] + (front[0] - back[0]) * v, back[1] + (front[1] - back[1]) * v];
  };
  outline(ctx, [at(0, 0), at(1, 0), at(1, 1), at(0, 1)]);
  ctx.fillStyle = '#120a08';
  ctx.fill();
  const count = 28;
  for (let i = 0; i < count; i++) {
    const a = 0.02 + (i / count) * 0.96, b = 0.02 + ((i + 1) / count) * 0.96;
    outline(ctx, [at(a, 0.16), at(b, 0.16), at(b, 0.95), at(a, 0.95)]);
    ctx.fillStyle = i % 5 === 2 ? '#e6cf9f' : '#f0dcb0';
    ctx.fill();
    ctx.lineWidth = 0.9;
    ctx.strokeStyle = '#3a2212';
    ctx.stroke();
  }
  for (let i = 0; i < count - 1; i++) {
    if ([2, 6].includes(i % 7)) continue;
    const a = 0.02 + ((i + 0.72) / count) * 0.96, b = 0.02 + ((i + 1.28) / count) * 0.96;
    outline(ctx, [at(a, 0.12), at(b, 0.12), at(b, 0.6), at(a, 0.6)]);
    ctx.fillStyle = '#1a100c';
    ctx.fill();
  }
  // Schatten von der hochgeklappten Kante
  outline(ctx, [at(0, 0), at(1, 0), at(1, 0.3), at(0, 0.3)]);
  ctx.fillStyle = 'rgba(16, 6, 4, 0.45)';
  ctx.fill();
  outline(ctx, [at(0, 0), at(1, 0), at(1, 1), at(0, 1)]);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#b98a35';
  ctx.stroke();
}

function sheetHoles(ctx) {
  const random = seeded(12);
  for (const [tl, tr, br, bl] of [
    [[219, 335], [254, 329], [276, 387], [238, 398]],
    [[263, 328], [294, 324], [308, 379], [282, 386]],
  ]) {
    for (let r = 0; r < 7; r++) {
      for (let c = 0; c < 5; c++) {
        if (random() < 0.45) continue;
        const u = (c + 0.5) / 5, v = (r + 0.5) / 7;
        const x = (tl[0] + (tr[0] - tl[0]) * u) * (1 - v) + (bl[0] + (br[0] - bl[0]) * u) * v;
        const y = (tl[1] + (tr[1] - tl[1]) * u) * (1 - v) + (bl[1] + (br[1] - bl[1]) * u) * v;
        ctx.beginPath();
        ctx.ellipse(x, y, 1.9, 2.3, -0.2, 0, TAU);
        ctx.fillStyle = '#4a2a16';
        ctx.fill();
      }
    }
  }
}

// ---------------------------------------------------------------- Heizer: der Kasten für die Warnfahne und die Schnur

function flagBox(ctx, filled) {
  roundedRect(ctx, 487, 190, 62, 68, 5);
  const iron = ctx.createLinearGradient(487, 190, 549, 258);
  iron.addColorStop(0, '#8a5c36');
  iron.addColorStop(1, '#4d2d1a');
  ctx.fillStyle = iron;
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = INK;
  ctx.stroke();
  for (let i = 0; i < 3; i++) {
    const x = 494 + i * 17.5;
    // Schauglas
    roundedRect(ctx, x, 197, 12, 26, 5);
    ctx.fillStyle = '#17211f';
    ctx.fill();
    ctx.fillStyle = '#5aa3b8';
    ctx.fillRect(x + 2, 209 + (i === 1 ? -5 : 2), 8, 12 + (i === 1 ? 5 : -2));
    roundedRect(ctx, x, 197, 12, 26, 5);
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#d8a24c';
    ctx.stroke();
    // Platz für ein Plättchen
    roundedRect(ctx, x, 231, 12, 18, 2);
    ctx.fillStyle = filled ? '#d8a24c' : '#0d0705';
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = filled ? INK : '#a8713a';
    ctx.stroke();
  }
}

const HAND = [817, 458];
function cord(ctx, from, to, time) {
  const sway = Math.sin(time * 1.3) * 1.2;
  ctx.lineCap = 'round';
  for (const [w, color] of [[5, INK], [2.6, '#d9b06a']]) {
    ctx.lineWidth = w;
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.moveTo(HAND[0] + 6, from);
    ctx.quadraticCurveTo(HAND[0] + 6 + sway, (from + to) / 2, HAND[0], to);
    ctx.stroke();
  }
}

// Öse an der Decke, durch die die Schnur läuft
function ceilingRing(ctx) {
  const x = HAND[0] + 6;
  roundedRect(ctx, x - 13, 78, 26, 9, 3);
  ctx.fillStyle = '#7a4c2b';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke();
  for (const [w, color] of [[6, INK], [3, '#c08a55']]) {
    ctx.beginPath();
    ctx.arc(x, 93, 6, 0, TAU);
    ctx.lineWidth = w;
    ctx.strokeStyle = color;
    ctx.stroke();
  }
}

function cordHandle(ctx) {
  roundedRect(ctx, HAND[0] - 5, HAND[1] + 8, 10, 22, 4);
  ctx.fillStyle = '#a9713a';
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = INK;
  ctx.stroke();
}

// ---------------------------------------------------------------- Mira: 23:47 auf dem Puppenhaus, ein Zug auf Papier

function dollClock(ctx) {
  const x = 1097.5, y = 287.5, r = 16.5;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = '#f3dfa6';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU, from = i % 3 ? 13.6 : 12;
    ctx.lineWidth = i % 3 ? 1 : 1.9;
    ctx.beginPath();
    ctx.moveTo(x + Math.sin(a) * from, y - Math.cos(a) * from);
    ctx.lineTo(x + Math.sin(a) * 15.2, y - Math.cos(a) * 15.2);
    ctx.stroke();
  }
  for (const [turn, length, width] of [[(11 + 47 / 60) / 12, 8, 2.6], [47 / 60, 12, 1.7]]) {
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.sin(turn * TAU) * length, y - Math.cos(turn * TAU) * length);
    ctx.stroke();
  }
}

function crayonTrain(ctx) {
  outline(ctx, [[861, 321], [893, 323], [886, 333], [852, 330]]);
  ctx.fillStyle = '#f6ecd2';
  ctx.fill();
  ctx.lineWidth = 1.4;
  ctx.strokeStyle = INK;
  ctx.stroke();
  for (const [x, color] of [[860, '#c4392a'], [868, '#3f7f4a'], [876, '#8a3f8a']]) {
    ctx.fillStyle = color;
    ctx.fillRect(x, 324.4, 6.4, 3.6);
    ctx.fillStyle = INK;
    ctx.fillRect(x + 0.8, 328.2, 1.4, 1.2);
    ctx.fillRect(x + 4.2, 328.2, 1.4, 1.2);
  }
}

const still = (key, src, draw) => ({ paint: (ctx) => { if (!src || ready(src)) ctx.drawImage(cachedLayer('w24-room-' + key, draw), 0, 0, 1280, 720); } });
const gone = (scene, who) => Boolean(scene.flags.helped?.includes(who));

// ---------------------------------------------------------------- Schaffnerabteil: Plombe ab

// Ein Stück Bild durch die Stelle daneben ersetzen (from = [x, y, w, h], wird auf to gezogen)
function patch(ctx, mask, from, to) {
  const k = 1536 / 1280;
  ctx.save();
  outline(ctx, mask);
  ctx.clip();
  ctx.drawImage(picture(CONDUCTOR), from[0] * k, (from[1] + 40) * k, from[2] * k, from[3] * k, ...to);
  ctx.restore();
}

function noSeal(ctx) {
  patch(ctx, [[1080, 454], [1094, 456], [1142, 482], [1142, 500], [1084, 493], [1080, 480]], [1066, 496, 70, 48], [1077, 454, 70, 48]);
  patch(ctx, [[1138, 482], [1158, 484], [1207, 468], [1207, 494], [1158, 500], [1138, 500]], [1132, 542, 78, 34], [1132, 467, 78, 34]);
  patch(ctx, [[1128, 498], [1170, 498], [1170, 528], [1156, 542], [1142, 542], [1128, 528]], [1126, 540, 46, 46], [1126, 497, 46, 46]);
}
export const drawNoSeal = (ctx) => { if (ready(CONDUCTOR)) ctx.drawImage(cachedLayer('w24-no-seal', noSeal), 0, 0, 1280, 720); };

export const CONDUCTOR_PROPS = [
  { when: 'sealCut', paint: drawNoSeal },
];

export const ROOM_PROPS = {
  bruno: [still('glasses', DINING, eightGlasses)],
  barkeeper: [still('drinks', BAR, fullGlasses)],
  moll: [
    still('holes', null, sheetHoles),
    { paint: (ctx, scene) => { if (!scene.flags.lidClosed) ctx.drawImage(cachedLayer('w24-room-keys', openKeys), 0, 0, 1280, 720); } },
  ],
  heizer: [
    { paint: (ctx, scene) => { const on = gone(scene, 'heizer'); ctx.drawImage(cachedLayer('w24-room-box-' + on, (c) => flagBox(c, on)), 0, 0, 1280, 720); } },
    { paint: (ctx, scene) => { ceilingRing(ctx); cord(ctx, 96, HAND[1] + 10, scene.time); } },
    { depth: 601, paint: (ctx) => cordHandle(ctx) }, // das Ende hängt vor seiner Hand
  ],
  mira: [still('clock', null, dollClock), still('paper', null, crayonTrain)],
};
export function prepareRoomProps() {
  for (const src of [DINING, BAR, CONDUCTOR]) picture(src);
}
