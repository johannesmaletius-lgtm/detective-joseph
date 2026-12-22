import { echoes, fragments } from '../finalePuzzles.js';
import { label, panel } from './finalePanel.js';
import { PRINT, TYPEWRITER, roundedRect, text } from './common.js';
import { drawPrint } from './wagon23Views.js';

export const mapSpots = fragments.map((_, id) => ({ id, x: 150 + (id % 2) * 504, y: 300 + Math.floor(id / 2) * 112, w: 476, h: 96 }));

// Schon eingesetzte Stücke bleiben lesbar, sind aber keine Klickziele mehr.
export const openSpots = (route) => mapSpots.filter((spot) => !route.includes(spot.id));

// Die gealterten Papierkarten stammen aus ChatGPTs Feinschliff (docs/zusammenarbeit/diskussion/tuer-23.md)
function paper(ctx, x, y, w, h, used, id) {
  const edge = (offset = 0) => {
    ctx.beginPath();
    ctx.moveTo(x + 2 + offset, y + 6 + offset);
    for (let i = 0; i < 10; i++) {
      ctx.lineTo(x + 12 + i * (w - 43) / 10 + offset, y + 2 + ((id * 3 + i * 7) % 5) + offset);
    }
    ctx.lineTo(x + w - 24 + offset, y + 4 + offset);
    ctx.lineTo(x + w - 3 + offset, y + 22 + offset);
    ctx.lineTo(x + w - 5 + offset, y + h - 4 + offset);
    for (let i = 9; i >= 0; i--) {
      ctx.lineTo(x + 13 + i * (w - 30) / 10 + offset, y + h - 3 - ((id + i * 3) % 5) + offset);
    }
    ctx.lineTo(x + 4 + offset, y + h - 6 + offset);
    ctx.closePath();
  };
  ctx.fillStyle = '#090b0d99';
  edge(4);
  ctx.fill();
  edge();
  const shade = ctx.createLinearGradient(x, y, x + w, y + h);
  shade.addColorStop(0, used ? '#c1b399' : '#f5e5bb');
  shade.addColorStop(0.55, used ? '#ad9f89' : '#e8d1a0');
  shade.addColorStop(1, used ? '#998b73' : '#d0b183');
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.strokeStyle = '#846346';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Ecke und feine Bleistift-Linien einer alten Bahnkarte – keine dynamischen Filter.
  ctx.fillStyle = used ? '#8a7b65' : '#c1a06f';
  ctx.beginPath();
  ctx.moveTo(x + w - 24, y + 4);
  ctx.lineTo(x + w - 3, y + 22);
  ctx.lineTo(x + w - 24, y + 22);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#8f765c55';
  ctx.lineWidth = 1;
  for (const ly of [42, 48, 80]) {
    ctx.beginPath();
    ctx.moveTo(x + 15, y + ly);
    ctx.lineTo(x + w - 22, y + ly);
    ctx.stroke();
  }
}

function hole(ctx, x, y) {
  ctx.fillStyle = '#92704d';
  ctx.beginPath();
  ctx.arc(x, y, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#292824';
  ctx.beginPath();
  ctx.arc(x, y - 1, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffeecc9c';
  ctx.lineWidth = 1.3;
  ctx.beginPath();
  ctx.arc(x, y, 9.5, 0.2, Math.PI - 0.2);
  ctx.stroke();
}

function fragmentCard(ctx, spot, used) {
  const { x, y, w, h, id } = spot;
  const { from, to, beats, marks } = fragments[id];
  ctx.save();
  paper(ctx, x, y, w, h, used, id);
  text(ctx, from + '  →  ' + to, x + 24, y + 35, { font: `bold 26px ${PRINT}`, color: '#3a281c' });
  for (let i = 0; i < beats; i++) hole(ctx, x + w - 42 - (beats - 1 - i) * 30, y + 29);
  text(ctx, marks, x + 24, y + 72, { font: `19px ${TYPEWRITER}`, color: '#3b4650' });
  if (used) {
    ctx.save();
    ctx.translate(x + w - 196, y + 29);
    ctx.rotate(-0.08);
    ctx.strokeStyle = '#36524b';
    ctx.lineWidth = 2;
    ctx.strokeRect(-49, -12, 98, 23);
    text(ctx, 'EINGESETZT', 0, 5, { font: `bold 11px ${PRINT}`, color: '#36524b', align: 'center' });
    ctx.restore();
  }
  ctx.restore();
}

function trail(ctx, route) {
  const nodes = ['Lok', ...route.map((id) => fragments[id].to)];
  // Nur bekannte Anschlüsse eintragen – die späteren Namen nicht vorwegnehmen.
  while (nodes.length < 4) nodes.push('…');
  const start = 280, step = 240, y = 154;
  for (let i = 0; i < 3; i++) {
    ctx.strokeStyle = i < route.length ? '#bcb47b' : '#7b7869';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(start + i * step + 88, y);
    ctx.lineTo(start + (i + 1) * step - 88, y);
    ctx.stroke();
    ctx.fillStyle = '#b68854';
    ctx.beginPath();
    ctx.arc(start + i * step + 120, y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const [i, name] of nodes.entries()) {
    const x = start + i * step, known = i <= route.length;
    roundedRect(ctx, x - 88, y - 21, 176, 42, 9);
    ctx.fillStyle = known ? '#3d584e' : '#282d30';
    ctx.fill();
    ctx.lineWidth = i === route.length ? 2.7 : 1.3;
    ctx.strokeStyle = i === route.length ? '#e2c38a' : '#8c7d62';
    ctx.stroke();
    label(ctx, name, x, y + 7, 21, known ? '#fff1cb' : '#aeab9c');
  }
}

// Oben: wie weit wir sind und Ticks Abdrücke unter der Kreide (so viele Löcher hat das passende Stück)
export function drawMap(ctx, route) {
  panel(ctx, 'Wartungsplan  ·  Abschnitt ' + (route.length + 1) + ' von 3');
  trail(ctx, route);
  const steps = echoes[route.length];
  for (let i = 0; i < steps; i++) {
    drawPrint(ctx, 640 + (i - (steps - 1) / 2) * 74, 222 + (i % 2 ? 9 : -9), { side: i % 2 ? 1 : -1, angle: Math.PI / 2, scale: 0.95, color: '#ffcf6b' });
  }
  label(ctx, 'So viele Abdrücke sind unter der Kreide. Anschluss und Lochzahl müssen passen.', 640, 278, 19);
  for (const spot of mapSpots) fragmentCard(ctx, spot, route.includes(spot.id));
}
