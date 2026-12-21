import { drawPicture, glow, line, picture } from './common.js';

const CAB = 'assets/scenes/wagon-22/background.webp';
const JOSEPH = 'assets/characters/schaffner/left.webp';
const ARM = 'assets/ui/arm.png';

export function prepareCab() {
  [CAB, JOSEPH, ARM].forEach(picture);
}

// Gegenschuss zum Fenster. Der Griff dreht sich um den festen Fuß des Hebels.
export function drawCab(ctx, time) {
  const phase = Math.max(0, Math.min(1, (time - 0.48) / 0.42));
  const pull = phase * phase * (3 - 2 * phase);
  ctx.save();
  ctx.fillStyle = '#0f131c';
  ctx.fillRect(0, 0, 1280, 720);
  drawPicture(ctx, CAB, -600, -135, 1920, 1280);
  ctx.fillStyle = 'rgba(15, 10, 22, .52)';
  ctx.fillRect(0, 0, 1280, 720);
  glow(ctx, 360, 530, 490, '255, 88, 12', 0.42);
  drawPicture(ctx, JOSEPH, 764 + pull * 75, 38 + pull * 20, 430, 2059);

  const angle = -0.46 + pull * 0.85;
  const x = 520 + Math.sin(angle) * 430;
  const y = 832 - Math.cos(angle) * 430;
  ctx.lineCap = 'round';
  for (const [width, color] of [[52, '#1d1112'], [41, '#98552b'], [21, '#ffb759']]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    line(ctx, 520, 832, x, y);
  }
  ctx.strokeStyle = '#951e18';
  ctx.lineWidth = 66;
  line(ctx, x, y, x + Math.sin(angle) * 116, y - Math.cos(angle) * 116);
  // Manschette und Faust aus der Unterarm-Nahaufnahme.
  ctx.translate(x, y);
  ctx.scale(-1, 1);
  ctx.rotate(-0.23);
  for (const [width, color] of [[151, '#24130d'], [141, '#86451f'], [82, '#a35a2a']]) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    line(ctx, -195, 40, -1100, 140);
  }
  const arm = picture(ARM);
  if (arm.naturalWidth) ctx.drawImage(arm, 640, 0, 422, 350, -206, -101, 273, 227);
  ctx.restore();
}
