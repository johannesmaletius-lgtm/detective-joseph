import { cachedLayer, picture } from './common.js';
import { drawObstacle } from './wagon23Views.js';

// Wagen 23: was im gemalten Gang dazukommt – erloschene Laternen, Loren und Herr Tick auf der Draisine.
// Alles wird aus den Bildern selbst geschnitten, damit es genau so aussieht wie der Rest.

const TURNTABLE = 'assets/scenes/wagon-23/tunnel-turntable.webp';
const SLEEPING = 'assets/characters/tick/blink.webp'; // Herr Tick mit geschlossenen Augen
const ready = (img) => img.complete && img.naturalWidth > 0;
const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };

export function prepareTunnel() {
  picture(TURNTABLE);
  picture(SLEEPING);
}

function canvasOf(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

// ============================================================================================
//  Erloschene Laterne
// ============================================================================================
// Nimmt die brennende Laterne aus dem Bild und lässt sie ausgehen: Glas und Lichtschein verlieren Farbe und
// Helligkeit, Gitter und Fassung bleiben stehen. Einmal je Laterne und Hintergrund, danach nur noch ein Bild.
//   lamp = { x, y: Mitte des Glases, r: Höhe des Glases / 2, spread: so weit reicht der Lichtschein }
const DEAD = new Map();
export function drawDeadLamp(ctx, source, background, lamp) {
  if (!source) return;
  const { x, y, r, spread } = lamp;
  const key = `${source.src ?? 'canvas'}|${x}|${y}`;
  if (!DEAD.has(key)) DEAD.set(key, putOut(source, background, lamp));
  ctx.drawImage(DEAD.get(key), x - spread, y - spread, spread * 2, spread * 2);
}

function putOut(source, bg, { x, y, r, spread }) {
  const kx = (source.naturalWidth || source.width) / bg.width, ky = (source.naturalHeight || source.height) / bg.height;
  const w = Math.round(spread * 2 * kx), h = Math.round(spread * 2 * ky);
  const canvas = canvasOf(w, h), c = canvas.getContext('2d', { willReadFrequently: true });
  c.drawImage(source, (x - spread - bg.x) * kx, (y - spread - bg.y) * ky, spread * 2 * kx, spread * 2 * ky, 0, 0, w, h);
  const image = c.getImageData(0, 0, w, h), data = image.data;
  for (let i = 0; i < data.length; i += 4) {
    const px = ((i / 4) % w) / kx - spread, py = Math.floor(i / 4 / w) / ky - spread;
    const far = Math.hypot(px, py) / spread;
    const glass = 1 - smooth(0.85, 1.35, Math.hypot(px / (r * 0.72), py / r)); // im Glas ganz, daneben nur gedimmt
    const [R, G, B] = [data[i], data[i + 1], data[i + 2]], light = 0.3 * R + 0.59 * G + 0.11 * B;
    const dull = 9 + light * 0.36; // rauchiges, graubraunes Glas
    const wall = 0.52;
    data[i] = dull * 1.08 * glass + R * wall * (1 - glass);
    data[i + 1] = dull * 0.93 * glass + G * (wall + 0.03) * (1 - glass);
    data[i + 2] = dull * 0.8 * glass + B * (wall + 0.1) * (1 - glass);
    data[i + 3] = 255 * (1 - smooth(0.45, 1, far)); // läuft weich in die Wand aus
  }
  c.putImageData(image, 0, 0);
  return canvas;
}

// ============================================================================================
//  Die Schranke: lift 0 … 1, die Balken gehen hoch, die Pfosten bleiben stehen
// ============================================================================================
export function drawBarrier(ctx, lift = 0) {
  if (!lift) return drawObstacle(ctx, 'barrier');
  const part = (boxes, up, alpha) => {
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(0, -up);
    ctx.beginPath();
    for (const box of boxes) ctx.rect(...box);
    ctx.clip();
    drawObstacle(ctx, 'barrier');
    ctx.restore();
  };
  part([[405, 412, 31, 170], [844, 412, 40, 170]], 0, 1);
  part([[436, 412, 408, 156]], 330 * lift * lift, 1 - smooth(0.7, 1, lift));
}

// ============================================================================================
//  Die Achse im Tor: turn null = leer, sonst sitzt Herrn Ticks Zahnrad darauf
// ============================================================================================
export function drawAxle(ctx, x, y, turn) {
  const disc = (r, inner, outer, stroke = 2) => {
    const metal = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    metal.addColorStop(0, inner);
    metal.addColorStop(1, outer);
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = metal;
    ctx.fill();
    ctx.lineWidth = stroke;
    ctx.strokeStyle = '#170b05';
    ctx.stroke();
  };
  ctx.save();
  if (turn !== null) {
    ctx.beginPath();
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2 + turn, r = i % 4 < 2 ? 31 : 24.5;
      ctx.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r);
    }
    ctx.closePath();
    const gold = ctx.createLinearGradient(x - 26, y - 28, x + 24, y + 28);
    gold.addColorStop(0, '#f0c469');
    gold.addColorStop(0.5, '#b57c2c');
    gold.addColorStop(1, '#6b4015');
    ctx.fillStyle = gold;
    ctx.fill();
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = '#170b05';
    ctx.stroke();
    ctx.fillStyle = '#1b0f08';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + turn;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 15.5, y + Math.sin(a) * 15.5, 3.8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    // Lagerplatte mit vier Schrauben, in der Mitte der blanke Zapfen
    disc(19, '#7d4a2a', '#341b0f', 2.6);
    ctx.fillStyle = '#c08a55';
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.78;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 13.5, y + Math.sin(a) * 13.5, 1.9, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  disc(7.5, '#f2dcae', '#7a5a34');
  ctx.restore();
}

// ============================================================================================
//  Loren
// ============================================================================================
// Die Lore steht im Bild der Drehscheibe. Ausgeschnitten lässt sie sich noch einmal hinstellen.
const CART = { x: 822, y: 432, w: 244, h: 290, wheel: 713, middle: 943 }; // Ausschnitt in Bildpunkten, oben Platz für Herrn Tick
const BODY = [[831, 571], [870, 566], [893, 563], [903, 558], [916, 556], [925, 553], [935, 552], [951, 554], [962, 563], [980, 561], [1056, 576], [1056, 588],
  [1051, 591], [1047, 650], [1036, 655], [998, 662], [962, 664], [906, 682], [898, 671], [868, 664], [866, 688], [857, 693], [846, 688], [845, 664], [838, 658], [831, 642], [831, 626], [834, 622]];
const RIM = [[1056, 577], [903, 591], [831, 572]]; // vordere Oberkante: dahinter sitzt, wer drin ist

const at = ([x, y]) => [x - CART.x, y - CART.y];
function trace(c, points) {
  points.forEach((p, i) => (i ? c.lineTo(...at(p)) : c.moveTo(...at(p))));
}

function cartTile(c) {
  c.beginPath();
  trace(c, BODY);
  c.closePath();
  for (const [x, y, rx, ry] of [[936, 686, 25, 28.5], [1018, 670, 23, 26]]) {
    c.moveTo(x - CART.x + rx, y - CART.y);
    c.ellipse(x - CART.x, y - CART.y, rx, ry, 0, 0, Math.PI * 2);
  }
  c.save();
  c.clip();
  c.drawImage(picture(TURNTABLE), CART.x, CART.y, CART.w, CART.h, 0, 0, CART.w, CART.h);
  c.restore();
}

// Herr Tick sitzt drin und schläft, der Kopf ist zur Seite gesunken
function sleeperTile(c) {
  cartTile(c);
  // Pumphebel hinter ihm
  c.lineCap = 'round';
  for (const [width, color] of [[11, '#1d0f08'], [6, '#8a5a2c']]) {
    c.lineWidth = width;
    c.strokeStyle = color;
    c.beginPath();
    c.moveTo(1022 - CART.x, 574 - CART.y);
    c.lineTo(1030 - CART.x, 496 - CART.y);
    c.moveTo(1010 - CART.x, 500 - CART.y);
    c.lineTo(1052 - CART.x, 492 - CART.y);
    c.stroke();
  }
  c.save();
  c.beginPath();
  trace(c, [[CART.x, CART.y], [CART.x + CART.w, CART.y], [CART.x + CART.w, 577], ...RIM, [CART.x, 572]]);
  c.closePath();
  c.clip();
  const man = picture(SLEEPING), k = 0.43;
  c.translate(940 - CART.x, 596 - CART.y);
  c.rotate(-0.09);
  c.drawImage(man, 0, 0, man.naturalWidth, 340, (-man.naturalWidth / 2) * k, -340 * k, man.naturalWidth * k, 340 * k);
  c.restore();
}

// x = Mitte, y = Unterkante der Räder. shade 0 … 1: wie weit sie im Dunkeln steht
export function drawCart(ctx, { x, y, scale = 1, flip = false, shade = 0, sleeper = false }) {
  if (!ready(picture(TURNTABLE)) || (sleeper && !ready(picture(SLEEPING)))) return;
  const name = sleeper ? 'sleeper' : 'cart', dark = Math.round(shade * 20) / 20;
  const tile = cachedLayer(`w23-${name}-${dark}`, (c) => {
    (sleeper ? sleeperTile : cartTile)(c);
    if (!dark) return;
    c.globalCompositeOperation = 'source-atop';
    c.fillStyle = `rgba(7, 4, 6, ${dark})`;
    c.fillRect(0, 0, CART.w, CART.h);
  }, CART.w, CART.h);
  const k = scale * (1280 / 1536);
  ctx.save();
  ctx.translate(x, y);
  // Schatten unter den Rädern
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.ellipse(0, -6 * k, 104 * k, 15 * k, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.scale(flip ? -k : k, k);
  ctx.drawImage(tile, CART.x - CART.middle, CART.y - CART.wheel, CART.w, CART.h);
  ctx.restore();
}

// Auch die beiden Seitengänge sind zugestellt
export function drawSideCarts(ctx) {
  for (const [from, to, cart] of [
    [30, 148, { x: 104, y: 556, scale: 0.66, shade: 0.5 }],
    [1131, 1251, { x: 1178, y: 556, scale: 0.66, shade: 0.5, flip: true }],
  ]) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(from, 160, to - from, 480);
    ctx.clip();
    drawCart(ctx, cart);
    ctx.restore();
  }
}

// Herr Tick auf der Draisine. roll 0: Er wartet links neben der Scheibe. roll > 0: Gleis zwölf ist frei,
// die Draisine rollt nach hinten ins Dunkle.
export function drawTrolley(ctx, roll = 0) {
  if (!roll) return drawCart(ctx, { x: 303, y: 556, scale: 0.8, sleeper: true });
  const u = roll * roll;
  ctx.save();
  ctx.globalAlpha *= 1 - smooth(0.72, 1, roll);
  drawCart(ctx, { x: 629, y: 476 - 70 * u, scale: 0.62 - 0.26 * u, shade: 0.7 * u, sleeper: true });
  ctx.restore();
}
