import { PRINT, SERIF, cachedLayer, filteredPicture, fineGrain, glow, line, picture, plank, rivet, roundedRect, screw, seeded, text, vignette } from './common.js';
import { loadImage } from '../../core/assets.js';
import { touch } from '../../core/touch.js';
import {
  AXLES, BOLT_TEETH, BRIDGE_COLUMNS, BRIDGE_ROWS, CHAMBERS, CRANK_TEETH, FIGURES, FREE_AXLES, GEARS, TRACK_ROOM, TRAILS,
  gearSpeeds, lookAround, rottenAround, usedGrooves, withPiece,
} from '../wagon23Puzzles.js';

// Die Nahansichten im Wartungsgang (Tür 23): Spuren, Rillenschloss, Lichtkammern, morsche Bohlen,
// Drehscheibe, Torgetriebe, der Schuh und die Hand. Regeln stehen in ../wagon23Puzzles.js.
// Alles Unbewegte wird einmal gemalt (cachedLayer) – pro Bild kommen nur Licht, Wasser und Bewegtes dazu.

const TUNNEL = 'assets/scenes/wagon-23/background.webp';
const GEAR_PATINA = 'assets/scenes/wagon-23/gear-patina.webp';
const SNOW = 'assets/photos/ausgang.webp';
const CINEMATIC_HAND = 'assets/scenes/wagon-23/hand-tunnel.webp';
const SHOE_FLOOR = 'assets/scenes/wagon-23/shoe-floor.webp';
const SHOE_BOOT = 'assets/scenes/wagon-23/shoe-boot.webp';

const loadedPicture = (src) => {
  const img = picture(src);
  return img.complete && img.naturalWidth ? img : null;
};
const OUTLINE = '#170d08', WARM = '255, 200, 110', PALE = '#ffe6b0';
const TAU = Math.PI * 2;

// Beim Betreten des Wagens laden, damit die Hintergründe da sind, bevor die erste Nahansicht gemalt wird
export function prepareViews() {
  picture(TUNNEL);
  picture(GEAR_PATINA);
  picture(SNOW);
  picture(CINEMATIC_HAND);
  picture(SHOE_FLOOR);
  picture(SHOE_BOOT);
}

function heading(ctx, value, y = 52, color = PALE) {
  text(ctx, value, 640, y, { font: `bold 30px ${SERIF}`, color, align: 'center' });
}

function small(ctx, value, x, y, { size = 20, color = 'rgba(255, 235, 200, 0.85)', align = 'center' } = {}) {
  text(ctx, value, x, y, { font: `${size}px ${PRINT}`, color, align });
}

function tunnelBehind(ctx) {
  ctx.fillStyle = '#120b07';
  ctx.fillRect(0, 0, 1280, 720);
  filteredPicture(ctx, TUNNEL, 'blur(7px) brightness(0.4)', 0, 0, 1280, 720);
}

export function drawButton(ctx, spot, active = false) {
  roundedRect(ctx, spot.x, spot.y, spot.w, spot.h, 10);
  ctx.fillStyle = active ? '#ffcf6b' : 'rgba(30, 18, 11, 0.92)';
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = active ? '#fff1c8' : '#a9793f';
  ctx.stroke();
  text(ctx, spot.text, spot.x + spot.w / 2, spot.y + spot.h / 2 + 7, { font: `bold 20px ${PRINT}`, color: active ? '#2b1a0c' : PALE, align: 'center' });
}

// Genietete Eisenplatte
function ironPlate(ctx, x, y, w, h, { tone = [58, 56, 54], seed = 4, rivets = 6 } = {}) {
  const [r, g, b] = tone;
  roundedRect(ctx, x + 6, y + 10, w, h, 18);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
  ctx.fill();
  roundedRect(ctx, x, y, w, h, 18);
  const shade = ctx.createLinearGradient(x, y, x + w * 0.3, y + h);
  shade.addColorStop(0, `rgb(${r + 26}, ${g + 22}, ${b + 16})`);
  shade.addColorStop(0.5, `rgb(${r}, ${g}, ${b})`);
  shade.addColorStop(1, `rgb(${r - 24}, ${g - 25}, ${b - 25})`);
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.save();
  ctx.clip();
  fineGrain(ctx, x, y, w, h, { seed, count: 0.012, dark: 0.22, light: 0.07 });
  // Rostfahnen
  const random = seeded(seed + 11);
  for (let i = 0; i < 9; i++) {
    const rx = x + random() * w, ry = y + random() * h * 0.5, long = 60 + random() * 160;
    const rust = ctx.createLinearGradient(0, ry, 0, ry + long);
    rust.addColorStop(0, 'rgba(150, 74, 30, 0.22)');
    rust.addColorStop(1, 'rgba(150, 74, 30, 0)');
    ctx.fillStyle = rust;
    ctx.fillRect(rx, ry, 5 + random() * 16, long);
  }
  ctx.restore();
  ctx.lineWidth = 5;
  ctx.strokeStyle = OUTLINE;
  roundedRect(ctx, x, y, w, h, 18);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255, 220, 170, 0.16)';
  roundedRect(ctx, x + 6, y + 6, w - 12, h - 12, 13);
  ctx.stroke();
  for (let i = 0; i < rivets; i++) {
    const u = i / (rivets - 1);
    rivet(ctx, x + 22 + u * (w - 44), y + 22, 6, [120, 110, 95]);
    rivet(ctx, x + 22 + u * (w - 44), y + h - 22, 6, [120, 110, 95]);
  }
}

// ============================================================================================
//  Schuhabdrücke
// ============================================================================================
// Rechter Schuh, Spitze nach oben, Mitte bei (0, 0), etwa 24 × 56. side = -1 spiegelt zum linken Schuh.
function solePath(ctx) {
  ctx.beginPath();
  ctx.moveTo(-8, 1);
  ctx.bezierCurveTo(-13, -10, -13, -26, -3, -28);
  ctx.bezierCurveTo(8, -29, 14, -16, 10, -4);
  ctx.bezierCurveTo(9, 3, -5, 5, -8, 1);
  ctx.closePath();
}

function heelPath(ctx, notch) {
  ctx.beginPath();
  ctx.moveTo(-7, 9);
  ctx.lineTo(8, 8);
  if (notch) { ctx.lineTo(8.5, 13); ctx.lineTo(1, 16); ctx.lineTo(8.5, 19); }
  ctx.bezierCurveTo(9, 27, -8, 28, -7.5, 18);
  ctx.closePath();
}

export function drawPrint(ctx, x, y, { side = 1, scale = 1, angle = 0, style = 'plain', color = 'rgba(38, 22, 12, 0.86)' } = {}) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale * side, scale);
  ctx.fillStyle = color;
  if (style === 'lady') { // fremder Schuh: schmal und spitz, kleiner Absatz
    ctx.beginPath();
    ctx.moveTo(-6, 4);
    ctx.quadraticCurveTo(-8, -14, 1, -29);
    ctx.quadraticCurveTo(9, -14, 5, 4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, 20, 4.5, 0, TAU);
    ctx.fill();
    ctx.restore();
    return;
  }
  solePath(ctx);
  ctx.fill();
  heelPath(ctx, style === 'notch');
  ctx.fill();
  // Profil
  ctx.save();
  solePath(ctx);
  ctx.clip();
  ctx.strokeStyle = 'rgba(214, 176, 130, 0.5)';
  ctx.lineWidth = 1.6;
  if (style === 'notch') for (let i = -26; i < 6; i += 7) line(ctx, -16, i + 5, 16, i - 3);
  else for (let i = -24; i < 6; i += 9) line(ctx, -16, i, 16, i);
  ctx.restore();
  ctx.restore();
}

// Josephs Stiefel von oben (braun, Riemen mit goldener Schnalle)
export function drawBoots(ctx, x, y, { scale = 1, angle = 0, spread = 17 } = {}) {
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    ctx.translate(side * spread, side * 3);
    ctx.scale(side, 1);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
    ctx.beginPath();
    ctx.ellipse(4, 6, 17, 32, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-10, 24);
    ctx.bezierCurveTo(-15, 2, -16, -28, -3, -32);
    ctx.bezierCurveTo(12, -34, 17, -12, 12, 24);
    ctx.quadraticCurveTo(1, 34, -10, 24);
    ctx.closePath();
    const leather = ctx.createLinearGradient(-14, -30, 14, 30);
    leather.addColorStop(0, '#9a5a30');
    leather.addColorStop(1, '#5c3018');
    ctx.fillStyle = leather;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
    ctx.fillStyle = '#2a170d';
    ctx.beginPath();
    ctx.ellipse(0, 17, 9, 11, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#3c2011';
    ctx.lineWidth = 5;
    line(ctx, -12, -4, 13, -2);
    ctx.fillStyle = '#e2b24a';
    ctx.fillRect(1, -7, 8, 9);
    ctx.restore();
  }
}

// ============================================================================================
//  1. Die Spuren
// ============================================================================================
const TRAIL_LAYOUT = {
  tick: { x: 208, y: 100, w: 108, h: 83 },
  other: { x: 208, y: 116, w: 108, h: 94 },
};

export function platePoint(key, { r, c }) {
  const { x, y, w, h } = TRAIL_LAYOUT[key];
  return { x: x + (c + 0.5) * w, y: y + (r + 0.5) * h };
}

export const plateSpots = (key) => {
  const { x, y, w, h } = TRAIL_LAYOUT[key];
  return TRAILS[key].rows.flatMap((row, r) => [...row].map((_, c) => ({ id: r + '-' + c, cell: { r, c }, x: x + c * w + 4, y: y + r * h + 3, w: w - 8, h: h - 6, quiet: true })));
};

function waterLayer(ctx) {
  const deep = ctx.createLinearGradient(0, 80, 0, 640);
  deep.addColorStop(0, '#0b1a1f');
  deep.addColorStop(0.5, '#10272b');
  deep.addColorStop(1, '#0a1518');
  ctx.fillStyle = deep;
  ctx.fillRect(0, 0, 1280, 720);
  for (const [x, y, r] of [[170, 210, 230], [1110, 250, 250], [150, 520, 200], [1130, 540, 220]]) glow(ctx, x, y, r, '255, 150, 60', 0.16);
  // Mauern links und rechts, von oben gesehen
  for (const x0 of [-20, 1140]) {
    const random = seeded(x0 + 90);
    for (let y = -10; y < 720; y += 38) {
      for (let k = 0; k < 2; k++) {
        const bx = x0 + k * 82 + ((y / 38) % 2 ? -30 : 0), tone = random() * 26;
        roundedRect(ctx, bx, y, 78, 34, 5);
        ctx.fillStyle = `rgb(${104 + tone}, ${48 + tone * 0.6}, ${28 + tone * 0.4})`;
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = OUTLINE;
        ctx.stroke();
      }
    }
    const shade = ctx.createLinearGradient(x0 < 0 ? 0 : 1280, 0, x0 < 0 ? 190 : 1090, 0);
    shade.addColorStop(0, 'rgba(0, 0, 0, 0.55)');
    shade.addColorStop(0.75, 'rgba(0, 0, 0, 0.35)');
    shade.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = shade;
    ctx.fillRect(x0 < 0 ? 0 : 1090, 0, 190, 720);
  }
}

function shore(ctx, y, h, seed) {
  const random = seeded(seed);
  for (let x = -20; x < 1300;) {
    const w = 120 + random() * 90, tone = random() * 18;
    roundedRect(ctx, x, y + (random() - 0.5) * 8, w - 4, h, 9);
    ctx.fillStyle = `rgb(${112 + tone}, ${84 + tone * 0.8}, ${62 + tone * 0.6})`;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
    x += w;
  }
  fineGrain(ctx, 0, y, 1280, h, { seed, count: 0.012, dark: 0.25, light: 0.12 });
}

function stonePlate(ctx, x, y, w, h, seed) {
  const random = seeded(seed * 977 + 13);
  const corner = () => (random() - 0.5) * 12;
  const points = [[-w / 2, -h / 2], [0, -h / 2 - 3], [w / 2, -h / 2], [w / 2 + 2, 0], [w / 2, h / 2], [0, h / 2 + 3], [-w / 2, h / 2], [-w / 2 - 2, 0]].map(([a, b]) => [x + a + corner(), y + b + corner() * 0.7]);
  const path = (dx = 0, dy = 0) => {
    ctx.beginPath();
    points.forEach(([a, b], i) => (i ? ctx.lineTo(a + dx, b + dy) : ctx.moveTo(a + dx, b + dy)));
    ctx.closePath();
  };
  path(3, 9);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
  ctx.fill();
  const tone = random() * 22;
  path(0, 5);
  ctx.fillStyle = '#4c3526';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  path();
  const top = ctx.createLinearGradient(x, y - h / 2, x, y + h / 2);
  top.addColorStop(0, `rgb(${166 + tone}, ${128 + tone}, ${92 + tone * 0.8})`);
  top.addColorStop(1, `rgb(${128 + tone}, ${94 + tone}, ${66 + tone * 0.8})`);
  ctx.fillStyle = top;
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.save();
  path();
  ctx.clip();
  fineGrain(ctx, x - w / 2, y - h / 2, w, h, { seed: seed + 5, count: 0.03, dark: 0.2, light: 0.16 });
  ctx.strokeStyle = 'rgba(255, 232, 190, 0.3)';
  ctx.lineWidth = 3;
  line(ctx, x - w / 2 + 8, y - h / 2 + 5, x + w / 2 - 10, y - h / 2 + 4);
  ctx.restore();
}

function platePrints(ctx, kind, x, y, seed) {
  const tilt = (seeded(seed * 31 + 7)() - 0.5) * 0.2;
  if (kind === 'L') drawPrint(ctx, x - 20, y, { side: -1, angle: tilt });
  if (kind === 'R') drawPrint(ctx, x + 20, y, { angle: tilt });
  if (kind === 'B') for (const side of [-1, 1]) drawPrint(ctx, x + side * 15, y, { side, angle: tilt * 0.4 });
  if (kind === 'D' || kind === 'H') drawPrint(ctx, x - (kind === 'D' ? 21 : 0), y, { side: -1, angle: tilt, style: 'notch' });
  if (kind === 'D' || kind === 'Z') drawPrint(ctx, x + (kind === 'D' ? 21 : 0), y, { side: -1, angle: Math.PI + tilt, style: 'notch' });
  if (kind === 'F') drawPrint(ctx, x, y, { angle: tilt, style: 'lady' });
}

function trailLayer(ctx, key) {
  waterLayer(ctx);
  shore(ctx, -30, 108, 5);
  shore(ctx, 612, 130, 9);
  const { w, h } = TRAIL_LAYOUT[key];
  TRAILS[key].rows.forEach((row, r) => [...row].forEach((kind, c) => {
    const p = platePoint(key, { r, c }), seed = r * 8 + c + (key === 'other' ? 100 : 1);
    stonePlate(ctx, p.x, p.y, w - 22, h - 22, seed);
    platePrints(ctx, kind, p.x, p.y - 1, seed);
  }));
  // So kommt er am Ufer an: im Staub sieht man seinen Rhythmus
  const dust = 'rgba(38, 22, 12, 0.7)';
  if (key === 'tick') {
    [...'LRBLRB'].forEach((kind, i) => {
      const x = 196 + i * 66;
      if (kind !== 'R') drawPrint(ctx, x, 642, { side: -1, angle: Math.PI / 2, color: dust, scale: 0.86 });
      if (kind !== 'L') drawPrint(ctx, x, 668, { angle: Math.PI / 2, color: dust, scale: 0.86 });
    });
  } else {
    for (const side of [-1, 1]) drawPrint(ctx, 300 + side * 14, 656, { side, color: dust, scale: 0.9 });
    for (const side of [-1, 1]) drawPrint(ctx, 372 + side * 14, 656, { side, style: 'notch', color: dust, scale: 0.9 });
  }
  vignette(ctx, 0, 0, 1280, 720, 0.5);
}

// state = { key, path, time, sink: { r, c, age } | null, feet: { x, y } }
export function drawTrail(ctx, state) {
  ctx.drawImage(cachedLayer('w23-trail-' + state.key, (c) => trailLayer(c, state.key)), 0, 0, 1280, 720);
  // Lichtreflexe ziehen langsam übers Wasser
  ctx.lineWidth = 2;
  for (let i = 0; i < 16; i++) {
    const x = 175 + ((i * 197 + state.time * (6 + (i % 3) * 3)) % 940), y = 92 + ((i * 83) % 516);
    ctx.strokeStyle = `rgba(255, 190, 120, ${0.1 + 0.1 * Math.sin(state.time * 1.4 + i)})`;
    ctx.beginPath();
    ctx.arc(x, y + 30, 34, -Math.PI * 0.62, -Math.PI * 0.38);
    ctx.stroke();
  }
  // schon betretene Platten: nasser Glanz
  const { w, h } = TRAIL_LAYOUT[state.key];
  for (const [i, cell] of state.path.entries()) {
    const p = platePoint(state.key, cell);
    roundedRect(ctx, p.x - w / 2 + 12, p.y - h / 2 + 12, w - 24, h - 24, 10);
    ctx.lineWidth = 3;
    ctx.strokeStyle = `rgba(255, 207, 107, ${i === state.path.length - 1 ? 0.95 : 0.5})`;
    ctx.stroke();
  }
  if (state.sink) {
    const p = platePoint(state.key, state.sink), u = Math.min(1, state.sink.age / 0.7);
    roundedRect(ctx, p.x - w / 2 + 4, p.y - h / 2 + 4, w - 8, h - 4, 14);
    ctx.fillStyle = `rgba(12, 32, 37, ${Math.min(1, u * 2.2)})`;
    ctx.fill();
    for (let k = 0; k < 3; k++) {
      const v = u - k * 0.16;
      if (v <= 0) continue;
      ctx.strokeStyle = `rgba(190, 225, 225, ${0.7 * (1 - v)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(p.x, p.y, 20 + v * 80, 12 + v * 48, 0, 0, TAU);
      ctx.stroke();
    }
  }
  drawBoots(ctx, state.feet.x, state.feet.y - 2, { scale: 0.92 });
}

// ============================================================================================
//  1b. Der Schuh passt
// ============================================================================================
export const SHOE_SPOT = { id: 'shoe', x: 640, y: 150, w: 250, h: 420, label: 'Den Fuß daneben setzen' };

// Tiefer Schlammabdruck mit derselben Sohlenform und Kerbe wie im Spurenrätsel.
function closePrint(ctx, x, y, side, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(6.4 * side, 6.4);
  const shapes = [solePath, (c) => heelPath(c, true)];
  for (const shape of shapes) {
    ctx.save();
    shape(ctx);
    ctx.shadowColor = 'rgba(32, 13, 5, 0.60)';
    ctx.shadowBlur = 7;
    ctx.shadowOffsetY = 3;
    ctx.fillStyle = 'rgba(53, 30, 17, 0.72)';
    ctx.fill();
    ctx.restore();
    // Nasser, aufgeworfener Rand, keine Änderung der Umriss- oder Profilform.
    shape(ctx);
    ctx.lineWidth = 0.35;
    ctx.strokeStyle = 'rgba(211, 142, 70, 0.35)';
    ctx.stroke();
    ctx.save();
    ctx.clip();
    const random = seeded(23);
    for (let i = 0; i < 260; i++) {
      const px = -14 + random() * 28, py = -29 + random() * 59;
      ctx.fillStyle = i % 2 ? 'rgba(245, 180, 118, 0.24)' : 'rgba(12, 9, 8, 0.25)';
      ctx.fillRect(px, py, 0.15 + random() * 0.55, 0.1 + random() * 0.8);
    }
    ctx.restore();
  }
  ctx.save();
  solePath(ctx);
  ctx.clip();
  // Die schrägen Profilrillen bleiben ebenso deutlich wie im kleinen Rätsel.
  for (let i = -26; i < 6; i += 7) {
    ctx.lineWidth = 1.65;
    ctx.strokeStyle = 'rgba(174, 116, 65, 0.72)';
    line(ctx, -16, i + 5, 16, i - 3);
    ctx.lineWidth = 0.35;
    ctx.strokeStyle = 'rgba(247, 185, 110, 0.62)';
    line(ctx, -16, i + 5.85, 16, i - 2.15);
  }
  ctx.restore();
  ctx.restore();
}

// state.foot: 0 = Schuh ist weg, 1 = steht auf dem Boden, 2 = wieder weg, Abdruck bleibt
export function drawShoe(ctx, state) {
  const floor = loadedPicture(SHOE_FLOOR);
  const plate = cachedLayer(floor ? 'w23-shoe-film' : 'w23-shoe', (c) => {
    if (floor) {
      c.drawImage(floor, 0, 0, 1280, 720);
      closePrint(c, 500, 360, -1, -0.05);
      vignette(c, 0, 0, 1280, 720, 0.38);
      return;
    }
    c.fillStyle = '#5a4130';
    c.fillRect(0, 0, 1280, 720);
    for (const [x, y, w, h, s] of [[330, 190, 620, 330, 3], [960, 170, 600, 330, 4], [310, 545, 640, 330, 6], [965, 540, 640, 340, 8]]) stonePlate(c, x, y, w, h, s);
    glow(c, 640, 330, 520, '255, 190, 110', 0.2);
    drawPrint(c, 500, 360, { side: -1, scale: 6.4, style: 'notch', angle: -0.05 });
    vignette(c, 0, 0, 1280, 720, 0.75);
  });
  ctx.drawImage(plate, 0, 0, 1280, 720);
  const down = state.foot <= 1 ? state.foot : 2 - state.foot;
  if (state.foot > 1) {
    if (floor) closePrint(ctx, 772, 360, 1, 0.05);
    else drawPrint(ctx, 772, 360, { scale: 6.4, style: 'notch', angle: 0.05 });
  }
  if (down > 0) {
    const e = down * down * (3 - 2 * down);
    ctx.save();
    ctx.globalAlpha *= Math.min(1, down * 3);
    ctx.beginPath();
    ctx.ellipse(772 + (1 - e) * 10, 372, 77 + (1 - e) * 42, 195 + (1 - e) * 48, 0, 0, TAU);
    ctx.fillStyle = `rgba(0, 0, 0, ${0.10 + 0.18 * e})`;
    ctx.fill();
    singleBoot(ctx, 772, 352 - (1 - e) * 190, 6.6 + (1 - e) * 1.6);
    ctx.restore();
  }
}

// Josephs rechter Stiefel ganz nah, von oben: Kappe, Riemen mit Schnalle, gelber Hosenaufschlag
function singleBoot(ctx, x, y, scale) {
  const size = (300 * scale) / 6.6, high = (460 * scale) / 6.6;
  const bootArt = loadedPicture(SHOE_BOOT);
  if (bootArt) {
    const fit = Math.min(size / bootArt.naturalWidth, high / bootArt.naturalHeight);
    const w = bootArt.naturalWidth * fit, h = bootArt.naturalHeight * fit;
    ctx.drawImage(bootArt, x - w / 2, y - h / 2, w, h);
    return;
  }
  ctx.drawImage(cachedLayer('w23-boot', (c) => {
    c.translate(150, 230);
    const boot = (grow) => {
      c.beginPath();
      c.moveTo(-58 - grow, 120);
      c.bezierCurveTo(-66 - grow, 50, -96 - grow, -20, -88 - grow, -110);
      c.bezierCurveTo(-82 - grow, -188 - grow, 28 + grow, -224 - grow, 74 + grow, -128);
      c.bezierCurveTo(104 + grow, -58, 78 + grow, 30, 70 + grow, 120);
      c.bezierCurveTo(66 + grow, 192 + grow, -54 - grow, 192 + grow, -58 - grow, 120);
      c.closePath();
    };
    c.lineWidth = 7;
    c.strokeStyle = OUTLINE;
    boot(9);
    c.fillStyle = '#2b170c'; // Sohlenrand
    c.fill();
    c.stroke();
    boot(0);
    const leather = c.createLinearGradient(-90, -180, 90, 170);
    leather.addColorStop(0, '#b06a38');
    leather.addColorStop(0.5, '#8a4c27');
    leather.addColorStop(1, '#54290f');
    c.fillStyle = leather;
    c.fill();
    c.stroke();
    c.save();
    boot(0);
    c.clip();
    fineGrain(c, -110, -220, 220, 420, { seed: 6, count: 0.03, dark: 0.2, light: 0.1 });
    // Kappe mit Naht
    c.beginPath();
    c.ellipse(-6, -196, 122, 100, 0.06, 0, TAU);
    c.fillStyle = 'rgba(58, 28, 12, 0.45)';
    c.fill();
    c.lineWidth = 5;
    c.stroke();
    c.setLineDash([9, 8]);
    c.lineWidth = 3;
    c.strokeStyle = 'rgba(240, 200, 140, 0.75)';
    c.beginPath();
    c.ellipse(-6, -196, 122, 112, 0.06, 0, TAU);
    c.stroke();
    boot(-10);
    c.stroke();
    c.setLineDash([]);
    // Glanz auf der Kappe
    c.beginPath();
    c.ellipse(-38, -146, 14, 36, 0.35, 0, TAU);
    c.fillStyle = 'rgba(255, 226, 180, 0.32)';
    c.fill();
    // Riemen
    c.beginPath();
    c.moveTo(-110, -46); c.quadraticCurveTo(0, -72, 110, -40); c.lineTo(110, -2); c.quadraticCurveTo(0, -34, -110, -8);
    c.closePath();
    c.fillStyle = '#4a2410';
    c.fill();
    c.lineWidth = 5;
    c.strokeStyle = OUTLINE;
    c.stroke();
    c.restore();
    c.lineWidth = 11;
    c.strokeStyle = OUTLINE;
    c.strokeRect(20, -66, 44, 46);
    c.lineWidth = 6;
    c.strokeStyle = '#e9b949';
    c.strokeRect(20, -66, 44, 46);
    line(c, 42, -64, 42, -30);
    // Hosenbein von oben: gelber Aufschlag, darin der Stoff
    for (const [rx, ry, color] of [[78, 84, '#e8b93c'], [58, 63, '#8a7a45'], [42, 46, '#6b5e34']]) {
      c.beginPath();
      c.ellipse(5, 92, rx, ry, 0, 0, TAU);
      c.fillStyle = color;
      c.fill();
      c.lineWidth = 6;
      c.strokeStyle = OUTLINE;
      c.stroke();
    }
    c.lineWidth = 3;
    c.strokeStyle = 'rgba(60, 40, 10, 0.55)';
    for (let i = 0; i < 9; i++) {
      const a = i * 0.7 + 0.3;
      line(c, 5 + Math.cos(a) * 64, 92 + Math.sin(a) * 69, 5 + Math.cos(a) * 72, 92 + Math.sin(a) * 77);
    }
  }, 300, 460), x - size / 2, y - high / 2, size, high);
}

// ============================================================================================
//  2. Das Rillenschloss
// ============================================================================================
export const strokePoint = (figure, id) => ({ x: 640 + figure.points[id][0] * 186, y: 392 + figure.points[id][1] * 178 });
// Griff einer Lücke: in der Mitte, bei CF weiter vorne (sonst liegt er auf der Rille EG)
export const gapPoint = (figure, gap) => {
  const [a, b] = [...gap].map((id) => strokePoint(figure, id)), u = gap === 'CF' ? 0.72 : 0.5;
  return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u };
};
export const strokeAgain = { id: 'again', x: 1010, y: 600, w: 160, h: 48, text: 'Von vorn' };

// Eine Rille als Linie; die doppelte Wand läuft in zwei Bögen
function groovePath(ctx, figure, id) {
  const [a, b] = [...figure.grooves[id]].map((p) => strokePoint(figure, p));
  const key = [...figure.grooves[id]].sort().join('');
  const twins = figure.grooves.map((g, i) => ([...g].sort().join('') === key ? i : -1)).filter((i) => i >= 0);
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  if (twins.length > 1) ctx.quadraticCurveTo((a.x + b.x) / 2 + (twins[0] === id ? -44 : 44), (a.y + b.y) / 2, b.x, b.y);
  else ctx.lineTo(b.x, b.y);
}

function grooveLayer(ctx, level) {
  tunnelBehind(ctx);
  ironPlate(ctx, 290, 74, 700, 590, { tone: [70, 62, 52], seed: 12 + level, rivets: 5 });
  const brass = ctx.createLinearGradient(330, 110, 950, 620);
  brass.addColorStop(0, '#e6bd66');
  brass.addColorStop(0.45, '#a97a30');
  brass.addColorStop(1, '#6e4a1b');
  roundedRect(ctx, 328, 108, 624, 522, 14);
  ctx.fillStyle = brass;
  ctx.fill();
  ctx.save();
  ctx.clip();
  fineGrain(ctx, 328, 108, 624, 522, { seed: 21, count: 0.02, dark: 0.18, light: 0.16 });
  ctx.restore();
  ctx.lineWidth = 4;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  for (const [x, y] of [[352, 132], [928, 132], [352, 606], [928, 606]]) screw(ctx, x, y, 9, x * 0.01);
  const figure = FIGURES[level];
  ctx.lineCap = 'round';
  for (const [width, color, dy] of [[21, 'rgba(255, 236, 180, 0.6)', 2], [19, OUTLINE, 0], [13, '#3a2512', 1]]) {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.save();
    ctx.translate(0, dy);
    figure.grooves.forEach((_, id) => { groovePath(ctx, figure, id); ctx.stroke(); });
    ctx.restore();
  }
  for (const id in figure.points) {
    const p = strokePoint(figure, id);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 17, 0, TAU);
    ctx.fillStyle = '#2a190c';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#f0cf85';
    ctx.stroke();
  }
}

// Die vierte Gravur: wo das lose Stück hinpasst, dazu Laterne (Anfang) und Tor (Ende)
function drawGaps(ctx, figure, state) {
  ctx.save();
  ctx.lineCap = 'round';
  for (const gap of figure.gaps) {
    const [a, b] = [...gap].map((id) => strokePoint(figure, id)), set = state.gap === gap;
    if (set) {
      for (const [width, color, dy] of [[21, 'rgba(255, 246, 210, 0.75)', 2], [19, OUTLINE, 0], [13, '#5a3a17', 1]]) {
        ctx.lineWidth = width;
        ctx.strokeStyle = color;
        line(ctx, a.x, a.y + dy, b.x, b.y + dy);
      }
    } else {
      ctx.setLineDash([4, 15]);
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(52, 30, 10, 0.62)';
      line(ctx, a.x, a.y, b.x, b.y);
      ctx.setLineDash([]);
    }
    const p = gapPoint(figure, gap);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 15, 0, TAU);
    ctx.fillStyle = set ? '#ffcf6b' : '#d8b063';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
    ctx.lineWidth = 3.5;
    line(ctx, p.x - 6, p.y, p.x + 6, p.y);
    if (!set) line(ctx, p.x, p.y - 6, p.x, p.y + 6);
  }
  ctx.restore();
  const from = strokePoint(figure, 'A'), to = strokePoint(figure, 'F');
  ctx.drawImage(cachedLayer('w23-lantern', lantern, 90, 90), from.x - 27, from.y - 82, 54, 54);
  // Das Tor
  ctx.save();
  ctx.translate(to.x, to.y - 30);
  ctx.beginPath();
  ctx.moveTo(-19, 0);
  ctx.lineTo(-19, -24);
  ctx.arc(0, -24, 19, Math.PI, 0);
  ctx.lineTo(19, 0);
  ctx.closePath();
  ctx.fillStyle = '#f7ecd2';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  ctx.lineWidth = 2.5;
  for (const x of [-9, 0, 9]) line(ctx, x, -1, x, -40);
  ctx.restore();
  if (!state.gap) {
    // Das lose Stück liegt neben der Platte
    ctx.save();
    ctx.translate(1100, 380);
    ctx.rotate(-0.5);
    for (const [width, color] of [[25, OUTLINE], [19, '#c99643'], [9, '#3a2512']]) {
      ctx.lineCap = 'round';
      ctx.lineWidth = width;
      ctx.strokeStyle = color;
      line(ctx, -58, 0, 58, 0);
    }
    ctx.restore();
    small(ctx, 'Ein loses Stück.', 1100, 462);
    small(ctx, 'Wohin gehört es?', 1100, 488);
  }
}

// state = { level, trail: ['A', …], gap: 'BD' … oder null, time, done: 0…1 }
export function drawStroke(ctx, state) {
  const { level, trail } = state, figure = withPiece(FIGURES[level], state.gap);
  ctx.drawImage(cachedLayer('w23-grooves-' + level, (c) => grooveLayer(c, level)), 0, 0, 1280, 720);
  heading(ctx, 'Alles in einem Zug');
  if (figure.gaps) drawGaps(ctx, figure, state);
  const used = usedGrooves(figure, trail);
  ctx.save();
  ctx.lineCap = 'round';
  for (const [width, color] of [[17, 'rgba(255, 190, 90, 0.35)'], [8, state.done ? '#fff4cf' : '#ffcf6b']]) {
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    for (const id of used) { groovePath(ctx, figure, id); ctx.stroke(); }
  }
  ctx.restore();
  // Der Stift: eine Stahlkugel
  if (trail.length) {
    const p = strokePoint(figure, trail.at(-1));
    glow(ctx, p.x, p.y, 60, WARM, 0.5);
    const steel = ctx.createRadialGradient(p.x - 6, p.y - 7, 1, p.x, p.y, 17);
    steel.addColorStop(0, '#ffffff');
    steel.addColorStop(0.5, '#b9b4aa');
    steel.addColorStop(1, '#4a4640');
    ctx.fillStyle = steel;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 16, 0, TAU);
    ctx.fill();
  } else {
    for (const id of figure.start ?? Object.keys(figure.points)) {
      const p = strokePoint(figure, id);
      glow(ctx, p.x, p.y, 34, WARM, 0.22 + 0.14 * Math.sin(state.time * 3));
    }
  }
  if (state.done) glow(ctx, 640, 380, 420, WARM, 0.35 * Math.sin(Math.min(1, state.done) * Math.PI));
  // Mit jedem Strich kommt eine Silbe dazu
  if (figure.words) {
    const said = figure.words.slice(0, used.length), verse = [said.slice(0, 8), said.slice(8)].map((words) => words.join('').replace(/-$/, ''));
    verse.forEach((value, i) => text(ctx, value, 640, 148 + i * 30, { font: `bold 25px ${SERIF}`, color: '#3a2108', align: 'center' }));
  }
  for (let i = 0; i < FIGURES.length; i++) {
    ctx.beginPath();
    ctx.arc(1090 + (i - (FIGURES.length - 1) / 2) * 34, 130, 10, 0, TAU);
    ctx.fillStyle = i < level || state.done ? '#ffcf6b' : 'rgba(20, 12, 8, 0.8)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#a9793f';
    ctx.stroke();
  }
  drawButton(ctx, strokeAgain);
}

// ============================================================================================
//  3. Die Lichtkammern
// ============================================================================================
// Von oben: Steinboden, Ziegelmauern mit Emailschildern, Laternen. Rechts die Regeln und drei Knöpfe.
const BOARD = { x: 442, y: 384, w: 680, h: 520 };
const CELL = CHAMBERS.map((rows) => Math.min(100, Math.floor(BOARD.w / rows[0].length), Math.floor(BOARD.h / rows.length)));

function cellCorner(level, id) {
  const rows = CHAMBERS[level], columns = rows[0].length, size = CELL[level];
  return { x: BOARD.x + ((id % columns) - columns / 2) * size, y: BOARD.y + (Math.floor(id / columns) - rows.length / 2) * size };
}

const SPOTS = CHAMBERS.map((rows, level) => [...rows.join('')].flatMap((kind, id) => {
  const { x, y } = cellCorner(level, id);
  return kind === '.' ? [{ id, x: x + 2, y: y + 2, w: CELL[level] - 4, h: CELL[level] - 4 }] : [];
}));
export const chamberSpots = (level) => SPOTS[level];
export const chamberButtons = [
  { id: 'chalk', x: 900, y: 500, w: 280, h: 54, text: 'Kreidekreuz: aus' },
  { id: 'undo', x: 900, y: 566, w: 152, h: 54, text: 'Rückgängig' },
  { id: 'again', x: 1064, y: 566, w: 116, h: 54, text: 'Von vorn' },
];

// Eine Laterne, 90 × 90
function lantern(ctx) {
  ctx.lineJoin = 'round';
  ctx.lineWidth = 4;
  ctx.strokeStyle = OUTLINE;
  ctx.beginPath();
  ctx.arc(45, 19, 11, Math.PI, 0);
  ctx.stroke();
  const glass = ctx.createRadialGradient(45, 46, 2, 45, 46, 26);
  glass.addColorStop(0, '#fffdec');
  glass.addColorStop(0.5, '#ffdb78');
  glass.addColorStop(1, '#ee9a30');
  roundedRect(ctx, 27, 30, 36, 36, 7);
  ctx.fillStyle = glass;
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = 2.5;
  line(ctx, 45, 31, 45, 65);
  ctx.lineWidth = 4;
  ctx.fillStyle = '#7c2f20';
  for (const [x, y, w, h] of [[32, 18, 26, 12], [22, 65, 46, 11]]) {
    roundedRect(ctx, x, y, w, h, 4);
    ctx.fill();
    ctx.stroke();
  }
}

// Bodenplatte, dunkel oder im Licht
function floorTile(ctx, size, id, bright) {
  const random = seeded(id * 13 + 5), tone = random() * 10;
  roundedRect(ctx, 2, 2, size - 4, size - 4, 6);
  ctx.fillStyle = bright ? `rgb(${246 - tone}, ${206 - tone}, ${128 - tone})` : `rgb(${50 + tone}, ${44 + tone}, ${44 + tone})`;
  ctx.fill();
  ctx.save();
  ctx.clip();
  fineGrain(ctx, 2, 2, size - 4, size - 4, { seed: id + 3, count: 0.06, dark: bright ? 0.14 : 0.35, light: bright ? 0.35 : 0.1, size: 2.4 });
  ctx.fillStyle = bright ? 'rgba(255, 250, 220, 0.5)' : 'rgba(255, 235, 200, 0.08)';
  ctx.fillRect(4, 3, size - 8, 3);
  ctx.restore();
}

function brickBlock(ctx, x, y, size, id) {
  const random = seeded(id * 7 + 2), high = size / 4;
  ctx.fillStyle = '#1c0f09';
  ctx.fillRect(x, y, size, size);
  for (let r = 0; r < 4; r++) {
    for (let c = -1; c < 2; c++) {
      const x0 = Math.max(0, c * size * 0.62 + (r % 2 ? size * 0.31 : 0) + 1.5), x1 = Math.min(size, (c + 1) * size * 0.62 + (r % 2 ? size * 0.31 : 0) - 1.5);
      if (x1 - x0 < 4) continue;
      const tone = random() * 34;
      ctx.fillStyle = `rgb(${108 + tone}, ${52 + tone * 0.6}, ${32 + tone * 0.4})`;
      ctx.fillRect(x + x0, y + r * high + 1.5, x1 - x0, high - 3);
    }
  }
}

function chamberLayer(ctx, level) {
  tunnelBehind(ctx);
  const rows = CHAMBERS[level], size = CELL[level], columns = rows[0].length;
  const w = columns * size, h = rows.length * size, x = BOARD.x - w / 2, y = BOARD.y - h / 2;
  roundedRect(ctx, x - 20, y - 20, w + 40, h + 40, 12);
  ctx.fillStyle = '#2b1610';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#8b4a2c';
  roundedRect(ctx, x - 13, y - 13, w + 26, h + 26, 8);
  ctx.stroke();
  ctx.fillStyle = '#120c0a';
  ctx.fillRect(x, y, w, h);
  [...rows.join('')].forEach((kind, id) => {
    const p = cellCorner(level, id);
    if (kind === '.') {
      ctx.save();
      ctx.translate(p.x, p.y);
      floorTile(ctx, size, id, false);
      ctx.restore();
    } else {
      brickBlock(ctx, p.x, p.y, size, id);
      ctx.lineWidth = 3;
      ctx.strokeStyle = OUTLINE;
      ctx.strokeRect(p.x + 1, p.y + 1, size - 2, size - 2);
    }
  });
  // Regeln auf Emaille
  roundedRect(ctx, 880, 112, 320, 356, 12);
  ctx.fillStyle = '#efe4c6';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#7b231b';
  ctx.stroke();
  for (const [sx, sy] of [[898, 130], [1182, 130], [898, 450], [1182, 450]]) screw(ctx, sx, sy, 6, sx * 0.02);
  ctx.drawImage(cachedLayer('w23-lantern', lantern, 90, 90), 1013, 122, 54, 54);
  const rules = [
    ['Eine Laterne leuchtet', 'geradeaus in alle vier', 'Richtungen bis zur Wand.'],
    ['Jedes Feld soll hell sein.'],
    ['Keine Laterne darf eine', 'andere anleuchten.'],
    ['Die Zahl sagt, wie viele', 'Laternen direkt daneben', 'stehen.'],
  ];
  let at = 206;
  for (const rule of rules) {
    for (const value of rule) {
      text(ctx, value, 1040, at, { font: `bold 20px ${PRINT}`, color: '#3a2417', align: 'center' });
      at += 25;
    }
    at += 14;
  }
}

// state = { level, lamps: Map(Feld → Alter), marks: Set, glow: [0…1 je Feld], chalk, time, done: 0…1 }
export function drawChamber(ctx, state) {
  const { level } = state, rows = CHAMBERS[level], size = CELL[level], kinds = rows.join('');
  ctx.drawImage(cachedLayer('w23-chamber-' + level, (c) => chamberLayer(c, level)), 0, 0, 1280, 720);
  heading(ctx, 'Die Lichtkammer');
  const { clash, counts, dark } = lookAround(rows, new Set(state.lamps.keys()));
  const flicker = 0.95 + 0.05 * Math.sin(state.time * 7) * Math.sin(state.time * 2.3);
  ctx.save();
  for (const { id } of SPOTS[level]) {
    const { x, y } = cellCorner(level, id), light = state.glow[id] ?? 0;
    if (light > 0.02) {
      ctx.globalAlpha = Math.min(1, light) * flicker;
      ctx.drawImage(cachedLayer(`w23-lit-${size}-${id % 6}`, (c) => floorTile(c, size, id % 6, true), size, size), x, y, size, size);
    }
  }
  ctx.restore();
  for (const [id, count] of Object.entries(counts)) {
    const p = cellCorner(level, Number(id)), x = p.x + size / 2, y = p.y + size / 2, want = Number(kinds[id]);
    ctx.beginPath();
    ctx.arc(x, y, size * 0.31, 0, TAU);
    ctx.fillStyle = count > want ? '#c5442f' : count === want ? '#ffcf6b' : '#efe4c6';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
    text(ctx, kinds[id], x, y + size * 0.15, { font: `bold ${Math.round(size * 0.43)}px ${SERIF}`, color: count > want ? '#fff3dc' : '#2b1a0c', align: 'center' });
  }
  const art = cachedLayer('w23-lantern', lantern, 90, 90), wide = size * 0.92;
  for (const id of state.lamps.keys()) {
    const p = cellCorner(level, id), x = p.x + size / 2, y = p.y + size / 2;
    glow(ctx, x, y, size * 0.75, clash.has(id) ? '255, 60, 40' : '255, 246, 205', clash.has(id) ? 0.75 + 0.2 * Math.sin(state.time * 8) : 0.7);
    ctx.drawImage(art, x - wide / 2, y - wide / 2, wide, wide);
  }
  ctx.save();
  ctx.strokeStyle = 'rgba(248, 244, 232, 0.92)';
  ctx.lineCap = 'round';
  ctx.lineWidth = 6;
  for (const id of state.marks) {
    const p = cellCorner(level, id), x = p.x + size / 2, y = p.y + size / 2, k = size * 0.15;
    ctx.strokeStyle = (state.glow[id] ?? 0) > 0.5 ? 'rgba(92, 58, 26, 0.85)' : 'rgba(248, 244, 232, 0.92)';
    line(ctx, x - k, y - k, x + k, y + k);
    line(ctx, x + k, y - k, x - k, y + k);
  }
  ctx.restore();
  if (state.done) glow(ctx, BOARD.x, BOARD.y, 460, WARM, 0.5 * Math.sin(Math.min(1, state.done) * Math.PI));
  for (const button of chamberButtons) {
    const on = button.id === 'chalk' && state.chalk;
    drawButton(ctx, on ? { ...button, text: 'Kreidekreuz: an' } : button, on);
  }
  small(ctx, dark ? `Noch dunkel: ${dark}` : clash.size ? 'Zwei leuchten sich an.' : state.done ? 'Alles hell.' : 'Eine Zahl stimmt noch nicht.', 1040, 656, { size: 21, color: '#ffcf6b' });
  for (let i = 0; i < CHAMBERS.length; i++) {
    ctx.beginPath();
    ctx.arc(1040 + (i - 1) * 34, 84, 9, 0, TAU);
    ctx.fillStyle = i < level || state.done ? '#ffcf6b' : 'rgba(20, 12, 8, 0.8)';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#a9793f';
    ctx.stroke();
  }
}

// ============================================================================================
//  4. Die morschen Bohlen
// ============================================================================================
const PLANK = { x: 96, y: 88, w: 88, h: 92 };
export const plankSpots = Array.from({ length: BRIDGE_COLUMNS * BRIDGE_ROWS }, (_, id) => ({
  id, x: PLANK.x + (id % BRIDGE_COLUMNS) * PLANK.w + 2, y: PLANK.y + Math.floor(id / BRIDGE_COLUMNS) * PLANK.h + 2, w: PLANK.w - 4, h: PLANK.h - 4, quiet: true,
}));
export const chalkSpot = { id: 'chalk', x: 940, y: 470, w: 250, h: 56, text: 'Kreidekreuz: aus' };
const NUMBER_COLORS = [null, '#fff3d2', '#ffd98a', '#ffb45e', '#ff8d4d', '#ff6a4a', '#ff5040', '#ff4038', '#ff3030'];

function plankTile(ctx, id, fresh) {
  plank(ctx, 1, 1, PLANK.w - 6, PLANK.h - 6, { tone: fresh ? [150, 104, 60] : [74, 54, 38], seed: id * 7 + 3, vertical: true, knots: 0 });
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = OUTLINE;
  roundedRect(ctx, 1, 1, PLANK.w - 6, PLANK.h - 6, 5);
  ctx.stroke();
  ctx.fillStyle = fresh ? 'rgba(255, 226, 170, 0.22)' : 'rgba(255, 226, 170, 0.1)';
  ctx.fillRect(4, 4, PLANK.w - 12, 3);
  if (!fresh) fineGrain(ctx, 2, 2, PLANK.w - 8, PLANK.h - 8, { seed: id + 2, count: 0.05, dark: 0.3, light: 0.2 });
  for (const y of [10, PLANK.h - 15]) rivet(ctx, PLANK.w / 2 - 2, y, 3, [90, 80, 70]);
}

function bridgeLayer(ctx) {
  tunnelBehind(ctx);
  // Der Schacht unter dem Steg
  roundedRect(ctx, PLANK.x - 16, PLANK.y - 14, PLANK.w * BRIDGE_COLUMNS + 28, PLANK.h * BRIDGE_ROWS + 24, 14);
  ctx.fillStyle = '#060404';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#3b2517';
  ctx.stroke();
  roundedRect(ctx, 916, 88, 300, 340, 10);
  ctx.fillStyle = 'rgba(22, 14, 9, 0.88)';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#a9793f';
  ctx.stroke();
}

// state = { bridge, open: Set, marks: Set, broken: Set, chalk, shake, hint }
export function drawBridge(ctx, state) {
  ctx.drawImage(cachedLayer('w23-bridge', bridgeLayer), 0, 0, 1280, 720);
  heading(ctx, 'Der morsche Steg');
  ctx.save();
  if (state.shake > 0) ctx.translate(Math.sin(state.shake * 90) * 7 * state.shake, Math.cos(state.shake * 70) * 5 * state.shake);
  for (const { id, x, y } of plankSpots) {
    if (state.broken.has(id)) {
      brokenPlank(ctx, x, y, id);
      continue;
    }
    const fresh = state.open.has(id);
    ctx.drawImage(cachedLayer(`w23-plank-${fresh ? 'neu' : 'alt'}-${id}`, (c) => plankTile(c, id, fresh), PLANK.w, PLANK.h), x, y, PLANK.w, PLANK.h);
    const cx = x + PLANK.w / 2 - 2, cy = y + PLANK.h / 2 - 1;
    const n = fresh ? rottenAround(state.bridge, id) : 0;
    if (n) text(ctx, String(n), cx, cy + 15, { font: `bold 44px ${SERIF}`, color: NUMBER_COLORS[n], align: 'center' });
    if (state.marks.has(id)) {
      ctx.strokeStyle = 'rgba(248, 244, 232, 0.92)';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      line(ctx, cx - 20, cy - 22, cx + 19, cy + 21);
      line(ctx, cx + 20, cy - 20, cx - 21, cy + 22);
    }
  }
  ctx.restore();
  const left = state.bridge.length - state.broken.size - state.marks.size;
  small(ctx, 'Die Zahl sagt,', 1066, 132, { size: 21 });
  small(ctx, 'wie viele der Bohlen', 1066, 160, { size: 21 });
  small(ctx, 'ringsum morsch sind.', 1066, 188, { size: 21 });
  small(ctx, 'Alle festen Bohlen finden.', 1066, 232, { size: 19, color: 'rgba(255, 235, 200, 0.65)' });
  text(ctx, String(Math.max(0, left)), 1066, 334, { font: `bold 78px ${SERIF}`, color: '#ffcf6b', align: 'center' });
  small(ctx, 'morsche noch ohne Kreuz', 1066, 372, { size: 19 });
  drawButton(ctx, { ...chalkSpot, text: 'Kreidekreuz: ' + (state.chalk ? 'an' : 'aus') }, state.chalk);
  if (!touch.active) small(ctx, 'oder Rechtsklick auf die Bohle', 1066, 552, { size: 17, color: 'rgba(255, 235, 200, 0.6)' });
}

function brokenPlank(ctx, x, y, id) {
  ctx.drawImage(cachedLayer('w23-broken-' + id, (c) => {
    const random = seeded(id + 40);
    for (const top of [true, false]) {
      c.beginPath();
      c.moveTo(2, top ? 2 : PLANK.h - 6);
      c.lineTo(PLANK.w - 6, top ? 2 : PLANK.h - 6);
      for (let k = 8; k >= 0; k--) c.lineTo(2 + (k / 8) * (PLANK.w - 8), (top ? 18 : PLANK.h - 22) + (random() - 0.5) * 20);
      c.closePath();
      c.fillStyle = '#4c3423';
      c.fill();
      c.lineWidth = 3;
      c.strokeStyle = OUTLINE;
      c.stroke();
    }
  }, PLANK.w, PLANK.h), x, y, PLANK.w, PLANK.h);
}

// ============================================================================================
//  5. Die Drehscheibe
// ============================================================================================
const HUB = { x: 430, y: 362, r: 104 };
const SLOT = [244, 160]; // Abstand der Stellplätze: hinten, vorne
const trackAngle = (track) => ((track * 30 - 90) * Math.PI) / 180;
export const CARS = { S: 'Stein', K: 'Kohle', F: 'Fass', H: 'Holz', D: 'Draisine' };

// Wo steht der i-te Wagen auf dem Gleis? Bei Gleisen für einen Wagen gibt es nur den vorderen Platz.
export function slotPoint(track, i) {
  const r = TRACK_ROOM[track] === 1 ? SLOT[1] : SLOT[i], a = trackAngle(track);
  return { x: HUB.x + Math.cos(a) * r, y: HUB.y + Math.sin(a) * r, angle: a };
}
export const trackSpots = Object.keys(TRACK_ROOM).map((track) => {
  const a = trackAngle(track), r = TRACK_ROOM[track] === 1 ? SLOT[1] : (SLOT[0] + SLOT[1]) / 2;
  return { id: track, cx: HUB.x + Math.cos(a) * r, cy: HUB.y + Math.sin(a) * r, r: TRACK_ROOM[track] === 1 ? 58 : 86, quiet: true };
});
export const hubTarget = (track) => trackAngle(track);
export const turntableAgain = { id: 'again', x: 930, y: 588, w: 200, h: 50, text: 'Von vorn' };

function rails(ctx, r0, r1) {
  ctx.strokeStyle = '#3a2618';
  ctx.lineWidth = 13;
  for (let r = r0 + 10; r < r1; r += 26) line(ctx, r, -30, r, 30);
  for (const [w, color] of [[9, OUTLINE], [5, '#a79c8c']]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    line(ctx, r0, -17, r1, -17);
    line(ctx, r0, 17, r1, 17);
  }
}

function turntableLayer(ctx) {
  tunnelBehind(ctx);
  const ground = ctx.createRadialGradient(HUB.x, HUB.y, 60, HUB.x, HUB.y, 460);
  ground.addColorStop(0, '#6b5542');
  ground.addColorStop(0.7, '#493829');
  ground.addColorStop(1, '#2b2018');
  roundedRect(ctx, 60, 70, 740, 590, 26);
  ctx.fillStyle = ground;
  ctx.fill();
  ctx.save();
  ctx.clip();
  fineGrain(ctx, 60, 70, 740, 590, { seed: 8, count: 0.05, dark: 0.4, light: 0.16, size: 4 });
  ctx.restore();
  ctx.lineWidth = 5;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  for (const track of Object.keys(TRACK_ROOM)) {
    const a = trackAngle(track), end = TRACK_ROOM[track] === 1 ? 204 : 288;
    ctx.save();
    ctx.translate(HUB.x, HUB.y);
    ctx.rotate(a);
    rails(ctx, 110, end);
    ctx.fillStyle = '#7b231b';
    ctx.strokeStyle = OUTLINE;
    ctx.lineWidth = 3;
    roundedRect(ctx, end - 3, -27, 12, 54, 3);
    ctx.fill();
    ctx.stroke();
    // Riss in der Schiene
    if (TRACK_ROOM[track] === 1) {
      ctx.strokeStyle = '#ff8a4a';
      ctx.lineWidth = 3;
      for (const y of [-17, 17]) {
        ctx.beginPath();
        ctx.moveTo(124, y - 10); ctx.lineTo(130, y - 2); ctx.lineTo(123, y + 3); ctx.lineTo(131, y + 11);
        ctx.stroke();
      }
    }
    ctx.restore();
    // Kreidezahl neben dem Gleis
    const side = a + 0.32, r = 202;
    text(ctx, track, HUB.x + Math.cos(side) * r, HUB.y + Math.sin(side) * r + 11, { font: `bold 32px ${SERIF}`, color: 'rgba(248, 244, 232, 0.85)', align: 'center' });
  }
  ctx.beginPath();
  ctx.arc(HUB.x, HUB.y, HUB.r + 10, 0, TAU);
  ctx.fillStyle = '#0d0907';
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#8a7a66';
  ctx.stroke();
  // Tafel
  roundedRect(ctx, 850, 92, 360, 470, 12);
  ctx.fillStyle = '#23302b';
  ctx.fill();
  ctx.lineWidth = 9;
  ctx.strokeStyle = '#7a4d29';
  ctx.stroke();
  const chalk = 'rgba(245, 243, 230, 0.92)';
  const row = (value, y, size = 22, color = chalk) => text(ctx, value, 882, y, { font: `bold ${size}px ${PRINT}`, color });
  row('Wohin damit', 138, 25, '#ffcf6b');
  row('12   nur die Draisine', 180);
  row('2     beide Kohlewagen', 214);
  row('6     beide Steinwagen', 248);
  row('Risse in der Schiene', 304, 25, '#ffcf6b');
  row('4     kein Stein', 346);
  row('10   kein Stein, keine Kohle', 380);
  row('Platz', 436, 25, '#ffcf6b');
  row('4 und 10   ein Wagen', 478);
  row('sonst         zwei Wagen', 512);
}

function carTile(ctx, car) {
  // Mitte (60, 45), Fahrtrichtung waagerecht
  ctx.translate(60, 45);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  roundedRect(ctx, -37, -23, 82, 56, 8);
  ctx.fill();
  const body = { S: '#7a7f82', K: '#5d4634', F: '#6f4a2a', H: '#6f4a2a', D: '#8c3a24' }[car];
  roundedRect(ctx, -41, -28, 82, 56, 8);
  ctx.fillStyle = body;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  roundedRect(ctx, -33, -20, 66, 40, 5);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.fill();
  const random = seeded(car.charCodeAt(0));
  ctx.lineWidth = 2.5;
  if (car === 'S' || car === 'K') {
    for (let i = 0; i < 15; i++) {
      const x = -26 + (i % 5) * 13 + random() * 5 - 2, y = -13 + Math.floor(i / 5) * 13 + random() * 5 - 2, r = 7 + random() * 3;
      const tone = random() * 40;
      ctx.beginPath();
      for (let k = 0; k < 6; k++) ctx.lineTo(x + Math.cos(k * 1.05 + i) * r, y + Math.sin(k * 1.05 + i) * r * 0.9);
      ctx.closePath();
      ctx.fillStyle = car === 'S' ? `rgb(${168 + tone}, ${166 + tone}, ${158 + tone})` : `rgb(${30 + tone * 0.7}, ${29 + tone * 0.7}, ${32 + tone * 0.7})`;
      ctx.fill();
      ctx.stroke();
    }
  }
  if (car === 'F') {
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, TAU);
    ctx.fillStyle = '#b77a3e';
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#5a3417';
    for (let i = -2; i <= 2; i++) line(ctx, i * 8, -21 + Math.abs(i) * 3, i * 8, 21 - Math.abs(i) * 3);
    ctx.strokeStyle = '#2b2a2a';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, 21, 0, TAU);
    ctx.stroke();
  }
  if (car === 'H') {
    for (let i = 0; i < 4; i++) {
      roundedRect(ctx, -31, -20 + i * 10, 62, 10, 5);
      ctx.fillStyle = ['#c98f52', '#b47a40', '#cf9a60', '#a96f38'][i];
      ctx.fill();
      ctx.stroke();
    }
  }
  if (car === 'D') {
    // Herr Tick sitzt auf der Draisine und schläft: Glatze, graues Haar, Weste
    ctx.fillStyle = '#5d4630';
    ctx.beginPath();
    ctx.ellipse(-4, 0, 17, 19, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d9d4cb';
    for (const y of [-12, 12]) {
      ctx.beginPath();
      ctx.ellipse(-2, y, 9, 6, 0, 0, TAU);
      ctx.fill();
      ctx.stroke();
    }
    ctx.fillStyle = '#eab585';
    ctx.beginPath();
    ctx.arc(0, 0, 12, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#e2b24a';
    ctx.lineWidth = 5;
    line(ctx, 26, -16, 26, 16);
  }
}

export function drawCar(ctx, car, x, y, angle) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.drawImage(cachedLayer('w23-car-' + car, (c) => carTile(c, car), 120, 90), -60, -45, 120, 90);
  ctx.restore();
}

// state = { tracks, disc: Winkel der Scheibe, load: null | { car, x, y, angle }, moves, time }
export function drawTurntable(ctx, state, hover) {
  ctx.drawImage(cachedLayer('w23-turntable', turntableLayer), 0, 0, 1280, 720);
  heading(ctx, 'Die Drehscheibe');
  ctx.save();
  ctx.translate(HUB.x, HUB.y);
  ctx.rotate(state.disc);
  ctx.drawImage(cachedLayer('w23-disc', (c) => {
    c.translate(120, 120);
    c.beginPath();
    c.arc(0, 0, HUB.r, 0, TAU);
    c.save();
    c.clip();
    for (let i = -4; i < 4; i++) plank(c, i * 27, -108, 26, 216, { tone: [122, 80, 46], seed: i + 20, vertical: true });
    rails(c, -112, 112);
    c.restore();
    c.beginPath();
    c.arc(0, 0, HUB.r, 0, TAU);
    c.lineWidth = 7;
    c.strokeStyle = OUTLINE;
    c.stroke();
    c.lineWidth = 3;
    c.strokeStyle = '#c9a06a';
    c.beginPath();
    c.arc(0, 0, HUB.r - 7, 0, TAU);
    c.stroke();
  }, 240, 240), -120, -120, 240, 240);
  ctx.restore();
  if (hover) {
    const spot = trackSpots.find((s) => s.id === hover);
    glow(ctx, spot.cx, spot.cy, 110, WARM, 0.28);
  }
  for (const [track, cars] of Object.entries(state.tracks)) {
    [...cars].forEach((car, i) => {
      const p = slotPoint(track, i);
      drawCar(ctx, car, p.x, p.y, p.angle);
    });
  }
  if (state.load) drawCar(ctx, state.load.car, state.load.x, state.load.y, state.load.angle);
}

// ============================================================================================
//  6. Das Torgetriebe
// ============================================================================================
const UNIT = 12.2, ORIGIN = { x: 176, y: 296 };
export const axlePoint = (id) => ({ x: ORIGIN.x + AXLES[id].x * UNIT, y: ORIGIN.y + AXLES[id].y * UNIT });
export const axleSpots = FREE_AXLES.map((id) => ({ id, cx: axlePoint(id).x, cy: axlePoint(id).y, r: 34, quiet: true }));
const TRAY = { g12: [952, 154], g14: [1064, 154], tick: [1178, 154], d18: [972, 290], d20: [1132, 290], g24: [972, 442], d24: [1140, 442] };
const TRAY_SCALE = 0.42;
export const traySpots = Object.keys(GEARS).map((id) => ({ id, cx: TRAY[id][0], cy: TRAY[id][1], r: Math.max(46, (GEARS[id][0] / 2) * UNIT * TRAY_SCALE + 10), quiet: true }));
export const crankSpot = { id: 'turn', x: 940, y: 582, w: 240, h: 56, text: 'Kurbel drehen' };

function gearShape(ctx, teeth, unit) {
  // Zähne sitzen auf dem Teilkreis (Radius = Zähne / 2): 1 Einheit darüber, 1 darunter – so greifen sie ineinander
  const r = (teeth / 2) * unit, out = r + unit * 0.78, inn = r - unit * 0.86, step = TAU / teeth;
  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    for (const [d, rad] of [[-0.27, inn], [-0.15, out], [0.15, out], [0.27, inn]]) ctx.lineTo(Math.cos(a + d * step) * rad, Math.sin(a + d * step) * rad);
  }
  ctx.closePath();
}

function gearTile(ctx, teeth, front, special) {
  const size = teeth * UNIT + 40;
  ctx.translate(size / 2, size / 2);
  const metal = special ? ['#ffe39a', '#d9a33a', '#8a5c18'] : front ? ['#e8dfcf', '#a59b8a', '#5f574b'] : ['#a07a55', '#6f4e33', '#3c2819'];
  const r = (teeth / 2) * UNIT;
  const shade = ctx.createRadialGradient(-r * 0.35, -r * 0.4, 2, 0, 0, r * 1.25);
  metal.forEach((color, i) => shade.addColorStop(i / 2, color));
  gearShape(ctx, teeth, UNIT);
  ctx.fillStyle = shade;
  ctx.fill();
  // Die gleiche patinierte Metalltextur bleibt sauber an den exakt berechneten Zähnen beschnitten.
  const patina = picture(GEAR_PATINA);
  if (patina.complete && patina.naturalWidth) {
    ctx.save();
    ctx.clip();
    ctx.globalCompositeOperation = 'soft-light';
    ctx.globalAlpha = 0.62;
    ctx.drawImage(patina, -r - UNIT, -r - UNIT, (r + UNIT) * 2, (r + UNIT) * 2);
    ctx.restore();
  }
  // Eine innenliegende, schmale Phase betont die Zahnflanken, ohne die Geometrie zu verändern.
  ctx.save();
  ctx.clip();
  ctx.scale(0.95, 0.95);
  gearShape(ctx, teeth, UNIT);
  ctx.strokeStyle = special ? 'rgba(255,235,174,0.5)' : front ? 'rgba(242,236,217,0.35)' : 'rgba(219,166,112,0.35)';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();
  gearShape(ctx, teeth, UNIT);
  ctx.lineWidth = 3;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  // Aussparungen
  const inner = r - UNIT * 2.1;
  if (inner > 26) {
    const holes = teeth >= 20 ? 6 : 5;
    for (let i = 0; i < holes; i++) {
      const a = (i / holes) * TAU, mid = (inner + 18) / 2 + 2;
      ctx.beginPath();
      ctx.ellipse(Math.cos(a) * mid, Math.sin(a) * mid, (inner - 20) / 2.4, Math.min(20, inner * 0.24), a, 0, TAU);
      ctx.fillStyle = 'rgba(16, 9, 5, 0.82)';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  } else {
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.62, 0, TAU);
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.arc(0, 0, 13, 0, TAU);
  ctx.fillStyle = metal[1];
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.stroke();
}

function drawWheel(ctx, teeth, x, y, turn, { front = false, special = false, scale = 1 } = {}) {
  const size = teeth * UNIT + 40;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.rotate(turn);
  const patina = picture(GEAR_PATINA);
  const finish = patina.complete && patina.naturalWidth ? 'painted' : 'fallback';
  ctx.drawImage(cachedLayer(`w23-gear-${teeth}-${front}-${special}-${finish}`, (c) => gearTile(c, teeth, front, special), size, size), -size / 2, -size / 2, size, size);
  ctx.restore();
}

export function drawGear(ctx, id, x, y, turn = 0, scale = 1) {
  const [back, front] = GEARS[id];
  drawWheel(ctx, back, x, y, turn, { special: id === 'tick', scale });
  if (front) drawWheel(ctx, front, x, y, turn, { front: true, scale });
}

function gearLayer(ctx) {
  tunnelBehind(ctx);
  ironPlate(ctx, 64, 76, 800, 580, { tone: [50, 47, 45], seed: 41, rivets: 8 });
  // Die gezeichnete Einfassung, Nieten und mechanischen Achsen bleiben exakt an ihrem Ort.
  const patina = picture(GEAR_PATINA);
  if (patina.complete && patina.naturalWidth) {
    ctx.save();
    roundedRect(ctx, 76, 88, 776, 556, 12);
    ctx.clip();
    ctx.globalAlpha = 0.9;
    ctx.drawImage(patina, 76, 88, 776, 556);
    ctx.restore();
    for (let i = 0; i < 8; i++) {
      const x = 86 + i * (756 / 7);
      rivet(ctx, x, 98, 6, [120, 110, 95]);
      rivet(ctx, x, 634, 6, [120, 110, 95]);
    }
  }
  roundedRect(ctx, 884, 92, 356, 460, 14);
  ctx.fillStyle = 'rgba(24, 14, 8, 0.92)';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#7a4d29';
  ctx.stroke();
  // Schild am Riegel
  roundedRect(ctx, 556, 590, 280, 44, 6);
  ctx.fillStyle = '#c9a24a';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  text(ctx, 'Viermal rechts, dann einmal links', 696, 618, { font: `bold 16px ${PRINT}`, color: '#2d1b08', align: 'center' });
}

// Damit Zahn auf Lücke trifft: Anfangswinkel jedes Rades aus dem Rad, das es antreibt
function meshAngles(placed) {
  const angles = { crank: 0 };
  const speeds = gearSpeeds(placed);
  const teeth = { crank: [CRANK_TEETH], bolt: [undefined, BOLT_TEETH], ...Object.fromEntries(Object.entries(placed).map(([axle, id]) => [axle, GEARS[id]])) };
  const open = ['crank'];
  while (open.length) {
    const a = open.pop();
    for (const b of Object.keys(speeds)) {
      if (angles[b] !== undefined) continue;
      const level = [0, 1].find((l) => teeth[a][l] && teeth[b][l] && Math.abs(Math.hypot(AXLES[a].x - AXLES[b].x, AXLES[a].y - AXLES[b].y) - (teeth[a][l] + teeth[b][l]) / 2) < 0.6);
      if (level === undefined) continue;
      const direction = Math.atan2(AXLES[b].y - AXLES[a].y, AXLES[b].x - AXLES[a].x);
      const za = teeth[a][level], zb = teeth[b][level];
      const phase = (((direction - angles[a]) / (TAU / za)) % 1 + 1) % 1; // wo im Zahn von a liegt die Berührung?
      angles[b] = direction + Math.PI + (phase + 0.5) * (TAU / zb);
      open.push(b);
    }
  }
  return angles;
}

// state = { placed, hand: null | id, turn: Umdrehungen der Kurbel, slide: 0…1 Riegel offen, hasTick }
export function drawGears(ctx, state, mouse) {
  const patina = picture(GEAR_PATINA);
  const finish = patina.complete && patina.naturalWidth ? 'painted' : 'fallback';
  ctx.drawImage(cachedLayer('w23-gears-' + finish, gearLayer), 0, 0, 1280, 720);
  heading(ctx, 'Das Getriebe im Tor');
  const speeds = gearSpeeds(state.placed), angles = meshAngles(state.placed);
  const turnOf = (id) => (angles[id] ?? 0) + state.turn * TAU * (speeds[id] ?? 0);
  for (const id of FREE_AXLES) {
    const p = axlePoint(id);
    if (state.placed[id]) continue;
    if (state.hand) glow(ctx, p.x, p.y, 52, WARM, 0.4);
    ctx.beginPath();
    ctx.arc(p.x, p.y, 13, 0, TAU);
    ctx.fillStyle = '#b8a88c';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
  }
  // Riegelrad und Riegel
  const bolt = axlePoint('bolt'), slide = state.slide ?? 0;
  roundedRect(ctx, 760 - slide * 54, 118, 88, 40, 6);
  ctx.fillStyle = '#c9c2b4';
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  const all = [['crank', [CRANK_TEETH]], ['bolt', [undefined, BOLT_TEETH]], ...Object.entries(state.placed).map(([axle, id]) => [axle, GEARS[id], id])];
  for (const level of [0, 1]) {
    for (const [axle, z, id] of all) {
      if (!z[level]) continue;
      const p = axlePoint(axle);
      drawWheel(ctx, z[level], p.x, p.y, turnOf(axle), { front: level === 1, special: id === 'tick' });
    }
  }
  rivet(ctx, bolt.x, bolt.y, 9, [140, 120, 90]);
  // Kurbelgriff
  const k = axlePoint('crank'), a = turnOf('crank') + 2.2;
  ctx.lineCap = 'round';
  for (const [w, color] of [[17, OUTLINE], [10, '#c5442f']]) {
    ctx.lineWidth = w;
    ctx.strokeStyle = color;
    line(ctx, k.x, k.y, k.x + Math.cos(a) * 82, k.y + Math.sin(a) * 82);
  }
  ctx.beginPath();
  ctx.arc(k.x + Math.cos(a) * 82, k.y + Math.sin(a) * 82, 13, 0, TAU);
  ctx.fillStyle = '#e8c27a';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  // Kiste
  for (const id of Object.keys(GEARS)) {
    const [x, y] = TRAY[id], away = state.hand === id || Object.values(state.placed).includes(id) || (id === 'tick' && !state.hasTick);
    if (away) {
      ctx.beginPath();
      ctx.arc(x, y, 9, 0, TAU);
      ctx.fillStyle = 'rgba(255, 230, 180, 0.12)';
      ctx.fill();
      continue;
    }
    drawGear(ctx, id, x, y, 0.1, TRAY_SCALE);
    small(ctx, GEARS[id].join(' / '), x, y + (GEARS[id][0] / 2) * UNIT * TRAY_SCALE + 26, { size: 17, color: id === 'tick' ? '#ffcf6b' : 'rgba(255, 235, 200, 0.8)' });
  }
  drawButton(ctx, crankSpot);
  if (state.hand && mouse) drawGear(ctx, state.hand, mouse.x, mouse.y, 0.1, 0.98);
}

// ============================================================================================
//  7. Die Hand – Schattenriss vor dem hellen Tor
// ============================================================================================
let figures = null;
export function prepareHand() {
  figures ??= Promise.all(['joseph/walk-right/frame_00N.png', 'tick/walk-right/frame_00N.webp'].map((path) => Promise.all(
    [1, 2, 3, 4, 5, 6, 7, 8].map((n) => loadImage('assets/characters/' + path.replace('N', n)).then(shadowFigure)),
  ))).then(([joseph, tick]) => { figures.ready = { joseph, tick }; });
  return figures;
}

// Original-Walksprites mit zwei gecachten Beleuchtungen. Warm am Lampenschein, kalt am Schnee.
// Die Bilder bleiben dieselben Animationsphasen, keine statischen neuen Figuren.
function shadowFigure(image) {
  const h = 340, w = (image.naturalWidth / image.naturalHeight) * h;
  const lit = (cold) => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(w * 2);
    canvas.height = h * 2;
    const c = canvas.getContext('2d');
    c.drawImage(image, 0, 0, canvas.width, canvas.height);
    c.globalCompositeOperation = 'source-atop';
    const shade = c.createLinearGradient(0, 0, canvas.width, canvas.height * 0.55);
    if (cold) {
      shade.addColorStop(0, 'rgba(22, 24, 43, 0.56)');
      shade.addColorStop(0.65, 'rgba(25, 45, 80, 0.32)');
      shade.addColorStop(1, 'rgba(140, 182, 232, 0.16)');
    } else {
      shade.addColorStop(0, 'rgba(255, 170, 75, 0.12)');
      shade.addColorStop(0.55, 'rgba(56, 27, 21, 0.24)');
      shade.addColorStop(1, 'rgba(28, 17, 16, 0.54)');
    }
    c.fillStyle = shade;
    c.fillRect(0, 0, canvas.width, canvas.height);
    return canvas;
  };
  return { warm: lit(false), cold: lit(true), w, h };
}

const FLOOR = 610;
export const HAND_END = 800; // Schwelle: weiter geht Joseph nicht

function handLayer(ctx) {
  ctx.fillStyle = '#120c10';
  ctx.fillRect(0, 0, 1280, 720);
  const random = seeded(17);
  for (let y = -10; y < FLOOR; y += 44) {
    for (let x = -60 + (((y + 10) / 44) % 2) * 46; x < 1290; x += 92) {
      const cold = Math.max(0, 1 - Math.hypot(x - 1040, y - 380) / 700), warm = Math.max(0, 1 - Math.hypot(x - 130, y - 190) / 560), tone = random() * 9;
      roundedRect(ctx, x, y, 88, 40, 5);
      ctx.fillStyle = `rgb(${34 + cold * 40 + warm * 112 + tone}, ${24 + cold * 48 + warm * 52 + tone}, ${27 + cold * 74 + warm * 18 + tone})`;
      ctx.fill();
    }
  }
  fineGrain(ctx, 0, 0, 1280, FLOOR, { seed: 5, count: 0.01, dark: 0.25, light: 0.05 });
  // Tunnellampe links
  glow(ctx, 210, 150, 330, '255, 160, 70', 0.5);
  roundedRect(ctx, 186, 92, 48, 16, 5);
  ctx.fillStyle = '#4a3320';
  ctx.fill();
  roundedRect(ctx, 191, 106, 38, 62, 14);
  ctx.fillStyle = '#ffdf8f';
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  line(ctx, 210, 106, 210, 168);
  line(ctx, 192, 136, 228, 136);
  const floor = ctx.createLinearGradient(0, 0, 1280, 0);
  floor.addColorStop(0, '#6b4124');
  floor.addColorStop(0.4, '#33262a');
  floor.addColorStop(0.72, '#53647e');
  floor.addColorStop(1, '#a9c0dc');
  ctx.fillStyle = floor;
  ctx.fillRect(0, FLOOR, 1280, 110);
  // Das offene Tor, dahinter unscharf das Schneefeld
  const arch = () => {
    ctx.beginPath();
    ctx.moveTo(900, FLOOR);
    ctx.lineTo(900, 300);
    ctx.arc(1070, 300, 170, Math.PI, 0);
    ctx.lineTo(1240, FLOOR);
    ctx.closePath();
  };
  glow(ctx, 1070, 400, 430, '150, 190, 240', 0.4);
  ctx.save();
  arch();
  ctx.clip();
  ctx.fillStyle = '#5f86b8';
  ctx.fillRect(900, 120, 340, 500);
  filteredPicture(ctx, SNOW, 'blur(3px) brightness(1.3)', 150, -20, 1360, 765); // nur der Bahnhof – im Bild geht links schon jemand durch den Schnee
  ctx.restore();
  arch();
  ctx.lineWidth = 18;
  ctx.strokeStyle = '#140e14';
  ctx.stroke();
  vignette(ctx, 0, 0, 1280, 720, 0.35);
}

// state = { x: Josephs Stelle, tickX, step, tickStep, walking, apart, time }
export function drawHand(ctx, state) {
  const tunnel = loadedPicture(CINEMATIC_HAND);
  if (tunnel) ctx.drawImage(tunnel, 0, 0, 1280, 720);
  else ctx.drawImage(cachedLayer('w23-hand', handLayer), 0, 0, 1280, 720);
  // Zwei Spuren im Staub
  for (let x = 90; x < state.x + 20; x += 54) {
    if (x < state.tickX + 20) drawPrint(ctx, x, FLOOR + 30, { side: (x / 54) % 2 < 1 ? 1 : -1, angle: Math.PI / 2, scale: 0.55, color: 'rgba(10, 7, 12, 0.55)' });
    drawPrint(ctx, x + 24, FLOOR + 62, { side: (x / 54) % 2 < 1 ? 1 : -1, angle: Math.PI / 2, scale: 0.55, style: 'notch', color: 'rgba(10, 7, 12, 0.55)' });
  }
  const ready = figures?.ready;
  if (ready) {
    const put = (frames, x, step, walking, alpha = 1) => {
      const { warm, cold, w, h } = frames[walking ? Math.floor(step) % 8 : 0];
      const blue = Math.max(0, Math.min(1, (x - 340) / 650));
      ctx.save();
      const opacity = ctx.globalAlpha * alpha;
      ctx.globalAlpha = 0.35 * opacity;
      ctx.beginPath();
      ctx.ellipse(x - 16, FLOOR + 14, 74, 11, 0, 0, TAU);
      ctx.fillStyle = '#000000';
      ctx.fill();
      ctx.globalAlpha = opacity;
      // Beim Verblassen keine doppelte Alpha-Schichtung, sonst würde Tick am Ausgang wieder heller.
      if (opacity < 0.99 || blue >= 0.99) {
        ctx.drawImage(blue > 0.5 ? cold : warm, x - w / 2, FLOOR + 16 - h, w, h);
      } else {
        ctx.drawImage(warm, x - w / 2, FLOOR + 16 - h, w, h);
        ctx.globalAlpha = opacity * blue;
        if (blue > 0) ctx.drawImage(cold, x - w / 2, FLOOR + 16 - h, w, h);
      }
      ctx.restore();
    };
    put(ready.tick, state.tickX, state.tickStep, state.walking || state.apart, 1 - Math.max(0, Math.min(1, (state.tickX - 1010) / 110)));
    if (!state.apart) {
      // die beiden Arme, Hand in Hand
      const hand = { x: (state.x + state.tickX) / 2 + 4, y: FLOOR - 128 + Math.sin(state.step * 0.8) * (state.walking ? 3 : 0) };
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      const blue = Math.max(0, Math.min(1, (hand.x - 350) / 620));
      const mix = (a, b) => `rgb(${a.map((v, i) => Math.round(v * (1 - blue) + b[i] * blue)).join(',')})`;
      const arm = (start, bend, color, inner) => {
        for (const [width, stroke] of [[20, '#20140e'], [15, color], [1.6, inner]]) {
          ctx.lineWidth = width;
          ctx.strokeStyle = stroke;
          ctx.beginPath();
          ctx.moveTo(start.x, start.y);
          ctx.quadraticCurveTo(bend.x, bend.y, hand.x, hand.y);
          ctx.stroke();
        }
      };
      arm({ x: state.x - 10, y: FLOOR - 198 }, { x: state.x - 42, y: FLOOR - 150 },
        mix([104, 51, 24], [44, 44, 66]), mix([182, 105, 50], [95, 116, 152]));
      arm({ x: state.tickX + 12, y: FLOOR - 190 }, { x: state.tickX + 34, y: FLOOR - 142 },
        mix([115, 91, 61], [63, 65, 77]), mix([144, 114, 81], [89, 99, 121]));
      ctx.beginPath();
      ctx.ellipse(hand.x, hand.y, 13, 11, -0.24, 0, TAU);
      ctx.fillStyle = mix([178, 113, 69], [106, 113, 144]);
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#281c19';
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(hand.x - 6, hand.y - 2);
      ctx.quadraticCurveTo(hand.x + 1, hand.y + 2, hand.x + 7, hand.y - 4);
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = mix([93, 53, 32], [58, 65, 90]);
      ctx.stroke();
      ctx.restore();
    }
    put(ready.joseph, state.x, state.step, state.walking);
  }
  // Schnee weht herein
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 60; i++) {
    const u = (state.time * (0.05 + (i % 5) * 0.014) + i * 0.137) % 1;
    const x = 1236 - u * 480 + Math.sin(state.time + i) * 12, y = 150 + ((i * 71) % 420) + u * 90;
    ctx.globalAlpha = Math.max(0, 0.85 * (1 - u * 1.15));
    ctx.beginPath();
    ctx.arc(x, y, 1.5 + (i % 3), 0, TAU);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ============================================================================================
//  Die Hindernisse im Gang (klein, im Abteil gemalt)
// ============================================================================================
export function drawObstacle(ctx, name) {
  if (OBSTACLES[name]) ctx.drawImage(cachedLayer('w23-obstacle-' + name, OBSTACLES[name]), 0, 0, 1280, 720);
}

// Ein Stück Boden in der Perspektive des Gangs, y von 500 (hinten) bis 604 (vorne)
function floorPatch(ctx, grow = 0) {
  ctx.beginPath();
  ctx.moveTo(470 - grow, 500 - grow * 0.4);
  ctx.lineTo(810 + grow, 500 - grow * 0.4);
  ctx.lineTo(930 + grow, 604 + grow * 0.4);
  ctx.lineTo(350 - grow, 604 + grow * 0.4);
  ctx.closePath();
}

const OBSTACLES = {
  water(ctx) {
    floorPatch(ctx, 10);
    ctx.fillStyle = '#1c110b';
    ctx.fill();
    floorPatch(ctx);
    const water = ctx.createLinearGradient(0, 500, 0, 604);
    water.addColorStop(0, '#16343a');
    water.addColorStop(1, '#0b1c20');
    ctx.fillStyle = water;
    ctx.fill();
    ctx.save();
    ctx.clip();
    glow(ctx, 520, 560, 90, '255, 160, 70', 0.4);
    glow(ctx, 760, 560, 90, '255, 160, 70', 0.4);
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 6; c++) {
        const u = (c + 0.5) / 6, y = 516 + r * 31, half = 165 + r * 42;
        ctx.beginPath();
        ctx.ellipse(640 + (u - 0.5) * 2 * half, y, 17 + r * 4, 6 + r * 1.6, 0, 0, TAU);
        ctx.fillStyle = '#a07a58';
        ctx.fill();
        ctx.lineWidth = 2.5;
        ctx.strokeStyle = OUTLINE;
        ctx.stroke();
      }
    }
    ctx.restore();
  },
  barrier(ctx) {
    ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
    ctx.fillRect(410, 566, 470, 12);
    for (const x of [414, 846]) {
      ctx.fillStyle = '#4a433b';
      ctx.fillRect(x, 420, 20, 150);
      ctx.lineWidth = 4;
      ctx.strokeStyle = OUTLINE;
      ctx.strokeRect(x, 420, 20, 150);
    }
    for (const y of [438, 526]) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(434, y, 412, 26);
      ctx.fillStyle = '#d8cdb8';
      ctx.fill();
      ctx.clip();
      ctx.fillStyle = '#a5301f';
      for (let x = 420; x < 860; x += 72) {
        ctx.beginPath();
        ctx.moveTo(x, y + 26); ctx.lineTo(x + 24, y); ctx.lineTo(x + 58, y); ctx.lineTo(x + 34, y + 26);
        ctx.fill();
      }
      ctx.restore();
      ctx.lineWidth = 4;
      ctx.strokeStyle = OUTLINE;
      ctx.strokeRect(434, y, 412, 26);
    }
    roundedRect(ctx, 586, 420, 108, 146, 8);
    const brass = ctx.createLinearGradient(586, 420, 694, 566);
    brass.addColorStop(0, '#f0c871');
    brass.addColorStop(1, '#7c5521');
    ctx.fillStyle = brass;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.lineWidth = 5;
    const p = { A: [612, 540], B: [668, 540], C: [612, 482], D: [668, 482], E: [640, 446] };
    for (const [a, b] of ['AB', 'AC', 'AD', 'BC', 'BD', 'CD', 'CE', 'DE']) line(ctx, ...p[a], ...p[b]);
  },
  box(ctx) {
    roundedRect(ctx, 922, 262, 122, 158, 8);
    ctx.fillStyle = '#3f4a47';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
    // Der Plan vom Gang: Felder und Wände, darunter das Fach mit den Laternen
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(938, 280, 90, 90);
    ctx.lineWidth = 1.5;
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < 5; c++) {
        ctx.fillStyle = CHAMBERS[0][r][c] === '.' ? '#cdb98f' : '#6d3a24';
        ctx.fillRect(941 + c * 17, 283 + r * 17, 15, 15);
      }
    }
    glow(ctx, 983, 325, 70, WARM, 0.5);
    ctx.fillStyle = '#ffd070';
    ctx.fillRect(948, 384, 70, 20);
  },
  bridge(ctx) {
    floorPatch(ctx, 8);
    ctx.fillStyle = '#20130b';
    ctx.fill();
    floorPatch(ctx);
    ctx.fillStyle = '#050303';
    ctx.fill();
    ctx.save();
    ctx.clip();
    for (let r = 0; r < 4; r++) {
      const y0 = 502 + r * 26, half = 172 + r * 30;
      for (let c = 0; c < 9; c++) {
        if ((r * 9 + c) % 7 === 3) continue;
        const x0 = 640 - half + (c / 9) * half * 2;
        plank(ctx, x0 + 1, y0, (half * 2) / 9 - 3, 22, { tone: [104, 72, 44], seed: r * 9 + c, knots: 0 });
        ctx.lineWidth = 2;
        ctx.strokeStyle = OUTLINE;
        ctx.strokeRect(x0 + 1, y0, (half * 2) / 9 - 3, 22);
      }
    }
    ctx.restore();
  },
  turntable(ctx) {
    ctx.save();
    ctx.translate(640, 552);
    ctx.scale(1, 0.24);
    ctx.beginPath();
    ctx.arc(0, 0, 250, 0, TAU);
    ctx.fillStyle = '#0d0907';
    ctx.fill();
    ctx.lineWidth = 16;
    ctx.strokeStyle = '#8a7a66';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, 226, 0, TAU);
    ctx.clip();
    for (let i = -6; i < 6; i++) plank(ctx, i * 40, -240, 39, 480, { tone: [122, 80, 46], seed: i + 30, vertical: true, knots: 0 });
    ctx.restore();
    ctx.lineCap = 'round';
    for (const [w, color] of [[8, OUTLINE], [4, '#a79c8c']]) {
      ctx.lineWidth = w;
      ctx.strokeStyle = color;
      line(ctx, 600, 498, 560, 606);
      line(ctx, 680, 498, 720, 606);
    }
    // eine Kohlenlore im Weg
    ctx.save();
    ctx.translate(730, 520);
    ctx.lineWidth = 4;
    ctx.strokeStyle = OUTLINE;
    ctx.beginPath();
    ctx.moveTo(-62, -62); ctx.lineTo(62, -62); ctx.lineTo(46, 4); ctx.lineTo(-46, 4);
    ctx.closePath();
    ctx.fillStyle = '#6a4a33';
    ctx.fill();
    ctx.stroke();
    const random = seeded(3);
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.arc(-46 + i * 11.5, -68 - random() * 14, 11, 0, TAU);
      ctx.fillStyle = ['#26262a', '#33333a', '#1c1c20'][i % 3];
      ctx.fill();
      ctx.stroke();
    }
    for (const x of [-28, 28]) {
      ctx.beginPath();
      ctx.arc(x, 10, 13, 0, TAU);
      ctx.fillStyle = '#4a443d';
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  },
};
