import { PRINT, SERIF, cachedLayer, filteredPicture, fineGrain, line, rivet, roundedRect, seeded, text } from './common.js';

// Bausteine der großen Nahansichten in Tür 23 und 24: Überschrift, Knopf, Eisenplatte, Laterne, unscharfer Raum.

export const OUTLINE = '#170d08', WARM = '255, 200, 110', PALE = '#ffe6b0';
export const TAU = Math.PI * 2;

export function heading(ctx, value, y = 52, color = PALE) {
  text(ctx, value, 640, y, { font: `bold 30px ${SERIF}`, color, align: 'center' });
}

export function small(ctx, value, x, y, { size = 20, color = 'rgba(255, 235, 200, 0.85)', align = 'center' } = {}) {
  text(ctx, value, x, y, { font: `${size}px ${PRINT}`, color, align });
}

// Der Raum dahinter: einmal unscharf und dunkel gemalt
export function blurredBehind(ctx, src, brightness = 0.4) {
  ctx.fillStyle = '#120b07';
  ctx.fillRect(0, 0, 1280, 720);
  filteredPicture(ctx, src, `blur(7px) brightness(${brightness})`, 0, 0, 1280, 720);
}

// Unscharfer Raum und darüber alles Unbewegte der Ansicht (einmal gemalt). Der Raum steht nicht mit im Zwischenspeicher:
// Sein Bild lädt vielleicht noch.
export function stage(ctx, key, src, paint, brightness) {
  blurredBehind(ctx, src, brightness);
  ctx.drawImage(cachedLayer(key, paint), 0, 0, 1280, 720);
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
export function ironPlate(ctx, x, y, w, h, { tone = [58, 56, 54], seed = 4, rivets = 6 } = {}) {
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

export const lanternPicture = () => cachedLayer('w23-lantern', lantern, 90, 90);
