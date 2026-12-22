import { HAND, PRINT, SERIF, cachedLayer, drawPicture, picture, fineGrain, glow, line, paper, paragraph, plank, roundedRect, seeded, text } from './common.js';
import { dollPicture, drawDoll } from './dolls.js';
import { OUTLINE, PALE, TAU, WARM, darkAround, drawButton, heading, ironPlate, lanternPicture, small, stage } from './viewKit.js';
import { LAST_TICK, PEOPLE } from '../wagon24Puzzles.js';

// Gezeichnetes für den Schluss von Tür 24: eine Laterne für sechs, zu zweit an der Weiche, der Bahnhof um 23:46.

const TUNNEL = 'assets/scenes/wagon-23/background.webp', CONDUCTOR = 'assets/scenes/wagon-18/background.webp';
const SHOT = 'assets/scenes/wagon-24/cab-shot.webp';
const STATION = 'assets/scenes/wagon-24/station.webp';
const WAITING = 'assets/scenes/wagon-24/station-waiting.webp';
const STATION_SPRITES = { bruno: 'bruno', barkeeper: 'barkeeper', moll: 'moll', heizer: 'heizer', mira: 'mira', k: 'herr-k', tick: 'tick' };
export function prepareStation() {
  picture(STATION); picture(WAITING);
  for (const id of Object.values(STATION_SPRITES)) picture('assets/characters/' + id + '/front.webp');
}
const INKY = '#2b1a0c', RUST = '#a4381f';

// Die Laterne auf dem Wagenplan: für jede Kerze ein Licht
export function drawCandles(ctx, count, time) {
  const x = 968, y = 588;
  if (count) glow(ctx, x + 122, y, 60 + count * 12, WARM, 0.2 + count * 0.06);
  ctx.drawImage(lanternPicture(), x - 60, y - 50, 90, 90);
  if (!count) { // noch leer: das Glas bleibt dunkel
    ctx.fillStyle = 'rgba(20, 14, 10, 0.72)';
    ctx.fillRect(x - 31, y - 18, 32, 32);
  }
  for (let i = 0; i < 6; i++) {
    const cx = x + 56 + i * 28, on = i < count;
    roundedRect(ctx, cx - 6, y - 8, 12, 34, 3);
    ctx.fillStyle = on ? '#f6ead0' : 'rgba(30, 18, 11, 0.6)';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = on ? OUTLINE : 'rgba(255, 230, 176, 0.35)';
    ctx.stroke();
    if (!on) continue;
    const h = 13 + Math.sin(time * 9 + i * 1.7) * 1.6;
    ctx.beginPath();
    ctx.ellipse(cx, y - 18, 4.5, h * 0.8, 0, 0, TAU);
    ctx.fillStyle = '#ffc24a';
    ctx.fill();
  }
}

// ============================================================================================
//  Eine Laterne für sechs
// ============================================================================================
export const WALKERS = Object.keys(PEOPLE);
const FLOOR = 566, WHO = { mira: 'Mira', barkeeper: 'Barkeeper', moll: 'Herr Moll', bruno: 'Bruno', heizer: 'Heizer', ilse: 'Oma Ilse' };
const spotX = (who, atGate) => (atGate ? 772 : 88) + WALKERS.indexOf(who) * 84;
export const walkerSpots = (gate) => WALKERS.map((who) => ({ id: who, x: spotX(who, gate.has(who)) - 40, y: FLOOR - 150, w: 80, h: 196, label: WHO[who], quiet: true }));
export const goButton = { id: 'go', x: 516, y: 634, w: 248, h: 54, text: 'Losgehen' };
export const undoButton = { id: 'undo', x: 40, y: 634, w: 240, h: 54, text: 'Weg zurücknehmen' };
export const againButton = { id: 'again', x: 1040, y: 634, w: 200, h: 54, text: 'Von vorn' };

export function drawLanternWalk(ctx, state) {
  stage(ctx, 'w24-walk', TUNNEL, walkTable, 0.62);
  const { gate, lantern, chosen, walking } = state;
  const u = walking?.u ?? 0;
  const side = lantern === 'gate';
  const from = side ? 706 : 590, to = side ? 590 : 706;
  const lx = from + (to - from) * u;
  const left = Math.max(0, 1 - state.shown / (LAST_TICK + 1));
  // Das Dunkel rückt mit jedem Tick näher
  ctx.save();
  const flicker = 1 + Math.sin(state.time * 8) * 0.02 + Math.sin(state.time * 19) * 0.015;
  for (const who of WALKERS) {
    const there = gate.has(who), goes = walking?.group.includes(who), picked = chosen.includes(who);
    const x0 = spotX(who, there), x1 = spotX(who, !there);
    const x = goes ? x0 + (x1 - x0) * u : x0;
    const hop = goes ? Math.abs(Math.sin(u * Math.PI * 7)) * 9 : 0;
    if (picked && !goes) glow(ctx, x, FLOOR - 60, 80, WARM, 0.5);
    drawDoll(ctx, who, x, FLOOR - hop - (picked && !goes ? 12 : 0), { size: 146, tilt: goes ? Math.sin(u * 44) * 0.05 : 0 });
  }
  darkAround(ctx, 'w24-walk-dark', [[0.08, '6, 3, 2', 0], [1, '6, 3, 2', 1]], lx, FLOOR - 70, (360 + 640 * left) * flicker, 0.84 - left * 0.5);
  ctx.restore();
  glow(ctx, lx, FLOOR - 62, 80 + 90 * left, WARM, 0.35 + 0.4 * left);
  ctx.drawImage(lanternPicture(), lx - 37, FLOOR - 84, 74, 74);
  for (const who of WALKERS) {
    if (walking?.group.includes(who)) continue;
    const x = spotX(who, gate.has(who)), picked = chosen.includes(who);
    ctx.beginPath();
    ctx.arc(x, FLOOR + 32, 19, 0, TAU);
    ctx.fillStyle = picked ? '#ffcf6b' : '#efe4c6';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
    text(ctx, String(PEOPLE[who].ticks), x, FLOOR + 40, { font: `bold 22px ${PRINT}`, color: INKY, align: 'center' });
  }
  // Vierundzwanzig Lichter: eins je Tick
  for (let i = 0; i < LAST_TICK; i++) {
    const x = 640 + (i - (LAST_TICK - 1) / 2) * 34, on = i >= state.shown;
    if (on) ctx.drawImage(cachedLayer('w24-pip', (c) => glow(c, 30, 30, 28, WARM, 0.6), 60, 60), x - 30, 72, 60, 60);
    ctx.beginPath();
    ctx.arc(x, 102, 10, 0, TAU);
    ctx.fillStyle = on ? '#ffd778' : '#241a14';
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
  }
  const over = state.shown > LAST_TICK;
  small(ctx, over ? 'Zu spät. Es wird nicht mehr hell.' : `${Math.floor(state.shown)} von ${LAST_TICK} Ticks`, 640, 154, { size: 22, color: over ? '#ff9a7a' : PALE });
  if (walking || state.locked) return;
  if (!over) drawButton(ctx, { ...goButton, text: side ? 'Zurückbringen' : 'Losgehen' }, chosen.length > 0);
  if (state.history?.length) { drawButton(ctx, undoButton); drawButton(ctx, againButton); }
}

function walkTable(ctx) {
  heading(ctx, 'Eine Laterne für sechs', 46);
  // Weg am Boden, links der Zug, rechts das Tor
  const ground = ctx.createLinearGradient(0, FLOOR - 30, 0, 720);
  ground.addColorStop(0, '#4d3626');
  ground.addColorStop(1, '#1d130d');
  ctx.fillStyle = ground;
  ctx.fillRect(0, FLOOR - 26, 1280, 200);
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 4;
  line(ctx, 0, FLOOR - 26, 1280, FLOOR - 26);
  const random = seeded(5);
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(20, 10, 6, 0.5)';
  for (let i = 0; i < 26; i++) { const x = random() * 1280, y = FLOOR - 10 + random() * 130; line(ctx, x, y, x + 40 + random() * 60, y); }
  for (const [x, label] of [[298, 'Zug'], [982, 'Vor dem Tor']]) text(ctx, label, x, 382, { font: `bold 24px ${SERIF}`, color: PALE, align: 'center' });
  small(ctx, 'Höchstens zwei zusammen, und nie ohne Laterne. Zu zweit so schnell wie der Langsamere.', 640, 200, { size: 19 });
}

// ============================================================================================
//  Zu zweit an der Weiche
// ============================================================================================
export const leverSpots = [0, 1, 2, 3].map((i) => ({ id: 'lever' + i, i, x: 92 + i * 196, y: 544, w: 136, h: 126, label: 'Hebel ziehen', quiet: true }));
const glassX = (i) => 160 + i * 196;
export const boardSpots = [0, 1, 2, 3].map((i) => ({ id: 'slot' + i, i, x: 180 + i * 136, y: 236, w: 120, h: 120, label: 'Zeichen wechseln' }));
export const showButton = { id: 'show', x: 320, y: 384, w: 260, h: 50, text: 'Tafel zeigen' };

// Die vier Zeichen, 100 × 100 um (0, 0)
function sign(ctx, id, x, y, size, color = INKY) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 100, size / 100);
  ctx.strokeStyle = ctx.fillStyle = color;
  ctx.lineWidth = 7;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath();
  if (id === 'tunnel') {
    ctx.moveTo(-36, 34); ctx.lineTo(-36, 0); ctx.arc(0, 0, 36, Math.PI, 0); ctx.lineTo(36, 34); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(-17, 34); ctx.lineTo(-17, 4); ctx.arc(0, 4, 17, Math.PI, 0); ctx.lineTo(17, 34); ctx.closePath(); ctx.fill();
  } else if (id === 'lantern') {
    ctx.arc(0, -28, 11, Math.PI, 0); ctx.stroke();
    ctx.strokeRect(-20, -16, 40, 42);
    line(ctx, -27, 34, 27, 34); line(ctx, -14, -24, 14, -24);
    ctx.beginPath(); ctx.arc(0, 6, 9, 0, TAU); ctx.fill();
  } else if (id === 'bell') {
    ctx.moveTo(-32, 22); ctx.quadraticCurveTo(-20, 12, -20, -8); ctx.arc(0, -8, 20, Math.PI, 0); ctx.quadraticCurveTo(20, 12, 32, 22); ctx.closePath(); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 32, 8, 0, TAU); ctx.fill();
    line(ctx, 0, -36, 0, -29);
  } else if (id === 'tower') {
    ctx.strokeRect(-14, -14, 28, 50);
    ctx.beginPath(); ctx.moveTo(-22, -14); ctx.lineTo(0, -40); ctx.lineTo(22, -14); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(0, 6, 6, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

export function drawDuo(ctx, state) {
  const loco = state.round === 3;
  stage(ctx, loco ? 'w24-duo-loco' : 'w24-duo', CONDUCTOR, (c) => duoTable(c, loco), 0.36);
  ctx.save();
  roundedRect(ctx, 44, 70, 812, 372, 22);
  ctx.clip();
  across(ctx, state, loco);
  ctx.restore();
  ctx.lineWidth = 9;
  ctx.strokeStyle = '#6d4322';
  roundedRect(ctx, 44, 70, 812, 372, 22);
  ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = OUTLINE;
  roundedRect(ctx, 39, 65, 822, 382, 26);
  ctx.stroke();
  state.mine.forEach((id, i) => {
    const x = glassX(i), pull = state.lever === i ? state.pull ?? 0 : 0;
    ctx.beginPath();
    ctx.arc(x, 508, 38, 0, TAU);
    ctx.fillStyle = '#ffdf96';
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#8a6a36';
    ctx.stroke();
    ctx.lineWidth = 3;
    ctx.strokeStyle = OUTLINE;
    ctx.beginPath();
    ctx.arc(x, 508, 42, 0, TAU);
    ctx.stroke();
    sign(ctx, id, x, 508, 56);
    // Hebel im Schlitz
    roundedRect(ctx, x - 9, 566, 18, 96, 9);
    ctx.fillStyle = '#0d0907';
    ctx.fill();
    const y = 578 + pull * 66;
    ctx.lineWidth = 12;
    ctx.strokeStyle = OUTLINE;
    line(ctx, x, 614, x, y);
    ctx.lineWidth = 6;
    ctx.strokeStyle = '#c8c2b8';
    line(ctx, x, 614, x, y);
    ctx.beginPath();
    ctx.arc(x, y, 17, 0, TAU);
    ctx.fillStyle = loco ? '#6f655c' : '#c2331f';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = OUTLINE;
    ctx.stroke();
  });
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(714 + i * 36, 420, 10, 0, TAU);
    ctx.fillStyle = i < state.round || state.all ? '#7fd487' : '#2b2521';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.stroke();
  }
}

// Der Blick quer durch die Kurve: drüben im hellen Fenster steht der andere
function across(ctx, state, loco) {
  const night = ctx.createLinearGradient(0, 70, 0, 442);
  night.addColorStop(0, '#0d1730');
  night.addColorStop(1, '#253a63');
  ctx.fillStyle = night;
  ctx.fillRect(44, 70, 812, 372);
  ctx.fillStyle = '#dfe8f5';
  ctx.beginPath();
  ctx.moveTo(44, 410);
  ctx.quadraticCurveTo(420, 372, 856, 414);
  ctx.lineTo(856, 442);
  ctx.lineTo(44, 442);
  ctx.fill();
  ctx.fillStyle = loco ? '#5a2c1e' : '#1c1a1d';
  roundedRect(ctx, 120, 84, 660, 316, 30);
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  ctx.save();
  roundedRect(ctx, 158, 100, 584, 278, 18);
  ctx.fillStyle = '#c97f34';
  ctx.fill();
  ctx.clip();
  glow(ctx, 450, 150, 420, '255, 220, 140', 0.8);
  const nod = Math.sin(state.time * 1.7) * 2, shake = state.shake ? Math.sin(state.time * 26) * 7 * state.shake : 0;
  if (loco) drawPicture(ctx, 'assets/characters/joseph/front.png', 450 - 130 + shake, 92 + nod, 260, 620);
  else drawPicture(ctx, 'assets/characters/schaffner/front.webp', 450 - 125 + shake, 92 + nod, 250, 700);
  ctx.restore();
  ctx.lineWidth = 6;
  ctx.strokeStyle = OUTLINE;
  roundedRect(ctx, 158, 100, 584, 278, 18);
  ctx.stroke();
  // Die Tafel
  const board = loco ? state.board : state.his;
  ctx.save();
  if (!loco) ctx.translate(0, (1 - (state.raise ?? 1)) * 240);
  ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
  ctx.fillRect(172, 228, 568, 146);
  plank(ctx, 166, 222, 568, 146, { tone: [92, 58, 32], seed: 2 });
  ctx.lineWidth = 4;
  ctx.strokeStyle = OUTLINE;
  ctx.strokeRect(166, 222, 568, 146);
  board.forEach((id, i) => {
    const s = boardSpots[i];
    ctx.fillStyle = id ? '#f3ead0' : 'rgba(20, 10, 6, 0.5)';
    ctx.fillRect(s.x, s.y, s.w, s.h);
    ctx.strokeRect(s.x, s.y, s.w, s.h);
    if (id) sign(ctx, id, s.x + 60, s.y + 60, 92);
  });
  roundedRect(ctx, 166, 188, 262, 32, 8);
  ctx.fillStyle = '#f3ead0';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.stroke();
  text(ctx, loco ? 'seine linke Seite  →' : 'von links  →', 297, 211, { font: `bold 19px ${HAND}`, color: RUST, align: 'center' });
  ctx.restore();
  if (loco && !state.locked) drawButton(ctx, showButton, board.every(Boolean));
  // Schnee
  ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
  for (let i = 0; i < 44; i++) {
    const speed = 40 + (i * 37) % 50;
    const x = 44 + ((i * 191 + state.time * -speed * 1.6) % 812 + 812) % 812, y = 70 + (i * 83 + state.time * speed) % 372;
    ctx.beginPath();
    ctx.arc(x, y, 1.4 + (i % 3) * 0.8, 0, TAU);
    ctx.fill();
  }
}

function duoTable(ctx, loco) {
  heading(ctx, loco ? 'Mit seinen Augen: in der Lok' : 'Zu zweit an der Weiche', 46);
  ironPlate(ctx, 44, 456, 812, 226, { tone: [60, 46, 38], seed: 51, rivets: 7 });
  paper(ctx, 884, 62, 368, 620, { seed: 27, tone: [244, 234, 208] });
  text(ctx, 'Dienstbuch, Seite 7', 912, 104, { font: `bold 23px ${SERIF}`, color: RUST });
  text(ctx, 'Es gilt die erste Regel, die passt.', 912, 132, { font: `16px ${PRINT}`, color: 'rgba(43, 26, 12, 0.8)' });
  let y = 168;
  for (const [i, rule] of [
    'Zeigen beide Kästen auf derselben Leitung dasselbe Zeichen: diesen Hebel.',
    'Zeigt die Lok ein Zeichen zweimal: den Hebel unter diesem Zeichen im Abteil.',
    'Sonst: den Hebel, auf dessen Leitung die Lok den Turm zeigt.',
  ].entries()) {
    text(ctx, i + 1 + '.', 912, y, { font: `bold 19px ${PRINT}`, color: RUST });
    y = paragraph(ctx, rule, 938, y, 290, { font: `18px ${PRINT}`, color: INKY, lineHeight: 24 }) + 12;
  }
  // Leitungsplan von oben: Die beiden stehen sich gegenüber
  const top = 478, bottom = 612;
  ctx.strokeStyle = INKY;
  ctx.lineWidth = 3;
  for (const [by, label] of [[top - 26, 'Lok'], [bottom, 'Abteil']]) {
    ctx.strokeRect(958, by, 220, 26);
    text(ctx, label, 1068, by + 19, { font: `bold 15px ${PRINT}`, color: INKY, align: 'center' });
  }
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 4; i++) line(ctx, 986 + i * 55, top, 986 + i * 55, bottom);
  for (const [fy, up] of [[top - 46, true], [bottom + 46, false]]) {
    ctx.beginPath();
    ctx.arc(1068, fy, 11, 0, TAU);
    ctx.fillStyle = INKY;
    ctx.fill();
    ctx.beginPath(); // die Nase zeigt zum Kasten
    ctx.moveTo(1061, fy + (up ? 9 : -9));
    ctx.lineTo(1075, fy + (up ? 9 : -9));
    ctx.lineTo(1068, fy + (up ? 18 : -18));
    ctx.fill();
  }
  ctx.save();
  ctx.translate(934, 556);
  ctx.rotate(-Math.PI / 2);
  text(ctx, 'Leitungen', 0, 0, { font: `15px ${PRINT}`, color: 'rgba(43, 26, 12, 0.7)', align: 'center' });
  ctx.restore();
}

// Runde 4 beginnt mit einem Schnitt in die Lok
export function drawCabCut(ctx, u) {
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, 1280, 720);
  drawPicture(ctx, SHOT, -u * 20, -u * 11, 1280 + u * 40, 720 + u * 22);
}


// ============================================================================================
//  Der Bahnhof um 23:46: für jeden, der ankommt, geht ein Fenster an
// ============================================================================================
const WINDOWS = [150, 290, 430, 850, 990, 1130].map((x) => ({ x, y: 318, w: 92, h: 134 }));
// Lichtmasken passen auf die sechs tatsächlichen Glasflächen des neuen Bildes.
const PAINTED_WINDOWS = [178, 306, 432, 845, 972, 1101].map((x) => ({ x, y: 342, w: 70, h: 111 }));
const shadowOf = (who) => cachedLayer('w24-shadow-' + who, (c) => {
  const sprite = STATION_SPRITES[who] && picture('assets/characters/' + STATION_SPRITES[who] + '/front.webp');
  if (sprite?.complete && sprite.naturalWidth) { const w = 170 * sprite.naturalWidth / sprite.naturalHeight; c.drawImage(sprite, (120 - w) / 2, 0, w, 170); }
  else c.drawImage(dollPicture(who === 'tick' ? 'moll' : who), 0, 0, 120, 170);
  c.globalCompositeOperation = 'source-in';
  c.fillStyle = '#2a130a';
  c.fillRect(0, 0, 120, 170);
}, 120, 170);

export function drawStation(ctx, state) {
  const painted = picture(STATION);
  const ready = painted.complete && painted.naturalWidth;
  if (ready) ctx.drawImage(painted, 0, 0, 1280, 720);
  else ctx.drawImage(cachedLayer('w24-station', stationFront), 0, 0, 1280, 720);
  (ready ? PAINTED_WINDOWS : WINDOWS).forEach((w, i) => {
    const on = state.lit[i] ?? 0;
    if (!on) return;
    ctx.save();
    ctx.globalAlpha *= on;
    windowPath(ctx, w);
    const light = ctx.createLinearGradient(w.x, w.y, w.x, w.y + w.h);
    light.addColorStop(0, '#ffdc93'); light.addColorStop(1, '#e99e3b');
    ctx.fillStyle = light;
    ctx.fill();
    ctx.clip();
    ctx.drawImage(shadowOf(WALKERS_HOME[i]), w.x - w.w * 0.57, w.y + 4, w.w * 1.14, w.h * 1.1);
    ctx.restore();
    ctx.save();
    ctx.globalAlpha *= on;
    glow(ctx, w.x, w.y + 70, 150, WARM, 0.42);
    if (ready) {
      ctx.lineWidth = 3.5; ctx.strokeStyle = '#35271e';
      line(ctx, w.x, w.y + 4, w.x, w.y + w.h);
      line(ctx, w.x - w.w / 2, w.y + 37, w.x + w.w / 2, w.y + 37);
      line(ctx, w.x - w.w / 2, w.y + 74, w.x + w.w / 2, w.y + 74);
    } else windowBars(ctx, w);
    ctx.fillStyle = 'rgba(255, 205, 120, 0.14)'; // Lichtschein auf dem Schnee
    ctx.beginPath();
    ctx.moveTo(w.x - 46, 540);
    ctx.lineTo(w.x + 46, 540);
    ctx.lineTo(w.x + 86, 690);
    ctx.lineTo(w.x - 86, 690);
    ctx.fill();
    ctx.restore();
  });
  const waiting = picture(WAITING);
  if (ready && waiting.complete && waiting.naturalWidth) {
    // Vier Personen auf dem Bahnsteig. Der leichte Schatten verankert sie im Schnee.
    const h = 192, w = h * waiting.naturalWidth / waiting.naturalHeight;
    ctx.fillStyle = 'rgba(24, 22, 46, 0.30)';
    ctx.beginPath(); ctx.ellipse(640, 611, w * 0.48, 10, 0, 0, TAU); ctx.fill();
    ctx.drawImage(waiting, 640 - w / 2, 615 - h, w, h);
  } else ctx.drawImage(cachedLayer('w24-waiting', waitingOutside, 1280, 720), 0, 0, 1280, 720);
  clock(ctx, 640, ready ? 211 : 176, ready ? 44 : 54, state.minute ?? 47);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  for (let i = 0; i < 90; i++) {
    const speed = 26 + (i * 37) % 40, r = 1.3 + (i % 4) * 0.7;
    ctx.beginPath();
    ctx.arc((i * 191 + Math.sin(state.time * 0.7 + i) * 18 + 1280) % 1280, (i * 83 + state.time * speed) % 720, r, 0, TAU);
    ctx.fill();
  }
}
function waitingOutside(ctx) {
  // Wer schon zu Hause ist, wartet draußen: Martha, Herr K., Herr Tick mit seiner Tochter
  for (const [who, x, size] of [['mama', 470, 176], ['k', 566, 190], ['tick', 730, 184], ['mira', 806, 150]]) {
    ctx.fillStyle = 'rgba(20, 24, 60, 0.35)';
    ctx.beginPath();
    ctx.ellipse(x, 604, 44, 10, 0, 0, TAU);
    ctx.fill();
    ctx.drawImage(shadowOf(who), x - size * 0.353, 604 - size * 0.94, size * 0.706, size);
  }
}
const WALKERS_HOME = ['bruno', 'barkeeper', 'moll', 'heizer', 'ilse', 'mira'];

function windowPath(ctx, { x, y, w, h }) {
  ctx.beginPath();
  ctx.moveTo(x - w / 2, y + h);
  ctx.lineTo(x - w / 2, y + 34);
  ctx.quadraticCurveTo(x - w / 2, y, x, y);
  ctx.quadraticCurveTo(x + w / 2, y, x + w / 2, y + 34);
  ctx.lineTo(x + w / 2, y + h);
  ctx.closePath();
}
function windowBars(ctx, w) {
  ctx.strokeStyle = '#3a1d10';
  ctx.lineWidth = 4;
  line(ctx, w.x - w.w / 2, w.y + 50, w.x + w.w / 2, w.y + 50);
  ctx.lineWidth = 6;
  windowPath(ctx, w);
  ctx.stroke();
}

function clock(ctx, x, y, r, minute) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fillStyle = '#fbefcb';
  ctx.fill();
  ctx.lineWidth = 7;
  ctx.strokeStyle = OUTLINE;
  ctx.stroke();
  ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU;
    ctx.lineWidth = i % 3 ? 2.5 : 5;
    line(ctx, x + Math.sin(a) * (r - 12), y - Math.cos(a) * (r - 12), x + Math.sin(a) * (r - 7), y - Math.cos(a) * (r - 7));
  }
  const m = (minute / 60) * TAU, h = ((23 + minute / 60) / 12) * TAU;
  ctx.lineWidth = 7;
  line(ctx, x, y, x + Math.sin(h) * r * 0.48, y - Math.cos(h) * r * 0.48);
  ctx.lineWidth = 4;
  line(ctx, x, y, x + Math.sin(m) * r * 0.74, y - Math.cos(m) * r * 0.74);
}

function stationFront(ctx) {
  const night = ctx.createLinearGradient(0, 0, 0, 560);
  night.addColorStop(0, '#0b1430');
  night.addColorStop(1, '#33507f');
  ctx.fillStyle = night;
  ctx.fillRect(0, 0, 1280, 720);
  // Hügel mit Tannen
  ctx.fillStyle = '#1a2a4c';
  ctx.beginPath();
  ctx.moveTo(0, 300);
  ctx.quadraticCurveTo(300, 190, 640, 270);
  ctx.quadraticCurveTo(980, 180, 1280, 290);
  ctx.lineTo(1280, 560);
  ctx.lineTo(0, 560);
  ctx.fill();
  ctx.lineJoin = 'round';
  // Haus: Backstein, Dach mit Schnee, Uhrgiebel
  ctx.fillStyle = '#7a3a26';
  ctx.fillRect(70, 280, 1140, 264);
  ctx.save();
  ctx.beginPath();
  ctx.rect(70, 280, 1140, 264);
  ctx.clip();
  ctx.strokeStyle = 'rgba(40, 14, 8, 0.4)';
  ctx.lineWidth = 2;
  for (let r = 0; r < 17; r++) {
    line(ctx, 70, 280 + r * 16, 1210, 280 + r * 16);
    for (let c = 0; c < 38; c++) line(ctx, 70 + c * 32 + (r % 2) * 16, 280 + r * 16, 70 + c * 32 + (r % 2) * 16, 296 + r * 16);
  }
  fineGrain(ctx, 70, 280, 1140, 264, { seed: 12, count: 0.01, dark: 0.2 });
  const dusk = ctx.createLinearGradient(0, 280, 0, 544);
  dusk.addColorStop(0, 'rgba(14, 18, 48, 0.62)');
  dusk.addColorStop(1, 'rgba(14, 18, 48, 0.3)');
  ctx.fillStyle = dusk;
  ctx.fillRect(70, 280, 1140, 264);
  ctx.restore();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 5;
  ctx.strokeRect(70, 280, 1140, 264);
  const solid = (points, fill) => {
    ctx.beginPath();
    points.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.stroke();
  };
  solid([[34, 288], [110, 206], [1170, 206], [1246, 288]], '#e6edf8');
  solid([[34, 288], [1246, 288], [1240, 304], [40, 304]], '#4a2a1a');
  solid([[528, 304], [528, 130], [752, 130], [752, 304]], '#6c3322');
  solid([[500, 136], [640, 58], [780, 136]], '#e6edf8');
  // Tür, dahinter Licht
  roundedRect(ctx, 568, 330, 144, 214, 12);
  ctx.fillStyle = '#ffc765';
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = 4;
  line(ctx, 640, 330, 640, 544);
  for (const w of WINDOWS) {
    windowPath(ctx, w);
    ctx.fillStyle = '#111a30';
    ctx.fill();
    windowBars(ctx, w);
  }
  // Schnee auf dem Bahnsteig
  const snow = ctx.createLinearGradient(0, 540, 0, 720);
  snow.addColorStop(0, '#c9d8ee');
  snow.addColorStop(1, '#7f98c4');
  ctx.fillStyle = snow;
  ctx.fillRect(0, 542, 1280, 178);
  ctx.strokeStyle = OUTLINE;
  line(ctx, 0, 542, 1280, 542);
  glow(ctx, 640, 520, 260, WARM, 0.5);
}
