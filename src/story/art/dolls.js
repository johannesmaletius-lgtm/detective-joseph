import { cachedLayer, fineGrain, line } from './common.js';
import { OUTLINE, TAU } from './viewKit.js';

// Miras Holzpuppen (Tür 24): gedrechselte, lackierte Figuren der Fahrgäste. Füße bei (60, 158), 120 × 170.
//   drawDoll(ctx, 'bruno', x, y, { size: 130 });   (x, y) = Mitte unten am Sockel

const LOOK = {
  mama: { body: '#8a3038', trim: '#d9a24a', hair: '#7a4a26', wide: 1.05, cut: 'bun', apron: '#ead9bd', shawl: '#b5584a' },
  k: { body: '#3f4a2c', trim: '#8a2a24', hair: '#a9a39a', hat: 'fedora', beard: '#a9a39a', scarf: '#9c2f28', glasses: true },
  mira: { body: '#33502f', trim: '#e9d9b6', hair: '#4a2a18', cut: 'braids', small: 0.76, wide: 1.1, collar: true, bunny: true },
  ilse: { body: '#6b4a76', trim: '#cdb7d6', hair: '#dcd8d2', cut: 'curls', shawl: '#efe6d2', wide: 1.12, glasses: true, small: 0.9 },
  bruno: { body: '#efe2c6', trim: '#3a2a1c', hair: '#6d5a4c', hat: 'chef', beard: '#6d5a4c', wide: 1.24, buttons: 2, small: 0.96 },
  moll: { body: '#2a211f', trim: '#efe6d2', hair: '#9a8f84', cut: 'long', shirt: '#efe6d2', bow: '#efe6d2', wide: 0.84, tall: 1.06 },
  barkeeper: { body: '#7a2a26', trim: '#d9a24a', hair: '#2a1a14', cut: 'short', beard: '#2a1a14', sleeves: '#efe2c6', bow: '#2a1a14', buttons: 1 },
  heizer: { body: '#d9c9a6', trim: '#5a3a22', hair: '#a9a39a', beard: '#a9a39a', cut: 'bald', neck: '#b53a2a', braces: '#5a3a22', trousers: '#6a5434', wide: 1.16, small: 0.94 },
  papa: { body: '#22304f', trim: '#e0b04a', hair: '#6a452a', hat: 'cap', beard: '#6a452a', buttons: 2, scarf: '#efe6d2' },
};

function shape(ctx, path, fill, width = 3.5) {
  ctx.beginPath();
  path(ctx);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (!width) return;
  ctx.lineCap = 'butt'; // sonst malt ein abgerundetes Rechteck einen Punkt an seine Ecke
  ctx.lineWidth = width;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  ctx.lineCap = 'round';
}
const ball = (x, y, rx, ry = rx, turn = 0) => (c) => c.ellipse(x, y, rx, ry, turn, 0, TAU);

function paintDoll(ctx, who) {
  const look = LOOK[who], small = look.small ?? 1, wide = look.wide ?? 1;
  ctx.lineJoin = ctx.lineCap = 'round';
  // Sockel
  shape(ctx, ball(60, 154, 38, 10), '#6b431f');
  shape(ctx, ball(60, 150, 38, 10), '#a06a35');
  ctx.translate(60, 150);
  ctx.scale(small, small * (look.tall ?? 1));
  const w = 25 * wide;
  const body = (c) => {
    c.moveTo(-w * 0.62, -72);
    c.bezierCurveTo(-w * 1.06, -62, -w * 1.02, -24, -w * 1.08, 0);
    c.quadraticCurveTo(0, 8, w * 1.08, 0);
    c.bezierCurveTo(w * 1.02, -24, w * 1.06, -62, w * 0.62, -72);
    c.quadraticCurveTo(0, -80, -w * 0.62, -72);
  };
  // Zöpfe und lange Haare hängen hinter dem Körper
  if (look.cut === 'braids') for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) shape(ctx, ball(s * (25 + i * 1.5), -80 + i * 11, 7), look.hair, 3);
    shape(ctx, ball(s * 28, -50, 7, 4, s * 0.5), '#b53a2a', 2.5);
  }
  if (look.cut === 'long') shape(ctx, (c) => c.roundRect(-25, -106, 50, 42, 14), look.hair);
  shape(ctx, body, look.body);
  ctx.save();
  ctx.beginPath();
  body(ctx);
  ctx.clip();
  if (look.trousers) { ctx.fillStyle = look.trousers; ctx.fillRect(-40, -32, 80, 50); }
  if (look.shirt) shape(ctx, (c) => { c.moveTo(-9, -80); c.lineTo(9, -80); c.lineTo(0, -34); }, look.shirt, 2.5);
  if (look.sleeves) for (const s of [-1, 1]) shape(ctx, (c) => c.roundRect(s > 0 ? w * 0.62 : -w * 0.62 - 20, -80, 20, 52, 8), look.sleeves, 2.5);
  if (look.apron) shape(ctx, (c) => c.roundRect(-13, -46, 26, 60, 8), look.apron, 2.5);
  if (look.shawl) shape(ctx, (c) => { c.moveTo(-40, -84); c.lineTo(40, -84); c.lineTo(30, -56); c.lineTo(0, -36); c.lineTo(-30, -56); }, look.shawl, 3);
  if (look.braces) {
    ctx.strokeStyle = look.braces;
    ctx.lineWidth = 6;
    line(ctx, -14, -76, -12, -32);
    line(ctx, 14, -76, 12, -32);
  }
  if (who === 'mira') {
    ctx.strokeStyle = look.trim;
    ctx.lineWidth = 2.5;
    line(ctx, -40, -9, 40, -9);
  }
  // Lack: heller Streifen links, Schatten rechts
  const shine = ctx.createLinearGradient(-w, 0, w, 0);
  shine.addColorStop(0, 'rgba(255, 255, 255, 0.02)');
  shine.addColorStop(0.24, 'rgba(255, 255, 255, 0.3)');
  shine.addColorStop(0.42, 'rgba(255, 255, 255, 0)');
  shine.addColorStop(1, 'rgba(0, 0, 0, 0.34)');
  ctx.fillStyle = shine;
  ctx.fillRect(-40, -90, 80, 110);
  fineGrain(ctx, -40, -84, 80, 96, { seed: 9, count: 0.03, dark: 0.16, light: 0.1 });
  ctx.restore();
  ctx.beginPath();
  body(ctx);
  ctx.lineWidth = 3.5;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  if (look.buttons) for (let i = 0; i < 3; i++) for (const s of look.buttons === 2 ? [-7, 7] : [0]) shape(ctx, ball(s, -54 + i * 13, 2.6), look.trim, 1.5);
  // Kopf
  shape(ctx, ball(0, -92, 21, 22), '#f0c49a');
  for (const s of [-1, 1]) {
    shape(ctx, ball(s * 7.5, -92, 2.4, 3), '#1d120c', 0);
    shape(ctx, ball(s * 13, -85, 4, 2.8), 'rgba(214, 84, 66, 0.45)', 0);
  }
  if (look.glasses) {
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#4a3a2a';
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.arc(s * 7.5, -92, 6, 0, TAU); ctx.stroke(); }
    line(ctx, -1.5, -92, 1.5, -92);
  }
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#7a2a1a';
  ctx.beginPath();
  ctx.arc(0, -86, 5, 0.25, Math.PI - 0.25);
  ctx.stroke();
  if (look.beard) shape(ctx, (c) => {
    c.moveTo(0, -87);
    c.quadraticCurveTo(-8, -92, -14, -82);
    c.quadraticCurveTo(-7, -80, 0, -83);
    c.quadraticCurveTo(7, -80, 14, -82);
    c.quadraticCurveTo(8, -92, 0, -87);
  }, look.beard, 2);
  hair(ctx, look);
  if (look.scarf) shape(ctx, (c) => c.roundRect(-20, -76, 40, 11, 5), look.scarf, 3);
  if (look.scarf) shape(ctx, (c) => c.roundRect(5, -70, 11, 30, 4), look.scarf, 3);
  if (look.neck) shape(ctx, (c) => { c.moveTo(-18, -75); c.quadraticCurveTo(0, -66, 18, -75); c.lineTo(2, -56); }, look.neck, 3);
  if (look.collar) shape(ctx, (c) => { c.moveTo(-17, -74); c.quadraticCurveTo(0, -56, 17, -74); c.quadraticCurveTo(0, -68, -17, -74); }, look.trim, 2.5);
  if (look.bow) for (const s of [-1, 1]) shape(ctx, (c) => { c.moveTo(0, -70); c.lineTo(s * 11, -76); c.lineTo(s * 11, -64); }, look.bow, 2);
  if (look.bunny) {
    for (const x of [9, 17]) shape(ctx, ball(x, -52, 3.4, 9, (x - 13) * 0.05), '#d8c3a0', 2.5);
    shape(ctx, ball(13, -40, 8), '#d8c3a0', 2.5);
    shape(ctx, ball(13, -26, 7, 9), '#d8c3a0', 2.5);
  }
}

function hair(ctx, { cut, hat, hair: color }) {
  const crown = (c) => { c.arc(0, -94, 22, Math.PI * 1.02, -Math.PI * 0.02); c.quadraticCurveTo(12, -106, 0, -105); c.quadraticCurveTo(-12, -106, -22, -93); };
  if (cut && cut !== 'bald' && cut !== 'curls') shape(ctx, crown, color, 3);
  if (cut === 'bald') for (const s of [-1, 1]) shape(ctx, ball(s * 20, -92, 4, 6), color, 2.5);
  if (cut === 'bun') shape(ctx, ball(0, -121, 10, 9), color, 3);
  if (cut === 'curls') for (const [x, y] of [[-20, -96], [20, -96], [-16, -108], [16, -108], [-6, -115], [7, -115]]) shape(ctx, ball(x, y, 9), color, 3);
  if (hat) for (const s of [-1, 1]) shape(ctx, ball(s * 19, -98, 5, 7), color, 2.5);
  if (hat === 'chef') {
    shape(ctx, (c) => { c.moveTo(-17, -110); c.bezierCurveTo(-36, -124, -22, -142, -8, -136); c.bezierCurveTo(-2, -146, 12, -144, 13, -135); c.bezierCurveTo(30, -138, 33, -120, 17, -110); }, '#fbf6ea', 3);
    shape(ctx, (c) => c.roundRect(-18, -114, 36, 12, 4), '#fbf6ea', 3);
  }
  if (hat === 'fedora') {
    shape(ctx, (c) => { c.moveTo(-15, -108); c.quadraticCurveTo(-17, -130, -4, -126); c.quadraticCurveTo(0, -123, 4, -126); c.quadraticCurveTo(17, -130, 15, -108); }, '#57504a', 3);
    shape(ctx, ball(0, -107, 28, 6), '#6b635b', 3);
  }
  if (hat === 'cap') {
    shape(ctx, (c) => { c.moveTo(-19, -108); c.quadraticCurveTo(-27, -126, 0, -127); c.quadraticCurveTo(27, -126, 19, -108); }, '#22304f', 3);
    shape(ctx, (c) => c.roundRect(-20, -112, 40, 8, 3), '#e0b04a', 2.5);
    shape(ctx, (c) => { c.moveTo(-18, -104); c.quadraticCurveTo(0, -94, 18, -104); }, '#10182b', 2.5);
  }
}

export const dollPicture = (who) => cachedLayer('doll-' + who, (c) => paintDoll(c, who), 120, 170);

export function drawDoll(ctx, who, x, y, { size = 130, alpha = 1, tilt = 0 } = {}) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.drawImage(dollPicture(who), -size * (60 / 170), -size * (162 / 170), size * (120 / 170), size);
  ctx.restore();
}
