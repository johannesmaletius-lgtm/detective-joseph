import { drawPicture, glow, line, picture } from './common.js';

const SHOT = 'assets/scenes/wagon-24/cab-shot.webp';
const PULL = 'assets/scenes/wagon-24/cab-pull.webp';
// Rückfall, falls auf einem alten oder langsamen Gerät die neuen Bilder noch nicht da sind.
const CAB = 'assets/scenes/wagon-22/background.webp';
const JOSEPH = 'assets/characters/schaffner/left.webp';
const ARM = 'assets/ui/arm.png';

export function prepareCab() {
  [SHOT, PULL, CAB, JOSEPH, ARM].forEach(picture);
}

// Gegenschuss zum Fenster: zwei zusammengehörende, eigens gezeichnete Einstellungen.
export function drawCab(ctx, time) {
  const shot = picture(SHOT), pull = picture(PULL);
  if (!shot.complete || !shot.naturalWidth || !pull.complete || !pull.naturalWidth) {
    return drawCabFallback(ctx, time);
  }
  // Ein kurzer Kameravorstoß, der echte Ruck am Griff (auf den Hebelton bei 0,62 s),
  // dann noch einen Moment sein Gesicht lesen, bevor es wieder zum Fenster geht.
  const blend = Math.max(0, Math.min(1, (time - 0.56) / 0.12));
  const move = blend * blend * (3 - 2 * blend);
  const age = Math.max(0, time - 0.62);
  const jolt = time >= 0.62 ? Math.exp(-age * 13) : 0;
  const zoom = 1.025 + 0.024 * Math.min(1, time / 1.15);
  ctx.save();
  ctx.translate(640 + jolt * 6, 360 - jolt * 4);
  ctx.scale(zoom, zoom);
  ctx.translate(-640, -360);
  if (move < 1) ctx.drawImage(shot, 0, 0, 1280, 720);
  if (move > 0) {
    ctx.save();
    ctx.globalAlpha *= move;
    ctx.drawImage(pull, 0, 0, 1280, 720);
    ctx.restore();
  }
  // Warmes Streiflicht, keine großen Blitze: der Blick bleibt auf Hand und Gesicht.
  if (jolt > 0.01) glow(ctx, 420, 470, 330, '255, 171, 75', 0.12 * jolt);
  ctx.restore();
}

// Alter gezeichneter Rückfall. Der Griff dreht sich um den festen Fuß des Hebels.
function drawCabFallback(ctx, time) {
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
