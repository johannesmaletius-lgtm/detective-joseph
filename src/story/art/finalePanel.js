import { PRINT, SERIF, roundedRect, text } from './common.js';

export function label(ctx, value, x, y, size = 23, color = '#ffebbf') {
  text(ctx, value, x, y, { font: `bold ${size}px ${PRINT}`, align: 'center', color });
}

export function panel(ctx, title) {
  roundedRect(ctx, 100, 54, 1080, 610, 28);
  const shade = ctx.createLinearGradient(0, 54, 0, 664);
  shade.addColorStop(0, '#363532');
  shade.addColorStop(1, '#161b21');
  ctx.fillStyle = shade;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#b68854';
  ctx.stroke();
  text(ctx, title, 640, 111, { font: `bold 34px ${SERIF}`, color: '#ffe2a8', align: 'center' });
}

export function button(ctx, spot, active = false) {
  roundedRect(ctx, spot.x, spot.y, spot.w, spot.h, 12);
  ctx.fillStyle = active ? '#346054' : '#572e20';
  ctx.fill();
  ctx.strokeStyle = active ? '#b1f3ce' : '#c99864';
  ctx.lineWidth = 2;
  ctx.stroke();
  label(ctx, spot.label, spot.x + spot.w / 2, spot.y + spot.h / 2 + 8);
}
